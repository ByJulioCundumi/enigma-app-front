/** Carga el SDK solo al llamarla: en Expo Go importarlo cerraría la app. */
export const loadAdsSdk = () =>
  require("react-native-google-mobile-ads") as typeof import("react-native-google-mobile-ads");
