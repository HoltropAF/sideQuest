// An installed app with the old service worker and real-sized data moves to this build.
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const puppeteer = require('puppeteer-core');
const { OUT, sleep, chrome } = require('./stub.cjs');
const { build, serve } = require('./serve.cjs');

const APP = 'http://127.0.0.1:5202';
const dist = path.join(OUT, 'dist-upgrade');
const shown = (page) => page.evaluate(() => Boolean(document.querySelector('.bottom-nav')));
const caches_ = (page) => page.evaluate(async () => (await caches.keys()).sort());
const data = (page) => page.evaluate(() => JSON.stringify(['sq-items', 'sq-saved', 'sq-visits'].map((k) => localStorage.getItem(k))));

(async () => {
  build(dist);
  const overrides = { '/sw.js': path.join(__dirname, 'fixtures', 'sw-before-0.2.js') };
  let server = await serve(dist, 5202, overrides);
  // Nothing outside this machine resolves: no weather, tiles or Supabase.
  const browser = await puppeteer.launch({ executablePath: chrome(), headless: true, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'sq-up-')), args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', ...(process.env.CI ? ['--no-sandbox'] : [])] });
  try {
    let page = await browser.newPage();
    await page.goto(APP, { waitUntil: 'networkidle0' });
    // About 3 MB of photos, as a well used phone would have.
    await page.evaluate(() => {
      const photo = 'data:image/jpeg;base64,' + 'A'.repeat(100000);
      localStorage.setItem('sq-visits', JSON.stringify(Array.from({ length: 10 }, (_, i) => ({ id: 'v' + i, itemId: 'hart', date: '2026-10-0' + (i % 9 + 1), rating: 4, note: 'memory ' + i, photos: [photo, photo, photo] }))));
      localStorage.setItem('sq-saved', JSON.stringify(['hart']));
      localStorage.setItem('sq-items', JSON.stringify([{ id: 'own-1', kind: 'activity', name: 'Kite day', category: 'Other', area: 'Utrecht', note: 'go', icon: 'x' }]));
    });
    await page.evaluate(() => navigator.serviceWorker.register('/sw.js'));
    await page.reload({ waitUntil: 'networkidle0' });
    assert.ok((await caches_(page)).includes('sidequest-v2'));
    const before = await data(page);

    delete overrides['/sw.js'];
    await page.reload({ waitUntil: 'networkidle0' });
    assert.ok(await shown(page), 'the new app runs under the old worker');
    await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
    await sleep(2500);
    const waiting = await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting));
    assert.ok(waiting, 'the new worker waits instead of taking over');
    assert.equal(await data(page), before);
    console.log('ok the new build runs while the old worker is still in charge');
    await page.waitForSelector('.status-strip.update', { timeout: 10000 });
    await page.evaluate(() => document.querySelector('.home-go').click());
    await sleep(500);
    await page.evaluate(() => [...document.querySelectorAll('.status-strip button')].find((b) => b.textContent === 'Update now').click());
    await sleep(500);
    assert.match(await page.$eval('.status-strip p', (e) => e.textContent), /Close the open sheet/);
    await page.keyboard.press('Escape');
    await sleep(700);
    console.log('ok the banner offers the update and will not reload over an open sheet');

    await page.close();
    await sleep(1500);
    page = await browser.newPage();
    await page.goto(APP, { waitUntil: 'networkidle0' });
    await sleep(2000);
    const kept = await caches_(page);
    assert.equal(kept.length, 1, kept.join());
    assert.ok(kept[0].startsWith(`sidequest-${require('../package.json').version}-`), kept[0]);
    assert.equal(await data(page), before);
    console.log('ok after closing the app the new worker takes over and the old cache goes');

    await server.close();
    await page.reload({ waitUntil: 'load' });
    await sleep(1500);
    assert.ok(await shown(page), 'starts with no server');
    assert.equal(await data(page), before);
    console.log('ok starts offline with all data');

    // A newer release while this worker is in charge: check, accept, reload.
    const next = path.join(OUT, 'sw-next.js');
    fs.writeFileSync(next, fs.readFileSync(path.join(dist, 'sw.js'), 'utf8').replace(/const BUILD = "([^"]+)"/, 'const BUILD = "$1-next"'));
    overrides['/sw.js'] = next;
    server = await serve(dist, 5202, overrides);
    await page.reload({ waitUntil: 'networkidle0' });
    await page.evaluate(() => [...document.querySelectorAll('.bottom-nav button')].pop().click());
    await sleep(500);
    // Opening the app may already have found it; the row then applies it, so leave that to the banner.
    await page.evaluate(() => [...document.querySelectorAll('.version-bar button')].find((e) => /Check for updates/.test(e.textContent))?.click());
    await page.waitForSelector('.status-strip.update', { timeout: 20000 });
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.evaluate(() => [...document.querySelectorAll('.status-strip button')].find((b) => b.textContent === 'Update now').click())]);
    await sleep(1500);
    assert.match((await caches_(page)).join(), /-next$/);
    assert.equal(await data(page), before);
    console.log('ok Check for updates, then Update now, moves to the newer release');
    await server.close();
    delete overrides['/sw.js'];

    server = await serve(dist, 5202, overrides);
    // A broken stored copy: the app's script is gone, so it cannot start.
    await page.evaluate(async () => {
      const cache = await caches.open((await caches.keys())[0]);
      for (const request of await cache.keys()) if (request.url.includes('/assets/') && request.url.endsWith('.js')) await cache.put(request, new Response('throw new Error("broken")', { headers: { 'content-type': 'text/javascript' } }));
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('#boot-recovery button', { timeout: 20000 });
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('#boot-recovery button')]);
    await sleep(1500);
    assert.ok(await shown(page), 'runs again after clearing the app cache');
    assert.equal(await data(page), before);
    console.log('ok a broken stored copy can be cleared, keeping all data');
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
