// Visit counting: cookie-free GoatCounter (https://www.goatcounter.com) and Google Tag Manager / Analytics.
// Leave the code empty and the game contacts no one.
// Set it to your GoatCounter site code, e.g. 'saillingo' for saillingo.goatcounter.com.
export const GOATCOUNTER_CODE = 'saillingo';
/** where visits are sent: GoatCounter under SailLingo's own domain (a CNAME to saillingo.goatcounter.com) */
export const GOATCOUNTER_ENDPOINT = 'https://stats.saillingo.com/count';
// Google Tag Manager container (Google Analytics is set up inside it). Empty = not loaded.
export const GTM_ID = 'GTM-TMDP7M57';

type DataLayer = Record<string, unknown>[];
const dataLayer = (): DataLayer | undefined => (window as { dataLayer?: DataLayer }).dataLayer;

interface GoatCounter {
  count?: (vars: { path: string; title?: string; event?: boolean }) => void;
}

/**
 * Devices of the admin are not counted (neither GoatCounter nor Google Analytics):
 * '1' = not counted, '0' = counted on purpose, missing = not decided yet. The admin
 * page sets it the first time it opens on a device.
 */
const NO_STATS = 'saillingo.noStats';
export function statsDecided(): boolean {
  try { return localStorage.getItem(NO_STATS) !== null; } catch { return false; }
}
export function statsOff(): boolean {
  try { return localStorage.getItem(NO_STATS) === '1'; } catch { return false; }
}
export function setStatsOff(off: boolean): void {
  try {
    localStorage.setItem(NO_STATS, off ? '1' : '0');
    // GoatCounter's own switch too, in case its script is already running on this page
    if (off) localStorage.setItem('skipgc', 't'); else localStorage.removeItem('skipgc');
  } catch {
    /* private mode: nothing to remember */
  }
}

/** Loads the counter script; it records one page view by itself. */
export function initAnalytics(): void {
  if (!location.protocol.startsWith('http') || statsOff()) return;
  if (GTM_ID) {
    const w = window as { dataLayer?: DataLayer };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const g = document.createElement('script');
    g.async = true;
    g.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.append(g);
  }
  if (!GOATCOUNTER_CODE) return;
  const s = document.createElement('script');
  s.async = true;
  // GoatCounter's own script (count.v4.js, ISC licence), served from this site, and
  // counting through SailLingo's own address: fewer tracker blockers stop it
  s.src = 'stats.js';
  s.dataset.goatcounter = GOATCOUNTER_ENDPOINT;
  s.onload = () => { const q = waiting.splice(0); q.forEach(track); };
  document.head.append(s);
}

/** actions recorded before the counter script has loaded */
const waiting: string[] = [];

/** Records something the player did, e.g. track('lesson-done/hull1'). Never throws. */
export function track(name: string): void {
  if (statsOff()) return;
  try {
    // also offered to Tag Manager as a custom event "saillingo_action". `ga_event` is a name
    // Google Analytics accepts (letters, digits, _), e.g. support_open, lesson_done, and
    // `action` the full detail, e.g. lesson-done/hull1
    const gaEvent = name.split('/')[0].toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40);
    dataLayer()?.push({ event: 'saillingo_action', action: name, ga_event: gaEvent });
  } catch {
    /* counting must never break the game */
  }
  try {
    const gc = (window as { goatcounter?: GoatCounter }).goatcounter;
    if (!gc?.count) { if (GOATCOUNTER_CODE && waiting.length < 20) waiting.push(name); return; }
    gc.count({ path: name, title: name, event: true });
  } catch {
    /* counting must never break the game */
  }
}

/**
 * A new screen inside the app (a lesson, an explore tab, the results): Google Analytics only counts the
 * first page of a visit by itself, so each later screen is sent as a page_view of its own. It goes
 * through the same Tag Manager event as track(), which forwards ga_event as the GA event name; GA
 * reads the page title (document.title, in the player's language) with it, and the screen's type,
 * topic and lesson in English from setContext.
 * GoatCounter is left out: it counts visits, and screens there would only be noise.
 */
export function pageView(title: string): void {
  if (statsOff()) return;
  try {
    dataLayer()?.push({ event: 'saillingo_action', action: `page-view/${title}`, ga_event: 'page_view' });
  } catch {
    /* counting must never break the game */
  }
}

/** what a screen is, for Google Analytics reports; see setContext */
export interface Context {
  /** the language the player reads the app in, e.g. "fi" */
  ui_language: string;
  /** the language of the terms learned, e.g. "et" */
  learn_language: string;
  /** lesson, test, practice, explore, lesson-done, test-passed, test-failed, practice-done, home, search … */
  screen_type: string;
  /** the topic's English name, or "(none)" */
  topic: string;
  /** the lesson's English name, "(mixed)" for a practice round, or "(none)" */
  lesson: string;
}
let contextSent = '';
/**
 * The player's languages and the screen they are on, for Google Analytics. Tag Manager keeps the
 * last values pushed, so every later event (and page view) can read them as Data Layer Variables
 * of the same names. Pushed only when something changed. The first call comes before Tag Manager
 * loads, so the first page view of a visit already has them.
 */
export function setContext(c: Context): void {
  const key = JSON.stringify(c);
  if (statsOff() || key === contextSent) return;
  contextSent = key;
  try {
    const w = window as { dataLayer?: DataLayer };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ ...c });
  } catch {
    /* counting must never break the game */
  }
}
