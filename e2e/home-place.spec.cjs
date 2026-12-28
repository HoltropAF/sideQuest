// Your home, set on Profile, is where the map goes for something you do at home.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab, get } = require('./stub.cjs');
(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false });
  // Look up an address without asking the real service.
  await page.evaluateOnNewDocument(() => {
    const real = window.fetch;
    window.asked = [];
    window.fetch = (url, init) => {
      if (!String(url).includes('nominatim')) return real(url, init);
      window.asked.push(String(url));
      return Promise.resolve(new Response(JSON.stringify(String(url).includes('Nergens') ? [] : [{ display_name: 'Teststraat 1, Breda', lat: '51.5', lon: '4.7', address: { city: 'Breda' } }, { display_name: 'Teststraat 1, Utrecht', lat: '52.1', lon: '5.12', address: { city: 'Utrecht' } }])));
    };
  });
  await page.reload(); await sleep(1200);
  const row = () => page.$$eval('.settings-row', (all) => all.map((e) => e.textContent).find((t) => t.startsWith('Home')));
  await goTab(page, 'settings');
  await page.click('#settings-tab-account'); await sleep(200);
  const openRow = () => page.evaluate(() => [...document.querySelectorAll('.settings-row')].find((e) => e.querySelector('b')?.textContent === 'Home').click());
  const type = async (value) => {
    await openRow(); await sleep(300);
    await page.$eval('.pop-card input', (e) => e.select());
    await page.keyboard.type(value);
    await click(page, '.pop-card .primary'); await sleep(400);
  };
  assert.match(await row(), /Not set/);
  await type('Nergens 9');
  assert.match(await page.$eval('.pop-error', (e) => e.textContent), /Not found/);
  assert.equal(await get(page, 'sq-home-place'), null);
  await page.keyboard.press('Escape'); await sleep(300);
  await type('Teststraat 1');
  assert.equal(await get(page, 'sq-home-place'), null);
  assert.equal(await page.$$eval('.home-found-list button', (all) => all.length), 2);
  await click(page, '.home-found-list button', 'Utrecht'); await sleep(200);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + 'row.png' });
  await click(page, '.pop-card .primary'); await sleep(400);
  assert.equal((await get(page, 'sq-home-place')).latitude, 52.1);
  assert.match(await row(), /Teststraat 1, Utrecht/);
  assert.equal((await page.evaluate(() => window.asked)).length, 2);
  console.log('ok you choose from what was found before it is saved, and an unknown address says so');

  // Only things to do at home are flagged, so Home suggests one.
  const id = await page.evaluate(async () => (await import('/src/data/builtIn.ts')).activities.find((x) => x.category === 'At home').id);
  await page.evaluate((id) => localStorage.setItem('sq-priority', JSON.stringify([id])), id);
  await page.reload(); await sleep(1200);
  await goTab(page, 'home'); await sleep(1500);
  assert.equal(await page.$$eval('.home-street-pin', (all) => all.length), 1);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + 'home.png' });
  await goTab(page, 'settings');
  await openRow(); await sleep(300);
  await click(page, '.pop-card .pop-actions button', 'Remove'); await sleep(300);
  assert.equal(await get(page, 'sq-home-place'), null);
  await goTab(page, 'home'); await sleep(800);
  assert.equal(await page.$$eval('.home-street-pin', (all) => all.length), 0);
  console.log('ok the map goes home for something you do at home, and not once home is removed');
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
