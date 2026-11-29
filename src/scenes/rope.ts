// Drawing ropes that cross themselves (knots). A strand is given as points
// [x, y, z]: x and y on the picture, z how far towards the viewer the rope is
// there. A smooth curve is laid through the points; wherever two strands cross,
// the one with the larger z is drawn again on top, so over and under come out
// right without drawing every crossing by hand.

export type P3 = [number, number, number];

export interface Style {
  width: number;
  outline: string;
  fill: string;
  /** a light dashed line along the rope suggests the twist */
  lay?: boolean;
  /** how much wider the outline is than the rope (default 5) */
  edge?: number;
}

export const ROPE_STYLE: Style = { width: 11, outline: '#7a5418', fill: '#e3c074', lay: true };
export const BLUE_ROPE: Style = { width: 11, outline: '#123d6b', fill: '#3d7cc9', lay: true };
export const THIN_ROPE: Style = { width: 7, outline: '#123d6b', fill: '#3d7cc9', lay: true };
export const POST_STYLE: Style = { width: 20, outline: '#5b6672', fill: '#b9c3cc' };
export const WOOD_POLE: Style = { width: 34, outline: '#7a4a2a', fill: '#c98b5e' };
export const BLUE_THICK: Style = { width: 13, outline: '#123d6b', fill: '#3d7cc9', lay: true };
export const SLIM_ROPE: Style = { width: 8, outline: '#7a5418', fill: '#e8c97e', lay: true };
// the look of the public domain knot drawings (Sawims, Wikimedia Commons)
export const ORANGE_ROPE: Style = { width: 15, outline: '#111111', fill: '#e48a2a', edge: 2.5 };
export const GREEN_SPAR: Style = { width: 40, outline: '#111111', fill: '#2f5a32', edge: 2.5 };
export const CLEAT_STYLE: Style = { width: 22, outline: '#111111', fill: '#8a97a5', edge: 2.5 };
export const BAR_STYLE: Style = { width: 46, outline: '#3e4650', fill: '#8a97a5' };
export const RING_STYLE: Style = { width: 10, outline: '#3e4650', fill: '#9aa6b2' };

export interface Strand {
  pts: P3[];
  style: Style;
  /** a closed curve (a ring) */
  closed?: boolean;
  /** draw the rope's cut ends as rounded whippings */
  ends?: boolean;
}

type V = { x: number; y: number; z: number };

/** Catmull-Rom curve through the points, as a dense polyline. */
function sample(s: Strand, step = 8): V[] {
  const p = s.pts.map(([x, y, z]) => ({ x, y, z }));
  const n = p.length;
  const at = (i: number) => (s.closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  const out: V[] = [];
  const segs = s.closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const k = Math.max(4, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y), z: f(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  out.push(s.closed ? out[0] : p[n - 1]);
  return out;
}

const d = (pts: V[]) => 'M' + pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L');

/** `inner` is drawn instead of `pts` for the fill: a piece's fill reaches a little past its
 * outline, so the ends of the outline leave no faint line across the rope */
function draw(pts: V[], st: Style, cap: 'round' | 'butt', inner: V[] = pts): string {
  const path = d(pts), fill = d(inner);
  let s = `<path d="${path}" fill="none" stroke="${st.outline}" stroke-width="${st.width + (st.edge ?? 5)}" stroke-linecap="${cap}" stroke-linejoin="round"/>`
    + `<path d="${fill}" fill="none" stroke="${st.fill}" stroke-width="${st.width}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
  if (st.lay) s += `<path d="${fill}" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2.5" stroke-linecap="${cap}" stroke-linejoin="round" transform="translate(-1.5 -1.5)"/>`;
  return s;
}

/** The part of a polyline within `half` (length along it) of point index i + t. */
function piece(pts: V[], i: number, t: number, half: number): V[] {
  const lerp = (a: V, b: V, u: number): V => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u });
  const mid = lerp(pts[i], pts[i + 1], t);
  const back: V[] = [mid];
  let left = half, prev = mid, k = i;
  while (left > 0 && k >= 0) {
    const q = pts[k], l = Math.hypot(q.x - prev.x, q.y - prev.y);
    if (l >= left) { back.push(lerp(prev, q, left / l)); break; }
    back.push(q); left -= l; prev = q; k--;
  }
  const fwd: V[] = [];
  left = half; prev = mid; k = i + 1;
  while (left > 0 && k < pts.length) {
    const q = pts[k], l = Math.hypot(q.x - prev.x, q.y - prev.y);
    if (l >= left) { fwd.push(lerp(prev, q, left / l)); break; }
    fwd.push(q); left -= l; prev = q; k++;
  }
  return [...back.reverse(), ...fwd];
}

/** SVG for the strands, in order, with every crossing drawn the right way round. */
export function ropes(strands: Strand[]): string {
  const lines = strands.map((s) => sample(s));
  let svg = strands.map((s, n) => draw(lines[n], s.style, s.closed ? 'butt' : 'round')).join('');
  const tops: { z: number; svg: string }[] = [];
  for (let a = 0; a < lines.length; a++)
    for (let b = a; b < lines.length; b++) {
      const A = lines[a], B = lines[b];
      for (let i = 0; i < A.length - 1; i++)
        for (let j = a === b ? i + 3 : 0; j < B.length - 1; j++) {
          const p = A[i], q = A[i + 1], r = B[j], s = B[j + 1];
          const den = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x);
          if (Math.abs(den) < 1e-9) continue;
          const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / den;
          const u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / den;
          if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
          const za = p.z + (q.z - p.z) * t, zb = r.z + (s.z - r.z) * u;
          const [line, k, tt, st, z] = za >= zb ? [A, i, t, strands[a].style, za] : [B, j, u, strands[b].style, zb];
          const other = za >= zb ? strands[b].style : strands[a].style;
          const half = other.width + 10;
          tops.push({ z, svg: draw(piece(line, k, tt, half), st, 'butt', piece(line, k, tt, half + 4)) });
        }
    }
  svg += tops.sort((x, y) => x.z - y.z).map((x) => x.svg).join('');
  // whipped ends
  strands.forEach((s, n) => {
    if (!s.ends || s.closed) return;
    for (const e of [lines[n][0], lines[n][lines[n].length - 1]]) svg += `<circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="${s.style.width / 2 + 1}" fill="${s.style.outline}"/>`;
  });
  return svg;
}

/** Points on a circle, for rings and for turns around a post. */
export const circle = (cx: number, cy: number, r: number, n = 16): P3[] =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI), 0] as P3);
