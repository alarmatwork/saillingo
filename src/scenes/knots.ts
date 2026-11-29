// The most used knots, one per card. Each rope is a 3D path (see rope.ts): z > 0
// is in front, z < 0 behind, so every crossing comes out over or under right.
import { catalog } from './catalog.ts';
import { BAR_STYLE, BLUE_ROPE, BLUE_THICK, POST_STYLE, WOOD_POLE, ROPE_STYLE, SLIM_ROPE, THIN_ROPE, ropes, type P3 } from './rope.ts';

// figure-eight: a loop in the line, the end goes around behind the standing part
// and then down through the loop from the front
const figure8: P3[] = [
  [93, 24, 0], [93, 60, 1], [92, 100, 0], [93, 140, -1], [118, 168, 0], [133, 192, 0], [93, 228, 0], [53, 192, 0], [68, 165, 0],
  [93, 140, 1], [118, 112, 0], [133, 88, 0], [93, 56, -1], [53, 88, 0], [62, 120, 0], [80, 155, 1], [92, 190, 0], [96, 228, -1], [100, 256, 0],
];

// bowline: a small loop in the standing part; the end comes up through it, goes
// around behind the standing part and back down through it, leaving a big fixed loop
const bowline: P3[] = [
  [100, 24, 0], [100, 70, 0], [122, 110, 0], [93, 150, 0], [64, 118, 0], [84, 88, 1], [130, 128, 0.5], [156, 205, 0], [93, 270, 0],
  [30, 205, 0], [52, 165, 0], [80, 170, -0.5], [84, 150, -1], [84, 120, 0], [80, 95, 1.3], [76, 62, 0.5], [100, 46, -1], [124, 58, 0],
  [121, 86, 0.8], [113, 110, 1.4], [104, 128, 0], [101, 150, -1], [100, 192, -0.5],
];

// reef knot: two bights (two colours) locked into each other, each end beside its own standing part
const reefA: P3[] = [
  [6, 125, 0], [45, 125, 1], [70, 122, 0], [93, 115, -1], [110, 105, 0], [130, 108, 0.5], [141.6, 125, 1], [145, 140, 0],
  [141.6, 155, -1], [130, 172, -0.5], [110, 175, 0], [93, 165, 1], [70, 158, 0], [45, 155, -1], [6, 155, 0],
];
const reefB: P3[] = [
  [181, 125, 0], [141.6, 125, -1], [117, 122, 0], [93, 115, 1], [77, 105, 0], [57, 108, -0.5], [45.4, 125, -1], [42, 140, 0],
  [45.4, 155, 1], [57, 172, 0.5], [77, 175, 0], [93, 165, -1], [117, 158, 0], [141.6, 155, 1], [181, 155, 0],
];

// sheet bend: a bight of the thicker line; the thinner comes up through it,
// around behind both legs and is tucked under itself
const sheetA: P3[] = [[6, 112, 0], [60, 112, 0], [104, 113, 0], [128, 140, 0], [104, 167, 0], [60, 168, 0], [6, 168, 0]];
const sheetB: P3[] = [
  [181, 140, 0], [150, 140, -0.8], [126, 140, -1], [112, 138, -0.5], [101, 128, 0.5], [94, 112, 1], [86, 90, 0.4], [68, 84, 0],
  [54, 100, -0.6], [52, 112, -1], [50, 140, -1], [53, 168, -1], [62, 190, 0], [84, 192, 0.5], [93, 168, 1], [100, 150, 0],
  [108, 132, -0.6], [118, 122, -0.4],
];

// clove hitch on a post: the diagonal rides over both ends, which leave in opposite directions
const post: P3[] = [[93, 40, 0], [93, 250, 0]];
const clove: P3[] = [
  [2, 100, 0.5], [50, 100, 0.6], [80, 100, 0.8], [100, 100, 0.5], [112, 104, 0.2], [118, 112, 0], [93, 108, -1], [68, 96, 0],
  [76, 84, 1.2], [93, 128, 1.5], [110, 172, 1.2], [118, 180, 0], [93, 176, -1], [68, 168, 0], [80, 160, 0.6], [104, 160, 0.5],
  [130, 160, 0.5], [185, 160, 0.5],
];

// anchor bend: a round turn through the ring, then the end around the standing
// part and tucked under the turns
// a section of a big ring (or a bar): two turns go over it, then the end goes twice
// round the standing part, the first time through the turns
const bar: P3[] = [[-12, 70, 0], [199, 70, 0]];
const anchor: P3[] = [
  [71, 272, 0], [71, 200, 0.3], [71, 136, 0.6], [70, 96, 1], [70, 50, 1], [68, 26, 0.4], [58, 24, 0], [56, 46, -0.6],
  [60, 76, -1], [72, 112, -0.6], [82, 140, 0], [91, 158, 0.3], [100, 140, 0.4], [104, 110, 0.8], [108, 70, 1], [114, 34, 0.6],
  [124, 22, 0], [132, 40, -0.6], [134, 80, -1], [133, 122, -0.4], [124, 158, 0], [100, 166, -0.2], [71, 166, -1], [46, 160, 0],
  [44, 144, 0.2], [71, 136, 1.4], [90, 136, -0.8], [110, 140, -0.6], [118, 156, 0], [112, 178, 0.4], [71, 190, 1.4], [46, 186, 0.4],
  [44, 174, 0], [71, 178, -1], [100, 190, -0.4], [112, 214, 0], [120, 240, 0],
];


// rolling hitch: turns around another rope (blue), riding towards the pull, then a hitch on the other side
const pole: P3[] = [[-16, 120, 0], [203, 120, 0]];
const rolling: P3[] = [
  [66, 268, 0], [74, 210, 0], [80, 164, 0.3], [84, 136, 1], [88, 104, 0.5], [80, 92, 0], [66, 100, -0.4], [62, 120, -1],
  [66, 142, -0.4], [76, 152, 0.4], [96, 146, 1.6], [116, 130, 1.4], [124, 108, 0.6], [112, 96, 0], [100, 104, -0.6],
  [98, 124, -1], [104, 144, -0.4], [116, 154, 0.4], [134, 146, 1.6], [146, 128, 1.2], [150, 104, 0.4], [140, 94, 0],
  [130, 104, -0.6], [130, 124, -1], [140, 140, -0.4], [156, 140, 0.2], [164, 118, 0.6], [160, 98, 0.4], [146, 92, 0],
  [116, 90, -0.4], [96, 96, -0.4], [86, 80, 0.6], [72, 50, 0.6], [64, 26, 0.6],
];

// double sheet bend: like the sheet bend, but the thin line goes round the bight twice
const sheet2B: P3[] = [
  [181, 140, 0], [150, 140, -0.8], [126, 140, -1], [112, 138, -0.5], [101, 128, 0.5], [94, 112, 1], [88, 92, 0.4], [70, 84, 0],
  [56, 98, -0.6], [54, 112, -1], [52, 140, -1], [55, 168, -1], [62, 188, 0], [72, 186, 0.6], [76, 168, 1.2], [74, 140, 0.8],
  [76, 112, 1.2], [70, 80, 0.4], [44, 80, 0], [34, 112, -1], [32, 140, -1], [35, 168, -1], [46, 196, 0], [80, 200, 0.5],
  [93, 168, 1], [100, 150, 0], [108, 132, -0.6], [118, 122, -0.4],
];

// cleat hitch: round the far horn, a figure of eight over the cleat, and a locking turn
const cleatBar: P3[] = [[18, 140, 0], [168, 140, 0]];
const cleat: P3[] = [
  [6, 222, 0], [50, 190, 0], [120, 168, 0], [164, 160, -0.4], [176, 140, -1], [168, 116, 0], [130, 120, 0.6], [93, 140, 1.2],
  [56, 160, 0.6], [20, 162, 0], [9, 140, -1], [20, 118, 0], [56, 120, 0.8], [93, 140, 1.6], [130, 160, 0.8], [166, 162, 0],
  [178, 140, -1], [166, 116, 0], [128, 112, 1.2], [96, 120, 1.6], [70, 126, 2], [50, 124, 2],
];

// round turn and two half hitches on a post
const post2: P3[] = [[56, 30, 0], [56, 262, 0]];
const roundturn: P3[] = [
  [206, 100, 0], [150, 100, 0.1], [96, 101, 0.2], [76, 104, 0.6], [56, 108, 1], [36, 114, 0.3], [34, 122, 0], [56, 124, -1],
  [80, 128, 0], [78, 136, 0.4], [56, 140, 1], [36, 146, 0.3], [34, 154, 0], [56, 156, -1], [82, 158, 0], [104, 148, 0],
  [110, 120, -0.4], [114, 100, -1], [120, 86, 0], [128, 92, 0.6], [128, 102, 1], [120, 118, 1.6], [114, 132, 0.6],
  [124, 142, 0], [140, 128, -0.4], [146, 100, -1], [152, 86, 0], [160, 92, 0.6], [160, 102, 1], [152, 118, 1.6], [150, 150, 0.6],
  [152, 178, 0.4],
];

/** the same path drawn twice side by side: a knot tied in a doubled line */
const doubled = (pts: P3[], dx: number, dy: number): P3[] => pts.map(([x, y, z]) => [x + dx, y + dy, z]);

export const knots = catalog('knots', '#f3ecdf', [
  ['bowline', ropes([{ pts: bowline, style: SLIM_ROPE, ends: true }])],
  ['figure8', ropes([{ pts: figure8, style: ROPE_STYLE, ends: true }])],
  ['clovehitch', ropes([{ pts: post, style: POST_STYLE }, { pts: clove, style: ROPE_STYLE, ends: true }])],
  ['reefknot', ropes([{ pts: reefA, style: ROPE_STYLE, ends: true }, { pts: reefB, style: BLUE_ROPE, ends: true }])],
  ['sheetbend', ropes([{ pts: sheetA, style: ROPE_STYLE, ends: true }, { pts: sheetB, style: THIN_ROPE, ends: true }])],
  ['anchorbend', ropes([{ pts: bar, style: BAR_STYLE }, { pts: anchor, style: ROPE_STYLE, ends: true }])],
  ['rollinghitch', ropes([{ pts: pole, style: WOOD_POLE }, { pts: rolling, style: BLUE_THICK, ends: true }])],
  ['doublesheetbend', ropes([{ pts: sheetA, style: ROPE_STYLE, ends: true }, { pts: sheet2B, style: THIN_ROPE, ends: true }])],
  ['doublebowline', ropes([{ pts: doubled(bowline, -3, 0), style: SLIM_ROPE }, { pts: doubled(bowline, 4, 2), style: SLIM_ROPE }])],
  ['cleathitch', `<rect x="60" y="124" width="66" height="32" rx="8" fill="#6f7c88"/>` + ropes([{ pts: cleatBar, style: POST_STYLE }, { pts: cleat, style: SLIM_ROPE, ends: true }])],
  ['roundturn', ropes([{ pts: post2, style: POST_STYLE }, { pts: roundturn, style: SLIM_ROPE, ends: true }])],
], '#ffffff', '', { cols: 4, w: 187, h: 232, gapX: 10.5, gapY: 10, x0: 10, y0: 12 });
