import * as StoreReview from "expo-store-review";
import { Linking } from "react-native";

import { isTestMode } from "./runtime";
import { STORE_URL } from "./share";

/** Si en este tiempo no ha salido la ventana, se sigue sin ella. */
const WAIT_MS = 3000;

/** En Expo Go y en la web no hay ventana de reseñas; tampoco en un teléfono sin Google Play. */
export const reviewAvailable = async () => !isTestMode && (await StoreReview.isAvailableAsync().catch(() => false));

/**
 * Pide a Google Play su ventana para poner estrellas sin salir del juego. Google decide si sale (limita cuántas veces la ve
 * cada persona) y nunca dice si se calificó, así que no se puede premiar ni insistir. Termina al cerrarse, o si tarda.
 */
export const askReview = () =>
  Promise.race([StoreReview.requestReview().catch(() => {}), new Promise<void>((done) => setTimeout(done, WAIT_MS))]);

/** La ficha del juego, en la app de Google Play si está. */
export const openStorePage = () => {
  Linking.openURL(STORE_URL.replace("https://play.google.com/store/apps/", "market://")).catch(() => Linking.openURL(STORE_URL).catch(() => {}));
};
