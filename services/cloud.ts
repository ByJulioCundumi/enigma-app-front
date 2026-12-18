import PlayGames from "@/modules/play-games";
import type { TextKey } from "@/i18n/texts";
import { restoreSave, setCloud, setCloudBusy, setCloudMessage, setCloudSync, type CloudSave } from "@/store/slices";
import type { AppThunk, RootState } from "@/store/store";

/** Ranura de Google Play Juegos donde vive la partida. */
const SLOT = "enigma-progress";
const FORMAT = 1;

/**
 * Hasta leer la nube una vez no se escribe en ella: así una instalación nueva
 * nunca pisa la partida guardada antes de recuperarla.
 */
let synced = false;
let writing: Promise<unknown> = Promise.resolve();

const pick = (s: RootState): CloudSave => ({
  progress: { level: s.progress.level, seed: s.progress.seed, base: s.progress.base },
  energy: { energy: s.energy.energy, credited: s.energy.credited ?? [] },
  vip: { isVip: s.vip.isVip },
  tutorial: { seen: s.tutorial.seen },
});

const whole = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null);

/** Lee la partida de la nube y descarta lo que no tenga sentido. */
const parse = (text: string | null): CloudSave | null => {
  if (!text) return null;
  try {
    const data = JSON.parse(text);
    const level = whole(data?.progress?.level);
    const seed = whole(data?.progress?.seed);
    const base = whole(data?.progress?.base);
    const energy = whole(data?.energy?.energy);
    if (level === null || seed === null || base === null || energy === null) return null;
    const credited = Array.isArray(data.energy.credited) ? data.energy.credited.filter((x: unknown) => typeof x === "string") : [];
    return {
      progress: { level, seed, base: Math.min(base, level) },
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

/** ¿La nube va por delante? También si este teléfono acaba de empezar. */
const cloudIsAhead = (local: CloudSave, cloud: CloudSave) =>
  cloud.progress.level > local.progress.level || (local.progress.level === 0 && !local.vip.isVip);

const run = <T,>(task: () => Promise<T>) => {
  const next = writing.then(task, task);
  writing = next.catch(() => {});
  return next;
};

/** Lee la ranura en la misma cola que las escrituras: nunca se abre la partida dos veces a la vez. */
const loadCloud = () => run(async () => parse(await PlayGames!.load(SLOT)));

/** Guarda la partida en Play Juegos (en orden, una escritura detrás de otra). */
export const saveToCloud = (): AppThunk<Promise<boolean>> => (dispatch, getState) => {
  const games = PlayGames;
  if (!games || !synced || getState().ui.cloud !== "ready") return Promise.resolve(false);
  return run(async () => {
    const save = pick(getState());
    const data = JSON.stringify({ format: FORMAT, savedAt: Date.now(), ...save });
    dispatch(setCloudSync("saving"));
    const ok = await games.save(SLOT, data, `Enigma · ${save.progress.level + 1}`).catch(() => false);
    // Si mientras se subía cambió algo, aún queda por subir.
    const changed = JSON.stringify(pick(getState())) !== JSON.stringify(save);
    dispatch(setCloudSync(!ok ? "error" : changed ? "pending" : "saved"));
    return ok;
  });
};

/** Marca que hay cambios por subir (los sube AppManager a los pocos segundos). */
export const markCloudDirty = (): AppThunk => (dispatch, getState) => {
  if (getState().ui.cloudSync !== "saving") dispatch(setCloudSync("pending"));
};

/**
 * Junta este teléfono con la nube: si la nube va por delante la recupera (sin perder la energía comprada aquí
 * que aún no había subido) y después sube la partida resultante.
 */
const sync = (): AppThunk<Promise<"restored" | "kept">> => async (dispatch, getState) => {
  const cloud = await loadCloud();
  synced = true;
  const local = pick(getState());
  let result: "restored" | "kept" = "kept";
  if (cloud && cloudIsAhead(local, cloud)) {
    dispatch(restoreSave(withLocalPurchases(local, cloud)));
    result = "restored";
  }
  await dispatch(saveToCloud());
  return result;
};

/** Al abrir la app y al volver a ella: sesión silenciosa y sincronización. */
export const startCloud = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  if (!PlayGames || !(await PlayGames.isAvailable().catch(() => false))) {
    dispatch(setCloud("unavailable"));
    return;
  }
  if (synced && getState().ui.cloud === "ready") return;
  const signedIn = await PlayGames.signIn(false).catch(() => false);
  dispatch(setCloud(signedIn ? "ready" : "signedOut"));
  if (signedIn) await dispatch(sync()).catch(() => {});
};

const message = (key: TextKey, ok: boolean) => setCloudMessage({ key, ok });

/** Botón «Conectar»: inicio de sesión de Google Play Juegos y sincronización. */
export const connectCloud = (): AppThunk<Promise<void>> => async (dispatch) => {
  if (!PlayGames) return void dispatch(message("cloudUnavailable", false));
  dispatch(setCloudBusy(true));
  try {
    if (!(await PlayGames.signIn(true))) return void dispatch(message("cloudSignInFailed", false));
    dispatch(setCloud("ready"));
    const result = await dispatch(sync());
    dispatch(message(result === "restored" ? "cloudRestored" : "cloudSaved", true));
  } catch {
    dispatch(message("cloudError", false));
  }
};

/** Botón «Guardar ahora». */
export const saveCloudNow = (): AppThunk<Promise<void>> => async (dispatch) => {
  dispatch(setCloudBusy(true));
  try {
    if (!synced) await dispatch(sync());
    dispatch((await dispatch(saveToCloud())) ? message("cloudSaved", true) : message("cloudError", false));
  } catch {
    dispatch(message("cloudError", false));
  }
};

/** Botón «Recuperar»: trae la partida de la nube aunque vaya por detrás. Nunca quita el VIP ni compras. */
export const restoreCloudNow = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  if (!PlayGames) return void dispatch(message("cloudUnavailable", false));
  dispatch(setCloudBusy(true));
  try {
    const cloud = await loadCloud();
    synced = true;
    if (!cloud) return void dispatch(message("cloudNone", false));
    dispatch(restoreSave(withLocalPurchases(pick(getState()), cloud)));
    dispatch(message("cloudRestored", true));
  } catch {
    dispatch(message("cloudError", false));
  }
};
