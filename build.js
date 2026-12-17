// Runs on Cloudflare Pages at every publish: node build.js  ->  output folder: dist
// It merges everything edited in the CMS (content/) into the pages.
const fs = require('fs'), path = require('path');
const root = __dirname, dist = path.join(root, 'dist');
const readJson = (p, fallback) => {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { console.warn('Skipped ' + p + ': ' + e.message); return fallback; }
};

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const settings = readJson(path.join(root, 'content/settings.json'), {});
const dir = path.join(root, 'content/projects');
const projects = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
  .filter(f => f.endsWith('.json'))
  .map(f => ({ slug: f.replace(/\.json$/, ''), ...readJson(path.join(dir, f), {}) }))
  .filter(p => p.title)
  .sort((a, b) =>
    (a.order ?? 999) - (b.order ?? 999) ||
    (Number(b.year) || 0) - (Number(a.year) || 0) ||
    a.title.localeCompare(b.title));

const json = JSON.stringify({ settings, projects }).replace(/</g, '\\u003c');
const tag = '<script id="site-data" type="application/json">' + json + '</script>';

for (const page of ['index.html', 'contact.html']) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  if (!html.includes('<!--SITE_DATA-->')) throw new Error(page + ' is missing <!--SITE_DATA-->');
  fs.writeFileSync(path.join(dist, page), html.replace('<!--SITE_DATA-->', () => tag));
}
for (const f of ['styles.css', 'main.js', 'favicon.svg']) fs.copyFileSync(path.join(root, f), path.join(dist, f));
if (fs.existsSync(path.join(root, 'uploads'))) fs.cpSync(path.join(root, 'uploads'), path.join(dist, 'uploads'), { recursive: true });
fs.writeFileSync(path.join(dist, '_headers'), '/uploads/*\n  Cache-Control: public, max-age=86400\n');
console.log('Built ' + projects.length + ' project(s) into dist/');
