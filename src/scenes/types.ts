import type { TermId } from '../data/model.ts';

export type SceneId = 'profile' | 'sails' | 'deck' | 'wind' | 'harbour' | 'downwind' | 'hardware' | 'safety'
  | 'onboard' | 'crew' | 'knots' | 'sailtypes' | 'lights' | 'nightsignals' | 'dayshapes' | 'flags' | 'combos' | 'lightchars' | 'buoys' | 'rightofway' | 'activities' | 'mooring' | 'sailshapes' | 'gaffrigs' | 'bermudarigs' | 'oldships' | 'seaunits' | 'compassrose' | 'globe' | 'navcompass' | 'radiocalls' | 'emergency' | 'distresssignals';

/**
 * A picture. `art` is SVG markup; every element that belongs to a term carries
 * the class `t-<termId>` so it can be highlighted. `spots` are the positions of
 * the tappable dots, in viewBox units.
 */
export interface Scene {
  id: SceneId;
  size: [number, number];
  art: string;
  spots: Partial<Record<TermId, [number, number]>>;
  /** card pictures only: the same cards in a new random order, so a quiz can't be answered by position */
  shuffled?: () => Scene;
}
