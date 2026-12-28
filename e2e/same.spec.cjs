// The same things work the same in every tab: search, swiping, selecting, moving between tabs.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab, get } = require('./stub.cjs');
async function swipe(page, from, dx) {
  const client = await page.createCDPSession();
  const send = (type, points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await send('touchStart', [from]);
  for (let i = 1; i <= 8; i++) await send('touchMove', [{ x: from.x + (dx * i) / 8, y: from.y }]);
  await send('touchEnd', []);
  await client.detach();
  await sleep(500);
}
const at = (page, selector, index = 0) => page.evaluate((selector, index) => { const e = document.querySelectorAll(selector)[index]; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, selector, index);
const rows = (page) => page.$$eval('.quiet-row strong', (e) => e.length);
const v = (id, itemId, date) => ({ id, itemId, date, rating: 5, note: `note ${id}`, companions: '', wouldAgain: 'yes', photos: [], visitStatus: 'visited' });
(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false, storage: { 'sq-logged-view': 'list', 'sq-saved': ['hart'], 'sq-visits': [v('v1', 'hart', '2026-05-01'), v('v2', 'hart', '2026-04-01'), v('v3', 'food-0', '2026-03-01'), v('v4', 'food-0', '2026-02-01')] } });
  await sleep(800);
  for (const tab of ['activity', 'food', 'saved']) {
    await goTab(page, tab);
    assert.equal(await page.$('.search-clear'), null);
    await page.type('.search input', 'zzz'); await sleep(200);
    assert.equal(await page.$$eval('.item-card, .quiet-row', (e) => e.length), 0);
    await click(page, '.search-clear'); await sleep(200);
    assert.equal(await page.$eval('.search input', (e) => e.value), '');
    assert.ok(await page.$$eval('.item-card, .quiet-row', (e) => e.length) > 0);
    await page.type('.search input', 'zzz');
  }
  await goTab(page, 'activity'); await goTab(page, 'saved');
  assert.equal(await page.$eval('.search input', (e) => e.value), '', 'Memories starts afresh too');
  console.log('ok search has the same cross in every list, and is empty when you come back');

  assert.equal(await rows(page), 4);
  await swipe(page, await at(page, '.quiet-row'), -40);
  assert.equal(await rows(page), 4, 'a short swipe does nothing');
  await swipe(page, { ...(await at(page, '.quiet-row')), x: 60 }, 230);
  assert.ok(await page.$('.form-sheet .delete-visit'), 'right edits');
  await page.keyboard.press('Escape'); await sleep(400);
  await swipe(page, { ...(await at(page, '.quiet-row')), x: 310 }, -230);
  assert.equal(await rows(page), 3);
  await click(page, '.undo-toast button'); await sleep(300);
  assert.equal(await rows(page), 4);
  console.log('ok a memory swipes right to edit and left to delete, with undo');

  const first = await at(page, '.quiet-row');
  await page.mouse.move(first.x, first.y); await page.mouse.down(); await sleep(700); await page.mouse.up(); await sleep(200);
  assert.equal(await page.$$eval('.quiet-row.chosen', (e) => e.length), 1, 'holding selects');
  const third = await at(page, '.quiet-main', 2);
  await page.mouse.click(third.x, third.y); await sleep(200);
  assert.equal(await page.$$eval('.quiet-row.chosen', (e) => e.length), 2);
  page.answer = true;
  await click(page, '.select-bar button', 'Delete'); await sleep(500);
  assert.equal(await rows(page), 2);
  await sleep(6000);
  assert.deepEqual((await get(page, 'sq-visits')).map((x) => x.id).sort(), ['v2', 'v4']);
  assert.deepEqual((await get(page, 'sq-visits-gone')).sort(), ['v1', 'v3']);
  console.log('ok several memories are deleted together');

  await click(page, '.list-tabs button', 'Favourites'); await sleep(200);
  assert.equal(await rows(page), 1);
  await click(page, '.list-tabs button', 'All'); await sleep(200);
  await swipe(page, { ...(await at(page, '.list-tabs')), x: 300 }, -200);
  assert.equal(await page.$eval('.list-tabs .active', (e) => e.textContent), 'Favourites');
  await swipe(page, { ...(await at(page, '.list-tabs')), x: 300 }, -200);
  assert.ok(await page.$('.badges'), 'on to Badges');
  await swipe(page, { ...(await at(page, '.level-card')), x: 60 }, 200);
  assert.equal(await page.$('.badges'), null);
  await goTab(page, 'settings');
  const open = () => page.$eval('.settings-tabs [aria-selected=true]', (e) => e.textContent);
  const start = await open();
  await swipe(page, { ...(await at(page, '.settings-tabs')), x: 300 }, -200);
  assert.notEqual(await open(), start);
  await swipe(page, { ...(await at(page, '.settings-tabs')), x: 60 }, 200);
  assert.equal(await open(), start);
  assert.deepEqual(page.errors, []);
  console.log('ok swiping goes between the parts of Memories and of Settings');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
