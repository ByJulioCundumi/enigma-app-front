import * as Network from "expo-network";

/** Al perder la señal se espera un poco antes de darla por perdida: cambiar de Wi-Fi a datos la corta un instante. */
const LOST_MS = 2500;

const hasInternet = (state: Network.NetworkState) => state.isConnected !== false && state.isInternetReachable !== false;

/** Avisa de si hay internet, al empezar y con cada cambio. Devuelve cómo dejar de vigilar. */
export const watchNetwork = (onChange: (online: boolean) => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const update = (state: Network.NetworkState) => {
    if (stopped) return;
    clearTimeout(timer);
    if (hasInternet(state)) onChange(true);
    else timer = setTimeout(() => onChange(false), LOST_MS);
  };
  const subscription = Network.addNetworkStateListener(update);
  Network.getNetworkStateAsync().then(update, () => {});
  return () => {
    stopped = true;
    clearTimeout(timer);
    subscription.remove();
  };
};
