import { useEffect } from "react";

import { getLevel, isGameCompleted } from "@/data/levels";
import { reminderLine, reminderText } from "@/data/reminders";
import { useText } from "@/i18n/useText";
import { remindersAllowed, scheduleReminders } from "@/services/reminders";
import { setReminders } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { useAppActive } from "./useAppActive";
import { useHiddenClues } from "./useHiddenClues";
import { useProgress } from "./useProgress";

/**
 * Mantiene programados los avisos con el enigma que toca. Se rehacen al abrir el juego, al salir y al cambiar de nivel o de
 * idioma, desde el día siguiente: el día que ya ha entrado no sale ninguno, salvo que se vaya sin jugar y esa noche pierda la racha.
 */
export function useReminders() {
  const t = useText();
  const dispatch = useAppDispatch();
  const active = useAppActive();
  const enabled = useAppSelector((s) => s.reminders.enabled);
  const language = useAppSelector((s) => s.language.language);
  const progress = useProgress();
  const level = getLevel(language, progress.level, progress);
  const { hidden } = useHiddenClues(language, progress, level.number);
  // Con el idioma completado no hay enigma pendiente que enseñar.
  const pending = enabled && !isGameCompleted(language, progress.level);
  const { title, body } = reminderText(level.clues, hidden, t("remindNotice"));
  const channel = t("reminders");
  const { days, lastDay } = progress;
  const streakTitle = t("remindStreak", { n: days });
  const streakBody = `${t("remindStreakBody")}\n${reminderLine(level.clues, hidden)}`;

  // Pudo quitar el permiso en los ajustes del teléfono: el interruptor lo refleja.
  useEffect(() => {
    if (!enabled || !active) return;
    remindersAllowed().then((allowed) => {
      if (!allowed) dispatch(setReminders(false));
    });
  }, [enabled, active, dispatch]);

  useEffect(() => {
    scheduleReminders(pending ? { title, body, channel, streak: { title: streakTitle, body: streakBody, days, lastDay } } : null);
  }, [pending, active, title, body, channel, streakTitle, streakBody, days, lastDay]);
}
