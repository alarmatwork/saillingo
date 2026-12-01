// SailLingo's own address (saillingo.com) next to the old one on GitHub Pages.
// Both serve the same files (see cloudflare/worker.js), but a browser keeps saved
// progress per address, so the old address offers to carry it over in the link:
// saillingo.com/#move=<progress>. Installed apps on the old address are left alone:
// they keep working and updating there.
import { cloudData, mergeCloud, type State } from './store.ts';

export const NEW_HOME = 'https://saillingo.com/';
/** set to true once saillingo.com serves the app (and is an authorized sign-in domain in Firebase) */
export const MOVE_LIVE = true;

/** this page was opened at the old github.io address */
export const onOldAddress = () => location.hostname.endsWith('github.io');

const encode = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

/** The new address, carrying this device's progress and languages. */
export function moveLink(st: State): string {
  return `${NEW_HOME}#move=${encode(JSON.stringify({ d: cloudData(st), ui: st.ui, learn: st.learn }))}`;
}

/**
 * Takes in progress brought from the old address, if the link has some: merged like a
 * synced account (the better result wins), so nothing already here is lost.
 * Returns the XP brought, or null when the link carried nothing.
 */
export function takeMoved(st: State, hash: string, isLang: (l: string) => boolean): number | null {
  const m = /(?:^#|&)move=([A-Za-z0-9_-]+)/.exec(hash);
  if (!m) return null;
  try {
    const { d, ui, learn } = JSON.parse(decode(m[1])) as { d?: unknown; ui?: unknown; learn?: unknown };
    const fresh = st.xp === 0 && Object.keys(st.progress).length === 0;
    mergeCloud(st, d);
    // a device that has nothing yet takes the languages too
    if (fresh && typeof ui === 'string' && isLang(ui)) st.ui = ui;
    if (fresh && typeof learn === 'string' && isLang(learn)) st.learn = learn;
    const xp = (d as { xp?: unknown } | null)?.xp;
    return typeof xp === 'number' ? xp : 0;
  } catch {
    return null;
  }
}
