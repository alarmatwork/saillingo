// The admin page (#admin): simple numbers and bar charts for a chosen period.
// English only: it is seen by the site's owner, not by players.
import { XP_BINS, barPosition, byLanguage, loadScores, xpDistribution, type ScoreRow } from './admin.ts';
import { LANGS } from './i18n/index.ts';
import { RANKS } from './levels.ts';
import { Forbidden, VisitsBlocked, VisitsRefused, setMessageStatus, installFunnel, loadGames, loadMessages, type MessageRow, loadUsers, loadVisitToken, loadVisits, saveVisitToken, summarize, visitorsBy, type Bucket, type GameRow, type UserRow, type Visits } from './admin.ts';
import { h } from './dom.ts';
import { shown } from './address.ts';
import { fixState, fixVerdict, parseFix, textAt, VERDICT_LABEL, type FixVerdict } from './review.ts';
import { FIX_OUTCOMES } from './fixOutcomes.ts';
import { diffWords } from './diff.ts';
import { day, groupFixes } from './fixReport.ts';
import type { fixesPdf } from './pdf-entry.ts';
import { setStatsOff, statsDecided, statsOff } from './analytics.ts';

export interface AdminDeps {
  show(screen: HTMLElement): void;
  goHome(): void;
  signIn(): void;
  toast(message: string): void;
  /** the signed-in account, if any, and whether signing in is still being restored */
  user(): { uid: string; name: string } | null;
  expectsUser(): boolean;
  token(): Promise<string | null>;
}

const PERIODS = [1, 7, 30, 90, 365];

/** A reference line on a chart: `at` is a position in bars (1.5 = the middle of the second bar). */
interface Mark { at: number; label: string; kind: 'median' | 'mean' }

/**
 * Players per range as horizontal bars: one row per range, with its label on the left and
 * the count after the bar, so long range labels stay readable. `marks` are drawn across the
 * rows (e.g. the median at 2.4 = inside the third row).
 */
function rowChart(title: string, data: Bucket[], marks: Mark[] = []) {
  const max = Math.max(1, ...data.map((b) => b.value));
  const total = data.reduce((n, b) => n + b.value, 0);
  const W = 320, row = 20, top = 4, labelW = 116, numW = 30, barW = W - labelW - numW;
  const H = top + data.length * row + 4;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${title}: ${total} in total`);
  let html = `<line x1="${labelW}" x2="${labelW}" y1="${top}" y2="${H - 4}" class="axis"/>`;
  data.forEach((b, i) => {
    const y = top + i * row, w = b.value ? Math.max(2, (b.value / max) * (barW - 6)) : 0;
    html += `<text x="${labelW - 6}" y="${y + row / 2 + 3.5}" class="lbl" text-anchor="end">${b.label}</text>`;
    html += `<rect x="${labelW}" y="${y + 3}" width="${w}" height="${row - 6}" rx="3" class="bar"/>`;
    html += `<text x="${labelW + w + 4}" y="${y + row / 2 + 3.5}" class="num">${b.value || ''}</text>`;
  });
  // reference lines across the rows: the first label above its line, the second below, so they never meet
  marks.forEach((m, k) => {
    const y = Math.min(H - 4, top + m.at * row);
    html += `<line x1="${labelW}" x2="${W}" y1="${y}" y2="${y}" class="mark ${m.kind}"/>`
      + `<text x="${W - 2}" y="${k === 0 ? y - 3 : y + 10}" class="marklbl ${m.kind}" text-anchor="end">${m.label}</text>`;
  });
  svg.innerHTML = html;
  return h('section', { class: 'settings chart' },
    h('div', { class: 'charthead' }, h('b', null, title), h('span', null, String(total))),
    h('div', { class: 'plot' }, svg),
    h('details', null, h('summary', null, 'Table'),
      h('table', null, data.filter((b) => b.value).map((b) => h('tr', null, h('td', null, b.label), h('td', null, String(b.value)))))));
}

/** One measure over time: bars with the value on hover or tap, and the same figures as a table. */
function barChart(title: string, data: Bucket[], weekly: boolean, now = Date.now(), marks: Mark[] = []) {
  const max = Math.max(1, ...data.map((b) => b.value));
  const total = data.reduce((n, b) => n + b.value, 0);
  const W = 320, H = 120, pad = 18, slot = W / data.length;
  const bar = Math.max(2, Math.min(18, slot - 2));
  const tip = h('div', { class: 'tip', hidden: true });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H + pad}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${title}: ${total} in total`);
  // with only a few bars there is room to write every number on its bar
  const numbers = data.length <= 14;
  let html = `<line x1="0" x2="${W}" y1="${H}" y2="${H}" class="axis"/><text x="0" y="9" class="lbl">${max}</text>`;
  data.forEach((b, i) => {
    const x = i * slot + (slot - bar) / 2, hgt = b.value ? Math.max(2, (b.value / max) * (H - 14)) : 0;
    // labels: first, last, and a few in between, so they never collide
    const every = data.every((d) => d.axis) ? 1 : Math.ceil(data.length / 6);
    if (i % every === 0 || i === data.length - 1) html += `<text x="${Math.min(W - 12, Math.max(12, i * slot + slot / 2))}" y="${H + 13}" class="lbl" text-anchor="middle">${i === data.length - 1 && i % every ? '' : b.axis ?? b.label}</text>`;
    html += `<rect x="${x}" y="${H - hgt}" width="${bar}" height="${hgt}" rx="${Math.min(3, bar / 2)}" class="bar" data-bar="${i}"/>`;
    if (numbers && b.value) html += `<text x="${i * slot + slot / 2}" y="${Math.max(18, H - hgt - 3)}" class="num" text-anchor="middle">${b.value}</text>`;
  });
  // a thin gold line at the current moment (inside today's bar, or this hour's)
  const span = data.length > 1 ? data[1].start - data[0].start : 86_400_000;
  const at = data.findIndex((b, i) => now >= b.start && now < (data[i + 1]?.start ?? b.start + span));
  if (at >= 0) {
    const end = data[at + 1]?.start ?? data[at].start + span;
    const x = Math.min(W - 1, (at + (now - data[at].start) / (end - data[at].start)) * slot);
    html += `<line x1="${x}" x2="${x}" y1="0" y2="${H}" class="now"><title>now</title></line>`;
  }
  // reference lines (median, average), each labelled on its own row so the labels never overlap
  marks.forEach((m, k) => {
    const x = Math.min(W - 1, Math.max(1, m.at * slot));
    const right = x > W * 0.6;
    html += `<line x1="${x}" x2="${x}" y1="${12 + k * 12}" y2="${H}" class="mark ${m.kind}"/>`
      + `<text x="${right ? x - 3 : x + 3}" y="${20 + k * 12}" class="marklbl ${m.kind}" text-anchor="${right ? 'end' : 'start'}">${m.label}</text>`;
  });
  data.forEach((_, i) => { html += `<rect x="${i * slot}" y="0" width="${slot}" height="${H}" class="hit" data-i="${i}"/>`; });
  svg.innerHTML = html;

  /** shows the number of one bar in a bubble above it; -1 hides it */
  let shown = -1;
  const say = (i: number) => {
    shown = i;
    svg.querySelectorAll('.bar.on').forEach((r) => r.classList.remove('on'));
    if (i < 0) { tip.hidden = true; return; }
    const b = data[i];
    svg.querySelector(`[data-bar="${i}"]`)?.classList.add('on');
    tip.replaceChildren(h('b', null, String(b.value)), h('span', null, `${weekly ? 'week from ' : ''}${b.label}`));
    tip.hidden = false;
    // inside the chart, beside the bar (never over it, never over the title)
    const right = i < data.length / 2;
    tip.style.left = `${((i + (right ? 1 : 0)) / data.length) * 100}%`;
    tip.style.transform = right ? 'translateX(6px)' : 'translateX(calc(-100% - 6px))';
  };
  const indexOf = (e: Event) => { const v = (e.target as Element).getAttribute?.('data-i'); return v === null || v === undefined ? -1 : Number(v); };
  svg.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') say(indexOf(e)); });
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') say(-1); });
  // touch: tap a bar to see its number, tap it again to hide
  svg.addEventListener('click', (e) => { const i = indexOf(e); say(i === shown ? -1 : i); });
  const plot = h('div', { class: 'plot' }, svg, tip);

  return h('section', { class: 'settings chart' },
    h('div', { class: 'charthead' }, h('b', null, title), h('span', null, String(total))),
    plot,
    h('details', null, h('summary', null, 'Table'),
      h('table', null, data.filter((b) => b.value).map((b) => h('tr', null, h('td', null, `${weekly ? 'week from ' : ''}${b.label}`), h('td', null, String(b.value)))))));
}

/** pdf.js (jsPDF and the report layout) is loaded only when a report is asked for. */
let pdfLoading: Promise<typeof fixesPdf> | null = null;
function loadPdf(): Promise<typeof fixesPdf> {
  const w = window as { saillingoFixesPdf?: typeof fixesPdf };
  if (w.saillingoFixesPdf) return Promise.resolve(w.saillingoFixesPdf);
  pdfLoading ??= new Promise<typeof fixesPdf>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'pdf.js';
    s.onload = () => (w.saillingoFixesPdf ? resolve(w.saillingoFixesPdf) : reject(new Error('pdf.js did not load')));
    s.onerror = () => { pdfLoading = null; s.remove(); reject(new Error('pdf.js could not be loaded')); };
    document.head.append(s);
  });
  return pdfLoading;
}

export function createAdmin(d: AdminDeps) {
  let days = 30;
  let users: UserRow[] | null = null, games: GameRow[] | null = null, visits: Visits | null = null;
  let visitsError: unknown = null;
  /** null when they could not be read (e.g. the rules do not allow it yet) */
  let messages: MessageRow[] | null = null;
  /** whose new fixes "Copy" takes: '' = everyone */
  let fixAuthor = '';
  /** which page: the statistics (#admin) or the suggested fixes (#fixes) */
  let view: 'stats' | 'fixes' = 'stats';
  /** the fixes page shows new, done or all fixes */
  let fixStatus: 'new' | 'done' | 'all' = 'new';
  /** every player's score, signed in or anonymous (null if it could not be read) */
  let scores: ScoreRow[] | null = null;
  /** learned language shown in the XP charts: 'all', a code, or '' for not recorded */
  let langFilter = 'all';
  let goatToken: string | null = null;
  let state: 'idle' | 'loading' | 'forbidden' | 'error' = 'idle';
  let loadedFor = '';

  const tile = (value: string | number, label: string) => h('div', null, h('b', null, String(value)), h('small', null, label));

  async function load() {
    const token = await d.token();
    if (!token) return;
    state = 'loading';
    draw();
    try {
      const since = Date.now() - 366 * 86_400_000;
      // everything for the longest period is fetched once; changing the period only recounts
      [users, games, goatToken, messages, scores] = await Promise.all([loadUsers(token), loadGames(token, since), goatToken ?? loadVisitToken(token),
        loadMessages(token).catch(() => null), loadScores(token).catch(() => null)]);
      state = 'idle';
      loadedFor = d.user()!.uid;
      // the admin's own visits would only skew the numbers: stop counting this device
      if (!statsDecided()) setStatsOff(true);
      visitsError = null;
      if (goatToken) visits = await loadVisits(goatToken, since, Date.now()).catch((e) => { visitsError = e; return null; });
    } catch (e) {
      state = e instanceof Forbidden ? 'forbidden' : 'error';
    }
    draw();
  }

  function draw() {
    if (!document.querySelector('.admin')) return;
    render();
  }

  /** #admin: the statistics and messages */
  function screen() { view = 'stats'; render(); }
  /** #fixes: the suggested fixes from the review page, on a wide page with the changes marked */
  function fixes() { view = 'fixes'; render(); }

  function render() {
    const user = d.user();
    const top = view === 'fixes'
      ? h('div', { class: 'topbar' }, h('button', { type: 'button', class: 'icon', onclick: () => { location.hash = 'admin'; } }, '←'), h('h2', null, '✎ Suggested fixes'))
      : h('div', { class: 'topbar' }, h('button', { type: 'button', class: 'icon', onclick: d.goHome }, '←'), h('h2', null, '📊 Admin'));
    const page = (...body: (Node | string | null | false)[]) => d.show(h('div', { class: `screen admin${view === 'fixes' ? ' fixespage' : ''}` }, top, ...body.filter((x): x is Node | string => Boolean(x))));
    if (!user) {
      return page(d.expectsUser() ? h('p', { class: 'hint' }, '…') : h('div', { class: 'quote' }, 'Sign in with your admin account to see the statistics.'),
        !d.expectsUser() && h('button', { type: 'button', class: 'btn primary', onclick: d.signIn }, 'Sign in'));
    }
    if (loadedFor !== user.uid && state === 'idle') {
      void load();
      return page(h('p', { class: 'hint' }, 'Loading…'));
    }
    if (state === 'loading') return page(h('p', { class: 'hint' }, 'Loading…'));
    if (state === 'forbidden') {
      return page(h('div', { class: 'quote' }, h('p', null, `${user.name} is not an admin of this site.`),
        h('p', { class: 'hint' }, 'To make this account an admin, add its id to the isAdmin() list in the Firestore rules:'), h('code', { class: 'uid' }, user.uid)));
    }
    if (state === 'error' || !users || !games) return page(h('div', { class: 'quote' }, 'Could not load the statistics. Check the connection and try again.'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => { state = 'idle'; loadedFor = ''; render(); } }, 'Try again'));
    if (view === 'fixes') return page(...fixesPage());

    const now = Date.now();
    const s = summarize(users, games, days, now);
    const weekly = days > 45;
    const visitsBy = visits ? visitorsBy(s.empty, visits, days === 1, now) : null;
    const tokenInput = h('input', { type: 'password', placeholder: 'GoatCounter API token', autocomplete: 'off' });
    page(
      h('div', { class: 'seg' }, PERIODS.map((p) => h('button', { type: 'button', class: p === days ? 'on' : '', onclick: () => { days = p; render(); } }, p === 1 ? 'Today' : p === 365 ? '1 year' : `${p} d`))),
      !visits && tokenCard(tokenInput, now),
      visitsBy && h('div', { class: 'stats hero' }, tile(visitsBy.reduce((n, b) => n + b.value, 0), 'visitors (everyone)')),
      h('div', { class: 'stats' },
        tile(s.signups, 'new sign-ups'), tile(s.active, 'active accounts'), tile(s.games, 'games created')),
      h('div', { class: 'stats' }, tile(s.totalUsers, 'accounts in all'), tile(s.started, 'games started'), tile(s.players, 'players in games')),
      visitsBy && barChart('Visitors (everyone, signed in or not)', visitsBy, weekly),
      barChart('New sign-ups', s.signupsBy, weekly),
      barChart('Active accounts (by last activity)', s.activeBy, weekly),
      barChart('Party games created', s.gamesBy, weekly),
      ...learners(now - days * 86_400_000),
      messageList(),
      promoLinks(),
      h('section', { class: 'settings' }, h('b', null, '🙈 This device'),
        h('p', { class: 'hint' }, statsOff()
          ? 'Not counted: your visits and actions on this device are not sent to GoatCounter or Google Analytics, also when you play signed out. Open #admin once on each of your other devices to stop counting them too.'
          : 'Counted like any player\'s device.'),
        h('button', { type: 'button', class: 'btn ghost small', onclick: () => { setStatsOff(!statsOff()); render(); } },
          statsOff() ? 'Count this device again' : 'Stop counting this device')),
      visits && h('section', { class: 'settings' }, h('b', null, '📲 Home screen app (last 12 months)'),
        h('table', null, installFunnel(visits.events).map((r) => h('tr', null, h('td', null, r.label, r.ways && h('small', null, ` (${r.ways})`)), h('td', null, String(r.count))))),
        h('p', { class: 'hint' }, 'iPhones do not report installs, so "first start from the home screen" is the best count of installs on all phones. Counting started on 27 Nov 2026.')),
      visits && visits.events.length > 0 && h('section', { class: 'settings' }, h('b', null, 'Actions (last 12 months)'),
        h('table', null, visits.events.slice(0, 15).map((e) => h('tr', null, h('td', null, e.name), h('td', null, String(e.count)))))),
      h('section', { class: 'settings' },
        h('b', null, 'Notes'),
        h('p', { class: 'hint' }, 'Accounts are players who signed in. "Active" counts an account on the day it last saved progress, so one account appears once. Sign-up dates are recorded from version 59 on; older accounts are only in the total. Visitors come from GoatCounter: everyone who opened SailLingo, counted once per day, signed in or not.'),
        h('button', { type: 'button', class: 'btn ghost small', onclick: () => { loadedFor = ''; render(); } }, '↻ Refresh')));
  }

  /**
   * Tagged links for promotion posts: Google Analytics then shows each campaign on its own line
   * (source = where it was posted, medium = promo, campaign = its name), so posts can be compared.
   */
  function promoLinks() {
    const source = h('select', null, [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['club', 'Sailing club / school'], ['newsletter', 'Newsletter / email'], ['forum', 'Forum / group'], ['partner', 'Partner site'], ['other', 'Other']]
      .map(([v, l]) => h('option', { value: v }, l)));
    const campaign = h('input', { class: 'answer small', placeholder: 'Campaign name, e.g. pjk-spring-2027', autocomplete: 'off' });
    const target = h('input', { class: 'answer small', placeholder: 'Page (optional), e.g. #explore=emergency&learn=et', autocomplete: 'off' });
    const out = h('code', { class: 'uid' }, '');
    const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const make = () => {
      const c = slug(campaign.value) || 'general';
      const hash = target.value.trim().replace(/^.*?#/, '');
      out.textContent = `https://saillingo.com/?utm_source=${(source as HTMLSelectElement).value}&utm_medium=promo&utm_campaign=${c}${hash ? `#${hash}` : ''}`;
    };
    for (const el of [source, campaign, target]) el.addEventListener('input', make);
    make();
    const copy = async () => {
      try { await navigator.clipboard.writeText(out.textContent ?? ''); d.toast('Link copied'); } catch { d.toast('Could not copy.'); }
    };
    return h('section', { class: 'settings' }, h('b', null, '📣 Promotion link'),
      h('p', { class: 'hint' }, 'Use a tagged link in every post, so Google Analytics can tell which post brought people (Acquisition → "SailLingo channels" → Promotion, or the campaign name).'),
      h('label', { class: 'lang' }, h('span', null, 'Posted on'), source), campaign, target, out,
      h('button', { type: 'button', class: 'btn primary small', onclick: copy }, '📋 Copy link'));
  }

  const langName = (code: string) => (code ? `${LANGS[code]?.name ?? code} (${code})` : 'not recorded yet');

  /** Who learns which language, and how XP is spread among the players (all scores, signed in or anonymous). */
  function learners(since: number): Node[] {
    if (!scores) return [h('section', { class: 'settings' }, h('b', null, '🌍 Learners'), h('p', { class: 'hint' }, 'Could not read the scores.'))];
    const langs = byLanguage(scores, since);
    const shown = langFilter === 'all' ? scores : scores.filter((s) => s.learn === langFilter);
    const xs = shown.map((s) => s.xp).sort((a, b) => a - b);
    const median = xs.length ? xs[Math.floor(xs.length / 2)] : 0;
    const mean = xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0;
    const refs = (edges: readonly number[]): Mark[] => xs.length ? [
      { at: barPosition(median, edges), label: `median ${median}`, kind: 'median' },
      { at: barPosition(mean, edges), label: `average ${mean}`, kind: 'mean' },
    ] : [];
    const rankNames = RANKS.map((_, i) => LANGS.en.ui[`lvl${i}` as keyof typeof LANGS.en.ui]);
    return [
      h('section', { class: 'settings' }, h('b', null, '🌍 Learners by term language'),
        h('table', { class: 'langtable' },
          h('tr', null, h('th', null, 'Learns'), h('th', null, 'Players'), h('th', null, 'Active in period'), h('th', null, 'Median XP')),
          langs.map((l) => h('tr', null, h('td', null, langName(l.learn)), h('td', null, String(l.all)), h('td', null, String(l.active)), h('td', null, String(l.median))))),
        h('p', { class: 'hint' }, 'Every player with XP, signed in or not. The language is recorded from version 127 on, the next time a player earns XP; older scores are "not recorded yet" until then. "Active" means the score changed within the chosen period.')),
      h('div', { class: 'seg' }, ['all', ...langs.map((l) => l.learn)].map((code) =>
        h('button', { type: 'button', class: code === langFilter ? 'on' : '', onclick: () => { langFilter = code; render(); } },
          code === 'all' ? 'All' : code || '?'))),
      h('div', { class: 'stats' }, tile(shown.length, 'players'), tile(median, 'median XP'), tile(mean, 'average XP')),
      rowChart('Players by XP', xpDistribution(shown).map((b) => ({ ...b, label: `${b.label} XP` })), refs(XP_BINS)),
      rowChart('Players by rank', xpDistribution(shown, RANKS, rankNames.map((n, i) => `${n} (${RANKS[i]}+)`))),
    ];
  }

  const KINDS: Record<string, string> = { issue: '⚑ Problem', term: '🔤 Term', partner: '🤝 Partner' };
  /** Problem reports and other messages from players; "Done" removes one. */
  /** Done only changes the status (new <-> done); the message itself is kept. */
  async function setStatus(m: MessageRow, status: 'new' | 'done') {
    const token = await d.token();
    if (!token) return;
    try {
      await setMessageStatus(token, m.id, status);
      m.status = status;
      m.doneAt = status === 'done' ? Date.now() : 0;
      render();
    } catch {
      d.toast('Could not change the status. Check that the Firestore rules allow it (see the README), then try again.');
    }
  }
  const statusButton = (m: MessageRow) => m.status === 'new'
    ? h('button', { type: 'button', class: 'btn ghost small', onclick: () => setStatus(m, 'done') }, '✓ Done')
    : h('button', { type: 'button', class: 'btn ghost small', onclick: () => setStatus(m, 'new') }, '↩ Mark as new');

  /** Messages other than suggested fixes (problem reports, partners, terms); fixes have their own page. */
  function messageList() {
    if (!messages) return h('section', { class: 'settings' }, h('b', null, '📨 Messages'),
      h('p', { class: 'hint' }, 'Could not read the messages. Check that the Firestore rules let admins read them (messages: allow read: if isAdmin()).'));
    const plain = messages.filter((m) => !parseFix(m.context ?? ''));
    const fresh = plain.filter((m) => m.status === 'new');
    const done = plain.filter((m) => m.status === 'done').sort((a, b) => b.doneAt - a.doneAt);
    const newFixes = messages.filter((m) => m.status === 'new' && parseFix(m.context ?? '')).length;
    const card = (m: MessageRow) => h('div', { class: `msg${m.status === 'done' ? ' done' : ''}` },
      h('small', null, `${KINDS[m.kind] ?? m.kind} · ${new Date(m.at).toLocaleString()} · ${m.lang}`,
        m.status === 'done' && ` · ✓ done ${m.doneAt ? new Date(m.doneAt).toLocaleDateString() : ''}`),
      m.text && m.text !== '-' && h('p', null, m.text),
      (m.name || m.contact) && h('p', { class: 'hint' }, [m.name, m.contact].filter(Boolean).join(' · ')),
      m.url && h('a', { href: m.url, target: '_blank', rel: 'noopener' }, shown(m.url)),
      m.context && h('details', null, h('summary', null, 'What was on screen'), h('pre', null, m.context)),
      statusButton(m));
    return h('section', { class: 'settings messages' }, h('b', null, `📨 Messages: ${fresh.length} new`),
      h('div', { class: 'fixbar' }, h('span', null, `✎ ${newFixes} new suggested fixes from the review page`),
        h('a', { class: 'btn primary small', href: '#fixes' }, 'Review the fixes →')),
      fresh.length === 0 && h('p', { class: 'hint' }, 'No new messages.'),
      fresh.map(card),
      done.length > 0 && h('details', { class: 'donelist' }, h('summary', null, `✓ Done (${done.length})`), done.map(card)));
  }

  /** The #fixes page: one row per suggested fix with the changes marked word by word. */
  function fixesPage(): (Node | false | null)[] {
    if (!messages) return [h('p', { class: 'hint' }, 'Could not read the messages.')];
    const all = messages.flatMap((m) => {
      const f = parseFix(m.context ?? '');
      return f ? [{ m, f, now: textAt(f.path) }] : [];
    });
    const NONE = '(none)';
    const key = (a: string) => a || NONE;
    const byStatus = all.filter((x) => fixStatus === 'all' || x.m.status === fixStatus);
    const authors = [...byStatus.reduce((m, x) => m.set(x.m.name, (m.get(x.m.name) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
    if (fixAuthor && !authors.some(([a]) => key(a) === fixAuthor)) fixAuthor = '';
    const rows = byStatus.filter((x) => !fixAuthor || key(x.m.name) === fixAuthor);
    const copy = async () => {
      const list = rows.map(({ m, f }) => ({ ...f, comment: m.text === 'Suggested fix' ? '' : m.text, name: m.name, status: m.status, at: new Date(m.at).toISOString(), id: m.id }));
      try {
        await navigator.clipboard.writeText(JSON.stringify(list, null, 1));
        d.toast(`${list.length} fixes copied`);
      } catch {
        d.toast('Could not copy.');
      }
    };
    const download = async () => {
      const filter = `${fixStatus === 'new' ? 'New fixes' : fixStatus === 'done' ? 'Done fixes' : 'All fixes'} from ${fixAuthor ? (fixAuthor === NONE ? 'no name' : fixAuthor) : 'all authors'}`;
      const langs = Object.fromEntries(Object.keys(LANGS).map((code) => [code, new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code]));
      const groups = groupFixes(rows.map(({ m, f, now }) => ({ f, now, name: m.name, comment: m.text === 'Suggested fix' ? '' : m.text, status: m.status, at: m.at, outcome: FIX_OUTCOMES[m.id] })), langs);
      let make: typeof fixesPdf;
      try { make = await loadPdf(); } catch { d.toast('Could not load the PDF maker. Check the connection.'); return; }
      const blob = make('SailLingo: suggested fixes', `${filter} · ${rows.length} ${rows.length === 1 ? 'fix' : 'fixes'} · made ${day(Date.now())}`,
        groups.map((g) => `${g.title}: ${g.items.length}`).join(' · '), groups);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      const who = fixAuthor ? `-${(fixAuthor === NONE ? 'no-name' : fixAuthor).toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : '';
      a.download = `saillingo-fixes-${fixStatus}${who}-${day(Date.now())}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    const diff = (a: string, b: string, show: 'del' | 'ins') => h('span', { class: 'diff' },
      diffWords(a, b).filter((p) => p.op === 'same' || p.op === show).map((p) => p.op === 'same' ? p.text : h(show === 'del' ? 'del' : 'ins', null, p.text)));
    // the row colours, with how many rows of each there are
    const legend = () => {
      const n = new Map<FixVerdict, number>();
      for (const { m, f, now } of rows) { const v = fixVerdict(f, now, m.status, FIX_OUTCOMES[m.id]); n.set(v, (n.get(v) ?? 0) + 1); }
      return h('div', { class: 'fixlegend' }, (Object.keys(VERDICT_LABEL) as FixVerdict[]).filter((v) => n.get(v)).map((v) =>
        h('span', { class: `v-${v}` }, `${VERDICT_LABEL[v]} (${n.get(v)})`)));
    };
    const counts = { new: all.filter((x) => x.m.status === 'new').length, done: all.filter((x) => x.m.status === 'done').length, all: all.length };
    return [
      h('div', { class: 'fixtools' },
        h('div', { class: 'seg' }, (['new', 'done', 'all'] as const).map((st) =>
          h('button', { type: 'button', class: st === fixStatus ? 'on' : '', onclick: () => { fixStatus = st; render(); } }, `${st === 'new' ? 'New' : st === 'done' ? 'Done' : 'All'} (${counts[st]})`))),
        h('label', { class: 'fixauthor' }, h('small', null, 'From'),
          h('select', { onchange: (e: Event) => { fixAuthor = (e.target as HTMLSelectElement).value; render(); } },
            h('option', { value: '', selected: !fixAuthor }, `All authors (${byStatus.length})`),
            authors.map(([a, n]) => h('option', { value: key(a), selected: fixAuthor === key(a) }, `${a || 'No name'} (${n})`)))),
        h('button', { type: 'button', class: 'btn primary small', onclick: copy }, `📋 Copy ${rows.length} fixes (JSON)`),
        h('button', { type: 'button', class: 'btn small', onclick: download, disabled: rows.length === 0 }, `⬇️ Download PDF report (${rows.length})`)),
      rows.length === 0 && h('p', { class: 'hint' }, 'No fixes here.'),
      rows.length > 0 && legend(),
      rows.length > 0 && h('div', { class: 'fixtable' },
        h('div', { class: 'fixhead' }, h('span', null, 'Text'), h('span', null, 'Proposed (vs. was)'), h('span', null, 'Now in the app (vs. was)'), h('span', null, '')),
        rows.map(({ m, f, now }) => {
          const fs = fixState(f, now);
          // a fix without a change is a comment: what was taken from it is in the outcome note
          const onlyComment = f.proposed.trim() === f.current.trim() && now !== null;
          const state = onlyComment ? ['comment', '💬 comment only'] : [fs.state, fs.label];
          const outcome = FIX_OUTCOMES[m.id];
          const verdict = fixVerdict(f, now, m.status, outcome);
          return h('div', { class: `fixrow ${m.status} v-${verdict}`, title: VERDICT_LABEL[verdict] },
            h('div', { class: 'fixmeta' }, h('code', null, f.path),
              h('small', null, `${m.name || 'No name'} · ${new Date(m.at).toLocaleDateString()}`),
              m.text && m.text !== 'Suggested fix' && h('p', { class: 'fixcomment' }, `💬 ${m.text}`),
              outcome && h('p', { class: `fixoutcome ${outcome.startsWith('Taken') ? 'taken' : ''}` }, `↳ ${outcome}`)),
            h('div', { class: 'fixcol' }, h('small', { class: 'colname' }, 'Proposed'), diff(f.current, f.proposed, 'ins'),
              h('small', { class: 'was' }, 'Was: ', diff(f.current, f.proposed, 'del'))),
            h('div', { class: `fixcol fixnow ${state[0]}` }, h('small', { class: 'colname' }, 'Now in the app'), now === null ? '—' : diff(f.current, now, 'ins'),
              h('span', { class: 'fixstate' }, state[1])),
            h('div', { class: 'fixact' }, statusButton(m), m.status === 'done' && h('small', null, `done ${m.doneAt ? new Date(m.doneAt).toLocaleDateString() : ''}`)));
        })),
    ];
  }



  const BLOCKED = 'This browser blocked the connection to GoatCounter, so the token could not be checked. Tracker blocking does this (Safari\'s Advanced Tracking Protection, Brave, Firefox, ad blockers). Turn it off for this page or open #admin in another browser.';

  function tokenCard(tokenInput: HTMLInputElement, now: number) {
    return h('section', { class: 'settings visitorsetup' },
        h('b', null, '👀 See all visitors'),
        h('p', { class: 'hint' }, visitsError instanceof VisitsBlocked
          ? BLOCKED
          : goatToken
          ? `GoatCounter did not accept the saved token${visitsError instanceof VisitsRefused ? ` (error ${visitsError.status})` : ''}. Paste a new one:`
          : 'The numbers below only count players who signed in. To also see everyone who opens SailLingo, paste a GoatCounter API token (goatcounter.com → Settings → API → New token, with "Read statistics"):'),
        h('form', { class: 'joinrow', onsubmit: async (e: Event) => {
          e.preventDefault();
          const value = tokenInput.value.trim(), token = await d.token();
          if (!value || !token) return;
          try {
            await loadVisits(value, now - 86_400_000, now);
            await saveVisitToken(token, value);
            goatToken = value;
            loadedFor = '';
            render();
          } catch (e) {
            d.toast(e instanceof VisitsBlocked ? BLOCKED
              : e instanceof VisitsRefused && e.status === 429 ? 'GoatCounter is busy (too many requests). Try again in a minute.'
              : `GoatCounter did not accept this token${e instanceof VisitsRefused ? ` (error ${e.status})` : ''}. It needs the "Read statistics" permission.`);
          }
        } }, tokenInput, h('button', { type: 'submit', class: 'btn primary small' }, 'Save')));
  }

  return { screen, fixes, draw };
}
