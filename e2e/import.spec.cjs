// Import ideas from a file: a preview, duplicates skipped, add only, Undo, and nothing sent
// until the Undo time is over. Fake Supabase only; every idea here is invented.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { OUT, makeDb, device, sleep, click, goTab, get } = require('./stub.cjs');

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const idea = (n, name, area = 'Leiden', extra = {}) => ({
  id: id(n), kind: 'activity', name, category: 'Workshops & tastings', area, note: 'An invented idea.\nprice unknown · check first',
  icon: '✨', website: 'https://example.test/idea', price: '', tags: 'Creative workshops', recommended: true, draft: false, syncPending: true, locations: [], ...extra,
});
const write = (name, data) => { const file = path.join(OUT, name); fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data)); return file; };
const ideasFile = (name, ideas) => write(name, { app: 'SideQuest', type: 'ideas', version: 1, ideas });
const choose = async (page, file) => { const input = await page.$('.import-ideas input'); await input.uploadFile(file); await sleep(700); };
const text = (page, sel) => page.$eval(sel, (e) => e.textContent.trim());
const openData = async (page) => { await goTab(page, 'settings'); await click(page, '#settings-tab-data'); };
const posts = (db) => db.log.filter((line) => line.startsWith('POST /rest/v1/sidequest_activities')).length;

const mine = { id: id(900), kind: 'activity', name: 'My own pottery night', category: 'Other', area: 'Leiden', note: 'keep me', icon: '✨', draft: true };
const good = ideasFile('ideas.json', [
  idea(1, 'Moonlight lantern class'), idea(2, 'Cardboard boat regatta', 'Gouda'), idea(3, 'Sock puppet theatre', 'Haarlem', { category: 'Other', tags: 'Food & drink, puppets' }),
  idea(4, 'My own pottery night'), idea(5, 'Kite workshop with a name long enough to wrap over two lines on a small phone', 'Utrecht'),
]);

(async () => {
  const db = makeDb();
  const { browser, page } = await device(db, { storage: { 'sq-items': [mine] } });
  await openData(page);

  // Anything unexpected refuses the whole file, and a backup is pointed to Restore.
  for (const [file, expected] of [
    [write('bad.json', 'not json'), /could not be read/],
    [write('backup.json', { app: 'SideQuest', version: 1, customItems: [] }), /Restore a backup/],
    [ideasFile('link.json', [idea(1, 'A'), idea(2, 'B', 'Gouda', { website: 'javascript:alert(1)' })]), /Idea 2 has a link/],
  ]) {
    await choose(page, file);
    assert.match(await text(page, '.import-pop .pop-error'), expected);
    await click(page, '.import-pop .primary');
  }
  assert.deepEqual(await get(page, 'sq-items'), [mine]);
  console.log('ok a file with anything unexpected adds nothing');

  // The preview counts, lists and skips; Cancel adds nothing.
  await choose(page, good);
  assert.equal(await text(page, '.import-count'), '4 new, 1 already there');
  assert.equal(await page.$$eval('.import-pop > .import-list li', (e) => e.length), 4);
  assert.match(await text(page, '.import-skipped'), /My own pottery night/);
  assert.match(await text(page, '.import-backup'), /Supabase/);
  await page.screenshot({ path: path.join(OUT, 'import-preview.png') });
  await page.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true });
  await sleep(300);
  assert.ok(await page.$eval('.import-pop', (card) => card.scrollWidth <= card.clientWidth + 1), 'no sideways scrolling at 320px');
  await page.screenshot({ path: path.join(OUT, 'import-preview-320.png') });
  await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
  await click(page, '.import-pop .pop-actions button', 'Cancel');
  assert.deepEqual(await get(page, 'sq-items'), [mine]);
  console.log('ok the preview lists new ideas and skips what is there');

  // The backup button, then add, then Undo: nothing ever reaches the server.
  await choose(page, good);
  await click(page, '.import-backup button');
  await sleep(800);
  assert.match(await text(page, '.import-backup button'), /Backup downloaded/);
  await click(page, '.import-pop .primary');
  assert.equal((await get(page, 'sq-items')).length, 5);
  assert.match(await text(page, '.import-undo'), /Added 4 ideas/);
  await sleep(2500);
  assert.equal(await page.$('.status-strip'), null, 'held ideas are not announced as waiting');
  assert.ok(await page.$eval('.import-undo', (e) => e.getBoundingClientRect().right <= window.innerWidth), 'the Undo bar fits the screen');
  await click(page, '.bottom-nav button', 'Activities');
  assert.ok(await page.$('.import-undo'), 'Undo stays while moving between tabs');
  await page.screenshot({ path: path.join(OUT, 'import-undo.png') });
  await click(page, '.import-undo button');
  assert.deepEqual(await get(page, 'sq-items'), [mine]);
  assert.equal(await page.$('.import-undo'), null);
  await sleep(10000);
  assert.equal(posts(db), 0);
  assert.equal(db.activities.length, 0);
  console.log('ok Undo removes the whole import and nothing was sent');

  // Add again and let the Undo time pass: now they sync, and stay activities.
  await openData(page);
  await choose(page, good);
  await click(page, '.import-pop .primary');
  await sleep(4000);
  assert.equal(posts(db), 0, 'held back while Undo is on screen');
  await sleep(9000);
  assert.equal(await page.$('.import-undo'), null);
  assert.equal(db.activities.length, 4);
  assert.ok(db.activities.every((row) => row.price === null && /check first/.test(row.remark)));
  assert.deepEqual(await get(page, 'sq-items'), [mine]);
  await goTab(page, 'food');
  const foods = await page.$$eval('.item-card strong', (e) => e.map((x) => x.textContent));
  assert.ok(!foods.some((name) => /puppet|regatta|lantern|Kite/.test(name)), 'none became a food place');
  console.log('ok after the Undo time they sync as activities');

  // The same file again adds nothing.
  await openData(page);
  await choose(page, good);
  assert.equal(await text(page, '.import-count'), '0 new, 5 already there');
  assert.equal(await page.$('.import-pop .primary'), null);
  await click(page, '.import-pop .pop-actions button', 'Close');
  console.log('ok a second import skips everything');

  assert.deepEqual(page.errors, []);
  await browser.close();

  // Signed in and closed during the Undo time: they are still sent once that time is over.
  const closedDb = makeDb();
  const closed = await device(closedDb);
  await openData(closed.page);
  await choose(closed.page, good);
  await click(closed.page, '.import-pop .primary');
  await closed.page.reload({ waitUntil: 'networkidle0' });
  assert.equal(closedDb.activities.length, 0);
  await sleep(13000);
  assert.equal(closedDb.activities.length, 5);
  await closed.browser.close();
  console.log('ok closing the app during the Undo time only delays the sending');

  // Signed out, and the app is closed before the Undo time is over: the ideas are simply there.
  const local = await device(makeDb(), { signedIn: false });
  await openData(local.page);
  await choose(local.page, good);
  assert.equal(await local.page.$('.import-backup'), null);
  await click(local.page, '.import-pop .primary');
  await local.page.reload({ waitUntil: 'networkidle0' });
  await sleep(1000);
  assert.equal((await get(local.page, 'sq-items')).length, 5);
  assert.deepEqual(local.page.errors, []);
  await local.browser.close();
  console.log('ok signed out, ideas stay on the device');
})().catch((error) => { console.error(error); process.exit(1); });
