// The knots, one per card. Eight are public domain drawings by Sawims (Wikimedia
// Commons, see assets/knots); the bowline, the rolling hitch and the cleat hitch have
// no such drawing, so they are drawn here in the same colours as 3D rope paths
// (rope.ts): z > 0 is in front, z < 0 behind.
import { CLEAT_STYLE, GREEN_SPAR, ORANGE_ROPE, ropes, type P3 } from './rope.ts';
import { KNOT_ART } from './knotArt.ts';
import { catalog } from './catalog.ts';

// bowline: a small loop in the standing part; the end comes up through it, goes
// around behind the standing part and back down through it, leaving a big fixed loop
const bowline: P3[] = [
  [100, 24, 0], [100, 70, 0], [122, 110, 0], [93, 150, 0], [64, 118, 0], [84, 88, 1], [130, 128, 0.5], [156, 205, 0], [93, 270, 0],
  [30, 205, 0], [52, 165, 0], [80, 170, -0.5], [84, 150, -1], [84, 120, 0], [80, 95, 1.3], [76, 62, 0.5], [100, 46, -1], [124, 58, 0],
  [121, 86, 0.8], [113, 110, 1.4], [104, 128, 0], [101, 150, -1], [100, 192, -0.5],
];

// rolling hitch: two turns lie diagonally over the standing part, then a hitch on the other side
const pole: P3[] = [[-16, 120, 0], [203, 120, 0]];
const rolling: P3[] = [
  [66, 268, 0], [74, 210, 0], [80, 164, 0.3], [84, 136, 1], [88, 104, 0.5], [80, 92, 0], [66, 100, -0.4], [62, 120, -1],
  [66, 142, -0.4], [76, 152, 0.4], [96, 146, 1.6], [116, 130, 1.4], [124, 108, 0.6], [112, 96, 0], [100, 104, -0.6],
  [98, 124, -1], [104, 144, -0.4], [116, 154, 0.4], [134, 146, 1.6], [146, 128, 1.2], [150, 104, 0.4], [140, 94, 0],
  [130, 104, -0.6], [130, 124, -1], [140, 140, -0.4], [156, 140, 0.2], [164, 118, 0.6], [160, 98, 0.4], [146, 92, 0],
  [116, 90, -0.4], [96, 96, -0.4], [86, 80, 0.6], [72, 50, 0.6], [64, 26, 0.6],
];

// cleat hitch: round the far horn, a figure of eight over the cleat, and a locking turn
const cleatBar: P3[] = [[18, 140, 0], [168, 140, 0]];
const cleat: P3[] = [
  [6, 222, 0], [50, 190, 0], [120, 168, 0], [164, 160, -0.4], [176, 140, -1], [168, 116, 0], [130, 120, 0.6], [93, 140, 1.2],
  [56, 160, 0.6], [20, 162, 0], [9, 140, -1], [20, 118, 0], [56, 120, 0.8], [93, 140, 1.6], [130, 160, 0.8], [166, 162, 0],
  [178, 140, -1], [166, 116, 0], [128, 112, 1.2], [96, 120, 1.6], [70, 126, 2], [50, 124, 2],
];

/** One of the public domain drawings, fitted into the card (wider than the 187-unit box, as wide knots need it). */
const drawing = (key: string) => {
  const a = KNOT_ART[key];
  return `<svg x="-34" y="8" width="255" height="280" viewBox="${a.viewBox}" preserveAspectRatio="xMidYMid meet">${a.body}</svg>`;
};

export const knots = catalog('knots', '#f3ecdf', [
  ['bowline', ropes([{ pts: bowline, style: ORANGE_ROPE, ends: true }])],
  ['figure8', drawing('figure8')],
  ['clovehitch', drawing('clovehitch')],
  ['reefknot', drawing('reefknot')],
  ['sheetbend', drawing('sheetbend')],
  ['anchorbend', drawing('anchorbend')],
  ['rollinghitch', ropes([{ pts: pole, style: GREEN_SPAR }, { pts: rolling, style: ORANGE_ROPE, ends: true }])],
  ['doublesheetbend', drawing('doublesheetbend')],
  ['doublebowline', drawing('doublebowline')],
  ['cleathitch', ropes([{ pts: cleatBar, style: CLEAT_STYLE }, { pts: cleat, style: ORANGE_ROPE, ends: true }])],
  ['roundturn', drawing('halfhitches')],
], '#ffffff', '', { cols: 4, w: 187, h: 232, gapX: 10.5, gapY: 10, x0: 10, y0: 12 });
