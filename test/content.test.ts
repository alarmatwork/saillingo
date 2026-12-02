// Checks that the course content, pictures and language packs fit together.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GROUPS, LESSONS, TERM_IDS, TOPICS, sceneOf, scenesOfTopic } from '../src/data/model.ts';
import { LANG_LIST } from '../src/i18n/index.ts';
import { en } from '../src/i18n/en.ts';
import { DETAILS } from '../src/scenes/details.ts';
import { SCENES } from '../src/scenes/index.ts';

test('every term belongs to exactly one lesson', () => {
  const used = LESSONS.flatMap((l) => [...l.terms]);
  assert.deepEqual([...used].sort(), [...TERM_IDS].sort());
});

test('every term has a dot and a highlightable shape on its picture', () => {
  for (const id of TERM_IDS) {
    const scene = SCENES[sceneOf(id)];
    const spot = scene.spots[id];
    assert.ok(spot, `${id}: no spot on ${scene.id}`);
    assert.ok(spot[0] > 0 && spot[0] < scene.size[0] && spot[1] > 0 && spot[1] < scene.size[1], `${id}: spot outside picture`);
    assert.match(scene.art, new RegExp(`class="[^"]*\\bt-${id}\\b`), `${id}: nothing to highlight on ${scene.id}`);
  }
});

test('pictures contain no unresolved values', () => {
  for (const scene of Object.values(SCENES)) assert.doesNotMatch(scene.art, /NaN|undefined/, scene.id);
});

for (const lang of LANG_LIST) {
  test(`language pack "${lang.code}" is complete`, () => {
    for (const key of Object.keys(en.ui)) assert.ok(lang.ui[key as keyof typeof en.ui]?.trim(), `ui.${key}`);
    for (const t of TOPICS) assert.ok(lang.topics[t.id]?.name && lang.topics[t.id]?.desc, `topic ${t.id}`);
    for (const l of LESSONS) assert.ok(lang.lessons[l.id], `lesson ${l.id}`);
    for (const g of GROUPS) assert.ok(lang.groups[g.id], `group ${g.id}`);
    for (const id of TERM_IDS) {
      assert.ok(lang.terms[id]?.name.trim(), `term ${id}: name`);
      assert.ok(lang.terms[id]?.desc.trim(), `term ${id}: desc`);
    }
  });

  test(`language pack "${lang.code}": names are unique within a picture`, () => {
    // (a topic can have several pictures: a Bermuda and a gaff cutter are both "kutter" in Estonian)
    for (const topic of TOPICS) for (const { scene, terms } of scenesOfTopic(topic.id)) {
      const names = terms.map((t) => lang.terms[t].name.toLowerCase());
      assert.equal(new Set(names).size, names.length, `duplicate name in topic ${topic.id}, picture ${scene}`);
    }
  });
}

test('close-up drawings belong to terms that have a dot on their picture', () => {
  for (const [id, art] of Object.entries(DETAILS)) {
    assert.ok((TERM_IDS as readonly string[]).includes(id), `${id} is not a term`);
    assert.ok(SCENES[sceneOf(id as (typeof TERM_IDS)[number])].spots[id as (typeof TERM_IDS)[number]], `${id}: no spot`);
    assert.doesNotMatch(art, /NaN|undefined/, id);
  }
});

test('search finds terms despite typos and missing accents', async () => {
  const { search } = await import('../src/search.ts');
  const langs = LANG_LIST;
  const first = (q: string) => search(q, langs)[0]?.term;
  assert.equal(first('roolipinn'), 'tiller');
  assert.equal(first('roolipin'), 'tiller'); // unfinished word
  assert.equal(first('voorstaak'), 'forestay'); // accents missing
  assert.equal(first('vöörstak'), 'forestay'); // typo
  assert.equal(first('tiller'), 'tiller'); // English
  assert.equal(first('kontraso'), 'vang');
  assert.equal(first('Kardinaalmärk')?.startsWith('b'), true);
  const anchor = search('ankur', langs).map((h) => h.term);
  for (const t of ['anchor', 'anchorchain', 'windlass', 'fluke', 'anchorball']) assert.ok(anchor.includes(t as never), `ankur -> ${t}`);
  assert.equal(first('kambüüüs'), 'galley'); // was missing once, now found despite the typo
  assert.deepEqual(search('ehmhaamer', langs), []); // not in the game
  assert.deepEqual(search('k', langs), []); // too short to search
});

test('search finds a part by the action it is used for', async () => {
  const { search } = await import('../src/search.ts');
  const { et } = await import('../src/i18n/et.ts');
  const { en } = await import('../src/i18n/en.ts');
  // the action (rehvima, an activity) and the part used for it are the two first hits
  for (const q of ['rehvimine', 'rehvima', 'rehv', 'rehvimin', 'reefing']) {
    const found = search(q, [et, en]).slice(0, 2).map((x) => x.term).sort();
    assert.deepEqual(found, ['reef', 'reefpoints'], q);
  }
  for (const q of ['vaier', 'vaierid']) {
    const found = search(q, [et, en]).map((x) => x.term);
    for (const id of ['forestay', 'backstay', 'shrouds', 'lifelines']) assert.ok(found.includes(id as never), `${q}: ${id}`);
  }
});

test('explained words: found by the search, and every form used in the texts turns into a link', async () => {
  const { searchWords } = await import('../src/search.ts');
  const { et } = await import('../src/i18n/et.ts');
  for (const q of ['vaier', 'vaierid', 'wire']) assert.equal(searchWords(q, [et, en])[0]?.word, 'wire', q);
  for (const q of ['ots', 'otsad', 'line']) assert.equal(searchWords(q, [et, en])[0]?.word, 'rope', q);
  for (const pack of LANG_LIST) {
    const ids = Object.keys(pack.words ?? {});
    for (const id of ids) assert.ok(Object.values(LANG_LIST).every((l) => l.words?.[id]), `${id} is explained in every language`);
    const forms = new Set(Object.values(pack.words ?? {}).flatMap((w) => w.forms));
    const texts = [...Object.values(pack.terms).map((x) => x.desc), ...Object.values(pack.topics).map((x) => x.desc), ...Object.values(pack.groups)];
    for (const text of texts)
      for (const word of text.toLowerCase().match(/\p{L}*vaier\p{L}*/gu) ?? []) assert.ok(forms.has(word), `${pack.code}: "${word}" is not in the forms of vaier`);
    // every [marked] word must be one of the explained words, or it would show up as plain text by mistake
    for (const text of texts)
      for (const [, word] of text.matchAll(/\[([^[\]]+)\]/g)) assert.ok(forms.has(word.toLowerCase()), `${pack.code}: [${word}] is not an explained word`);
  }
});

test('a topic merged into another stays open: the Bermuda and gaff rigs are now one topic', async () => {
  const { inOrder } = await import('../src/store.ts');
  assert.deepEqual(inOrder(['hull', 'gaffrigs', 'bermudarigs']), ['hull', 'rigs']);
  assert.deepEqual(scenesOfTopic('rigs').map((p) => p.scene), ['bermudarigs', 'gaffrigs']);
});

test('sea facts: every fact has a question, its answer and two different wrong answers in every language', async () => {
  const { LANG_LIST } = await import('../src/i18n/index.ts');
  const { isFact } = await import('../src/data/model.ts');
  const facts = TERM_IDS.filter((id) => isFact(id));
  assert.ok(facts.length >= 6);
  for (const lang of Object.values(LANG_LIST)) for (const id of facts) {
    const x = lang.terms[id];
    assert.ok(x.q && x.a && x.wrong?.length === 2, `${lang.code} ${id}: question, answer and two wrong answers`);
    assert.equal(new Set([x.a, ...x.wrong!]).size, 3, `${lang.code} ${id}: answers differ`);
  }
});
