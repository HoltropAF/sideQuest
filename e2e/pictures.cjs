// Takes the pictures of the README and the wiki again, with invented ideas and visits:
//   node e2e/pictures.cjs            all of them
//   node e2e/pictures.cjs home filter   only these
// The database is the stand-in the checks use; only map squares come from the network.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const puppeteer = require('puppeteer-core');
const { APP, STUB, SESSION_KEY, UID, chrome, handle, makeDb, sleep } = require('./stub.cjs');

const root = path.join(__dirname, '..'), WIKI = 'docs/wiki/images/', README = 'docs/readme/';
const at = (label, latitude, longitude) => [{ label, address: `${label}, Amsterdam`, city: 'Amsterdam', latitude, longitude, kind: 'exact' }];
const idea = (id, kind, name, category, area, note, latitude, longitude, more = {}) => ({ id, kind, name, category, area, note, icon: '', recommended: true, tags: '', website: '', price: '', photo: '', locations: at(name, latitude, longitude), ...more });
const items = [
  idea('a1', 'activity', 'Paper lantern workshop', 'Workshops & tastings', 'Centrum', 'Fold one, light it, take it home.', 52.3702, 4.8952, { price: '€25', tags: 'Creative, Indoors', website: 'https://example.com' }),
  idea('a2', 'activity', 'Moonlight canal paddle', 'Active & adventure', 'West', 'Bring a warm jumper.', 52.3745, 4.8790),
  idea('a3', 'activity', 'Museum of Lost Umbrellas', 'Culture & museums', 'Oost', 'Best on a rainy day.', 52.3620, 4.9205),
  idea('a4', 'activity', 'Rooftop puzzle hunt', 'Games & challenges', 'Noord', 'Teams of two to six.', 52.3862, 4.9010),
  idea('a5', 'activity', 'Sock puppet theatre', 'Shows & nights out', 'Centrum', 'Audience joins in the second half.', 52.3668, 4.8880),
  idea('a6', 'activity', 'Glow-in-the-dark climbing', 'Active & adventure', 'Zuid', 'Chalk included.', 52.3530, 4.8925),
  idea('f1', 'food', 'The Humming Teapot', 'Tea room', 'Jordaan', 'Ginger scones.', 52.3748, 4.8838),
  idea('f2', 'food', 'Noodle Lighthouse', 'Restaurant', 'Noord', 'Window seats by the water.', 52.3805, 4.9080),
  idea('f3', 'food', 'Bread & Marbles', 'Bakery', 'De Pijp', 'Early for the cinnamon buns.', 52.3560, 4.8990),
  idea('f4', 'food', 'Cellar of Stars', 'Wine bar', 'Centrum', 'Ask for the small table.', 52.3722, 4.9015),
  { ...idea('d1', 'activity', 'Kite building on the beach', 'Active & adventure', '', '', 0, 0), locations: [], draft: true },
];
const visit = (id, itemId, date, rating, note, companions) => ({ id, itemId, date, rating, note, companions, wouldAgain: 'yes', photos: [], visitStatus: 'visited' });
const visits = [
  visit('v1', 'f1', '2026-12-20', 5, 'Three pots and a whole afternoon.', 'Sam'), visit('v2', 'a5', '2026-12-12', 4, 'My puppet got the lead role.', 'Sam, Noor'),
  visit('v3', 'f3', '2026-11-29', 5, 'Buns were still warm.', 'Noor'), visit('v4', 'a3', '2026-11-15', 4, 'It rained, of course.', 'Sam'),
  visit('v5', 'f4', '2026-10-24', 5, 'Small table, big evening.', 'Sam'), visit('v6', 'a6', '2026-10-10', 3, 'Harder than it looks.', 'Noor'), visit('v7', 'f1', '2026-09-19', 5, 'Back for the scones.', 'Sam'),
];
// The app gives every idea a UUID.
const uuid = (id) => `33333333-3333-4333-8333-3333333333${id.replace('a', '1').replace('f', '2').replace('d', '4')}`;
items.forEach((item) => { item.id = uuid(item.id); });
visits.forEach((entry) => { entry.itemId = uuid(entry.itemId); });
const base = { 'sq-starter': false, 'sq-welcomed': true, 'sq-items': items, 'sq-visits': visits, 'sq-saved': ['a1', 'f1', 'a4'].map(uuid), 'sq-priority': [uuid('a1')], 'sq-home-button': 'trail', 'sq-profile-name': 'Robin Example', 'sq-fun': { animations: false } };
const file = path.join(os.tmpdir(), 'sidequest-ideas-example.json');
const newIdeas = ['Kite flying at the lake', 'Midnight chess club', 'Teapot painting'].map((name, index) => ({ id: `22222222-2222-4222-8222-22222222222${index}`, kind: 'activity', name, category: ['Active & adventure', 'Games & challenges', 'Workshops & tastings'][index], area: 'Utrecht', note: '', draft: false }));

// One visit, opened wide: blokarting. It and the visit under it have a drawing as their photo.
const wind = { ...idea('a7', 'activity', 'Blokarting', 'Active & adventure', 'Beach', 'Sail across the beach in a small cart.', 0, 0), id: uuid('a7'), locations: [] };
const asset = (name, type) => `data:image/${type};base64,${fs.readFileSync(path.join(root, 'docs/assets', name)).toString('base64')}`;
const windy = { ...visit('v0', wind.id, '2026-09-12', 5, 'No doubt about it, this is A-MA-ZING! Lots of wind, so we went really fast.', ''), photos: [asset('blokart.svg', 'svg+xml')] };

// The last text in `tap` is what is tapped last. `marks` are the parts that get a numbered
// box in the wiki, as the text there refers to them; the README has the same picture without.
// Every picture in the wiki has the same size, 360 by 640 with 8 clear at both sides, so that they line up in rows. A
// `card` is shown by itself on a green ground, made smaller if it would not fit.
const nav = { home: 'home', activity: 'activity', food: 'food', memories: 'saved', settings: 'settings' };
const nav5 = [1, 2, 3, 4, 5].map((n) => `.bottom-nav button:nth-of-type(${n})`);
const photos = { 'sq-memories-part': 'visits', 'sq-items': [wind, ...items], 'sq-visits': [windy, ...visits.map((entry) => ({ ...entry, date: entry.date.replace('2026', '2025'), photos: entry.id === 'v1' ? [asset('teapot.svg', 'svg+xml')] : [] }))] };
const view = (name) => ({ tab: 'memories', storage: { ...photos, 'sq-logged-view': name }, scroll: 262 });
const colour = (accent, theme) => ({ tab: 'home', storage: { 'sq-accent': accent, 'sq-theme': theme }, wait: 3000 });
const settings = (page) => ({ 'sq-settings-page': page });
const pictures = {
  welcome: { storage: { 'sq-welcomed': false, 'sq-items': [], 'sq-visits': [] }, marks: ['.welcome-main', '=Make it your own', '=Try the demo first'] },
  home: { tab: 'home', to: [WIKI, README], marks: ['.map-search-capsule', '.home-weather', '.home-pick-main', '.home-another', '.home-go', '.home-add'] },
  'home-pick': { tab: 'home', marks: ['.home-pick-main', '.home-another', '.home-go', '.home-add'] },
  'tab-bar': { tab: 'home', marks: nav5 },
  map: { tab: 'home', type: ['.map-search-capsule input', 'o'] },
  'add-menu': { tab: 'home', tap: ['.home-add'], card: true },
  activities: { tab: 'activity', to: [WIKI, README], marks: ['.round-add', '.filter-button', '.list-tabs', '.item-card button[title*=riority]', '.item-card .heart'] },
  list: { tab: 'activity' },
  examples: { tab: 'activity', storage: { 'sq-items': [], 'sq-visits': [] }, tap: ['=Choose from example ideas'], card: true },
  'home-dice': { tab: 'home', tap: ['.home-another'], wait: 2500 },
  going: { tab: 'activity', tap: ['.card-main'] },
  'log-again': { tab: 'activity', tap: ['=Museum of Lost Umbrellas'] },
  'data-import': { tab: 'settings', storage: settings('data'), tap: ['=Restore or import'] },
  'map-filters': { tab: 'home', tap: ['.map-filter-trigger'], card: true },
  food: { tab: 'food' },
  badge: { tab: 'memories', storage: { 'sq-memories-part': 'badges' }, tap: ['=Neighbourhood hopper'], card: true },
  'badges-all': { tab: 'memories', storage: { 'sq-memories-part': 'badges' }, scroll: 560 },
  filter: { tab: 'activity', tap: ['.filter-button', '=Active & adventure'], marks: ['#filter-tab-what', '#filter-tab-where', '#filter-tab-sort', '=Show '], card: true },
  details: { tab: 'activity', tap: ['.card-main'], marks: ['.detail-more', '.round-actions', '.detail-actions .primary'], card: true },
  share: { tab: 'activity', tap: ['.card-main', '.detail-share'], wait: 1500, card: true },
  'add-photo': { tab: 'activity', tap: ['.card-main', '=Add a photo'], card: true },
  'add-activity': { tab: 'activity', tap: ['.round-add'], card: true },
  'log-visit': { tab: 'activity', tap: ['.card-main', '=Log visit'], marks: ['.date-choices', '.rating-choices'], card: true },
  'add-ai': { tab: 'settings', storage: settings('data'), tap: ['=Restore or import', '=Add ideas with AI'], card: true },
  import: { tab: 'settings', storage: settings('data'), tap: ['=Restore or import', '=Import ideas from a file'], upload: true, card: true },
  memories: { tab: 'memories', storage: { 'sq-memories-part': 'visits' }, marks: ['.memories-switch', '.filter-button', '.list-tabs', '.quiet-more'] },
  memory: { to: [README], ...view('feed'), scroll: '.memory-entry' },
  'view-feed': view('feed'),
  'view-timeline': view('timeline'),
  'view-scrapbook': view('scrapbook'),
  badges: { tab: 'memories', storage: { 'sq-memories-part': 'badges' }, to: [WIKI, README], marks: ['.level-card', '.near'] },
  settings: { tab: 'settings', storage: settings('general'), marks: ['.settings-tabs', '.settings-search'] },
  look: { as: 'settings', to: [README], tab: 'settings', storage: settings('look'), tap: ['=Home button'] },
  'settings-look': { tab: 'settings', storage: settings('look'), tap: ['=Home button'] },
  'settings-data': { tab: 'settings', storage: settings('data'), tap: ['=Keep a copy'] },
  'sign-in': { tab: 'settings', storage: settings('account'), tap: ['=Sync your list'], card: true },
  'first-sync': { signedIn: true, tab: 'activity', card: true },
  'sync-status': { signedIn: true, approved: true, tab: 'settings', storage: settings('account'), wait: 3500 },
  'colour-ocean': colour('ocean', 'light'),
  'colour-aurora': colour('aurora-dusk', 'dark'),
  'colour-solarized': colour('solarized', 'dark'),
};

async function take(browser, name) {
  const { as = name, to = [WIKI], tab, storage = {}, tap = [], type, upload, signedIn, approved, scroll, marks, card, wait = 600 } = pictures[name];
  const context = await browser.createBrowserContext(), page = await context.newPage();
  const early = !to.includes(README);
  const phone = { width: 360, height: 760, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  await page.setViewport(early ? { ...phone, height: card ? 760 : 640 } : phone);
  await page.setRequestInterception(true);
  const db = { ...makeDb(), visits: [] };
  page.on('request', (request) => {
    const url = request.url();
    if (url.startsWith('https://api.open-meteo.com')) return request.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"current":{"temperature_2m":14,"weather_code":2}}' });
    if (url.startsWith(STUB)) {
      const answer = handle(db, request.method(), url, request.postData());
      // The real database answers a single new idea with one row, not with a list.
      if (request.method() === 'POST' && url.includes('sidequest_activities')) answer.body = JSON.stringify([].concat(JSON.parse(answer.body))[0]);
      return request.respond(answer);
    }
    if (url.startsWith(APP) || /^(data|blob):/.test(url) || /^https:\/\/([abc]\.)?tile\.openstreetmap\.org\//.test(url)) return request.continue();
    return request.abort();
  });
  const seed = { ...base, ...storage, ...(tab ? { 'sq-current-tab': nav[tab] } : {}) };
  if (approved) seed['sq-sync-approved'] = { uid: UID, answer: 'yes' };
  if (signedIn) seed[SESSION_KEY] = { access_token: 'a.b.c', refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, user: { id: UID, email: 'robin@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } };
  await page.goto(APP + '/favicon.svg');
  await page.evaluate((values) => { for (const [key, value] of Object.entries(values)) localStorage.setItem(key, JSON.stringify(value)); }, seed);
  await page.goto(APP, { waitUntil: 'networkidle2' });
  // Nothing passing by: no snow, no badge that has just been earned.
  await page.addStyleTag({ content: 'canvas.fun-canvas,.toast-stack{display:none!important}' });
  await sleep(1800);
  for (const target of tap) {
    if (upload && target === tap.at(-1)) {
      const input = await page.evaluateHandle((text) => [...document.querySelectorAll('label')].find((label) => label.textContent.includes(text)).querySelector('input'), target.slice(1));
      await input.uploadFile(file);
    } else await page.evaluate((target) => {
      const element = target[0] === '=' ? [...document.querySelectorAll('button,summary,label,a')].filter((entry) => entry.checkVisibility() && entry.textContent.includes(target.slice(1))).at(-1) : [...document.querySelectorAll(target)].find((entry) => entry.checkVisibility());
      if (!element) throw new Error(`Nothing to tap: ${target}`);
      element.click();
    }, target);
    await sleep(700);
  }
  if (type) { await page.type(...type); await sleep(900); }
  if (scroll > 0) await page.evaluate((by) => window.scrollBy(0, by), scroll);
  else if (scroll) await page.$eval(scroll, (element) => window.scrollBy(0, element.getBoundingClientRect().top - 58));
  await page.evaluate(() => document.activeElement?.blur());
  await sleep(wait);
  if (to.includes(README)) fs.writeFileSync(path.join(root, README, `${as}.png`), await page.screenshot());
  if (to.includes(WIKI)) {
    if (!early) { await page.setViewport({ ...phone, height: 640 }); await sleep(900); }
    await page.evaluate((marks) => marks.forEach((target, index) => {
      const all = target[0] === '=' ? [...document.querySelectorAll('button,a')].filter((entry) => entry.textContent.includes(target.slice(1))) : [...document.querySelectorAll(target)];
      const element = all.find((entry) => entry.checkVisibility());
      if (!element) throw new Error(`Nothing to number: ${target}`);
      const { left, top, width, height } = element.getBoundingClientRect(), box = document.createElement('div');
      const x = Math.max(left - 4, 3), y = Math.max(top - 4, 3), right = Math.min(left + width + 4, innerWidth - 3), bar = element.closest('.bottom-nav,[role=dialog]') ? null : document.querySelector('.bottom-nav'), bottom = Math.min(top + height + 4, (bar ? bar.getBoundingClientRect().top : innerHeight) - 3);
      box.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box;left:${x}px;top:${y}px;width:${right - x}px;height:${bottom - y}px;border:2.5px solid #df5b32;border-radius:12px`;
      box.innerHTML = `<b style="position:absolute;left:${x < 10 ? -1 : -11}px;top:-11px;width:21px;height:21px;box-sizing:border-box;border:2px solid #fff;border-radius:50%;background:#df5b32;color:#fff;font:700 11px/17px Inter,Arial,sans-serif;text-align:center">${index + 1}</b>`;
      document.body.append(box);
    }), marks || []);
    const clip = await page.evaluate((card) => {
      if (!card) return { x: 0, y: scrollY, width: 360, height: 640 };
      const { left, top, right, bottom } = [...document.querySelectorAll('[role=dialog]')].filter((entry) => entry.checkVisibility()).at(-1).getBoundingClientRect();
      const x = Math.max(0, left), y = Math.max(0, top);
      return { x, y: y + scrollY, width: Math.min(360, right) - x, height: Math.min(innerHeight, bottom) - y };
    }, card);
    const shot = await page.screenshot({ clip, encoding: 'base64' }), frame = await context.newPage(), size = card ? Math.min(324 / clip.width, 600 / clip.height) : 1;
    await frame.setViewport({ width: 376, height: 640, deviceScaleFactor: 2 });
    await frame.setContent(`<style>*{margin:0;box-sizing:border-box}div{position:relative;width:360px;height:640px;margin:0 8px;display:grid;place-items:center;border-radius:22px;overflow:hidden;background:linear-gradient(166deg,#c1d4c7 0 38%,#d8e5da 38.1% 66%,#e9f0e8 66.1%)}img{width:${clip.width * size}px;height:${clip.height * size}px;${card ? 'border-radius:20px;box-shadow:0 10px 30px #173f2c40' : ''}}div:after{content:"";position:absolute;inset:0;border:1.5px solid #b9c8bd;border-radius:22px}</style><div><img src="data:image/png;base64,${shot}"></div>`);
    fs.writeFileSync(path.join(root, WIKI, `${as}.png`), await frame.screenshot({ omitBackground: true }));
  }
  await context.close();
  console.log(`ok ${name}`);
}

(async () => {
  const wanted = process.argv.slice(2), names = Object.keys(pictures).filter((name) => !wanted.length || wanted.includes(name));
  fs.writeFileSync(file, JSON.stringify({ app: 'SideQuest', type: 'ideas', version: 1, ideas: newIdeas }));
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', new URL(APP).port, '--strictPort'], { cwd: root, stdio: 'ignore', env: { ...process.env, VITE_SUPABASE_URL: STUB, VITE_SUPABASE_PUBLISHABLE_KEY: 'stub-key', SQ_OWNER_BUILD: '1' } });
  const browser = await puppeteer.launch({ executablePath: chrome(), headless: true, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'sq-pictures-')) });
  let failed = 0;
  try {
    for (let i = 0; i < 100; i++) { try { if ((await fetch(APP)).ok) break; } catch { await sleep(200); } }
    const next = async () => { for (let name; (name = names.shift());) await take(browser, name).catch((error) => { failed++; console.error(`FAIL ${name}: ${error.message}`); }); };
    await Promise.all([next(), next(), next()]);
  } finally { await browser.close(); server.kill(); fs.rmSync(file, { force: true }); }
  process.exit(failed ? 1 : 0);
})();
