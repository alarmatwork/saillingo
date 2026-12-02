// Sea facts: one drawing per fact card, in a 200 x 300 box. Two pictures, one for each lesson:
// old sailing ships, and the units and calls of the sea.
import { catalog, type Layout } from './catalog.ts';

const INK = '#33414d', WOOD = '#9a6631', WOOD2 = '#c98f4f', GOLD = '#d9a62e', SEA = '#8fd0ee', STEEL = '#8a97a5';
const CARDS: Layout = { cols: 3, w: 253, h: 353, gapX: 10.5, gapY: 10, x0: 10, y0: 12, box: [200, 300] };
const water = `<rect x="8" y="262" width="184" height="30" rx="10" fill="${SEA}"/>`;

export const oldships = catalog('oldships', '#f3eadb', [
  // the bow of an old ship from the side, with a carved woman under the bowsprit
  ['figurehead', `${water}
    <path d="M0 120 H96 Q120 140 132 268 H0 Z" fill="${WOOD}" stroke="#5c3a18" stroke-width="3" stroke-linejoin="round"/>
    <path d="M0 150 H104 M0 190 H116 M0 230 H124" stroke="#7a4f24" stroke-width="2"/>
    <path d="M90 122 L196 64" stroke="#5c3a18" stroke-width="9" stroke-linecap="round"/>
    <path d="M100 124 Q124 112 140 120 Q150 128 146 142 Q160 150 150 170 Q132 186 116 196 Q104 176 100 150 Z" fill="${GOLD}" stroke="#7a5418" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="142" cy="110" r="13" fill="${GOLD}" stroke="#7a5418" stroke-width="3"/>
    <path d="M132 104 Q140 88 154 100 Q150 92 138 96" fill="#7a5418"/>
    <path d="M130 140 Q146 132 160 140" fill="none" stroke="#7a5418" stroke-width="3" stroke-linecap="round"/>`],
  // a brass bell on a bracket, with a short rope on its clapper
  ['shipsbell', `
    <path d="M40 60 H160" stroke="${WOOD}" stroke-width="12" stroke-linecap="round"/><path d="M100 60 V84" stroke="${INK}" stroke-width="8"/>
    <path d="M100 84 Q62 86 60 150 Q58 190 44 206 H156 Q142 190 140 150 Q138 86 100 84 Z" fill="${GOLD}" stroke="#7a5418" stroke-width="3" stroke-linejoin="round"/>
    <rect x="38" y="202" width="124" height="14" rx="7" fill="#c08e22" stroke="#7a5418" stroke-width="3"/>
    <path d="M76 110 Q72 150 74 190" fill="none" stroke="#f6dd8a" stroke-width="6" stroke-linecap="round" opacity=".8"/>
    <circle cx="100" cy="226" r="9" fill="${INK}"/><path d="M100 234 Q104 256 96 276" stroke="#e3c074" stroke-width="7" stroke-linecap="round" fill="none"/>`],
  // a sextant: the brass frame shaped like a slice of a circle, its arc, the swinging arm and the eyepiece
  ['sextant', `
    <path d="M100 40 L36 220 Q100 246 164 220 Z" fill="none" stroke="${GOLD}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M36 220 Q100 246 164 220" fill="none" stroke="#7a5418" stroke-width="16"/>
    <path d="M44 224 l3 -8 M60 229 l2 -8 M76 232 l1 -8 M92 234 v-8 M108 234 v-8 M124 232 l-1 -8 M140 229 l-2 -8 M156 224 l-3 -8" stroke="#f6dd8a" stroke-width="2"/>
    <path d="M100 40 L128 236" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <rect x="86" y="30" width="28" height="22" rx="4" fill="#cfe6f5" stroke="${INK}" stroke-width="3"/>
    <rect x="58" y="110" width="44" height="16" rx="5" fill="${INK}" transform="rotate(-20 80 118)"/>
    <path d="M150 150 Q176 160 170 196" stroke="${WOOD}" stroke-width="12" stroke-linecap="round" fill="none"/>
    <circle cx="176" cy="44" r="16" fill="#ffd166"/><path d="M176 18 v-8 M176 70 v8 M150 44 h-8 M202 44 h8" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/>`],
  // a lemon cut in half next to a whole one: lemon juice kept sailors from scurvy
  ['scurvy', `
    <path d="M24 190 Q30 150 72 148 Q116 150 120 190 Q116 230 72 232 Q30 230 24 190 Z" fill="#f4d03f" stroke="#a88a12" stroke-width="3"/>
    <path d="M120 190 q10 -2 12 6 q-8 6 -12 -6 Z M24 190 q-10 -2 -12 6 q8 6 12 -6 Z" fill="#f4d03f" stroke="#a88a12" stroke-width="3"/>
    <circle cx="136" cy="118" r="46" fill="#f4d03f" stroke="#a88a12" stroke-width="3"/>
    <circle cx="136" cy="118" r="38" fill="#fbf1b0"/>
    <g stroke="#f0d860" stroke-width="3">${[0, 45, 90, 135].map((a) => { const x = Math.round(36 * Math.cos(a * Math.PI / 180)), y = Math.round(36 * Math.sin(a * Math.PI / 180)); return `<path d="M${136 - x} ${118 - y} L${136 + x} ${118 + y}"/>`; }).join('')}</g>
    <circle cx="136" cy="118" r="6" fill="#fffbe0"/>
    <path d="M30 256 H170" stroke="${WOOD}" stroke-width="10" stroke-linecap="round"/>`],
  // the top of a mast with a round lookout barrel, and a sailor peering out
  ['crowsnest', `${water}
    <path d="M100 290 V20" stroke="${WOOD}" stroke-width="12"/>
    <path d="M100 40 L20 250 M100 40 L180 250" stroke="${STEEL}" stroke-width="2"/>
    <path d="M60 96 H140 L134 150 H66 Z" fill="${WOOD2}" stroke="#5c3a18" stroke-width="3" stroke-linejoin="round"/>
    <path d="M62 110 H138 M64 136 H136" stroke="#5c3a18" stroke-width="2"/>
    <circle cx="112" cy="82" r="12" fill="#f2c9a0" stroke="${INK}" stroke-width="2.5"/>
    <path d="M100 76 Q112 62 124 76 Z" fill="#1d4e89"/>
    <path d="M122 84 L150 78" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M60 210 H140" stroke="${WOOD}" stroke-width="8" stroke-linecap="round"/>`],
  // a cat sitting on a coil of rope, a mouse running away
  ['shipscat', `
    <ellipse cx="96" cy="236" rx="70" ry="22" fill="#e3c074" stroke="#9a7a30" stroke-width="3"/>
    <ellipse cx="96" cy="232" rx="46" ry="13" fill="none" stroke="#9a7a30" stroke-width="3"/><ellipse cx="96" cy="230" rx="22" ry="6" fill="none" stroke="#9a7a30" stroke-width="3"/>
    <path d="M70 228 Q58 170 80 140 Q96 122 112 140 Q134 170 122 228 Z" fill="#555f6b" stroke="#222a33" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="96" cy="118" r="28" fill="#555f6b" stroke="#222a33" stroke-width="3"/>
    <path d="M72 104 L70 76 L90 94 Z M120 104 L122 76 L102 94 Z" fill="#555f6b" stroke="#222a33" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="86" cy="116" r="5" fill="#d9e85a"/><circle cx="106" cy="116" r="5" fill="#d9e85a"/>
    <path d="M96 126 l-4 4 h8 Z" fill="#e88a9a"/><path d="M76 130 H58 M76 134 H60 M116 130 H134 M116 134 H132" stroke="#dfe4ea" stroke-width="1.5"/>
    <path d="M122 220 Q160 214 156 180" fill="none" stroke="#555f6b" stroke-width="10" stroke-linecap="round"/>
    <path d="M150 280 q12 -14 26 -2 q-6 10 -26 2 Z" fill="#9aa6b2" stroke="${INK}" stroke-width="2"/><path d="M150 280 q-14 4 -22 -4" fill="none" stroke="${INK}" stroke-width="2"/>`],
] as never, '#ffffff', '', CARDS);

export const seaunits = catalog('seaunits', '#e4eef6', [
  // the old log: a wooden board in the water, the line with knots in it, and a sand glass
  ['knot', `${water}
    <path d="M20 40 Q90 120 150 258" fill="none" stroke="#e3c074" stroke-width="5" stroke-linecap="round"/>
    ${[[42, 66], [72, 104], [98, 146], [118, 186], [136, 226]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#b08a2a" stroke="#6d4520" stroke-width="2"/>`).join('')}
    <path d="M132 262 L172 262 L152 236 Z" fill="${WOOD2}" stroke="#5c3a18" stroke-width="3" stroke-linejoin="round"/>
    <path d="M128 40 H184 M128 132 H184" stroke="${WOOD}" stroke-width="8" stroke-linecap="round"/>
    <path d="M136 44 Q156 86 136 128 M176 44 Q156 86 176 128" fill="none" stroke="#9fb3c8" stroke-width="4"/>
    <path d="M140 52 H172 L156 82 Z" fill="#e3c074"/><path d="M156 86 V110 M142 126 Q156 112 170 126 Z" fill="#e3c074" stroke="#e3c074" stroke-width="2"/>`],
  // the globe with lines of latitude; one minute of arc along a meridian is one nautical mile
  ['nauticalmile', `
    <circle cx="100" cy="150" r="82" fill="#7fc3e8" stroke="#1d4e89" stroke-width="3"/>
    <path d="M60 90 Q80 70 110 84 Q130 100 112 120 Q90 126 76 116 Z M104 170 Q130 160 150 182 Q142 214 116 216 Q100 196 104 170 Z" fill="#8fc46a" stroke="#4f7a32" stroke-width="2"/>
    <path d="M100 68 Q140 150 100 232" fill="none" stroke="#1d4e89" stroke-width="2"/>
    <path d="M24 130 H176 M30 100 Q100 110 170 100 M30 196 Q100 186 170 196" fill="none" stroke="#1d4e89" stroke-width="1.5" opacity=".7"/>
    <path d="M100 150 L171 110" stroke="#d62828" stroke-width="3"/><path d="M100 150 L176 130" stroke="#d62828" stroke-width="3"/>
    <path d="M168 104 Q182 118 178 136" fill="none" stroke="#d62828" stroke-width="7" stroke-linecap="round"/>
    <circle cx="100" cy="150" r="5" fill="#d62828"/>`],
  // the wind scale: thirteen bars from calm (0) to hurricane (12), and a flag blowing out stiff
  ['beaufort', `
    <path d="M30 40 V140" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M32 44 Q70 36 104 48 Q140 58 176 46 L176 82 Q140 94 104 84 Q70 72 32 80 Z" fill="#d62828" stroke="#7f1d1d" stroke-width="3" stroke-linejoin="round"/>
    <rect x="16.0" y="232" width="12" height="18" fill="#e8f4fb" stroke="#33414d" stroke-width="1"/><rect x="29.4" y="220" width="12" height="30" fill="#cdebf7" stroke="#33414d" stroke-width="1"/><rect x="42.8" y="208" width="12" height="42" fill="#a9def0" stroke="#33414d" stroke-width="1"/><rect x="56.2" y="196" width="12" height="54" fill="#86d0e6" stroke="#33414d" stroke-width="1"/><rect x="69.6" y="184" width="12" height="66" fill="#7fc8a8" stroke="#33414d" stroke-width="1"/><rect x="83.0" y="172" width="12" height="78" fill="#9bd46b" stroke="#33414d" stroke-width="1"/><rect x="96.4" y="160" width="12" height="90" fill="#c9dc4f" stroke="#33414d" stroke-width="1"/><rect x="109.8" y="148" width="12" height="102" fill="#f0d44a" stroke="#33414d" stroke-width="1"/><rect x="123.2" y="136" width="12" height="114" fill="#f5b041" stroke="#33414d" stroke-width="1"/><rect x="136.6" y="124" width="12" height="126" fill="#f08a3c" stroke="#33414d" stroke-width="1"/><rect x="150.0" y="112" width="12" height="138" fill="#e8603a" stroke="#33414d" stroke-width="1"/><rect x="163.4" y="100" width="12" height="150" fill="#d63c3c" stroke="#33414d" stroke-width="1"/><rect x="176.8" y="88" width="12" height="162" fill="#a8203c" stroke="#33414d" stroke-width="1"/>
    <text x="22" y="276" font-family="sans-serif" font-size="18" font-weight="700" fill="${INK}">0</text>
    <text x="170" y="276" font-family="sans-serif" font-size="18" font-weight="700" fill="${INK}">12</text>`],
  // a VHF radio handset with the distress call coming out of it
  ['mayday', `
    <rect x="58" y="96" width="84" height="170" rx="14" fill="#2b3a4a" stroke="#111820" stroke-width="3"/>
    <rect x="72" y="40" width="14" height="60" rx="6" fill="#111820"/>
    <rect x="72" y="114" width="56" height="36" rx="5" fill="#a8dcb4"/><path d="M80 126 h26 M80 138 h36" stroke="#2b3a4a" stroke-width="3"/>
    <rect x="72" y="166" width="56" height="20" rx="6" fill="#d62828"/>
    <g fill="#8a97a5"><circle cx="82" cy="204" r="6"/><circle cx="100" cy="204" r="6"/><circle cx="118" cy="204" r="6"/><circle cx="82" cy="226" r="6"/><circle cx="100" cy="226" r="6"/><circle cx="118" cy="226" r="6"/></g>
    <path d="M150 60 q16 16 0 32 M164 48 q28 28 0 56 M178 36 q40 40 0 80" fill="none" stroke="#d62828" stroke-width="5" stroke-linecap="round"/>`],
  // the load-line mark on a ship's side: a ring crossed by a line, beside it the ladder of draught marks
  ['loadline', `
    <rect x="0" y="20" width="200" height="246" fill="#2f3b48"/>
    <rect x="0" y="236" width="200" height="56" fill="${SEA}" opacity=".9"/>
    <path d="M0 244 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>
    <circle cx="70" cy="150" r="36" fill="none" stroke="#ffffff" stroke-width="7"/>
    <path d="M20 150 H120" stroke="#ffffff" stroke-width="7"/>
    <path d="M136 92 V214 M136 100 H176 M136 130 H176 M136 160 H176 M136 190 H176" stroke="#ffffff" stroke-width="6"/>
    <path d="M140 72 H70" stroke="#fff" stroke-width="7"/><path d="M70 72 V100" stroke="#fff" stroke-width="5" opacity="0"/>`],
  // a chart with a scale bar: the nautical mile split into ten cable lengths
  ['cablelength', `
    <rect x="16" y="40" width="168" height="220" rx="6" fill="#f6efd8" stroke="#b9ad8f" stroke-width="3"/>
    <path d="M30 70 Q70 60 90 90 Q110 120 160 110" fill="none" stroke="#7fc3e8" stroke-width="10" opacity=".7"/>
    <path d="M40 160 Q60 140 90 150 Q110 168 92 186 Q60 196 40 160 Z" fill="#e6d49a" stroke="#9c8f70" stroke-width="2"/>
    <path d="M30 230 H170" stroke="${INK}" stroke-width="4"/>
    ${Array.from({ length: 11 }, (_, i) => `<path d="M${30 + i * 14} ${i % 5 === 0 ? 216 : 222} V230" stroke="${INK}" stroke-width="${i % 5 === 0 ? 3 : 2}"/>`).join('')}
    <rect x="30" y="232" width="14" height="10" fill="#d62828"/>
    <path d="M150 70 l8 20 l-8 -6 l-8 6 Z" fill="${INK}"/>`],
] as never, '#ffffff', '', CARDS);
