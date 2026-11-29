// Special sails, one per card: drawings by MesserWoland (Wikimedia Commons,
// CC BY-SA 3.0, see assets/sails), fitted into the catalogue cards.
import { catalog } from './catalog.ts';
import { SAIL_ART } from './sailArt.ts';

const drawing = (key: string) => {
  const a = SAIL_ART[key];
  return `<svg x="-20" y="10" width="227" height="280" viewBox="${a.viewBox}" preserveAspectRatio="xMidYMid meet">${a.body}</svg>`;
};

export const sailtypes = catalog('sailtypes', '#e4eef6',
  (['genoa', 'bowspritjib', 'flyingjib', 'drifter', 'gennaker', 'spinnakertype'] as const).map((id) => [id, drawing(id)]),
  '#ffffff', '', { cols: 3, w: 253, h: 353, gapX: 10.5, gapY: 10, x0: 10, y0: 12 });
