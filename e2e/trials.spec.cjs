const assert = require('node:assert/strict');
const { UID, makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
// Trial and error: a badge that goes away with a visit you delete counts, unless you take it back.
const ID = '11111111-1111-4111-8111-111111111111';
(async () => {
  const db = makeDb();
  db.activities.push({ id: ID, owner_id: UID, name: 'Lantern walk', remark: null, personal_note: null, categories: ['Social'], locations: ['Utrecht'], visited_at: null });
  const { page } = await device(db, { storage: { 'sq-saved': [ID], 'sq-visits': [{ id: 'v1', itemId: ID, date: '2026-12-01', rating: 3, visitStatus: 'visited' }] } });
  await sleep(2500);
  await goTab(page, 'saved');
  const remove = async () => { await click(page, '.memory-entry-head button'); await click(page, '.delete-visit'); await sleep(300); };
  await remove();
  await click(page, '.undo-toast button');
  await sleep(800);
  assert.equal(await get(page, 'sq-trials'), null);
  console.log('ok a delete you undo does not count');
  await remove();
  assert.equal(await get(page, 'sq-trials'), null);
  await sleep(6500);
  assert.equal(await get(page, 'sq-trials'), 1);
  console.log('ok a badge you lost for good counts, once');
  await goTab(page, 'saved');
  await sleep(500);
  assert.equal(await get(page, 'sq-trials'), 1);
  assert.ok((await get(page, 'sq-badges-celebrated')).includes('trial:1'));
  console.log('ok and it gives the badge Trial and error');
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
