import { Share } from "react-native";

/** Enlace a la ficha de Enigma en Google Play. */
export const STORE_URL = "https://play.google.com/store/apps/details?id=com.enigma.guesstheword";

/** Abre el menú de compartir del teléfono con el mensaje y el enlace de Play. Si se cierra o falla, no pasa nada. */
export const shareWithLink = (message: string, dialogTitle: string) => {
  Share.share({ message: `${message}\n${STORE_URL}`, url: STORE_URL, title: "Enigma" }, { dialogTitle }).catch(() => {});
};
