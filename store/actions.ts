import { ENERGY_COST } from "@/data/energy";
import { showInterstitial, showRewarded } from "@/services/ads";
import { consumeEnergy, openModal, refreshEnergy, setAdShowing, setHouseAd, type HouseAdKind } from "./slices";
import type { AppThunk } from "./store";

/** Cobra energía (por defecto, lo que cuesta jugar). Si no alcanza, abre la ventana de energía y devuelve false. */
export const spendEnergy = (amount: number = ENERGY_COST): AppThunk<boolean> => (dispatch, getState) => {
  if (getState().vip.isVip) return true;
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
 * Anuncio de pantalla completa (nunca para VIP); si no hay uno real (sin internet o en Expo Go), el propio de 15 s.
 * Mientras se ve, `ui.adShowing` detiene el reloj del nivel.
 */
export const playInterstitial = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  const { vip, ui } = getState();
  if (vip.isVip || ui.adShowing || ui.houseAd || Date.now() - lastInterstitialAt < INTERSTITIAL_GAP_MS) return;
  lastInterstitialAt = Date.now();
  dispatch(setAdShowing(true));
  try {
    if (!(await showInterstitial())) await dispatch(showHouseAd("interstitial"));
  } finally {
    dispatch(setAdShowing(false));
    lastInterstitialAt = Date.now();
  }
};

export type RewardResult = "earned" | "closed";

/** Anuncio con premio; si no hay uno real (sin internet o en Expo Go), el propio de 20 s. */
export const playRewarded = (): AppThunk<Promise<RewardResult>> => async (dispatch) => {
  const result = await showRewarded();
  if (result !== "failed") return result;
  return (await dispatch(showHouseAd("rewarded"))) ? "earned" : "closed";
};
