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

- **Read the comments too, not only `proposed`.** A fix whose `proposed` equals `current` is not "nothing
  to do": its comment often names synonyms, related terms, regional forms or facts worth adding (e.g. an
  accepted answer, an `alt` name, a `find` word, a sentence in a description, or an idea for a new
  topic). List what each comment suggests and what you'd take from it.
- **Always research before applying.** Check every proposed word, synonym and fact against known
  trusted sources, and cite them in the list for the owner:
  - Estonian: Sõnaveeb (EKI dictionaries, the sailing term base "Purjetamise terminibaas", ESTERM), the
    Mereviki of Veeteede Amet (now on web.archive.org), Estonian Wikipedia, and sailing-school material.
  - Finnish and Swedish: see `src/i18n/sources.ts` (Kielitoimisto, Traficom, Transportstyrelsen,
    Rikstermbanken, svenska.se, sailing federations); IATE for all languages.
  - A reviewer's word that no source has is not applied as the main name. At most it becomes an accepted
    answer or a search word, and the list says so.
  - Keep descriptions from giving the answer away (or its shown other names) in the "find" exercises.
- **Record what was done with each comment** in `src/fixOutcomes.ts` (fix id → "Taken: what and where" or
  "Not taken: why"). The #fixes page and its PDF report show it next to the comment, so reviewers can see
  that their remarks were used even when the change landed in another text or a new topic.

## Reporting changes to the owner

When you add or change something the owner can see, end the report with a direct link to it on the
live site. Prefer the overview, where everything can be checked at once:
- a topic or its terms: the explore page, e.g. `https://saillingo.com/#explore=emergency&learn=et`
  (a tab of a topic with several pictures: `&part=2`; one term: `&term=latitude`);
- other pages: `#support`, `#review`, `#fixes`, `#search=...`, `#changelog`.
Add a lesson link (`#lesson=emergency3&learn=et`) only when the change is in the exercises themselves.
Use Estonian (`learn=et`) unless the change is about another language.
