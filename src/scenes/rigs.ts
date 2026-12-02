// Three card pictures of traditional and modern rigs, after the drawings in Estonian skipper-course
// material: the shapes of a single sail, gaff-rigged boats and Bermuda-rigged boats.
// Boats face right (bow to the right). Sails are tan, like old cotton or tanned sails.
import { catalog, type Layout } from './catalog.ts';

const SAIL = '#e2b47c', SAIL_EDGE = '#9a6631', SPAR = '#5a4630', HULL = '#2f5d8a', SEA = '#8fd0ee';

const sail = (d: string) => `<path d="${d}" fill="${SAIL}" stroke="${SAIL_EDGE}" stroke-width="2.5" stroke-linejoin="round"/>`;
const spar = (x1: number, y1: number, x2: number, y2: number, w = 5) =>
  `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${SPAR}" stroke-width="${w}" stroke-linecap="round"/>`;
const stay = (x1: number, y1: number, x2: number, y2: number) =>
  `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#6b7a88" stroke-width="1.5"/>`;

// ---- single sails: a mast and one sail, in a 200 x 300 box -------------------------------
const MX = 100; // mast
const mast1 = `<path d="M${MX} 20 V282" stroke="${SPAR}" stroke-width="6" stroke-linecap="round"/>`;
const water1 = `<rect x="8" y="268" width="184" height="26" rx="10" fill="${SEA}"/>`;

const SHAPES: [string, string][] = [
  // a rectangle hanging from a yard square across the mast
  ['squaresail', `${water1}${mast1}${sail('M28 52 H172 L166 232 Q100 222 34 232 Z')}${spar(18, 50, 182, 50, 6)}`],
  // a long yard slung across the mast, the triangle hanging below it
  ['lateen', `${water1}${mast1}${sail('M22 226 L182 30 L176 214 Q100 214 22 226 Z')}${spar(12, 238, 190, 22, 5)}`],
  // a four-sided sail on a yard that crosses the mast, a little of the sail before the mast
  ['lugsail', `${water1}${sail('M72 104 L176 40 L170 236 L72 236 Z')}${spar(64, 110, 184, 36, 5)}${mast1}`],
  // a four-sided sail behind the mast, its head laced to the gaff
  ['gaffsail', `${water1}${mast1}${sail('M104 92 L178 34 L172 236 L104 236 Z')}${spar(100, 96, 184, 30, 5)}${spar(100, 238, 182, 238, 6)}`],
  // a four-sided sail held out by a sprit running diagonally from the foot of the mast to the peak
  ['spritsail', `${water1}${mast1}${sail('M104 62 L176 36 L170 236 L104 236 Z')}${spar(102, 226, 180, 32, 4.5)}`],
  // a tall triangle: the luff along the mast, the foot on the boom
  ['bermudasail', `${water1}${mast1}${sail('M104 26 Q138 120 174 236 L104 236 Z')}${spar(100, 238, 180, 238, 6)}`],
];

export const sailshapes = catalog('sailshapes', '#e4eef6', SHAPES as [never, string][], '#ffffff', '',
  { cols: 3, w: 253, h: 353, gapX: 10.5, gapY: 10, x0: 10, y0: 12, box: [200, 300] });

// ---- whole boats, in a 300 x 300 box ------------------------------------------------------
const DECK = 248;
/** hull from stern x0 to bow x1, with an optional bowsprit to x2 */
function hull(x0: number, x1: number, sprit = 0): string {
  return `${sprit ? spar(x1 - 10, DECK - 2, sprit, DECK - 6, 4) : ''}
    <path d="M${x0} ${DECK} H${x1} Q${x1 - 10} 266 ${x1 - 36} 270 H${x0 + 26} Q${x0 + 4} 266 ${x0} ${DECK} Z" fill="${HULL}" stroke="#1c3a57" stroke-width="2.5" stroke-linejoin="round"/>`;
}
const mast = (x: number, top: number) => spar(x, DECK, x, top, 5);
/** Bermuda sail on a mast at x: head at y top, boom out to x boomEnd */
const bermuda = (x: number, top: number, boomEnd: number, foot = 238) =>
  `${sail(`M${x - 2} ${top} Q${(x + boomEnd) / 2 - 4} ${(top + foot) / 2} ${boomEnd} ${foot} L${x - 2} ${foot} Z`)}${spar(x, foot + 2, boomEnd - 4, foot + 2, 4.5)}`;
/** gaff sail: jaw at (x, jaw), peak at (px, py), boom out to boomEnd */
const gaff = (x: number, jaw: number, px: number, py: number, boomEnd: number, foot = 238) =>
  `${sail(`M${x - 2} ${jaw} L${px} ${py} L${boomEnd} ${foot} L${x - 2} ${foot} Z`)}${spar(x, jaw + 2, px - 3, py, 4)}${spar(x, foot + 2, boomEnd - 4, foot + 2, 4.5)}`;
/** gaff topsail between the masthead, the gaff peak and the gaff jaw */
const topsail = (x: number, top: number, px: number, py: number, jaw: number) => sail(`M${x - 2} ${top} L${px + 4} ${py - 2} L${x - 2} ${jaw - 4} Z`);
/** headsail: head on the stay, tack at the stem or bowsprit, clew aft */
const headsail = (hx: number, hy: number, tx: number, ty: number, cx: number, cy: number) =>
  `${stay(hx, hy, tx, ty)}${sail(`M${hx + 2} ${hy + 4} L${tx - 2} ${ty - 2} L${cx} ${cy} Z`)}`;

// the drawing box has the card's shape, so the sea runs along the bottom of every card
const RIG: Layout = { cols: 2, w: 385, h: 353, gapX: 10, gapY: 12, x0: 10, y0: 12, box: [327, 300] };
const RIG5: Layout = { cols: 3, w: 253, h: 353, gapX: 10.5, gapY: 10, x0: 10, y0: 12, box: [300, 419] };
/** a boat drawn in 300 x 300, set at the bottom centre of the layout's box, on a strip of sea */
function boats(layout: Layout, items: [string, string][]): [never, string][] {
  const [bw, bh] = layout.box ?? [300, 300];
  return items.map(([id, art]) => [id as never,
    `<rect x="8" y="${bh - 44}" width="${bw - 16}" height="36" rx="10" fill="${SEA}"/><g transform="translate(${(bw - 300) / 2} ${bh - 300 - 8})">${art}</g>`]);
}

export const gaffrigs = catalog('gaffrigs', '#e4eef6', boats(RIG, [
  // one mast, gaff main with a topsail, two headsails (staysail and jib) on a bowsprit
  ['gcutter', `${hull(40, 236, 286)}${headsail(150, 44, 284, 242, 206, 232)}${headsail(150, 104, 232, 246, 178, 238)}
    ${mast(150, 26)}${gaff(150, 112, 66, 58, 48)}${topsail(150, 28, 66, 58, 112)}`],
  // the cutter's sails, and a small jigger right aft on its own little mast
  ['gdundee', `${hull(44, 240, 286)}${headsail(164, 44, 284, 242, 216, 232)}${headsail(164, 104, 236, 246, 190, 238)}
    ${mast(164, 26)}${gaff(164, 112, 84, 60, 70)}${topsail(164, 28, 84, 60, 112)}
    ${mast(40, 146)}${sail('M38 166 L16 152 L12 236 L38 236 Z')}${spar(38, 168, 14, 150, 3.5)}${spar(52, DECK - 2, 4, DECK - 2, 3.5)}`],
  // two masts: the main forward, and a good-sized gaff mizzen with its own topsail
  ['gketch', `${hull(30, 240, 286)}${headsail(172, 46, 284, 242, 222, 232)}${headsail(172, 104, 236, 246, 196, 238)}
    ${mast(172, 26)}${gaff(172, 110, 106, 60, 96)}${topsail(172, 28, 106, 60, 110)}
    ${mast(70, 70)}${gaff(70, 136, 24, 104, 14)}${topsail(70, 72, 24, 104, 136)}`],
  // two masts: the foremast lower, the mainmast aft as tall or taller; gaff sails on both
  ['gschooner', `${hull(18, 250, 292)}${headsail(196, 70, 290, 242, 236, 234)}${headsail(196, 112, 246, 246, 214, 238)}
    ${mast(196, 54)}${gaff(196, 130, 146, 96, 138)}${topsail(196, 56, 146, 96, 130)}
    ${mast(112, 22)}${gaff(112, 104, 46, 56, 24)}${topsail(112, 24, 46, 56, 104)}`],
]), '#ffffff', '', RIG);

export const bermudarigs = catalog('bermudarigs', '#e4eef6', boats(RIG5, [
  // one mast, mainsail and one headsail
  ['bmsloop', `${hull(46, 240)}${headsail(150, -45, 236, 246, 186, 236)}${mast(150, -62)}${bermuda(150, -56, 60)}`],
  // one mast set further aft, two headsails: staysail and jib
  ['bmcutter', `${hull(40, 236, 280)}${headsail(140, -54, 278, 244, 212, 232)}${headsail(140, 28, 232, 246, 176, 238)}${mast(140, -68)}${bermuda(140, -62, 52)}`],
  // two masts, the mizzen fairly large and stepped forward of the rudder
  ['bmketch', `${hull(32, 240, 276)}${headsail(168, -45, 274, 244, 222, 232)}${headsail(168, 33, 234, 246, 194, 238)}${mast(168, -62)}${bermuda(168, -56, 100)}
    ${mast(76, 19)}${bermuda(76, 25, 22)}`],
  // a small jigger right aft, behind the rudder, often on a boomkin
  ['bmyawl', `${hull(46, 240, 278)}${headsail(156, -48, 276, 244, 218, 232)}${headsail(156, 33, 234, 246, 186, 238)}${mast(156, -68)}${bermuda(156, -62, 66)}
    ${mast(42, 106)}${bermuda(42, 112, 10)}${spar(52, DECK - 2, 4, DECK - 2, 3.5)}`],
  // two masts: the foremast lower, the mainmast aft as tall or taller
  ['bmschooner', `${hull(20, 250, 288)}${headsail(196, -1, 286, 244, 238, 234)}${headsail(196, 57, 246, 246, 214, 238)}
    ${mast(196, -22)}${bermuda(196, -16, 132)}${mast(110, -77)}${bermuda(110, -71, 26)}`],
]), '#ffffff', '', RIG5);
