import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES } from '../src/scenes/index.ts';
import { mixed } from '../src/scenes/catalog.ts';

test('mixed keeps every item and changes the order', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = 0; i < 50; i++) {
    const m = mixed(items);
    assert.deepEqual([...m].sort(), items);
    assert.notDeepEqual(m, items);
  }
});

test('a shuffled card picture has the same cards and spots in other places', () => {
  const sc = SCENES.flags;
  const sh = sc.shuffled!();
  assert.deepEqual(Object.keys(sh.spots).sort(), Object.keys(sc.spots).sort());
  assert.deepEqual([...sh.art.matchAll(/data-term="(\w+)"/g)].map((m) => m[1]).sort(), Object.keys(sc.spots).sort());
  assert.ok(Object.keys(sc.spots).some((k) => String(sh.spots[k as keyof typeof sh.spots]) !== String(sc.spots[k as keyof typeof sc.spots])));
  assert.equal(SCENES.profile.shuffled, undefined);
});
