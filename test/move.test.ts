import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveLink, takeMoved } from '../src/move.ts';
import { defaultState } from '../src/store.ts';

test('progress carried in the move link arrives on the new address', () => {
  const old = defaultState('et');
  old.xp = 120;
  old.learn = 'fi';
  old.progress = { fi: { mast: { box: 3, due: 5, seen: 4, wrong: 1 } } };
  const link = moveLink(old);
  assert.match(link, /^https:\/\/saillingo\.com\/#move=[A-Za-z0-9_-]+$/);

  const here = defaultState('en');
  assert.equal(takeMoved(here, new URL(link).hash, () => true), 120);
  assert.equal(here.xp, 120);
  assert.equal(here.ui, 'et');
  assert.equal(here.learn, 'fi');
  assert.equal(here.progress.fi?.mast?.box, 3);

  // a device with its own progress keeps it and its languages
  const busy = defaultState('en');
  busy.xp = 500;
  busy.progress = { en: { mast: { box: 5, due: 9, seen: 9, wrong: 0 } } };
  takeMoved(busy, new URL(link).hash, () => true);
  assert.equal(busy.xp, 500);
  assert.equal(busy.ui, 'en');
  assert.equal(busy.progress.en?.mast?.box, 5);
  assert.equal(busy.progress.fi?.mast?.box, 3);

  assert.equal(takeMoved(defaultState('en'), '#explore=rig', () => true), null);
  assert.equal(takeMoved(defaultState('en'), '#move=!!', () => true), null);
});
