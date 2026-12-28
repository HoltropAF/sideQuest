// An idea you have done offers its log and another visit; Done shows your own photo.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab, get } = require('./stub.cjs');
const dot = (colour) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="${colour}"/></svg>`)}`;
(async () => {
  const { browser, page } = await device(makeDb(), { signedIn: false });
  await goTab(page, 'activity');
  const [twice, once, never] = await page.$$eval('.card-main strong', (all) => all.slice(0, 3).map((e) => e.textContent));
  const id = await page.evaluate(async (names) => { const all = (await import('/src/data/builtIn.ts')).activities; return names.map((n) => all.find((x) => x.name === n)?.id); }, [twice, once]);
  assert.ok(id[0] && id[1], 'the ids of the first two ideas');
  const visit = (key, itemId, date, more) => ({ id: key, itemId, date, rating: 4, note: `note ${key}`, visitStatus: 'visited', ...more });
  await page.evaluate((visits) => localStorage.setItem('sq-visits', JSON.stringify(visits)), [visit('old', id[0], '2026-01-05', { photos: [dot('red'), dot('blue')] }), visit('new', id[0], '2026-03-05'), visit('single', id[1], '2026-02-05')]);
  await page.reload(); await sleep(1500);
  await goTab(page, 'activity');
  const open = (name) => page.evaluate((name) => [...document.querySelectorAll('.card-main')].find((e) => e.querySelector('strong').textContent === name).click(), name);
  const buttons = () => page.$$eval('.detail-actions button', (all) => all.map((e) => e.textContent.trim()));
  const picture = (name) => page.evaluate((name) => [...document.querySelectorAll('.card-main')].find((e) => e.querySelector('strong').textContent === name).querySelector('.item-icon').style.backgroundImage, name);
  const back = async () => { await page.keyboard.press('Escape'); await sleep(400); };

  await open(never); await sleep(400);
  assert.ok((await buttons()).includes('✓ Log visit'));
  assert.ok(!(await page.$('.visit-card')));
  await back();
  console.log('ok an idea you have not done offers Log visit');

  await open(once); await sleep(400);
  assert.deepEqual(await buttons(), ['✓ Log again']);
  assert.match(await page.$eval('.visit-card', (e) => e.textContent), /Last visit 5 Feb 2026/);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '1.png' });
  await click(page, '.visit-card'); await sleep(300);
  assert.equal(await page.$eval('.form-sheet textarea[name=note]', (e) => e.value), 'note single');
  await back();
  await click(page, '.detail-actions button', 'Log again'); await sleep(300);
  assert.equal(await page.$eval('.form-sheet textarea[name=note]', (e) => e.value), '');
  await click(page, '.form-sheet button', 'Save memory'); await sleep(500);
  assert.equal((await get(page, 'sq-visits')).filter((v) => v.itemId === id[1]).length, 2);
  console.log('ok one visit opens at once, and Log again adds another');

  await goTab(page, 'home'); await goTab(page, 'activity');
  await open(twice); await sleep(400);
  await click(page, '.visit-card', '2 visits'); await sleep(300);
  const dates = await page.$$eval('.pop-card b', (all) => all.map((e) => e.textContent));
  assert.deepEqual(dates, ['5 Mar 2026', '5 Jan 2026']);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '2.png' });
  await click(page, '.pop-card button', '5 Jan 2026'); await sleep(300);
  assert.equal(await page.$eval('.form-sheet textarea[name=note]', (e) => e.value), 'note old');
  await back(); await back();
  assert.equal(await page.$('[role=dialog]'), null);
  console.log('ok of several visits you choose one, newest first');

  assert.ok(!(await picture(twice)).includes('svg'), 'All keeps the usual picture');
  await click(page, '.list-tabs button', 'Done'); await sleep(300);
  assert.match(decodeURIComponent(await picture(twice)), /fill="red"|fill=\\"red\\"/);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '3.png' });
  console.log('ok Done shows the first photo of your visit');
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
