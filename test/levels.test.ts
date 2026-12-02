import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addToday, levelOf, todayXp } from '../src/levels.ts';
import { defaultState } from '../src/store.ts';

test('levelOf finds the rank and the next step', () => {
  assert.deepEqual(levelOf(0), { i: 0, from: 0, to: 100 });
  assert.deepEqual(levelOf(99), { i: 0, from: 0, to: 100 });
  assert.deepEqual(levelOf(100), { i: 1, from: 100, to: 300 });
  assert.deepEqual(levelOf(3000), { i: 7, from: 3000, to: 4500 });
  assert.deepEqual(levelOf(99999), { i: 11, from: 12000, to: null });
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

test('admin: players are counted per XP range and per language', async () => {
  const { xpDistribution, byLanguage } = await import('../src/admin.ts');
  const bars = xpDistribution([{ xp: 0 }, { xp: 24 }, { xp: 25 }, { xp: 9000 }]);
  assert.equal(bars[0].value, 2);
  assert.equal(bars[1].value, 1);
  assert.equal(bars[bars.length - 1].value, 1);
  assert.equal(bars[bars.length - 1].label, '6000+');
  const langs = byLanguage([{ xp: 10, learn: 'et', updated: 5 }, { xp: 30, learn: 'et', updated: 1 }, { xp: 7, learn: '', updated: 9 }], 4);
  assert.deepEqual(langs[0], { learn: 'et', all: 2, active: 1, median: 30 });
});

test('admin: a value is placed inside its XP range on the chart', async () => {
  const { barPosition } = await import('../src/admin.ts');
  assert.equal(barPosition(0, [0, 100, 300]), 0);
  assert.equal(barPosition(50, [0, 100, 300]), 0.5);
  assert.equal(barPosition(200, [0, 100, 300]), 1.5);
  assert.equal(barPosition(450, [0, 100, 300]), 2.5);
  assert.equal(barPosition(5000, [0, 100, 300]), 3);
});

test('rank among the players of one language', async () => {
  const { langStanding } = await import('../src/cloud/rank.ts');
  // own score (50) is among the five
  assert.deepEqual(langStanding(50, [10, 50, 70, 90, 200], 'et', true), { code: 'et', top: 80, nextXp: 70, players: 5 });
  // not saved yet: counted as one more
  assert.deepEqual(langStanding(300, [10, 50, 70, 90], 'et', false), { code: 'et', top: 20, nextXp: null, players: 5 });
});

test('the daily XP adds up across the devices of one account', async () => {
  const { cloudData, mergeCloud } = await import('../src/store.ts');
  const { todayXp, addToday } = await import('../src/levels.ts');
  const phone = defaultState('et'), laptop = defaultState('et');
  addToday(phone, 30);
  addToday(laptop, 20);
  // the phone uploads, the laptop downloads it and uploads both, the phone downloads again
  mergeCloud(laptop, cloudData(phone));
  assert.equal(todayXp(laptop), 50);
  mergeCloud(phone, cloudData(laptop));
  assert.equal(todayXp(phone), 50);
  // more XP on the phone counts once, not twice
  addToday(phone, 10);
  mergeCloud(phone, cloudData(laptop));
  assert.equal(todayXp(phone), 60);
  // an old day from another device does not count
  mergeCloud(laptop, { today: { x: { day: '2000-1-1', xp: 99 } } });
  assert.equal(todayXp(laptop), 20);
});
