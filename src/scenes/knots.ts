// The most used knots, one per card. Each rope is a 3D path (see rope.ts): z > 0
// is in front, z < 0 behind, so every crossing comes out over or under right.
import { catalog } from './catalog.ts';
import { BLUE_ROPE, POST_STYLE, RING_STYLE, ROPE_STYLE, THIN_ROPE, circle, ropes, type P3 } from './rope.ts';

// figure-eight: a loop in the line, the end goes around behind the standing part
// and then down through the loop from the front
const figure8: P3[] = [
  [93, 4, 0], [93, 60, 1], [92, 100, 0], [93, 140, -1], [118, 168, 0], [133, 192, 0], [93, 228, 0], [53, 192, 0], [68, 165, 0],
  [93, 140, 1], [118, 112, 0], [133, 88, 0], [93, 56, -1], [53, 88, 0], [62, 120, 0], [80, 155, 1], [92, 190, 0], [96, 228, -1], [102, 268, 0],
];

// bowline: a small loop in the standing part; the end comes up through it, goes
// around behind the standing part and back down through it, leaving a big fixed loop
const bowline: P3[] = [
  [100, 4, 0], [100, 70, 0], [122, 110, 0], [93, 150, 0], [64, 118, 0], [84, 88, 1], [130, 128, 0.5], [156, 205, 0], [93, 270, 0],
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
const ring = circle(93, 58, 40, 24);
const anchor: P3[] = [
  [76, 270, 0], [77, 200, 0], [78, 140, 0], [80, 98, 1], [83, 76, 0], [91, 78, -0.4], [93, 98, -1], [96, 124, 0],
  [101, 118, 0.6], [103, 96, 1], [106, 74, 0], [114, 76, -0.4], [116, 94, -1], [120, 124, 0], [112, 150, 0.6], [78, 164, 1],
  [54, 172, 0], [78, 186, -1], [102, 180, 0], [106, 152, -0.4], [104, 116, -1], [102, 104, -0.6],
];

export const knots = catalog('knots', '#f3ecdf', [
  ['bowline', ropes([{ pts: bowline, style: ROPE_STYLE, ends: true }])],
  ['figure8', ropes([{ pts: figure8, style: ROPE_STYLE, ends: true }])],
  ['clovehitch', ropes([{ pts: post, style: POST_STYLE }, { pts: clove, style: ROPE_STYLE, ends: true }])],
  ['reefknot', ropes([{ pts: reefA, style: ROPE_STYLE, ends: true }, { pts: reefB, style: BLUE_ROPE, ends: true }])],
  ['sheetbend', ropes([{ pts: sheetA, style: ROPE_STYLE, ends: true }, { pts: sheetB, style: THIN_ROPE, ends: true }])],
  ['anchorbend', ropes([{ pts: ring, style: RING_STYLE, closed: true }, { pts: anchor, style: ROPE_STYLE, ends: true }])],
], '#ffffff', '', { cols: 3, w: 253, h: 353, gapX: 10.5, gapY: 10, x0: 10, y0: 12 });
