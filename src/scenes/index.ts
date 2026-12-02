import type { Scene, SceneId } from './types.ts';
import { profile } from './profile.ts';
import { sails } from './sails.ts';
import { deck } from './deck.ts';
import { wind } from './wind.ts';
import { harbour } from './harbour.ts';
import { mooring } from './mooring.ts';
import { downwind } from './downwind.ts';
import { hardware, onboard, safety } from './catalog.ts';
import { crew } from './crew.ts';
import { activities } from './activities.ts';
import { knots } from './knots.ts';
import { sailtypes } from './sailtypes.ts';
import { bermudarigs, gaffrigs, sailshapes } from './rigs.ts';
import { oldships, seaunits } from './facts.ts';
import { compassrose, globe, navcompass } from './geography.ts';
import { distresssignals, emergency, radiocalls } from './emergency.ts';
import { situationsScene } from './situations.ts';
import { LESSONS } from '../data/model.ts';
import { buoys, combos, dayshapes, flags, lightchars, lights, nightsignals } from './signals.ts';

export const SCENES: Record<SceneId, Scene> = { profile, sails, deck, wind, harbour, mooring, downwind, hardware, safety, onboard, crew, knots, sailtypes, sailshapes, gaffrigs, bermudarigs, oldships, seaunits, compassrose, globe, navcompass, radiocalls, emergency, distresssignals, lights, nightsignals, dayshapes, flags, combos, lightchars, buoys, activities,
  rightofway: situationsScene(LESSONS.filter((l) => l.topic === 'rightofway').flatMap((l) => [...l.terms])) };
export type { Scene, SceneId };
