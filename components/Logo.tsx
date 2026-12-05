/**
 * Mela "Support circle" mark: three interlocking rings —
 * three people, three services, held together.
 * Rings are woven (each passes over one ring and under another).
 */
const RINGS = {
  plum: { cx: 30, cy: 30, color: "#5b2a86" },
  gold: { cx: 60, cy: 30, color: "#f5b83d" },
  violet: { cx: 45, cy: 56, color: "#8a5cc0" },
};
const WEAVE: [keyof typeof RINGS, number, number][] = [
  ["plum", 33, 61], // plum over gold (lower crossing)
  ["plum", 93, 121], // plum over violet (outer crossing)
  ["gold", 59, 87], // gold over violet (outer crossing)
];
const R = 22;
const W = 8;

/** Arc of a ring between two angles (degrees, 0 = east, clockwise). */
function arc(cx: number, cy: number, from: number, to: number) {
  const p = (a: number) => [cx + R * Math.cos((a * Math.PI) / 180), cy + R * Math.sin((a * Math.PI) / 180)].map((n) => n.toFixed(2));
  const [x1, y1] = p(from);
  const [x2, y2] = p(to);
  const large = (to - from + 360) % 360 > 180 ? 1 : 0;
  return `M${x1} ${y1}A${R} ${R} 0 ${large} 1 ${x2} ${y2}`;
}

export function LogoMark({ size = 32, title = "Mela" }: { size?: number; title?: string }) {
  const { plum, gold, violet } = RINGS;
  const ring = (c: { cx: number; cy: number; color: string }) => (
    <circle cx={c.cx} cy={c.cy} r={R} fill="none" stroke={c.color} strokeWidth={W} />
  );
  return (
    <svg width={size} height={size} viewBox="0 0 90 86" {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}>
      {ring(plum)}
      {ring(gold)}
      {ring(violet)}
      {/* Short arcs re-drawn on top at chosen crossings, so each pair of rings
          crosses over once and under once instead of simply stacking. */}
      {WEAVE.map(([k, from, to]) => (
        <path key={`${k}${from}`} d={arc(RINGS[k].cx, RINGS[k].cy, from, to)} fill="none" stroke={RINGS[k].color} strokeWidth={W} />
      ))}
    </svg>
  );
}
