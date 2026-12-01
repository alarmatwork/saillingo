// Cloudflare Worker: serves SailLingo at saillingo.com from GitHub Pages, so the
// old address (alarmatwork.github.io/saillingo) keeps working as it is, including
// apps already installed from it. www.saillingo.com and http:// are sent to https://saillingo.com.
const ORIGIN = 'https://alarmatwork.github.io/saillingo';
const HOME = 'saillingo.com';

// Link previews (Facebook, Messenger, WhatsApp ...) in the language of the link:
// https://saillingo.com/?lang=en, or the short form ?en. The page itself has the
// Estonian ones; for another language they are swapped here before it is sent.
const PREVIEW = {
  en: {
    locale: 'en_GB',
    title: 'SailLingo – learn the language of sailing',
    desc: 'The boat and crew, knots, lights, sea marks and rules, with pictures and short exercises. Free, in Estonian, English, Finnish and Swedish. Party quiz on the big screen.',
    image: 'share-en.png?v=4',
    alt: 'SailLingo: learn the language of sailing. A picture of a sailing boat.',
  },
  fi: {
    locale: 'fi_FI',
    title: 'SailLingo – opi purjehduksen kieli',
    desc: 'Vene ja miehistö, solmut, valot, merimerkit ja säännöt kuvien ja lyhyiden harjoitusten avulla. Ilmainen, viroksi, englanniksi, suomeksi ja ruotsiksi. Tietovisa isolla näytöllä.',
    image: 'share-fi.png?v=4',
    alt: 'SailLingo: opi purjehduksen kieli. Kuva purjeveneestä.',
  },
  sv: {
    locale: 'sv_SE',
    title: 'SailLingo – lär dig seglingens språk',
    desc: 'Båten och besättningen, knopar, ljus, sjömärken och regler med bilder och korta övningar. Gratis, på svenska, engelska, finska och estniska. Frågesport på stor skärm.',
    image: 'share-sv.png?v=3',
    alt: 'SailLingo: lär dig seglingens språk. Bild av en segelbåt.',
  },
};

/** "en" from ?lang=en or ?en; null when the link names no other language */
function linkLang(url) {
  const named = url.searchParams.get('lang');
  if (named) return PREVIEW[named] ? named : null;
  for (const key of url.searchParams.keys()) if (PREVIEW[key]) return key;
  return null;
}

function localized(res, lang) {
  const p = PREVIEW[lang];
  const page = `https://${HOME}/?lang=${lang}`;
  const set = (value) => ({ element(el) { el.setAttribute('content', value); } });
  return new HTMLRewriter()
    .on('html', { element(el) { el.setAttribute('lang', lang); } })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', page); } })
    // og:url must be this address, or Facebook fetches the plain (Estonian) page instead
    .on('meta[property="og:url"]', set(page))
    .on('meta[property="og:title"]', set(p.title))
    .on('meta[name="twitter:title"]', set(p.title))
    .on('meta[property="og:description"]', set(p.desc))
    .on('meta[name="twitter:description"]', set(p.desc))
    .on('meta[property="og:image"]', set(`https://${HOME}/${p.image}`))
    .on('meta[name="twitter:image"]', set(`https://${HOME}/${p.image}`))
    .on('meta[property="og:image:alt"]', set(p.alt))
    .on('meta[property="og:locale"]', set(p.locale))
    .transform(res);
}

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

    const lang = linkLang(url);
    const html = res.status === 200 && (res.headers.get('content-type') ?? '').startsWith('text/html');
    const out = new Response((lang && html ? localized(res, lang) : res).body, res);
    // the same page in another language must not share the original's cache validators
    if (lang && html) { out.headers.delete('etag'); out.headers.delete('last-modified'); out.headers.delete('content-length'); }
    // GitHub's own redirects (e.g. a folder without its slash) point back to this address
    const loc = res.headers.get('location');
    if (loc) out.headers.set('location', loc.replace(ORIGIN, `https://${HOME}`));
    return out;
  },
};
