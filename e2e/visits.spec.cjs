// Whole visits on two phones of one account: ratings, who joined, spend, earlier visits and
// visits to built-in ideas. A private note never leaves. Invented data, fake server.
const assert = require('node:assert/strict');
const { UID, makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const ID = '11111111-1111-4111-8111-111111111111';
const v = (id, itemId, date, more = {}) => ({ id, itemId, date, rating: 5, note: `note ${id}`, companions: 'Sam', actualSpend: '€20', highlight: '', wouldAgain: 'yes', photos: [], visitStatus: 'visited', ...more });
const visits = async (page) => (await get(page, 'sq-visits')).map((x) => `${x.id} ${x.rating} ${x.companions}`).sort();
(async () => {
  const db = makeDb(); db.visits = [];
  db.activities.push({ id: ID, owner_id: UID, name: 'Lantern walk', remark: 'idea', categories: ['Other'], locations: [], visited_at: null, photo_paths: [], created_at: '2026-01-01' });
  const a = await device(db, { storage: { 'sq-visits': [v('v1', ID, '2026-05-01', { privateNote: 'only mine' }), v('v2', ID, '2026-03-01', { rating: 3 }), v('v3', 'hart', '2026-04-01')] } });
  await sleep(4000);
  assert.equal(db.visits.length, 3);
  assert.ok(!JSON.stringify(db.visits).includes('only mine') && !JSON.stringify(db.activities).includes('only mine'), 'a private note is never sent');
  const b = await device(db, { storage: { 'sq-logged-view': 'list' } });
  await sleep(4000);
  assert.deepEqual(await visits(b.page), ['v1 5 Sam', 'v2 3 Sam', 'v3 5 Sam'], 'every visit once, whole');
  console.log('ok a second phone gets every visit with rating, company and spend');

  // Deleted by hand on the second phone: also gone on the first.
  await goTab(b.page, 'saved');
  await b.page.evaluate(() => [...document.querySelectorAll('.quiet-row')].find((row) => row.textContent.includes('note v3')).querySelector('.quiet-more').click());
  await sleep(300);
  await click(b.page, '.pop-card button', 'Edit this memory');
  await sleep(300);
  await click(b.page, '.delete-visit');
  await sleep(9000);
  await a.page.reload({ waitUntil: 'networkidle0' }); await sleep(3500);
  assert.deepEqual(await visits(a.page), ['v1 5 Sam', 'v2 3 Sam']);
  assert.equal((await get(a.page, 'sq-visits')).find((x) => x.id === 'v1').privateNote, 'only mine');
  console.log('ok a deleted visit goes on the other phone too, and the private note stays');

  // A phone that lost its visits gets them back.
  await a.page.evaluate(() => localStorage.setItem('sq-visits', '[]'));
  await a.page.reload({ waitUntil: 'networkidle0' }); await sleep(3500);
  assert.deepEqual(await visits(a.page), ['v1 5 Sam', 'v2 3 Sam']);
  assert.equal(db.visits.filter((row) => row.deleted).length, 1);
  assert.deepEqual([...a.page.errors, ...b.page.errors], []);
  console.log('ok lost visits come back and nothing is deleted for them');
  await a.browser.close(); await b.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
