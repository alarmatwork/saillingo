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

test('a link names its language as ?lang=en or the short ?en', async () => {
  const { langFromLink } = await import('../src/i18n/index.ts');
  assert.equal(langFromLink('?lang=en'), 'en');
  assert.equal(langFromLink('?en'), 'en');
  assert.equal(langFromLink('?fi&utm_source=fb'), 'fi');
  assert.equal(langFromLink('?fbclid=abc&en'), 'en');
  assert.equal(langFromLink('?lang=xx'), null);
  assert.equal(langFromLink(''), null);
});

test('the address is written SailLingo.com for people', async () => {
  const { pretty, shown } = await import('../src/address.ts');
  assert.equal(pretty('https://saillingo.com/?lang=en'), 'https://SailLingo.com/?lang=en');
  assert.equal(shown('https://saillingo.com/#game=123456'), 'SailLingo.com/#game=123456');
  assert.equal(pretty('https://alarmatwork.github.io/saillingo/'), 'https://alarmatwork.github.io/saillingo/');
});

test('a suggested fix survives the trip through a message', async () => {
  const { fixNote, parseFix } = await import('../src/review.ts');
  const f = { path: 'sv.terms.bow.desc', current: 'Båtens främre ände.', proposed: 'Båtens främre del.\nMed två rader.' };
  assert.deepEqual(parseFix(fixNote(f)), f);
  assert.equal(parseFix('[bow]\nsomething else'), null);
});

test('the admin page reads the text that is in the app now', async () => {
  const { textAt } = await import('../src/review.ts');
  assert.equal(textAt('sv.terms.pulpit.name'), 'förpulpit · pulpit');
  assert.equal(textAt('sv.topics.rightofway.name'), 'Vem väjer?');
  assert.equal(textAt('xx.terms.bow.name'), null);
});

test('word diff shows what a fix changes', async () => {
  const { diffWords } = await import('../src/diff.ts');
  const d = diffWords('Den plana ytan som stänger skrovet.', 'Den plana ytan som avslutar skrovet.');
  assert.deepEqual(d.filter((p) => p.op !== 'same'), [{ text: 'stänger', op: 'del' }, { text: 'avslutar', op: 'ins' }]);
  assert.equal(d.filter((p) => p.op !== 'ins').map((p) => p.text).join(''), 'Den plana ytan som stänger skrovet.');
});

test('a fix whose name was applied with the old name kept counts as applied', async () => {
  const { fixState } = await import('../src/review.ts');
  const f = { path: 'sv.terms.pulpit.name', current: 'pulpit', proposed: 'förpulpit' };
  assert.deepEqual(fixState(f, 'förpulpit · pulpit'), { state: 'applied', label: '✓ applied, other names: pulpit' });
  assert.equal(fixState(f, 'pulpit').state, 'open');
  assert.equal(fixState({ path: 'sv.terms.transom.desc', current: 'a', proposed: 'b' }, 'c').state, 'other');
});

test('a name proposed with commas counts as applied', async () => {
  const { fixState } = await import('../src/review.ts');
  assert.equal(fixState({ path: 'et.terms.bow.name', current: 'vöör', proposed: 'vöör, käil' }, 'vöör · käil').state, 'applied');
});

test('the fixes report groups fixes by what happened and keeps only characters the PDF can show', async () => {
  const { groupFixes, pdfSafe } = await import('../src/fixReport.ts');
  const groups = groupFixes([
    { f: { path: 'et.terms.cockpit.desc', current: 'Vana.', proposed: 'Uus.' }, now: 'Uus.', name: 'sven', comment: 'Parem nii.', status: 'new', at: Date.UTC(2026, 11, 1) },
    { f: { path: 'et.terms.mast.desc', current: 'Post.', proposed: 'Post.' }, now: 'Post.', name: 'sven', comment: 'Lihtsalt info', status: 'new', at: Date.UTC(2026, 11, 1) },
  ], { et: 'Estonian' });
  assert.deepEqual(groups.map((g) => g.title), ['Applied', 'Comments only, no change proposed']);
  assert.equal(groups[0].items[0].where, 'Estonian · terms · cockpit · desc');
  assert.deepEqual(groups[0].items[0].parts.map((p) => p.label), ['Was', 'Proposed', 'Comment']);
  assert.deepEqual(groups[1].items[0].parts.map((p) => p.label), ['Text', 'Comment']);
  assert.equal(pdfSafe('Šõäöü „Tere“ – 😋 ✓ 你'), 'Šõäöü „Tere“ –  ? ?');
});

test('the fixes report says when a synonym was added', async () => {
  const { groupFixes } = await import('../src/fixReport.ts');
  const [g] = groupFixes([{ f: { path: 'et.terms.stern.name', current: 'ahter', proposed: 'ahter, pära' }, now: 'ahter · pära', name: 'sven', comment: '', status: 'new', at: 0 }], { et: 'Estonian' });
  assert.equal(g.items[0].status, 'applied, synonym added (shown and accepted): pära');
  const [h] = groupFixes([{ f: { path: 'sv.terms.pulpit.name', current: 'pulpit', proposed: 'förpulpit' }, now: 'förpulpit · pulpit', name: 'b', comment: '', status: 'new', at: 0 }], {});
  assert.equal(h.items[0].status, 'applied, other names: pulpit');
});

test('fixes report: what was taken from a comment is shown as its outcome', async () => {
  const { groupFixes } = await import('../src/fixReport.ts');
  const [g] = groupFixes([{ f: { path: 'et.terms.deck.name', current: 'tekk', proposed: 'tekk' }, now: 'tekk', name: 'x', comment: 'mitu tekki', status: 'new', at: 0, outcome: 'Not taken: a nice fact' }], { et: 'Estonian' });
  assert.equal(g.title, 'Comments only, no change proposed');
  assert.deepEqual(g.items[0].parts.map((p) => p.label), ['Text', 'Comment', 'Outcome']);
});

test('fix rows are coloured by what became of them', async () => {
  const { fixVerdict } = await import('../src/review.ts');
  const f = { path: 'et.terms.bow.name', current: 'vöör', proposed: 'käil' };
  assert.equal(fixVerdict(f, 'vöör', 'new'), 'new');
  assert.equal(fixVerdict(f, 'käil', 'done'), 'accepted');
  assert.equal(fixVerdict(f, 'nina', 'done'), 'partial');
  assert.equal(fixVerdict(f, 'vöör', 'done', 'Not taken: no source'), 'rejected');
  assert.equal(fixVerdict(f, 'vöör', 'done', 'Taken: added as another name'), 'partial');
  const c = { path: 'et.terms.bow.desc', current: 'x', proposed: 'x' };
  assert.equal(fixVerdict(c, 'x', 'done', 'Taken: a new topic'), 'accepted');
  assert.equal(fixVerdict(c, 'x', 'done', 'Not taken: off topic'), 'rejected');
  assert.equal(fixVerdict(c, 'x', 'new'), 'new');
});
