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
  .map(f => ({ ...readJson(path.join(dir, f), {}), slug: f.replace(/\.json$/, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'project' }))
  .filter(p => p.title)
  .sort((a, b) =>
    (a.order ?? 999) - (b.order ?? 999) ||
    (Number(b.year) || 0) - (Number(a.year) || 0) ||
    a.title.localeCompare(b.title));

const dataTag = (current) => '<script id="site-data" type="application/json">' +
  JSON.stringify({ settings, projects, current }).replace(/</g, '\\u003c') + '</script>';
const escAttr = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

for (const page of ['index.html', 'contact.html', 'work.html']) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  if (!html.includes('<!--SITE_DATA-->')) throw new Error(page + ' is missing <!--SITE_DATA-->');
  fs.writeFileSync(path.join(dist, page), html.replace('<!--SITE_DATA-->', () => dataTag(null)));
}

// One page per project: /work/<name>
const tpl = fs.readFileSync(path.join(root, 'project.html'), 'utf8');
const siteName = settings.siteName || 'Jeff Filmz';
fs.mkdirSync(path.join(dist, 'work'), { recursive: true });
for (const p of projects) {
  const desc = (p.description || p.subtitle || siteName).replace(/\s+/g, ' ').slice(0, 160);
  const html = tpl
    .replace(/\{\{TITLE\}\}/g, () => escAttr(p.title + ' | ' + siteName))
    .replace(/\{\{DESC\}\}/g, () => escAttr(desc))
    .replace('<!--SITE_DATA-->', () => dataTag(p.slug));
  fs.writeFileSync(path.join(dist, 'work', p.slug + '.html'), html);
}
for (const f of ['styles.css', 'main.js', 'favicon.svg']) fs.copyFileSync(path.join(root, f), path.join(dist, f));
if (fs.existsSync(path.join(root, 'uploads'))) fs.cpSync(path.join(root, 'uploads'), path.join(dist, 'uploads'), { recursive: true });
fs.writeFileSync(path.join(dist, '_headers'), '/uploads/*\n  Cache-Control: public, max-age=86400\n');
console.log('Built ' + projects.length + ' project(s) into dist/');
