// Sailing ranks reached with XP, and the daily XP goal.
import type { State } from './store.ts';

/** XP needed for each rank; the names are the ui texts lvl0, lvl1, ... */
// Kapten stays at 3000 XP, so nobody who already reached a rank loses it
export const RANKS = [0, 100, 300, 700, 1100, 1600, 2200, 3000, 4500, 6500, 9000, 12000] as const;

export interface Level {
  /** index into RANKS */
  i: number;
  /** XP where this rank starts, and where the next one starts (null at the top) */
  from: number;
  to: number | null;
}

export function levelOf(xp: number): Level {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1]) i++;
  return { i, from: RANKS[i], to: RANKS[i + 1] ?? null };
}

/** daily goal choices in XP: relaxed, normal, keen (a lesson is about 50 XP) */
export const GOALS = [20, 50, 100] as const;
export const DEFAULT_GOAL = 50;

export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** XP earned today on this device only. */
const ownToday = (s: State, now: Date) => (s.today?.day === dayKey(now) ? s.today.xp : 0);

/** XP earned today: on this device, plus what the account's other devices reported (signed in). */
export function todayXp(s: State, now = new Date()): number {
  const day = dayKey(now);
  const others = Object.values(s.othersToday ?? {}).reduce((n, o) => n + (o.day === day ? o.xp : 0), 0);
  return ownToday(s, now) + others;
}

export const goalOf = (s: State) => s.goal ?? DEFAULT_GOAL;

/** Adds XP to today's count; true when this reached the daily goal. */
export function addToday(s: State, xp: number, now = new Date()): boolean {
  const before = todayXp(s, now);
  s.today = { day: dayKey(now), xp: ownToday(s, now) + xp };
  return before < goalOf(s) && before + xp >= goalOf(s);
}
