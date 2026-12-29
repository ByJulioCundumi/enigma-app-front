import type { TextKey } from "../i18n/texts";
import type { CloudStatus, CloudSync } from "../store/slices";

/** Lo único que puede hacer falta: conectar para guardar, traer lo que hay en la nube, guardar ya o reintentar. */
export type CloudAction = "connect" | "restore" | "recover" | "save" | "retry";
export type CloudTone = "ok" | "info" | "warn" | "bad";
export type CloudView = {
  text: TextKey;
  tone: CloudTone;
  /** Una explicación bajo el estado, cuando hay algo que decidir. */
  hint: TextKey | null;
  /** El botón que toca, o ninguno: con todo guardado no hay nada que pulsar. */
  action: CloudAction | null;
};

type Input = {
  cloud: CloudStatus;
  sync: CloudSync;
  /** La nube tiene progreso que este teléfono no. */
  ahead: boolean;
  /** En este teléfono aún no se ha superado ningún nivel: no hay nada que guardar, quizá sí que recuperar. */
  fresh: boolean;
  /** No hay internet. */
  offline: boolean;
  /** Superó niveles que aún no están en la nube. */
  unsaved: boolean;
};

/** Qué decir y qué ofrecer según cómo esté el progreso en la nube. */
export const cloudView = ({ cloud, sync, ahead, fresh, offline, unsaved }: Input): CloudView => {
  if (cloud === "checking") return { text: "syncSaving", tone: "info", hint: null, action: null };
  if (cloud === "unavailable") return { text: "syncLocal", tone: "warn", hint: "cloudUnavailable", action: null };
  // Sin internet no hay nada que pulsar: se guarda solo en cuanto vuelva.
  if (offline) return { text: "syncOffline", tone: unsaved ? "warn" : "info", hint: unsaved ? "syncOfflineHint" : null, action: null };
  if (cloud === "signedOut")
    return fresh
      ? { text: "syncSignedOut", tone: "warn", hint: "cloudBackHint", action: "restore" }
      : { text: "syncSignedOut", tone: "warn", hint: "cloudHint", action: "connect" };
  if (sync === "saving") return { text: "syncSaving", tone: "info", hint: null, action: null };
  if (ahead) return { text: "syncAhead", tone: "warn", hint: null, action: "recover" };
  if (sync === "error") return { text: "syncError", tone: "bad", hint: null, action: "retry" };
  if (sync === "saved") return { text: "syncSaved", tone: "ok", hint: null, action: null };
  return { text: "syncPending", tone: "info", hint: null, action: "save" };
};
