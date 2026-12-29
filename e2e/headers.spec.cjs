// The built app, served with the headers from vercel.json: nothing it needs is blocked.
process.env.APP_URL = 'http://127.0.0.1:5201';
process.env.SUPABASE_STUB = 'https://stub.supabase.co';
const assert = require('node:assert/strict');
const path = require('path');
const { build, serve } = require('./serve.cjs');
const { OUT, UID, makeDb, device, sleep, click, goTab } = require('./stub.cjs');

const dist = path.join(OUT, 'dist');
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const cors = { 'access-control-allow-origin': '*' };

(async () => {
  build(dist);
  const server = await serve(dist, 5201);
  const seen = [];
  const external = (url) => {
    seen.push(url);
    if (url.startsWith('https://tile.openstreetmap.org')) return { status: 200, contentType: 'image/png', headers: cors, body: PIXEL };
    if (url.startsWith('https://api.open-meteo.com')) return { status: 200, contentType: 'application/json', headers: cors, body: '{"current":{"temperature_2m":12,"weather_code":2}}' };
    if (url.startsWith('https://nominatim.openstreetmap.org')) return { status: 200, contentType: 'application/json', headers: cors, body: '[{"display_name":"Invented Lane, Sampleton","lat":"52.1","lon":"5.1"}]' };
    if (url.startsWith('https://photos.example.test')) return { status: 200, contentType: 'image/png', body: PIXEL };
    return null;
  };
  const db = makeDb();
  db.objects.set(`${UID}/a/one.jpg`, true);
  db.activities.push({ id: '11111111-1111-4111-8111-111111111111', owner_id: UID, name: 'Lantern walk', remark: 'idea', categories: ['Other'], locations: ['Utrecht'], notion_photo_urls: ['https://photos.example.test/cover.png'], visited_at: '2026-10-01', photo_paths: [`${UID}/a/one.jpg`], personal_note: 'nice', created_at: '2026-01-01' });
  let browser;
  try {
    const session = await device(db, { external, signedIn: true });
    browser = session.browser;
    const { page } = session;
    const violations = [];
    page.on('console', (message) => { if (/Content Security Policy/i.test(message.text())) violations.push(message.text()); });
    await goTab(page, 'saved');
    await sleep(1500);
    await goTab(page, 'home');
    await sleep(1500);
    await goTab(page, 'activity');
    await click(page, '.round-add');
    await page.type('input[name=name]', 'Lane visit');
    await page.type('textarea[name=locations]', 'Invented Lane 5');
    await click(page, 'button[value=complete]');
    await sleep(2500);
    await goTab(page, 'settings');
    await click(page, '.settings-row', 'Your account');
    await page.type('.form-sheet input[type=password]', 'lantern-walk');
    await click(page, '.form-sheet .primary');
    await sleep(800);
    assert.equal(db.password, 'lantern-walk', 'password chosen');
    await click(page, '.settings-row', 'Your account');
    await click(page, '.signout');
    await sleep(1000);
    assert.ok(db.log.some((l) => l === 'POST /auth/v1/logout?scope=local'), db.log.filter((l) => l.includes('logout')).join());
    console.log('ok disconnecting signs out this app only');
    await click(page, '.settings-row', 'Sign in');
    await page.type('.form-sheet input[type=email]', 'demo@example.test');
    await page.type('.form-sheet input[type=password]', 'wrong');
    await click(page, '.form-sheet .primary');
    await sleep(800);
    assert.match(await page.$eval('.form-sheet .warning', (e) => e.textContent), /belong together/);
    await page.$eval('.form-sheet input[type=password]', (e) => { e.value = ''; });
    await page.type('.form-sheet input[type=password]', 'lantern-walk');
    await page.screenshot({ path: path.join(OUT, 'sign-in.png') });
    await click(page, '.form-sheet .primary');
    await sleep(1500);
    await click(page, '.settings-row', 'Your account');
    await sleep(400);
    await page.screenshot({ path: path.join(OUT, 'account.png') });
    await click(page, '.signout');
    await sleep(1000);
    await click(page, '.settings-row', 'Sign in');
    // The email address is still filled in.
    await click(page, '.form-sheet .signout');
    await sleep(800);
    assert.ok(db.log.some((l) => l.startsWith('POST /auth/v1/otp')), 'sign-in link requested');
    console.log('ok a password signs in, a wrong one does not, and a link still can');
    await goTab(page, 'home');
    assert.match(await page.$eval('.home-weather', (e) => e.textContent), /12°/);
    for (const host of ['tile.openstreetmap.org', 'nominatim.openstreetmap.org', 'photos.example.test']) assert.ok(seen.some((u) => u.includes(host)), host);
    assert.ok(db.log.some((l) => l.includes('/object/sign/')), 'signed photo links requested');
    assert.deepEqual(violations, []);
    assert.deepEqual(page.errors, []);
    console.log('ok map, photos, weather, address lookup and sign-in work under the security headers');
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
