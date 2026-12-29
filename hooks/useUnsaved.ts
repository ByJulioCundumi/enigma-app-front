import { unsavedLevels } from "@/data/unsaved";
import { useAppSelector } from "@/store/store";

/** Niveles superados sin internet que aún no están en la nube; 0 con conexión, o donde no hay Google Play Juegos. */
export const useUnsaved = () =>
  useAppSelector(({ ui, account, progress }) => {
    if (ui.online || ui.cloud === "unavailable" || ui.cloud === "checking") return 0;
    // Partida de una versión anterior, ya conectada: no se sabe qué se guardó hasta que vuelva a guardarse.
    if (!account.saved && account.playerId) return 0;
    return unsavedLevels(progress.langs, account.saved ?? {});
  });
