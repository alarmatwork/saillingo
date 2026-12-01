// Built as its own file (dist/sync.js) so the Firebase SDK is only downloaded by
// players who sign in or have earned XP. It registers a factory the game calls with the config.
import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider, GoogleAuthProvider, OAuthProvider, getAuth, isSignInWithEmailLink, linkWithCredential,
  linkWithPopup, onAuthStateChanged, sendSignInLinkToEmail, signInAnonymously, signInWithCredential,
  signInWithEmailLink, signInWithPopup, signOut, type AuthCredential, type User,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, getFirestore, setDoc } from 'firebase/firestore/lite';
import type { CloudFactory, CloudUser } from './types.ts';

/** where the address is remembered between asking for the link and opening it */
const EMAIL_KEY = 'saillingo.signInEmail';

/** the account is already someone's: sign in to it instead of upgrading the anonymous one */
const taken = (e: unknown) => ['auth/credential-already-in-use', 'auth/email-already-in-use']
  .includes((e as { code?: string }).code ?? '');

const factory: CloudFactory = (config) => {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  // each player can only read and write their own document: users/<their id>
  const ref = (uid: string) => doc(db, 'users', uid);
  const scoreRef = (uid: string) => doc(db, 'scores', uid);
  let listener: ((u: CloudUser | null) => void) | null = null;
  const toUser = (u: User): CloudUser => ({
    uid: u.uid,
    anonymous: u.isAnonymous,
    name: u.displayName ?? u.providerData.find((p) => p.displayName)?.displayName ?? u.email ?? u.providerData.find((p) => p.email)?.email ?? '',
  });

  /**
   * Turns this device's anonymous player into a real account, keeping its id and
   * so its score. When the account already exists, the anonymous score is removed
   * (that player is already counted) and the existing account is signed in to.
   */
  async function upgrade(link: (u: User) => Promise<unknown>, existing: (e: unknown) => AuthCredential | null, plain: () => Promise<unknown>) {
    await auth.authStateReady();
    const u = auth.currentUser;
    if (!u?.isAnonymous) return void (await plain());
    try {
      await link(u);
      await u.reload();
      // linking keeps the same user, so Firebase reports no sign-in: tell the game
      listener?.(toUser(auth.currentUser ?? u));
    } catch (e) {
      const cred = taken(e) ? existing(e) : null;
      if (!cred) throw e;
      await deleteDoc(scoreRef(u.uid)).catch(() => {});
      await signInWithCredential(auth, cred);
    }
  }

  return {
    onUser(cb) {
      listener = cb;
      onAuthStateChanged(auth, (u) => cb(u ? toUser(u) : null));
    },
    async signInAnonymously() {
      await auth.authStateReady();
      if (!auth.currentUser) await signInAnonymously(auth);
    },
    async signIn(provider) {
      const p = provider === 'apple' ? new OAuthProvider('apple.com') : new GoogleAuthProvider();
      await upgrade(
        (u) => linkWithPopup(u, p),
        (e) => (provider === 'apple' ? OAuthProvider : GoogleAuthProvider).credentialFromError(e as never),
        () => signInWithPopup(auth, p),
      );
    },
    async sendEmailLink(email, returnTo) {
      await sendSignInLinkToEmail(auth, email, { url: returnTo, handleCodeInApp: true });
      localStorage.setItem(EMAIL_KEY, email);
    },
    async completeEmailLink(url, askEmail) {
      if (!isSignInWithEmailLink(auth, url)) return false;
      const email = localStorage.getItem(EMAIL_KEY) ?? askEmail();
      if (!email) return false;
      // a link can be used only once, so an account that already exists is signed in to
      // after the anonymous score is removed, without trying to link first
      await upgrade(
        (u) => linkWithCredential(u, EmailAuthProvider.credentialWithLink(email, url)),
        () => null,
        () => signInWithEmailLink(auth, email, url),
      ).catch(async (e) => {
        if (!taken(e)) throw e;
        const u = auth.currentUser;
        if (u?.isAnonymous) await deleteDoc(scoreRef(u.uid)).catch(() => {});
        await signInWithEmailLink(auth, email, url);
      });
      localStorage.removeItem(EMAIL_KEY);
      return true;
    },
    signOut: () => signOut(auth),
    token: async () => (await auth.currentUser?.getIdToken()) ?? null,
    load: async (uid) => (await getDoc(ref(uid))).data() ?? null,
    save: (uid, data) => setDoc(ref(uid), data),
    // with the language; if the published rules do not allow that field yet, without it
    saveScore: (uid, xp, learn) => setDoc(scoreRef(uid), { xp: Math.round(xp), updated: Date.now(), learn })
      .catch(() => setDoc(scoreRef(uid), { xp: Math.round(xp), updated: Date.now() })),
  };
};

(window as unknown as { __saillingoCloud: CloudFactory }).__saillingoCloud = factory;
