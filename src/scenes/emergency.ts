// What to do in an emergency: one drawing per card, in a 200 x 300 box. Two pictures, one per
// lesson: the radio (channel 16, the DSC button, Mayday, Pan-Pan, Sécurité, the EPIRB), and what to
// do when something happens (person overboard, calling for help, cold water, the liferaft, flares, fire).
import { catalog, type Layout } from './catalog.ts';

const INK = '#22303a', RED = '#d62828', SEA = '#7fc3e8', ORANGE = '#f77f00', YELLOW = '#ffd166';
const CARDS: Layout = { cols: 3, w: 253, h: 353, gapX: 10.5, gapY: 10, x0: 10, y0: 12, box: [200, 300] };
const text = (x: number, y: number, s: string, size = 22, fill = INK) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="${size}" fill="${fill}">${s}</text>`;
/** a VHF radio set on a panel, with a display showing t */
const radio = (t: string, extra = '') => `
  <rect x="22" y="96" width="156" height="108" rx="12" fill="#2b3a4a" stroke="#111820" stroke-width="3"/>
  <rect x="36" y="110" width="88" height="46" rx="5" fill="#a8dcb4"/>${text(80, 145, t, 28, '#1d3b2a')}
  <g fill="#8a97a5"><circle cx="150" cy="122" r="9"/><circle cx="150" cy="150" r="9"/><circle cx="48" cy="182" r="7"/><circle cx="72" cy="182" r="7"/><circle cx="96" cy="182" r="7"/></g>
  <path d="M178 150 Q196 150 196 180 V250" fill="none" stroke="#111820" stroke-width="5"/><rect x="180" y="236" width="18" height="40" rx="6" fill="#111820"/>${extra}`;
const waves = (x: number, y: number) => `<path d="M${x} ${y} q12 12 0 24 M${x + 12} ${y - 10} q22 22 0 44 M${x + 24} ${y - 20} q32 32 0 64" fill="none" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`;
const water = `<rect x="6" y="230" width="188" height="64" rx="10" fill="${SEA}"/><path d="M10 238 q14 -8 28 0 t28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`;

export const radiocalls = catalog('radiocalls', '#eaf2f8', [
  // the radio tuned to channel 16
  ['ch16', `${radio('16')}${waves(118, 46)}`],
  // the red distress button under its flap
  ['dsc', `<rect x="30" y="60" width="140" height="190" rx="16" fill="#2b3a4a" stroke="#111820" stroke-width="3"/>
    <rect x="46" y="78" width="108" height="44" rx="5" fill="#a8dcb4"/>${text(100, 108, 'DSC', 24, '#1d3b2a')}
    <rect x="58" y="146" width="84" height="84" rx="12" fill="${RED}" stroke="#7f1d1d" stroke-width="3"/>
    ${text(100, 196, 'DISTRESS', 13, '#fff')}
    <path d="M58 146 L142 146 L132 112 L68 112 Z" fill="#ffffff" fill-opacity=".35" stroke="#7f1d1d" stroke-width="2"/>
    <path d="M100 250 Q120 270 160 262" fill="none" stroke="${YELLOW}" stroke-width="8" stroke-linecap="round"/><circle cx="168" cy="262" r="12" fill="#f2c9a0" stroke="${INK}" stroke-width="2"/>`],
  // someone at the radio calling, the words in a speech bubble
  ['maydaycall', `<circle cx="62" cy="200" r="26" fill="#f2c9a0" stroke="${INK}" stroke-width="3"/><path d="M38 190 Q62 160 86 190 Z" fill="#1d4e89"/>
    <path d="M30 296 Q30 236 62 232 Q94 236 94 296" fill="#e4572e" stroke="${INK}" stroke-width="3"/>
    <rect x="84" y="196" width="18" height="34" rx="6" fill="#111820" transform="rotate(-20 93 213)"/>
    <path d="M28 40 H182 Q192 40 192 50 V146 Q192 156 182 156 H96 L72 184 L76 156 H28 Q18 156 18 146 V50 Q18 40 28 40 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
    ${text(105, 80, 'MAYDAY', 26, RED)}${text(105, 108, 'MAYDAY', 22, RED)}${text(105, 134, 'MAYDAY', 18, RED)}`],
  // a boat drifting without its engine: help needed, but no one is in danger of their life yet
  ['panpan', `${water}
    <path d="M40 226 H160 Q150 254 120 258 H66 Q46 254 40 226 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M100 226 V120" stroke="${INK}" stroke-width="5"/>
    <path d="M46 254 q-10 14 -2 26" fill="none" stroke="#5a6b7a" stroke-width="4" stroke-dasharray="4 5"/>
    <g transform="translate(140 90)"><circle r="30" fill="${YELLOW}" stroke="${INK}" stroke-width="3"/>${text(0, 9, '!', 30)}</g>
    <path d="M40 112 Q60 90 80 110" fill="none" stroke="#9fb3c8" stroke-width="5" stroke-linecap="round"/><path d="M30 140 Q60 120 86 140" fill="none" stroke="#9fb3c8" stroke-width="5" stroke-linecap="round"/>`],
  // a warning to everyone: a storm cloud and a triangle sign
  ['securite', `<path d="M40 120 Q36 80 76 82 Q90 50 126 62 Q166 60 164 100 Q186 108 176 132 H48 Q30 130 40 120 Z" fill="#8a97a5" stroke="${INK}" stroke-width="3"/>
    <path d="M90 136 L76 172 H96 L84 206" fill="none" stroke="${YELLOW}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M140 160 L182 236 H98 Z" fill="${YELLOW}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${text(140, 228, '!', 40)}
    <path d="M24 256 q14 -8 28 0 t28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="${SEA}" stroke-width="6"/>`],
  // the satellite beacon: an orange tube with its antenna, a satellite above
  ['epirb', `${water}
    <rect x="76" y="118" width="48" height="126" rx="12" fill="${ORANGE}" stroke="#9a4a00" stroke-width="3"/>
    <rect x="84" y="160" width="32" height="40" rx="4" fill="#fff"/><path d="M100 118 V66" stroke="${INK}" stroke-width="5"/><circle cx="100" cy="62" r="6" fill="${RED}"/>
    <g transform="translate(150 50) rotate(20)"><rect x="-10" y="-8" width="20" height="16" fill="#c3ced8" stroke="${INK}" stroke-width="2"/><rect x="-42" y="-6" width="28" height="12" fill="#1d4e89"/><rect x="14" y="-6" width="28" height="12" fill="#1d4e89"/></g>
    <path d="M110 74 Q124 66 134 60" fill="none" stroke="${RED}" stroke-width="3" stroke-dasharray="5 5"/>`],
] as never, '#ffffff', '', CARDS);

export const emergency = catalog('emergency', '#fbecec', [
  // a person in the water, someone on board pointing, a lifebuoy flying out
  ['mob', `${water}
    <circle cx="60" cy="236" r="14" fill="#f2c9a0" stroke="${INK}" stroke-width="2.5"/><path d="M46 226 Q60 214 74 226 Z" fill="#7a4a2a"/><path d="M42 244 l-14 -22 M78 244 l14 -22" stroke="#f2c9a0" stroke-width="6" stroke-linecap="round"/>
    <path d="M110 160 H196 V230 H124 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <circle cx="160" cy="98" r="13" fill="#f2c9a0" stroke="${INK}" stroke-width="2.5"/><path d="M160 111 V150" stroke="#e4572e" stroke-width="16" stroke-linecap="round"/>
    <path d="M154 122 L110 104" stroke="#e4572e" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(92 168)"><circle r="20" fill="none" stroke="${RED}" stroke-width="10"/><circle r="20" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="15.7 15.7"/></g>
    <path d="M92 190 Q80 214 70 222" fill="none" stroke="${YELLOW}" stroke-width="3" stroke-dasharray="4 4"/>`],
  // a phone showing 112
  ['rescuecall', `<rect x="56" y="40" width="92" height="180" rx="16" fill="#2b3a4a" stroke="#111820" stroke-width="3"/>
    <rect x="64" y="58" width="76" height="140" rx="6" fill="#eaf2f8"/>${text(102, 120, '112', 32, RED)}
    <circle cx="102" cy="164" r="16" fill="#2e9e4f"/><path d="M94 160 q4 10 12 10 l2 -4 l-5 -3 l-2 2 q-3 -1 -5 -5 l2 -2 l-3 -5 Z" fill="#fff"/>
    ${waves(150, 70)}
    <path d="M20 262 q14 -8 28 0 t28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="${SEA}" stroke-width="6"/>`],
  // a head in cold water with a clock: minutes count
  ['coldwater', `<rect x="6" y="150" width="188" height="144" rx="10" fill="#5aa6d6"/><path d="M10 158 q14 -8 28 0 t28 0 t28 0 t28 0 t28 0 t28 0" fill="none" stroke="#fff" stroke-width="3"/>
    <circle cx="70" cy="150" r="20" fill="#d6e4f0" stroke="${INK}" stroke-width="2.5"/><path d="M52 140 Q70 124 88 140 Z" fill="#e4572e"/>
    <path d="M60 148 h4 M76 148 h4 M62 160 q8 -5 16 0" stroke="${INK}" stroke-width="2.5" fill="none"/>
    <path d="M44 172 H96 L90 200 H50 Z" fill="${ORANGE}" stroke="#9a4a00" stroke-width="2.5"/>
    <g transform="translate(140 80)"><circle r="40" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M0 0 V-28 M0 0 L18 10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-6 -48 h12" stroke="${INK}" stroke-width="6"/></g>
    <path d="M150 210 l8 14 M168 200 l4 16 M132 216 l10 10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`],
  // a sinking yacht, the liferaft beside it, someone stepping up into it
  ['abandonship', `${water}
    <path d="M10 210 L90 250 L80 270 L6 236 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M50 228 L86 120" stroke="${INK}" stroke-width="5"/>
    <path d="M110 240 Q150 160 190 240 Z" fill="${ORANGE}" stroke="#9a4a00" stroke-width="3"/><rect x="104" y="234" width="92" height="20" rx="10" fill="#22303a"/>
    <path d="M136 238 Q150 204 164 238 Z" fill="#5a2b00"/>
    <path d="M70 236 Q84 170 132 196" fill="none" stroke="#2e9e4f" stroke-width="7" stroke-linecap="round"/><path d="M116 182 L134 197 L112 204" fill="none" stroke="#2e9e4f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`],
  // flames, and an extinguisher aimed at their base
  ['fire', `<path d="M30 250 Q20 190 52 160 Q50 190 66 196 Q60 150 94 120 Q92 160 112 170 Q120 150 116 130 Q150 170 140 250 Z" fill="${ORANGE}" stroke="#9a2a00" stroke-width="3" stroke-linejoin="round"/>
    <path d="M56 250 Q50 214 72 196 Q76 218 92 222 Q96 200 104 186 Q124 214 116 250 Z" fill="${YELLOW}"/>
    <path d="M20 252 H180" stroke="${INK}" stroke-width="5"/>
    <rect x="156" y="150" width="30" height="96" rx="12" fill="${RED}" stroke="#7f1d1d" stroke-width="3"/><path d="M164 150 V136 H178 V150" fill="${INK}"/>
    <path d="M166 140 Q140 150 132 228" fill="none" stroke="${INK}" stroke-width="5"/>
    <path d="M132 230 l-30 14 l4 6 Z M132 230 l-34 4 l2 8 Z" fill="#eef2f5" stroke="#c3ced8" stroke-width="1.5"/>`],
] as never, '#ffffff', '', CARDS);

/** a flare held up in a hand: the light at the top in the given colours */
const handHeld = (flame: string, glow: string, edge: string) => `<path d="M100 26 l10 28 l28 -10 l-16 26 l28 12 l-30 8 l8 30 l-28 -18 l-28 18 l8 -30 l-30 -8 l28 -12 l-16 -26 l28 10 Z" fill="${flame}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="100" cy="76" r="14" fill="${glow}"/>
    <path d="M100 110 q-14 20 -6 40 M100 112 q14 24 6 46" fill="none" stroke="#c3ced8" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <rect x="88" y="116" width="24" height="96" rx="6" fill="${flame}" stroke="${edge}" stroke-width="3"/><rect x="86" y="180" width="28" height="52" rx="6" fill="${INK}"/>
    <path d="M70 232 Q100 216 130 232 V262 H70 Z" fill="#f2c9a0" stroke="${INK}" stroke-width="2.5"/>`;
const NIGHT = `<rect x="-7" y="0" width="214" height="300" rx="16" fill="#14233a"/>`;

// the distress signals: what each looks like, so the card can be told apart at a glance
export const distresssignals = catalog('distresssignals', '#fbecec', [
  // a parachute rocket high in the night sky, a long trail up from the boat
  ['rocket', `${NIGHT}<g fill="#fff" opacity=".8"><circle cx="30" cy="40" r="2"/><circle cx="170" cy="30" r="2"/><circle cx="150" cy="120" r="1.5"/></g>
    <path d="M70 270 Q80 160 100 70" fill="none" stroke="#c3ced8" stroke-width="3" stroke-dasharray="6 6"/>
    <path d="M84 40 Q100 20 116 40" fill="#eef2f5" stroke="#9aa6b2" stroke-width="2"/><path d="M86 40 L100 62 M114 40 L100 62" stroke="#9aa6b2" stroke-width="1.5"/>
    <circle cx="100" cy="68" r="12" fill="${RED}"/><circle cx="100" cy="68" r="26" fill="${RED}" opacity=".3"/>
    <path d="M40 272 H110 Q104 290 86 292 H50 Q42 288 40 272 Z" fill="#fff"/><path d="M0 286 H200" stroke="${SEA}" stroke-width="6"/>`],
  // the red hand flare
  ['handflare', handHeld(RED, '#ffd0c0', '#7f1d1d')],
  // a cloud of orange smoke from a canister floating in the water, a helicopter above
  ['orangesmoke', `${water}
    <path d="M90 230 Q60 200 80 170 Q60 140 96 120 Q100 90 136 92 Q170 90 168 120 Q192 132 176 156 Q190 182 160 190 Q150 214 120 210 Z" fill="${ORANGE}" opacity=".85"/>
    <rect x="86" y="222" width="22" height="30" rx="4" fill="${INK}"/>
    <g transform="translate(60 50)"><ellipse rx="26" ry="12" fill="#c62828"/><path d="M-50 -18 H50 M0 -18 V-10 M20 0 H56" stroke="${INK}" stroke-width="4"/><rect x="50" y="-6" width="8" height="14" fill="${INK}"/></g>`],
  // a white hand flare: a warning, not a call for help
  ['whiteflare', handHeld('#ffffff', '#fffbe0', '#7a8a99')],
  // a person in a boat raising and lowering outstretched arms
  ['armsignal', `${water}
    <path d="M40 232 H160 Q150 260 122 264 H70 Q46 260 40 232 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <circle cx="100" cy="150" r="16" fill="#f2c9a0" stroke="${INK}" stroke-width="2.5"/>
    <path d="M100 166 V226" stroke="#e4572e" stroke-width="22" stroke-linecap="round"/>
    <path d="M92 178 L34 140 M108 178 L166 140" stroke="#e4572e" stroke-width="9" stroke-linecap="round"/>
    <path d="M92 182 L34 210 M108 182 L166 210" stroke="#e4572e" stroke-width="9" stroke-linecap="round" opacity=".3"/>
    <path d="M22 158 v34 l-8 -8 m8 8 l8 -8 M178 158 v34 l-8 -8 m8 8 l8 -8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M22 158 l-8 8 m8 -8 l8 8 M178 158 l-8 8 m8 -8 l8 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`],
  // SOS flashed with a torch: three short, three long, three short
  ['sossignal', `${NIGHT}
    <rect x="30" y="200" width="70" height="34" rx="8" fill="#5a6b7a" stroke="#c3ced8" stroke-width="2" transform="rotate(-25 65 217)"/>
    <path d="M96 196 L196 140 L196 230 Z" fill="#fff6b0" opacity=".35"/>
    <g fill="${YELLOW}">${[0, 1, 2].map((i) => `<circle cx="${40 + i * 20}" cy="70" r="7"/>`).join('')}
      ${[0, 1, 2].map((i) => `<rect x="${24 + i * 44}" y="96" width="36" height="12" rx="6"/>`).join('')}
      ${[0, 1, 2].map((i) => `<circle cx="${40 + i * 20}" cy="134" r="7"/>`).join('')}</g>
    ${text(178, 80, 'S', 24, '#fff')}${text(178, 110, 'O', 24, '#fff')}${text(178, 142, 'S', 24, '#fff')}`],
] as never, '#ffffff', '', CARDS);
