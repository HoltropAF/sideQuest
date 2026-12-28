// Writes the pages of docs/wiki into a checkout of the GitHub wiki:
//   node scripts/wiki.cjs ../sideQuest.wiki
// A wiki names its pages with spaces and shows that name as the title. Links are written
// out in full, because a relative one breaks on the wiki's front page. The pictures come from
// this repository, so the wiki is text only and can also be pasted in by hand.
const fs = require('fs'), path = require('path');

const from = path.join(__dirname, '../docs/wiki'), to = process.argv[2];
const SITE = 'https://github.com/HoltropAF/sideQuest', REPO = `${SITE}/blob/main/`;
if (!to || !fs.existsSync(path.join(to, '.git'))) { console.error('Give the folder of a checkout of the wiki.'); process.exit(1); }

const pages = fs.readdirSync(from).filter((name) => name.endsWith('.md'));
for (const name of pages) {
  const text = fs.readFileSync(path.join(from, name), 'utf8')
    .replace(/^# .+\n+/, '')
    .replace(/\]\(\.\.\/\.\.\//g, `](${REPO}`)
    .replace(/(\]\(|href=")([A-Z][A-Za-z-]+)\.md(#[\w-]+)?(?=[)"])/g, (_, start, page, part = '') => `${start}${SITE}/wiki/${page}${part}`)
    .replace(/src="\.\.\//g, `src="${SITE}/raw/main/docs/`);
  const online = text.replace(/images\/([\w-]+\.png)/g, `${SITE}/raw/main/docs/wiki/images/$1`);
  const missing = [...text.matchAll(/images\/([\w-]+\.png)/g)].map((found) => found[1]).filter((image) => !fs.existsSync(path.join(from, 'images', image)));
  if (missing.length) { console.error(`${name} shows pictures that are not there: ${missing.join(', ')}`); process.exit(1); }
  fs.writeFileSync(path.join(to, name.startsWith('_') ? name : name.replace(/-/g, ' ')), online);
}
console.log(`${pages.length} pages written`);
