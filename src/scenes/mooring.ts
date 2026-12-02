// A yacht lying alongside a quay, seen from above, bow to the right, with her mooring lines:
// bow and stern lines along the quay, breast lines straight across, and the two springs that
// cross each other on their way to the quay.
import type { Scene } from './types.ts';

const HULL = 'M180 258 C300 246 470 244 560 262 C610 274 642 290 656 306 C642 322 610 338 560 350 C470 368 300 366 180 354 Z';
const DECK = 'M190 266 C300 256 466 254 554 270 C598 280 626 293 638 306 C626 319 598 332 554 342 C466 358 300 356 190 346 Z';

/** a mooring line: pale rope with a thin dark edge so it shows on the water and the quay */
const rope = (d: string) => `<path d="${d}" fill="none" stroke="#22364a" stroke-width="7.5" stroke-linecap="round" opacity=".55"/><path d="${d}" fill="none" stroke="#f3e2a9" stroke-width="4.5" stroke-linecap="round"/>`;
const bollard = (x: number) => `<g><circle cx="${x}" cy="182" r="12" fill="#3d4f5c" stroke="#22303a" stroke-width="2.5"/><circle cx="${x}" cy="182" r="6" fill="#22303a"/></g>`;
const cleat = (x: number, y: number) => `<rect x="${x - 9}" y="${y - 4}" width="18" height="8" rx="4" fill="#eef2f5" stroke="#33414d" stroke-width="2"/>`;

const ripples = [[90, 420], [300, 470], [520, 430], [700, 520], [180, 600], [430, 640], [640, 680], [740, 380]]
  .map(([x, y]) => `<path d="M${x} ${y} q10 -7 20 0 t20 0"/>`).join('');
const slabs = [120, 260, 400, 540, 680].map((x) => `<path d="M${x} 0 V194"/>`).join('');

const art = `
<rect width="800" height="740" fill="#8fd0ee"/>
<g fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".7">${ripples}</g>
<rect x="0" y="0" width="800" height="200" fill="#aab4be"/>
<g stroke="#8d99a6" stroke-width="2">${slabs}<path d="M0 70 H800 M0 140 H800"/></g>
<rect x="0" y="192" width="800" height="12" fill="#d0d8df" stroke="#5c6b7a" stroke-width="2"/>
${[40, 200, 380, 430, 610, 770].map(bollard).join('')}

<g transform="translate(0 80)">
<path d="${HULL}" fill="#fbfbf7" stroke="#22364a" stroke-width="3" stroke-linejoin="round"/>
<path d="${DECK}" fill="#dcb67a" stroke="#b08a52" stroke-width="1.5"/>
<rect x="196" y="276" width="96" height="60" rx="10" fill="#b9935c" stroke="#7a5a30" stroke-width="2.5"/>
<path d="M318 274 Q312 306 318 338 L480 334 Q492 306 480 278 Z" fill="#f4f6f8" stroke="#4c5d6e" stroke-width="2.5" stroke-linejoin="round"/>
<rect x="404" y="294" width="30" height="24" rx="5" fill="#cfe6f5" stroke="#4c5d6e" stroke-width="2"/>
<path d="M500 306 H246" stroke="#4c5d6e" stroke-width="7" stroke-linecap="round"/>
<circle cx="500" cy="306" r="10" fill="#a7b3bf" stroke="#4c5d6e" stroke-width="2.5"/>
<g fill="#ffffff" stroke="#1565c0" stroke-width="2.5">
  <rect x="290" y="234" width="34" height="13" rx="6.5"/><rect x="398" y="233" width="34" height="13" rx="6.5"/><rect x="500" y="238" width="34" height="13" rx="6.5"/></g>
${cleat(200, 266)}${cleat(270, 258)}${cleat(540, 266)}${cleat(610, 282)}
</g>

<g class="t-mstern">${rope('M200 346 Q120 300 40 182')}</g>
<g class="t-mbow">${rope('M610 362 Q700 320 770 182')}</g>
<g class="t-mbreast">${rope('M200 346 L200 182')}${rope('M610 362 L610 182')}</g>
<g class="t-mforespring">${rope('M540 346 Q470 290 380 182')}</g>
<g class="t-maftspring">${rope('M270 338 Q350 280 430 182')}</g>
`;

export const mooring: Scene = {
  id: 'mooring',
  size: [800, 740],
  art,
  spots: {
    mstern: [120, 282], mbow: [695, 296], mbreast: [610, 262], mforespring: [465, 277], maftspring: [350, 270],
  },
};
