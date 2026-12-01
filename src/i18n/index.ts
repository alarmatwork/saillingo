import type { LanguagePack } from './types.ts';
import { en } from './en.ts';
import { et } from './et.ts';
import { fi } from './fi.ts';
import { sv } from './sv.ts';

/**
 * All available languages. To add one:
 *   1. copy en.ts to <code>.ts and translate every text,
 *   2. import it here and add it to this list.
 * Every language can be used both as "I speak" and as "I learn the terms in".
 */
export const LANGS: Record<string, LanguagePack> = Object.fromEntries([en, et, fi, sv].map((l) => [l.code, l]));
export const LANG_LIST: LanguagePack[] = Object.values(LANGS);
export const FALLBACK = en;

/** Best match for the browser's language, e.g. "et-EE" -> "et". */
export function detectLang(preferred: readonly string[]): string {
  for (const p of preferred) {
    const code = p.toLowerCase().split('-')[0];
    if (LANGS[code]) return code;
  }
  return FALLBACK.code;
}

/** The language a shared link asks for: ?lang=en, or the short form ?en. */
export function langFromLink(search: string): string | null {
  const q = new URLSearchParams(search);
  const named = q.get('lang');
  if (named) return LANGS[named] ? named : null;
  for (const key of q.keys()) if (LANGS[key]) return key;
  return null;
}
