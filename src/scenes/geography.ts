// Three pictures for finding your way: the compass rose with its eight points, the globe with its
// lines and poles, and the compass at work on a chart (course, bearing, true and magnetic north).
import type { Scene } from './types.ts';

const INK = '#22364a', LAND = '#cfe3a8', LAND_EDGE = '#7a9a4a';
const deg = Math.PI / 180;
const f = (n: number) => Math.round(n * 10) / 10;

// ---- the compass rose ---------------------------------------------------------------------
const RX = 400, RY = 374;
/** one point of the rose: a long thin diamond from the centre out to its tip, half dark, half light */
function point(id: string, angle: number, len: number, w: number, dark: string, light: string): string {
  const a = (angle - 90) * deg, s = (angle - 90 + 90) * deg;
  const tip = [RX + len * Math.cos(a), RY + len * Math.sin(a)];
  const side = (k: number) => [RX + w * k * Math.cos(s), RY + w * k * Math.sin(s)];
  const [l, r] = [side(-1), side(1)];
  return `<g class="t-${id}"><path d="M${f(RX)} ${f(RY)} L${f(l[0])} ${f(l[1])} L${f(tip[0])} ${f(tip[1])} Z" fill="${light}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
    + `<path d="M${f(RX)} ${f(RY)} L${f(r[0])} ${f(r[1])} L${f(tip[0])} ${f(tip[1])} Z" fill="${dark}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>`;
}
const DIRS: [string, number][] = [['north', 0], ['northeast', 45], ['east', 90], ['southeast', 135], ['south', 180], ['southwest', 225], ['west', 270], ['northwest', 315]];
const ticks = Array.from({ length: 72 }, (_, i) => {
  const a = (i * 5 - 90) * deg, r1 = i % 2 ? 318 : 308;
  return `<path d="M${f(RX + r1 * Math.cos(a))} ${f(RY + r1 * Math.sin(a))} L${f(RX + 330 * Math.cos(a))} ${f(RY + 330 * Math.sin(a))}"/>`;
}).join('');

export const compassrose: Scene = {
  id: 'compassrose',
  size: [800, 740],
  art: `<rect width="800" height="740" fill="#f6efd8"/>
    <circle cx="${RX}" cy="${RY}" r="334" fill="#fbf7ea" stroke="#9c8f70" stroke-width="4"/>
    <g stroke="#9c8f70" stroke-width="2">${ticks}</g>
    <circle cx="${RX}" cy="${RY}" r="190" fill="none" stroke="#c9b98f" stroke-width="2"/>
    ${DIRS.filter(([, a]) => a % 90).map(([id, a]) => point(id, a, 205, 34, '#2f5d8a', '#9cc3e6')).join('')}
    ${DIRS.filter(([, a]) => !(a % 90)).map(([id, a]) => point(id, a, 296, 46, '#1c3a57', '#e9eef3')).join('')}
    <circle cx="${RX}" cy="${RY}" r="16" fill="#d9a62e" stroke="${INK}" stroke-width="3"/>
    <g class="t-north" transform="translate(${RX} 40)"><path d="M0 -14 Q-12 0 -4 14 Q0 6 4 14 Q12 0 0 -14 Z M-4 14 Q-20 2 -22 14 Q-14 22 -4 18 M4 14 Q20 2 22 14 Q14 22 4 18" fill="#d62828" stroke="#7f1d1d" stroke-width="2"/></g>`,
  // dots just inside each tip
  spots: Object.fromEntries(DIRS.map(([id, a]) => {
    const len = a % 90 ? 160 : 240, r = (a - 90) * deg;
    return [id, [Math.round(RX + len * Math.cos(r)), Math.round(RY + len * Math.sin(r))]];
  })),
};

// ---- the globe ----------------------------------------------------------------------------
const GX = 400, GY = 380, R = 290, LAT0 = 18 * deg, LON0 = 30 * deg;
/** where a place on the globe shows in the picture, and whether it is on the side facing us */
function proj(lat: number, lon: number): [number, number, boolean] {
  const la = lat * deg, lo = lon * deg - LON0;
  const x = GX + R * Math.cos(la) * Math.sin(lo);
  const y = GY - R * (Math.cos(LAT0) * Math.sin(la) - Math.sin(LAT0) * Math.cos(la) * Math.cos(lo));
  const front = Math.sin(LAT0) * Math.sin(la) + Math.cos(LAT0) * Math.cos(la) * Math.cos(lo) > -0.001;
  return [x, y, front];
}
/** the visible part of a line on the globe, given as points from t = a to t = b */
function line(at: (t: number) => [number, number], a: number, b: number, steps = 90): string {
  let d = '', pen = false;
  for (let i = 0; i <= steps; i++) {
    const [x, y, front] = proj(...at(a + ((b - a) * i) / steps));
    if (front) { d += `${pen ? 'L' : 'M'}${f(x)} ${f(y)} `; pen = true; } else pen = false;
  }
  return d.trim();
}
const parallel = (lat: number, a = -180, b = 180) => line((t) => [lat, t], a, b);
const meridian = (lon: number, a = -90, b = 90) => line((t) => [t, lon], a, b);
const P = { lat: 50, lon: 60 };
const land = (pts: [number, number][]) => {
  const ps = pts.map(([la, lo]) => proj(la, lo));
  return ps.every((p) => p[2]) ? `<path d="M${ps.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')} Z" fill="${LAND}" stroke="${LAND_EDGE}" stroke-width="2" stroke-linejoin="round"/>` : '';
};
/** the visible half of the globe above (north) or below (south) the equator, as one shape */
function hemisphere(north: boolean): string {
  const eq = parallel(0); // the front of the equator runs from the left edge of the globe to the right
  const start = eq.match(/^M([\d.-]+) ([\d.-]+)/)!;
  return `${eq} A${R} ${R} 0 0 ${north ? 0 : 1} ${start[1]} ${start[2]} Z`;
}
const [npx, npy] = proj(90, 0), [spx, spy] = proj(-90, 0), [px, py] = proj(P.lat, P.lon);

export const globe: Scene = {
  id: 'globe',
  size: [800, 740],
  art: `<rect width="800" height="740" fill="#0f2740"/>
    ${[[60, 60], [700, 90], [120, 640], [720, 660], [640, 40], [40, 380], [760, 420]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff" opacity=".8"/>`).join('')}
    <path d="M${f(npx)} ${f(npy - 50)} L${f(spx)} ${f(spy + 50)}" stroke="#9fb3c8" stroke-width="3" stroke-dasharray="8 6"/>
    <circle cx="${GX}" cy="${GY}" r="${R}" fill="#3f8fc9" stroke="#bfe3f7" stroke-width="3"/>
    ${land([[60, -10], [70, 30], [65, 60], [50, 70], [40, 40], [36, 10], [45, -5]])}
    ${land([[35, -5], [30, 30], [10, 45], [-25, 35], [-35, 20], [-5, 10], [5, -15], [25, -15]])}
    ${land([[50, 80], [60, 110], [45, 120], [20, 100], [25, 75]])}
    <path class="zone t-northhemisphere" d="${hemisphere(true)}"/><path class="zone t-southhemisphere" d="${hemisphere(false)}"/>
    <g fill="none" stroke="#bfe3f7" stroke-width="1.5" opacity=".55">
      ${[-60, -30, 30, 60].map((la) => `<path d="${parallel(la)}"/>`).join('')}
      ${[-60, -30, 30, 90, 120, 150, 180].map((lo) => `<path d="${meridian(lo)}"/>`).join('')}</g>
    <g class="t-equator"><path d="${parallel(0)}" fill="none" stroke="#ffd166" stroke-width="7"/></g>
    <g class="t-primemeridian"><path d="${meridian(0)}" fill="none" stroke="#f77f00" stroke-width="7"/></g>
    <!-- longitude: along the place's own parallel, from the prime meridian to the place, so it never lies on the equator -->
    <g class="t-longitude"><path d="${line((t) => [P.lat, t], 0, P.lon)}" fill="none" stroke="#d62828" stroke-width="12" stroke-linecap="round"/></g>
    <g class="t-latitude"><path d="${meridian(P.lon, 0, P.lat)}" fill="none" stroke="#2fbf71" stroke-width="12" stroke-linecap="round"/></g>
    <circle cx="${f(px)}" cy="${f(py)}" r="11" fill="#ffffff" stroke="${INK}" stroke-width="3"/>
    <g class="t-northpole"><circle cx="${f(npx)}" cy="${f(npy)}" r="14" fill="#ffffff" stroke="${INK}" stroke-width="3"/></g>
    <g class="t-southpole"><circle cx="${f(spx)}" cy="${f(spy + 38)}" r="14" fill="#ffffff" stroke="${INK}" stroke-width="3"/>
      <path d="M${f(spx)} ${f(spy + 24)} V${f(spy + 4)}" stroke="#ffffff" stroke-width="3"/></g>`,
  spots: (() => {
    const at = (la: number, lo: number) => { const [x, y] = proj(la, lo); return [Math.round(x), Math.round(y)] as [number, number]; };
    return {
      equator: at(0, -45), primemeridian: at(-25, 0), longitude: at(P.lat, 28), latitude: at(25, P.lon),
      northhemisphere: at(28, -40), southhemisphere: at(-45, 60),
      northpole: [Math.round(npx), Math.round(npy)], southpole: [Math.round(spx), Math.round(spy + 38)],
    };
  })(),
};

// ---- the compass at work on a chart ---------------------------------------------------------
const BX = 330, BY = 450; // the boat
const arrow = (x: number, y: number, ang: number, len: number) => {
  const a = (ang - 90) * deg, tx = x + len * Math.cos(a), ty = y + len * Math.sin(a);
  const h = (k: number) => `${f(tx - 26 * Math.cos(a + k * 0.4))} ${f(ty - 26 * Math.sin(a + k * 0.4))}`;
  return { d: `M${x} ${y} L${f(tx)} ${f(ty)}`, head: `M${h(-1)} L${f(tx)} ${f(ty)} L${h(1)}`, tip: [tx, ty] as [number, number] };
};
const course = arrow(BX, BY, 60, 330), trueN = arrow(BX, BY, 0, 300), magN = arrow(BX, BY, 14, 270);
const LH: [number, number] = [120, 170]; // lighthouse
const varArc = (() => {
  const r = 170, a0 = -90 * deg, a1 = (14 - 90) * deg;
  return `M${f(BX + r * Math.cos(a0))} ${f(BY + r * Math.sin(a0))} A${r} ${r} 0 0 1 ${f(BX + r * Math.cos(a1))} ${f(BY + r * Math.sin(a1))}`;
})();

export const navcompass: Scene = {
  id: 'navcompass',
  size: [800, 740],
  art: `<rect width="800" height="740" fill="#cfe9f7"/>
    <g stroke="#a9cfe4" stroke-width="1.5">${[100, 200, 300, 400, 500, 600, 700].map((x) => `<path d="M${x} 0 V740"/>`).join('')}${[100, 200, 300, 400, 500, 600, 700].map((y) => `<path d="M0 ${y} H800"/>`).join('')}</g>
    <path d="M0 0 H260 Q200 90 150 130 Q90 160 60 230 Q30 300 0 320 Z" fill="#f2e3b5" stroke="#b9a46a" stroke-width="3"/>
    <g fill="#5a7a9a" font-family="sans-serif" font-size="16">${[[520, 640, 12], [640, 520, 18], [470, 200, 24], [700, 300, 31]].map(([x, y, d]) => `<text x="${x}" y="${y}">${d}</text>`).join('')}</g>
    <g><rect x="${LH[0] - 10}" y="${LH[1] - 34}" width="20" height="40" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/><rect x="${LH[0] - 10}" y="${LH[1] - 20}" width="20" height="10" fill="#d62828"/><path d="M${LH[0] - 13} ${LH[1] - 34} H${LH[0] + 13} L${LH[0]} ${LH[1] - 48} Z" fill="${INK}"/></g>
    <g class="t-bearing"><path d="M${BX} ${BY} L${LH[0] + 8} ${LH[1] + 10}" stroke="#7b2cbf" stroke-width="5" stroke-dasharray="14 9"/></g>
    <g class="t-variation"><path d="M${BX} ${BY} L${varArc.slice(1)} Z" fill="#f77f00" fill-opacity=".45" stroke="#f77f00" stroke-width="3"/><path d="${varArc}" fill="none" stroke="#f77f00" stroke-width="9" stroke-linecap="round"/></g>
    <g class="t-course"><path d="${course.d}" stroke="#1d4e89" stroke-width="7"/><path d="${course.head}" fill="none" stroke="#1d4e89" stroke-width="7" stroke-linejoin="round"/></g>
    <g class="t-truenorth"><path d="${trueN.d}" stroke="${INK}" stroke-width="5"/><path d="${trueN.head}" fill="none" stroke="${INK}" stroke-width="5"/>
      <path d="M${f(trueN.tip[0])} ${f(trueN.tip[1] - 34)} l6 12 h13 l-10 8 l4 13 l-13 -8 l-13 8 l4 -13 l-10 -8 h13 Z" fill="#ffd166" stroke="${INK}" stroke-width="2"/></g>
    <g class="t-magneticnorth"><path d="${magN.d}" stroke="#d62828" stroke-width="5"/><path d="${magN.head}" fill="none" stroke="#d62828" stroke-width="5"/>
      <path d="M${f(magN.tip[0] - 12)} ${f(magN.tip[1] - 46)} v18 q0 14 12 14 q12 0 12 -14 v-18 h-8 v18 q0 5 -4 5 q-4 0 -4 -5 v-18 Z" fill="#d62828" stroke="#7f1d1d" stroke-width="2"/></g>
    <g transform="translate(${BX} ${BY}) rotate(60)"><path d="M0 -46 Q18 -16 16 26 L12 40 H-12 L-16 26 Q-18 -16 0 -46 Z" fill="#ffffff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="0" cy="0" r="5" fill="${INK}"/></g>
    <g class="t-compass" transform="translate(640 600)">
      <circle r="92" fill="#2b3540" stroke="#141b22" stroke-width="4"/><circle r="78" fill="#fbf7ea" stroke="#9c8f70" stroke-width="2"/>
      <g stroke="#9c8f70" stroke-width="2">${Array.from({ length: 36 }, (_, i) => { const a = i * 10 * deg; return `<path d="M${f(66 * Math.sin(a))} ${f(-66 * Math.cos(a))} L${f(76 * Math.sin(a))} ${f(-76 * Math.cos(a))}"/>`; }).join('')}</g>
      <g transform="rotate(-46)"><path d="M0 -58 L12 0 L0 58 L-12 0 Z" fill="#9cc3e6" stroke="${INK}" stroke-width="2"/><path d="M0 -58 L12 0 L-12 0 Z" fill="#d62828" stroke="${INK}" stroke-width="2"/></g>
      <path d="M0 -92 V-70" stroke="#ffd166" stroke-width="6"/><circle r="7" fill="${INK}"/></g>`,
  spots: {
    course: [Math.round(BX + 230 * Math.cos(-30 * deg)), Math.round(BY + 230 * Math.sin(-30 * deg))],
    bearing: [Math.round((BX + LH[0]) / 2) - 10, Math.round((BY + LH[1]) / 2) + 10],
    truenorth: [BX, Math.round(trueN.tip[1] - 22)],
    magneticnorth: [Math.round(magN.tip[0]), Math.round(magN.tip[1] - 30)],
    variation: [Math.round(BX + 170 * Math.cos(-83 * deg)), Math.round(BY + 170 * Math.sin(-83 * deg))],
    compass: [640, 680],
  },
};
