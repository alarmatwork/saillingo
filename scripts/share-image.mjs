// Draws the link preview pictures for Facebook and others: public/share.png (Estonian)
// and share-en.png, share-fi.png (used by cloudflare/worker.js for ?lang=en / ?lang=fi).
// Needs puppeteer (not a project dependency):
//   npm i --no-save puppeteer && npm run build && node --experimental-strip-types scripts/share-image.mjs
import puppeteer from 'puppeteer';
import { readFileSync } from 'node:fs';
import { SCENES } from '../src/scenes/index.ts';

// the app's own styles, so the boat looks as in the app (run npm run build first)
const css = readFileSync(new URL('../dist/app.css', import.meta.url), 'utf8');
const sc = SCENES.profile;
const [w, hgt] = sc.size;
const LOGO = `<svg viewBox="0 0 64 64" width="104" height="104"><circle cx="32" cy="32" r="32" fill="#fff"/><path d="M33 10 V44 H13 Q24 30 33 10Z" fill="#0b6fb8"/><path d="M37 16 Q50 30 52 44 H37Z" fill="#ffb703"/><path d="M10 48 H54 L48 56 H16Z" fill="#0b6fb8"/></svg>`;

// flags drawn as SVG, so they look the same everywhere (emoji flags don't show on Windows)
const FLAG = {
  et: `<svg viewBox="0 0 33 21"><rect width="33" height="7" fill="#0072ce"/><rect y="7" width="33" height="7" fill="#000"/><rect y="14" width="33" height="7" fill="#fff"/></svg>`,
  en: `<svg viewBox="0 0 60 30"><clipPath id="t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#t)" stroke="#c8102e" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#c8102e" stroke-width="6"/></svg>`,
  sv: `<svg viewBox="0 0 16 10"><rect width="16" height="10" fill="#006aa7"/><rect x="5" width="2" height="10" fill="#fecc00"/><rect y="4" width="16" height="2" fill="#fecc00"/></svg>`,
  fi: `<svg viewBox="0 0 18 11"><rect width="18" height="11" fill="#fff"/><rect x="5" width="3" height="11" fill="#002f6c"/><rect y="4" width="18" height="3" fill="#002f6c"/></svg>`,
};
const LANGS = [['et', 'Eesti'], ['en', 'English'], ['fi', 'Suomi'], ['sv', 'Svenska']];
const flag = (code) => `<span style="display:inline-flex;width:44px;height:28px;border-radius:5px;overflow:hidden;box-shadow:0 0 0 2px #fff8">${FLAG[code].replace('<svg ', '<svg width="44" height="28" preserveAspectRatio="none" ')}</span>`;
const langs = LANGS.map(([c, n]) => `<span style="display:inline-flex;align-items:center;gap:12px">${flag(c)}${n}</span>`).join('');

const TEXT = {
  et: { file: 'share.png', title: 'Õpi purjetamise keelt', sub: 'Paat ja meeskond, sõlmed, tuled,<br>meremärgid ja reeglid', free: 'Tasuta', party: 'Seltskonnamäng' },
  en: { file: 'share-en.png', title: 'Learn the language of sailing', size: 40, sub: 'The boat and crew, knots, lights,<br>sea marks and rules', free: 'Free', party: 'Party quiz' },
  sv: { file: 'share-sv.png', title: 'Lär dig seglingens språk', sub: 'Båten och besättningen, knopar, ljus,<br>sjömärken och regler', free: 'Gratis', party: 'Frågesport' },
  fi: { file: 'share-fi.png', title: 'Opi purjehduksen kieli', sub: 'Vene ja miehistö, solmut, valot,<br>merimerkit ja säännöt', free: 'Ilmainen', party: 'Tietovisa' },
};
const page = (x) => `<style>${css}</style><body style="margin:0;width:1200px;height:630px;display:flex;align-items:center;font-family:system-ui,sans-serif;color:#fff;background:radial-gradient(circle at 15% 0%,#2b83c9,#0b4f8a 55%,#0a2f57)">
<div style="flex:1;padding:0 20px 0 70px">
  <div style="display:flex;align-items:center;gap:26px">${LOGO}<div style="font-size:92px;font-weight:900;letter-spacing:-2px;white-space:nowrap">SailLingo<span style="font-size:52px;font-weight:800;letter-spacing:0;opacity:.75">.com</span></div></div>
  <div style="font-size:${x.size ?? 46}px;font-weight:800;margin-top:30px;line-height:1.15;white-space:nowrap">${x.title}</div>
  <div style="font-size:30px;margin-top:12px;opacity:.92;line-height:1.3">${x.sub}</div>
  <div style="display:flex;gap:20px;margin-top:28px;font-size:24px;font-weight:700">${langs}</div>
  <div style="display:flex;gap:12px;margin-top:24px;font-size:25px;font-weight:700;flex-wrap:wrap">
    <span style="background:#ffd166;color:#12263a;border-radius:99px;padding:8px 20px">${x.free}</span>
    <span style="background:#ffffff26;border-radius:99px;padding:8px 20px">🎉 ${x.party}</span>
  </div>
</div>
<div style="width:470px;margin-right:60px;border-radius:28px;overflow:hidden;box-shadow:0 0 0 6px #fff5,0 20px 60px #0008;line-height:0;transform:rotate(2deg)">
  <svg class="scene" viewBox="0 0 ${w} ${hgt}" width="470" style="display:block">${sc.art}</svg></div></body>`;
const b = await puppeteer.launch({ args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: 1200, height: 630 });
for (const x of Object.values(TEXT)) {
  const out = new URL(`../public/${x.file}`, import.meta.url).pathname;
  await p.setContent(page(x)); await p.screenshot({ path: out });
  console.log('wrote', out);
}
await b.close();
