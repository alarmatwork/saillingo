<img src="assets/logo.svg" width="64" height="64" alt="">

# SailLingo

## ⛵ Play now: **[alarmatwork.github.io/saillingo](https://alarmatwork.github.io/saillingo/)**

Free, no sign-up, works on any phone or computer. On a phone, open the link and
choose **Add to Home Screen** to install it as an app that also works offline.

---

A free game for learning the language of sailing (boat parts, gear, wind and manoeuvres), in the
style of a language-learning app. It teaches a few terms at a time on a
picture and keeps drilling until you know them.

- Languages: **Estonian**, **English**, **Finnish** and **Swedish** (more can be added, see below).
  You choose the language you speak and the language whose terms you want to
  learn separately, so it works for learning the vocabulary in your own
  language as well as in a foreign one.
- 159 terms in sixteen topics. Basics: hull & rig, sails & lines, deck & gear,
  wind & points of sail, who gives way. Advanced: anchoring & harbour, spinnaker & rig details,
  fittings, safety equipment, navigation lights, lights at night, day shapes,
  night and day together, light characters, buoys (IALA A), signal flags. Topics can be switched on and off.
- Exercises: name the highlighted part, tap the part on the picture, pick the
  term for a description or translation, tick all that apply, type the term.
- Stars per lesson, XP, day streak, and a practice mode that brings terms
  back at growing intervals (spaced repetition).
- No server and no account: plain static files, progress is stored in the
  browser. Can be installed on a phone and used offline.
- Visits and lesson starts/completions are counted anonymously with
  [GoatCounter](https://www.goatcounter.com) (no cookies, no personal data).
  Set `GOATCOUNTER_CODE` in `src/analytics.ts` to your own code, or to `''`
  to switch counting off. Visits are sent to `GOATCOUNTER_ENDPOINT`
  (`stats.saillingo.com`, a CNAME to the GoatCounter site), and GoatCounter's
  script is served from this site as `public/stats.js` (count.v4.js, ISC licence).

## Run it

```sh
npm install
npm run dev      # http://localhost:5173, rebuilds on change
npm run build    # writes the finished site to dist/
npm run check    # type-check + tests + build
```

`dist/` is the whole game. Upload it to any static host (GitHub Pages,
Netlify, Cloudflare Pages, your own web space). Opening `dist/index.html`
straight from disk also works; only the offline install needs a real
`https://` address.

## Version and "What's new"

The version shown at the bottom of the game is the number of commits, and the
"What's new" page lists the commit subjects, newest first. So write commit
subjects as plain sentences a player would understand. To keep a commit out of
the list, start its subject with `Internal:` or put `[skip changelog]` in the
message.

## Messages to the developer

"Become a partner" and "Suggest adding it" (in the search) send a message that
is stored in Firestore (`messages`, see the rules below) and copied to a Google
Form, which emails a notification. The form and its field numbers are set in
`src/cloud/messages.ts`; the form must accept responses without a Google
sign-in (no file-upload questions, not restricted to an organisation).

## Optional sign-in (Firebase)

Without configuration the game has no accounts. To let players sign in (with
Google or a link sent by email) and keep their progress across devices:

1. Create a project at https://console.firebase.google.com (the free plan is enough).
2. Build -> Authentication -> Sign-in method: enable **Google**
   and **Email/Password** with **Email link (passwordless sign-in)**; the
   game offers these two. (Sign in with Apple is in the code but its button is
   hidden: it needs a paid Apple Developer membership for the Services ID and key.
   To bring it back, enable **Apple** here and restore the `withApple` button in
   `signInScreen` in `src/main.ts`.) Under
   Settings -> Authorized domains add the domain the game is served from
   (for example `alarmatwork.github.io`).
3. Build -> Firestore Database: create a database, then set these rules so
   every player can only read and write their own progress:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // the accounts that may open the statistics page (#admin); the page shows an account's id
       function isAdmin() {
         return request.auth != null && request.auth.uid in ['PUT-YOUR-USER-ID-HERE'];
       }

       match /users/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
         allow read: if isAdmin();
       }

       // settings of the statistics page (the GoatCounter API token)
       match /admin/{doc} {
         allow read, write: if isAdmin();
       }
       // partner enquiries, suggested terms and problem reports: anyone may send one,
       // only admins read them (on #admin) and remove them once dealt with
       match /messages/{id} {
         allow read: if isAdmin();
         allow delete: if false;
         // "Done" on the admin page only changes the status (new <-> done); the message itself stays
         allow update: if isAdmin()
           && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'doneAt'])
           && request.resource.data.status in ['new', 'done']
           && request.resource.data.doneAt is int;
         allow create: if request.resource.data.keys().hasOnly(['kind', 'text', 'name', 'contact', 'lang', 'at', 'url', 'context'])
           && request.resource.data.kind in ['partner', 'term', 'issue']
           && request.resource.data.get('url', '') is string && request.resource.data.get('url', '').size() <= 1000
           && request.resource.data.get('context', '') is string && request.resource.data.get('context', '').size() <= 2000
           && request.resource.data.text is string && request.resource.data.text.size() > 0 && request.resource.data.text.size() <= 1000
           && request.resource.data.get('name', '') is string && request.resource.data.get('name', '').size() <= 1000
           && request.resource.data.get('contact', '') is string && request.resource.data.get('contact', '').size() <= 1000
           && request.resource.data.lang is string && request.resource.data.lang.size() <= 5
           && request.resource.data.at is int;
       }

       // anonymous scores for "TOP x %": readable by everyone, each player (signed in or
       // anonymous) writes only their own XP, and removes it when signing in to an existing account
       match /scores/{uid} {
         allow read: if true;
         allow delete: if request.auth != null && request.auth.uid == uid;
         allow create, update: if request.auth != null && request.auth.uid == uid
           && request.resource.data.keys().hasOnly(['xp', 'updated', 'learn'])
           && request.resource.data.xp is int
           && request.resource.data.xp >= 0 && request.resource.data.xp < 1000000
           && (!('learn' in request.resource.data) || (request.resource.data.learn is string && request.resource.data.learn.size() <= 8));
       }

       // party quiz: anyone can watch a game; only its host changes it (the big
       // screen may only end a question early), and every player writes only
       // their own name and score (see "Party quiz" below)
       match /games/{code} {
         allow read: if true;
         allow create: if request.auth != null && request.resource.data.host == request.auth.uid
           && request.resource.data.questions.size() <= 40;
         allow update: if request.auth != null && (
           (resource.data.host == request.auth.uid && request.resource.data.host == request.auth.uid)
           // the big screen ends a question once everyone has answered: it may
           // only move the clock of a running game, by at most one question
           || (resource.data.status == 'run'
             && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['anchorQ', 'anchorAt'])
             && request.resource.data.anchorQ is int
             && request.resource.data.anchorQ >= resource.data.anchorQ
             && request.resource.data.anchorQ <= resource.data.anchorQ + 1
             && request.resource.data.anchorAt is number
             && request.resource.data.anchorAt > request.time.toMillis() - 40000
             && request.resource.data.anchorAt < request.time.toMillis() + 5000));
         match /players/{uid} {
           allow read: if true;
           allow write: if request.auth != null && request.auth.uid == uid
             && request.resource.data.name is string && request.resource.data.name.size() <= 16
             && request.resource.data.score is int
             && request.resource.data.score >= 0 && request.resource.data.score <= 40000;
         }
       }
     }
   }
   ```
4. Project settings -> Your apps -> add a Web app and paste its
   `firebaseConfig` object into `src/cloud/config.ts`.

### Statistics page

`#admin` shows sign-ups, active accounts, party games and (with a GoatCounter
API token) visits for a chosen period. Sign in, open the page, and it shows the
id of your account; put that id into `isAdmin()` in the rules above. Nobody
else can read the figures: the rules refuse the requests.

### Party quiz

The party quiz (one big screen, everyone answers on their phone) uses the same
Firebase project. It needs two things:

1. Build -> Authentication -> Sign-in method: enable **Anonymous**. Every
   device in a game signs in without a name or an email, only to get an id, so
   the rules above can tell the host and the players apart.
2. The `games` rules above.

Then set `LIVE_ON_HOME` in `src/cloud/config.ts` to `true` to show its button
on the home page. To try the game without any server, open the page with
`?mocklive` in the address: games then work between tabs of one browser.

A game is one small document (`games/<6-digit code>`) plus one per player. The
game runs on a shared clock: the document says when a question started and
every device works out the rest, so very little is read or written.

Progress is always kept in the browser first; signing in adds a copy in
Firestore (`users/<id>`) that is merged with the device's progress, keeping
the better result for every term. The Firebase code is a separate file
(`sync.js`) that is only downloaded when a player signs in or has earned XP.

Every player with XP gets an anonymous score (`scores/<id>`: XP and the language whose terms they learn) for the
"TOP x %" tile. Players who have not signed in get an anonymous Firebase id
for it (the **Anonymous** sign-in method, as for the party quiz); signing in
later turns that id into the account, so the score carries on. If the player
signs in to an account that already exists, the anonymous score is deleted,
so nobody is counted twice. A score whose browser data was cleared stays behind. `scripts/backfill-scores.mjs` creates these scores for
all existing accounts at once (needs a service-account key; see the script).

## Own address (saillingo.com)

The app is published on GitHub Pages (`alarmatwork.github.io/saillingo`), and
`cloudflare/worker.js` serves the same files at `saillingo.com`. GitHub's own
custom-domain setting is not used, because it redirects the old address: players
would lose the progress saved in their browser there, and apps installed from it
would stop updating. With the Worker, both addresses work and update together.

1. Add `saillingo.com` to Cloudflare (free plan) and set the nameservers it shows at the registrar.
2. Workers & Pages -> Create -> Worker named `saillingo`, paste `cloudflare/worker.js`, deploy
   (or `npx wrangler deploy` in `cloudflare/`).
3. The Worker's Settings -> Domains & Routes -> add custom domains `saillingo.com` and `www.saillingo.com`.
4. Firebase -> Authentication -> Settings -> Authorized domains: add `saillingo.com`.
5. Set `MOVE_LIVE` in `src/move.ts` to `true`: the old address then offers to move to
   saillingo.com, carrying the progress in the link (installed apps are not asked).

Links in another language: `https://saillingo.com/?lang=en` (or the short `?en`, also `fi`)
open a first visit in that language, and the Worker swaps the link preview (title, text and
`share-en.png` / `share-fi.png`) so Facebook and others show it in that language. The
pictures are drawn by `scripts/share-image.mjs`. After changing `cloudflare/worker.js`,
paste it into the Worker in Cloudflare and deploy.

## Supporters and partners

Support links, partners, the thank-you list and partners' banners are set in
`src/support.ts`. A banner is shown on the home screen between its `from` and
`until` dates; put its image in `public/partners/`.

## Add a language

1. Copy `src/i18n/en.ts` to `src/i18n/<code>.ts` and translate the texts.
   For each term: `name` is what the learner should know, `alt` lists real synonyms (shown to the learner), `accept` lists other
   answers accepted when typing, `desc` is a one-sentence explanation that
   avoids using the name itself.
2. Register it in `src/i18n/index.ts`.

`npm run check` reports any text that is still missing.

## Add terms or pictures

- `src/data/model.ts` lists the terms, lessons, topics and the categories for
  "tick all that apply" questions.
- `src/scenes/*.ts` are the pictures (hand-written SVG). Every shape that
  belongs to a term carries the class `t-<termId>` so it can be highlighted,
  and `spots` gives the position of the term's tappable dot.
- `src/session.ts` is the drill engine, `src/store.ts` the saved progress,
  `src/main.ts` the screens.

## Sources for the Estonian terms

EKI Sõnaveeb purjetamise terminibaas, the Estonian translation of the Racing
Rules of Sailing 2025–2028 (Eesti Purjetamise Liit) and Tallinna Jahtklubi
teaching materials. The lights, day shapes and distress signals use the
wording of the COLREGs as published in Riigi Teataja (RT II 2005, 19, 64,
Estonian and English side by side); the pictures follow the Transport
Administration handbook "Abiks paadimehele". Corrections from
sailors are welcome.

## Knot drawings

Eight of the knot pictures are public domain drawings by Sawims (Dutch
Wikipedia), from Wikimedia Commons; the files and their links are in
`assets/knots`. `npm run knots` turns them into `src/scenes/knotArt.ts`.
The bowline, rolling hitch and cleat hitch are drawn in `src/scenes/knots.ts`.

The special-sail pictures are drawings by MesserWoland from Wikimedia Commons,
licensed CC BY-SA 3.0; the gennaker is our adaptation of his spinnaker
drawing, under the same licence. Files and links are in `assets/sails`.

## Sources for the Finnish terms

Translated from English and checked against: the Finnish text of the COLREGs
(SopS 30/1977 on Finlex) for lights, day shapes and the steering rules;
Traficom's chart legend and light list (Loistokirja) for light characters and
marks; the Purjehduksen sanakirja and course material from SPV and Finnish
sailing clubs for the parts of the boat and sailing terms.

## Sources for the Swedish terms

Every Swedish term was checked against at least two independent Swedish sources
where they exist: Transportstyrelsen's sea traffic rules (TSFS 2009:44, the Swedish
COLREGs) and sea-mark rules for lights, day shapes, marks and the steering rules;
Swedish Wikipedia; sailing schools' and Scouterna's glossaries; Svensk Segling,
SXK and Båtunionen material; and Swedish chandlers (Watski, Biltema, Hjertmans,
Seldén) for gear names. The sources of each term, and the few that still need a
Swedish sailor's check, are in `src/i18n/sources.ts`; `docs/terms.md` shows all
languages side by side (`node --experimental-strip-types scripts/terms-table.mjs`).

## Reviewing the texts

`https://SailLingo.com/#review` shows every text in all languages side by side (terms, descriptions,
topics, questions and the interface), each with a ✎ Fix button. Choose the languages to show and the
address follows, e.g. `#review=en,sv`, so a link can be sent to a reviewer for exactly those languages.
Suggested fixes are stored as messages (kind `term`, with a `FIX <lang>.<path>` note) and listed on the
admin page, where "Copy all fixes (JSON)" copies them for applying in one go.

