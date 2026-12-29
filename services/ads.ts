import * as Network from "expo-network";
import { AppState } from "react-native";

import { loadAdsSdk } from "./adsNative";
import { watchOverlay, withTimeout } from "./overlay";
import { isTestMode } from "./runtime";

type AdsSdk = NonNullable<ReturnType<typeof loadAdsSdk>>;
type Kind = "rewarded" | "interstitial";

const UNIT_IDS: Record<Kind, string> = {
  rewarded: "ca-app-pub-4432010611800941/7009959268",
  interstitial: "ca-app-pub-4432010611800941/8763755918",
};

/**
 * Intersticial: cada minuto toca uno (en toda la app, cuenta desde el último anuncio de pantalla completa), pero no
 * sale en ese momento: espera a una pausa, es decir, la pantalla de inicio, la de nivel perdido o la de nivel
 * superado. Nunca mientras corre el reloj de un nivel. El anuncio con premio solo sale cuando lo pide para
 * conseguir energía (y también reinicia la cuenta).
 */
export const AD_EVERY_MS = 60 * 1000;
const LOAD_TIMEOUT_MS = 15_000;

let sdk: AdsSdk | null = null;
let ready = false;
let starting: Promise<boolean> | null = null;
let showing = false;

const prepareSdk = async (onPrivacyOptions: (required: boolean) => void) => {
  if (isTestMode) return false;
  try {
    sdk = loadAdsSdk() as AdsSdk;
    const { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus, MaxAdContentRating, default: mobileAds } = sdk;

    // El consentimiento (Europa, Reino Unido…) va antes que cualquier anuncio.
    await AdsConsent.gatherConsent().catch(() => null);
    const consent = await AdsConsent.getConsentInfo();
    onPrivacyOptions(
      consent.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
    );
    if (!consent.canRequestAds) return false;

    await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.PG });
    await mobileAds().initialize();
    return true;
  } catch (error) {
    console.warn("Anuncios no disponibles:", error);
    return false;
  }
};

export const startAds = (onPrivacyOptions: (required: boolean) => void = () => {}): Promise<boolean> => {
  starting ??= prepareSdk(onPrivacyOptions).then((ok) => {
    ready = ok;
    if (ok) interstitial.load().catch(() => {});
    else starting = null; // Sin red no hay consentimiento: se reintenta al pedir un anuncio.
    return ok;
  });
  return starting;
};

export const showPrivacyOptions = async () => {
  await sdk?.AdsConsent.showPrivacyOptionsForm().catch(() => null);
};

/** Un anuncio de pantalla completa: se carga antes, se muestra una vez y se repone. */
const createSlot = (kind: Kind) => {
  let show: (() => Promise<boolean>) | null = null;
  let loading: Promise<void> | null = null;

  const request = () =>
    new Promise<void>((resolve, reject) => {
      if (!sdk || !ready) return reject(new Error("SDK sin iniciar"));
      const { AdEventType, InterstitialAd, RewardedAd, RewardedAdEventType, TestIds } = sdk;
      const options = { requestNonPersonalizedAdsOnly: true };
      const test = kind === "rewarded" ? TestIds.REWARDED : TestIds.INTERSTITIAL;
      // En desarrollo siempre anuncios de prueba: los reales pueden costar la cuenta.
      const unitId = __DEV__ ? test : UNIT_IDS[kind];
      const isRewarded = kind === "rewarded";
      const ad = isRewarded
        ? RewardedAd.createForAdRequest(unitId, options)
        : InterstitialAd.createForAdRequest(unitId, options);

      let earned = false;
      let finish: ((earned: boolean) => void) | null = null;
      let watch: ReturnType<typeof watchOverlay> | null = null;
      const timeout = setTimeout(() => {
        ad.removeAllListeners();
        reject(new Error("Tiempo agotado"));
      }, LOAD_TIMEOUT_MS);

      // Con premio devuelve si se ganó; el intersticial, si llegó a verse.
      const end = (seen: boolean) => {
        show = null;
        watch?.stop();
        ad.removeAllListeners();
        finish?.(isRewarded ? earned : seen);
      };

      const on = ad.addAdEventListener.bind(ad) as (type: string, listener: () => void) => () => void;
      on(isRewarded ? RewardedAdEventType.LOADED : AdEventType.LOADED, () => {
        clearTimeout(timeout);
        show = () =>
          new Promise<boolean>((done) => {
            finish = done;
            // Si Android quita el anuncio sin avisar, el juego sigue igual en lugar de quedarse esperando.
            watch = watchOverlay(AppState, end);
            ad.show().catch(() => end(false));
          });
        resolve();
      });
      if (isRewarded) on(RewardedAdEventType.EARNED_REWARD, () => (earned = true));
      on(AdEventType.OPENED, () => watch?.opened());
      on(AdEventType.CLOSED, () => end(true));
      on(AdEventType.ERROR, () => {
        clearTimeout(timeout);
        end(false);
        reject(new Error("Sin anuncio"));
      });
      ad.load();
    });

  const load = async () => {
    if (show) return;
    loading ??= request().finally(() => (loading = null));
    return loading;
  };

  return { load, isReady: () => show !== null, present: () => show?.() ?? Promise.resolve(false) };
};

const rewarded = createSlot("rewarded");
const interstitial = createSlot("interstitial");

/** Deja listo el anuncio al abrir la ventana de energía, para no esperar al tocar. */
export const preloadRewarded = async () => {
  if (isTestMode) return;
  if (await startAds()) await rewarded.load().catch(() => {});
};

export type RewardResult = "earned" | "closed" | "failed";

/** Muestra el anuncio con premio. La espera máxima es solo para cargarlo, no para verlo. */
export const showRewarded = async (): Promise<RewardResult> => {
  // Expo Go y la web no tienen AdMob: se comportan como sin internet y sale el anuncio propio.
  if (isTestMode) return "failed";
  try {
    if (!(await withTimeout(startAds(), LOAD_TIMEOUT_MS, false))) return "failed";
    await rewarded.load();
    return (await rewarded.present()) ? "earned" : "closed";
  } catch {
    return "failed";
  }
};

/** Pregunta a la dirección de comprobación de Google, con una espera corta. */
const ping = async (): Promise<boolean> => {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 3000);
  try {
    const res = await fetch("https://clients3.google.com/generate_204", { method: "HEAD", signal: abort.signal, cache: "no-store" });
    return res.status === 204 || res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * ¿Hay internet? Lo dice el sistema al instante; solo si aún no lo sabe se hace la comprobación corta.
 * En Expo Go y la web no hay AdMob, así que cuentan como sin internet y sale el anuncio propio.
 */
export const isOnline = async (): Promise<boolean> => {
  if (isTestMode) return false;
  try {
    const state = await withTimeout<Network.NetworkState>(Network.getNetworkStateAsync(), 1500, {});
    if (state.isConnected === false || state.isInternetReachable === false) return false;
    if (state.isInternetReachable === true) return true;
  } catch {}
  return ping();
};

/**
 * - `shown`: salió el anuncio real.
 * - `offline`: no hay internet (o es Expo Go), así que toca el anuncio propio.
 * - `skip`: hay internet pero el real aún no está listo; esta vez no sale nada y queda cargando para la próxima.
 */
export type InterstitialResult = "shown" | "offline" | "skip";

/** Anuncio de pantalla completa. Nunca hace esperar a que cargue el real. */
export const showInterstitial = async (): Promise<InterstitialResult> => {
  if (isTestMode) return "offline";
  if (showing) return "skip";
  if (ready && interstitial.isReady()) {
    showing = true;
    const shown = await interstitial.present().finally(() => (showing = false));
    interstitial.load().catch(() => {});
    if (shown) return "shown";
  } else if (ready) {
    interstitial.load().catch(() => {});
  } else {
    startAds().catch(() => {});
  }
  return (await isOnline()) ? "skip" : "offline";
};
