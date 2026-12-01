// Sailing activities (verbs): one card per activity, each a small drawing of the action.
// Drawings are made for a 187 x 335 card (see catalog.ts) and use roughly y 30..290.
import { catalog } from './catalog.ts';

const SEA = '#7fc3e8', HULL = '#f4f6f8', DARK = '#33414d', STEEL = '#8a97a5';
const ROPE = '#e3c074', SAIL = '#ffffff', SAILEDGE = '#8aa2b8', QUAY = '#aab4be', ARROW = '#e4572e';

/** a small sailing boat seen from above, bow up, centred at 0,0 */
const topBoat = (fill = HULL) => `<path d="M0 -26 Q12 -8 10 20 L-10 20 Q-12 -8 0 -26 Z" fill="${fill}" stroke="${DARK}" stroke-width="2.5" stroke-linejoin="round"/>`;
/** an arrow head pointing along +x, at 0,0 */
const head = (color = ARROW) => `<path d="M0 0 l-12 -7 v14 Z" fill="${color}"/>`;

export const activities = catalog('activities', '#e8eef7', [
  // beating to windward: the wind from the top, the boat zigzags up against it
  ['beat', `<path d="M93 30 V66" stroke="#4c7aa8" stroke-width="6" stroke-linecap="round"/><path d="M93 78 l-11 -16 h22 Z" fill="#4c7aa8"/>
    <path d="M93 280 L48 232 L138 178 L56 126 L93 100" fill="none" stroke="${ARROW}" stroke-width="4" stroke-dasharray="9 6" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="translate(93 100) rotate(25)">${topBoat()}</g>`],
  // reefing: the lower part of the mainsail is bundled along the boom and tied
  ['reef', `<rect x="88" y="34" width="8" height="244" rx="2" fill="#a7b3bf" stroke="#4c5d6e" stroke-width="2"/>
    <path d="M86 40 L86 196 L24 196 Q46 120 86 40 Z" fill="${SAIL}" stroke="${SAILEDGE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M26 196 H86" stroke="#c9d6e2" stroke-width="2" stroke-dasharray="5 4"/>
    <rect x="22" y="196" width="66" height="22" rx="10" fill="#e9eef3" stroke="${SAILEDGE}" stroke-width="2"/>
    <rect x="18" y="218" width="74" height="9" rx="4" fill="#a7b3bf" stroke="#4c5d6e" stroke-width="2"/>
    <g stroke="${ARROW}" stroke-width="3" stroke-linecap="round"><path d="M36 192 V230 M54 192 V230 M72 192 V230"/></g>
    <path d="M128 120 V178" stroke="${ARROW}" stroke-width="5" stroke-linecap="round"/><path d="M128 190 l-10 -16 h20 Z" fill="${ARROW}"/>`],
  // trimming: a jib with telltales, its sheet led to a winch, pulled in or eased
  ['trim', `<path d="M40 40 L40 220 L150 220 Q110 120 40 40 Z" fill="${SAIL}" stroke="${SAILEDGE}" stroke-width="2.5" stroke-linejoin="round"/>
    <g stroke="#e4572e" stroke-width="3" stroke-linecap="round"><path d="M66 110 h14 M74 150 h14 M84 186 h14"/></g>
    <path d="M150 220 L150 252" stroke="${ROPE}" stroke-width="4"/>
    <rect x="132" y="250" width="36" height="24" rx="6" fill="${STEEL}" stroke="${DARK}" stroke-width="2.5"/>
    <path d="M118 246 Q150 232 182 246" fill="none" stroke="${ARROW}" stroke-width="3"/><g transform="translate(182 246) rotate(25)">${head()}</g><g transform="translate(118 246) rotate(155)">${head()}</g>`],
  // rigging: stepping the mast and setting up the stays with a turnbuckle and a spanner
  ['rig', `<rect x="88" y="34" width="10" height="230" rx="2" fill="#a7b3bf" stroke="#4c5d6e" stroke-width="2"/>
    <path d="M92 46 L26 262 M94 46 L162 262" stroke="${DARK}" stroke-width="2.5"/>
    <path d="M70 120 L118 120" stroke="#5c6b7a" stroke-width="5" stroke-linecap="round"/>
    <rect x="150" y="214" width="12" height="32" rx="4" fill="${STEEL}" stroke="${DARK}" stroke-width="2" transform="rotate(-17 156 230)"/>
    <path d="M126 250 l18 -18 M138 226 a9 9 0 1 0 12 12" stroke="${ARROW}" stroke-width="5" stroke-linecap="round" fill="none"/>
    <rect x="10" y="262" width="167" height="12" fill="#dcb67a"/>`],
  // lashing: a box and a fuel can held down on deck with crossed straps
  ['lash', `<rect x="0" y="246" width="187" height="18" fill="#dcb67a"/>
    <rect x="34" y="150" width="120" height="96" rx="6" fill="#d9a35b" stroke="#7a5a30" stroke-width="3"/>
    <path d="M34 182 H154 M34 214 H154" stroke="#b9873f" stroke-width="2"/>
    <path d="M20 250 L94 146 L168 250" fill="none" stroke="#1d4e89" stroke-width="9" stroke-linejoin="round"/>
    <path d="M16 250 L16 236 M172 250 L172 236" stroke="${STEEL}" stroke-width="6"/>
    <rect x="86" y="140" width="16" height="12" rx="2" fill="${STEEL}" stroke="${DARK}" stroke-width="2"/>`],
  // mooring: a boat alongside the quay, made fast with lines to two bollards
  ['moor', `<rect x="120" y="30" width="67" height="260" fill="${QUAY}"/><path d="M120 30 V290" stroke="#5c6b7a" stroke-width="3"/>
    <rect x="0" y="30" width="120" height="260" fill="${SEA}"/>
    <g transform="translate(86 160) scale(1.6)">${topBoat()}</g>
    <circle cx="146" cy="80" r="8" fill="${DARK}"/><circle cx="146" cy="240" r="8" fill="${DARK}"/>
    <path d="M86 120 Q120 90 146 80 M88 192 Q120 230 146 240" fill="none" stroke="${ROPE}" stroke-width="4"/>
    <g fill="#ffffff" stroke="${DARK}" stroke-width="1.5"><rect x="98" y="140" width="9" height="16" rx="4"/><rect x="98" y="168" width="9" height="16" rx="4"/></g>`],
  // anchoring: the boat on the surface, the chain paid out to the anchor dug into the bottom
  ['anchoring', `<rect x="0" y="96" width="187" height="194" fill="${SEA}"/>
    <path d="M0 96 q16 -8 31 0 t31 0 t31 0 t31 0 t31 0 t31 0" fill="none" stroke="#1e88c9" stroke-width="4"/>
    <path d="M8 86 H112 Q106 104 92 106 H22 Q12 104 8 86 Z" fill="${HULL}" stroke="${DARK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M60 86 V34" stroke="${DARK}" stroke-width="4"/>
    <path d="M108 96 Q128 170 150 246" fill="none" stroke="${DARK}" stroke-width="4" stroke-dasharray="7 4"/>
    <rect x="0" y="262" width="187" height="28" fill="#e2c48d"/>
    <path d="M150 246 V270 M136 262 Q150 280 164 262" fill="none" stroke="${DARK}" stroke-width="5" stroke-linecap="round"/>`],
  // navigating: a chart with a coastline, a course line, dividers and a compass rose
  ['navigate', `<rect x="14" y="56" width="160" height="200" rx="4" fill="#f4efe0" stroke="#b9ad8f" stroke-width="3"/>
    <path d="M14 56 H70 Q82 96 60 120 Q40 150 14 158 Z" fill="#e7d7a8" stroke="#b9975a" stroke-width="2"/>
    <path d="M52 220 L146 102" stroke="${ARROW}" stroke-width="3" stroke-dasharray="8 5"/>
    <circle cx="52" cy="220" r="5" fill="${ARROW}"/><circle cx="146" cy="102" r="5" fill="${ARROW}"/>
    <g transform="translate(134 214)"><circle r="22" fill="none" stroke="#1d4e89" stroke-width="2"/><path d="M0 -26 L6 0 L0 26 L-6 0 Z" fill="#1d4e89"/><path d="M-26 0 L0 -5 L26 0 L0 5 Z" fill="#8aa2b8"/></g>
    <path d="M96 66 L80 168 M96 66 L118 164" stroke="${DARK}" stroke-width="3.5" stroke-linecap="round"/><circle cx="96" cy="64" r="5" fill="${DARK}"/>`],
  // warping: moving the boat along the quay by pulling on her lines (here round a bollard)
  ['warp', `<rect x="120" y="30" width="67" height="260" fill="${QUAY}"/><path d="M120 30 V290" stroke="#5c6b7a" stroke-width="3"/>
    <rect x="0" y="30" width="120" height="260" fill="${SEA}"/>
    <g transform="translate(86 196) scale(1.5)">${topBoat()}</g>
    <circle cx="146" cy="70" r="8" fill="${DARK}"/>
    <path d="M86 158 Q116 110 146 70 L168 70" fill="none" stroke="${ROPE}" stroke-width="4"/>
    <path d="M40 210 V120" stroke="${ARROW}" stroke-width="5" stroke-linecap="round"/><path d="M40 106 l-10 16 h20 Z" fill="${ARROW}"/>`],
  // hoisting: the sail goes up the mast on its halyard
  ['hoist', `<rect x="88" y="30" width="10" height="250" rx="2" fill="#a7b3bf" stroke="#4c5d6e" stroke-width="2"/>
    <path d="M86 110 L86 250 L36 250 Q54 180 86 110 Z" fill="${SAIL}" stroke="${SAILEDGE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M86 110 L100 36 L106 36 L106 250" fill="none" stroke="${ROPE}" stroke-width="3"/>
    <path d="M140 220 V96" stroke="${ARROW}" stroke-width="5" stroke-linecap="round"/><path d="M140 80 l-10 16 h20 Z" fill="${ARROW}"/>`],
  // bunkering: taking on fuel from the fuel pump on the quay
  ['bunker', `<rect x="0" y="230" width="187" height="60" fill="${SEA}"/>
    <rect x="112" y="60" width="56" height="150" rx="6" fill="#2e9e4f" stroke="#1d6b34" stroke-width="3"/>
    <rect x="120" y="74" width="40" height="28" rx="3" fill="#e9f5ec" stroke="#1d6b34" stroke-width="2"/>
    <path d="M126 84 h28 M126 94 h20" stroke="#1d6b34" stroke-width="2"/>
    <rect x="100" y="210" width="87" height="20" fill="${QUAY}"/>
    <path d="M118 130 Q60 120 52 170" fill="none" stroke="#111820" stroke-width="7" stroke-linecap="round"/>
    <path d="M40 166 L64 174 L58 192 L44 186 Z" fill="#111820"/>
    <path d="M4 214 H96 Q90 236 76 238 H18 Q8 236 4 214 Z" fill="${HULL}" stroke="${DARK}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="44" y="204" width="16" height="10" rx="2" fill="${DARK}"/>
    <path d="M52 196 V202" stroke="#e9b949" stroke-width="4" stroke-linecap="round"/>`],
  // weighing anchor: the chain is hauled in and the anchor comes up off the bottom
  ['weigh', `<rect x="0" y="96" width="187" height="194" fill="${SEA}"/>
    <path d="M0 96 q16 -8 31 0 t31 0 t31 0 t31 0 t31 0 t31 0" fill="none" stroke="#1e88c9" stroke-width="4"/>
    <path d="M8 86 H112 Q106 104 92 106 H22 Q12 104 8 86 Z" fill="${HULL}" stroke="${DARK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M60 86 V34" stroke="${DARK}" stroke-width="4"/>
    <rect x="0" y="262" width="187" height="28" fill="#e2c48d"/>
    <path d="M108 96 Q116 140 120 176" fill="none" stroke="${DARK}" stroke-width="4" stroke-dasharray="7 4"/>
    <path d="M120 176 V200 M106 192 Q120 210 134 192" fill="none" stroke="${DARK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M160 236 V150" stroke="${ARROW}" stroke-width="5" stroke-linecap="round"/><path d="M160 136 l-10 16 h20 Z" fill="${ARROW}"/>`],
], '#ffffff', '', { cols: 4, w: 187, h: 232, gapX: 10.5, gapY: 10, x0: 10, y0: 12 });
