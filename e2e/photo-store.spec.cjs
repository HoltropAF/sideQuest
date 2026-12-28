// Photos are copied to the second store without touching the first, and a new
// photo that no longer fits is kept there.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { OUT, UID, makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const ID = '11111111-1111-4111-8111-111111111111';
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const stored = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const open = indexedDB.open('sidequest', 1);
  open.onsuccess = () => { const all = open.result.transaction('photos').objectStore('photos').getAll(); all.onsuccess = () => resolve(all.result); all.onerror = reject; };
  open.onerror = reject;
}));
(async () => {
  const file = path.join(OUT, 'dot.png');
  fs.writeFileSync(file, Buffer.from(PNG, 'base64'));
  const old = ['data:image/jpeg;base64,' + 'B'.repeat(4000), 'data:image/jpeg;base64,' + 'C'.repeat(6000)];
  const db = makeDb();
  db.activities.push({ id: ID, owner_id: UID, name: 'Lantern walk', remark: 'idea', categories: ['Other'], locations: [], visited_at: null, photo_paths: [], created_at: '2026-01-01' });
  const { browser, page } = await device(db, { signedIn: false, storage: { 'sq-visits': [{ id: 'v1', itemId: 'hart', date: '2026-05-01', rating: 4, note: 'old', photos: old }] } });
  const before = await page.evaluate(() => localStorage.getItem('sq-visits'));
  await sleep(3500);
  const status = await get(page, 'sq-photo-copy');
  assert.deepEqual([status.count, status.bytes, status.error], [2, old[0].length + old[1].length, undefined]);
  assert.deepEqual((await stored(page)).sort(), old);
  assert.equal(await page.evaluate(() => localStorage.getItem('sq-visits')), before);
  await goTab(page, 'saved');
  await sleep(3000);
  assert.equal((await stored(page)).length, 2);
  console.log('ok existing photos are copied and checked; the originals are untouched; running again adds nothing');

  // Browser storage now refuses anything noticeably bigger than it already holds.
  const limit = () => page.evaluate(() => {
    const real = Storage.prototype.setItem;
    const most = localStorage.getItem('sq-visits').length + 700;
    Storage.prototype.setItem = function (key, value) { if (key === 'sq-visits' && value.length > most) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, key, value); };
  });
  // Padding keeps the new photo well over the remaining room.
  await goTab(page, 'activity');
  await limit();
  await click(page, '.card-main', "H'Art Museum");
  await click(page, '.detail-actions button', 'Log again');
  await (await page.$('.log-photo-slot input')).uploadFile(file);
  await sleep(800);
  await page.type('textarea[name=note]', 'x'.repeat(100));
  const big = await page.evaluate(() => document.querySelector('.log-photo-slot img').src.length);
  if (big < 700) await page.evaluate(() => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (key, value) { if (key === 'sq-visits' && value.includes('data:image/jpeg;base64,/9j')) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, key, value); }; });
  await click(page, '.form-sheet button[type=submit]');
  await sleep(1000);
  let visits = await get(page, 'sq-visits');
  assert.equal(visits.length, 2);
  assert.match(visits[1].photos[0], /^idb:[0-9a-f]{16}\.jpg$/);
  assert.deepEqual(visits[0].photos, old);
  assert.equal((await stored(page)).length, 3);
  console.log('ok a photo that does not fit is kept in the second store, the old ones stay');
  await goTab(page, 'saved');
  assert.ok((await page.$$eval('.memory-carousel img', (e) => e.map((x) => x.src))).some((src) => src.startsWith('data:image/jpeg;base64,/9j')));
  console.log('ok it still shows after reopening');

  await page.evaluate(() => { window.__backup = null; const make = URL.createObjectURL; URL.createObjectURL = (blob) => { blob.text().then((t) => (window.__backup = JSON.parse(t))); return make(blob); }; HTMLAnchorElement.prototype.click = function () {}; });
  await goTab(page, 'settings');
  await page.evaluate(() => { window.__backup = null; const make = URL.createObjectURL; URL.createObjectURL = (blob) => { blob.text().then((t) => (window.__backup = JSON.parse(t))); return make(blob); }; HTMLAnchorElement.prototype.click = function () {}; });
  await click(page, '.settings-row', 'Download backup');
  const backup = await page.evaluate(() => window.__backup);
  assert.match(backup.visits[1].photos[0], /^data:image\/jpeg;base64,/);
  console.log('ok the backup holds the photo itself');
  assert.deepEqual(page.errors, []);
  await browser.close();

  // Signed in, it uploads under the same name.
  const two = makeDb();
  two.activities.push({ ...db.activities[0] });
  const data = backup.visits[1].photos[0];
  const b = await device(two, { storage: { 'sq-visits': [{ id: 'v9', itemId: ID, date: '2026-06-01', rating: 5, note: 'n', photos: [visits[1].photos[0]], wouldAgain: 'yes' }] } });
  await b.page.evaluate((data, ref) => new Promise((resolve) => { const open = indexedDB.open('sidequest', 1); open.onupgradeneeded = () => open.result.createObjectStore('photos'); open.onsuccess = () => { const t = open.result.transaction('photos', 'readwrite'); t.objectStore('photos').put(data, ref.slice(4)); t.oncomplete = resolve; }; }), data, visits[1].photos[0]);
  await goTab(b.page, 'home');
  await sleep(2500);
  assert.deepEqual(two.activities[0].photo_paths, [`${UID}/${ID}/${visits[1].photos[0].slice(4)}`]);
  console.log('ok it syncs like any other photo');
  assert.deepEqual(b.page.errors, []);
  await b.browser.close();

  // The second store being unavailable changes nothing.
  const c = await device(makeDb(), { signedIn: false, storage: { 'sq-visits': [{ id: 'v1', itemId: 'hart', date: '2026-05-01', rating: 4, note: 'old', photos: [old[0]] }] } });
  await c.page.evaluateOnNewDocument(() => { indexedDB.open = () => { throw new Error('blocked'); }; });
  await c.page.reload({ waitUntil: 'networkidle0' });
  await sleep(3500);
  assert.ok((await get(c.page, 'sq-photo-copy')).error);
  await goTab(c.page, 'saved');
  assert.equal(await c.page.$$eval('.memory-carousel img', (e) => e.length), 1);
  console.log('ok with the second store blocked, photos work as before and the failure is recorded');
  await c.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
