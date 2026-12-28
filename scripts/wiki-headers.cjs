// Draws the header of each wiki page, in the style of docs/assets/header-trail.svg:
//   node scripts/wiki-headers.cjs
const fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const { chrome } = require('../e2e/stub.cjs');

const root = path.join(__dirname, '..'), trail = fs.readFileSync(path.join(root, 'docs/assets/header-trail.svg'), 'utf8');
const font = trail.match(/<style>.*?<\/style>/s)[0];
const pin = trail.slice(trail.indexOf('<defs><clipPath id="pin">'), trail.lastIndexOf('</g>\n<text'));
const tree = (x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})"><rect x="-5" y="-26" width="10" height="28" fill="#7a5230"/><ellipse cy="-66" rx="34" ry="46" fill="#0a523b"/></g>`;

// What stands beside the trail, around 0,0 on the ground.
const pages = {
  using: ['Using the app', 'From an empty list to your first memory', '<path d="M-84 0L0-100L84 0Z" fill="#f4c542"/><path d="M0-100L84 0H30Z" fill="#d9a21f"/><path d="M-26 0L0-54L26 0Z" fill="#173f2c"/>'],
  features: ['Features', 'Everything it can do, screen by screen', '<path d="M0 0v-150" stroke="#7a5230" stroke-width="13" stroke-linecap="round"/><path d="M-20-146h92l22 20l-22 20h-92Z" fill="#fbfcf8"/><path d="M20-96h-92l-22 20l22 20h92Z" fill="#df5b32"/><path d="M4-126h52" stroke="#0c6045" stroke-width="7" stroke-linecap="round"/><path d="M-56-76h52" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'],
  troubleshooting: ['Troubleshooting', 'For the day it rains on your parade', '<path d="M0 0v-104" stroke="#7a5230" stroke-width="8" stroke-linecap="round"/><path d="M-86-84a86 78 0 0 1 172 0q-14-15-29 0q-14-15-28 0q-15-15-29 0q-14-15-29 0q-14-15-28 0q-15-15-29 0Z" fill="#df5b32"/><path d="M-29-84a29 78 0 0 1 58 0q-14-15-29 0q-15-15-29 0Z" fill="#f4c542"/><g fill="#fff"><circle cx="-64" cy="-196" r="25"/><circle cx="-28" cy="-212" r="34"/><circle cx="12" cy="-198" r="27"/><rect x="-86" y="-198" width="122" height="27" rx="13"/></g><path d="M-62-156l-7 15M-30-156l-7 15M4-156l-7 15" stroke="#4f9bb0" stroke-width="6" stroke-linecap="round"/>'],
  setup: ['Setup guide', 'A SideQuest of your own', '<path d="M-64 0v-66h128V0Z" fill="#fbfcf8"/><path d="M-82-62L0-126L82-62Z" fill="#df5b32"/><path d="M-16 0v-42h32V0Z" fill="#173f2c"/><rect x="30" y="-46" width="22" height="20" rx="3" fill="#f4c542"/><rect x="-52" y="-46" width="22" height="20" rx="3" fill="#f4c542"/><path d="M0-124v-48" stroke="#173f2c" stroke-width="6" stroke-linecap="round"/><path d="M3-170c17-10 30 9 50-2-5 8-5 16 0 24-20 11-33-9-50 2Z" fill="#0c6045"/>'],
  developer: ['Developer guide', 'How it is built, and how to change it', '<path d="M-78 0l14-52M78 0L64-52" stroke="#7a5230" stroke-width="10" stroke-linecap="round"/><rect x="-92" y="-62" width="184" height="14" rx="6" fill="#7a5230"/><rect x="-46" y="-132" width="92" height="62" rx="8" fill="#173f2c"/><path d="M-26-112l-11 11l11 11M26-112l11 11l-11 11M7-116l-14 30" fill="none" stroke="#c9f2d9" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="-60" y="-72" width="120" height="10" rx="5" fill="#fbfcf8"/>'],
};

const draw = ([title, line, beside]) => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="340" viewBox="0 0 1600 340">${font}<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#bfe3dc"/><stop offset="1" stop-color="#fdeccb"/></linearGradient><clipPath id="edge"><rect width="1600" height="340" rx="36"/></clipPath></defs><g clip-path="url(#edge)">
<rect width="1600" height="340" fill="url(#sky)"/>
<path d="M0 238C240 176 420 236 640 206S1040 166 1220 196S1480 146 1600 186V340H0Z" fill="#c5dcb9"/>
<path d="M0 282C300 226 520 280 760 246S1160 226 1300 246S1500 216 1600 236V340H0Z" fill="#aac79f"/>
<path d="M700 340C820 262 1040 250 1260 250S1520 256 1600 286V340Z" fill="#86a886"/>
<path d="M0 312C260 262 520 280 760 312S1000 340 1100 340H0Z" fill="#0c6045"/>
<path d="M560 340C760 306 960 332 1060 308S1000 274 1140 266S1340 270 1398 254L1412 260C1370 284 1270 280 1180 282S1150 316 1110 326S900 336 820 340Z" fill="#fbfcf8"/>
${tree(1546, 292, 0.9)}${tree(1258, 252, 0.4)}${tree(1290, 256, 0.5)}
<g transform="translate(1062 286)">${beside}</g>
<g transform="translate(1272 6) scale(.5)">${pin}</g>
<text x="84" y="146" font-size="100" font-family="Gel" font-weight="700" fill="#173f2c" letter-spacing="-2">${title}</text>
<text x="90" y="206" font-size="40" font-family="Gel" font-weight="700" fill="#df5b32">${line}</text></g></svg>`;

(async () => {
  const browser = await puppeteer.launch({ executablePath: chrome(), headless: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 340 });
    for (const [name, header] of Object.entries(pages)) {
      await page.setContent(`<style>*{margin:0}svg{display:block}</style>${draw(header)}`);
      await page.evaluate(() => document.fonts.ready);
      fs.writeFileSync(path.join(root, 'docs/wiki/images', `header-${name}.png`), await page.screenshot({ omitBackground: true }));
    }
  } finally { await browser.close(); }
})();
