// Writes the pages of docs/wiki into a checkout of the GitHub wiki:
//   node scripts/wiki.cjs ../sideQuest.wiki
// A wiki names its pages with spaces, shows that name as the title, and links without ".md".
const fs = require('fs'), path = require('path');

const from = path.join(__dirname, '../docs/wiki'), to = process.argv[2];
const REPO = 'https://github.com/HoltropAF/sideQuest/blob/main/';
if (!to || !fs.existsSync(path.join(to, '.git'))) { console.error('Give the folder of a checkout of the wiki.'); process.exit(1); }

const pages = fs.readdirSync(from).filter((name) => name.endsWith('.md'));
for (const name of pages) {
  const text = fs.readFileSync(path.join(from, name), 'utf8')
    .replace(/^# .+\n+/, '')
    .replace(/\]\(\.\.\/\.\.\//g, `](${REPO}`)
    .replace(/\]\(([A-Z][A-Za-z-]+)\.md(#[\w-]+)?\)/g, (_, page, part = '') => `](${page}${part})`);
  const missing = [...text.matchAll(/images\/([\w-]+\.png)/g)].map((found) => found[1]).filter((image) => !fs.existsSync(path.join(from, 'images', image)));
  if (missing.length) { console.error(`${name} shows pictures that are not there: ${missing.join(', ')}`); process.exit(1); }
  fs.writeFileSync(path.join(to, name.startsWith('_') ? name : name.replace(/-/g, ' ')), text);
}
fs.cpSync(path.join(from, 'images'), path.join(to, 'images'), { recursive: true });
console.log(`${pages.length} pages written`);
