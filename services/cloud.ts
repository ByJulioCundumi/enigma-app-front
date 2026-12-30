import { Linking } from "react-native";

import { cleanMap, cleanProgress, bringsProgress, mergeProgress, solved, solvedTotal, type ProgressMap } from "@/data/progress";
import PlayGames from "@/modules/play-games";
import type { TextKey } from "@/i18n/texts";
import {
  openModal, progressSaved, resetProgress, restoreSave, setCloud, setCloudAhead, setCloudBusy, setCloudConflict, setCloudMessage, setCloudPlayer, setCloudSync,
  setPlayerId, type CloudSave,
} from "@/store/slices";
import type { LanguageCode } from "@/data/languages";
import type { AppThunk, RootState } from "@/store/store";

/** Ranura de Google Play Juegos donde vive la partida, con el avance de cada idioma. */
const SLOT = "enigma-languages";
const FORMAT = 2;
/** La ranura de las versiones con un solo avance para todos los idiomas: solo se lee, si aún no hay partida en la nueva. */
const OLD_SLOT = "enigma-progress";

/**
 * Hasta leer la nube una vez no se escribe en ella: así una instalación nueva
 * nunca pisa la partida guardada antes de recuperarla.
 */
let synced = false;
let writing: Promise<unknown> = Promise.resolve();

const pick = (s: RootState): CloudSave => ({
  progress: { langs: s.progress.langs },
  energy: { energy: s.energy.energy, credited: s.energy.credited ?? [] },
  vip: { isVip: s.vip.isVip },
  tutorial: { seen: s.tutorial.seen },
});

const whole = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null);

/**
 * Lee la partida de la nube y descarta lo que no tenga sentido. La del formato antiguo tenía un solo avance: pasa al
 * idioma `language`.
 */
const parse = (text: string | null, language: LanguageCode): CloudSave | null => {
  if (!text) return null;
  try {
    const data = JSON.parse(text);
    const energy = whole(data?.energy?.energy);
    if (energy === null) return null;
    let langs: ProgressMap;
    if (data.progress?.langs) langs = cleanMap(data.progress.langs);
    else {
      const only = cleanProgress(data.progress);
      if (!only) return null;
      langs = only.level > 0 ? { [language]: only } : {};
    }
    const credited = Array.isArray(data.energy.credited) ? data.energy.credited.filter((x: unknown) => typeof x === "string") : [];
    return {
      progress: { langs },
      energy: { energy, credited },
      vip: { isVip: data.vip?.isVip === true },
      tutorial: { seen: data.tutorial?.seen === true },
    };
  } catch {
    return null;
  }
};

/**
 * La partida de la nube, sin perder la energía comprada en este teléfono que aún no había subido:
 * si aquí hay compras que la nube no conoce, se suma la energía de aquí (mejor de más que quitar algo pagado).
 */
const withLocalPurchases = (local: CloudSave, cloud: CloudSave): CloudSave => {
  const boughtHere = local.energy.credited.some((id) => !cloud.energy.credited.includes(id));
  return boughtHere ? { ...cloud, energy: { ...cloud.energy, energy: cloud.energy.energy + local.energy.energy } } : cloud;
};

/** Este teléfono acaba de empezar: ningún nivel superado, nada borrado y sin Plus. */
const isFresh = (local: CloudSave) => Object.values(local.progress.langs).every((p) => !p || (solved(p) === 0 && p.resetAt === 0)) && !local.vip.isVip;

/** A qué idioma pasa el avance único antiguo: al que en este teléfono tiene el mismo orden de niveles, o al que se usa. */
const oldLanguage = (s: RootState, text: string | null): LanguageCode => {
  try {
    const seed = JSON.parse(text ?? "null")?.progress?.seed;
    const match = Object.entries(s.progress.langs).find(([, p]) => p?.seed === seed);
    if (match) return match[0] as LanguageCode;
  } catch {}
  return s.language.language;
};

const run = <T,>(task: () => Promise<T>) => {
  const next = writing.then(task, task);
  writing = next.catch(() => {});
  return next;
};

const readCloud = async (s: RootState): Promise<CloudSave | null> => {
  const save = parse(await PlayGames!.load(SLOT), s.language.language);
  if (save) return save;
  const old = await PlayGames!.load(OLD_SLOT);
  return parse(old, oldLanguage(s, old));
};

/** Lee la ranura en la misma cola que las escrituras: nunca se abre la partida dos veces a la vez. */
const loadCloud = (): AppThunk<Promise<CloudSave | null>> => (_, getState) =>
  run(async () => {
    checkedAt = Date.now();
    return readCloud(getState());
  });

/** Cuándo se leyó la nube por última vez, para no volver a hacerlo en cada ida y vuelta (también al cerrar un anuncio). */
let checkedAt = 0;
const CHECK_EVERY_MS = 60_000;

/**
 * Mira si otro teléfono con la misma cuenta dejó en la nube un progreso más avanzado. No lo trae sin permiso (podría haber
 * un nivel a medias): lo señala, y mientras tanto no se escribe encima. Va en la cola, así que un guardado que venga detrás
 * ya lo sabe.
 */
export const checkCloud = (): AppThunk<Promise<void>> => (dispatch, getState) => {
  if (!PlayGames || !synced || getState().ui.cloud !== "ready" || Date.now() - checkedAt < CHECK_EVERY_MS) return Promise.resolve();
  return run(() => dispatch(lookAhead())).catch(() => {});
};

/** Lee la nube y apunta si va por delante. Solo dentro de la cola. */
const lookAhead = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  const cloud = await readCloud(getState());
  checkedAt = Date.now();
  if (synced) dispatch(setCloudAhead(!!cloud && bringsProgress(getState().progress.langs, cloud.progress.langs)));
};

/** Guarda la partida en Play Juegos (en orden, una escritura detrás de otra). */
export const saveToCloud = (): AppThunk<Promise<boolean>> => (dispatch, getState) => {
  const games = PlayGames;
  if (!games || !synced || getState().ui.cloud !== "ready") return Promise.resolve(false);
  return run(async () => {
    if (getState().ui.cloudAhead) return false;
    dispatch(setCloudSync("saving"));
    // Si hace rato que no se lee, antes de escribir se mira que otro teléfono no vaya por delante.
    if (Date.now() - checkedAt > CHECK_EVERY_MS) {
      const read = await dispatch(lookAhead())
        .then(() => true)
        .catch(() => false);
      if (!read || getState().ui.cloudAhead) {
        // Sin internet no es un fallo: queda por subir hasta que vuelva.
        dispatch(setCloudSync(read || !getState().ui.online ? "pending" : "error"));
        return false;
      }
    }
    const save = pick(getState());
    const data = JSON.stringify({ format: FORMAT, savedAt: Date.now(), ...save });
    const ok = await games.save(SLOT, data, `Enigma · ${solvedTotal(save.progress.langs)}`).catch(() => false);
    // Si mientras se subía cambió algo, aún queda por subir.
    const changed = JSON.stringify(pick(getState())) !== JSON.stringify(save);
    // Sin internet, Play Juegos lo guarda solo en el teléfono: aún no está a salvo.
    if (!getState().ui.online) {
      dispatch(setCloudSync("pending"));
      return false;
    }
    if (ok) dispatch(progressSaved(save.progress.langs));
    dispatch(setCloudSync(!ok ? "error" : changed ? "pending" : "saved"));
    return ok;
  });
};

/** Marca que hay cambios por subir (los sube AppManager a los pocos segundos). */
export const markCloudDirty = (): AppThunk => (dispatch, getState) => {
  // Sin haber podido leer la nube no se guarda nada: sigue el aviso de error, con su botón de reintentar.
  const { cloudSync } = getState().ui;
  if (cloudSync !== "saving" && (synced || cloudSync !== "error")) dispatch(setCloudSync("pending"));
};

/** El jugador de la sesión actual. Si no se puede saber y ya había uno, es un error: mejor no tocar ninguna partida. */
const currentPlayer = async (known: string | null) => {
  const player = await PlayGames!.player().catch(() => null);
  if (!player && known) throw new Error("unknown player");
  return player;
};

/**
 * Junta este teléfono con la nube, idioma por idioma: en cada uno gana el que va por delante (sin perder la energía
 * comprada aquí que aún no había subido) y después sube la partida resultante.
 * Si la cuenta ya no es la de antes y las dos partidas tienen avance, no decide: pregunta al jugador.
 */
const sync = (): AppThunk<Promise<"restored" | "kept" | "ask">> => async (dispatch, getState) => {
  dispatch(setCloudSync("saving"));
  const known = getState().account.playerId;
  const player = await currentPlayer(known);
  dispatch(setCloudPlayer(player?.name ?? null));
  const cloud = await dispatch(loadCloud());
  const local = pick(getState());
  const switched = known !== null && player !== null && player.id !== known;

  if (switched && cloud && solvedTotal(cloud.progress.langs) > 0 && solvedTotal(local.progress.langs) > 0) {
    dispatch(setCloudSync("pending"));
    dispatch(setCloudConflict(cloud));
    dispatch(openModal("account"));
    return "ask";
  }

  synced = true;
  if (player) dispatch(setPlayerId(player.id));
  let result: "restored" | "kept" = "kept";
  if (cloud && switched) {
    if (solvedTotal(cloud.progress.langs) > 0) {
      dispatch(restoreSave(fromOtherAccount(local, cloud)));
      result = "restored";
    }
  } else if (cloud) {
    // La primera vez con una cuenta, un borrado hecho antes de conectar no puede llevarse lo que ella tenía guardado.
    const mine = known === null ? withoutResets(local.progress.langs) : local.progress.langs;
    const ahead = bringsProgress(mine, cloud.progress.langs);
    if (ahead || isFresh(local)) {
      const langs = mergeProgress(mine, cloud.progress.langs);
      dispatch(restoreSave({ ...withLocalPurchases(local, cloud), progress: { langs } }));
      result = "restored";
    }
  }
  dispatch(setCloudAhead(false));
  await dispatch(saveToCloud());
  return result;
};

const withoutResets = (langs: ProgressMap): ProgressMap =>
  Object.fromEntries(Object.entries(langs).map(([code, p]) => [code, { ...p, resetAt: 0 }]));

/**
 * El avance de otra cuenta en este teléfono. La energía es la mayor de las dos (nunca la suma, para que cambiar de
 * cuenta una y otra vez no la multiplique).
 */
const fromOtherAccount = (local: CloudSave, cloud: CloudSave): CloudSave => ({
  ...cloud,
  energy: { ...cloud.energy, energy: Math.max(cloud.energy.energy, local.energy.energy) },
});

/** Respuesta a «esta cuenta ya tiene progreso»: seguir con el de la cuenta o con el de este teléfono. */
export const resolveConflict =
  (keep: "cloud" | "phone"): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    const cloud = getState().ui.cloudConflict;
    if (!cloud) return;
    const player = await PlayGames?.player().catch(() => null);
    if (keep === "cloud") dispatch(restoreSave(fromOtherAccount(pick(getState()), cloud)));
    dispatch(setCloudConflict(null));
    if (!player) return; // Sin saber la cuenta no se escribe: se volverá a preguntar al sincronizar.
    dispatch(setPlayerId(player.id));
    dispatch(setCloudAhead(false));
    synced = true;
    await dispatch(saveToCloud());
  };

/** Borra el avance de un idioma o de todos, aquí y en la nube. La energía, las compras y Plus se quedan. */
export const eraseProgress =
  (language: LanguageCode | "all"): AppThunk<Promise<void>> =>
  async (dispatch) => {
    dispatch(resetProgress(language));
    await dispatch(saveToCloud()).catch(() => false);
  };

/** Google cambia la cuenta desde Play Store, no desde los juegos: la abre para seguir los pasos. */
export const openAccountSettings = async () => {
  if (await PlayGames?.openPlayStore().catch(() => false)) return;
  Linking.openURL("https://support.google.com/googleplay/answer/3129346").catch(() => {});
};

/** Al abrir la app y al volver a ella: sesión silenciosa y sincronización. */
export const startCloud = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  if (!PlayGames || !(await PlayGames.isAvailable().catch(() => false))) {
    dispatch(setCloud("unavailable"));
    return;
  }
  if (getState().ui.cloudConflict) return void dispatch(openModal("account"));
  // Ya sincronizado: solo hay que volver a hacerlo si cambió la cuenta de Google Play Juegos mientras estaba fuera. Con la
  // misma, se mira si jugó en otro teléfono.
  if (synced && getState().ui.cloud === "ready") {
    const player = await PlayGames.player().catch(() => null);
    if (!player || player.id === getState().account.playerId) return dispatch(checkCloud());
    synced = false;
  }
  const signedIn = await PlayGames.signIn(false).catch(() => false);
  dispatch(setCloud(signedIn ? "ready" : "signedOut"));
  if (signedIn) await dispatch(sync()).catch(() => dispatch(setCloudSync("error")));
};

/** Volvió internet: se conecta si hacía falta y sube lo que quedó pendiente, sin esperar a que cambie nada. */
export const backOnline = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  await dispatch(startCloud());
  if (getState().ui.cloudSync !== "saved") await dispatch(saveToCloud());
};

const message = (key: TextKey, ok: boolean) => setCloudMessage({ key, ok });

/** Conectar para guardar o, en un teléfono sin progreso, para recuperarlo: sesión de Google Play Juegos y sincronización. */
export const connectCloud = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  if (!PlayGames) return void dispatch(message("cloudUnavailable", false));
  dispatch(setCloudBusy(true));
  try {
    const empty = solvedTotal(getState().progress.langs) === 0;
    if (!(await PlayGames.signIn(true))) return void dispatch(message("cloudSignInFailed", false));
    dispatch(setCloud("ready"));
    const result = await dispatch(sync());
    if (result === "ask") return void dispatch(setCloudBusy(false));
    if (result === "restored") dispatch(message("cloudRestored", true));
    else if (empty) dispatch(message("cloudNone", false));
    // Guardado (o no): ya lo dice el estado.
    else dispatch(setCloudBusy(false));
  } catch {
    dispatch(setCloudSync("error"));
    dispatch(message("cloudError", false));
  }
};

/**
 * Botones «Guardar ahora», «Reintentar» y «Recuperar progreso». Si falta leer la nube o tiene algo más avanzado, primero se
 * junta con lo de aquí (en cada idioma queda lo que va por delante): nunca se pierde progreso, compras ni Plus.
 */
export const syncCloudNow = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  dispatch(setCloudBusy(true));
  try {
    const result = synced && !getState().ui.cloudAhead ? ((await dispatch(saveToCloud())) ? "kept" : "failed") : await dispatch(sync());
    if (result === "restored") dispatch(message("cloudRestored", true));
    else if (result === "failed") dispatch(message("cloudError", false));
    // Guardado: ya lo dice el estado, con la hora.
    else dispatch(setCloudBusy(false));
  } catch {
    dispatch(setCloudSync("error"));
    dispatch(message("cloudError", false));
  }
};
