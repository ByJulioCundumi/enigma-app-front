import type { Purchase } from "expo-iap";
import { AppState } from "react-native";

import { ENERGY_PACKS, findPack } from "@/data/energy";
import type { TextKey } from "@/i18n/texts";
import { creditPack, revokeVip, setPackPrices, setStoreBusy, setStoreMessage, setVipPrice, unlockVip } from "@/store/slices";
import { persistor, type AppThunk } from "@/store/store";
import { saveToCloud } from "./cloud";
import { loadIapSdk } from "./iapNative";
import { watchOverlay, withTimeout } from "./overlay";
import { isTestMode } from "./runtime";

/** VIP: sin anuncios y recarga en 10 segundos, para siempre. Compra única. */
const PRODUCT_ID = "enigma_vip_unlock";
/** Precio de referencia. El que se cobra es el de Play Console y sustituye a este. */
export const DEFAULT_PRICE = "US$4.99";
const SKUS = [PRODUCT_ID, ...ENERGY_PACKS.map((p) => p.id)];

type IapSdk = NonNullable<ReturnType<typeof loadIapSdk>>;
let sdk: IapSdk | null = null;
let connecting: Promise<boolean> | null = null;

const message = (key: TextKey, ok = false) => setStoreMessage({ key, ok });

/** Clave única de cada compra: el token de Google Play (el id puede repetirse o faltar según la versión de la tienda). */
const purchaseKey = (purchase: Purchase) => purchase.purchaseToken || purchase.id;

/**
 * Escribe la partida en el teléfono antes de cerrar la compra con Google: si la app se cierra justo después,
 * lo comprado ya está guardado. Sin esto, redux-persist podía tardar un momento y la compra quedaba consumida sin sumar.
 */
const saveNow = () => persistor.flush().catch((e) => console.warn("persist flush", e));

/**
 * Entrega lo comprado y confirma la compra (sin confirmar, Google la devuelve a los 3 días).
 * La energía se suma antes de consumir la compra y cada compra se suma una sola vez: si la app se cierra
 * entre medias, al volver a abrirla Google la entrega otra vez y solo se termina de consumir.
 */
const deliver =
  (purchase: Purchase): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    if (purchase.purchaseState !== "purchased") return false;
    if (purchase.productId === PRODUCT_ID) {
      dispatch(unlockVip());
      await saveNow();
      // Confirmarla una sola vez: las ya confirmadas vuelven en cada «Restaurar» y no hace falta tocarlas.
      if (!("isAcknowledgedAndroid" in purchase && purchase.isAcknowledgedAndroid)) {
        await sdk?.finishTransaction({ purchase, isConsumable: false }).catch((e) => console.warn("finishTransaction", e));
      }
      dispatch(saveToCloud());
      return true;
    }
    const pack = findPack(purchase.productId);
    if (!pack) return false;
    dispatch(creditPack(purchaseKey(purchase), pack.energy * Math.max(1, purchase.quantity || 1)));
    await saveNow();
    // Se guarda en la nube enseguida: la energía comprada no se pierde aunque desinstale la app.
    dispatch(saveToCloud());
    await sdk?.finishTransaction({ purchase, isConsumable: true }).catch((e) => console.warn("finishTransaction", e));
    return true;
  };

/**
 * Entrega todo lo pendiente: el VIP comprado y los paquetes que no llegaron a consumirse.
 * Si Google Play responde y el VIP ya no está entre las compras (reembolso o anulación), se le quita al jugador.
 */
const findOwned = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
  if (!sdk) return false;
  // Si falla (sin conexión con la tienda), lanza y no se toca nada: solo se quita el VIP con una respuesta de Google.
  const purchases = await sdk.getAvailablePurchases();
  let vip = false;
  for (const purchase of purchases) if ((await dispatch(deliver(purchase))) && purchase.productId === PRODUCT_ID) vip = true;
  const pendingVip = purchases.some((p) => p.productId === PRODUCT_ID && p.purchaseState === "pending");
  if (!vip && !pendingVip && getState().vip.isVip) {
    dispatch(revokeVip());
    await saveNow();
    dispatch(saveToCloud());
  }
  return vip;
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
      const products = (await sdk.fetchProducts({ skus: SKUS, type: "in-app" })) ?? [];
      const prices: Record<string, string> = {};
      const values: Record<string, number> = {};
      for (const product of products) {
        if (product.displayPrice) prices[product.id] = product.displayPrice;
        if (product.price) values[product.id] = product.price;
      }
      if (prices[PRODUCT_ID]) dispatch(setVipPrice(prices[PRODUCT_ID]));
      dispatch(setPackPrices({ prices, values }));
      return true;
    } catch (error) {
      console.warn("Google Play Billing no disponible:", error);
      connecting = null; // Permite reintentar al tocar comprar.
      return false;
    }
  })();
  return connecting;
};

/** Lo que se espera a la tienda cuando el jugador toca comprar o restaurar: la ventana no se puede cerrar mientras tanto. */
const STORE_LIMIT_MS = 15_000;

/** Al abrir la app: conecta con la tienda y entrega en silencio lo pendiente (VIP y energía). */
export const startStore = (): AppThunk<Promise<void>> => async (dispatch) => {
  if (await dispatch(connect())) await dispatch(findOwned()).catch(() => false);
};

const buy =
  (sku: string): AppThunk<Promise<void>> =>
  async (dispatch) => {
    dispatch(setStoreMessage(null));
    dispatch(setStoreBusy(true));
    if (!(await withTimeout(dispatch(connect()), STORE_LIMIT_MS, false)) || !sdk) {
      dispatch(message(isTestMode ? "testModeStore" : "storeUnavailable"));
      return;
    }
    let watch: ReturnType<typeof watchOverlay> | undefined;
    try {
      // Si la ventana de pago desaparece sin respuesta, se libera la tienda; una compra que llegue después la entrega
      // igual purchaseUpdatedListener.
      const gone = new Promise<void>((resolve) => {
        watch = watchOverlay(AppState, () => resolve(), { grace: 5000, open: 20_000 });
      });
      await Promise.race([
        sdk.requestPurchase({ type: "in-app", request: { apple: { sku }, google: { skus: [sku] } } }),
        gone,
      ]);
    } catch (error: any) {
      dispatch(sdk.isUserCancelledError(error) ? setStoreMessage(null) : message("purchaseError"));
    } finally {
      watch?.stop();
      dispatch(setStoreBusy(false));
    }
  };

export const buyVip = () => buy(PRODUCT_ID);
/** Compra un paquete de energía; se suma al confirmarse el pago. */
export const buyPack = (id: string) => buy(id);

export const restoreVip = (): AppThunk<Promise<void>> => async (dispatch) => {
  dispatch(setStoreMessage(null));
  dispatch(setStoreBusy(true));
  try {
    if (!(await withTimeout(dispatch(connect()), STORE_LIMIT_MS, false))) {
      dispatch(message(isTestMode ? "testModeStore" : "storeUnavailable"));
      return;
    }
    const owned = await dispatch(findOwned());
    dispatch(message(owned ? "restoreOk" : "restoreNone", owned));
  } catch {
    dispatch(message("storeUnavailable"));
  }
};
