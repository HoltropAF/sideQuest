// Signed out at phone width, invented data: undated entries show and sort last.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, goTab, sortBy } = require('./stub.cjs');
(async () => {
  const db = makeDb();
  const v = (id, itemId, date, note) => ({ id, itemId, date, rating: 0, note, photos: [], visitStatus: 'visited' });
  const { browser, page } = await device(db, { signedIn: false, storage: { 'sq-visits': [v('a', 'hart', '', 'no date'), v('b', 'lab111', '2026-05-01', 'dated')] } });
  await goTab(page, 'saved');
  for (const order of ['recommended', 'az', 'za']) {
    await sortBy(page, order);
    await sleep(300);
    const labels = await page.$$eval('.memory-entry header small', (els) => els.map((e) => e.textContent.split(' · ')[0]));
    assert.deepEqual(labels, ['1 May 2026', 'Undated'], order);
  }
  assert.equal(db.log.length, 0);
  assert.deepEqual(page.errors, []);
  console.log('ok signed out: Undated label, after dated in every order, no requests to the server');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
