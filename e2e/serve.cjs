// Builds the app and serves it with the headers from vercel.json, as in production.
const { execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.join(__dirname, '..');
const headers = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).headers[0].headers;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown', '.json': 'application/json' };

function build(dist) {
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dist, '--emptyOutDir'], {
    cwd: root, stdio: 'ignore', env: { ...process.env, VITE_SUPABASE_URL: 'https://stub.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'stub-key' },
  });
}

// overrides: served path to a file that replaces the built one; may change while running.
async function serve(dist, port, overrides = {}) {
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(request.url.split('?')[0]);
    let file = overrides[name] || path.join(dist, name);
    if (!overrides[name] && (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory())) {
      // A missing file is a 404; any other address is the app.
      if (path.extname(name)) { response.statusCode = 404; return response.end(); }
      file = path.join(dist, 'index.html');
    }
    for (const { key, value } of headers) response.setHeader(key, value);
    response.setHeader('Content-Type', types[path.extname(name) || '.html'] || 'application/octet-stream');
    response.setHeader('Cache-Control', 'no-cache');
    response.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return { close: () => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }) };
}
module.exports = { build, serve, root };
