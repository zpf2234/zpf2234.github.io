'use strict';

const assert = require('node:assert/strict');
const { convertTxtToMd, renderMarkdownPreview } = require('../source/js/txt-to-md.js');

const fixedNow = new Date('2026-12-03T12:30:00Z'); // 2026-12-03 20:30:00 Asia/Shanghai

// 1. Pure Markdown conversion from Chinese TXT note
const sample = [
  '周末折腾记录',
  '',
  '一、为什么要做自动转 MD',
  '平时在记事本写完纯文本，直接粘贴进来就能整理成 Markdown。',
  '',
  '1.1 支持的列表格式',
  '• 第一条无序项',
  '1、第一条有序项',
  '[x] 完成域名解析',
  '[ ] 绑定自定义域名',
  '',
  '提示：所有转换都在浏览器本地执行。',
  '',
  '【命令记录】',
  'npm run build',
  'git push origin main',
  '',
  '项目\t状态',
  'zpf2234.com\t待解析',
  'TXT转MD\t已就绪',
  '',
  '访问地址：https://zpf2234.com'
].join('\n');

const pure = convertTxtToMd(sample, { frontMatter: false, now: fixedNow });
assert(pure.markdown.startsWith('# 周末折腾记录\n'), 'Lead title should become H1 in pure mode');
assert(pure.markdown.includes('## 一、为什么要做自动转 MD'), 'Chinese section number should become H2');
assert(pure.markdown.includes('### 1.1 支持的列表格式'), 'Numbered subsection should become H3');
assert(pure.markdown.includes('- 第一条无序项'), 'Bullet should normalize to dash');
assert(pure.markdown.includes('1. 第一条有序项'), 'Chinese ordered list should normalize');
assert(pure.markdown.includes('- [x] 完成域名解析') && pure.markdown.includes('- [ ] 绑定自定义域名'), 'Tasks should normalize');
assert(pure.markdown.includes('> **提示：** 所有转换都在浏览器本地执行。'), 'Callout should become blockquote');
assert(pure.markdown.includes('## 命令记录'), 'Bracketed title should become H2');
assert(pure.markdown.includes('```bash\nnpm run build\ngit push origin main\n```'), 'Shell lines should wrap in bash fence');
assert(pure.markdown.includes('| 项目 | 状态 |\n| --- | --- |\n| zpf2234.com | 待解析 |\n| TXT转MD | 已就绪 |'), 'Tab rows should convert to GFM table');
assert(pure.markdown.includes('<https://zpf2234.com>'), 'Bare URL should become autolink');

// 2. Hexo Front-Matter mode avoids duplicate H1 and fills metadata
const post = convertTxtToMd(sample, {
  frontMatter: true,
  category: '工具折腾',
  tags: 'Hexo, Markdown',
  now: fixedNow
});
assert(post.markdown.startsWith('---\ntitle: "周末折腾记录"\n'), 'Front-matter should capture lead title');
assert(post.markdown.includes('date: 2026-12-03 20:30:00'), 'Front-matter should use Shanghai time');
assert(post.markdown.includes('categories:\n  - "工具折腾"'), 'Category should be included');
assert(post.markdown.includes('tags: ["Hexo","Markdown"]'), 'Tags should be serialized as JSON array');
assert(!post.markdown.includes('\n# 周末折腾记录'), 'Front-matter mode should not duplicate H1');
assert.equal(post.suggestedFileName, '2026-12-03-2030.md', 'Blog post filename should follow date-stamp convention when title is non-ASCII');

// 3. Auto spacing protects URLs and inline code
const spaced = convertTxtToMd('用Hexo搭建`zpf2234.com`站点，见 https://zpf2234.com/notes/', {
  frontMatter: false,
  autoSpace: true,
  now: fixedNow
});
assert(spaced.markdown.includes('用 Hexo 搭建 `zpf2234.com` 站点'), 'CJK-Latin spacing should work around inline code');
assert(spaced.markdown.includes('<https://zpf2234.com/notes/>'), 'URL must remain intact with autoSpace enabled');

// 4. Safe HTML preview escapes raw HTML tags (no XSS)
const preview = renderMarkdownPreview(post.markdown + '\n<script>alert(1)</script>');
assert(preview.includes('md-preview-fm') && preview.includes('<table>') && preview.includes('<pre class="md-preview-code" data-lang="bash">'), 'Preview should render metadata, tables, and code blocks');
assert(!preview.includes('<script>alert(1)</script>'), 'Preview must escape raw HTML');

console.log('PASS: txt-to-md conversion, front-matter, auto-space, filename, and safe HTML preview');
