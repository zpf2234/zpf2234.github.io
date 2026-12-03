'use strict';

// Custom editorial kinetic homepage generator.
// Hexo continues to generate every post, /notes/ index, taxonomy, sitemap, and Atom feed.
const path = require('node:path');

function stripHtml(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

hexo.extend.generator.register('journey-home', function (locals) {
  const rawPosts = locals.posts.sort('-date').toArray().filter(post => post.published !== false);

  const posts = rawPosts.map(post => {
    const plain = stripHtml(post.content);
    const charCount = plain.replace(/\s+/g, '').length;
    const readMinutes = Math.max(1, Math.round(charCount / 360));
    const catNode = post.categories && typeof post.categories.first === 'function' ? post.categories.first() : null;
    const category = catNode ? catNode.name : '随记';
    const tags = post.tags && typeof post.tags.toArray === 'function'
      ? post.tags.toArray().map(t => t.name).slice(0, 3)
      : [];
    const desc = String(post.description || '').trim() || plain;
    const excerpt = desc.length > 74 ? desc.slice(0, 73).trimEnd() + '…' : desc;

    return {
      title: post.title,
      url: '/' + post.path.replace(/^\//, ''),
      dateIso: post.date.format('YYYY-MM-DD'),
      dateFull: post.date.format('YYYY.MM.DD'),
      dateShort: post.date.format('MM.DD'),
      year: post.date.format('YYYY'),
      category,
      tags,
      excerpt,
      charCount,
      readMinutes
    };
  });

  const catMap = new Map();
  for (const p of posts) {
    catMap.set(p.category, (catMap.get(p.category) || 0) + 1);
  }
  const categories = [...catMap.entries()].map(([name, count]) => ({ name, count }));
  const totalChars = posts.reduce((sum, p) => sum + p.charCount, 0);

  const template = path.join(hexo.base_dir, 'templates/journey.ejs');
  const html = hexo.render.renderSync({ path: template }, {
    blog: hexo.config,
    posts,
    categories,
    count: posts.length,
    totalChars,
    year: new Date().getFullYear()
  });

  return { path: 'index.html', data: html };
});

// Strip Anzhiyu's default elemecdn reward QR markup from inner pages when reward is disabled.
hexo.extend.filter.register('after_render:html', function (html) {
  return String(html || '').replace(/<div class="console-card-group-reward">[\s\S]*?<\/ul><\/div>/g, '');
});
