import { ENERGY_COST } from "@/data/energy";
import { isOnline, showInterstitial, showRewarded } from "@/services/ads";
import { consumeEnergy, openModal, refreshEnergy, restartAdClock, setAdShowing, setHouseAd, type HouseAdKind } from "./slices";
import type { AppThunk } from "./store";

/** Cobra energía (por defecto, lo que cuesta jugar). Si no alcanza, abre la ventana de energía y devuelve false. */
export const spendEnergy = (amount: number = ENERGY_COST): AppThunk<boolean> => (dispatch, getState) => {
  dispatch(refreshEnergy());
  if (getState().energy.energy < amount) {
    dispatch(openModal("energy"));
    return false;
  }
  dispatch(consumeEnergy(amount));
  return true;
};

/* ---------- Anuncio propio ---------- */

let finishHouseAd: ((earned: boolean) => void) | null = null;

/** Muestra el anuncio propio y espera a que se cierre. Devuelve true si se vio entero. */
const showHouseAd =
  (kind: HouseAdKind): AppThunk<Promise<boolean>> =>
  (dispatch) =>
    new Promise((resolve) => {
      finishHouseAd?.(false);
      finishHouseAd = resolve;
      dispatch(setHouseAd(kind));
    });

/** Lo llama la ventana del anuncio propio al cerrarse. */
export const closeHouseAd =
  (earned: boolean): AppThunk =>
  (dispatch) => {
    dispatch(setHouseAd(null));
    const finish = finishHouseAd;
    finishHouseAd = null;
    finish?.(earned);
  };

/** Entre dos anuncios de pantalla completa pasa al menos este tiempo, para que no salgan dos seguidos al cambiar de pantalla. */
const INTERSTITIAL_GAP_MS = 30 * 1000;
let lastInterstitialAt = 0;

/**
 * Anuncio de pantalla completa (nunca para VIP); sin internet (o en Expo Go), el propio de 10 s.
 * Mientras se ve, `ui.adShowing` evita que salga otro encima.
 */
export const playInterstitial = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  const { vip, ui } = getState();
  if (vip.isVip) return;
  if (ui.adShowing || ui.houseAd || Date.now() - lastInterstitialAt < INTERSTITIAL_GAP_MS) {
    // No sale ahora: el minuto empieza otra vez, así la partida no se queda esperando un anuncio que no llega.
    dispatch(restartAdClock());
    return;
  }
  lastInterstitialAt = Date.now();
  dispatch(setAdShowing(true));
  try {
    // El propio (Plus y otros juegos) solo cuando no hay internet para el real.
    if ((await showInterstitial()) === "offline") await dispatch(showHouseAd("interstitial"));
  } finally {
    dispatch(setAdShowing(false));
    lastInterstitialAt = Date.now();
    dispatch(restartAdClock());
  }
};

/** `unavailable`: hay internet pero Google no tiene un anuncio que dar ahora mismo. */
export type RewardResult = "earned" | "closed" | "unavailable";

/** Anuncio con premio; sin internet (o en Expo Go), el propio de 20 s. Con internet nunca sale el propio. */
export const playRewarded = (): AppThunk<Promise<RewardResult>> => async (dispatch) => {
  try {
    const result = await showRewarded();
    if (result !== "failed") return result;
    if (await isOnline()) return "unavailable";
    return (await dispatch(showHouseAd("rewarded"))) ? "earned" : "closed";
  } finally {
    // Acaba de ver un anuncio: el minuto para el próximo intersticial empieza ahora.
    dispatch(restartAdClock());
  }
};
