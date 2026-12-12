import type { Purchase } from "expo-iap";

import { loadIapSdk } from "./iapNative";
import { isTestMode } from "./runtime";
import { setStoreBusy, setStoreMessage, setVipPrice, unlockVip } from "@/store/slices";
import type { AppThunk } from "@/store/store";
import type { TextKey } from "@/i18n/texts";

const PRODUCT_ID = "enigma_vip_unlock";
/** Precio de referencia. El que se cobra es el de Play Console y sustituye a este. */
export const DEFAULT_PRICE = "US$9.99";

type IapSdk = NonNullable<ReturnType<typeof loadIapSdk>>;
let sdk: IapSdk | null = null;
let connecting: Promise<boolean> | null = null;

const message = (key: TextKey, ok = false) => setStoreMessage({ key, ok });

/** Entrega el VIP y confirma la compra; sin confirmar, Google la devuelve a los 3 días. */
const deliver =
  (purchase: Purchase): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    if (purchase.productId !== PRODUCT_ID || purchase.purchaseState !== "purchased") return false;
    dispatch(unlockVip());
    await sdk?.finishTransaction({ purchase, isConsumable: false }).catch((e) => console.warn("finishTransaction", e));
    return true;
  };

const findOwned = (): AppThunk<Promise<boolean>> => async (dispatch) => {
  const purchases = (await sdk?.getAvailablePurchases()) ?? [];
  for (const purchase of purchases) if (await dispatch(deliver(purchase))) return true;
  return false;
};

const connect = (): AppThunk<Promise<boolean>> => (dispatch) => {
  if (isTestMode) return Promise.resolve(false);
  connecting ??= (async () => {
    try {
      if (!sdk) {
        const iap = loadIapSdk() as IapSdk;
        sdk = iap;
        iap.purchaseUpdatedListener(async (purchase) => {
          if (purchase.purchaseState === "pending") return dispatch(message("purchasePending", true));
          if (await dispatch(deliver(purchase))) dispatch(message("purchaseOk", true));
          else dispatch(setStoreBusy(false));
        });
        iap.purchaseErrorListener((error) => {
          const cancelled = error.code === iap.ErrorCode.UserCancelled;
          dispatch(cancelled ? setStoreMessage(null) : message("purchaseError"));
        });
      }
      await sdk.initConnection();
      const products = await sdk.fetchProducts({ skus: [PRODUCT_ID], type: "in-app" });
      const price = products?.find((p) => p.id === PRODUCT_ID)?.displayPrice;
      if (price) dispatch(setVipPrice(price));
      return true;
    } catch (error) {
      console.warn("Google Play Billing no disponible:", error);
      connecting = null; // Permite reintentar al tocar comprar.
      return false;
    }
  })();
  return connecting;
};

/** Al abrir la app: conecta con la tienda y recupera una compra anterior sin avisos. */
export const startStore = (): AppThunk<Promise<void>> => async (dispatch) => {
  if (await dispatch(connect())) await dispatch(findOwned()).catch(() => false);
};

export const buyVip = (): AppThunk<Promise<void>> => async (dispatch) => {
  dispatch(setStoreMessage(null));
  dispatch(setStoreBusy(true));
  if (!(await dispatch(connect())) || !sdk) {
    dispatch(message(isTestMode ? "testModeStore" : "storeUnavailable"));
    return;
  }
  try {
    await sdk.requestPurchase({
      type: "in-app",
      request: { apple: { sku: PRODUCT_ID }, google: { skus: [PRODUCT_ID] } },
    });
  } catch (error: any) {
    dispatch(sdk.isUserCancelledError(error) ? setStoreMessage(null) : message("purchaseError"));
  } finally {
    dispatch(setStoreBusy(false));
  }
};

export const restoreVip = (): AppThunk<Promise<void>> => async (dispatch) => {
  dispatch(setStoreMessage(null));
  dispatch(setStoreBusy(true));
  try {
    if (!(await dispatch(connect()))) {
      dispatch(message(isTestMode ? "testModeStore" : "storeUnavailable"));
      return;
    }
    const owned = await dispatch(findOwned());
    dispatch(message(owned ? "restoreOk" : "restoreNone", owned));
  } catch {
    dispatch(message("storeUnavailable"));
  }
};
