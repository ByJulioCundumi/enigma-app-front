/** Carga el SDK solo al llamarla: en Expo Go importarlo cerraría la app. */
export const loadIapSdk = () => require("expo-iap") as typeof import("expo-iap");
