// Sheets close one layer at a time, keep the keyboard inside and give focus back.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab } = require('./stub.cjs');
const open = (page) => page.$$eval('[role=dialog]', (e) => e.map((x) => x.className));
const focused = (page) => page.evaluate(() => (document.activeElement?.closest('[role=dialog]')?.className || '') + '|' + (document.activeElement?.className || document.activeElement?.tagName));
const back = async (page) => { await page.evaluate(() => history.back()); await sleep(500); };
(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false });
  await goTab(page, 'home');
  await click(page, '.bottom-nav button', 'Activities');
  await page.focus('.card-main');
  await page.keyboard.press('Enter');
  await sleep(500);
  assert.deepEqual(await open(page), ['detail-sheet']);
  await click(page, '.detail-actions button', 'Log visit');
  assert.deepEqual(await open(page), ['detail-sheet', 'form-sheet']);
  await back(page);
  assert.deepEqual(await open(page), ['detail-sheet']);
  console.log('ok Back closes only the top sheet');
  await page.keyboard.press('Escape');
  await sleep(600);
  assert.deepEqual(await open(page), []);
  assert.match(await focused(page), /card-main/);
  assert.equal(await page.$eval('.bottom-nav button.selected', (e) => e.textContent), 'Activities');
  console.log('ok Escape closes it and focus returns to the card');

  await page.keyboard.press('Enter');
  await sleep(500);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    assert.match(await focused(page), /^detail-sheet\|/);
  }
  for (let i = 0; i < 4; i++) {
    await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift');
    assert.match(await focused(page), /^detail-sheet\|/);
  }
  console.log('ok Tab stays inside the open sheet');
  await click(page, '.detail-sheet .close');
  await sleep(500);
  await back(page);
  assert.equal(await page.$eval('.bottom-nav button.selected', (e) => e.querySelector('img') ? 'Home' : e.textContent), 'Home');
  console.log('ok after closing, Back goes to the previous tab');

  // A sheet that swaps for another, then a form that changes tab on save.
  await click(page, '.home-go');
  assert.deepEqual(await open(page), ['detail-sheet']);
  await back(page);
  assert.deepEqual(await open(page), []);
  console.log('ok swapping one sheet for another leaves one step back');
  await click(page, '.home-add');
  await click(page, '.add-choice button', 'Add food place');
  await page.type('input[name=name]', 'Kite cafe');
  await click(page, 'button[value=complete]');
  await sleep(1500);
  assert.deepEqual(await open(page), []);
  assert.equal(await page.$eval('.bottom-nav button.selected', (e) => e.textContent), 'Food');
  console.log('ok saving a new idea lands on its list and stays there');

  // The map is Home now.
  await click(page, '.bottom-nav .home-button');
  await sleep(500);
  await click(page, '.map-filter-trigger');
  assert.deepEqual(await open(page), ['pop-card filter-pop']);
  await back(page);
  assert.deepEqual(await open(page), []);
  assert.equal(await page.$eval('.bottom-nav button.selected', (e) => e.querySelector('img') ? 'Home' : e.textContent), 'Home');
  console.log('ok Back closes the map filters without leaving Home');
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
