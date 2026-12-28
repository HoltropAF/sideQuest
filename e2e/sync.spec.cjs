const assert = require('node:assert/strict');
const { UID, makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const ID = '11111111-1111-4111-8111-111111111111';
const PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const line = (page) => page.$eval('.sync-line', (e) => e.textContent);
(async () => {
  const db = makeDb();
  db.activities.push({ id: ID, owner_id: UID, name: 'Lantern walk', remark: 'idea text', personal_note: null, categories: ['Other'], locations: [], recommendation: 'recommend', visited_at: null, photo_paths: [], created_at: '2026-01-01' });

  // Device A: favourite + visit with photo, made before signing in, plus an old local idea.
  const a = await device(db, { storage: {
    'sq-saved': [ID],
    'sq-visits': [{ id: 'v1', itemId: ID, date: '2026-12-01', rating: 4, note: 'lovely', photos: [PHOTO], wouldAgain: 'yes', visitStatus: 'visited' }],
    'sq-items': [{ id: 'own-5', kind: 'activity', name: 'Moon museum', category: 'Culture & museums', area: 'Utrecht', note: 'go', syncPending: true, locations: [{ label: 'Utrecht', address: 'Utrecht', city: 'Utrecht', latitude: 52.09, longitude: 5.11, kind: 'city' }] }],
  } });
  await sleep(2000);
  assert.equal(db.activities.length, 2);
  assert.equal(db.activities[0].visited_at, '2026-12-01');
  assert.equal(db.activities[0].personal_note, 'lovely');
  assert.equal(db.activities[0].photo_paths.length, 1);
  assert.ok(db.objects.has(db.activities[0].photo_paths[0]) && db.activities[0].photo_paths[0].startsWith(UID + '/'));
  assert.ok(db.saved.some((r) => r.activity_id === ID && r.owner_id === UID));
  assert.deepEqual(await get(a.page, 'sq-items'), []);
  console.log('ok first sync uploads visit, photo, favourite and the local idea');
  await goTab(a.page, 'activity');
  const cards = await a.page.$$eval('.card-main small', (els) => els.map((e) => e.textContent));
  assert.ok(cards.includes('Culture & museums · Utrecht'), cards.join(' | '));
  await goTab(a.page, 'settings');
  assert.match(await line(a.page), /^Up to date\. Last sync/);
  console.log('ok status says up to date; uploaded idea shows a readable area');

  // Device B starts empty.
  const b = await device(db);
  await sleep(1500);
  assert.deepEqual(await get(b.page, 'sq-saved'), [ID]);
  const bv = await get(b.page, 'sq-visits');
  assert.equal(bv.length, 1); assert.match(bv[0].photos[0], /^sb:/);
  await goTab(b.page, 'saved');
  assert.match(await b.page.$eval('.memory-carousel img', (e) => e.src), /supabase\.stub\/storage\/v1\/object\/signed\//);
  console.log('ok second device receives favourite, visit and a signed photo link');

  // Writes fail: nothing lost, status honest, then "Sync now" succeeds.
  db.down = true;
  await goTab(b.page, 'activity');
  await click(b.page, '[aria-label="Remove Lantern walk from favourites"]');
  assert.deepEqual(await get(b.page, 'sq-saved'), []);
  await sleep(16000);
  await goTab(b.page, 'settings');
  await sleep(16000);
  assert.match(await line(a.page), /Up to date/);
  const failed = await line(b.page);
  assert.match(failed, /1 waiting to sync\. Last error/);
  console.log('ok while the server is down:', failed);
  db.down = false;
  await click(b.page, '.sync-panel button', 'Sync now');
  await sleep(1500);
  assert.match(await line(b.page), /^Up to date/);
  console.log('ok Sync now clears the queue');

  // Offline shows cached collection and pending count.
  await b.page.setOfflineMode(false);
  await b.page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); window.dispatchEvent(new Event('offline')); });
  await sleep(300);
  assert.match(await line(b.page), /back online/);
  await b.page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true }); window.dispatchEvent(new Event('online')); });

  // Conflict: both edit the note.
  db.activities[0].personal_note = 'changed on the server';
  const visits = (await get(a.page, 'sq-visits')).map((v) => ({ ...v, note: 'changed here' }));
  await a.page.evaluate((v) => localStorage.setItem('sq-visits', JSON.stringify(v)), visits);
  await goTab(a.page, 'settings');
  await sleep(2000);
  assert.equal(db.activities[0].personal_note, 'changed here');
  assert.match(await a.page.$eval('.sync-conflict', (e) => e.textContent), /Lantern walk.*changed on the server/);
  console.log('ok conflict keeps the local version and shows the other one');
  await a.page.screenshot({ path: require('path').join(require('./stub.cjs').OUT, 'status.png') });

  // Adding while signed in ends up once on the server.
  await goTab(a.page, 'activity');
  await click(a.page, '.round-add');
  await a.page.type('input[name=name]', 'Fresh idea');
  await click(a.page, 'button[value=complete]');
  await sleep(3000);
  assert.equal(db.activities.filter((r) => r.name === 'Fresh idea').length, 1);
  assert.deepEqual(await get(a.page, 'sq-items'), []);
  console.log('ok new idea is uploaded exactly once');

  // No endless syncing when idle.
  const before = db.log.length;
  await sleep(4000);
  assert.equal(db.log.length, before);
  console.log('ok idle app makes no further requests');
  assert.deepEqual([...a.page.errors, ...b.page.errors], []);
  await a.browser.close(); await b.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
