/** Lo que sobresale cada bulto de la nube, y lo que mide de lado a lado, más o menos. */
const BULGE = 6;
const LOBE = 25;
/** No todos los bultos miden lo mismo: así parece una nube y no un sello. */
const UNEVEN = [1, 1.3, 0.85, 1.15, 0.95, 1.25, 0.8];

const n = (value: number) => Math.round(value * 100) / 100;

/** El contorno de una nube que llena una caja de `width` por `height`: bultos alrededor de un rectángulo redondeado. */
export const cloudPath = (width: number, height: number) => {
  const w = width - BULGE * 2;
  const h = height - BULGE * 2;
  if (w <= 0 || h <= 0) return "";
  const r = Math.min(w, h, 28) / 2;
  const [across, down, corner] = [w - r * 2, h - r * 2, (Math.PI / 2) * r];
  /** El punto a una distancia del principio, siguiendo el borde como el reloj desde arriba a la izquierda. */
  const at = (distance: number) => {
    let d = distance;
    const sides = [
      { long: across, x: r, y: 0, dx: 1, dy: 0 },
      { long: down, x: w, y: r, dx: 0, dy: 1 },
      { long: across, x: w - r, y: h, dx: -1, dy: 0 },
      { long: down, x: 0, y: h - r, dx: 0, dy: -1 },
    ];
    for (const { long, x, y, dx, dy } of sides) {
      if (d <= long) return [x + dx * d, y + dy * d];
      d -= long;
      if (d <= corner) {
        const turn = d / r;
        const [ahead, aside] = [Math.sin(turn) * r, (1 - Math.cos(turn)) * r];
        return [x + dx * (long + ahead) - dy * aside, y + dy * (long + ahead) + dx * aside];
      }
      d -= corner;
    }
    return [r, 0];
  };

  const around = (across + down + corner * 2) * 2;
  const count = Math.max(6, Math.round(around / LOBE));
  const sizes = Array.from({ length: count }, (_, i) => UNEVEN[i % UNEVEN.length]);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  const points = [at(0)];
  let walked = 0;
  for (const size of sizes.slice(0, -1)) points.push(at(((walked += size) / total) * around));

  const place = ([x, y]: number[]) => `${n(x + BULGE)} ${n(y + BULGE)}`;
  const lobes = points.map((from, i) => {
    const to = points[(i + 1) % count];
    const half = Math.hypot(to[0] - from[0], to[1] - from[1]) / 2;
    const radius = n((half ** 2 + BULGE ** 2) / (BULGE * 2));
    return `A${radius} ${radius} 0 0 1 ${place(to)}`;
  });
  return `M${place(points[0])}${lobes.join("")}Z`;
};

const circle = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0Z`;

/** Las dos burbujas, cada vez más pequeñas, que van de la nube a quien piensa. */
export const puffPath = (width: number, height: number, side: "left" | "right") => {
  const x = (out: number) => (side === "right" ? width + out : -out);
  const y = height / 2;
  return circle(x(3.5), y + 6, 4.5) + circle(x(11.5), y + 9, 2.8);
};
