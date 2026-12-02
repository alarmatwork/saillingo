// A human-readable report of suggested fixes, downloaded as a PDF from the admin's #fixes page.
// groupFixes() decides what goes in it; fixesPdf() (in pdf.js, loaded only when the admin asks
// for a report) lays it out.
import { fixState, type Fix } from './review.ts';

export interface ReportFix {
  f: Fix;
  /** the text in the app now, null when the place no longer exists */
  now: string | null;
  name: string;
  comment: string;
  status: string;
  at: number;
  /** what was done with the comment (src/fixOutcomes.ts) */
  outcome?: string;
}

export interface ReportItem {
  where: string;
  from: string;
  /** label + text pairs, e.g. ['Was', '…'], ['Proposed', '…'] */
  parts: { label: 'Was' | 'Text' | 'Proposed' | 'Comment' | 'Outcome' | 'Now in the app'; text: string }[];
  status: string;
}

export interface ReportGroup { title: string; items: ReportItem[] }

const GROUPS = [
  ['open', 'Not changed yet'],
  ['other', 'Changed differently'],
  ['applied', 'Applied'],
  ['gone', 'No longer in the app'],
  ['comment', 'Comments only, no change proposed'],
] as const;

/** "et.terms.bow.name" → "Estonian · terms · bow · name" */
function where(path: string, langs: Record<string, string>): string {
  const [lang, ...rest] = path.split('.');
  return [langs[lang] ?? lang, ...rest].join(' · ');
}

export const day = (t: number) => new Date(t).toISOString().slice(0, 10);

/** names in a name field: the name first, then the other names ("ahter · pära", or "ahter, pära" as reviewers write) */
const names = (s: string) => s.split(/[·,]/).map((n) => n.trim().replace(/\s+/g, ' ')).filter(Boolean);

/** The status line; for a name it says which other names (synonyms) the app now shows that it did not before. */
function statusOf(r: ReportFix, s: { state: string; label: string }): string {
  const label = s.label.replace(/^✓ /, '');
  if (!/\.name$/.test(r.f.path) || r.now === null) return label;
  const before = names(r.f.current).map((n) => n.toLowerCase());
  const added = names(r.now).slice(1).filter((n) => !before.includes(n.toLowerCase()));
  if (!added.length) return label;
  const what = `${added.length > 1 ? 'synonyms' : 'synonym'} added (shown and accepted): ${added.join(', ')}`;
  return s.state === 'applied' ? `applied, ${what}` : `${label}; ${what}`;
}

/** The fixes sorted into groups by what happened to them, oldest place first within a group. */
export function groupFixes(rows: ReportFix[], langs: Record<string, string>): ReportGroup[] {
  const sorted = rows.map((r) => {
    const s = fixState(r.f, r.now);
    const onlyComment = r.f.proposed.trim() === r.f.current.trim();
    return { ...r, onlyComment, s: onlyComment && s.state !== 'gone' ? { state: 'comment', label: '' } : s };
  });
  return GROUPS.flatMap(([k, title]) => {
    const group = sorted.filter((r) => r.s.state === k).sort((a, b) => a.f.path.localeCompare(b.f.path) || a.at - b.at);
    if (!group.length) return [];
    return [{
      title,
      items: group.map((r): ReportItem => {
        const parts: ReportItem['parts'] = [{ label: r.onlyComment ? 'Text' : 'Was', text: r.f.current }];
        if (!r.onlyComment) parts.push({ label: 'Proposed', text: r.f.proposed });
        if (r.comment.trim()) parts.push({ label: 'Comment', text: r.comment.trim() });
        if (r.outcome) parts.push({ label: 'Outcome', text: r.outcome });
        if (r.now !== null && r.now.trim() !== r.f.current.trim() && r.now.trim() !== r.f.proposed.trim()) parts.push({ label: 'Now in the app', text: r.now });
        return {
          where: where(r.f.path, langs),
          from: `From ${r.name || 'no name'}, ${day(r.at)}${r.status === 'done' ? ' · marked done' : ''}`,
          parts,
          status: r.onlyComment ? '' : statusOf(r, r.s),
        };
      }),
    }];
  });
}

/** Characters the PDF's built-in fonts can show (Windows-1252); others become "?" (emoji are dropped). */
export function pdfSafe(s: string): string {
  const extra = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  return s
    .replace(/\p{Extended_Pictographic}️?/gu, '')
    .replace(/[^\n\x20-\x7e\xa0-\xff]/g, (c) => (extra.includes(c) ? c : '?'));
}
