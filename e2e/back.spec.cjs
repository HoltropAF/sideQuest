// Going back: a filled-in form asks first, tabs start afresh at their top. And the X that returns.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab, get } = require('./stub.cjs');
const back = async (page) => { await page.evaluate(() => history.back()); await sleep(500); };
const nav = async (page, text) => { await click(page, '.bottom-nav button', text); await sleep(200); };
const v = (n) => ({ id: `v${n}`, itemId: n % 2 ? 'hart' : 'food-0', date: `2026-05-${String(n).padStart(2, '0')}`, rating: 4, note: `note ${n}`, companions: '', photos: [], visitStatus: 'visited' });
(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false, storage: { 'sq-logged-view': 'list', 'sq-visits': Array.from({ length: 12 }, (_, i) => v(i + 1)), 'sq-treasure': true, 'sq-accent': 'plum', 'sq-priority': ['lab111'] } });
  await sleep(800);
  await goTab(page, 'activity');
  await click(page, '.round-add');
  await back(page);
  assert.equal(await page.$('.form-sheet'), null, 'an empty form just closes');
  assert.deepEqual(page.dialogs, []);
  await click(page, '.round-add');
  await page.type('.form-sheet input[name=name]', 'Lantern walk');
  page.answer = false;
  await back(page);
  assert.equal(page.dialogs.length, 1);
  assert.equal(await page.$eval('.form-sheet input[name=name]', (e) => e.value), 'Lantern walk', 'still there');
  page.answer = true;
  await click(page, '.form-sheet .close');
  assert.equal(page.dialogs.length, 2);
  assert.equal(await page.$('.form-sheet'), null);
  console.log('ok a filled-in form asks before it closes, an empty one does not');

  await nav(page, 'Food');
  await page.type('.search input', 'bar');
  await click(page, '.list-tabs button', 'Favourites');
  await back(page);
  assert.match(await page.$eval('h1', (e) => e.textContent), /Activities/);
  assert.equal(await page.$eval('.search input', (e) => e.value), '');
  assert.equal(await page.$eval('.list-tabs .active', (e) => e.textContent), 'All');
  await nav(page, 'Food');
  await page.evaluate(() => window.scrollTo(0, 900)); await sleep(200);
  await nav(page, 'Memories');
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  console.log('ok going back brings no search along, and a tab opens at its top');

  // An idea with an exact address is flagged, because the X only lies near one of those.
  // Always lucky: the X lies there again, up to five times, and leaves the colour alone.
  await page.evaluate(() => { Math.random = () => 0.05; });
  let finds = 0;
  for (; finds < 8; finds++) {
    await nav(page, 'Activities'); await click(page, '.bottom-nav .home, .bottom-nav button[aria-label*="Home"]'); await sleep(900);
    if (!(await page.$('.home-treasure'))) break;
    await page.$eval('.home-treasure', (e) => e.click()); await sleep(400);
    assert.equal(await page.$('.home-treasure'), null, 'gone once found');
  }
  assert.equal(finds, 5);
  assert.equal((await get(page, 'sq-treasure-finds')).count, 6);
  assert.equal(await get(page, 'sq-accent'), 'plum');
  assert.deepEqual(page.errors, []);
  console.log('ok the X comes back, five times a day at most');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
