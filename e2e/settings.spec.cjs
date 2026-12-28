// Settings pages: the last one is remembered, and search finds every setting.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab } = require('./stub.cjs');
const visible = (page) => page.$eval('[role=tabpanel]:not([hidden])', (e) => e.dataset.page);
(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false });
  await goTab(page, 'settings');
  assert.equal(await visible(page), 'general');
  await click(page, '#settings-tab-look');
  await goTab(page, 'home');
  await goTab(page, 'settings');
  assert.equal(await visible(page), 'look');
  await page.focus('#settings-tab-look');
  await page.keyboard.press('ArrowRight');
  await sleep(300);
  assert.equal(await visible(page), 'adding');
  console.log('ok pages are remembered and arrow keys move between them');

  // Every row and choice can be found by its own name.
  const names = await page.$$eval('[data-page] .settings-row b, [data-page] .settings-choice b, [data-page] .sync-help summary', (e) => [...new Set(e.map((x) => x.textContent))]);
  assert.ok(names.length >= 10, names.join());
  const search = async (text) => {
    // The search lives on the General tab.
    await click(page, '#settings-tab-general');
    await page.$eval('.settings-search input', (e) => e.select());
    await page.keyboard.press('Backspace');
    await page.type('.settings-search input', text);
    await sleep(150);
    return page.$$eval('.settings-results b', (e) => e.map((x) => x.textContent));
  };
  for (const name of names) assert.ok((await search(name)).includes(name), `search misses ${name}`);
  console.log(`ok search finds all ${names.length} settings by name`);
  await search('restore');
  await click(page, '.settings-results button');
  assert.equal(await visible(page), 'data');
  assert.equal(await page.$('.settings-results'), null);
  assert.deepEqual(await search('zzzz'), []);
  assert.ok(await page.$('.settings-results .settings-empty'));
  console.log('ok choosing a result opens its page; no match says so');
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
