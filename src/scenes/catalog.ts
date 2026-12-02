// Two "catalogue" pictures: eight objects each, laid out as cards.
// Every drawing is made in a local box 187 wide and about 280 high.
import type { TermId } from '../data/model.ts';
import type { Scene, SceneId } from './types.ts';

const W = 187, H = 335;

/** Grid of cards; drawings are made for a 187 x 335 card and scaled to fit. */
export interface Layout {
  cols: number; w: number; h: number; gapX: number; gapY: number; x0: number; y0: number;
  /** size of the box the drawings are made in, when not 187 x 335 (e.g. wide boats) */
  box?: [number, number];
}
const DEFAULT_LAYOUT: Layout = { cols: 4, w: W, h: H, gapX: 10.5, gapY: 17, x0: 10, y0: 22 };
export const GRID_3X3: Layout = { cols: 3, w: 253, h: 225, gapX: 10.5, gapY: 10, x0: 10, y0: 12 };

export function catalog(id: SceneId, bg: string, items: [TermId, string][], card = '#ffffff', defs = '', layout: Layout = DEFAULT_LAYOUT): Scene {
  const { cols, w: cw, h: ch, gapX, gapY, x0, y0 } = layout;
  const [bw, bh] = layout.box ?? [W, H];
  const s = Math.min(cw / bw, ch / bh);
  const dx = (cw - bw * s) / 2, dy = (ch - bh * s) / 2;
  const spots: Scene['spots'] = {};
  const cards = items
    .map(([term, inner], i) => {
      const x = x0 + (i % cols) * (cw + gapX), y = y0 + Math.floor(i / cols) * (ch + gapY);
      spots[term] = [Math.round(x + cw / 2), Math.round(y + ch - 34 * s)];
      const art = s === 1 ? inner : `<g transform="translate(${dx} ${dy}) scale(${s})">${inner}</g>`;
      return `<g transform="translate(${x} ${y})"><rect width="${cw}" height="${ch}" rx="20" fill="${card}" stroke="#c9d6e2" stroke-width="2"/><rect class="t-${term} zone" width="${cw}" height="${ch}" rx="20"/>${art}<rect class="cardhit" data-term="${term}" width="${cw}" height="${ch}" rx="20" fill="transparent"/></g>`;
    })
    .join('');
  const shuffled = () => catalog(id, bg, mixed(items), card, defs, layout);
  return { id, size: [800, 740], art: `${defs}<rect width="800" height="740" fill="${bg}"/>${cards}`, spots, shuffled };
}

/** A random order that moves at least one card (with two or more cards). */
export function mixed<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  for (let tries = 0; ; tries++) {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.length < 2 || tries > 20 || a.some((x, i) => x !== items[i])) return a;
  }
}

const ROPE = '#e3c074';
const STEEL = '#8a97a5';
const DARK = '#33414d';

export const hardware = catalog('hardware', '#dcecf6', [
  ['block', `<path d="M62 270 V140 A31 31 0 0 1 124 140 V270" fill="none" stroke="${ROPE}" stroke-width="10"/>
    <circle cx="93" cy="62" r="14" fill="none" stroke="${STEEL}" stroke-width="8"/>
    <rect x="52" y="78" width="82" height="112" rx="34" fill="#c3ced8" stroke="${DARK}" stroke-width="3"/>
    <circle cx="93" cy="140" r="26" fill="#6f8192" stroke="${DARK}" stroke-width="3"/><circle cx="93" cy="140" r="7" fill="${DARK}"/>`],
  ['shackle', `<path d="M58 96 V170 A35 35 0 0 0 128 170 V96" fill="none" stroke="${STEEL}" stroke-width="18" stroke-linecap="round"/>
    <circle cx="58" cy="92" r="15" fill="${STEEL}" stroke="${DARK}" stroke-width="2.5"/><circle cx="128" cy="92" r="15" fill="${STEEL}" stroke="${DARK}" stroke-width="2.5"/>
    <path d="M34 92 H152" stroke="${DARK}" stroke-width="9" stroke-linecap="round"/><circle cx="32" cy="92" r="11" fill="${DARK}"/>`],
  ['turnbuckle', `<circle cx="93" cy="34" r="13" fill="none" stroke="${DARK}" stroke-width="7"/><path d="M93 47 V98" stroke="${DARK}" stroke-width="7"/>
    <path d="M86 58 h14 M86 68 h14 M86 78 h14 M86 88 h14 M86 200 h14 M86 210 h14 M86 220 h14 M86 230 h14" stroke="#c3ced8" stroke-width="2"/>
    <rect x="72" y="96" width="42" height="96" rx="10" fill="none" stroke="${STEEL}" stroke-width="10"/>
    <path d="M93 190 V244" stroke="${DARK}" stroke-width="7"/><path d="M80 268 V246 H106 V268" fill="none" stroke="${DARK}" stroke-width="7" stroke-linejoin="round"/>`],
  ['carabiner', `<path d="M76 46 Q58 46 58 70 V210 Q58 246 93 246 Q128 246 128 210 V92 Q128 46 100 46 Z" fill="none" stroke="#e4572e" stroke-width="15" stroke-linejoin="round"/>
    <path d="M128 96 V196" stroke="${DARK}" stroke-width="9" stroke-linecap="round"/><circle cx="128" cy="200" r="7" fill="${DARK}"/>`],
  // rope clutch, seen from the side: bolted to the deck, a braided line runs through it,
  // the lever on top is pushed down to lock the line and lifted to let it run
  ['clutch', `<rect x="0" y="236" width="187" height="16" fill="#e8dcc4"/><path d="M0 236 H187" stroke="#cdbd9c" stroke-width="2"/>
    <path d="M-4 196 H40" stroke="#1f6fb2" stroke-width="15" stroke-linecap="round"/><path d="M-4 196 H40" stroke="#fff" stroke-width="15" stroke-dasharray="3 7" opacity="0.55"/>
    <path d="M148 196 Q170 196 176 186 T190 150" fill="none" stroke="#1f6fb2" stroke-width="15" stroke-linecap="round"/><path d="M148 196 Q170 196 176 186 T190 150" fill="none" stroke="#fff" stroke-width="15" stroke-dasharray="3 7" opacity="0.55"/>
    <rect x="18" y="222" width="152" height="16" rx="5" fill="#4a5866"/>
    <circle cx="30" cy="230" r="4" fill="#c3ced8"/><circle cx="158" cy="230" r="4" fill="#c3ced8"/>
    <path d="M32 222 V180 Q32 164 50 162 H140 Q158 162 158 180 V222 Z" fill="#2b3540" stroke="#141b22" stroke-width="3"/>
    <ellipse cx="34" cy="196" rx="6" ry="11" fill="#141b22"/><ellipse cx="156" cy="196" rx="6" ry="11" fill="#141b22"/>
    <rect x="52" y="200" width="84" height="12" rx="3" fill="#f4f6f8"/><path d="M60 206 H100 M106 206 H126" stroke="#9aa6b2" stroke-width="3" stroke-linecap="round"/>
    <path d="M150 172 L46 128 Q34 123 30 133 L28 140 Q27 147 36 150 L142 182 Z" fill="#d62828" stroke="#7f1d1d" stroke-width="3" stroke-linejoin="round"/>
    <path d="M38 134 l-2 9 M46 137 l-2 9 M54 140 l-2 9" stroke="#7f1d1d" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="146" cy="176" r="9" fill="#c3ced8" stroke="#141b22" stroke-width="3"/>`],
  ['winchhandle', `<rect x="124" y="40" width="28" height="92" rx="12" fill="#d62828" stroke="#7f1d1d" stroke-width="3"/>
    <path d="M138 126 L60 226" stroke="${STEEL}" stroke-width="18" stroke-linecap="round"/>
    <rect x="42" y="208" width="36" height="36" rx="6" fill="${DARK}"/><path d="M52 218 h16 v16 h-16 Z" fill="#c3ced8"/>`],
  ['fairlead', `<path d="M10 150 H178" stroke="${ROPE}" stroke-width="12" stroke-linecap="round"/>
    <path d="M54 214 Q38 130 82 118" fill="none" stroke="${STEEL}" stroke-width="18" stroke-linecap="round"/>
    <path d="M132 214 Q148 130 104 118" fill="none" stroke="${STEEL}" stroke-width="18" stroke-linecap="round"/>
    <rect x="30" y="206" width="126" height="22" rx="8" fill="${STEEL}" stroke="${DARK}" stroke-width="3"/>
    <circle cx="48" cy="217" r="4" fill="${DARK}"/><circle cx="138" cy="217" r="4" fill="${DARK}"/>`],
  ['tackle', `<path d="M78 70 V212 M93 76 V206 M108 70 V212" stroke="${ROPE}" stroke-width="6"/><path d="M108 212 Q130 150 150 262" fill="none" stroke="${ROPE}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="93" cy="30" r="10" fill="none" stroke="${STEEL}" stroke-width="6"/>
    <rect x="62" y="40" width="62" height="48" rx="20" fill="#c3ced8" stroke="${DARK}" stroke-width="3"/><circle cx="93" cy="64" r="8" fill="${DARK}"/>
    <rect x="62" y="194" width="62" height="48" rx="20" fill="#c3ced8" stroke="${DARK}" stroke-width="3"/><circle cx="93" cy="218" r="8" fill="${DARK}"/>
    <circle cx="93" cy="254" r="10" fill="none" stroke="${STEEL}" stroke-width="6"/>`],
]);

export const safety = catalog('safety', '#fdebd3', [
  ['lifejacket', `<path d="M52 52 Q93 96 134 52 L158 84 V236 H28 V84 Z" fill="#f77f00" stroke="#9a4a00" stroke-width="3" stroke-linejoin="round"/>
    <path d="M93 84 V236" stroke="#9a4a00" stroke-width="3"/><rect x="28" y="150" width="130" height="14" fill="${DARK}"/><rect x="28" y="196" width="130" height="14" fill="${DARK}"/>
    <rect x="42" y="104" width="34" height="12" fill="#e8edf1"/><rect x="110" y="104" width="34" height="12" fill="#e8edf1"/>`],
  ['lifebuoy', `<circle cx="93" cy="142" r="60" fill="none" stroke="#e53935" stroke-width="36"/>
    <circle cx="93" cy="142" r="60" fill="none" stroke="#ffffff" stroke-width="36" stroke-dasharray="47.1 141.4" stroke-dashoffset="23.5"/>
    <circle cx="93" cy="142" r="78" fill="none" stroke="${DARK}" stroke-width="2.5"/><circle cx="93" cy="142" r="42" fill="none" stroke="${DARK}" stroke-width="2.5"/>`],
  ['harness', `<path d="M58 48 V214 M128 48 V214" stroke="#1d4e89" stroke-width="14" stroke-linecap="round"/>
    <path d="M58 60 Q93 86 128 60 M58 132 H128 M58 204 H128" fill="none" stroke="#1d4e89" stroke-width="14"/>
    <circle cx="93" cy="132" r="13" fill="none" stroke="${STEEL}" stroke-width="7"/>
    <path d="M93 146 Q86 236 150 252" fill="none" stroke="#f5c400" stroke-width="8" stroke-linecap="round"/><circle cx="158" cy="254" r="10" fill="none" stroke="${STEEL}" stroke-width="6"/>`],
  ['liferaft', `<path d="M34 196 Q93 50 152 196 Z" fill="#f77f00" stroke="#9a4a00" stroke-width="3" stroke-linejoin="round"/>
    <path d="M72 196 Q93 128 114 196 Z" fill="#5a2b00"/><rect x="88" y="62" width="10" height="16" rx="3" fill="#ffe082" stroke="${DARK}" stroke-width="2"/>
    <rect x="18" y="190" width="150" height="26" rx="13" fill="#22303a"/><rect x="18" y="212" width="150" height="26" rx="13" fill="#22303a" stroke="#4c5d6e" stroke-width="2"/>
    <path d="M6 246 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" fill="none" stroke="#1e88c9" stroke-width="5" stroke-linecap="round"/>`],
  ['flare', `<path d="M93 20 l10 30 l30 -12 l-16 28 l30 12 l-32 8 l8 32 l-30 -18 l-30 18 l8 -32 l-32 -8 l30 -12 l-16 -28 l30 12 Z" fill="#ffd54a" stroke="#f77f00" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="93" cy="76" r="14" fill="#fff3c4"/>
    <rect x="78" y="120" width="30" height="138" rx="7" fill="#e53935" stroke="#7f1d1d" stroke-width="3"/><rect x="78" y="200" width="30" height="58" rx="7" fill="${DARK}"/>`],
  ['extinguisher', `<path d="M110 70 Q156 74 152 132" fill="none" stroke="#111820" stroke-width="9" stroke-linecap="round"/>
    <rect x="80" y="52" width="26" height="30" rx="4" fill="${DARK}"/><path d="M70 50 H124" stroke="${DARK}" stroke-width="9" stroke-linecap="round"/>
    <rect x="60" y="80" width="66" height="180" rx="22" fill="#e53935" stroke="#7f1d1d" stroke-width="3"/>
    <rect x="70" y="130" width="46" height="56" rx="5" fill="#ffffff"/><path d="M80 170 q13 -40 26 0 Z" fill="#f77f00"/>`],
  ['firstaid', `<path d="M68 96 V76 Q68 62 82 62 H104 Q118 62 118 76 V96" fill="none" stroke="${DARK}" stroke-width="8"/>
    <rect x="24" y="94" width="138" height="124" rx="14" fill="#ffffff" stroke="${DARK}" stroke-width="3"/>
    <path d="M93 122 V190 M59 156 H127" stroke="#2e9e4f" stroke-width="24"/>`],
  ['vhf', `<rect x="72" y="26" width="12" height="78" rx="5" fill="#111820"/>
    <rect x="62" y="96" width="64" height="164" rx="12" fill="#2b3a4a" stroke="#111820" stroke-width="3"/>
    <rect x="72" y="110" width="44" height="32" rx="4" fill="#a8dcb4"/><path d="M78 122 h20 M78 132 h30" stroke="#2b3a4a" stroke-width="3"/>
    <g fill="#8a97a5"><circle cx="80" cy="162" r="6"/><circle cx="94" cy="162" r="6"/><circle cx="108" cy="162" r="6"/><circle cx="80" cy="182" r="6"/><circle cx="94" cy="182" r="6"/><circle cx="108" cy="182" r="6"/></g>
    <g stroke="#8a97a5" stroke-width="3" stroke-linecap="round"><path d="M78 210 H110 M78 222 H110 M78 234 H110"/></g>
    <rect x="104" y="80" width="16" height="18" rx="4" fill="#d62828"/>`],
  // sea anchor / drogue in the water: the line from the boat, a swivel, the bridle
  // to the rim of a fabric cone, and the thin tripping line from its tip
  ['seaanchor', `
    <path d="M0 46 q16 -10 31 0 t31 0 t31 0 t31 0 t31 0 t31 0" fill="none" stroke="#1e88c9" stroke-width="5" stroke-linecap="round"/>
    <path d="M93 8 V90" stroke="${ROPE}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="93" cy="97" r="7" fill="#ffffff" stroke="${STEEL}" stroke-width="4"/>
    <path d="M40 150 L82 244 Q93 254 104 244 L146 150 Z" fill="#f77f00" stroke="#9a4a00" stroke-width="3" stroke-linejoin="round"/>
    <path d="M66 160 L88 244 M120 160 L98 244" stroke="#9a4a00" stroke-width="2" opacity="0.55"/>
    <ellipse cx="93" cy="150" rx="54" ry="13" fill="#a84f00" stroke="#7a3a00" stroke-width="3"/>
    <path d="M93 104 L40 150 M93 104 L93 162 M93 104 L146 150" stroke="${ROPE}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="93" cy="255" r="6" fill="none" stroke="${STEEL}" stroke-width="3"/>
    <path d="M93 261 Q98 282 150 274" fill="none" stroke="${ROPE}" stroke-width="3" stroke-dasharray="6 4" stroke-linecap="round"/>`],
], '#ffffff', '', GRID_3X3);

const WOOD = '#b07a43';
const HULLC = '#f4f6f8';
const SEA = '#7fc3e8';

// everyday words around the boat: parts outside, and the gear and rooms inside
export const onboard = catalog('onboard', '#e3f1e6', [
  // the bow from the side, with the spar sticking out forward and a stay from its tip
  ['bowsprit', `<path d="M0 262 H187" stroke="${SEA}" stroke-width="10"/>
    <path d="M0 150 H96 Q110 152 118 160 L104 262 H0 Z" fill="${HULLC}" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M0 236 H108" stroke="#1d4e89" stroke-width="5"/>
    <path d="M92 156 L186 128" stroke="${WOOD}" stroke-width="11" stroke-linecap="round"/>
    <path d="M182 130 L30 18" stroke="${STEEL}" stroke-width="3"/><path d="M182 130 L112 222" stroke="${STEEL}" stroke-width="3"/>
    <path d="M36 150 V30" stroke="${DARK}" stroke-width="7"/>`],
  // a small boat from the side; the thick wooden strip along the top of the side is the gunwale
  ['gunwale', `<path d="M0 238 q14 -7 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="${SEA}" stroke-width="6" stroke-linecap="round"/>
    <path d="M12 140 L174 140 Q168 210 140 228 H44 Q18 210 12 140 Z" fill="${HULLC}" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24 176 H164" stroke="#1d4e89" stroke-width="5"/>
    <rect x="6" y="128" width="175" height="18" rx="7" fill="${WOOD}" stroke="#6d4520" stroke-width="3"/>
    <path d="M60 128 V112 M126 128 V112" stroke="${DARK}" stroke-width="5" stroke-linecap="round"/>`],
  // a round window with a heavy frame and bolts, set in the side of the cabin
  ['porthole', `<rect x="10" y="50" width="167" height="190" rx="18" fill="#e6ecf1"/>
    <circle cx="93" cy="144" r="66" fill="#c3ced8" stroke="${DARK}" stroke-width="3"/>
    <circle cx="93" cy="144" r="46" fill="#9fd4f2" stroke="${DARK}" stroke-width="3"/>
    <path d="M70 120 Q82 106 100 104" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.8"/>
    <g fill="${DARK}"><circle cx="93" cy="88" r="5"/><circle cx="93" cy="200" r="5"/><circle cx="37" cy="144" r="5"/><circle cx="149" cy="144" r="5"/><circle cx="53" cy="104" r="5"/><circle cx="133" cy="104" r="5"/><circle cx="53" cy="184" r="5"/><circle cx="133" cy="184" r="5"/></g>`],
  // three bronze blades around a hub, seen from behind
  ['propeller', `<g fill="#d4a24c" stroke="#7a5418" stroke-width="3">
    <path d="M93 144 C70 110 72 52 100 46 C124 48 118 112 93 144 Z"/>
    <path d="M93 144 C70 110 72 52 100 46 C124 48 118 112 93 144 Z" transform="rotate(120 93 144)"/>
    <path d="M93 144 C70 110 72 52 100 46 C124 48 118 112 93 144 Z" transform="rotate(240 93 144)"/></g>
    <circle cx="93" cy="144" r="20" fill="#b9873a" stroke="#7a5418" stroke-width="3"/><circle cx="93" cy="144" r="7" fill="#7a5418"/>`],
  // an outboard engine clamped to a transom: cover on top, leg, propeller at the bottom, steering handle
  ['outboard', `<rect x="0" y="70" width="30" height="120" fill="${HULLC}" stroke="${DARK}" stroke-width="3"/>
    <path d="M0 218 q14 -7 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="${SEA}" stroke-width="6" stroke-linecap="round"/>
    <path d="M30 84 H58 M30 120 H58" stroke="${STEEL}" stroke-width="7"/>
    <rect x="52" y="28" width="92" height="70" rx="24" fill="#d62828" stroke="#7f1d1d" stroke-width="3"/>
    <path d="M60 52 H136" stroke="#7f1d1d" stroke-width="3"/>
    <path d="M78 98 H118 L112 236 H86 Z" fill="${DARK}"/>
    <path d="M70 236 H132 Q140 236 140 244 H62 Q62 236 70 236 Z" fill="${DARK}"/>
    <path d="M100 238 l26 -26 l6 6 l-26 26 Z M100 246 l26 26 l6 -6 l-26 -26 Z" fill="#c3ced8" stroke="${DARK}" stroke-width="2"/>
    <path d="M56 66 L6 56" stroke="${DARK}" stroke-width="8" stroke-linecap="round"/><rect x="0" y="48" width="22" height="16" rx="6" fill="#111820"/>`],
  // a long pole with a hook and a rounded tip on the end
  ['boathook', `<path d="M40 286 L134 70" stroke="${WOOD}" stroke-width="12" stroke-linecap="round"/>
    <path d="M130 78 L150 32" stroke="${STEEL}" stroke-width="10" stroke-linecap="round"/><circle cx="151" cy="30" r="8" fill="${STEEL}" stroke="${DARK}" stroke-width="2"/>
    <path d="M138 60 Q168 58 164 88 Q160 104 146 100" fill="none" stroke="${STEEL}" stroke-width="9" stroke-linecap="round"/>
    <path d="M118 108 L144 118" stroke="${DARK}" stroke-width="5" stroke-linecap="round"/>`],
  // a small boat kitchen: a two-burner stove with a pot, and a sink with a tap
  ['galley', `<rect x="8" y="150" width="171" height="100" rx="6" fill="#d7c3a3" stroke="#7a5f3a" stroke-width="3"/>
    <rect x="8" y="138" width="171" height="16" rx="4" fill="#efe6d8" stroke="#7a5f3a" stroke-width="3"/>
    <rect x="18" y="122" width="78" height="20" rx="4" fill="#c3ced8" stroke="${DARK}" stroke-width="3"/>
    <rect x="30" y="86" width="44" height="38" rx="6" fill="#4a5866" stroke="#141b22" stroke-width="3"/><path d="M24 92 H80" stroke="#141b22" stroke-width="5" stroke-linecap="round"/>
    <path d="M44 78 q-6 -12 0 -22 M58 78 q-6 -12 0 -22" fill="none" stroke="#c3ced8" stroke-width="3" stroke-linecap="round"/>
    <rect x="112" y="132" width="56" height="12" rx="5" fill="#9aa6b2" stroke="${DARK}" stroke-width="3"/>
    <path d="M150 132 V96 Q150 86 140 86 H128 V96" fill="none" stroke="${STEEL}" stroke-width="7" stroke-linecap="round"/>
    <rect x="28" y="170" width="60" height="64" rx="4" fill="none" stroke="#7a5f3a" stroke-width="3"/><rect x="100" y="170" width="60" height="64" rx="4" fill="none" stroke="#7a5f3a" stroke-width="3"/>`],
  // a narrow bunk with a mattress, a pillow and a board along the side
  ['berth', `<path d="M8 120 Q8 104 24 104 H180 V214 H8 Z" fill="#d7c3a3" stroke="#7a5f3a" stroke-width="3"/>
    <rect x="16" y="148" width="164" height="40" rx="10" fill="#3d7cc9" stroke="#1d4e89" stroke-width="3"/>
    <rect x="24" y="128" width="46" height="26" rx="12" fill="#fff" stroke="#9aa6b2" stroke-width="3"/>
    <path d="M76 150 Q120 138 176 150 V186 H76 Z" fill="#f6c453" stroke="#b08a2a" stroke-width="3"/>
    <rect x="4" y="184" width="180" height="34" rx="6" fill="${WOOD}" stroke="#6d4520" stroke-width="3"/>`],
  // the hull cut across: under the floorboards, around the keel, the lowest space where water gathers
  ['bilge', `<g transform="translate(0 -44)"><path d="M8 70 Q10 200 80 236 L93 290 L106 236 Q176 200 178 70" fill="${HULLC}" stroke="${DARK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M40 196 Q93 214 146 196 Q132 222 106 232 L93 236 L80 232 Q54 222 40 196 Z" fill="#3f9bd6"/>
    <path d="M60 204 q6 4 12 0 M100 208 q6 4 12 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
    <rect x="24" y="168" width="138" height="14" rx="3" fill="${WOOD}" stroke="#6d4520" stroke-width="3"/>
    <path d="M70 168 V182 M116 168 V182" stroke="#6d4520" stroke-width="2"/>
    <path d="M30 120 H156" stroke="#c9d6e2" stroke-width="3" stroke-dasharray="6 6"/></g>`],
  // a pump at the bottom of the hull, standing in water; a hose carries the water up and out
  ['bilgepump', `<path d="M10 120 Q14 250 93 262 Q172 250 176 120" fill="none" stroke="${DARK}" stroke-width="5"/>
    <path d="M24 214 Q93 226 164 214 Q150 254 93 258 Q38 254 24 214 Z" fill="${SEA}" opacity="0.8"/>
    <rect x="68" y="176" width="48" height="66" rx="12" fill="#2b3540" stroke="#141b22" stroke-width="3"/>
    <path d="M72 226 H112 M72 234 H112" stroke="#9aa6b2" stroke-width="3"/>
    <path d="M110 186 Q150 180 150 140 V40" fill="none" stroke="#9aa6b2" stroke-width="12" stroke-linecap="round"/>
    <path d="M150 40 q0 -14 14 -14" fill="none" stroke="#9aa6b2" stroke-width="12" stroke-linecap="round"/>
    <path d="M172 26 q8 8 4 18 M178 20 q12 10 6 26" fill="none" stroke="${SEA}" stroke-width="4" stroke-linecap="round"/>
    <path d="M80 166 H104" stroke="#d62828" stroke-width="6" stroke-linecap="round"/>`],
  // an open logbook with ruled columns (time, course, log, weather) and a pen
  ['logbook', `<path d="M93 92 Q60 78 18 86 V236 Q60 228 93 242 Q126 228 168 236 V86 Q126 78 93 92 Z" fill="#1d4e89" stroke="#12263a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M93 98 Q62 86 26 92 V226 Q62 220 93 232 Z" fill="#fbf7ec" stroke="#b9ad8f" stroke-width="2"/>
    <path d="M93 98 Q124 86 160 92 V226 Q124 220 93 232 Z" fill="#fbf7ec" stroke="#b9ad8f" stroke-width="2"/>
    <path d="M93 98 V232" stroke="#9c8f70" stroke-width="2"/>
    <g stroke="#9fb3c8" stroke-width="1.5"><path d="M32 118 H86 M32 136 H86 M32 154 H86 M32 172 H86 M32 190 H86 M32 208 H86"/><path d="M100 118 H154 M100 136 H154 M100 154 H154 M100 172 H154 M100 190 H154 M100 208 H154"/></g>
    <path d="M50 104 V214 M68 104 V214 M118 104 V214 M136 104 V214" stroke="#d98b8b" stroke-width="1.2"/>
    <g stroke="#33414d" stroke-width="2" stroke-linecap="round" fill="none"><path d="M36 128 h8 M54 128 h9 M72 128 h10 M36 146 h8 M54 146 h10 M72 146 h7 M36 164 h8 M54 164 h8 M72 164 h11 M104 128 h8 M122 128 h9 M140 128 h8 M104 146 h8 M122 146 h6"/></g>
    <path d="M150 210 L112 154" stroke="#e4572e" stroke-width="7" stroke-linecap="round"/><path d="M112 154 l-5 -9 l9 4 Z" fill="#33414d"/>`],
], '#ffffff', '', { cols: 4, w: 187, h: 232, gapX: 10.5, gapY: 10, x0: 10, y0: 12 });
