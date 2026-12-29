/** Lo que se necesita de AppState; sin react-native, para poder probarlo. */
export type AppStateLike = {
  addEventListener: (type: "change", listener: (state: string) => void) => { remove: () => void };
};

/** Al volver a la app, lo que se espera al aviso de cierre antes de darlo por perdido. */
export const CLOSE_GRACE_MS = 1500;
/** Lo que se espera a que aparezca; pasado esto, no va a salir. */
export const OPEN_LIMIT_MS = 10_000;

/**
 * Vigila una pantalla nativa que tapa el juego (un anuncio, el pago de Google Play). Mientras está puesta, la app
 * consta en segundo plano. Android puede quitarla sin avisar: por ejemplo, si el jugador sale a mitad de un anuncio y
 * vuelve tocando el icono. Sin esta vigilancia el juego seguiría esperando un cierre que no llega, con los botones
 * bloqueados. `onGone(seen)` se llama una sola vez, si ya no está (o no salió) y nadie avisó; `seen`: llegó a verse.
 */
export const watchOverlay = (
  app: AppStateLike,
  onGone: (seen: boolean) => void,
  { grace = CLOSE_GRACE_MS, open = OPEN_LIMIT_MS } = {}
) => {
  let seen = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    subscription.remove();
  };
  const wait = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      stop();
      onGone(seen);
    }, ms);
  };
  /** Ya está a la vista: desde aquí puede durar lo que haga falta. */
  const opened = () => {
    if (seen) return;
    seen = true;
    clearTimeout(timer);
  };
  const subscription = app.addEventListener("change", (state) => {
    if (state === "active") {
      if (seen) wait(grace);
      return;
    }
    seen = true;
    clearTimeout(timer);
  });
  wait(open);
  return { opened, stop };
};

/** El resultado de `promise`, o `fallback` si tarda más de `ms`: nada debe dejar el juego esperando para siempre. */
export const withTimeout = <T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> => {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};
