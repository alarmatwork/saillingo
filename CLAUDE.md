# SailLingo – notes for Claude

## Keep the review page and the term table up to date

The review page (https://SailLingo.com/#review, `src/review.ts`) shows every text of the app in all
languages so reviewers can suggest fixes. Every time texts or content change, check it still covers them:

- **Changed or new texts in an existing place** (a term, description, topic, lesson, question, UI text,
  light, explained word): nothing to do, the page reads the language packs directly.
- **A new kind of text or a new field** in the language packs (`src/i18n/types.ts`), e.g. a new section
  next to `terms`/`topics`/`groups`, or a new field on a term: add it to `sections()` in `src/review.ts`,
  and to `textAt()` there so the fixes page (#fixes) can show its current text.
- **A new language**: nothing to do on the page (it lists `LANG_LIST`), but add its sources to
  `src/i18n/sources.ts` if the terms were checked.
- After any term change, regenerate the all-languages table:
  `node --experimental-strip-types scripts/terms-table.mjs` (writes `docs/terms.md`), and keep
  `src/i18n/sources.ts` in step for checked languages (status and sources of new or renamed terms).

## Applying reviewers' fixes

Fixes come from #fixes on the admin page as JSON (`path` like `sv.terms.bow.name`, `current`, `proposed`,
`comment`, `name`). Check each against sources before applying, show the owner the list of changes
(taken / adjusted with the reason / not done) before publishing, then publish.
