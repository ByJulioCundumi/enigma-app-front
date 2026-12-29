import { cloudView } from "@/data/cloudView";
import { solvedTotal } from "@/data/progress";
import { useUnsaved } from "./useUnsaved";
import { useText } from "@/i18n/useText";
import { useAppSelector } from "@/store/store";

/** El estado del progreso en la nube, con el texto ya listo: guardado, dice a qué hora. */
export const useCloudView = () => {
  const t = useText();
  const language = useAppSelector((s) => s.language.language);
  const { cloud, cloudSync, cloudAhead, cloudBusy, cloudSavedAt, online } = useAppSelector((s) => s.ui);
  const fresh = useAppSelector((s) => solvedTotal(s.progress.langs) === 0);
  const unsaved = useUnsaved() > 0;
  const view = cloudView({ cloud, sync: cloudSync, ahead: cloudAhead, fresh, offline: !online, unsaved });
  const at = view.text === "syncSaved" && cloudSavedAt !== null ? new Date(cloudSavedAt) : null;
  const status = at ? t("syncSavedAt", { t: at.toLocaleTimeString(language, { hour: "numeric", minute: "2-digit" }) }) : t(view.text);
  return { ...view, status, working: cloudBusy || view.text === "syncSaving" };
};
