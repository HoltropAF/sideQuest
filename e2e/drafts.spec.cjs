const assert = require('node:assert/strict');
const { makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const LINES = 'Utrecht\nInvented Lane 5, Sampleton\nThe Paper Boat';
(async () => {
  // Signed out, phone width, invented data only.
  const db = makeDb();
  const { browser, page } = await device(db, { signedIn: false });
  await goTab(page, 'activity');
  await click(page, '.round-add');
  await page.type('input[name=name]', 'Kite evening');
  await page.type('textarea[name=locations]', LINES);
  await click(page, 'button[value=draft]');
  assert.deepEqual((await get(page, 'sq-items'))[0].locationLines, LINES.split('\n'));
  await goTab(page, 'settings');
  await click(page, '.draft-row');
  assert.equal(await page.$eval('textarea[name=locations]', (e) => e.value), LINES);
  console.log('ok draft keeps all lines');
  await page.screenshot({ path: require('path').join(require('./stub.cjs').OUT, 'draft.png') });
  await click(page, 'button[value=draft]');
  assert.deepEqual((await get(page, 'sq-items'))[0].locationLines, LINES.split('\n'));
  await goTab(page, 'settings');
  await click(page, '.draft-row');
  await click(page, 'button[value=complete]');
  await sleep(4000);
  const item = (await get(page, 'sq-items'))[0];
  assert.equal(item.draft, false);
  assert.deepEqual(item.locationLines, LINES.split('\n'));
  assert.equal(item.locations.length, 1);
  assert.equal(item.locationEntries.length, 3);
  assert.equal(item.locationEntries[2], 'The Paper Boat');
  console.log('ok finishing a continued draft keeps every line');
  assert.equal(db.log.length, 0);

  // Signed in against the stand-in: all lines are sent, matched ones as places.
  const s = await device(db);
  await goTab(s.page, 'activity');
  await click(s.page, '.round-add');
  await s.page.type('input[name=name]', 'Lamp walk');
  await s.page.type('textarea[name=locations]', LINES);
  await click(s.page, 'button[value=complete]');
  await sleep(5000);
  const row = db.activities.find((r) => r.name === 'Lamp walk');
  assert.equal(row.locations.length, 3);
  assert.equal(JSON.parse(row.locations[0]).city, 'Utrecht');
  assert.deepEqual(row.locations.slice(1), LINES.split('\n').slice(1));
  console.log('ok signed in, three lines sent');
  assert.deepEqual([...page.errors, ...s.page.errors], []);
  await browser.close(); await s.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
