// Swipe deletes your own idea after asking, with Undo; pulling down syncs.
const assert = require('node:assert/strict');
const { UID, makeDb, device, sleep, click, goTab, get } = require('./stub.cjs');
const ID = '11111111-1111-4111-8111-111111111111';
const names = (page) => page.$$eval('.card-main strong', (e) => e.map((x) => x.textContent));
// Sent straight to the browser, so that each swipe is exactly one finger.
async function swipe(page, from, to) {
  const client = await page.createCDPSession();
  const send = (type, points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await send('touchStart', [from]);
  for (let i = 1; i <= 8; i++) await send('touchMove', [{ x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }]);
  await send('touchEnd', []);
  await client.detach();
  await sleep(600);
}
const middle = (page, text) => page.evaluate((text) => { const card = [...document.querySelectorAll('.item-card')].find((e) => e.textContent.includes(text)); card.scrollIntoView({ block: 'center' }); const box = card.getBoundingClientRect(); return { x: box.left + box.width - 80, y: box.top + box.height / 2 }; }, text);
(async () => {
  const db = makeDb();
  db.activities.push({ id: ID, owner_id: UID, name: 'Lantern walk', remark: 'idea', categories: ['Other'], locations: [], visited_at: null, photo_paths: [], created_at: '2026-01-01' });
  const { browser, page } = await device(db);
  await sleep(1500);
  await goTab(page, 'activity');
  await click(page, '.filter-button');
  await click(page, '.filter-pop .tick-row', 'Other');
  await click(page, '.pop-card .pop-actions .primary');
  let at = await middle(page, 'Lantern walk');
  await swipe(page, at, { x: at.x - 60, y: at.y });
  assert.deepEqual(page.dialogs, []);
  console.log('ok a short swipe does nothing');
  page.answer = false;
  await swipe(page, at, { x: at.x - 260, y: at.y });
  assert.match(page.dialogs.at(-1), /Delete “Lantern walk”/);
  assert.ok((await names(page)).includes('Lantern walk'));
  assert.equal(await page.$('[role=dialog]'), null);
  page.answer = true;
  await swipe(page, at, { x: at.x - 260, y: at.y });
  assert.ok(!(await names(page)).includes('Lantern walk'));
  await click(page, '.undo-toast button');
  assert.ok((await names(page)).includes('Lantern walk'));
  assert.equal(db.activities.length, 1);
  console.log('ok a long swipe asks, deletes and can be undone');
  await goTab(page, 'activity');
  assert.equal(await page.$('.swipe-row .item-card') === null, false);
  const builtIn = await middle(page, "H'Art Museum");
  const asked = page.dialogs.length;
  await swipe(page, builtIn, { x: builtIn.x - 260, y: builtIn.y });
  assert.equal(page.dialogs.length, asked);
  console.log('ok built-in ideas cannot be swiped away');

  // To the right, any idea opens the form for a visit. Nothing is stored yet.
  await swipe(page, { x: 60, y: builtIn.y }, { x: 300, y: builtIn.y });
  await sleep(400);
  assert.ok(await page.$('.form-sheet'), 'the visit form opens');
  await page.keyboard.press('Escape');
  await sleep(400);
  assert.equal(await page.$('.form-sheet'), null);
  console.log('ok a swipe to the right opens Log visit');

  // Select marks several ideas; starter ideas can be marked but not deleted.
  await click(page, '.select-toggle');
  await page.$$eval('.item-card .card-main', (cards) => cards.slice(0, 2).forEach((card) => card.click()));
  await sleep(200);
  assert.equal((await page.$$('.item-card.chosen')).length, 2);
  const flaggedBefore = (await get(page, 'sq-priority') || []).length;
  await click(page, '.select-bar button', 'Priority');
  await sleep(300);
  assert.equal((await get(page, 'sq-priority')).length, flaggedBefore + 2);
  assert.equal(await page.$('.select-bar'), null, 'the selection closes');
  console.log('ok several ideas can be marked at once');

  // Outside the cards a sideways swipe moves between the tabs.
  const row = await page.$eval('.list-tabs', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await swipe(page, { x: row.x + 90, y: row.y }, { x: row.x - 90, y: row.y });
  await sleep(300);
  assert.equal(await page.$eval('.list-tabs .active', (e) => e.textContent), 'Favourites');
  await swipe(page, { x: row.x - 90, y: row.y }, { x: row.x + 90, y: row.y });
  await sleep(300);
  assert.equal(await page.$eval('.list-tabs .active', (e) => e.textContent), 'All');
  console.log('ok swiping the tab row changes the tab');

  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(3000);
  await sleep(300);
  const reads = () => db.log.filter((l) => l.startsWith('GET /rest/v1/sidequest_activities')).length;
  const before = reads();
  await swipe(page, { x: 180, y: 70 }, { x: 180, y: 120 });
  await sleep(500);
  assert.equal(reads(), before);
  await swipe(page, { x: 180, y: 70 }, { x: 180, y: 320 });
  await sleep(1500);
  assert.equal(reads(), before + 1);
  console.log('ok only a full pull from the top syncs');
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
