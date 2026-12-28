// A backup carries cloud-only photos, restoring uploads nothing twice, and
// "Clear cached data" keeps everything that is yours.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { OUT, UID, makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const ID = '11111111-1111-4111-8111-111111111111';
const spy = (page) => page.evaluate(() => { window.__backup = null; const make = URL.createObjectURL; URL.createObjectURL = (blob) => { blob.text().then((t) => (window.__backup = JSON.parse(t))); return make(blob); }; HTMLAnchorElement.prototype.click = function () {}; });
const download = async (page) => {
  await goTab(page, 'settings');
  await spy(page);
  await click(page, '.settings-row', 'Download backup');
  await sleep(1500);
  return page.evaluate(() => window.__backup);
};
const restore = async (page, backup) => {
  const file = path.join(OUT, 'cloud-backup.json');
  fs.writeFileSync(file, JSON.stringify(backup));
  await (await page.$('.import-row input')).uploadFile(file);
  await sleep(3000);
};
(async () => {
  const cloud = `${UID}/${ID}/aaaaaaaaaaaaaaaa.jpg`;
  const db = makeDb();
  db.objects.set(cloud, true);
  db.activities.push({ id: ID, owner_id: UID, name: 'Lantern walk', remark: 'idea', categories: ['Other'], locations: [], visited_at: '2026-10-01', personal_note: 'nice', photo_paths: [cloud], created_at: '2026-01-01' });
  const { browser, page } = await device(db);
  await sleep(2000);
  const backup = await download(page);
  assert.match(backup.cloudPhotos[cloud], /^data:image\/jpeg;base64,/);
  assert.deepEqual(backup.visits[0].photos, [`sb:${cloud}`]);
  console.log('ok the backup includes a photo that only exists in Supabase');

  const writes = () => db.log.filter((l) => /^(POST|PATCH) \/(storage\/v1\/object\/sidequest-photos\/|rest)/.test(l)).length;
  const before = writes();
  await restore(page, backup);
  assert.deepEqual((await get(page, 'sq-visits'))[0].photos, [`sb:${cloud}`]);
  assert.equal(writes(), before);
  assert.equal(db.objects.size, 1);
  console.log('ok restoring it uploads nothing and keeps the reference');

  db.objects.clear();
  await restore(page, backup);
  assert.match((await get(page, 'sq-visits'))[0].photos[0], /^data:image\/jpeg/);
  console.log('ok a photo gone from Supabase comes back from the backup');

  const items = await page.evaluate(() => localStorage.getItem('sq-visits'));
  await goTab(page, 'settings');
  await click(page, '.settings-row', 'Photo copy');
  await sleep(1000);
  assert.match(await page.$$eval('.settings-row small', (e) => e.map((x) => x.textContent).join('|')), /photos? copied and checked/);
  page.answer = true;
  await click(page, '.settings-row', 'Clear cached data');
  await sleep(3000);
  assert.equal(await page.evaluate(() => localStorage.getItem('sq-visits')), items);
  console.log('ok Clear cached data keeps every visit and photo');
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
