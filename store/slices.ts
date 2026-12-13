import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { getLocales } from "expo-localization";

import { ENERGY_COST, MAX_ENERGY, settleEnergy, type EnergyState } from "@/data/energy";
import { isLanguage, type LanguageCode } from "@/data/languages";
import type { TextKey } from "@/i18n/texts";

const deviceLanguage = (): LanguageCode => {
  const codes = getLocales().map((l) => l.languageCode);
  return codes.find(isLanguage) ?? "en";
};

/* ---------- Energía ---------- */

const withNow = <T,>(payload: T) => ({ payload, meta: { now: Date.now() } });
type Timed<T> = PayloadAction<T, string, { now: number }>;

const energySlice = createSlice({
  name: "energy",
  initialState: { energy: MAX_ENERGY, cooldownEndsAt: null } as EnergyState,
  reducers: {
    addEnergy: {
      prepare: (amount: number) => withNow(amount),
      reducer: (state, { payload, meta }: Timed<number>) =>
        settleEnergy({ ...state, energy: state.energy + payload }, meta.now),
    },
    consumeEnergy: {
      prepare: (amount: number = ENERGY_COST) => withNow(amount),
      reducer: (state, { payload, meta }: Timed<number>) =>
        settleEnergy({ ...state, energy: state.energy - payload }, meta.now),
    },
    /** Revisa la espera: al abrir la app, al volver a ella y al cumplirse el plazo. */
    refreshEnergy: {
      prepare: () => withNow(null),
      reducer: (state, { meta }: Timed<null>) => settleEnergy(state, meta.now),
    },
  },
});

/* ---------- Progreso ---------- */

const progressSlice = createSlice({
  name: "progress",
  initialState: { level: 0 },
  reducers: {
    levelCompleted: (state, { payload }: PayloadAction<number>) => {
      state.level = Math.max(state.level, payload + 1);
    },
  },
});

/* ---------- Tutorial ---------- */

const tutorialSlice = createSlice({
  name: "tutorial",
  initialState: { seen: false },
  reducers: {
    finishTutorial: (state) => {
      state.seen = true;
    },
  },
});

/* ---------- Ajustes ---------- */

const languageSlice = createSlice({
  name: "language",
  initialState: () => ({ language: deviceLanguage() }),
  reducers: {
    setLanguage: (state, { payload }: PayloadAction<LanguageCode>) => {
      state.language = payload;
    },
  },
});

const musicSlice = createSlice({
  name: "music",
  initialState: { enabled: true },
  reducers: {
    toggleMusic: (state) => {
      state.enabled = !state.enabled;
    },
  },
});

/* ---------- VIP ---------- */

const vipSlice = createSlice({
  name: "vip",
  initialState: { isVip: false },
  reducers: {
    unlockVip: (state) => {
      state.isVip = true;
    },
  },
});

/* ---------- Interfaz (no se guarda) ---------- */

export type ModalName = "energy" | "vip" | "settings" | "language" | "tutorial";
export type StoreMessage = { key: TextKey; ok: boolean };
/** Anuncio propio a la vista (sin internet o en Expo Go): de pantalla completa o con premio. */
export type HouseAdKind = "interstitial" | "rewarded";

const uiSlice = createSlice({
  name: "ui",
  initialState: {
    modal: null as ModalName | null,
    vipPrice: null as string | null,
    storeMessage: null as StoreMessage | null,
    storeBusy: false,
    privacyOptions: false,
    /** Hay un anuncio de pantalla completa a la vista: el reloj del nivel se detiene. */
    adShowing: false,
    houseAd: null as HouseAdKind | null,
  },
  reducers: {
    openModal: (state, { payload }: PayloadAction<ModalName>) => {
      state.modal = payload;
      state.storeMessage = null;
    },
    closeModal: (state) => {
      state.modal = null;
    },
    setVipPrice: (state, { payload }: PayloadAction<string>) => {
      state.vipPrice = payload;
    },
    setStoreMessage: (state, { payload }: PayloadAction<StoreMessage | null>) => {
      state.storeMessage = payload;
      state.storeBusy = false;
    },
    setStoreBusy: (state, { payload }: PayloadAction<boolean>) => {
      state.storeBusy = payload;
    },
    setHouseAd: (state, { payload }: PayloadAction<HouseAdKind | null>) => {
      state.houseAd = payload;
    },
    setAdShowing: (state, { payload }: PayloadAction<boolean>) => {
      state.adShowing = payload;
    },
    setPrivacyOptions: (state, { payload }: PayloadAction<boolean>) => {
      state.privacyOptions = payload;
    },
  },
});

export const { addEnergy, consumeEnergy, refreshEnergy } = energySlice.actions;
export const { levelCompleted } = progressSlice.actions;
export const { finishTutorial } = tutorialSlice.actions;
export const { setLanguage } = languageSlice.actions;
export const { toggleMusic } = musicSlice.actions;
export const { unlockVip } = vipSlice.actions;
export const { openModal, closeModal, setVipPrice, setStoreMessage, setStoreBusy, setPrivacyOptions, setAdShowing, setHouseAd } =
  uiSlice.actions;

export const energyReducer = energySlice.reducer;
export const progressReducer = progressSlice.reducer;
export const tutorialReducer = tutorialSlice.reducer;
export const languageReducer = languageSlice.reducer;
export const musicReducer = musicSlice.reducer;
export const vipReducer = vipSlice.reducer;
export const uiReducer = uiSlice.reducer;
