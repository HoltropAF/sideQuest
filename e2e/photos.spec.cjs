const assert = require('node:assert/strict');
const { UID, makeDb, device, sleep, get, click, goTab, sortBy } = require('./stub.cjs');
const ID = '11111111-1111-4111-8111-111111111111', OLD = '22222222-2222-4222-8222-222222222222', NEW = '33333333-3333-4333-8333-333333333333';
const JPG = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const PHOTO = 'data:image/jpeg;base64,' + JPG;
const row = (id, name, extra) => ({ id, owner_id: UID, name, remark: 'idea ' + name, personal_note: null, categories: ['Other'], locations: [], recommendation: 'recommend', visited_at: null, photo_paths: [], created_at: '2026-01-01', ...extra });
const titles = (page) => page.$$eval('.memory-entry-head', (els) => els.map((e) => e.querySelector('strong').textContent + ' | ' + e.querySelector('small').textContent.split(' · ')[0]));
(async () => {
  const db = makeDb();
  db.activities.push(row(ID, 'Zebra walk'), row(OLD, 'Attic museum', { personal_note: 'we loved the attic' }), row(NEW, 'Plain idea', { personal_note: 'Added by you.', remark: 'Added by you.' }));
  const a = await device(db, { storage: { 'sq-visits': [{ id: 'v1', itemId: ID, date: '2026-12-01', rating: 4, note: 'lovely', photos: [PHOTO], wouldAgain: 'yes', visitStatus: 'visited' }] } });
  await sleep(2000);
  assert.equal(db.objects.size, 1);

  await goTab(a.page, 'saved');
  assert.deepEqual(await titles(a.page), ['Zebra walk | 1 Dec 2026', 'Attic museum | Undated']);
  await sortBy(a.page, 'az');
  await sleep(300);
  assert.deepEqual(await titles(a.page), ['Zebra walk | 1 Dec 2026', 'Attic museum | Undated']);
  assert.deepEqual((await get(a.page, 'sq-visits')).filter((v) => v.itemId === OLD).map((v) => v.date), ['']);
  assert.equal(db.activities[1].visited_at, null);
  await a.page.screenshot({ path: require('path').join(require('./stub.cjs').OUT, 'undated.png') });
  console.log('ok undated note listed last in both orders, stored with an empty date');

  // Delete refused: queued, local state as the person left it.
  db.failDelete = true;
  await sortBy(a.page, 'recommended');
  await click(a.page, '.memory-entry-head button');
  await click(a.page, '.log-photo-slot button');
  await click(a.page, '.form-sheet button[type=submit]');
  await sleep(4000);
  assert.deepEqual(db.activities[0].photo_paths, []);
  assert.equal(db.objects.size, 1);
  assert.equal((await get(a.page, 'sq-photo-removals')).length, 1);
  assert.deepEqual((await get(a.page, 'sq-visits')).find((v) => v.id === 'v1').photos, []);
  await goTab(a.page, 'settings');
  await sleep(1500);
  assert.match(await a.page.$eval('.sync-line', (e) => e.textContent), /1 waiting to sync\. Last error: Removing a photo/);
  console.log('ok refused delete stays queued and is reported');
  db.failDelete = false;
  await click(a.page, '.sync-panel button', 'Sync now');
  await sleep(2000);
  assert.equal(db.objects.size, 0);
  assert.deepEqual(await get(a.page, 'sq-photo-removals'), []);
  assert.match(await a.page.$eval('.sync-line', (e) => e.textContent), /^Up to date/);
  assert.ok(db.log.some((l) => l.startsWith('DELETE /storage/v1/object/sidequest-photos')));
  console.log('ok retry deletes the object');

  // Editing an undated entry and keeping it undated stores it here only.
  await goTab(a.page, 'saved');
  await a.page.evaluate(() => [...document.querySelectorAll('.memory-entry')].find((e) => e.textContent.includes('Attic museum')).querySelector('.memory-entry-head button').click());
  await sleep(500);
  assert.equal(await a.page.$eval('input[name=dateChoice]:checked', (e) => e.value), 'undetermined');
  await click(a.page, '.form-sheet button[type=submit]');
  await sleep(2500);
  const kept = (await get(a.page, 'sq-visits')).find((v) => v.itemId === OLD);
  assert.equal(kept.date, ''); assert.equal(kept.note, 'we loved the attic');
  assert.equal(db.activities[1].visited_at, null);
  assert.equal((await titles(a.page)).filter((t) => t.startsWith('Attic')).length, 1);
  console.log('ok editing an undated entry saves it once, still undated');
  assert.deepEqual(a.page.errors, []);
  await a.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
