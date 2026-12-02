// A human-readable report of suggested fixes (Markdown), downloaded from the admin's #fixes page.
import { fixState, type Fix } from './review.ts';

export interface ReportFix {
  f: Fix;
  /** the text in the app now, null when the place no longer exists */
  now: string | null;
  name: string;
  comment: string;
  status: string;
  at: number;
}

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

const day = (t: number) => new Date(t).toISOString().slice(0, 10);
/** text as a quote block, keeping its line breaks */
const quote = (s: string) => s.split('\n').map((l) => `> ${l}`).join('\n');

export function fixesReport(rows: ReportFix[], opts: { filter: string; langs: Record<string, string>; now?: number }): string {
  const out = [
    '# SailLingo: suggested fixes',
    '',
    `${opts.filter} · ${rows.length} ${rows.length === 1 ? 'fix' : 'fixes'} · made ${day(opts.now ?? Date.now())}`,
  ];
  const sorted = rows.map((r) => {
    const s = fixState(r.f, r.now);
    const onlyComment = r.f.proposed.trim() === r.f.current.trim();
    return { ...r, onlyComment, s: onlyComment && s.state !== 'gone' ? { state: 'comment', label: '' } : s };
  });
  const summary = GROUPS.map(([k, label]) => [label, sorted.filter((r) => r.s.state === k).length] as const).filter(([, n]) => n);
  if (summary.length) out.push('', summary.map(([label, n]) => `${label}: ${n}`).join(' · '));
  for (const [k, label] of GROUPS) {
    const group = sorted.filter((r) => r.s.state === k).sort((a, b) => a.f.path.localeCompare(b.f.path) || a.at - b.at);
    if (!group.length) continue;
    out.push('', `## ${label} (${group.length})`);
    group.forEach((r, i) => {
      out.push('', `### ${i + 1}. ${where(r.f.path, opts.langs)}`, '',
        `From ${r.name || 'no name'}, ${day(r.at)}${r.status === 'done' ? ' · marked done' : ''}`);
      out.push('', r.onlyComment ? 'Text:' : 'Was:', quote(r.f.current));
      if (!r.onlyComment) out.push('', 'Proposed:', quote(r.f.proposed));
      if (r.comment.trim()) out.push('', 'Comment:', quote(r.comment.trim()));
      if (r.now !== null && r.now.trim() !== r.f.current.trim() && r.now.trim() !== r.f.proposed.trim()) out.push('', 'Now in the app:', quote(r.now));
      if (r.s.label) out.push('', `Status: ${r.s.label.replace(/^✓ /, '')}`);
    });
  }
  return `${out.join('\n')}\n`;
}
