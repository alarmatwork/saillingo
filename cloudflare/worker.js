// Cloudflare Worker: serves SailLingo at saillingo.com from GitHub Pages, so the
// old address (alarmatwork.github.io/saillingo) keeps working as it is, including
// apps already installed from it. www.saillingo.com and http:// are sent to https://saillingo.com.
const ORIGIN = 'https://alarmatwork.github.io/saillingo';
const HOME = 'saillingo.com';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    // always https://saillingo.com: the app's offline support and installing need https
    if (url.hostname !== HOME || url.protocol !== 'https:') {
      url.hostname = HOME;
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });

    // only the headers that matter for a static site; the conditional ones let the
    // app's service worker get a cheap "304 not modified" when nothing changed
    const headers = new Headers();
    for (const h of ['accept', 'accept-encoding', 'accept-language', 'if-none-match', 'if-modified-since', 'range']) {
      const v = request.headers.get(h);
      if (v) headers.set(h, v);
    }
    // never kept at Cloudflare: a new release must show up at once, as on GitHub
    const res = await fetch(ORIGIN + url.pathname + url.search, { method: request.method, headers, redirect: 'manual', cache: 'no-store' });

    const out = new Response(res.body, res);
    // GitHub's own redirects (e.g. a folder without its slash) point back to this address
    const loc = res.headers.get('location');
    if (loc) out.headers.set('location', loc.replace(ORIGIN, `https://${HOME}`));
    return out;
  },
};
