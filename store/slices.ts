import { createAction, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { getLocales } from "expo-localization";

import {
  claimGift, creditPurchase, ENERGY_COST, FRESH_HELP, helpAfterSolve, MAX_ENERGY, settleEnergy, type EnergyState,
  type HelpTrack,
} from "@/data/energy";
import type { Achievement } from "@/data/achievements";
import { markOf, type SavedMark } from "@/data/unsaved";
import { isLanguage, LANGUAGES, type LanguageCode } from "@/data/languages";
import { randomSeed } from "@/data/levels";
import { diaryOf, gameOf, writeDown, type Diaries, type Played } from "@/data/garyMemory";
import { afterInvite, afterPlay, afterShare, afterSolve, entryOf, freshProgress, habitsOf, replay, type ProgressMap, type Solve } from "@/data/progress";
import { countTry, keepTime, type Tries } from "@/data/tries";
import { usedIn, type Used, type UsedHints } from "@/data/used";
import { NO_REVIEW, type ReviewTrack } from "@/data/review";
import type { TextKey } from "@/i18n/texts";

export const deviceLanguage = (): LanguageCode => {
  const codes = getLocales().map((l) => l.languageCode);
  return codes.find(isLanguage) ?? "en";
};

/* ---------- Partida en la nube ---------- */

/** Lo que se guarda en Google Play Juegos: lo que el jugador no debe perder al cambiar de teléfono. */
export interface CloudSave {
  progress: { langs: ProgressMap };
  energy: { energy: number; credited: string[] };
  vip: { isVip: boolean };
  tutorial: { seen: boolean };
}

/** Sustituye la partida por la de la nube. El VIP y las compras ya sumadas nunca se pierden. */
export const restoreSave = createAction("cloud/restore", (save: CloudSave) => withNow(save));

/** La energía de unos logros: se suma y queda apuntada en su idioma, para no pagarla dos veces. */
export const payAchievements = createAction("achievements/pay", (language: LanguageCode, won: readonly Achievement[]) =>
  withNow({ language, won })
);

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
      .addCase(payAchievements, (state, { payload, meta }) =>
        settleEnergy({ ...state, energy: state.energy + payload.won.reduce((sum, a) => sum + a.energy, 0) }, meta.now)
      )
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
  // Cada idioma lleva su avance; `seed` es el orden de niveles con el que empieza uno nuevo (ver data/levels.ts).
  initialState: () => ({ seed: randomSeed(), langs: {} as ProgressMap }),
  reducers: {
    levelCompleted: {
      prepare: (solve: Solve & { language: LanguageCode }) => ({ payload: { ...solve, at: Date.now() } }),
      reducer: (state, { payload }: PayloadAction<Solve & { language: LanguageCode; at: number }>) => {
        state.langs[payload.language] = afterPlay(afterSolve(entryOf(state.langs, payload.language, state.seed), payload), new Date(payload.at));
      },
    },
    /** Compartió un nivel (`level`) o el juego. */
    shareCounted: {
      prepare: (language: LanguageCode, level?: number) => ({ payload: { language, level, at: Date.now() } }),
      reducer: (state, { payload: { language, level, at } }: PayloadAction<{ language: LanguageCode; level?: number; at: number }>) => {
        const entry = entryOf(state.langs, language, state.seed);
        state.langs[language] = level === undefined ? afterInvite(entry, new Date(at)) : afterShare(entry, level);
      },
    },
    /** Se acabó el tiempo: la racha sin perder vuelve a cero, pero el día cuenta como jugado. */
    levelLost: {
      prepare: (language: LanguageCode) => ({ payload: { language, at: Date.now() } }),
      reducer: (state, { payload: { language, at } }: PayloadAction<{ language: LanguageCode; at: number }>) => {
        state.langs[language] = afterPlay({ ...entryOf(state.langs, language, state.seed), streak: 0 }, new Date(at));
      },
    },
    /** Completó el idioma y vuelve a jugar desde el nivel 1 con sus logros. */
    replayLanguage: {
      prepare: (language: LanguageCode) => ({ payload: { language, seed: randomSeed(), at: Date.now() } }),
      reducer: (state, { payload }: PayloadAction<{ language: LanguageCode; seed: number; at: number }>) => {
        const entry = state.langs[payload.language];
        if (entry) state.langs[payload.language] = replay(entry, payload.seed, payload.at);
      },
    },
    /** Empezar de cero en un idioma o en todos. Queda la fecha para que la nube no devuelva lo borrado. */
    resetProgress: {
      prepare: (language: LanguageCode | "all") => ({ payload: { language, seed: randomSeed(), at: Date.now() } }),
      reducer: (state, { payload }: PayloadAction<{ language: LanguageCode | "all"; seed: number; at: number }>) => {
        // La racha de días y lo de compartir el juego no son de un idioma: solo se van al borrarlo todo.
        const habits = payload.language === "all" ? {} : habitsOf(state.langs);
        for (const { code } of LANGUAGES)
          if (payload.language === "all" || payload.language === code)
            state.langs[code] = { ...freshProgress(payload.seed, payload.at, state.langs[code]?.paid), ...habits };
      },
    },
  },
  extraReducers: (builder) => {
    builder.addCase(payAchievements, (state, { payload }) => {
      const entry = state.langs[payload.language];
      for (const { kind, goal } of entry ? payload.won : []) entry!.paid = { ...entry!.paid, [kind]: Math.max(entry!.paid?.[kind] ?? 0, goal) };
    });
    builder.addCase(restoreSave, (state, { payload }) => {
      state.langs = payload.progress.langs;
    });
  },
});

/* ---------- Intentos ---------- */

/** Cuántas veces se ha empezado el nivel que toca en cada idioma y cuánto se ha tardado. Se queda en el teléfono: no va a la nube. */
const triesSlice = createSlice({
  name: "tries",
  initialState: {} as Tries,
  reducers: {
    levelStarted: (state, { payload }: PayloadAction<{ language: LanguageCode; id: string }>) =>
      countTry(state, payload.language, payload.id),
    timeKept: (state, { payload }: PayloadAction<{ language: LanguageCode; id: string; seconds: number }>) =>
      keepTime(state, payload.language, payload.id, payload.seconds),
  },
});

/* ---------- El diario de Gary ---------- */

/** Cómo le fue al jugador en sus últimos niveles, para que Gary se acuerde. Se queda en el teléfono: no va a la nube. */
const diarySlice = createSlice({
  name: "diary",
  initialState: {} as Diaries,
  reducers: {
    levelRemembered: {
      prepare: (language: LanguageCode, game: Parameters<typeof gameOf>[0], level: Played) => withNow({ language, game: gameOf(game), level }),
      reducer: (state, { payload, meta }: Timed<{ language: LanguageCode; game: string; level: Played }>) => ({
        ...state,
        [payload.language]: writeDown(diaryOf(state as Diaries, payload.language, payload.game), payload.level, meta.now),
      }),
    },
  },
});

/* ---------- Pistas ya usadas ---------- */

/** Las pistas pagadas del nivel que toca en cada idioma: siguen puestas hasta superarlo. Se queda en el teléfono. */
const usedSlice = createSlice({
  name: "used",
  initialState: {} as Used,
  reducers: {
    clueRevealed: (state, { payload }: PayloadAction<{ language: LanguageCode; id: string; clue: number }>) => {
      const before = usedIn(state as Used, payload.language, payload.id);
      return { ...state, [payload.language]: { ...before, clues: [...before.clues, payload.clue] } };
    },
    hintsKept: (state, { payload }: PayloadAction<{ language: LanguageCode; id: string; hints: UsedHints }>) => ({
      ...state,
      [payload.language]: { ...usedIn(state as Used, payload.language, payload.id), hints: payload.hints },
    }),
  },
});

/* ---------- Cuenta de Google Play Juegos ---------- */

/**
 * Con qué cuenta se guardó la partida la última vez (si cambia, se pregunta con qué progreso seguir) y qué había en ella.
 * `saved` falta en las partidas de versiones anteriores hasta que se vuelve a guardar.
 */
const accountSlice = createSlice({
  name: "account",
  initialState: { playerId: null } as { playerId: string | null; saved?: SavedMark },
  reducers: {
    /** Este progreso ya está en la nube. */
    progressSaved: (state, { payload }: PayloadAction<ProgressMap>) => {
      state.saved = markOf(payload);
    },
    setPlayerId: (state, { payload }: PayloadAction<string>) => {
      state.playerId = payload;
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

/** Lo demás que se enciende y se apaga en Ajustes → Preferencias. */
const prefsSlice = createSlice({
  name: "prefs",
  initialState: { sounds: true, vibration: true, gary: true },
  reducers: {
    togglePref: (state, { payload }: PayloadAction<"sounds" | "vibration" | "gary">) => {
      state[payload] = !state[payload];
    },
  },
});

/* ---------- Avisos para volver ---------- */

const remindersSlice = createSlice({
  name: "reminders",
  initialState: { enabled: false, asked: false, seenAt: 0 },
  reducers: {
    setReminders: (state, { payload }: PayloadAction<boolean>) => {
      state.enabled = payload;
    },
    /** Ya se le ofrecieron: no se insiste, quedan en Ajustes. */
    remindersAsked: (state) => {
      state.asked = true;
    },
    /** La última vez que pasó por el inicio (ms): Gary nota si llevaba días fuera. */
    homeSeen: (state, { payload }: PayloadAction<number>) => {
      state.seenAt = payload;
    },
  },
});

/* ---------- Reseña en Google Play ---------- */

const reviewSlice = createSlice({
  name: "review",
  initialState: NO_REVIEW,
  reducers: {
    reviewAsked: (_, { payload }: PayloadAction<ReviewTrack>) => payload,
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

export type ModalName =
  | "energy" | "vip" | "settings" | "language" | "tutorial" | "games" | "progress" | "achievements" | "streak" | "account" | "finished" | "reminders"
  | "preferences";
export type StoreMessage = { key: TextKey; ok: boolean };
/** Estado de Google Play Juegos: aún sin comprobar (al abrir), sin servicio (Expo Go, web o sin configurar), sin sesión, o conectado. */
export type CloudStatus = "checking" | "unavailable" | "signedOut" | "ready";
/** Si lo de este teléfono ya está en la nube: con cambios por subir, subiendo, subido o con error. */
export type CloudSync = "pending" | "saving" | "saved" | "error";
/** Anuncio propio a la vista (sin internet o en Expo Go): de pantalla completa o con premio. */
export type HouseAdKind = "interstitial" | "rewarded";
/** Un logro recién conseguido, a la espera de su aviso. */
/** Un logro por anunciar y la energía que dio (0 si ya se había pagado antes de empezar de cero). */
export type Unlocked = { id: string; language: LanguageCode; energy: number };

const uiSlice = createSlice({
  name: "ui",
  initialState: {
    modal: null as ModalName | null,
    vipPrice: null as string | null,
    /** Precios de los paquetes de energía según Google Play, por id de producto. */
    packPrices: {} as Record<string, string>,
    /** Los mismos precios en número, para calcular cuánto se ahorra. */
    packValues: {} as Record<string, number>,
    /** Hay internet. */
    online: true,
    cloud: "checking" as CloudStatus,
    cloudBusy: false,
    cloudSync: "pending" as CloudSync,
    /** Cuándo se guardó en la nube por última vez (en esta sesión). */
    cloudSavedAt: null as number | null,
    /** Otro teléfono dejó en la nube un progreso más avanzado: hasta recuperarlo no se escribe encima. */
    cloudAhead: false,
    cloudMessage: null as StoreMessage | null,
    /** Nombre del jugador en Play Juegos, para que se vea en qué cuenta se guarda. */
    cloudPlayer: null as string | null,
    /** Partida de otra cuenta, a la espera de que el jugador elija entre esa y la de este teléfono. */
    cloudConflict: null as CloudSave | null,
    /** Logros recién conseguidos, en cola para el aviso. */
    unlocked: [] as Unlocked[],
    storeMessage: null as StoreMessage | null,
    storeBusy: false,
    privacyOptions: false,
    /** Hay un anuncio de pantalla completa a la vista. */
    adShowing: false,
    houseAd: null as { kind: HouseAdKind } | null,
    /** Desde cuándo cuenta el minuto para el próximo anuncio de pantalla completa (al abrir el juego, o el último). */
    adClockAt: Date.now(),
  },
  reducers: {
    openModal: (state, { payload }: PayloadAction<ModalName>) => {
      state.modal = payload;
      state.storeMessage = null;
      state.cloudMessage = null;
    },
    /** Con `payload`, solo si la abierta es esa: desde el anuncio se pudo pasar ya a la de Plus. */
    closeModal: (state, { payload }: PayloadAction<ModalName | undefined>) => {
      if (!payload || state.modal === payload) state.modal = null;
    },
    setVipPrice: (state, { payload }: PayloadAction<string>) => {
      state.vipPrice = payload;
    },
    setStoreMessage: (state, { payload }: PayloadAction<StoreMessage | null>) => {
      state.storeMessage = payload;
      state.storeBusy = false;
    },
    setPackPrices: (state, { payload }: PayloadAction<{ prices: Record<string, string>; values: Record<string, number> }>) => {
      state.packPrices = payload.prices;
      state.packValues = payload.values;
    },
    setOnline: (state, { payload }: PayloadAction<boolean>) => {
      state.online = payload;
    },
    setCloud: (state, { payload }: PayloadAction<CloudStatus>) => {
      state.cloud = payload;
    },
    setCloudPlayer: (state, { payload }: PayloadAction<string | null>) => {
      state.cloudPlayer = payload;
    },
    setCloudConflict: (state, { payload }: PayloadAction<CloudSave | null>) => {
      state.cloudConflict = payload;
    },
    achievementsUnlocked: (state, { payload }: PayloadAction<Unlocked[]>) => {
      state.unlocked.push(...payload);
    },
    /** El aviso del primero de la cola ya se vio. */
    unlockedSeen: (state) => {
      state.unlocked.shift();
    },
    setCloudSync: (state, { payload }: PayloadAction<CloudSync>) => {
      state.cloudSync = payload;
      if (payload === "saved") state.cloudSavedAt = Date.now();
    },
    setCloudAhead: (state, { payload }: PayloadAction<boolean>) => {
      state.cloudAhead = payload;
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
    setHouseAd: (state, { payload }: PayloadAction<{ kind: HouseAdKind } | null>) => {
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
export const { levelCompleted, levelLost, replayLanguage, resetProgress, shareCounted } = progressSlice.actions;
export const { levelStarted, timeKept } = triesSlice.actions;
export const triesReducer = triesSlice.reducer;
export const { levelRemembered } = diarySlice.actions;
export const diaryReducer = diarySlice.reducer;
export const { clueRevealed, hintsKept } = usedSlice.actions;
export const usedReducer = usedSlice.reducer;
export const { setPlayerId, progressSaved } = accountSlice.actions;
export const accountReducer = accountSlice.reducer;
export const { helpBought, helpsAfterSolve } = helpsSlice.actions;
export const helpsReducer = helpsSlice.reducer;
export const { finishTutorial } = tutorialSlice.actions;
export const { setLanguage } = languageSlice.actions;
export const { toggleMusic } = musicSlice.actions;
export const { togglePref } = prefsSlice.actions;
export const prefsReducer = prefsSlice.reducer;
export const { setReminders, remindersAsked, homeSeen } = remindersSlice.actions;
export const remindersReducer = remindersSlice.reducer;
export const { reviewAsked } = reviewSlice.actions;
export const reviewReducer = reviewSlice.reducer;
export const { unlockVip, revokeVip } = vipSlice.actions;
export const { openModal, closeModal, setVipPrice, setStoreMessage, setStoreBusy, setPrivacyOptions, setAdShowing, restartAdClock, setHouseAd, setPackPrices, setCloud,
  setCloudBusy, setCloudAhead, setCloudSync, setCloudMessage, setCloudPlayer, setCloudConflict, achievementsUnlocked, unlockedSeen, setOnline } =
  uiSlice.actions;

export const energyReducer = energySlice.reducer;
export const progressReducer = progressSlice.reducer;
export const tutorialReducer = tutorialSlice.reducer;
export const languageReducer = languageSlice.reducer;
export const musicReducer = musicSlice.reducer;
export const vipReducer = vipSlice.reducer;
export const uiReducer = uiSlice.reducer;
