const assert = require('node:assert/strict');
const { UID, makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const ID = '11111111-1111-4111-8111-111111111111';
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const writes = (db) => db.log.filter((l) => !l.startsWith('GET') && !l.includes('/object/list') && !l.includes('/object/sign'));
const seed = () => ({
  'sq-saved': [ID],
  'sq-visits': [{ id: 'v1', itemId: ID, date: '2026-12-01', rating: 4, note: 'lovely', photos: [JPG, PNG], wouldAgain: 'yes', visitStatus: 'visited' }],
  'sq-items': [{ id: 'own-5', kind: 'activity', name: 'Moon museum', category: 'Other', area: 'Utrecht', note: 'go', syncPending: true }],
});
const sheet = (page) => page.$('.first-sync');
(async () => {
  const db = makeDb();
  db.activities.push({ id: ID, owner_id: UID, name: 'Lantern walk', remark: 'idea text', personal_note: 'older memory', categories: ['Other'], locations: [], recommendation: 'recommend', visited_at: '2026-01-01', photo_paths: [], created_at: '2026-01-01' });
  db.rejectUpload = /\.png$/;
  const a = await device(db, { approved: false, storage: seed() });
  await sleep(2000);
  const text = await a.page.$eval('.first-sync', (e) => e.textContent);
  assert.match(text, /1 new idea/); assert.match(text, /1 visit/); assert.match(text, /1 favourite change/); assert.match(text, /2 photos/); assert.match(text, /1 idea already has a visit/);
  assert.deepEqual(writes(db), []);
  await a.page.screenshot({ path: require('path').join(require('./stub.cjs').OUT, 'first-sync.png') });
  console.log('ok first sync shows counts and sends nothing');

  await a.page.evaluate(() => { window.__backup = null; const make = URL.createObjectURL; URL.createObjectURL = (blob) => { blob.text().then((t) => (window.__backup = JSON.parse(t))); return make(blob); }; HTMLAnchorElement.prototype.click = function () {}; });
  await click(a.page, '.first-sync button', 'Download backup');
  const backup = await a.page.evaluate(() => window.__backup);
  assert.equal(backup.customItems.length, 1);
  assert.equal(backup.visits.find((v) => v.id === 'v1').photos.length, 2);
  assert.equal(backup.serverRows[0].personal_note, 'older memory');
  assert.ok(await sheet(a.page));
  console.log('ok backup from the sheet has local data and what Supabase held');

  await click(a.page, '.first-sync button', 'Not now');
  assert.equal(await sheet(a.page), null);
  await goTab(a.page, 'activity');
  await click(a.page, '.round-add');
  await a.page.type('input[name=name]', 'Added while waiting');
  await click(a.page, 'button[value=complete]');
  await sleep(2500);
  await goTab(a.page, 'settings');
  assert.equal(await sheet(a.page), null);
  assert.match(await a.page.$eval('.sync-line', (e) => e.textContent), /Nothing has been sent/);
  assert.deepEqual(writes(db), []);
  console.log('ok Not now: nothing sent, also after a reload and a new idea');

  await click(a.page, '.sync-panel button', 'Review first sync');
  await sleep(1500);
  assert.match(await a.page.$eval('.first-sync', (e) => e.textContent), /2 new ideas/);
  await click(a.page, '.first-sync button', 'Start sync');
  await sleep(3000);
  assert.equal(db.activities.length, 3);
  assert.equal(db.activities[0].visited_at, '2026-12-01');
  assert.equal(db.activities[0].photo_paths.length, 1);
  assert.equal(db.objects.size, 1);
  assert.ok(db.saved.some((r) => r.activity_id === ID));
  assert.deepEqual(await get(a.page, 'sq-items'), []);
  assert.equal((await get(a.page, 'sq-visits')).find((v) => v.id === 'v1').photos.length, 2);
  console.log('ok refused photo stays here; ideas, visit, favourite and the other photo are sent');
  await goTab(a.page, 'settings');
  await sleep(1500);
  assert.match(await a.page.$eval('.sync-conflict', (e) => e.textContent), /1 photo stays on this device only/);
  assert.match(await a.page.$eval('.sync-line', (e) => e.textContent), /^Up to date/);
  assert.equal(db.activities.length, 3);
  // How sync works is in the Privacy & sync row on the Profile tab.
  await click(a.page, '#settings-tab-account');
  await click(a.page, '.fold summary', 'Privacy & sync');
  await a.page.screenshot({ path: require('path').join(require('./stub.cjs').OUT, 'settings-sync.png') });
  console.log('ok Settings explains the kept photo; no duplicates');

  require('fs').writeFileSync(require('path').join(require('./stub.cjs').OUT, 'backup.json'), JSON.stringify(backup));
  const before = writes(db).length;
  await (await a.page.$('.import-row input')).uploadFile(require('path').join(require('./stub.cjs').OUT, 'backup.json'));
  await sleep(2500);
  assert.ok(await sheet(a.page));
  assert.equal(writes(db).length, before);
  console.log('ok restoring asks again before sending');
  await goTab(a.page, 'activity');
  await sleep(1500);
  assert.ok((await a.page.$$('.item-card')).length > 0);
  console.log('ok the app still opens and lists ideas after a restore');
  assert.deepEqual(a.page.errors, []);
  await a.browser.close();

  // Nothing to send: no question.
  const quiet = makeDb();
  const b = await device(quiet, { approved: false });
  await sleep(2000);
  assert.equal(await sheet(b.page), null);
  assert.equal((await get(b.page, 'sq-sync-approved')).answer, 'yes');
  console.log('ok nothing to send, nothing asked');
  await b.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
