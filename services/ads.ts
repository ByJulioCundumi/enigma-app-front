import { loadAdsSdk } from "./adsNative";
import { isTestMode } from "./runtime";

type AdsSdk = NonNullable<ReturnType<typeof loadAdsSdk>>;
type Kind = "rewarded" | "interstitial";

const UNIT_IDS: Record<Kind, string> = {
  rewarded: "ca-app-pub-4432010611800941/7009959268",
  interstitial: "ca-app-pub-4432010611800941/8763755918",
};

/**
 * Intersticial: cada minuto en el inicio. En la partida, al entrar, cada vez que se pierde y cada 2 minutos aunque
 * siga pasando niveles; ese se guarda para una pausa (nivel superado o perdido) y solo sale jugando si lleva
 * 2 minutos atascado en el mismo nivel. El anuncio con premio solo sale cuando lo pide para conseguir energía.
 */
export const HOME_AD_EVERY_MS = 60 * 1000;
export const GAME_AD_EVERY_MS = 2 * 60 * 1000;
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
      const timeout = setTimeout(() => {
        ad.removeAllListeners();
        reject(new Error("Tiempo agotado"));
      }, LOAD_TIMEOUT_MS);

      const end = () => {
        show = null;
        ad.removeAllListeners();
        finish?.(earned);
      };

      const on = ad.addAdEventListener.bind(ad) as (type: string, listener: () => void) => () => void;
      on(isRewarded ? RewardedAdEventType.LOADED : AdEventType.LOADED, () => {
        clearTimeout(timeout);
        show = () =>
          new Promise<boolean>((done) => {
            finish = done;
            ad.show().catch(end);
          });
        resolve();
      });
      if (isRewarded) on(RewardedAdEventType.EARNED_REWARD, () => (earned = true));
      on(AdEventType.CLOSED, () => {
        end();
      });
      on(AdEventType.ERROR, () => {
        clearTimeout(timeout);
        end();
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
    if (!(await startAds())) return "failed";
    await rewarded.load();
    return (await rewarded.present()) ? "earned" : "closed";
  } catch {
    return "failed";
  }
};

/**
 * Anuncio de pantalla completa. Nunca hace esperar a que cargue: si no hay uno listo, devuelve false
 * y deja otro cargando para la próxima vez.
 */
export const showInterstitial = async (): Promise<boolean> => {
  if (isTestMode || showing) return false;
  if (!ready) {
    startAds().catch(() => {});
    return false;
  }
  let shown = false;
  if (interstitial.isReady()) {
    showing = true;
    shown = await interstitial.present().finally(() => (showing = false));
  }
  interstitial.load().catch(() => {});
  return shown;
};
