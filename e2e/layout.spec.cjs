// At 320px, also with doubled text: nothing spills sideways, text stays readable.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab } = require('./stub.cjs');
(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false });
  await page.setViewport({ width: 320, height: 640 });
  for (const size of ['', '200%']) {
    const check = async (name) => {
      if (size) await page.evaluate((s) => { document.documentElement.style.fontSize = s; }, size);
      await sleep(200);
      const found = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        tiny: [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && !e.closest('.leaflet-container') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent.trim().slice(0, 30)),
      }));
      assert.equal(found.width, 320, `${name} ${size} is ${found.width}px wide`);
      assert.deepEqual(found.tiny, [], `${name} ${size} has tiny text`);
      const clipped = await page.$$eval('.list-tabs button', (e) => e.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
      assert.deepEqual(clipped, [], `${name} ${size} clips a filter`);
    };
    for (const tab of ['home', 'activity', 'food', 'saved', 'settings']) { await goTab(page, tab); await check(tab); }
    for (const id of ['account', 'look', 'adding', 'data', 'general']) { await click(page, `#settings-tab-${id}`); await check(`settings ${id}`); }
    await goTab(page, 'activity');
    await click(page, '.card-main');
    await check('details');
    await click(page, '.detail-actions button', 'Log visit');
    await check('log form');
    console.log(`ok 320px ${size || 'normal'} text: no sideways scrolling, no tiny text`);
  }
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
