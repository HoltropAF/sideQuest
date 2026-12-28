// Feedback goes to the shared table marked as SideQuest's, once, and waits when it must.
const assert = require('node:assert/strict');
const { UID, makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const send = async (page, text) => {
  await click(page, '.settings-row', 'Send feedback');
  await page.type('[role=dialog] textarea', text);
  await click(page, '[role=dialog] button[type=submit]');
  await sleep(1200);
};
(async () => {
  const db = makeDb();
  const { browser, page } = await device(db);
  await goTab(page, 'settings');
  await click(page, '#settings-tab-general');
  await send(page, 'The map is slow');
  assert.equal(db.feedback.length, 1);
  const [row] = db.feedback;
  assert.deepEqual([row.user_id, row.kind, row.message, row.context.app], [UID, 'bug', 'The map is slow', 'sidequest']);
  assert.equal('status' in row, false);
  console.log('ok feedback is sent with the sidequest mark');
  db.down = true;
  await send(page, 'Second note');
  await sleep(9000);
  assert.equal((await get(page, 'sq-feedback-queue')).length, 1);
  db.down = false;
  await goTab(page, 'home');
  await goTab(page, 'settings');
  await sleep(1500);
  assert.equal(db.feedback.length, 2);
  assert.deepEqual(await get(page, 'sq-feedback-queue'), []);
  console.log('ok a message that could not be sent waits and goes once');
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
