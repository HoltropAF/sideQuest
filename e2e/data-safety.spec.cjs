const assert = require('node:assert/strict');
const { makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const row = (id, extra) => ({ id, name: id, remark: 'idea ' + id, personal_note: 'note ' + id, categories: ['Other'], locations: [], visited_at: null, ...extra });
(async () => {
  const db = makeDb();
  db.activities.push(row('r1', { personal_note: 'idea r1' }), row('r2', { visited_at: '2026-10-01' }), row('r3'));
  const imported = (id, extra) => ({ id: 'imported-' + id, itemId: id, date: '', rating: 0, note: 'note ' + id, photos: [], visitStatus: 'visited', ...extra });
  const { browser, page } = await device(db, { storage: { 'sq-visits': [imported('r1', { note: 'idea r1' }), imported('r3', { rating: 4 }), { id: 'p', itemId: 'r1', date: '2026-01-01', rating: 0, note: 'plan', visitStatus: 'planned' }] } });
  let v = await get(page, 'sq-visits');
  assert.deepEqual(v.map((x) => x.id).sort(), ['imported-r2', 'imported-r3', 'p']);
  console.log('ok only dated or edited entries are visits; planned entry kept in storage');
  await goTab(page, 'saved');
  assert.equal(await page.$$eval('.memory-entry', (e) => e.length), 2);
  console.log('ok planned entry hidden, copied note not listed');

  // add with a blank location while signed in
  await goTab(page, 'activity');
  await click(page, '.round-add');
  await page.type('input[name=name]', 'Blank place idea');
  await click(page, 'button[value=complete]');
  await sleep(1500);
  const made = db.activities.find((r) => r.name === 'Blank place idea');
  assert.ok(made); assert.equal(made.personal_note, undefined); assert.deepEqual(made.locations, []);
  await goTab(page, 'saved');
  assert.equal(await page.$$eval('.memory-entry', (e) => e.length), 2);
  console.log('ok new synced idea is not listed as visited');

  // no status field, save a visit when storage is full
  await goTab(page, 'activity');
  await click(page, '.card-main', 'r1');
  await click(page, '.detail-actions button', 'Log visit');
  assert.equal(await page.$('input[name=visitStatus]'), null);
  await page.evaluate(() => { const real = Storage.prototype.setItem; window.__real = real; Storage.prototype.setItem = function (k, val) { if (k === 'sq-visits') throw new DOMException('full', 'QuotaExceededError'); return real.call(this, k, val); }; });
  await page.type('textarea[name=note]', 'must not vanish');
  const before = JSON.stringify(await get(page, 'sq-visits'));
  await click(page, '.form-sheet button[type=submit]');
  assert.equal(await page.$eval('textarea[name=note]', (e) => e.value), 'must not vanish');
  assert.match(await page.$eval('[role=alert]', (e) => e.textContent), /storage is full/);
  assert.equal(JSON.stringify(await get(page, 'sq-visits')), before);
  console.log('ok full storage keeps the form open and shows a message');
  await page.evaluate(() => { Storage.prototype.setItem = window.__real; });
  await click(page, '.form-sheet button[type=submit]');
  assert.ok((await get(page, 'sq-visits')).some((x) => x.note === 'must not vanish'));
  console.log('ok retry saves it');

  // restore asks first
  await click(page, '.bottom-nav button', 'Activities');
  await goTab(page, 'settings');
  require('fs').writeFileSync(require('path').join(require('./stub.cjs').OUT, 'backup.json'), JSON.stringify({ app: 'SideQuest', customItems: [], savedIds: ['zz'], visits: [] }));
  const state = async () => JSON.stringify([await get(page, 'sq-saved'), await get(page, 'sq-visits')]);
  const kept = await state();
  page.answer = false;
  await (await page.$('.import-row input')).uploadFile(require('path').join(require('./stub.cjs').OUT, 'backup.json')); await sleep(600);
  assert.equal(await state(), kept);
  assert.match(page.dialogs.at(-1), /In the backup: 0 added ideas and drafts, 1 favourites and 0 logged visits/);
  page.answer = true;
  await (await page.$('.import-row input')).uploadFile(require('path').join(require('./stub.cjs').OUT, 'backup.json')); await sleep(600);
  assert.deepEqual(await get(page, 'sq-saved'), ['zz']);
  console.log('ok restore changes nothing until confirmed');
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
