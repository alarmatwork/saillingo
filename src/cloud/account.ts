// The game's side of optional sign-in: loads sync.js when needed, merges the
// saved progress with what is on this device, and uploads after every change.
import { cloudData, followProgress, mergeCloud, noProgress, saveState, setSaveListener, type State } from '../store.ts';
import { LANGS } from '../i18n/index.ts';
import { FIREBASE_CONFIG } from './config.ts';
import type { Cloud, CloudFactory, CloudUser, Provider } from './types.ts';

export type SyncStatus = 'off' | 'loading' | 'synced' | 'error';

export interface Account {
  /** false when no Firebase project is configured: hide everything about accounts */
  readonly available: boolean;
  user: CloudUser | null;
  status: SyncStatus;
  signIn(provider: Provider): Promise<void>;
  /** Emails a one-time sign-in link to the address. */
  sendEmailLink(email: string): Promise<void>;
  signOut(): Promise<void>;
  /** Proof of who is signed in (for the admin page's own requests); null when nobody is. */
  token(): Promise<string | null>;
  /** true when this player's XP is in the scores, signed in or anonymously */
  readonly scored: boolean;
}

/**
 * @param getState current game state (it can be replaced, e.g. by "reset progress")
 * @param changed  called when the account or the synced progress changed, to redraw
 * @param askEmail asks the player for their address when an emailed link is opened
 *                 in a browser that does not remember it
 */
export function createAccount(getState: () => State, changed: () => void, askEmail: () => string | null): Account {
  let cloud: Cloud | null = null;
  let loading: Promise<Cloud> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // A player who has not signed in still gets an anonymous id, so their XP counts
  // in "TOP x %"; signing in later turns that id into the account (sync-entry.ts).
  let anonUid: string | null = null;
  let anonXp = -1; // the XP last saved for the anonymous id
  let anonLearn = '';
  let anonStarting = false;

  const load = () =>
    (loading ??= new Promise<Cloud>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'sync.js';
      s.onload = () => {
        const make = (window as unknown as { __saillingoCloud?: CloudFactory }).__saillingoCloud;
        if (!make || !FIREBASE_CONFIG) return reject(new Error('sync.js did not load'));
        cloud = make(FIREBASE_CONFIG);
        cloud.onUser(onUser);
        resolve(cloud);
      };
      s.onerror = () => {
        loading = null; // offline: allow another try later
        reject(new Error('sync.js could not be loaded'));
      };
      document.head.append(s);
    }));

  /**
   * Brings this device and the account together: downloads what other devices
   * saved, merges it in, and uploads the result only if it differs. Uploading
   * without merging first would overwrite progress made on another device.
   */
  let lastSync = 0;
  const push = async () => {
    if (!cloud || !account.user) return;
    lastSync = Date.now();
    const uid = account.user.uid;
    const st = getState();
    try {
      const remote = await cloud.load(uid);
      mergeCloud(st, remote);
      saveState(st, true);
      // `created` is when the account was first saved (0 = before this was recorded); it is only used for statistics
      const created = remote ? Number((remote as { created?: unknown }).created) || 0 : Date.now();
      const data = { ...cloudData(st), created };
      const same = (a: unknown) => JSON.stringify({ ...(a as object), updated: 0 });
      if (!remote || same(remote) !== same(data)) await cloud.save(uid, data);
      st.xpBase = st.xp; // the account now has everything earned here
      saveState(st, true);
      account.status = 'synced';
    } catch {
      account.status = 'error';
    }
    // the score for "TOP x %" is a separate, optional extra: a failure here does not affect syncing
    await cloud.saveScore(uid, getState().xp, getState().learn).catch(() => {});
    changed();
  };

  const saveAnonScore = async () => {
    const xp = Math.round(getState().xp);
    const learn = getState().learn;
    if (!cloud || !anonUid || account.user || xp <= 0 || (xp === anonXp && learn === anonLearn)) return;
    try {
      await cloud.saveScore(anonUid, xp, learn);
      anonXp = xp;
      anonLearn = learn;
    } catch { /* offline: tried again after the next change */ }
  };

  /** Starts the anonymous score once the player has earned XP (and is not signed in). */
  const startAnon = () => {
    const st = getState();
    if (anonStarting || anonUid || account.user || st.account || st.xp <= 0) return;
    anonStarting = true;
    load()
      .then((c) => c.signInAnonymously())
      .catch(() => {})
      .finally(() => { anonStarting = false; });
  };

  async function onUser(user: CloudUser | null) {
    const st = getState();
    if (user?.anonymous) {
      anonUid = user.uid;
      account.user = null;
      account.status = 'off';
      await saveAnonScore();
      return changed();
    }
    anonUid = null;
    anonXp = -1;
    account.user = user;
    if (!user) {
      account.status = 'off';
      if (st.account) {
        delete st.account;
        saveState(st);
      }
      return changed();
    }
    account.status = 'loading';
    changed();
    try {
      const fresh = noProgress(st);
      mergeCloud(st, await cloud!.load(user.uid));
      // a fresh device starts in the phone's language: follow the account's progress instead
      if (fresh) followProgress(st, (lang) => lang in LANGS);
      st.account = { name: user.name };
      account.status = 'synced';
      saveState(st); // also triggers the upload of the merged result
    } catch {
      account.status = 'error';
    }
    changed();
  }

  const account: Account = {
    available: FIREBASE_CONFIG !== null,
    user: null,
    status: 'off',
    async signIn(provider) {
      await (await load()).signIn(provider);
    },
    async sendEmailLink(email) {
      // the link brings the player back to this page, without whatever lesson is open
      await (await load()).sendEmailLink(email, location.href.split(/[?#]/)[0]);
    },
    token: async () => (cloud && account.user ? cloud.token() : null),
    get scored() {
      return Boolean(account.user) || anonXp > 0;
    },
    async signOut() {
      // upload the latest progress first, so nothing done on this device is lost
      clearTimeout(timer);
      await push();
      await cloud?.signOut();
    },
  };

  if (account.available) {
    // upload shortly after every saved change, but not on every keystroke
    setSaveListener(() => {
      clearTimeout(timer);
      if (account.user) timer = setTimeout(push, 1500);
      else if (anonUid) timer = setTimeout(saveAnonScore, 5000);
      else startAnon();
    });
    // coming back to the app (e.g. a phone where it stayed open): pick up what was done elsewhere
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !account.user) return;
      clearTimeout(timer);
      void push();
    });
    // a browser window that stayed visible but was in the background (e.g. next to another window):
    // check again when it gets focus, at most once a minute, so the database is not read on every click
    window.addEventListener('focus', () => {
      if (!account.user || Date.now() - lastSync < 60_000) return;
      clearTimeout(timer);
      void push();
    });
    // An emailed sign-in link was opened: finish signing in, then tidy the address.
    if (/[?&]oobCode=/.test(location.search)) {
      load()
        .then((c) => c.completeEmailLink(location.href, askEmail))
        .then(() => history.replaceState(null, '', location.pathname + location.hash))
        .catch(() => { account.status = 'error'; changed(); });
    }
    // someone who signed in before: reconnect quietly (fails silently when offline)
    else if (getState().account) load().catch(() => {});
    // a player with XP but no account: their anonymous score, once the page has settled
    else setTimeout(startAnon, 4000);
  }
  return account;
}
