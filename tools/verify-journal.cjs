'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// 1. All local links & assets on homepage must exist
const links = [...new Set([...html.matchAll(/(?:href|src|data-src)="(\/[^"#]*)"/g)].map(m => m[1]))];
const missing = links.filter(link => !fs.existsSync(path.join(root, link.endsWith('/') ? link + 'index.html' : link)));
assert.deepEqual(missing, [], 'Homepage links and local resources must exist');

// 2. Core kinetic 3D studio components must be present
assert(html.includes('/css/boki-studio.css') && html.includes('/js/disc-stage.js') && html.includes('/js/boki-kinetic.js'), 'New 3D kinetic studio assets must be loaded');
assert(html.includes('id="intro-curtain"') && html.includes('id="intro-counter"'), 'Opening architectural curtain must be present');
assert(html.includes('id="disc-canvas"') && html.includes('class="disc-switcher"'), '3D optical disc stage and switcher must be present');
assert(html.includes('id="physics-pit"'), 'Interactive physics tag pit must be present');
assert(html.includes('class="md-studio-dialog"') && html.includes('/js/txt-to-md.js') && html.includes('/js/md-studio.js'), 'TXT-to-Markdown studio must be wired');
assert(html.includes('data-src="/music/rasen-acoustic.mp3"') && fs.existsSync(path.join(root, 'music', 'rasen-acoustic.mp3')), 'Audio track must be wired and present');

// 3. Domain, SEO, Feed, Sitemap, and CNAME
assert(fs.existsSync(path.join(root, 'CNAME')) && fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim() === 'zpf2234.com', 'CNAME must point to zpf2234.com');
assert(html.includes('https://zpf2234.com/'), 'Canonical/OG URLs must point to zpf2234.com');
assert(html.includes('property="og:title"') && html.includes('name="twitter:card"'), 'Social metadata must be present');
assert(fs.existsSync(path.join(root, 'atom.xml')) && fs.existsSync(path.join(root, 'sitemap.xml')), 'Atom feed and sitemap must be generated');

// 4. Inner pages must use unified theme and have zero broken external Anzhiyu default URLs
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
  layout: 'boki-3d-kinetic'
}, null, 2));
