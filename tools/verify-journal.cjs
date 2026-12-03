'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const links = [...new Set([...html.matchAll(/(?:href|src|data-src)="(\/[^"#?]*)(?:\?[^"#]*)?"/g)].map(m => m[1]))];
const missing = links.filter(link => !fs.existsSync(path.join(root, link.endsWith('/') ? link + 'index.html' : link)));
assert.deepEqual(missing, [], 'Homepage links and local resources must exist');

assert(html.includes('/css/boki-studio.css') && html.includes('/js/work-sculptures.js') && html.includes('/js/particle-stage.js') && html.includes('/js/boki-kinetic.js'), 'Kinetic editorial assets must be loaded');
assert(html.includes('id="corridor-world"') && html.includes('id="transit"'), '3D .world camera rig and FLIP transit layer must be present');
assert(html.includes('id="loader"') && html.includes('id="loader-counter"'), 'Preloader curtain must be present');
assert(html.includes('id="gl"') && html.includes('hero-petal'), 'Particle canvas and petals must be present');
assert(html.includes('id="work"') && html.includes('id="bridge"') && html.includes('id="index"'), 'Corridor, bridge, and paper index sections must be present');
assert(html.includes('id="physics-pit"') && html.includes('id="detail-drawer"'), 'Physics pit and split detail drawer must be present');
assert(html.includes('class="md-studio-dialog"') && html.includes('/js/txt-to-md.js') && html.includes('/js/md-studio.js'), 'TXT-to-Markdown studio must be wired');
assert(html.includes('data-src="/music/rasen-acoustic.mp3"') && fs.existsSync(path.join(root, 'music', 'rasen-acoustic.mp3')), 'Audio track must be wired and present');

assert(fs.existsSync(path.join(root, 'CNAME')) && fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim() === 'zpf2234.com', 'CNAME must point to zpf2234.com');
assert(html.includes('https://zpf2234.com/'), 'Canonical/OG URLs must point to zpf2234.com');
assert(fs.existsSync(path.join(root, 'atom.xml')) && fs.existsSync(path.join(root, 'sitemap.xml')), 'Atom feed and sitemap must be generated');

const pages = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.html')) pages.push(file);
  }
}
walk(root);

for (const page of pages) {
  const pageHtml = fs.readFileSync(page, 'utf8');
  assert(!pageHtml.includes('bu.dusays.com'), 'Broken bu.dusays.com reference must not appear in ' + page);
  assert(!pageHtml.includes('qrcode-weichat.png'), 'Broken elemecdn QR code must not appear in ' + page);
  assert(!pageHtml.includes('"//local-search.xml"'), 'Malformed //local-search.xml path must not appear in ' + page);
  if (page !== path.join(root, 'index.html')) {
    assert(pageHtml.includes('/css/journey-reading.css'), 'Unified reading stylesheet missing on ' + page);
  }
}

console.log(JSON.stringify({
  checkedPages: pages.length,
  checkedLocalLinks: links.length,
  missing,
  layout: 'boki-ultramarine-kinetic'
}, null, 2));
