import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addToday, levelOf, todayXp } from '../src/levels.ts';
import { defaultState } from '../src/store.ts';

test('levelOf finds the rank and the next step', () => {
  assert.deepEqual(levelOf(0), { i: 0, from: 0, to: 100 });
  assert.deepEqual(levelOf(99), { i: 0, from: 0, to: 100 });
  assert.deepEqual(levelOf(100), { i: 1, from: 100, to: 300 });
  assert.deepEqual(levelOf(99999), { i: 6, from: 6000, to: null });
});

test('the daily goal counts today only and reports reaching it once', () => {
  const s = defaultState('et');
  const day = new Date(2026, 11, 1, 10);
  assert.equal(addToday(s, 30, day), false);
  assert.equal(addToday(s, 30, day), true);
  assert.equal(addToday(s, 30, day), false);
  assert.equal(todayXp(s, day), 90);
  assert.equal(todayXp(s, new Date(2026, 11, 2, 10)), 0);
});
