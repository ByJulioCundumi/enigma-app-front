import type { UnknownAction } from "@reduxjs/toolkit";

import { newlyUnlocked, unpaid } from "@/data/achievements";
import { ENERGY_COST } from "@/data/energy";
import type { LanguageCode } from "@/data/languages";
import { entryOf, solvedTotal, type Solve } from "@/data/progress";
import { reviewDue } from "@/data/review";
import { isOnline, showInterstitial, showRewarded } from "@/services/ads";
import { askReview, reviewAvailable } from "@/services/review";
import {
  achievementsUnlocked, consumeEnergy, levelCompleted, levelLost, openModal, payAchievements, refreshEnergy, restartAdClock, reviewAsked, setAdShowing, setHouseAd, shareCounted,
  type HouseAdKind,
} from "./slices";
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

/** Cambia el avance del idioma actual y, con los logros que consiga, da su energía y pone su aviso en cola. */
const advance = (change: (language: LanguageCode) => UnknownAction): AppThunk => (dispatch, getState) => {
  const { language } = getState().language;
  const read = () => entryOf(getState().progress.langs, language, getState().progress.seed);
  const before = read();
  dispatch(change(language));
  const won = newlyUnlocked(before, read());
  if (won.length === 0) return;
  const pay = unpaid(won, before);
  if (pay.length > 0) dispatch(payAchievements(language, pay));
  dispatch(achievementsUnlocked(won.map((a) => ({ id: a.id, language, energy: pay.includes(a) ? a.energy : 0 }))));
};

/** Superó un nivel. */
export const solveLevel = (solve: Solve): AppThunk => advance((language) => levelCompleted({ language, ...solve }));
/** Perdió el nivel. */
export const loseLevel = (): AppThunk => advance(levelLost);
/** Compartió un nivel o, sin `level`, el juego. */
export const countShare = (level?: number): AppThunk => advance((language) => shareCounted(language, level));

/* ---------- Reseña en Google Play ---------- */

/**
 * Tras un nivel superado con `stars` estrellas, pide la reseña si toca: con internet, sin otra ventana ni un logro por
 * anunciar. Termina cuando el jugador puede seguir.
 */
export const offerReview = (stars: number): AppThunk<Promise<void>> => async (dispatch, getState) => {
  const quiet = () => {
    const { ui } = getState();
    return ui.online && ui.modal === null && !ui.adShowing && ui.houseAd === null && ui.unlocked.length === 0;
  };
  const solved = solvedTotal(getState().progress.langs);
  const now = Date.now();
  if (!quiet() || !reviewDue(getState().review, solved, stars, now)) return;
  if (!(await reviewAvailable()) || !quiet()) return;
  dispatch(reviewAsked({ at: now, solved }));
  await askReview();
};

/* ---------- Anuncio propio ---------- */

let finishHouseAd: ((earned: boolean) => void) | null = null;

/** Muestra el anuncio propio (la oferta de Plus) y espera a que se cierre. Devuelve true si se vio entero. */
const showHouseAd =
  (kind: HouseAdKind): AppThunk<Promise<boolean>> =>
  (dispatch) =>
    new Promise((resolve) => {
      finishHouseAd?.(false);
      finishHouseAd = resolve;
      dispatch(setHouseAd({ kind }));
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
/** Con internet, la oferta de Plus sale cada tantos anuncios reales. */
const REAL_ADS_PER_OFFER = 3;
/** Los reales que han salido desde la última oferta. */
let realAds = 0;

/**
 * Anuncio de pantalla completa (nunca para VIP). Con internet, tres reales y después la oferta de Plus;
 * si le toca al real y aún no está listo, no sale nada y el turno sigue siendo suyo. Sin internet (o en Expo Go), el propio.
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
    if (realAds >= REAL_ADS_PER_OFFER && (await isOnline())) {
      realAds = 0;
      await dispatch(showHouseAd("interstitial"));
      return;
    }
    const result = await showInterstitial();
    if (result === "shown") realAds++;
    if (result === "offline") {
      realAds = 0;
      await dispatch(showHouseAd("interstitial"));
    }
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
