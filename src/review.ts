// The review page (#review, or #review=en,sv to show only some languages): every text of the
// app in all languages side by side, each with a ✎ button to suggest a fix. Suggestions are
// sent like problem reports (messages/, kind "term") with a "FIX <path>" note that the admin
// page turns back into a list of fixes. English only: it is for reviewers, not players.
import { LESSONS, TERM_IDS, TOPICS, isFact, type TermId } from './data/model.ts';
import { h } from './dom.ts';
import { LANG_LIST, LANGS } from './i18n/index.ts';
import type { LanguagePack } from './i18n/types.ts';
import { sendMessage } from './cloud/messages.ts';

export interface ReviewDeps {
  show(screen: HTMLElement): void;
  goHome(): void;
  toast(message: string): void;
}

const NAME_KEY = 'saillingo.reviewer';
/** the note that marks a message as a suggested fix; parsed by parseFix */
const FIX = 'FIX ';

export interface Fix { path: string; current: string; proposed: string }

/** Reads a fix back from a message's context; null when the message is not one. */
export function parseFix(context: string): Fix | null {
  if (!context.startsWith(FIX)) return null;
  const [first, ...rest] = context.split('\n');
  const body = rest.join('\n');
  const m = body.match(/^current: ([\s\S]*?)\nproposed: ([\s\S]*)$/);
  return m ? { path: first.slice(FIX.length).trim(), current: m[1], proposed: m[2] } : null;
}

export const fixNote = (f: Fix) => `${FIX}${f.path}\ncurrent: ${f.current}\nproposed: ${f.proposed}`;

/**
 * The text that is in the app now at a fix's path, e.g. "sv.terms.bow.name" (name and other
 * names joined with " · ", as on the review page); null when the path is unknown.
 */
export function textAt(path: string): string | null {
  const [code, section, key, field] = path.split('.');
  const p = LANGS[code];
  if (!p) return null;
  const join = (x?: { name: string; alt?: string[] }) => (x ? [x.name, ...(x.alt ?? [])].join(' · ') : null);
  switch (section) {
    case 'terms': {
      const t = p.terms[key as TermId];
      if (!t) return null;
      if (field === 'q' || field === 'a' || field === 'tip') return t[field] ?? null;
      if (field === 'wrong') return t.wrong ? t.wrong.join(' · ') : null;
      return field === 'desc' ? t.desc : join(t);
    }
    case 'words': { const w = p.words?.[key]; return !w ? null : field === 'desc' ? w.desc : join(w); }
    case 'topics': { const t = p.topics[key as keyof typeof p.topics]; return !t ? null : field === 'desc' ? t.desc : t.name; }
    case 'lessons': return p.lessons[key as keyof typeof p.lessons] ?? null;
    case 'groups': return p.groups[key as keyof typeof p.groups] ?? null;
    case 'lights': return p.lights[key as keyof typeof p.lights] ?? null;
    case 'ui': return p.ui[key as keyof typeof p.ui] ?? null;
    default: return null;
  }
}

/**
 * How a fix stands against the app's text now: applied as proposed, applied with other
 * names added or dropped (name fields show "name · other names"), not changed yet, or
 * changed some other way.
 */
export function fixState(f: Fix, now: string | null): { state: 'gone' | 'applied' | 'open' | 'other'; label: string } {
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ');
  if (now === null) return { state: 'gone', label: 'no longer in the app' };
  if (norm(now) === norm(f.proposed)) return { state: 'applied', label: '✓ applied as proposed' };
  if (norm(now) === norm(f.current)) return { state: 'open', label: 'not changed yet' };
  if (/\.name$/.test(f.path)) {
    // reviewers also write other names with commas: "vöör, käil"
    const parts = (s: string) => s.split(/[·,]/).map(norm).filter(Boolean);
    const [want, ...wantAlt] = parts(f.proposed);
    const [name, ...alt] = parts(now);
    if (want && want === name) {
      const added = alt.filter((a) => !wantAlt.includes(a));
      return { state: 'applied', label: added.length ? `✓ applied, other names: ${added.join(', ')}` : '✓ applied as proposed' };
    }
  }
  return { state: 'other', label: 'changed differently' };
}

export type FixVerdict = 'new' | 'accepted' | 'partial' | 'rejected' | 'reviewed';
export const VERDICT_LABEL: Record<FixVerdict, string> = {
  new: 'New', accepted: 'Accepted', partial: 'Partly or differently accepted', rejected: 'Not accepted', reviewed: 'Reviewed (no note)',
};
/**
 * What became of a suggested fix, for colouring the #fixes rows: from the text in the app now and the
 * outcome note on its comment (src/fixOutcomes.ts, "Taken: …" / "Not taken: …").
 * - accepted: the text is now as proposed, or a comment's suggestion was taken;
 * - partial: the text was changed, but not exactly as proposed, or it stayed and the comment's idea
 *   landed elsewhere, or the place no longer exists (renamed, moved);
 * - rejected: nothing changed and the note says why, or the fix was marked done without any change;
 * - new: not handled yet; reviewed: a comment marked done without an outcome note.
 */
export function fixVerdict(f: Fix, now: string | null, status: string, outcome?: string): FixVerdict {
  const taken = outcome?.startsWith('Taken') ?? false;
  const notTaken = outcome?.startsWith('Not taken') ?? false;
  const onlyComment = f.proposed.trim() === f.current.trim() && now !== null;
  if (onlyComment) return taken ? 'accepted' : notTaken ? 'rejected' : status === 'new' ? 'new' : 'reviewed';
  const { state } = fixState(f, now);
  if (state === 'applied') return 'accepted';
  if (state === 'other') return 'partial';
  if (state === 'gone') return notTaken ? 'rejected' : 'partial';
  // not changed (yet)
  if (taken) return 'partial';
  if (notTaken) return 'rejected';
  return status === 'new' ? 'new' : 'rejected';
}

/** One reviewable text: where it is in the language pack, and how to read it from a pack. */
interface Field { path: string; label: string; get(p: LanguagePack): string }

const termName = (id: TermId) => (p: LanguagePack) => {
  const t = p.terms[id];
  return t ? [t.name, ...(t.alt ?? [])].join(' · ') : '';
};

function sections(): { title: string; open: boolean; groups: { title: string; rows: { id: string; fields: Field[] }[] }[] }[] {
  const en = LANGS.en;
  const lessonOf = new Map(LESSONS.flatMap((l) => l.terms.map((t) => [t, l.topic] as const)));
  const terms = TOPICS.map((topic) => ({
    title: en.topics[topic.id].name,
    rows: TERM_IDS.filter((id) => lessonOf.get(id) === topic.id).map((id) => ({
      id,
      fields: [
        { path: `terms.${id}.name`, label: 'name · other names', get: termName(id) },
        { path: `terms.${id}.desc`, label: isFact(id) ? 'the fact' : 'description', get: (p: LanguagePack) => p.terms[id]?.desc ?? '' },
        // a memory aid, on terms that have one in any language
        ...(Object.values(LANGS).some((p) => p.terms[id]?.tip) ? [
          { path: `terms.${id}.tip`, label: 'memory tip', get: (p: LanguagePack) => p.terms[id]?.tip ?? '' },
        ] : []),
        // sea facts also have a question with one right and two wrong answers
        ...(isFact(id) ? [
          { path: `terms.${id}.q`, label: 'question', get: (p: LanguagePack) => p.terms[id]?.q ?? '' },
          { path: `terms.${id}.a`, label: 'right answer', get: (p: LanguagePack) => p.terms[id]?.a ?? '' },
          { path: `terms.${id}.wrong`, label: 'wrong answers', get: (p: LanguagePack) => (p.terms[id]?.wrong ?? []).join(' · ') },
        ] : []),
      ],
    })),
  }));
  const keyed = <T>(rec: Record<string, T>, path: string, get: (p: LanguagePack, k: string) => string) =>
    Object.keys(rec).map((k) => ({ id: k, fields: [{ path: `${path}.${k}`, label: k, get: (p: LanguagePack) => get(p, k) }] }));
  return [
    { title: 'Terms', open: true, groups: terms },
    { title: 'Topics and lessons', open: false, groups: [
      { title: 'Topics', rows: Object.keys(en.topics).map((k) => ({ id: k, fields: [
        { path: `topics.${k}.name`, label: 'name', get: (p) => p.topics[k as keyof typeof p.topics]?.name ?? '' },
        { path: `topics.${k}.desc`, label: 'description', get: (p) => p.topics[k as keyof typeof p.topics]?.desc ?? '' }] })) },
      { title: 'Lessons', rows: keyed(en.lessons, 'lessons', (p, k) => p.lessons[k as keyof typeof p.lessons] ?? '') },
    ] },
    { title: 'Questions', open: false, groups: [
      { title: 'Questions on the pictures', rows: keyed(Object.fromEntries(Object.keys(en.ui).filter((k) => /^q[A-Z]/.test(k) || k === 'selectAll' || k === 'both').map((k) => [k, 1])), 'ui', (p, k) => p.ui[k as keyof typeof p.ui] ?? '') },
      { title: '"Tick all that apply" questions', rows: keyed(en.groups, 'groups', (p, k) => p.groups[k as keyof typeof p.groups] ?? '') },
    ] },
    { title: 'Lights and explained words', open: false, groups: [
      { title: 'Lights listed under the night signals', rows: keyed(en.lights, 'lights', (p, k) => p.lights[k as keyof typeof p.lights] ?? '') },
      { title: 'Explained words', rows: Object.keys(en.words ?? {}).map((k) => ({ id: k, fields: [
        { path: `words.${k}.name`, label: 'name · other names', get: (p) => [p.words?.[k]?.name, ...(p.words?.[k]?.alt ?? [])].filter(Boolean).join(' · ') },
        { path: `words.${k}.desc`, label: 'description', get: (p) => p.words?.[k]?.desc ?? '' }] })) },
    ] },
    { title: 'All other app texts', open: false, groups: [
      { title: 'Interface', rows: keyed(en.ui, 'ui', (p, k) => p.ui[k as keyof typeof p.ui] ?? '') },
    ] },
  ];
}

export function createReview(d: ReviewDeps) {
  /** languages shown, from the address: #review=en,sv (all when none is given) */
  const shownLangs = (q: string | null) => {
    const want = (q ?? '').split(',').map((s) => s.trim()).filter((c) => LANGS[c]);
    return want.length ? LANG_LIST.filter((l) => want.includes(l.code)) : LANG_LIST;
  };
  const sent = new Set<string>();
  let filter = '';

  function openFix(path: string, lang: LanguagePack, current: string, cell: HTMLElement) {
    document.querySelector('.reviewlayer')?.remove();
    const proposed = h('textarea', { class: 'answer small', rows: 3, lang: lang.code }, current);
    const comment = h('textarea', { class: 'answer small', rows: 2, placeholder: 'Comment: why, or a source (optional)' });
    let stored = '';
    try { stored = localStorage.getItem(NAME_KEY) ?? ''; } catch { /* no storage */ }
    const name = h('input', { class: 'answer small', placeholder: 'Your name (optional)', value: stored, autocomplete: 'name' });
    // the reviewer's name is kept on this device for all later fixes, as soon as it is typed
    name.addEventListener('input', () => { try { localStorage.setItem(NAME_KEY, name.value.trim()); } catch { /* no storage */ } });
    const close = () => layer.remove();
    const send = h('button', { type: 'button', class: 'btn primary' }, 'Send');
    send.addEventListener('click', async () => {
      const p = proposed.value.trim(), c = comment.value.trim();
      if (p === current.trim() && !c) { d.toast('Change the text or write a comment first.'); return; }
      send.disabled = true;
      try { localStorage.setItem(NAME_KEY, name.value.trim()); } catch { /* no storage */ }
      try {
        await sendMessage({ kind: 'term', text: c || 'Suggested fix', lang: lang.code, name: name.value.trim() || undefined, url: location.href,
          context: fixNote({ path: `${lang.code}.${path}`, current, proposed: p }).slice(0, 2000) });
        sent.add(`${lang.code}.${path}`);
        cell.classList.add('sent');
        close();
        d.toast('Thank you! Your fix was sent. 🙌');
      } catch {
        send.disabled = false;
        d.toast('Sending did not work. Please try again.');
      }
    });
    const layer = h('div', { class: 'reportlayer reviewlayer', onclick: (e: Event) => { if (e.target === layer) close(); } },
      h('div', { class: 'reportcard' },
        h('b', null, `Fix · ${lang.name} (${lang.code})`),
        h('small', { class: 'hint' }, path),
        h('label', null, h('small', null, 'Now'), h('div', { class: 'quote' }, current || '—')),
        h('label', null, h('small', null, 'Fixed text'), proposed),
        h('label', null, h('small', null, 'Comment'), comment),
        name,
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'Cancel'), send)));
    document.body.append(layer);
    proposed.focus();
  }

  function screen(q: string | null) {
    const langs = shownLangs(q);
    const setLangs = (codes: string[]) => {
      const all = codes.length === LANG_LIST.length;
      history.replaceState(null, '', `#review${all ? '' : `=${codes.join(',')}`}`);
      screen(all ? null : codes.join(','));
    };
    const toggles = LANG_LIST.map((l) => {
      const on = langs.includes(l);
      return h('button', { type: 'button', class: `chip${on ? ' on' : ''}`, 'aria-pressed': String(on),
        onclick: () => {
          const next = LANG_LIST.filter((x) => (x === l ? !on : langs.includes(x))).map((x) => x.code);
          if (next.length) setLangs(next);
        } }, `${on ? '✓ ' : ''}${l.name}`);
    });
    const search = h('input', { class: 'answer small', type: 'search', placeholder: 'Filter: a word or an id', value: filter });
    const body = h('div', { class: 'reviewbody' });
    const fill = () => {
      const f = filter.toLowerCase();
      body.replaceChildren(...sections().map((sec) => {
        const groups = sec.groups.map((g) => {
          const rows = g.rows.filter((r) => !f || r.id.toLowerCase().includes(f)
            || r.fields.some((fl) => langs.some((l) => fl.get(l).toLowerCase().includes(f))));
          if (!rows.length) return null;
          return h('div', { class: 'reviewgroup' }, h('h3', { class: 'section' }, g.title),
            rows.map((r) => h('div', { class: 'reviewrow' },
              h('div', { class: 'rid' }, r.id),
              r.fields.map((fl) => h('div', { class: 'rfield', style: `--n:${langs.length}` },
                h('small', { class: 'rlabel' }, fl.label),
                langs.map((l) => {
                  const text = fl.get(l);
                  const cell = h('div', { class: `rcell${sent.has(`${l.code}.${fl.path}`) ? ' sent' : ''}${text ? '' : ' missing'}`, lang: l.code },
                    h('small', { class: 'rlang' }, l.code),
                    h('span', null, text || '— missing —'));
                  cell.append(h('button', { type: 'button', class: 'fixbtn', title: 'Suggest a fix', 'aria-label': `Fix ${l.name}: ${fl.path}`,
                    onclick: () => openFix(fl.path, l, text, cell) }, '✎ Fix'));
                  return cell;
                }))))));
        }).filter(Boolean) as HTMLElement[];
        if (!groups.length) return null;
        return h('details', { class: 'reviewsec', open: sec.open || Boolean(f) }, h('summary', null, sec.title), groups);
      }).filter(Boolean) as HTMLElement[]);
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { filter = search.value.trim(); fill(); }, 200); });
    fill();
    d.show(h('div', { class: 'screen reviewpage' },
      h('div', { class: 'topbar' }, h('button', { type: 'button', class: 'icon', onclick: d.goHome }, '←'), h('h2', null, '✎ Review the texts')),
      h('p', { class: 'hint' }, 'Every text of SailLingo in each language. Tap ✎ Fix next to a text to suggest a better one or leave a comment; it is sent to the developer for review. Choose the languages to compare: the address changes with them, so you can share this page with exactly those languages.'),
      h('div', { class: 'chips' }, toggles),
      search,
      body));
  }

  return { screen };
}
