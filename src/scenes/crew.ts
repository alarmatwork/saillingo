// "Who works on a ship": one person per card, told apart by clothes, hat and
// what they hold. Drawn in the catalogue's 187 x 335 card box.
import { catalog } from './catalog.ts';

const SKIN = '#f2c9a0', SKIN_D = '#c98f5f', NAVY = '#1d2f4f', GOLD = '#e0b43c', DARK = '#33414d', STEEL = '#8a97a5';

interface Look {
  jacket: string;
  trousers: string;
  /** drawn on the torso (stripes, buttons, apron ...) */
  chest?: string;
  /** hat or hair, drawn on top of the head */
  hat?: string;
  /** anything held or worn in front */
  front?: string;
  /** drawn over the face (beard) */
  face?: string;
  /** smaller person (the youngest crew member) */
  small?: boolean;
}

function person(l: Look): string {
  const body = `
    <rect x="72" y="200" width="17" height="62" rx="5" fill="${l.trousers}"/><rect x="97" y="200" width="17" height="62" rx="5" fill="${l.trousers}"/>
    <ellipse cx="78" cy="265" rx="14" ry="7" fill="#1b232b"/><ellipse cx="108" cy="265" rx="14" ry="7" fill="#1b232b"/>
    <path d="M66 126 L46 194" stroke="${l.jacket}" stroke-width="17" stroke-linecap="round"/><path d="M120 126 L140 194" stroke="${l.jacket}" stroke-width="17" stroke-linecap="round"/>
    <circle cx="45" cy="200" r="9" fill="${SKIN}"/><circle cx="141" cy="200" r="9" fill="${SKIN}"/>
    <path d="M62 136 Q62 118 80 116 H106 Q124 118 124 136 V208 H62 Z" fill="${l.jacket}"/>
    ${l.chest ?? ''}
    <rect x="86" y="104" width="14" height="16" fill="${SKIN}"/>
    <circle cx="93" cy="92" r="24" fill="${SKIN}"/>
    <circle cx="85" cy="90" r="2.6" fill="${DARK}"/><circle cx="101" cy="90" r="2.6" fill="${DARK}"/>
    <path d="M86 102 Q93 107 100 102" fill="none" stroke="${SKIN_D}" stroke-width="2.5" stroke-linecap="round"/>
    ${l.face ?? ''}${l.hat ?? ''}${l.front ?? ''}`;
  // the youngest one is drawn smaller, standing on the same floor
  return l.small ? `<g transform="translate(93 270) scale(0.8) translate(-93 -270)">${body}</g>` : body;
}

/** peaked officer's cap: white crown, dark band, black visor and a gold badge */
const officerCap = `<path d="M64 76 Q93 56 122 76 L118 82 H68 Z" fill="#fff" stroke="${DARK}" stroke-width="2.5"/>
  <rect x="68" y="80" width="50" height="9" fill="${NAVY}"/><path d="M68 89 Q93 98 112 89" fill="#111820"/><circle cx="93" cy="79" r="5" fill="${GOLD}"/>`;
/** gold rings on both sleeves near the cuff */
const cuffs = (n: number) => Array.from({ length: n }, (_, i) =>
  `<path d="M${39 - i * 1.5} ${184 - i * 5} l15 5 M${147 + i * 1.5} ${184 - i * 5} l-15 5" stroke="${GOLD}" stroke-width="2.5"/>`).join('');
const shirtAndTie = `<path d="M82 117 L93 140 L104 117 Z" fill="#fff"/><path d="M93 124 l-4 10 l4 10 l4 -10 Z" fill="#111820"/>`;
const buttons = `<circle cx="93" cy="160" r="2.5" fill="${GOLD}"/><circle cx="93" cy="178" r="2.5" fill="${GOLD}"/><circle cx="93" cy="196" r="2.5" fill="${GOLD}"/>`;
const stripes = (color: string) => [130, 144, 158, 172, 186, 200].map((y) => `<path d="M62 ${y} H124" stroke="${color}" stroke-width="6"/>`).join('');

export const crew = catalog('crew', '#efe7f6', [
  // the master: four gold rings, a beard, the white-topped cap
  ['captain', person({
    jacket: NAVY, trousers: NAVY, hat: officerCap,
    chest: shirtAndTie + buttons + cuffs(4),
    face: `<path d="M70 92 Q72 126 93 128 Q114 126 116 92 Q108 110 93 110 Q78 110 70 92 Z" fill="#e8e8e8" stroke="#b9b9b9" stroke-width="1.5"/><path d="M86 102 Q93 107 100 102" fill="none" stroke="${SKIN_D}" stroke-width="2.5"/>`,
  })],
  // the officer of the watch: the same uniform with fewer rings, and the chart in hand
  ['mate', person({
    jacket: NAVY, trousers: NAVY, hat: officerCap,
    chest: shirtAndTie + buttons + cuffs(2),
    front: `<rect x="128" y="160" width="46" height="62" rx="3" fill="#f6eed7" stroke="#a08a55" stroke-width="2.5" transform="rotate(12 151 191)"/>
      <path d="M136 176 q10 -8 20 2 t16 4 M134 196 q12 6 24 -4" fill="none" stroke="#5b9bd5" stroke-width="2.5" transform="rotate(12 151 191)"/>`,
  })],
  // the boatswain: knitted cap, sweater, a coil of rope on the shoulder and the whistle on its lanyard
  ['bosun', person({
    jacket: '#4a5f3a', trousers: '#2f3b46',
    hat: `<path d="M68 84 Q68 58 93 58 Q118 58 118 84 Z" fill="#c62828"/><rect x="66" y="78" width="54" height="10" rx="4" fill="#9a1d1d"/><circle cx="93" cy="56" r="6" fill="#c62828"/>`,
    chest: `<path d="M62 150 H124" stroke="#3b4d2e" stroke-width="3"/>
      <path d="M84 118 L98 168" stroke="${GOLD}" stroke-width="2"/><rect x="94" y="166" width="14" height="6" rx="3" fill="${STEEL}" stroke="${DARK}" stroke-width="1.5"/>`,
    front: `<ellipse cx="68" cy="140" rx="20" ry="28" fill="none" stroke="#e3c074" stroke-width="7" transform="rotate(-20 68 140)"/>
      <ellipse cx="68" cy="140" rx="13" ry="20" fill="none" stroke="#c9a457" stroke-width="5" transform="rotate(-20 68 140)"/>`,
  })],
  // the seaman: striped shirt and the round white sailor's cap
  ['seaman', person({
    jacket: '#ffffff', trousers: NAVY,
    chest: stripes('#1f5fa8') + `<path d="M62 136 Q62 118 80 116 H106 Q124 118 124 136 V208 H62 Z" fill="none" stroke="#c9d6e2" stroke-width="2"/>`,
    hat: `<path d="M70 78 Q70 66 93 66 Q116 66 116 78 Z" fill="#fff" stroke="#9aa6b2" stroke-width="2.5"/><rect x="66" y="76" width="54" height="9" rx="4" fill="#fff" stroke="#9aa6b2" stroke-width="2.5"/>`,
  })],
  // the youngest on board: a small figure with a bucket and a deck brush
  ['deckboy', person({
    small: true, jacket: '#7cb6e8', trousers: '#4a5866',
    hat: `<path d="M70 86 Q70 64 93 64 Q116 64 116 86 Q106 74 93 74 Q80 74 70 86 Z" fill="#8a5a2b"/>`,
    front: `<path d="M150 70 L136 220" stroke="#b07a43" stroke-width="6" stroke-linecap="round"/><rect x="118" y="214" width="38" height="14" rx="3" fill="#c3a26b" stroke="#7a5f3a" stroke-width="2"/>
      <path d="M22 206 H62 L58 252 H26 Z" fill="${STEEL}" stroke="${DARK}" stroke-width="2.5"/><path d="M26 206 Q42 186 58 206" fill="none" stroke="${DARK}" stroke-width="2.5"/>`,
  })],
  // the cook: tall white hat, white jacket, apron and a ladle
  ['cook', person({
    jacket: '#ffffff', trousers: '#5a6470',
    chest: `<path d="M62 136 Q62 118 80 116 H106 Q124 118 124 136 V208 H62 Z" fill="none" stroke="#c9d6e2" stroke-width="2"/>
      <path d="M74 150 H112 V212 H74 Z" fill="#e8eef3" stroke="#9aa6b2" stroke-width="2"/><circle cx="84" cy="130" r="2.5" fill="#9aa6b2"/><circle cx="102" cy="130" r="2.5" fill="#9aa6b2"/>`,
    hat: `<path d="M72 78 V64 Q60 56 68 44 Q76 32 88 40 Q94 28 106 36 Q122 34 120 50 Q128 58 114 64 V78 Z" fill="#fff" stroke="#9aa6b2" stroke-width="2.5"/>`,
    front: `<path d="M141 196 L150 124" stroke="${STEEL}" stroke-width="5" stroke-linecap="round"/><path d="M138 124 Q150 140 162 124 Z" fill="${STEEL}" stroke="${DARK}" stroke-width="2"/>`,
  })],
  // the engineer: blue overalls, a big spanner, a smudge of oil
  ['engineer', person({
    jacket: '#2e6fb5', trousers: '#2e6fb5',
    chest: `<path d="M74 118 V150 H112 V118" fill="none" stroke="#1f4f86" stroke-width="3"/><rect x="82" y="150" width="22" height="16" rx="2" fill="#2a63a3" stroke="#1f4f86" stroke-width="2"/>`,
    face: `<path d="M104 96 q5 2 8 -1" stroke="#555" stroke-width="3" stroke-linecap="round"/>`,
    hat: `<path d="M70 80 Q70 62 93 62 Q116 62 116 80 Z" fill="#2e6fb5"/><path d="M110 78 H130" stroke="#1f4f86" stroke-width="6" stroke-linecap="round"/>`,
    // an open-end spanner held up in the right hand
    front: `<g transform="translate(141 198) rotate(24)" stroke="${DARK}" stroke-width="2">
      <rect x="-5.5" y="-66" width="11" height="76" rx="5" fill="${STEEL}"/>
      <path d="M-6 -87.7 A15 15 0 1 0 6 -87.7 L6 -79 Q0 -73 -6 -79 Z" fill="${STEEL}"/>
      <path d="M0 3 a9 9 0 1 0 0.01 0 Z M0 8 a4 4 0 1 1 -0.01 0 Z" fill="${STEEL}" fill-rule="evenodd"/></g>
      <circle cx="141" cy="198" r="9" fill="${SKIN}"/>`,
  })],
  // the helmsman: hands on a spoked ship's wheel
  ['helmsman', person({
    jacket: '#3e6b8f', trousers: NAVY,
    hat: `<path d="M70 84 Q72 66 93 66 Q114 66 116 84 Q104 76 93 76 Q82 76 70 84 Z" fill="#6d4520"/>`,
    front: `<g transform="translate(93 186)"><g stroke="#8a5a2b" stroke-width="6" stroke-linecap="round">
      <path d="M0 -62 V62 M-62 0 H62 M-44 -44 L44 44 M44 -44 L-44 44"/></g>
      <circle r="44" fill="none" stroke="#a0703a" stroke-width="10"/><circle r="9" fill="#6d4520"/></g>`,
  })],
  // the pilot: reflective jacket and the H flag ("I have a pilot on board")
  ['pilot', person({
    jacket: '#f5a623', trousers: '#2f3b46',
    chest: `<path d="M62 160 H124 M62 186 H124" stroke="#e8eef3" stroke-width="7"/><path d="M80 118 V208 M106 118 V208" stroke="#e8eef3" stroke-width="5"/>`,
    hat: `<path d="M68 84 Q68 58 93 58 Q118 58 118 84 Z" fill="#fff" stroke="#9aa6b2" stroke-width="2.5"/><path d="M64 84 H122" stroke="#9aa6b2" stroke-width="5" stroke-linecap="round"/>`,
    front: `<path d="M146 210 V60" stroke="${DARK}" stroke-width="4"/><rect x="146" y="60" width="20" height="40" fill="#fff" stroke="${DARK}" stroke-width="1.5"/><rect x="166" y="60" width="20" height="40" fill="#d62828" stroke="${DARK}" stroke-width="1.5"/>`,
  })],
  // the shipowner: a business suit, a briefcase and a model of the ship
  ['shipowner', person({
    jacket: '#5a6470', trousers: '#4a525c',
    chest: `<path d="M82 117 L93 150 L104 117 Z" fill="#fff"/><path d="M93 124 l-4 14 l4 14 l4 -14 Z" fill="#b71c1c"/><path d="M80 118 L93 160 M106 118 L93 160" stroke="#3e4650" stroke-width="2"/>`,
    hat: `<path d="M70 84 Q70 66 93 66 Q116 66 116 84 Q112 74 93 74 Q74 74 70 84 Z" fill="#9aa6b2"/>`,
    front: `<rect x="20" y="200" width="44" height="34" rx="4" fill="#6d4520" stroke="#3e2810" stroke-width="2.5"/><path d="M34 200 v-6 h16 v6" fill="none" stroke="#3e2810" stroke-width="3"/>
      <path d="M128 182 H178 L170 196 H136 Z" fill="#d62828" stroke="#7f1d1d" stroke-width="2"/><rect x="146" y="168" width="16" height="14" fill="#fff" stroke="${DARK}" stroke-width="1.5"/><rect x="150" y="160" width="6" height="8" fill="#111820"/>`,
  })],
], '#ffffff', '', { cols: 4, w: 187, h: 232, gapX: 10.5, gapY: 10, x0: 10, y0: 12 });
