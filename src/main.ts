import './style.css';
import { initAnalytics, pageView, setContext, track } from './analytics.ts';
import { createAccount } from './cloud/account.ts';
import { HELPERS, PARTNERS, SUPPORTERS, SUPPORT_LINKS, activeBanner, supportEnabled } from './support.ts';
import { h } from './dom.ts';
import { LESSONS, LIGHTS_SHOWN, LIGHT_COLORS, TERM_IDS, TOPICS, isActivity, isFact, isSituation, sceneOf, scenesOfTopic, termsOfTopic, type Lesson, type TermId, type TopicId } from './data/model.ts';
import { FALLBACK, LANGS, LANG_LIST, detectLang, langFromLink } from './i18n/index.ts';
import type { LanguagePack, UiKey } from './i18n/types.ts';
import { SCENES } from './scenes/index.ts';
import { sceneView, type SceneHandle } from './sceneView.ts';
import { givesWay, situationView } from './situationView.ts';
import { Session, checkTyped, type Exercise } from './session.ts';
import { search, searchWords } from './search.ts';
import { linkWords, onReportWord, openWord } from './glossary.ts';
import { MIN_PLAYERS, fetchRank } from './cloud/rank.ts';
import { sendMessage } from './cloud/messages.ts';
import { liveAvailable, liveOnHome } from './live/backend.ts';
import { createLive } from './live/ui.ts';
import { createAdmin } from './adminView.ts';
import { createReview } from './review.ts';
import { GOALS, RANKS, goalOf, levelOf, todayXp } from './levels.ts';
import { pretty } from './address.ts';
import { MOVE_LIVE, moveLink, onOldAddress, takeMoved } from './move.ts';
import { installWay, isStandalone, onInstallChange, onInstalled, promptInstall } from './install.ts';
import { MASTERED, boxOf, currentStreak, defaultState, lessonStars, loadState, openTopic, practiceTerms, progressOf, recordSession, recordTest, saveState, unlockNext , hasSavedState } from './store.ts';

/** how long a correct answer stays on screen before the next exercise appears */
const AUTO_NEXT_MS = 1200;

const app = document.getElementById('app')!;
// a link such as saillingo.com/?lang=en (or ?en) opens a first visit in that language;
// someone who has played before keeps their own choice
const firstVisit = !hasSavedState();
let st = loadState((firstVisit && langFromLink(location.search)) || detectLang(navigator.languages ?? [navigator.language]));
/** a shared link may set the interface language, but only for someone opening SailLingo for the first time */
let uiFromLink = firstVisit;
// Typing on a phone keyboard is slow, so typing exercises start switched off on
// touch devices. Once the player flips the switch, their choice is remembered.
if (!st.typingSet) st.typing = !matchMedia('(pointer: coarse)').matches;
if (!LANGS[st.ui]) st.ui = FALLBACK.code;
if (!LANGS[st.learn]) st.learn = st.ui;

// optional sign-in; does nothing unless a Firebase project is configured
const account = createAccount(
  () => st,
  () => {
    if (app.querySelector('.signin') && account.user) goHome();
    else if (app.querySelector('.home')) home();
    else if (app.querySelector('.admin')) admin.draw();
  },
  () => prompt(t('emailPrompt')),
);
const openSignIn = () => navigate('signin');

/**
 * Signing out leaves the device clean: the progress is safe in the account, and
 * whoever signs in next starts from their own progress only (instead of
 * inheriting this player's). Settings such as languages are kept.
 */
async function signOutAndClear() {
  if (!confirm(t('signOutConfirm'))) return;
  try {
    await account.signOut();
  } catch {
    return toast(t('signInOffline'));
  }
  st = { ...defaultState(st.ui), learn: st.learn, typing: st.typing, typingSet: st.typingSet, loginDismissed: st.loginDismissed, installDismissed: st.installDismissed };
  saveState(st);
  home();
  toast(t('signedOut'));
}

/** The optional sign-in page: Google, or a link sent by email. (Apple needs a paid Apple Developer membership; its code is kept for later.) */
function signInScreen(sentTo = '') {
  const attempt = async (action: () => Promise<void>, done?: () => void) => {
    try {
      await action();
      done?.();
    } catch (e) {
      const code = String((e as { code?: string }).code ?? '');
      // closing the provider's window is not an error worth reporting
      if (/popup-closed|cancelled-popup/.test(code)) return;
      track(`signin-error/${code || 'unknown'}`);
      // say what went wrong when it is something the player can act on
      toast(/quota-exceeded/.test(code) ? t('emailQuota')
        : /operation-not-allowed|invalid-oauth|configuration/.test(code) ? t('signInUnavailable')
        : /network-request-failed/.test(code) ? t('signInOffline')
        : t('signInFailed'));
    }
  };
  const email = h('input', { type: 'email', class: 'answer', placeholder: t('emailPlaceholder'), autocomplete: 'email', inputmode: 'email', required: true });
  const form = h('form', { class: 'emailform', onsubmit: (e: Event) => {
    e.preventDefault();
    const address = email.value.trim();
    if (address) attempt(() => account.sendEmailLink(address), () => signInScreen(address));
  } }, email, h('button', { type: 'submit', class: 'btn primary' }, t('sendLink')));
  show(h('div', { class: 'screen signin' },
    h('div', { class: 'topbar' }, button('←', goHome, 'icon'), h('h2', null, t('signInTitle'))),
    h('p', { class: 'hint' }, t('signInDesc')),
    sentTo
      ? h('div', { class: 'quote' }, `✉️ ${t('linkSent', { email: sentTo })}`)
      : [
          button(t('withGoogle'), () => attempt(() => account.signIn('google')), 'btn provider'),
          h('p', { class: 'hint or' }, t('orEmail')),
          form,
        ],
    h('small', null, t('privacyNote'))));
}

// ---- language helpers -------------------------------------------------------
const UI = () => LANGS[st.ui];
const LEARN = () => LANGS[st.learn];
const bilingual = () => st.ui !== st.learn;
function t(key: UiKey, vars: Record<string, string | number> = {}): string {
  let s = UI().ui[key] ?? FALLBACK.ui[key];
  for (const k in vars) s = s.replaceAll(`{${k}}`, String(vars[k]));
  return s;
}
/** the term in the language being learned */
const termName = (id: TermId) => LEARN().terms[id].name;
/** a sea fact's question: the right answer and the wrong ones, in the language learned */
const quizOf = (id: TermId) => { const x = LEARN().terms[id]; return x.q && x.a && x.wrong?.length ? { a: x.a, wrong: x.wrong } : null; };
/** the same term in the language the learner speaks */
const termHint = (id: TermId) => UI().terms[id].name;
/** a text in short paragraphs (a line break starts one), its sailors' words tappable in that language */
const paras = (text: string, pack: LanguagePack) => text.split('\n').map((part) => h('span', { class: 'para' }, linkWords(part, pack, t('wordExplained'))));
/** a term's explanation in the language the learner speaks */
const termDesc = (id: TermId) => paras(UI().terms[id].desc, UI());
/** the memory aid of a term that is easy to mix up, in the given language */
const tipIn = (pack: LanguagePack, id: TermId) => { const tip = pack.terms[id].tip; return tip ? h('p', { class: 'tip' }, h('b', null, `💡 ${t('tipLabel')} `), linkWords(tip, pack, t('wordExplained'))) : null; };
/** a small button that shows the hidden explanation in the learner's own language */
function ownLanguage(...content: (HTMLElement | HTMLElement[] | null | false)[]) {
  const own = h('div', { class: 'owndesc', hidden: true }, ...content);
  const show = h('button', { type: 'button', class: 'btn link small showown', onclick: () => { own.hidden = false; show.remove(); } }, `🔤 ${t('showInMyLanguage')}`);
  return [show, own];
}
/**
 * What a term is (and its memory aid), in the language being learned: its facts (place names,
 * rescue numbers) are about where that language is spoken. When the learner speaks another
 * language, a button shows the same in theirs.
 */
function aboutTerm(id: TermId, tip = true) {
  const learn = [h('p', null, paras(LEARN().terms[id].desc, LEARN())), tip && tipIn(LEARN(), id)];
  return bilingual() ? [...learn, ...ownLanguage(h('p', null, termDesc(id)), tip && tipIn(UI(), id))] : learn;
}
/**
 * The explanation in the language being learned, for "which term fits the description?":
 * the whole question is then in that language. When it differs from the learner's own,
 * a small button shows the explanation in their language too.
 */
function learnDesc(id: TermId) {
  const text = paras(LEARN().terms[id].desc, LEARN());
  return h('div', { class: 'quote' }, text, bilingual() && ownLanguage(termDesc(id)));
}
/** text with its sailors' words (vaier, ...) tappable for an explanation */
const explained = (text: string) => linkWords(text, UI(), t('wordExplained'));

let onKey: ((e: KeyboardEvent) => void) | null = null;
// the screen's keys (Enter = check / continue, 1-9 = pick an answer) never act while someone
// is typing in a text box, e.g. a problem report opened in the middle of a lesson
document.addEventListener('keydown', (e) => {
  if ((e.target as Element | null)?.closest?.('textarea, .reportlayer')) return;
  onKey?.(e);
});

/** set when a shared link changed the languages; the next screen shows the language bar once */
let langBar = false;
/**
 * A bar at the top of a screen opened from a shared link in other languages than the visitor's:
 * both languages can be picked again right there, and the screen opens again in them.
 */
function languageBar(): HTMLElement {
  const pick = (label: string, value: string, set: (v: string) => void) =>
    h('label', null, h('span', null, label),
      h('select', { onchange: (e: Event) => {
        set((e.target as HTMLSelectElement).value);
        saveState(st);
        // the address keeps the chosen language learned, so opening it again does not switch back
        const q = new URLSearchParams(location.hash.slice(1));
        q.delete('ui');
        if (q.has('learn')) q.set('learn', st.learn);
        history.replaceState(null, '', `#${q.toString()}`);
        langBar = true;
        route();
      } }, LANG_LIST.map((l) => h('option', { value: l.code, selected: l.code === value }, l.name))));
  const bar: HTMLElement = h('div', { class: 'langbar', role: 'region', 'aria-label': '🌐' },
    h('span', { class: 'globe', 'aria-hidden': 'true' }, '🌐'),
    pick(t('iSpeak'), st.ui, (v) => (st.ui = v)),
    pick(t('iLearn'), st.learn, (v) => (st.learn = v)),
    h('button', { type: 'button', class: 'icon', 'aria-label': t('close'), onclick: () => bar.remove() }, '✕'));
  return bar;
}

/**
 * The browser tab names the screen in the player's language, with the names shown on it: e.g.
 * "SailLingo - Kere" for a lesson, "SailLingo - Gloobus - Suunad ja gloobus" for a picture of a topic.
 * Analytics gets the type, topic and lesson in English separately (see setContext below).
 */
const EN = LANGS.en;
const lessonTitle = (lesson: Lesson | null, test = false) =>
  !lesson ? t('practice') : test ? `${UI().lessons[lesson.id]} - ${t('test')}` : UI().lessons[lesson.id];
/** the title and type of the screen shown last, to count each new screen once */
let lastScreen = '';
/** what a screen is about, for analytics: its type (lesson, test, practice, explore …) and its topic and lesson */
interface About { type: string; topic?: TopicId; lesson?: Lesson | null }
function show(screen: HTMLElement, keys: typeof onKey = null, title = '', about?: About) {
  if (langBar) { langBar = false; screen.prepend(languageBar()); }
  onKey = keys;
  document.documentElement.lang = st.ui;
  document.title = title ? `${t('appTitle')} - ${title}` : t('appTitle');
  // the screen's type, topic and lesson (English names), and the languages: every later event carries them
  const topic = about?.topic ?? about?.lesson?.topic;
  const type = about?.type ?? (screen.className.replace(/^screen\s*/, '').split(' ')[0] || 'other');
  setContext({
    ui_language: st.ui, learn_language: st.learn,
    screen_type: type,
    topic: topic ? EN.topics[topic].name : '(none)',
    lesson: about?.lesson ? EN.lessons[about.lesson.id] : type === 'practice' || type === 'practice-done' ? '(mixed)' : '(none)',
  });
  // a new screen (new title or type, e.g. a lesson's results) is a page view of its own (the first one of
  // a visit GA counts by itself); the same screen drawn again (a tapped dot, a switched topic) is not
  const screenKey = `${document.title}|${type}`;
  if (screenKey !== lastScreen) { if (lastScreen) pageView(document.title); lastScreen = screenKey; }
  addReportFlag(screen);
  document.querySelector('.reportlayer')?.remove(); // a report dialog belongs to the screen it was opened on
  app.replaceChildren(screen);
  window.scrollTo(0, 0);
  applyUpdateWhenSafe();
}

const stars = (n: number) =>
  h('span', { class: 'stars', 'aria-label': `${n}/3` }, [0, 1, 2].map((i) => h('span', { class: i < n ? 'on' : '' }, '★')));

function button(label: string, onclick: () => void, cls = 'btn primary', disabled = false) {
  return h('button', { type: 'button', class: cls, onclick, disabled }, label);
}

// ---- home -------------------------------------------------------------------
const IOS_SHARE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

let noteCounted = false;
/** Closeable note at the top of the home page: add SailLingo to the home screen. */
function installNote() {
  const way = st.installDismissed ? null : installWay();
  if (!way) return null;
  if (!noteCounted) { noteCounted = true; track(`install-note/${way}`); }
  const close = () => { st.installDismissed = true; saveState(st); track(`install-close/${way}`); document.querySelector('.install')?.remove(); };
  const how = way === 'ios'
    ? h('p', { class: 'how', html: t('installIos', { share: `<span class="shareicon">${IOS_SHARE_ICON}</span>` }) })
    : way === 'android' ? h('p', { class: 'how' }, t('installAndroid'))
    : way === 'inApp' ? h('p', { class: 'how' }, t('installInApp'))
    : null;
  return h('aside', { class: 'install' },
    h('img', { class: 'ii', src: 'icon-192.png', alt: '', width: 44, height: 44 }),
    h('div', null,
      h('b', null, t('installTitle')),
      h('p', null, t('installText')),
      how,
      way === 'prompt' && button(`📲 ${t('installButton')}`, async () => {
        track('install-prompt');
        if (await promptInstall()) { track('install-yes'); document.querySelector('.install')?.remove(); }
      }, 'btn primary small')),
    h('button', { type: 'button', class: 'x', 'aria-label': t('close'), title: t('close'), onclick: close }, '✕'));
}
/** On the old github.io address, in a browser: offer to move to saillingo.com with the progress. */
function moveNote() {
  if (!MOVE_LIVE || !onOldAddress() || isStandalone() || st.moveDismissed) return null;
  const close = () => { st.moveDismissed = true; saveState(st); track('move-close'); document.querySelector('.install.move')?.remove(); };
  return h('aside', { class: 'install move' },
    h('img', { class: 'ii', src: 'icon-192.png', alt: '', width: 44, height: 44 }),
    h('div', null,
      h('b', null, t('moveTitle')),
      h('p', null, t('moveText')),
      button(`➡️ ${t('moveButton')}`, () => { track('move'); location.href = moveLink(st); }, 'btn primary small')),
    h('button', { type: 'button', class: 'x', 'aria-label': t('close'), title: t('close'), onclick: close }, '✕'));
}

// the install prompt can arrive after the home page is already drawn
onInstallChange(() => { if (document.querySelector('.screen.home')) home(); });

/** @param toProgress scroll down to the topic the player is working on */
function home({ toProgress = false } = {}) {
  const y = window.scrollY;
  const p = progressOf(st);
  const active = LESSONS.filter((l) => st.topics.includes(l.topic));
  const terms = active.flatMap((l) => [...l.terms]);
  const mastered = terms.filter((x) => boxOf(p, x) >= MASTERED).length;
  const nextUp = active.find((l) => lessonStars(p, l) === 0);
  const practice = practiceTerms(st);

  const langSelect = (label: string, value: string, set: (v: string) => void) =>
    h('label', { class: 'lang' }, h('span', null, label),
      h('select', { onchange: (e: Event) => { set((e.target as HTMLSelectElement).value); saveState(st); home(); } },
        LANG_LIST.map((l) => h('option', { value: l.code, selected: l.code === value }, l.name))));

  const topicCard = (topic: (typeof TOPICS)[number]) => {
    const on = st.topics.includes(topic.id);
    const info = UI().topics[topic.id];
    const tt = termsOfTopic(topic.id);
    const done = tt.filter((x) => boxOf(p, x) >= MASTERED).length;
    const toggle = h('input', {
      type: 'checkbox', checked: on, 'aria-label': t('topicToggle'),
      onchange: () => { openTopic(st, topic.id, !on); home(); },
    });
    const lessons = LESSONS.filter((l) => l.topic === topic.id).map((l) =>
      h('div', { class: 'lessonrow' },
        h('button', { type: 'button', class: `lesson${l === nextUp ? ' next' : ''}`, onclick: () => startLesson(l) },
          h('span', { class: 'num' }, String(LESSONS.indexOf(l) + 1)),
          h('span', { class: 'lt' }, h('b', null, UI().lessons[l.id]), h('small', null, l.terms.map(termName).join(' · '))),
          l === nextUp ? h('span', { class: 'go' }, t('start')) : stars(lessonStars(p, l))),
        lessonStars(p, l) < 3 && h('button', { type: 'button', class: 'icon test', 'aria-label': t('test'), title: t('test'), onclick: () => navigate(`test=${l.id}`) }, '🎯'),
        shareButton(`lesson=${l.id}`, UI().lessons[l.id])));
    // the picture and the title open the explore page, like the "explore the picture" button
    const exploreLink = (cls: string, ...kids: (Node | string)[]) =>
      h('a', { class: cls, href: `#${linkTo(`explore=${topic.id}`)}`, 'data-track': 'topic-explore', title: t('explore') }, ...kids);
    return h('section', { class: `topic${on ? '' : ' off'}`, 'data-topic': topic.id },
      h('header', null,
        exploreLink('thumb', sceneView(SCENES[topic.scene]).el),
        h('div', { class: 'tt' }, h('h2', null, exploreLink('topiclink', info.name)), h('p', null, explained(info.desc)),
          h('div', { class: 'meter' }, h('i', { style: `width:${(done / tt.length) * 100}%` })),
          h('small', null, `${done} / ${tt.length} ${t('mastered')}`)),
        h('label', { class: 'switch', title: t('topicToggle') }, toggle, h('span', null))),
      !on && h('div', { class: 'locked' }, h('p', null, `🔒 ${t('lockedHint')}`),
        button(t('openTopic'), () => { openTopic(st, topic.id); home(); }, 'btn ghost small')),
      on && h('div', { class: 'lessons' }, lessons),
      on && button(`🔍 ${t('explore')}`, () => navigate(`explore=${topic.id}`), 'btn ghost'));
  };

  show(h('div', { class: 'screen home' },
    moveNote() ?? installNote(),
    h('header', { class: 'hero' },
      h('div', { class: 'logo', html: LOGO }),
      h('div', null, h('h1', null, t('appTitle'), h('span', { class: 'tld' }, '.com')), h('p', null, t('tagline'))),
      h('div', { class: 'heroactions' },
        h('button', { type: 'button', class: 'iconbtn', 'aria-label': t('search'), title: t('search'), onclick: () => navigate('search') }, '🔍'),
        supportEnabled() && h('button', { type: 'button', class: 'toplink', title: t('supportTitle'), onclick: () => navigate('support') }, `❤️ ${t('supportShort')}`))),
    h('div', { class: 'langs' },
      langSelect(t('iSpeak'), st.ui, (v) => (st.ui = v)),
      langSelect(t('iLearn'), st.learn, (v) => (st.learn = v))),
    h('div', { class: 'stats' },
      h('div', null, h('b', null, `🔥 ${currentStreak(st)}`), h('small', null, t('streak'))),
      h('div', null, h('b', null, `⭐ ${st.xp}`), h('small', null, t('xp'))),
      h('div', null, h('b', null, `⚓ ${mastered}/${terms.length}`), h('small', null, t('mastered'))),
      rankTile()),
    rankDetails(),
    levelCard(),
    account.available && !account.user && !st.account && !st.loginDismissed && h('div', { class: 'banner' },
      h('span', { class: 'bi' }, '☁️'),
      h('div', null, h('p', null, t('syncBanner')),
        h('div', { class: 'ba' }, button(t('signIn'), openSignIn, 'btn primary small'),
          button(t('notNow'), () => { st.loginDismissed = true; saveState(st); home(); }, 'btn link'))),
      ),
    // the next unfinished lesson, one tap away
    nextUp && h('button', { type: 'button', class: 'practice nextup', onclick: () => startLesson(nextUp) },
      h('span', { class: 'pi' }, '▶'),
      h('span', null, h('b', null, t('nextLesson')), h('small', null, `${LESSONS.indexOf(nextUp) + 1}. ${UI().lessons[nextUp.id]}`))),
    // practice and the party quiz side by side
    h('div', { class: 'duo' },
      h('button', { type: 'button', class: 'practice', disabled: !practice.length, onclick: startPractice },
        h('span', { class: 'pi' }, '🧭'),
        h('span', null, h('b', null, t('practice')), h('small', null, practice.length ? t('practiceDesc') : t('practiceNone')))),
      liveOnHome() && h('button', { type: 'button', class: 'practice party', onclick: () => navigate('party') },
        h('span', { class: 'pi' }, '🎉'),
        h('span', null, h('b', null, t('liveTile')), h('small', null, t('liveTileDesc'))))),
    sponsorBanner(),
    h('h3', { class: 'section' }, t('topics')),
    h('p', { class: 'hint' }, t('testHint')),
    TOPICS.map(topicCard),
    supportEnabled() && supportCard(),
    h('h3', { class: 'section' }, t('settings')),
    h('section', { class: 'settings' },
      h('label', { class: 'row' },
        h('span', null, h('b', null, t('typing')), h('small', null, t('typingDesc'))),
        h('span', { class: 'switch' }, h('input', { type: 'checkbox', checked: st.typing, onchange: () => { st.typing = !st.typing; st.typingSet = true; saveState(st); } }), h('span', null))),
      h('label', { class: 'row' },
        h('span', null, h('b', null, t('goal')), h('small', null, t('goalDesc'))),
        h('select', { class: 'goalpick', onchange: (e: Event) => { st.goal = Number((e.target as HTMLSelectElement).value); saveState(st); home(); } },
          GOALS.map((g, i) => h('option', { value: g, selected: g === goalOf(st) }, `${t((['goalRelaxed', 'goalNormal', 'goalKeen'] as const)[i])} · ${g} XP`)))),
      account.available && h('div', { class: 'row' },
        h('span', null, h('b', null, account.user || st.account ? t('signedInAs', { name: (account.user ?? st.account)!.name }) : t('account')),
          h('small', null, account.user
            ? account.status === 'error' ? t('syncError') : account.status === 'loading' ? '…' : t('syncOk')
            : st.account ? t('syncError') : t('accountDesc'))),
        account.user || st.account
          ? button(t('signOut'), signOutAndClear, 'btn ghost small')
          : button(t('signIn'), openSignIn, 'btn primary small')),
      button(t('reset'), () => {
        if (!confirm(t('resetConfirm'))) return;
        st = { ...defaultState(st.ui), learn: st.learn, typing: st.typing, typingSet: st.typingSet, goal: st.goal, topics: st.topics, account: st.account, loginDismissed: st.loginDismissed, installDismissed: st.installDismissed };
        saveState(st);
        home();
      }, 'btn ghost danger')),
    h('footer', null, t('footer'), account.available && ` ${t('privacyNote')}`,
      supportEnabled() && h('div', null, h('button', { type: 'button', class: 'btn link', onclick: () => navigate('support') }, t('supportLink'))),
      h('div', null, h('button', { type: 'button', class: 'btn link', onclick: () => navigate('changelog') }, `${t('version', { n: __VERSION__ })} · ${t('whatsNew')}`)))));

  // Coming back to the list: show the topic being worked on (or the next closed one),
  // unless it is one of the first two, which are visible anyway.
  const target = nextUp?.topic ?? TOPICS.find((x) => !st.topics.includes(x.id))?.id;
  const el = toProgress && target && TOPICS.findIndex((x) => x.id === target) >= 2 ? app.querySelector<HTMLElement>(`.topic[data-topic="${target}"]`) : null;
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' });
  else if (!toProgress) window.scrollTo(0, y);
}

// ---- supporting the project ------------------------------------------------------
/** A small, friendly invitation; never blocks anything. */
function supportCard() {
  return h('button', { type: 'button', class: 'supportcard', onclick: () => navigate('support') },
    h('span', { class: 'si' }, '❤️'),
    h('span', null, h('b', null, t('supportCardTitle')), h('small', null, t('supportCardText'))));
}

function supportScreen() {
  track('support-open');
  const link = (href: string | null, label: string, cls: string, name: string) =>
    href && h('a', { class: `btn ${cls}`, href, target: '_blank', rel: 'noopener', onclick: () => track(`support-click/${name}`) }, label);
  show(h('div', { class: 'screen support' },
    h('div', { class: 'topbar' }, button('←', goHome, 'icon'), h('h2', null, t('supportTitle'))),
    h('div', { class: 'trophy' }, '⛵'),
    // sharing first: it helps the most and costs nothing
    t('supportIntro').split('\n').map((line) => h('p', null, line)),
    button(`📣 ${t('supportShare')}`, () => { track('support-click/share'); share('', t('appTitle')); }, 'btn primary'),
    h('section', { class: 'settings' },
      h('b', null, `☕ ${t('supportPayTitle')}`),
      h('p', null, t('supportPayText')),
      h('p', { class: 'hint' }, t('supportHow')),
      link(SUPPORT_LINKS.wise, `💸 ${t('supportWise')}`, 'provider', 'wise'),
      link(SUPPORT_LINKS.kofi, `☕ ${t('supportKofi')}`, 'provider', 'kofi'),
      link(SUPPORT_LINKS.github, `💙 ${t('supportGithub')}`, 'provider', 'github')),
    h('section', { class: 'settings' },
      h('b', null, `🤝 ${t('supportPartnersTitle')}`),
      h('p', { class: 'hint' }, t('supportPartnersText')),
      PARTNERS.map((pt) => h('div', { class: 'partner' },
        pt.url ? h('a', { href: pt.url, target: '_blank', rel: 'noopener' }, pt.name) : h('b', null, pt.name),
        pt.note && h('small', null, pt.note[st.ui] ?? pt.note.en ?? ''))),
      partnerContact()),
    h('section', { class: 'settings' },
      h('b', null, `🧭 ${t('communityTitle')}`),
      h('p', null, t('communityText')),
      h('ul', { class: 'helpers' }, HELPERS.map((x) => h('li', null, h('b', null, x.name), h('small', null, x.what[st.ui] ?? x.what.en ?? '')))),
      contactForm(`🙋 ${t('communityJoin')}`, 'community', t('communityMessage'))),
    h('section', { class: 'settings' },
      h('b', null, `🙏 ${t('supportThanksTitle')}`),
      h('p', null, t('supportThanksText')),
      SUPPORTERS.length ? h('p', { class: 'supporters' }, SUPPORTERS.join(' · ')) : h('small', null, t('supportNone')))));
}

/** A partner's banner for the agreed period; nothing when there is none. */
function sponsorBanner() {
  const b = activeBanner();
  if (!b) return null;
  return h('a', { class: 'sponsor', href: b.url, target: '_blank', rel: 'noopener sponsored', onclick: () => track(`partner-click/${b.name}`) },
    h('small', null, t('partnerLabel')),
    b.image ? h('img', { src: b.image, alt: b.name, loading: 'lazy' }) : h('b', null, b.name),
    h('span', null, b.text[st.ui] ?? b.text.en ?? ''));
}

// ---- TOP x % ----------------------------------------------------------------------
let rankLoading = false;
let rankOpen = false;
/** The fourth stat tile: the player's place among everyone with a score; tap for details. */
function rankTile() {
  if (!account.available || st.xp <= 0) return null;
  const r = st.rank;
  // refresh when the XP changed or the figure is older than ten minutes
  if (!rankLoading && (!r || r.xp !== st.xp || (r.lang && r.lang.code !== st.learn) || Date.now() - r.at > 10 * 60_000)) {
    rankLoading = true;
    fetchRank(st.xp, account.scored, st.learn)
      .then((fresh) => {
        if (!fresh) return;
        // remember whether the standing went up or down, to show it as an arrow
        const old = st.rank?.top;
        fresh.change = old === undefined ? 0 : old === fresh.top ? st.rank?.change ?? 0 : old - fresh.top;
        st.rank = fresh;
        saveState(st);
        if (app.querySelector('.home')) home();
      })
      .catch(() => {
        /* offline or not set up yet: keep the last figure */
      })
      .finally(() => { rankLoading = false; });
  }
  // the number of players is not shown: only where this player stands
  if (!r || r.players < MIN_PLAYERS) return null;
  const change = r.change ?? 0;
  return h('div', { class: `ranktile${rankOpen ? ' open' : ''}`, role: 'button', tabindex: 0, title: t('rankTitle'),
    onclick: () => { rankOpen = !rankOpen; home(); } },
    h('b', null, `🏆 ${r.top}%`),
    h('small', null, t('rankTop'), change > 0 && h('span', { class: 'up' }, ' ↑'), change < 0 && h('span', { class: 'down' }, ' ↓')));
}

const lvlName = (i: number) => t(`lvl${i}` as UiKey);
let levelOpen = false;

/** The sailing rank reached with XP and today's goal, each with a bar. */
function levelCard() {
  const lv = levelOf(st.xp);
  const today = todayXp(st), goal = goalOf(st);
  const done = today >= goal;
  const rankPct = lv.to === null ? 100 : ((st.xp - lv.from) / (lv.to - lv.from)) * 100;
  return h('div', { class: 'levelcard' },
    // tapping the rank lists all ranks, with a note that they are only the game's
    h('div', { class: 'lvrow rank', role: 'button', tabindex: 0, 'aria-expanded': String(levelOpen),
      onclick: () => { levelOpen = !levelOpen; home(); },
      onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); levelOpen = !levelOpen; home(); } } },
      h('span', { class: 'lvbadge', 'aria-hidden': 'true' }, String(lv.i + 1)),
      h('div', { class: 'lvtext' },
        h('div', null, h('b', null, lvlName(lv.i)), h('small', null, lv.to === null ? t('lvlMax') : t('lvlTo', { rank: lvlName(lv.i + 1), xp: lv.to - st.xp }))),
        h('div', { class: 'meter' }, h('i', { style: `width:${rankPct}%` })))),
    levelOpen && h('div', { class: 'lvinfo' },
      h('ol', null, RANKS.map((xp, i) => h('li', { class: i === lv.i ? 'now' : i < lv.i ? 'past' : '' },
        h('span', { class: 'lvbadge small' }, String(i + 1)), h('b', null, lvlName(i)), h('small', null, `${xp} XP`)))),
      h('p', null, `ℹ️ ${t('lvlNote')}`)),
    h('div', { class: `lvrow goal${done ? ' done' : ''}` },
      h('span', { class: 'lvbadge', 'aria-hidden': 'true' }, done ? '✓' : '🎯'),
      h('div', { class: 'lvtext' },
        h('div', null, h('b', null, t('today')), h('small', null, done ? `${today} XP · ${t('goalReached')}` : `${today} / ${goal} XP`)),
        h('div', { class: 'meter' }, h('i', { style: `width:${Math.min(100, (today / goal) * 100)}%` })))));
}

/** Shown under the stats after tapping the ranking tile. */
function rankDetails() {
  const r = st.rank;
  if (!rankOpen || !r || r.players < MIN_PLAYERS) return null;
  // first place: just say so; with few players "top 15 %" next to "the most XP" reads as a contradiction
  const standing = (top: number, next: number | null | undefined) => next === null || next === undefined
    ? [h('span', { class: 'para' }, t('rankFirst'))]
    : [h('span', { class: 'para' }, t('rankPlace', { top })), h('span', { class: 'para' }, t('rankNext', { xp: next - r.xp + 1 }))];
  // the same among the players who learn the terms in the same language (only once enough of them have a score)
  const lang = r.lang && r.lang.code === st.learn ? r.lang : null;
  return h('div', { class: 'quote rankdetails' },
    h('b', { class: 'para' }, t('rankAll')),
    ...standing(r.top, r.nextXp),
    lang && h('b', { class: 'para rankhead' }, t('rankLang', { lang: LANGS[lang.code]?.name ?? lang.code })),
    lang && (lang.players >= MIN_PLAYERS ? standing(lang.top, lang.nextXp) : h('span', { class: 'para' }, t('rankLangFew'))));
}

// ---- messages to the developer -------------------------------------------------------
/** "Become a partner": a short form that is stored for the developer to read. */
const partnerContact = () => contactForm(`✉️ ${t('supportContact')}`, 'partner', t('partnerMessage'));
/**
 * A button that opens a small form (name, email or phone, message) sent to the developer like the
 * other messages (Firestore and the Google Form). `about` tells partner enquiries from offers to help.
 */
function contactForm(label: string, about: 'partner' | 'community', placeholder: string) {
  const box = h('div', { class: 'partnerbox' });
  const openForm = () => {
    track(`support-click/${about}`);
    const name = h('input', { class: 'answer small', placeholder: t('partnerName'), autocomplete: about === 'partner' ? 'organization' : 'name' });
    const contact = h('input', { class: 'answer small', placeholder: t('partnerContactField'), autocomplete: 'email', required: true });
    const text = h('textarea', { class: 'answer small', rows: 3, placeholder });
    const send = h('button', { type: 'submit', class: 'btn primary' }, t('send'));
    const form = h('form', { class: 'emailform', onsubmit: async (e: Event) => {
      e.preventDefault();
      if (!contact.value.trim()) return contact.focus();
      send.disabled = true;
      try {
        // offers to help go as partner messages too (the database takes only known kinds), marked in the context
        await sendMessage({ kind: 'partner', name: name.value.trim(), contact: contact.value.trim(), text: text.value.trim() || '-', lang: st.ui,
          ...(about === 'community' ? { context: 'Community helper: wants to help (translations, review)' } : {}) });
        track(`${about}-sent`);
        box.replaceChildren(h('div', { class: 'quote unlock' }, `✓ ${t('sentThanks')}`));
      } catch {
        send.disabled = false;
        toast(t('sendFailed'));
      }
    } }, name, contact, text, send);
    box.replaceChildren(form);
    name.focus();
  };
  box.replaceChildren(button(label, openForm, 'btn ghost small'));
  return box;
}

/** "Suggest adding it" in the search: one tap sends the missing word. */
function suggestButton(q: string) {
  const b = button(`✉️ ${t('searchSuggest')}`, async () => {
    b.disabled = true;
    try {
      await sendMessage({ kind: 'term', text: q, lang: st.ui });
      track('search-suggest');
      b.replaceWith(h('p', { class: 'sent' }, `✓ ${t('suggestSent', { q })}`));
    } catch {
      b.disabled = false;
      toast(t('sendFailed'));
    }
  }, 'btn ghost small');
  return b;
}

// ---- search ----------------------------------------------------------------------
function searchScreen(initial = '') {
  const input = h('input', {
    type: 'search', class: 'answer', value: initial, placeholder: t('searchPlaceholder'), 'aria-label': t('search'),
    autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search',
  });
  const list = h('div', { class: 'results-list' });
  const langs = [...new Set([LEARN(), UI(), ...LANG_LIST])];
  const render = () => {
    const q = input.value.trim();
    if (q.length < 2) return list.replaceChildren(h('p', { class: 'hint' }, t('searchHint')));
    const hits = search(q, langs);
    // explained words (vaier, ...) in the speaker's language when it has them
    const words = searchWords(q, langs).flatMap(({ word, score }) => {
      const w = UI().words?.[word] ?? langs.find((l) => l.words?.[word])?.words?.[word];
      return w ? [{ w, score, learn: LEARN().words?.[word]?.name }] : [];
    });
    if (!hits.length && !words.length) {
      return list.replaceChildren(h('div', { class: 'quote' },
        h('p', null, t('searchNone', { q })),
        suggestButton(q)));
    }
    const wordRows = words.filter((x) => !hits.length || x.score <= hits[0].score + 1).map(({ w, learn }) => h('button', {
      type: 'button', class: 'hit word',
      onclick: () => { track('search-word'); openWord(w, t('wordExplained')); },
    },
      h('span', { class: 'ht' }, h('b', null, learn && learn !== w.name ? learn : w.name), learn && learn !== w.name && h('small', null, w.name)),
      h('small', { class: 'htopic' }, `📖 ${t('wordExplained')}`)));
    list.replaceChildren(...wordRows, ...hits.map((hit) => h('button', {
      type: 'button', class: 'hit',
      onclick: () => {
        track('search-open');
        // keep the query in the address so Back returns to these results
        history.replaceState(null, '', `#search=${encodeURIComponent(q)}`);
        navigate(`explore=${hit.topic}&term=${hit.term}`);
      },
    },
      h('span', { class: 'ht' }, h('b', null, termName(hit.term)), bilingual() && h('small', null, termHint(hit.term))),
      h('small', { class: 'htopic' }, `${st.topics.includes(hit.topic) ? '' : '🔒 '}${UI().topics[hit.topic].name}`))));
  };
  input.addEventListener('input', render);
  show(h('div', { class: 'screen search' },
    h('div', { class: 'topbar' }, button('←', goHome, 'icon'), h('h2', null, t('search'))),
    input, list));
  render();
  input.focus();
}

// ---- what's new ---------------------------------------------------------------
function changelog() {
  const days = new Map<string, typeof __CHANGELOG__>();
  for (const e of __CHANGELOG__) days.set(e.date, [...(days.get(e.date) ?? []), e]);
  show(h('div', { class: 'screen changelog' },
    h('div', { class: 'topbar' }, button('←', goHome, 'icon'), h('h2', null, t('whatsNew'))),
    h('p', { class: 'hint' }, t('version', { n: __VERSION__ })),
    [...days].map(([date, entries]) => h('section', { class: 'settings' },
      h('small', null, new Date(date).toLocaleDateString(st.ui, { year: 'numeric', month: 'long', day: 'numeric' })),
      h('ul', null, entries.map((e) => h('li', null, h('b', null, `v${e.v} `), e.text)))))));
}

const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#0b6fb8"/><path d="M33 10 V44 H13 Q24 30 33 10Z" fill="#fff"/><path d="M37 16 Q50 30 52 44 H37Z" fill="#ffd166"/><path d="M10 48 H54 L48 56 H16Z" fill="#fff"/></svg>`;

// ---- explore ----------------------------------------------------------------
function explore(topic: TopicId, selected?: TermId, part?: number) {
  // a topic with several pictures (one per lesson) shows them as tabs: one picture, its names and its
  // lesson at a time; the tab is the one with the chosen term, or the first lesson not finished yet
  const parts = scenesOfTopic(topic);
  const p = progressOf(st);
  const lessonsOf = (i: number) => LESSONS.filter((l) => l.topic === topic && l.terms.some((x) => parts[i].terms.includes(x)));
  const firstOpen = parts.findIndex((_, i) => lessonsOf(i).some((l) => lessonStars(p, l) === 0));
  const tab = selected ? parts.findIndex((x) => x.terms.includes(selected)) : part ?? Math.max(firstOpen, 0);
  const cur = parts[tab];
  const view = sceneView(SCENES[cur.scene], {
    dense: true,
    detail: selected,
    highlight: selected ? [selected] : [],
    pins: cur.terms.map((id) => ({ id, state: id === selected ? 'sel' : undefined })),
    onPin: (id) => explore(topic, id),
  });
  const tabs = parts.length > 1 && h('div', { class: 'tabs', role: 'tablist' }, parts.map((_, i) =>
    h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === tab), class: i === tab ? 'on' : '',
      onclick: () => explore(topic, undefined, i) },
      lessonsOf(i).every((l) => lessonStars(p, l) > 0) && h('span', { class: 'done', 'aria-hidden': 'true' }, '✓ '),
      UI().lessons[lessonsOf(i)[0].id])));
  const y = window.scrollY;
  const share = parts.length > 1 ? `explore=${topic}&part=${tab}` : `explore=${topic}`;
  show(h('div', { class: 'screen explore' },
    h('div', { class: 'topbar' }, button('←', goHome, 'icon'), h('h2', null, UI().topics[topic].name), shareButton(share, UI().topics[topic].name)),
    tabs,
    view.el,
    selected && isSituation(selected) && situationView(selected, { mark: true }).el,
    selected ? termCard(selected) : h('p', { class: 'hint' }, t('exploreHint')),
    h('div', { class: 'chips' }, cur.terms.map((id) =>
      h('button', { type: 'button', class: `chip${id === selected ? ' on' : ''}`, onclick: () => explore(topic, id) }, termName(id)))),
    exploreAction(topic, parts.length > 1 ? lessonsOf(tab) : undefined)),
  null, `${parts.length > 1 ? `${UI().lessons[lessonsOf(tab)[0].id]} - ` : ''}${UI().topics[topic].name}`,
  { type: 'explore', topic, lesson: parts.length > 1 ? lessonsOf(tab)[0] : null });
  window.scrollTo(0, y);
}

/**
 * From a picture straight to learning it (e.g. from a shared #explore link): the first unfinished
 * lesson (of the topic, or of the open tab), or, once they are all done, a practice round of their terms.
 */
function exploreAction(topic: TopicId, only?: Lesson[]) {
  const p = progressOf(st);
  const lessons = only ?? LESSONS.filter((l) => l.topic === topic);
  const lesson = lessons.find((l) => lessonStars(p, l) === 0);
  const go = () => {
    if (!st.topics.includes(topic)) openTopic(st, topic);
    if (lesson) startLesson(lesson); else openPractice(lessons.flatMap((l) => [...l.terms]));
  };
  return h('div', { class: 'explorego' },
    button(lesson ? `▶ ${t('start')}: ${UI().lessons[lesson.id]}` : `▶ ${t('practice')}`, go, 'btn primary'));
}

/** For night signals: the lights that are on, each with coloured dots. */
function lightList(id: TermId) {
  const lights = LIGHTS_SHOWN[id];
  if (!lights) return null;
  return h('div', { class: 'lightlist' },
    h('small', null, t('lightsOn')),
    h('ul', null, lights.map((l) => h('li', null,
      h('span', { class: 'dots', 'aria-hidden': 'true' }, [...LIGHT_COLORS[l]].map((c) => h('i', { class: `lc-${c}` }))),
      UI().lights[l]))));
}

function termCard(id: TermId, label?: string) {
  const alt = LEARN().terms[id].alt ?? [];
  const card: HTMLElement = h('div', { class: 'termcard' },
    h('button', { type: 'button', class: 'flag', title: t('report'), 'aria-label': t('report'),
      onclick: () => openReport(`[${id}]\n${tidy(card.innerText)}`) }, '⚑'),
    label && h('small', { class: 'tag' }, label),
    h('b', { class: 'name' }, termName(id)),
    bilingual() && h('span', { class: 'tr' }, `${UI().name}: ${termHint(id)}`),
    aboutTerm(id),
    lightList(id),
    alt.length > 0 && h('div', { class: 'alts' }, h('span', null, t('alsoCalled')), alt.map((a) => h('b', null, a))));
  return card;
}

// ---- reporting a problem ---------------------------------------------------------
/** The visible text, without runs of blank space. */
const tidy = (s: string) => s.replace(/⚑/g, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

/**
 * A tiny flag on every screen that reports what is on it: at the end of the top bar,
 * or (the home screen has none) as a small link at the bottom. Not on the big party
 * screen, in a party game or on the admin page.
 */
function addReportFlag(screen: HTMLElement) {
  if (screen.matches('.live.game, .live.bigscreen, .admin, .reviewpage')) return;
  const report = () => openReport(tidy(screen.innerText));
  const bar = screen.querySelector(':scope > .topbar');
  if (bar) bar.append(h('button', { type: 'button', class: 'flag', title: t('report'), 'aria-label': t('report'), onclick: report }, '⚑'));
  else screen.append(h('p', { class: 'reportrow' }, h('button', { type: 'button', class: 'flag', onclick: report }, `⚑ ${t('report')}`)));
}
onReportWord((w) => openReport(`[${w.name}]\n${w.desc}`));

/**
 * A small dialog: what is being reported, an optional note, Send. The report also
 * carries the page address, the app version and the languages, so it can be found.
 */
function openReport(about: string) {
  track('report-open');
  const context = `v${__VERSION__} · ${st.ui} → ${st.learn}\n${about}`.slice(0, 2000);
  const note = h('textarea', { placeholder: t('reportPlaceholder'), maxlength: 1000, 'aria-label': t('reportPlaceholder') }) as HTMLTextAreaElement;
  const close = () => { layer.remove(); document.removeEventListener('keydown', onEsc, true); };
  const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const send = button(t('reportSend'), async () => {
    send.disabled = true;
    try {
      await sendMessage({ kind: 'issue', text: note.value.trim() || '-', url: location.href, context, lang: st.ui });
      track('report-sent');
      card.replaceChildren(
        h('p', { class: 'thanks' }, t('reportThanks')),
        h('div', { class: 'row' }, button(t('close'), close, 'btn primary small')));
    } catch {
      send.disabled = false;
      toast(t('sendFailed'));
    }
  }, 'btn primary small');
  const card = h('div', { class: 'wordcard center reportcard', role: 'dialog', 'aria-label': t('report'), onclick: (e: Event) => e.stopPropagation() },
    h('b', null, `⚑ ${t('report')}`),
    h('small', null, t('reportAbout')),
    h('p', { class: 'about' }, about.length > 400 ? `${about.slice(0, 400)}…` : about),
    note,
    h('div', { class: 'row' }, button(t('close'), close, 'btn link'), send));
  const layer = h('div', { class: 'wordlayer reportlayer', onclick: close }, card);
  document.body.append(layer);
  document.addEventListener('keydown', onEsc, true);
  note.focus();
}

// ---- sessions ---------------------------------------------------------------
function newSession(terms: TermId[]) {
  const p = progressOf(st);
  return new Session(terms, { box: (x) => boxOf(p, x), typing: st.typing, bilingual: bilingual(), nameOf: termName, quizOf });
}
const startLesson = (lesson: Lesson) => navigate(`lesson=${lesson.id}`);
const startPractice = () => navigate('practice');
function openLesson(lesson: Lesson) {
  runSession(newSession([...lesson.terms]), lesson);
  // after the screen is up: the event then carries the lesson's page title
  track(`lesson-start/${lesson.id}`);
}
/** A lesson's test: pass it and the lesson counts as mastered without doing the drills. */
function openTest(lesson: Lesson) {
  const p = progressOf(st);
  const sess = new Session([...lesson.terms], { box: (x) => boxOf(p, x), typing: st.typing, bilingual: bilingual(), nameOf: termName, quizOf, test: true });
  runSession(sess, lesson, true);
  track(`test-start/${lesson.id}`);
}
/** how many wrong answers a test of n questions forgives */
const allowedMistakes = (questions: number) => Math.floor(questions * 0.15);
function openPractice(terms: TermId[]) {
  runSession(newSession(terms), null);
  track('practice-start');
}

// ---- links ------------------------------------------------------------------
// The part of the address after # says what is open, e.g. #lesson=hull2&learn=et,
// so a lesson or picture can be sent to someone as a link.
const linkTo = (target: string) => `${target}&learn=${st.learn}`;

function navigate(target: string) {
  const hash = target ? `#${linkTo(target)}` : '';
  if (location.hash === hash || (!hash && location.hash.length <= 1)) route();
  else location.hash = hash;
}
const goHome = () => navigate('');

function route() {
  const q = new URLSearchParams(location.hash.slice(1));
  const learn = q.get('learn');
  const was = { ui: st.ui, learn: st.learn };
  if (uiFromLink) {
    // a first visit from a shared link: the texts in the sharer's interface language (links made
    // before ui= was added: in the language learned), not in this browser's language
    uiFromLink = false;
    const ui = [q.get('ui'), learn].find((x) => x && LANGS[x]);
    if (ui && ui !== st.ui) { st.ui = ui; saveState(st); }
  }
  if (learn && LANGS[learn] && learn !== st.learn) {
    // a shared link opens in its own language (progress is kept per language)
    st.learn = learn;
    saveState(st);
  }
  // the link changed the languages: the next screen offers to pick them again at its top
  if (was.ui !== st.ui || was.learn !== st.learn) langBar = true;
  const lesson = LESSONS.find((l) => l.id === q.get('lesson'));
  if (lesson) return openLesson(lesson);
  const test = LESSONS.find((l) => l.id === q.get('test'));
  if (test) return openTest(test);
  const topic = TOPICS.find((x) => x.id === q.get('explore'));
  if (topic) {
    const term = TERM_IDS.find((x) => x === q.get('term'));
    const part = Number(q.get('part'));
    return explore(topic.id, term && termsOfTopic(topic.id).includes(term) ? term : undefined,
      Number.isInteger(part) && part >= 0 && part < scenesOfTopic(topic.id).length && q.has('part') ? part : undefined);
  }
  if (liveAvailable()) {
    // the party quiz: #party to create or join, #game=<code> to play or host, #screen=<code> for the big screen
    const game = q.get('game') ?? q.get('screen');
    if (game && /^\d{6}$/.test(game)) return void live.run(game, q.has('screen'));
    if (q.has('party')) return live.hub();
  }
  if (q.has('admin') && account.available) return admin.screen();
  if (q.has('fixes') && account.available) return admin.fixes();
  if (q.has('review')) return review.screen(q.get('review'));
  if (q.has('search')) return searchScreen(q.get('search') ?? '');
  if (q.has('changelog')) return changelog();
  if (q.has('support') && supportEnabled()) return supportScreen();
  if (q.has('signin') && account.available && !account.user) return signInScreen();
  if (q.has('practice')) {
    const terms = practiceTerms(st);
    if (terms.length) return openPractice(terms);
  }
  home({ toProgress: true });
}
window.addEventListener('hashchange', route);
// for the analytics: the first thing tapped in a visit, e.g. "first-tap/home/lesson" or "first-tap/home/supportcard"
document.addEventListener('click', (e) => {
  const el = (e.target as Element | null)?.closest?.('button, a, input, select, label, summary');
  const screen = app.firstElementChild?.className.replace(/^screen\s*/, '').split(' ')[0] || 'none';
  const what = !el ? 'background' : el.getAttribute('data-track')
    || [...el.classList].find((c) => !['btn', 'small', 'icon', 'on'].includes(c)) || el.tagName.toLowerCase();
  track(`first-tap/${screen}/${what}`);
}, { capture: true, once: true });

const review = createReview({ show, goHome, toast });
const admin = createAdmin({ show, goHome, toast, signIn: () => navigate('signin'), user: () => account.user, expectsUser: () => Boolean(st.account) && !account.user && account.status !== 'error', token: () => account.token() });
const live = createLive({ show, toast, goHome, navigate, track, ui: () => st.ui, setUi: (lang) => { st.ui = lang; saveState(st); }, learn: () => st.learn, topics: () => st.topics });

function toast(message: string, action?: { label: string; run: () => void }) {
  document.querySelector('.toast.withaction')?.remove();
  const el = h('div', { class: `toast${action ? ' withaction' : ''}`, role: 'status' }, h('span', null, message),
    action && h('button', { type: 'button', onclick: () => { el.remove(); action.run(); } }, action.label));
  document.body.append(el);
  setTimeout(() => el.remove(), action ? 8000 : 2200);
}

async function share(target: string, title: string) {
  const base = pretty(location.href.split('#')[0]);
  // the link carries both languages, so it opens as the sharer sees it: terms in the language
  // learned, descriptions and buttons in the interface language (applied on a first visit)
  const url = target ? `${base}#${linkTo(target)}&ui=${st.ui}` : base;
  if (navigator.share) {
    try {
      await navigator.share({ title: `${t('appTitle')}: ${title}`, url });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // the share sheet was closed
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast(t('linkCopied'));
  } catch {
    prompt(t('share'), url);
  }
}

const SHARE_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.7l6.8-4M8.6 13.3l6.8 4"/></svg>`;
const shareButton = (target: string, title: string) =>
  h('button', { type: 'button', class: 'icon share', 'aria-label': t('share'), title: t('share'), html: SHARE_ICON, onclick: () => share(target, title) });

function runSession(sess: Session, lesson: Lesson | null, test = false) {
  const bar = h('i', null);
  const body = h('div', { class: 'ex' });
  const foot = h('div', { class: 'foot' });
  const quit = () => {
    if (sess.asked !== 0 && !confirm(t('quitConfirm'))) return;
    track(`lesson-quit/${where()}`);
    finish();
    goHome();
  };
  const root = h('div', { class: 'screen session' },
    h('div', { class: 'topbar' }, h('button', { type: 'button', class: 'icon', 'aria-label': t('quit'), onclick: quit }, '✕'), h('div', { class: 'meter big' }, bar)),
    body, foot);

  let ex: Exercise | null = null;
  let options: HTMLButtonElement[] = [];
  // for the analytics: where in a lesson people give up, e.g. "lesson-quit/hull2/40/find"
  // (lesson, progress rounded to 10 %, the kind of question on screen)
  let over = false;
  const where = () => `${test ? 'test-' : ''}${lesson?.id ?? 'practice'}/${Math.round(sess.progress * 10) * 10}/${ex?.kind ?? 'none'}`;
  const onLeave = () => { if (!over && root.isConnected) { over = true; track(`lesson-left/${where()}`); } };
  window.addEventListener('pagehide', onLeave);
  const finish = () => { over = true; window.removeEventListener('pagehide', onLeave); };

  const advance = () => {
    bar.style.width = `${sess.progress * 100}%`;
    ex = sess.next();
    if (!ex) { finish(); return test && lesson ? testResults(sess, lesson) : results(sess, lesson); }
    render(ex);
  };

  const done = (e: Exercise, ok: boolean) => {
    // which kinds of question are hard, e.g. "answer-wrong/type/hull2"
    if (!ok && e.kind !== 'intro') track(`answer-wrong/${e.kind}/${lesson?.id ?? 'practice'}`);
    sess.answer(e, ok);
    advance();
  };

  /** Bottom panel after an answer: verdict, the right answer, Continue. */
  const verdict = (e: Exercise, result: 'ok' | 'close' | 'form' | 'bad', term?: TermId) => {
    foot.className = `foot ${result === 'bad' ? 'bad' : 'ok'}`;
    // A fully correct answer moves on by itself after a moment; anything the
    // learner should read (a mistake, a spelling note) waits for a tap.
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      if (gone) return;
      gone = true;
      clearTimeout(timer);
      if (root.isConnected) done(e, result !== 'bad');
    };
    const also = term ? (LEARN().terms[term].alt ?? []).slice(0, 2) : [];
    // after naming a highlighted part, its description says what it is for (it would have given the answer away before)
    // a sea fact is shown again after its question, right or wrong: reading it once more is how it sticks
    const explain = Boolean(term) && (result === 'bad' || e.kind === 'quiz' || (e.kind === 'pick' && !isActivity(term!)));
    // other names and a description are worth a moment longer on screen
    const wait = AUTO_NEXT_MS + (also.length ? 1000 : 0) + (explain && result === 'ok' ? 2000 : 0);
    const next = button(t('next'), go, result === 'ok' ? 'btn primary auto' : 'btn primary');
    next.style.setProperty('--auto', `${wait}ms`);
    if (result === 'ok') timer = setTimeout(go, wait);
    foot.replaceChildren(
      h('div', { class: 'fb' },
        h('strong', null, result === 'ok' ? `✓ ${t('correct')}` : result === 'close' ? `✓ ${t('almost')}` : result === 'form' ? `✓ ${t('otherForm')}` : `✗ ${t('wrong')}`),
        term && (result !== 'ok' || bilingual() || also.length > 0) && h('div', { class: 'ans' },
          result === 'bad' && h('span', null, `${t('answerIs')} `), h('b', null, e.kind === 'quiz' ? e.answer : termName(term)), e.kind !== 'quiz' && bilingual() && ` · ${termHint(term)}`),
        also.length > 0 && h('small', { class: 'also' }, `${t('alsoCalled')} ${also.join(', ')}`),
        explain && aboutTerm(term!, result === 'bad'),
        term && result === 'bad' && lightList(term)),
      next);
    next.focus();
  };

  /** Exercises answered with a single tap need no Check button. */
  const noButton = () => {
    foot.className = 'foot';
    foot.replaceChildren();
  };

  const checkButton = (onCheck: () => void, enabled = false) => {
    const b = button(t('check'), onCheck, 'btn primary', !enabled);
    foot.className = 'foot';
    foot.replaceChildren(b);
    return b;
  };

  /** Radio (single) or checkbox (multi) list of terms. */
  const choices = (ids: TermId[], multi: boolean, onChange: (sel: TermId[]) => void) => {
    const sel = new Set<TermId>();
    options = ids.map((id) => {
      const b = h('button', { type: 'button', class: 'opt', role: multi ? 'checkbox' : 'radio', 'aria-checked': 'false', 'data-id': id },
        h('span', { class: `mark ${multi ? 'box' : 'radio'}` }), h('span', null, termName(id)));
      b.addEventListener('click', () => {
        if (!multi) sel.clear();
        if (multi && sel.has(id)) sel.delete(id); else sel.add(id);
        for (const o of options) {
          const on = sel.has(o.dataset.id as TermId);
          o.classList.toggle('on', on);
          o.setAttribute('aria-checked', String(on));
        }
        onChange([...sel]);
      });
      return b;
    });
    const el = h('div', { class: 'opts', role: multi ? 'group' : 'radiogroup' }, options);
    const reveal = (correct: TermId[]) => {
      for (const o of options) {
        const id = o.dataset.id as TermId;
        o.disabled = true;
        if (correct.includes(id)) o.classList.add('ok');
        else if (sel.has(id)) o.classList.add('bad');
      }
    };
    return { el, reveal };
  };

  // in questions the cards of a card picture come in a new order each time,
  // so the answer is remembered by what is on the card, not by where it sits
  const quizScene = (term: TermId) => { const sc = SCENES[sceneOf(term)]; return sc.shuffled?.() ?? sc; };
  const picture = (term: TermId, highlighted: boolean, mix = true): SceneHandle =>
    sceneView(mix ? quizScene(term) : SCENES[sceneOf(term)], highlighted ? { highlight: [term], detail: term, pins: [{ id: term, state: 'target' }] } : {});

  function render(e: Exercise) {
    options = [];
    body.className = `ex ${e.kind}`;
    switch (e.kind) {
      case 'intro': {
        body.replaceChildren(isSituation(e.term) ? situationView(e.term, { mark: true }).el : picture(e.term, true, false).el, termCard(e.term, isFact(e.term) ? t('didYouKnow') : t('newTerm')));
        foot.className = 'foot';
        const b = button(t('gotIt'), () => done(e, true));
        foot.replaceChildren(b);
        b.focus();
        break;
      }
      case 'pick':
      case 'define': {
        // single choice: the answer is checked as soon as it is tapped
        const list = choices(e.options, false, (s) => {
          list.reveal([e.term]);
          verdict(e, s[0] === e.term ? 'ok' : 'bad', e.term);
        });
        const situation = isSituation(e.term);
        if (situation) list.el.classList.add('wide');
        const view = e.kind === 'pick' ? (situation ? situationView(e.term) : picture(e.term, true)) : null;
        const prompt = e.kind === 'pick'
          // activities are learned from the picture and the description together, so it is shown right away
          ? isActivity(e.term) ? [h('h2', null, t('qPickAction')), learnDesc(e.term)] : [h('h2', null, situation ? t('qRule') : t('qPick'))]
          : e.by === 'translation'
            ? [h('h2', null, t('qTranslate', { lang: LEARN().name })), h('div', { class: 'quote big' }, termHint(e.term))]
            : [h('h2', null, t('qDefine')), learnDesc(e.term)];
        // like every exercise: the picture, then the question, then the task and the answers
        body.replaceChildren(...(view ? [view.el] : []), ...prompt, list.el);
        noButton();
        break;
      }
      case 'quiz': {
        // the fact's card, its question, and three answers written out (not names of terms)
        let locked = false;
        const opts = e.options.map((text) => h('button', { type: 'button', class: 'opt', role: 'radio', 'aria-checked': 'false' },
          h('span', { class: 'mark radio' }), h('span', null, text)));
        opts.forEach((b, i) => b.addEventListener('click', () => {
          if (locked) return;
          locked = true;
          b.classList.add('on'); b.setAttribute('aria-checked', 'true');
          opts.forEach((o, j) => { o.disabled = true; if (e.options[j] === e.answer) o.classList.add('ok'); else if (o === b) o.classList.add('bad'); });
          verdict(e, e.options[i] === e.answer ? 'ok' : 'bad', e.term);
        }));
        options = opts;
        body.replaceChildren(picture(e.term, true, false).el, h('h2', null, LEARN().terms[e.term].q!), h('div', { class: 'opts wide', role: 'radiogroup' }, opts));
        noButton();
        break;
      }
      case 'find': {
        let locked = false;
        const view = sceneView(quizScene(e.term), {
          pins: e.pins.map((id) => ({ id })),
          onPin: (id) => {
            if (locked) return;
            locked = true;
            const ok = id === e.term;
            if (!ok) view.setPin(id, 'bad');
            view.setPin(e.term, 'ok');
            view.highlight([e.term]);
            view.detail(e.term);
            verdict(e, ok ? 'ok' : 'bad', e.term);
          },
        });
        // the picture, the word to find, then what to do with it
        // the description helps to remember what the thing is for, not only what it looks like
        const situation = isSituation(e.term);
        body.replaceChildren(view.el,
          h('div', { class: `quote big${situation ? ' rule' : ''}` }, termName(e.term),
            !situation && h('small', { class: 'finddesc' }, linkWords(LEARN().terms[e.term].desc.split('\n')[0], LEARN(), t('wordExplained')))),
          h('h2', null, situation ? t('qFindRule') : isActivity(e.term) ? t('qFindAction') : t('qFind')));
        noButton();
        break;
      }
      case 'type': {
        const input = h('input', { type: 'text', class: 'answer', placeholder: t('typeHere'), autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', lang: st.learn });
        const submit = (giveUp = false) => {
          const term = LEARN().terms[e.term];
          const r = giveUp ? 'wrong' : checkTyped(input.value, [term.name, ...(term.alt ?? []), ...(term.accept ?? [])]);
          input.disabled = true;
          input.classList.add(r === 'wrong' ? 'bad' : 'ok');
          verdict(e, r === 'exact' ? 'ok' : r === 'close' ? 'close' : r === 'form' ? 'form' : 'bad', e.term);
        };
        input.addEventListener('input', () => { check.disabled = !input.value.trim(); });
        // like every exercise: the picture, then the question, then the task and the answer
        const hints: HTMLElement[] = [];
        // activities: the description in the language learned, as in their other questions
        if (isActivity(e.term)) hints.push(learnDesc(e.term));
        if (bilingual()) hints.push(h('div', { class: 'quote' }, `${UI().name}: ${termHint(e.term)}`));
        else if (!isActivity(e.term)) hints.push(h('div', { class: 'quote' }, termDesc(e.term)));
        body.replaceChildren(picture(e.term, true).el, h('h2', null, isActivity(e.term) ? t('qTypeAction') : t('qType')),
          ...hints, input, button(t('skip'), () => submit(true), 'btn link'));
        const check = checkButton(() => submit());
        if (matchMedia('(pointer: fine)').matches) input.focus();
        break;
      }
      case 'giveway': {
        let locked = false;
        const answer = (c: 'a' | 'b' | 'both') => {
          if (locked) return;
          locked = true;
          both.disabled = true;
          view.reveal(c);
          const ok = c === givesWay(e.term);
          if (c === 'both') both.classList.add(ok ? 'ok' : 'bad');
          else if (givesWay(e.term) === 'both') both.classList.add('ok');
          verdict(e, ok ? 'ok' : 'bad', e.term);
        };
        const view = situationView(e.term, { onChoose: answer });
        const both = h('button', { type: 'button', class: 'opt both', onclick: () => answer('both') }, `⇄ ${t('both')}`);
        body.replaceChildren(view.el, h('h2', null, t('qGiveWay')), both);
        noButton();
        break;
      }
      case 'group': {
        let sel: TermId[] = [];
        const list = choices(e.options, true, (s) => { sel = s; check.disabled = !s.length; });
        body.replaceChildren(h('h2', null, explained(UI().groups[e.group])), h('p', { class: 'hint' }, `☑ ${t('selectAll')}`), list.el);
        const check = checkButton(() => {
          list.reveal(e.correct);
          const ok = sel.length === e.correct.length && e.correct.every((c) => sel.includes(c));
          verdict(e, ok ? 'ok' : 'bad');
        });
        break;
      }
    }
    window.scrollTo(0, 0);
  }

  show(root, (e) => {
    const main = foot.querySelector<HTMLButtonElement>('.btn.primary');
    if (e.key === 'Enter' && main && !main.disabled) {
      e.preventDefault();
      main.click();
    } else if (/^[1-9]$/.test(e.key) && !(e.target instanceof HTMLInputElement)) {
      options[Number(e.key) - 1]?.click();
    }
  }, lessonTitle(lesson, test), { type: test ? 'test' : lesson ? 'lesson' : 'practice', lesson });
  advance();
}

function testResults(sess: Session, lesson: Lesson) {
  const passed = sess.mistakes <= allowedMistakes(sess.total);
  track(`test-${passed ? 'passed' : 'failed'}/${lesson.id}`);
  if (passed) {
    recordTest(st, sess.items);
    return results(sess, lesson, true);
  }
  const acc = Math.round((sess.right / sess.asked) * 100);
  const primary = button(t('startLesson'), () => startLesson(lesson));
  show(h('div', { class: 'screen results' },
    h('div', { class: 'trophy' }, '🧭'),
    h('h1', null, t('testFailed')),
    h('p', { class: 'hint' }, t('testFailedDesc')),
    h('div', { class: 'stats' },
      h('div', null, h('b', null, `🎯 ${acc}%`), h('small', null, t('accuracy')))),
    h('ul', { class: 'review' }, sess.items.map((it) =>
      h('li', null, h('span', { class: it.mistakes ? 'miss' : 'hit' }, it.mistakes ? '✗' : '✓'),
        h('b', null, termName(it.term)), bilingual() && h('span', null, termHint(it.term))))),
    h('div', { class: 'foot' }, primary, button(t('backHome'), goHome, 'btn ghost'))),
  (e) => { if (e.key === 'Enter') primary.click(); }, lessonTitle(lesson, true), { type: 'test-failed', lesson });
  primary.focus();
}

function results(sess: Session, lesson: Lesson | null, test = false) {
  // a passed test has already been stored by testResults
  const xp = test ? sess.items.reduce((n, it) => n + (it.mistakes ? 8 : 12), 0) : recordSession(st, sess.items);
  if (!test) track(lesson ? `lesson-done/${lesson.id}` : 'practice-done');
  const unlocked = lesson ? unlockNext(st, lesson.topic) : null;
  const rankUp = levelOf(st.xp).i > levelOf(st.xp - xp).i ? levelOf(st.xp).i : null;
  const goalNow = todayXp(st) >= goalOf(st) && todayXp(st) - xp < goalOf(st);
  const p = progressOf(st);
  const acc = sess.asked ? Math.round((sess.right / sess.asked) * 100) : 100;
  const nextUp = LESSONS.filter((l) => st.topics.includes(l.topic)).find((l) => lessonStars(p, l) === 0);
  const colors = ['#ff7a1a', '#0b6fb8', '#2e9e4f', '#ffd166', '#e4572e', '#ff2d87'];
  const confetti = h('div', { class: 'confetti', 'aria-hidden': 'true' },
    Array.from({ length: 36 }, (_, i) =>
      h('i', { style: `left:${(i * 37) % 100}%;background:${colors[i % colors.length]};animation-delay:${(i % 9) * 0.12}s;animation-duration:${2.2 + (i % 5) * 0.35}s` })));
  const primary = nextUp ? button(t('nextLesson'), () => startLesson(nextUp)) : button(t('backHome'), goHome);
  show(h('div', { class: 'screen results' },
    confetti,
    h('div', { class: 'trophy' }, lesson ? '🏆' : '🧭'),
    h('h1', null, test ? t('testPassed') : lesson ? t('lessonDone') : t('practiceDone')),
    lesson && h('div', { class: 'bigstars' }, stars(lessonStars(p, lesson))),
    rankUp !== null && h('div', { class: 'quote unlock rankup' }, h('span', { class: 'lvbadge' }, String(rankUp + 1)), t('lvlUp', { rank: lvlName(rankUp) })),
    goalNow && h('div', { class: 'quote unlock' }, `🎯 ${t('goalReached')}`),
    unlocked && h('div', { class: 'quote unlock' }, `🔓 ${t('topicUnlocked', { name: UI().topics[unlocked].name })}`),
    // every fourth finished lesson, a gentle reminder that support is possible
    supportEnabled() && lesson && LESSONS.filter((l) => lessonStars(p, l) > 0).length % 4 === 0 && supportCard(),
    h('div', { class: 'stats' },
      h('div', null, h('b', null, `⭐ +${xp}`), h('small', null, t('xpEarned'))),
      h('div', null, h('b', null, `🎯 ${acc}%`), h('small', null, t('accuracy'))),
      h('div', null, h('b', null, `🔥 ${currentStreak(st)}`), h('small', null, t('streak')))),
    h('ul', { class: 'review' }, sess.items.map((it) =>
      h('li', null, h('span', { class: it.mistakes ? 'miss' : 'hit' }, it.mistakes ? '↻' : '✓'),
        h('b', null, termName(it.term)), bilingual() && h('span', null, termHint(it.term)),
        stars(Math.min(3, boxOf(p, it.term)))))),
    h('div', { class: 'foot' }, primary, nextUp && button(t('backHome'), goHome, 'btn ghost'))),
  (e) => { if (e.key === 'Enter') primary.click(); }, lessonTitle(lesson, test),
  { type: lesson ? (test ? 'test-passed' : 'lesson-done') : 'practice-done', lesson });
  primary.focus();
}

// ---- updates -------------------------------------------------------------------
// An installed app can stay open in the background for days. It checks now and
// then whether a newer version has been published and, if so, reloads itself at
// a safe moment: never during a lesson, only when a menu or picture is on screen.
const UPDATE_TRY = 'saillingo.updateTry';
const UPDATED_FROM = 'saillingo.updatedFrom';
let newVersion = '';

async function checkForUpdate() {
  if (!location.protocol.startsWith('http') || __VERSION__ === 'dev') return;
  try {
    const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const { version } = (await res.json()) as { version?: string };
    if (!version || version === __VERSION__ || Number(version) < Number(__VERSION__)) return;
    // if reloading did not bring the new version (e.g. a slow cache), do not try again for a while
    const [tried, at] = (sessionStorage.getItem(UPDATE_TRY) ?? '').split('|');
    if (tried === version && Date.now() - Number(at) < 10 * 60_000) return;
    newVersion = version;
    applyUpdateWhenSafe();
  } catch {
    /* offline: try again later */
  }
}

function applyUpdateWhenSafe() {
  if (!newVersion || app.querySelector('.session, .results, .live.game, .live.bigscreen')) return;
  try {
    sessionStorage.setItem(UPDATE_TRY, `${newVersion}|${Date.now()}`);
    sessionStorage.setItem(UPDATED_FROM, __VERSION__);
  } catch {
    /* private mode: reload anyway */
  }
  newVersion = '';
  const sw = 'serviceWorker' in navigator ? navigator.serviceWorker.getRegistration() : Promise.resolve(undefined);
  sw.then((r) => r?.update()).catch(() => {}).finally(() => location.reload());
}

// progress brought from the old address (saillingo.com/#move=...)
{
  const xp = takeMoved(st, location.hash, (l) => l in LANGS);
  if (xp !== null) {
    history.replaceState(null, '', location.pathname + location.search);
    saveState(st);
    setTimeout(() => toast(t('moved', { xp: st.xp })), 300);
    track('moved');
  }
}
route();
initAnalytics();
// installs: Chrome and Edge report them; iPhone does not, so the first start from
// the home screen is counted too (an installed iPhone app starts with empty storage)
onInstalled(() => track('installed'));
if (isStandalone()) {
  track('app-open');
  try {
    if (!localStorage.getItem('saillingo.appOpened')) { localStorage.setItem('saillingo.appOpened', '1'); track('app-first-open'); }
  } catch { /* private mode */ }
}
try {
  const from = sessionStorage.getItem(UPDATED_FROM);
  sessionStorage.removeItem(UPDATED_FROM);
  if (from && from !== __VERSION__) toast(t('updated', { n: __VERSION__ }));
} catch {
  /* no session storage */
}
setTimeout(checkForUpdate, 5000);
setInterval(checkForUpdate, 30 * 60_000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
