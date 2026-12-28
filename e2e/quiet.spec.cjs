// The quiet release: priority and cover pictures stay on the device, the filter popup, tabs,
// the quiet list, the top strip, the birthday card and the delete page.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab, get } = require('./stub.cjs');

const names = (page) => page.$$eval('.item-card strong', (e) => e.map((x) => x.textContent.trim()));
const text = (page, sel) => page.$eval(sel, (e) => e.textContent.trim());

(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false, storage: { 'sq-logged-view': 'list' } });
  await goTab(page, 'activity');
  const all = await names(page);
  assert.ok(all.length > 3);

  // Priority: a flag on the card, the tab, and nothing leaves the device.
  await page.evaluate((name) => { [...document.querySelectorAll('.item-card')].find((c) => c.textContent.includes(name)).querySelector('.flag').click(); }, all[1]);
  await sleep(300);
  assert.deepEqual((await get(page, 'sq-priority')).length, 1);
  await click(page, '.list-tabs button', 'Priority');
  assert.deepEqual(await names(page), [all[1]]);
  await click(page, '.list-tabs button', 'Favourites');
  assert.equal((await names(page)).length, 0);
  assert.match(await text(page, '.empty h2'), /favourites|party|shelf/i);
  await click(page, '.list-tabs button', 'All');
  console.log('ok priority is a flag, a tab and a device-only list');

  // The filter is one button with a count and one clearable line.
  assert.equal(await page.$('.filter-button b'), null);
  await click(page, '.filter-button');
  assert.ok(await page.$('.pop-card.filter-pop'), 'the filter opens');
  const chips = await page.$$eval('.filter-pop .tick-row span', (e) => e.map((x) => x.textContent));
  assert.ok(chips.length > 2);
  await click(page, '.filter-pop .tick-row', chips[1]);
  await click(page, '.pop-card .pop-actions .primary');
  assert.equal(await text(page, '.filter-button b'), '1');
  assert.equal(await page.$$eval('.active-filters button', (e) => e.length), 1);
  await click(page, '.active-filters button');
  assert.equal(await page.$('.filter-button b'), null);
  assert.equal(await page.$('.active-filters'), null);
  console.log('ok the filter shows its count and clears from one line');

  // A cover picture stays on the device and is in a backup.
  await click(page, '.card-main', all[0]);
  assert.ok(await page.$('.detail-hero.has-map .map-thumb img'), 'without a photo the map stands in');
  await click(page, '.hero-pick');
  assert.match(await page.$eval('.photo-search', (e) => e.href), /google\.com\/search\?tbm=isch&q=/);
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas'); canvas.width = 400; canvas.height = 300;
    canvas.getContext('2d').fillRect(0, 0, 400, 300);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg'));
    const transfer = new DataTransfer(); transfer.items.add(new File([blob], 'cover.jpg', { type: 'image/jpeg' }));
    const input = document.querySelector('.photo-file input'); input.files = transfer.files; input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await sleep(500);
  await click(page, '.photo-pop .pop-actions .primary');
  await sleep(1200);
  assert.ok(await page.$('.detail-hero.has-picture'), 'the picture fills the top of the idea');
  assert.equal(await page.$('.detail-hero .map-thumb'), null, 'a photo takes the place of the map');
  assert.equal((await get(page, 'sq-covers')).length, 1);
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(1000);
  await click(page, '.card-main', all[0]);
  assert.ok(await page.$('.detail-hero.has-picture'), 'it is still there after a restart');
  // What goes into a backup, and what a restore takes back.
  const extras = await page.evaluate(async () => (await import('/src/extras.ts')).exportExtras());
  assert.equal(extras.priority.length, 1);
  assert.equal(Object.keys(extras.covers).length, 1);
  assert.ok(Object.values(extras.covers)[0].startsWith('data:image/'));
  await page.evaluate(async (backup) => { await (await import('/src/extras.ts')).restoreExtras(backup); }, { priority: ['a', 5], covers: { bad: 'not a picture' } });
  assert.deepEqual(await get(page, 'sq-priority'), ['a']);
  assert.deepEqual(await get(page, 'sq-covers'), []);
  console.log('ok a cover picture and priority go into a backup');

  // The quiet list in Logged, with its menu.
  await goTab(page, 'activity');
  await click(page, '.card-main', all[2]);
  await click(page, 'button', 'Log visit');
  await click(page, '.form-sheet button[type=submit]');
  await sleep(600);
  await goTab(page, 'saved');
  assert.equal(await page.$$eval('.quiet-row', (e) => e.length), 1);
  await click(page, '.quiet-more');
  assert.match(await text(page, '.pop-card'), /Edit this memory/);
  await page.keyboard.press('Escape'); await sleep(300);
  assert.equal(await page.$('.pop-card'), null);
  await click(page, '.filter-button');
  await click(page, '.filter-pop [role=radio]', 'Food');
  await click(page, '.pop-card .pop-actions .primary');
  assert.equal(await page.$$eval('.quiet-row', (e) => e.length), 0);
  assert.match(await text(page, '.empty h2'), /quest|memories|journal/i);
  console.log('ok the quiet list, its menu and a quest-style empty page');

  // Birthday: a row on Account, a small card to choose.
  await goTab(page, 'settings');
  await click(page, '.settings-row', 'Birthday');
  await page.select('.birthday-fields select', '3');
  await page.type('.birthday-fields input[max="31"]', '14');
  await click(page, '.pop-card .primary');
  assert.equal(await get(page, 'sq-birthday'), '03-14');
  assert.match(await text(page, '.settings-row[aria-haspopup]'), /14 (March|maart)/);
  console.log('ok the birthday is set from a small card on Account');

  // States use the top strip; simple answers use the small card.
  await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); window.dispatchEvent(new Event('offline')); });
  await sleep(300);
  assert.match(await text(page, '.status-strip'), /offline/i);
  await click(page, '.strip-close');
  assert.equal(await page.$('.status-strip'), null, 'it can be dismissed');
  console.log('ok the top strip shows a state and can be dismissed');

  // Delete all data is one page with both steps.
  await click(page, '#settings-tab-data');
  await click(page, '.fold summary', 'Advanced');
  await click(page, '.delete-visit', 'Delete all data');
  assert.ok(await page.$('.full-page.delete-page'));
  assert.equal(await page.$$eval('.delete-page .delete-step', (e) => e.length), 2);
  await page.keyboard.press('Escape'); await sleep(300);
  assert.equal(await page.$('.delete-page'), null);
  console.log('ok Delete all data is one full page');

  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
