'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { convertTxtToMd } = require('../source/js/txt-to-md.js');

const args = process.argv.slice(2);
const postMode = args.includes('--post');
const autoSpace = args.includes('--space');
const files = args.filter(arg => !arg.startsWith('--'));

if (!files.length || args.includes('--help') || args.includes('-h')) {
  process.stdout.write('用法：node tools/txt-to-md.cjs <文件.txt> [更多.txt] [--post] [--space]\n');
  process.stdout.write('  --post   生成带 Hexo Front-Matter 的博客文章并保存到 source/_posts/\n');
  process.stdout.write('  --space  自动整理中英文之间空格\n');
  process.exit(files.length ? 0 : 1);
}

const postsDir = path.resolve(__dirname, '..', 'source', '_posts');

function decodeBuffer(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch (_) {
    try {
      return new TextDecoder('gb18030').decode(buffer);
    } catch (_) {
      return buffer.toString('utf8');
    }
  }
}

for (const inputArg of files) {
  const inputPath = path.resolve(inputArg);
  if (!fs.existsSync(inputPath)) {
    process.stderr.write(`未找到文件：${inputPath}\n`);
    process.exitCode = 1;
    continue;
  }
  const raw = decodeBuffer(fs.readFileSync(inputPath));
  const result = convertTxtToMd(raw, {
    frontMatter: postMode,
    autoSpace,
    fileName: path.basename(inputPath)
  });
  const outPath = postMode
    ? path.join(postsDir, result.suggestedFileName)
    : path.join(path.dirname(inputPath), result.suggestedFileName);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, result.markdown, 'utf8');
  process.stdout.write(`已生成：${outPath}（${result.stats.chars} 字）\n`);
}
