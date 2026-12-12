import { isRunningInExpoGo } from "expo";
import { Platform } from "react-native";

/**
 * Expo Go y la web no traen los módulos de AdMob ni de Google Play Billing.
 * Ahí el juego corre en modo prueba: sin anuncios ni compras.
 */
export const isTestMode = Platform.OS === "web" || isRunningInExpoGo();
