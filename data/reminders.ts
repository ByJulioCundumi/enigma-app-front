import { dayOf } from "./progress.ts";

/**
 * Los avisos para volver a jugar: uno al día, y solo los días en que no ha entrado. El día en que se le acabaría la racha,
 * el aviso es para no perderla.
 */

/** Días seguidos que quedan programados, desde mañana. Al abrir el juego se rehacen; tras un mes sin volver ya no se insiste. */
export const REMINDER_DAYS = 30;
/** Nunca antes ni después de estas horas. */
export const FIRST_HOUR = 10;
export const LAST_HOUR = 20;
/** Niveles superados antes de ofrecerlos: primero que conozca el juego. */
export const REMINDERS_FROM = 3;

/** Cuándo salen, contando desde `now`: a la hora a la que suele jugar, llevada al horario permitido. */
export const reminderTimes = (now: Date): Date[] =>
  Array.from({ length: REMINDER_DAYS }, (_, i) => {
    const at = new Date(now);
    at.setDate(at.getDate() + i + 1);
    if (at.getHours() < FIRST_HOUR) at.setHours(FIRST_HOUR, 0, 0, 0);
    else if (at.getHours() >= LAST_HOUR) at.setHours(LAST_HOUR, 0, 0, 0);
    return at;
  });

/** La hora del aviso de la racha: tarde, por si juega antes, pero con tiempo de sobra hasta la medianoche. */
export const STREAK_HOUR = LAST_HOUR;

/** Cuándo se acaba la racha si no juega: la noche del día siguiente al último jugado. null si no hay racha o ya pasó esa hora. */
export const streakTime = (now: Date, { days, lastDay }: { days: number; lastDay: number }): Date | null => {
  const left = lastDay + 1 - dayOf(now);
  if (days <= 0 || left < 0 || left > 1) return null;
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + left, STREAK_HOUR);
  return at > now ? at : null;
};

/** Todos los avisos por orden. El de la racha ocupa el sitio del de ese día: nunca salen dos. */
export const reminderPlan = (now: Date, streak: { days: number; lastDay: number }): { at: Date; streak: boolean }[] => {
  const last = streakTime(now, streak);
  const others = reminderTimes(now).filter((at) => !last || dayOf(at) !== dayOf(last)).map((at) => ({ at, streak: false }));
  return last ? [{ at: last, streak: true }, ...others] : others;
};

/** Lo que cabe en el título de un aviso sin que Android lo corte; las letras chinas, japonesas y coreanas ocupan el doble. */
const TITLE_ROOM = 34;
const room = (text: string) => Array.from(text).reduce((sum, c) => sum + (c >= "\u1100" ? 2 : 1), 0);

const cover = (clues: readonly string[], hidden: readonly number[]) => clues.map((clue, i) => (hidden.includes(i) ? "❓" : clue));
/** Las cuatro pistas en una línea. */
export const reminderLine = (clues: readonly string[], hidden: readonly number[]) => cover(clues, hidden).join(" · ");

/**
 * El aviso: primero las cuatro pistas y después la pregunta. Si no caben en el título, las dos últimas bajan a la línea de la
 * pregunta. Las que siguen boca abajo en el juego (se pagan con energía) tampoco se enseñan aquí.
 */
export const reminderText = (clues: readonly string[], hidden: readonly number[], question: string) => {
  const shown = cover(clues, hidden);
  const all = shown.join(" · ");
  if (room(all) <= TITLE_ROOM) return { title: all, body: question };
  return { title: shown.slice(0, 2).join(" · "), body: `${shown.slice(2).join(" · ")}\n${question}` };
};
