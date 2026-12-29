// In-memory stand-in for Supabase, served through request interception. No request leaves the machine.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Screenshots and files the checks write.
const OUT = path.join(__dirname, '.output');
fs.mkdirSync(OUT, { recursive: true });

const chrome = () => [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium-browser',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  .find((candidate) => candidate && fs.existsSync(candidate));
const UID = '00000000-0000-4000-8000-000000000001';
const APP = process.env.APP_URL || 'http://127.0.0.1:5198';
const STUB = process.env.SUPABASE_STUB || 'http://supabase.stub';
// supabase-js names its session after the first part of the host.
const SESSION_KEY = `sb-${new URL(STUB).hostname.split('.')[0]}-auth-token`;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };

function makeDb() { return { activities: [], saved: [], objects: new Map(), log: [], down: false, seq: 0 }; }

function handle(db, method, url, body) {
  const u = new URL(url), path = u.pathname;
  const eq = (name) => (u.searchParams.get(name) || '').replace(/^eq\./, '') || null;
  const json = (status, data) => ({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(data) });
  if (method === 'OPTIONS') return { status: 204, headers: cors };
  if (db.down) return json(503, { message: 'stub is down' });
  if (db.paused && path.startsWith('/rest/')) return json(503, { message: 'project paused' });
  db.log.push(`${method} ${path}${u.search}`);
  if (path.startsWith('/rest/v1/sidequest_activities')) {
    const id = eq('id');
    if (method === 'GET') return json(200, db.activities.filter((r) => !id || r.id === id));
    if (method === 'POST') {
      const rows = [].concat(JSON.parse(body));
      if (rows.some((r) => db.activities.some((a) => a.id === r.id))) return json(409, { code: '23505', message: 'duplicate key value' });
      const made = rows.map((r) => ({ id: r.id || `srv-${++db.seq}`, visited_at: null, photo_paths: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...r }));
      db.activities.push(...made);
      return json(201, made);
    }
    if (method === 'PATCH') {
      const hit = db.activities.filter((r) => r.id === id);
      hit.forEach((r) => Object.assign(r, JSON.parse(body)));
      return json(200, hit);
    }
  }
  if (path === '/auth/v1/otp') return json(200, {});
  const user = { id: UID, email: 'demo@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
  if (path === '/auth/v1/user' && method === 'PUT') { db.password = JSON.parse(body).password; return json(200, user); }
  if (path === '/auth/v1/token' && u.searchParams.get('grant_type') === 'password') {
    if (!db.password || JSON.parse(body).password !== db.password) return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return json(200, { access_token: 'stub-access', refresh_token: 'stub-refresh', token_type: 'bearer', expires_in: 360000, expires_at: Math.floor(Date.now() / 1000) + 360000, user });
  }
  if (path === '/rest/v1/app_feedback' && method === 'POST') {
    const row = JSON.parse(body);
    db.feedback = db.feedback || [];
    if (db.feedback.some((f) => f.id === row.id)) return json(409, { code: '23505', message: 'duplicate' });
    db.feedback.push(row);
    return json(201, []);
  }
  if (path === '/auth/v1/logout') return { status: 204, headers: cors };
  if (path.startsWith('/rest/v1/sidequest_activities') && method === 'DELETE') {
    const hit = db.activities.filter((r) => r.id === eq('id'));
    db.activities = db.activities.filter((r) => r.id !== eq('id'));
    return json(200, hit);
  }
  if (path.startsWith('/rest/v1/sidequest_visits')) {
    // Without db.visits this is a project of an older version, without the table.
    if (!db.visits) return json(404, { code: 'PGRST205', message: 'Could not find the table' });
    if (method === 'GET') return json(200, db.visits);
    if (method === 'POST') { const row = [].concat(JSON.parse(body))[0]; db.visits = [...db.visits.filter((r) => r.id !== row.id), row]; return json(201, [{ id: row.id }]); }
  }
  if (path.startsWith('/rest/v1/sidequest_saved')) {
    const id = eq('activity_id');
    if (method === 'GET') return json(200, db.saved.filter((r) => !id || r.activity_id === id));
    if (method === 'POST') { const rows = [].concat(JSON.parse(body)); db.saved.push(...rows); return json(201, rows); }
    if (method === 'DELETE') { db.saved = db.saved.filter((r) => r.activity_id !== id); return json(200, []); }
  }
  if (path.startsWith('/storage/v1/object/sign/sidequest-photos/')) {
    const key = decodeURIComponent(path.slice('/storage/v1/object/sign/sidequest-photos/'.length));
    if (!db.objects.has(key)) return json(400, { statusCode: '404', message: 'not found' });
    return json(200, { signedURL: `/object/signed/${key}` });
  }
  if (path.startsWith('/storage/v1/object/sign/sidequest-photos')) {
    const { paths } = JSON.parse(body);
    return json(200, paths.map((p) => ({ path: p, signedURL: `/object/signed/${p}`, error: db.objects.has(p) ? null : 'missing' })));
  }
  if (path.startsWith('/storage/v1/object/signed/')) return { status: 200, headers: cors, contentType: 'image/jpeg', body: Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64') };
  if (path.startsWith('/storage/v1/object/sidequest-photos/') && method === 'POST') {
    const key = decodeURIComponent(path.slice('/storage/v1/object/sidequest-photos/'.length));
    if (db.rejectUpload && db.rejectUpload.test(key)) return json(400, { statusCode: '415', error: 'invalid_mime_type', message: 'mime type image/png is not supported' });
    if (db.objects.has(key)) return json(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
    db.objects.set(key, true);
    return json(200, { Key: `sidequest-photos/${key}` });
  }
  if (path === '/storage/v1/object/list/sidequest-photos') {
    const { prefix, search } = JSON.parse(body);
    return json(200, [...db.objects.keys()].filter((k) => k.startsWith(prefix + '/') && k.includes(search || '')).map((k) => ({ name: k.slice(prefix.length + 1) })));
  }
  if (path === '/storage/v1/object/sidequest-photos' && method === 'DELETE') {
    if (db.failDelete) return json(403, { statusCode: '403', error: 'Unauthorized', message: 'delete refused by stub' });
    const { prefixes } = JSON.parse(body);
    const hit = prefixes.filter((k) => db.objects.delete(k));
    return json(200, hit.map((name) => ({ name })));
  }
  return json(404, { message: 'stub: unknown route ' + path });
}

async function device(db, { signedIn = true, approved = true, storage = {}, external } = {}) {
  // Tests run as an install from before 0.7.0: the Amsterdam list is there and the welcome is skipped.
  storage = { 'sq-starter': true, 'sq-welcomed': true, ...storage };
  const browser = await puppeteer.launch({ executablePath: chrome(), headless: true, args: process.env.CI ? ['--no-sandbox'] : [], userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'sq-e2e-')) });
  const page = await browser.newPage();
  await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.setRequestInterception(true);
  page.on('request', (q) => {
    const url = q.url();
    if (url.startsWith('https://api.open-meteo.com')) return q.respond({ status: 200, contentType: 'application/json', headers: cors, body: '{"current":{"temperature_2m":12,"weather_code":2}}' });
    if (url.startsWith(STUB)) return q.respond(handle(db, q.method(), url, q.postData()));
    const answer = external && external(url);
    if (answer) return q.respond(answer);
    if (url.startsWith(APP) || url.startsWith('data:') || url.startsWith('blob:')) return q.continue();
    q.abort();
  });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.dialogs = []; page.answer = true;
  page.on('dialog', async (d) => { page.dialogs.push(d.message()); if (page.answer) await d.accept(); else await d.dismiss(); });
  // The app asks yes or no with a small card, not a browser dialog. This answers it the
  // same way: the text is kept in page.dialogs and page.answer says yes (true) or no.
  await page.exposeFunction('__sqAsk', (text) => { page.dialogs.push(text); return page.answer; });
  await page.evaluateOnNewDocument(() => {
    new MutationObserver(() => {
      const card = document.querySelector('.confirm-pop:not([data-seen])');
      if (!card) return;
      card.dataset.seen = '1';
      window.__sqAsk(card.textContent).then((yes) => { const buttons = card.querySelectorAll('.pop-actions button'); (yes ? buttons[buttons.length - 1] : buttons[0]).click(); });
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(APP + '/favicon.svg');
  // The memory feed is what most checks look at; the quiet list, the default, has its own check.
  const seed = { 'sq-logged-view': 'feed', ...storage };
  if (approved) seed['sq-sync-approved'] = { uid: UID, answer: 'yes' };
  if (signedIn) seed[SESSION_KEY] = { access_token: 'a.b.c', refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, user: { id: UID, email: 'demo@example.test', aud: 'authenticated', role: 'authenticated' } };
  await page.evaluate((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }, seed);
  await page.goto(APP, { waitUntil: 'networkidle0' });
  await sleep(1200);
  return { browser, page };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key);
const click = async (page, sel, text) => {
  await page.evaluate((sel, text) => { const el = [...document.querySelectorAll(sel)].find((e) => !text || e.textContent.includes(text)); if (!el) throw new Error('missing ' + sel + ' ' + text); el.click(); }, sel, text || null);
  await sleep(500);
};
const goTab = async (page, tab) => {
  await page.evaluate((t) => localStorage.setItem('sq-current-tab', JSON.stringify(t)), tab);
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(1200);
};
// Sorting a list is a tab of the filter.
const sortBy = async (page, value) => {
  await click(page, '.filter-button');
  await click(page, '#filter-tab-sort');
  await click(page, '.filter-panel [role=radio]', { recommended: await page.$eval('.filter-panel [role=radio]', (e) => e.textContent), az: 'A–Z', za: 'Z–A' }[value]);
  await click(page, '.pop-card .pop-actions .primary');
};
module.exports = { APP, STUB, SESSION_KEY, handle, chrome, OUT, UID, makeDb, device, sleep, get, click, goTab, sortBy };
