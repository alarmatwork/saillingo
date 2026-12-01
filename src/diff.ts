// A word-level difference between two short texts, for showing what a suggested fix changes.

export interface Part { text: string; op: 'same' | 'del' | 'ins' }

const words = (s: string) => s.split(/(\s+|[.,;:!?()·"”“])/).filter((x) => x !== '');

/** The parts of `a` and `b` in order: kept, removed (only in a) and added (only in b). */
export function diffWords(a: string, b: string): Part[] {
  const x = words(a), y = words(b);
  // longest common subsequence table, from the ends
  const L = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--)
      L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Part[] = [];
  const push = (text: string, op: Part['op']) => {
    const last = out[out.length - 1];
    if (last && last.op === op) last.text += text; else out.push({ text, op });
  };
  let i = 0, j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) { push(x[i], 'same'); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) push(x[i++], 'del');
    else push(y[j++], 'ins');
  }
  while (i < x.length) push(x[i++], 'del');
  while (j < y.length) push(y[j++], 'ins');
  return out;
}
