// Three layout faults that once shipped: the first-four list behind the filter card, the map's
// place count over its filter, and a page slide that widened a phone screen.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab } = require('./stub.cjs');

const visit = { id: 'v1', itemId: 'hart', date: '2026-12-01', rating: 4, note: 'n', photos: [], wouldAgain: 'yes', visitStatus: 'visited' };
// Whether the middle of an element is what a finger would reach there.
const onTop = (page, selector, inside) => page.evaluate((selector, inside) => {
  const element = document.querySelector(selector), box = element.getBoundingClientRect();
  return Boolean(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest(inside));
}, selector, inside);

(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false, storage: { 'sq-visits': [visit], 'sq-logged-view': 'list' } });

  await goTab(page, 'activity');
  await click(page, '.filter-button');
  await click(page, '.filter-link');
  assert.ok(await onTop(page, '.filter-order-sheet h2', '.filter-order-sheet'), 'the list lies above the filter card');
  await page.keyboard.press('Escape'); await sleep(400);
  assert.equal(await page.$('.filter-order-sheet'), null);
  assert.ok(await page.$('.filter-pop'), 'the filter card is still there');
  await click(page, '.filter-link');
  await click(page, '.filter-order-sheet .primary');
  assert.ok(await onTop(page, '.filter-pop h2', '.filter-pop'));
  console.log('ok the first-four list opens on top and returns to the filter card');

  // The map is Home now: its header, search and legend stay under the map filter.
  await goTab(page, 'home');
  await click(page, '.map-filter-trigger');
  assert.ok(await onTop(page, '.home-top', '.filter-pop, .pop-backdrop'), 'the header stays under the filter');
  console.log('ok the Home header stays under the map filter');

  for (const view of ['list', 'feed', 'timeline']) {
    await page.evaluate((view) => localStorage.setItem('sq-logged-view', JSON.stringify(view)), view);
    await goTab(page, 'saved');
    assert.equal(await page.evaluate(() => window.innerWidth), 375, `Logged (${view}) stays as wide as the phone`);
  }
  await goTab(page, 'activity');
  await click(page, '.bottom-nav button', 'Memories');
  assert.equal(await page.evaluate(() => window.innerWidth), 375);
  console.log('ok sliding pages do not widen the screen');

  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
