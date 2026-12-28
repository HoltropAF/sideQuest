// Fun & motion: celebrations once, reduced motion, seasons, easter eggs, dice, backup.
const assert = require('node:assert/strict');
const { makeDb, device, sleep, click, goTab, get } = require('./stub.cjs');

const canvases = (page) => page.$$eval('.fun-canvas', (e) => e.length);
async function logFirst(page, name) {
  await goTab(page, 'activity');
  await click(page, '.card-main', name);
  await click(page, 'button', 'Log visit');
  await click(page, '.form-sheet button[type=submit]');
  await sleep(500);
}
const first = (page) => page.$eval('.item-card h3, .item-card strong', (e) => e.textContent.trim());

(async () => {
  // A first visit celebrates once, and is remembered.
  let { browser, page } = await device(makeDb(), { signedIn: false });
  await goTab(page, 'activity');
  const name = await first(page);
  await logFirst(page, name);
  assert.ok(await get(page, 'sq-celebrated'), 'the first visit is remembered');
  assert.ok((await get(page, 'sq-celebrated')).includes('first-visit'));
  assert.ok(await page.$('.fun-toast'), 'a line of text is shown');
  console.log('ok a first visit is celebrated and remembered');
  await sleep(3500);
  const kept = (await get(page, 'sq-celebrated')).length;
  await goTab(page, 'activity');
  await click(page, '.card-main', name);
  await click(page, 'button', 'Log again');
  await click(page, '.form-sheet button[type=submit]');
  await sleep(400);
  assert.equal((await get(page, 'sq-celebrated')).length, kept);
  // No milestone is repeated; the only line now is the badge for going back.
  assert.match(await page.$eval('.fun-toast', (e) => e.textContent), /badges?\b/i);
  console.log('ok milestones show once');

  // Settings group, findable by search.
  await goTab(page, 'settings');
  await page.evaluate(() => document.getElementById('settings-tab-look').click());
  await sleep(300);
  assert.ok(await page.$('.fun-settings'));
  // The search is on the General tab.
  await page.evaluate(() => document.getElementById('settings-tab-general').click());
  await sleep(300);
  await page.type('.settings-search input', 'haptics');
  await sleep(200);
  assert.ok((await page.$$eval('.settings-results b', (e) => e.map((x) => x.textContent))).includes('Haptics'));
  console.log('ok Fun & motion is in Settings and found by search');
  assert.deepEqual(page.errors, []);
  await browser.close();

  // Reduced motion (the device's): nothing plays, text still shows, dice picks at once.
  ({ browser, page } = await device(makeDb(), { signedIn: false }));
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(800);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), 'reduced');
  await goTab(page, 'activity');
  await logFirst(page, await first(page));
  assert.equal(await canvases(page), 0, 'no confetti under reduced motion');
  await goTab(page, 'home');
  const shown = () => page.$eval('.home-pick-main strong', (e) => e.textContent);
  const before = await shown();
  await click(page, '.home-another');
  assert.notEqual(await shown(), before, 'the dice shows another idea at once');
  console.log('ok reduced motion: no effects, text only, instant dice');
  await browser.close();

  // The app's own setting does the same.
  ({ browser, page } = await device(makeDb(), { signedIn: false, storage: { 'sq-fun': { reduce: 'always' } } }));
  assert.equal(await page.evaluate(() => document.documentElement.dataset.motion), 'reduced');
  await browser.close();

  // Seasons at 320px with large text: no sideways scrolling, nothing blocks taps.
  for (const season of ['snow', 'halloween', 'valentine', 'easter', 'kingsday', 'sinterklaas', 'birthday', 'newyear']) {
    ({ browser, page } = await device(makeDb(), { signedIn: false }));
    await page.setViewport({ width: 320, height: 640, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.goto(`http://127.0.0.1:5198/?season=${season}`, { waitUntil: 'networkidle0' });
    await sleep(1500);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.season), season);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    assert.ok(!wide, `${season} causes sideways scrolling`);
    const blocking = await page.$$eval('.fun-canvas, .season-tint, .season-bat', (e) => e.filter((x) => getComputedStyle(x).pointerEvents !== 'none').length);
    assert.equal(blocking, 0, `${season} blocks taps`);
    if (season === 'snow') assert.equal(await canvases(page), 1);
    assert.deepEqual(page.errors, [], season);
    await browser.close();
  }
  console.log('ok every season fits 320px, lets taps through and starts and stops cleanly');

  // Easter eggs: the version number, seven times.
  ({ browser, page } = await device(makeDb(), { signedIn: false }));
  await goTab(page, 'settings');
  for (let i = 0; i < 7; i++) { await page.evaluate(() => document.querySelector('.version-line').click()); await sleep(60); }
  await sleep(300);
  assert.equal(await get(page, 'sq-secret'), true);
  assert.equal(await get(page, 'sq-accent'), 'aurora-teal');
  console.log('ok seven taps on the version unlock the secret theme');
  // Birthday: stored as month and day only, in the backup, gone with Delete all.
  await page.evaluate(() => document.getElementById('settings-tab-account').click());
  await sleep(300);
  await click(page, '.settings-row', 'Birthday');
  await page.select('.birthday-fields select', '3');
  await page.type('.birthday-fields input[max="31"]', '9');
  await click(page, '.pop-card .primary');
  await sleep(200);
  assert.equal(await get(page, 'sq-birthday'), '03-09');
  const backup = await page.evaluate(async () => {
    const mod = await import('/src/fun/backupFun.ts');
    return mod.exportFun();
  });
  assert.equal(backup.birthday, '03-09');
  assert.equal(backup.birthYear, null);
  // A date that does not exist is refused; with a year, the year is kept apart from the day.
  await click(page, '.settings-row', 'Birthday');
  await page.type('.birthday-fields input[min="1900"]', '1899');
  await click(page, '.pop-card .primary');
  assert.match(await page.$eval('.pop-card .pop-error', (e) => e.textContent), /not a real date/);
  await page.click('.birthday-fields input[min="1900"]', { count: 3 });
  await page.type('.birthday-fields input[min="1900"]', '1990');
  await click(page, '.pop-card .primary');
  await sleep(200);
  assert.equal(await get(page, 'sq-birth-year'), 1990);
  assert.equal(await get(page, 'sq-birthday'), '03-09');
  // Restoring takes only valid values, and a backup without this part changes nothing.
  await page.evaluate(async () => {
    const mod = await import('/src/fun/backupFun.ts');
    mod.restoreFun({ birthday: '12-25', celebrated: ['first-visit', 5] });
    mod.restoreFun({ birthday: '13-45' });
    mod.restoreFun(undefined);
  });
  assert.equal(await get(page, 'sq-birthday'), '12-25');
  // The restored backup had another day and no year, so the old year does not carry over.
  assert.equal(await get(page, 'sq-birth-year'), null);
  assert.deepEqual(await get(page, 'sq-celebrated'), ['first-visit']);
  console.log('ok a birthday is kept as month and day, and goes into a backup');
  assert.deepEqual(page.errors, []);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
