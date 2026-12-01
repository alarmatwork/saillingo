// How SailLingo's own address is written for people: SailLingo.com, so the double L is easy to see.
// Domain names ignore case, so links written this way work exactly the same.

/** the same link with the host written as SailLingo.com */
export const pretty = (url: string) => url.replace(/^(https?:\/\/)saillingo\.com/i, '$1SailLingo.com');

/** a link to show as text: SailLingo.com/…, without https:// */
export const shown = (url: string) => pretty(url).replace(/^https?:\/\//, '');
