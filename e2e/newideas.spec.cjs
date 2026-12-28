// Ideas that come from outside: shared from another app, or written by an AI. Also sharing
// one yourself, and the line that says why an idea is suggested. Invented data.
const assert = require('node:assert/strict');
const { APP } = { APP: 'http://127.0.0.1:5198' };
const { makeDb, device, sleep, get, click, goTab } = require('./stub.cjs');
const own = (id, name, category, area) => ({ id, name, category, area, kind: 'activity', note: 'my own note', icon: '✨', recommended: true, locations: [], photo: '' });
const text = (page, selector) => page.$eval(selector, (e) => e.textContent.trim());
(async () => {
  const db = makeDb();
  const { browser, page } = await device(db, { signedIn: false, storage: { 'sq-starter': false, 'sq-items': [own('k1', 'String kit', 'At home', 'Thuis')] } });

  // From another app: the installed app is opened with what was shared.
  await page.goto(`${APP}/?shared_title=Paper%20museum&shared_text=${encodeURIComponent('Go here https://paper.example/visit?utm_source=x')}`, { waitUntil: 'networkidle0' });
  await sleep(800);
  assert.match(await text(page, '.shared-pop'), /Paper museum/);
  assert.ok(!page.url().includes('shared_'), 'a reload does not add it again');
  await click(page, '.shared-pop button', 'It’s an activity');
  await sleep(500);
  assert.equal(await page.$eval('input[name=name]', (e) => e.value), 'Paper museum');
  assert.equal(await page.$eval('input[name=website]', (e) => e.value), 'https://paper.example/visit');
  assert.equal((await get(page, 'sq-items')).filter((item) => item.draft).length, 1, 'kept as a draft at once');
  await page.keyboard.press('Escape'); await sleep(400);
  console.log('ok something shared from another app becomes a draft');

  // The answer of an AI, words around it and all.
  await goTab(page, 'settings');
  await click(page, '#settings-tab-data');
  await click(page, '.fold summary', 'Restore or import');
  await click(page, '.settings-row', 'Add ideas with AI');
  const answer = 'Here:\n```json\n' + JSON.stringify({ type: 'ai-ideas', ideas: [{ name: 'Mug painting', kind: 'activity', category: 'Workshops & tastings', town: 'Utrecht', price: 35 }, { name: 'Noodle bar', kind: 'food', category: 'Restaurant', town: 'Breda' }, { name: 'String kit', town: 'Thuis' }] }) + '\n```';
  await page.evaluate((value) => { const box = document.querySelector('.ai-answer textarea'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, value); box.dispatchEvent(new Event('input', { bubbles: true })); }, answer);
  await sleep(200);
  await click(page, '.ai-pop .primary');
  await sleep(400);
  assert.equal(await text(page, '.import-count'), '2 new, 1 already there');
  await click(page, '.import-pop .primary');
  await sleep(400);
  const names = (await get(page, 'sq-items')).filter((item) => !item.draft).map((item) => `${item.kind}:${item.name}`);
  assert.deepEqual(names, ['activity:String kit', 'activity:Mug painting', 'food:Noodle bar']);
  assert.equal(db.log.length, 0, 'nothing is sent without an account');
  console.log('ok the answer of an AI is checked, shown and added');

  // Sharing shows the card, and never the note.
  await goTab(page, 'activity');
  await click(page, '.card-main', 'String kit');
  await click(page, '.detail-share');
  await sleep(1500);
  assert.ok(await page.$('.share-card img'), 'the card is made');
  assert.ok(!(await page.evaluate(async () => (await import('/src/shareCard.ts')).shareText({ name: 'String kit', area: 'Thuis', note: 'my own note' }))).includes('my own note'));
  await page.keyboard.press('Escape'); await sleep(300); await page.keyboard.press('Escape'); await sleep(300);
  console.log('ok an idea can be shared without its note');

  await click(page, '.bottom-nav .home-button');
  await sleep(500);
  assert.ok((await text(page, '.home-pick-main small')).length > 3, 'the suggestion says why or what');
  assert.deepEqual(page.errors, []);
  console.log('ok the suggestion has a line under it');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
