import { createAction, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { getLocales } from "expo-localization";

import {
  claimGift, creditPurchase, ENERGY_COST, FRESH_HELP, helpAfterSolve, MAX_ENERGY, settleEnergy, type EnergyState,
  type HelpTrack,
} from "@/data/energy";
import { isLanguage, type LanguageCode } from "@/data/languages";
import { randomSeed } from "@/data/levels";
import type { TextKey } from "@/i18n/texts";

const deviceLanguage = (): LanguageCode => {
  const codes = getLocales().map((l) => l.languageCode);
  return codes.find(isLanguage) ?? "en";
};

/* ---------- Partida en la nube ---------- */

/** Lo que se guarda en Google Play Juegos: lo que el jugador no debe perder al cambiar de teléfono. */
export interface CloudSave {
  progress: { level: number; seed: number; base: number };
  energy: { energy: number; credited: string[] };
  vip: { isVip: boolean };
  tutorial: { seen: boolean };
}

/** Sustituye la partida por la de la nube. El VIP y las compras ya sumadas nunca se pierden. */
export const restoreSave = createAction("cloud/restore", (save: CloudSave) => withNow(save));

/* ---------- Energía ---------- */

const withNow = <T,>(payload: T) => ({ payload, meta: { now: Date.now() } });
type Timed<T> = PayloadAction<T, string, { now: number }>;

const energySlice = createSlice({
  name: "energy",
  initialState: { energy: MAX_ENERGY, cooldownEndsAt: null, fastRefill: false, credited: [], giftReadyAt: null } as EnergyState,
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
    /** Suma un paquete comprado; si esa compra ya se sumó, no hace nada. */
    creditPack: {
      prepare: (purchaseId: string, amount: number) => withNow({ purchaseId, amount }),
      reducer: (state, { payload, meta }: Timed<{ purchaseId: string; amount: number }>) =>
        creditPurchase(state, payload.purchaseId, payload.amount, meta.now),
    },
    /** Regalo de Plus: suma la energía y vuelve a contar el intervalo (solo si ya estaba listo). */
    claimEnergyGift: {
      prepare: () => withNow(null),
      reducer: (state, { meta }: Timed<null>) => claimGift(state, meta.now),
    },
    /** Revisa la espera: al abrir la app, al volver a ella y al cumplirse el plazo. */
    refreshEnergy: {
      prepare: () => withNow(null),
      reducer: (state, { meta }: Timed<null>) => settleEnergy(state, meta.now),
    },
  },
  extraReducers: (builder) => {
    builder
      // Con VIP la espera baja a 10 segundos, también la que ya estaba corriendo.
      .addCase("vip/unlockVip", (state) => settleEnergy({ ...state, fastRefill: true }, Date.now()))
      // Sin VIP vuelve la espera normal. La energía que tiene se queda: puede venir de paquetes pagados aparte.
      .addCase("vip/revokeVip", (state) => settleEnergy({ ...state, fastRefill: false }, Date.now()))
      .addCase(restoreSave, (state, { payload, meta }) => {
        const credited = [...new Set([...(state.credited ?? []), ...payload.energy.credited])].slice(-100);
        return settleEnergy(
          {
            energy: payload.energy.energy, cooldownEndsAt: null, fastRefill: state.fastRefill, credited,
            giftReadyAt: state.giftReadyAt ?? null,
          },
          meta.now
        );
      });
  },
});

/* ---------- Progreso ---------- */

const progressSlice = createSlice({
  name: "progress",
  // Cada jugador recibe los niveles en su propio orden (ver data/levels.ts).
  initialState: () => ({ level: 0, seed: randomSeed(), base: 0 }),
  reducers: {
    levelCompleted: (state, { payload }: PayloadAction<number>) => {
      state.level = Math.max(state.level, payload + 1);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(restoreSave, (_, { payload }) => ({ ...payload.progress }));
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
  extraReducers: (builder) => {
    builder.addCase(restoreSave, (state, { payload }) => {
      state.seen = state.seen || payload.tutorial.seen;
    });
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

/* ---------- Precio de las ayudas ---------- */

export type HelpKind = "hint" | "time";

/** El precio de pistas y tiempo sigue entre niveles (y al cerrar la app) hasta pasar 3 niveles sin usarlas. */
const helpsSlice = createSlice({
  name: "helps",
  initialState: { hint: FRESH_HELP, time: FRESH_HELP } as Record<HelpKind, HelpTrack>,
  reducers: {
    /** Pagó una ayuda al precio del escalón `step`. */
    helpBought: (state, { payload }: PayloadAction<{ kind: HelpKind; step: number }>) => {
      state[payload.kind] = { last: payload.step, clean: 0 };
    },
    /** Superó un nivel; `used` dice qué ayudas usó en él. */
    helpsAfterSolve: (state, { payload }: PayloadAction<Record<HelpKind, boolean>>) => {
      state.hint = helpAfterSolve(state.hint, payload.hint);
      state.time = helpAfterSolve(state.time, payload.time);
    },
  },
});

/* ---------- VIP ---------- */

// El VIP no se toma de la nube: lo da Google Play al abrir la app (ver findOwned en services/vip.ts), así una
// partida guardada antes de un reembolso no lo devuelve.
const vipSlice = createSlice({
  name: "vip",
  initialState: { isVip: false },
  reducers: {
    unlockVip: (state) => {
      state.isVip = true;
    },
    /** Google Play ya no tiene la compra (reembolsada o anulada): se pierden las ventajas. */
    revokeVip: (state) => {
      state.isVip = false;
    },
  },
});

/* ---------- Interfaz (no se guarda) ---------- */

export type ModalName = "energy" | "vip" | "settings" | "language" | "tutorial" | "games";
export type StoreMessage = { key: TextKey; ok: boolean };
/** Estado de Google Play Juegos: sin servicio (Expo Go, web o sin configurar), sin sesión, o conectado. */
export type CloudStatus = "unavailable" | "signedOut" | "ready";
/** Si lo de este teléfono ya está en la nube: con cambios por subir, subiendo, subido o con error. */
export type CloudSync = "pending" | "saving" | "saved" | "error";
/** Anuncio propio a la vista (sin internet o en Expo Go): de pantalla completa o con premio. */
export type HouseAdKind = "interstitial" | "rewarded";

const uiSlice = createSlice({
  name: "ui",
  initialState: {
    modal: null as ModalName | null,
    vipPrice: null as string | null,
    /** Precios de los paquetes de energía según Google Play, por id de producto. */
    packPrices: {} as Record<string, string>,
    cloud: "unavailable" as CloudStatus,
    cloudBusy: false,
    cloudSync: "pending" as CloudSync,
    /** Cuándo se guardó en la nube por última vez (en esta sesión). */
    cloudSavedAt: null as number | null,
    cloudMessage: null as StoreMessage | null,
    storeMessage: null as StoreMessage | null,
    storeBusy: false,
    privacyOptions: false,
    /** Hay un anuncio de pantalla completa a la vista. */
    adShowing: false,
    houseAd: null as HouseAdKind | null,
    /** Desde cuándo cuenta el minuto para el próximo anuncio de pantalla completa (al abrir el juego, o el último). */
    adClockAt: Date.now(),
  },
  reducers: {
    openModal: (state, { payload }: PayloadAction<ModalName>) => {
      state.modal = payload;
      state.storeMessage = null;
      state.cloudMessage = null;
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
    setPackPrices: (state, { payload }: PayloadAction<Record<string, string>>) => {
      state.packPrices = payload;
    },
    setCloud: (state, { payload }: PayloadAction<CloudStatus>) => {
      state.cloud = payload;
    },
    setCloudSync: (state, { payload }: PayloadAction<CloudSync>) => {
      state.cloudSync = payload;
      if (payload === "saved") state.cloudSavedAt = Date.now();
    },
    setCloudBusy: (state, { payload }: PayloadAction<boolean>) => {
      state.cloudBusy = payload;
      if (payload) state.cloudMessage = null;
    },
    setCloudMessage: (state, { payload }: PayloadAction<StoreMessage | null>) => {
      state.cloudMessage = payload;
      state.cloudBusy = false;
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
    restartAdClock: (state) => {
      state.adClockAt = Date.now();
    },
    setPrivacyOptions: (state, { payload }: PayloadAction<boolean>) => {
      state.privacyOptions = payload;
    },
  },
});

export const { addEnergy, claimEnergyGift, consumeEnergy, creditPack, refreshEnergy } = energySlice.actions;
export const { levelCompleted } = progressSlice.actions;
export const { helpBought, helpsAfterSolve } = helpsSlice.actions;
export const helpsReducer = helpsSlice.reducer;
export const { finishTutorial } = tutorialSlice.actions;
export const { setLanguage } = languageSlice.actions;
export const { toggleMusic } = musicSlice.actions;
export const { unlockVip, revokeVip } = vipSlice.actions;
export const { openModal, closeModal, setVipPrice, setStoreMessage, setStoreBusy, setPrivacyOptions, setAdShowing, restartAdClock, setHouseAd, setPackPrices, setCloud,
  setCloudBusy, setCloudSync, setCloudMessage } =
  uiSlice.actions;

export const energyReducer = energySlice.reducer;
export const progressReducer = progressSlice.reducer;
export const tutorialReducer = tutorialSlice.reducer;
export const languageReducer = languageSlice.reducer;
export const musicReducer = musicSlice.reducer;
export const vipReducer = vipSlice.reducer;
export const uiReducer = uiSlice.reducer;
