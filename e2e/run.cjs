// Starts the app against the fake Supabase and runs every *.spec.cjs, or those named.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const PORT = 5198;
const run = (args, options = {}) => new Promise((resolve) => spawn(process.execPath, args, { cwd: root, stdio: 'inherit', ...options }).on('exit', resolve));

async function up(url) {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url)).ok) return; } catch { /* not listening yet */ }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('The app did not start');
}

(async () => {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: root,
    stdio: 'ignore',
    // As the author's own site, which has Send feedback and takes no new accounts.
    // Never a real project: the checks answer this address themselves.
    env: { ...process.env, VITE_SUPABASE_URL: 'http://supabase.stub', VITE_SUPABASE_PUBLISHABLE_KEY: 'stub-key', SQ_OWNER_BUILD: '1' },
  });
  let failed = [];
  try {
    await up(`http://127.0.0.1:${PORT}/`);
    const wanted = process.argv.slice(2);
    const specs = fs.readdirSync(__dirname).filter((f) => f.endsWith('.spec.cjs') && (!wanted.length || wanted.some((w) => f.startsWith(w))));
    for (const spec of specs) {
      console.log(`\n== ${spec}`);
      if (await run([path.join('e2e', spec)], { timeout: 300000 })) failed.push(spec);
    }
  } finally {
    server.kill();
  }
  console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : '\nAll browser checks passed');
  process.exit(failed.length ? 1 : 0);
})();
