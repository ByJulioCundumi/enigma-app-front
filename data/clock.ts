/** Reloj de un nivel: cuándo se acaba (ms) y cuántos segundos se han dado en total. `endsAt` null: aún no ha empezado. */
export interface Clock {
  endsAt: number | null;
  total: number;
}

/** Segundos que quedan. Si atrasan el reloj del teléfono, nunca queda más de lo que se dio. */
export const secondsLeft = ({ endsAt, total }: Clock, now: number) =>
  endsAt === null ? total : Math.min(total, Math.max(0, Math.ceil((endsAt - now) / 1000)));
