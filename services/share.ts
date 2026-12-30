import { Share } from "react-native";

/** Enlace a la ficha de Enigma en Google Play. */
export const STORE_URL = "https://play.google.com/store/apps/details?id=com.enigma.guesstheword";

/** Abre el menú de compartir del teléfono con el mensaje y el enlace de Play. Dice si se abrió: Android no cuenta si después llegó a enviarse. */
export const shareWithLink = (message: string, dialogTitle: string): Promise<boolean> =>
  Share.share({ message: `${message}\n${STORE_URL}`, url: STORE_URL, title: "Enigma" }, { dialogTitle })
    // En la web no dice nada al terminar.
    .then((result: { action: string } | undefined) => result?.action !== Share.dismissedAction)
    .catch(() => false);
