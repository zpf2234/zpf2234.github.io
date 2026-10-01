'use strict';

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');

const root = path.resolve(__dirname, '..');
const postsDir = path.join(root, 'source', '_posts');
const templatePath = path.join(__dirname, 'post-template.md');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const help = args.includes('--help') || args.includes('-h');
const titleArg = args.find(arg => !arg.startsWith('--'));

if (help) {
  stdout.write('用法：npm run new:post [-- "文章标题"]\n');
  stdout.write('可选：--dry-run 只预览生成结果，不创建文件。\n');
  process.exit(0);
}

function shanghaiNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return {
    day: `${values.year}-${values.month}-${values.day}`,
    stamp: `${values.hour}${values.minute}`,
    frontmatter: `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`
  };
}

function yamlString(value) {
  return JSON.stringify(value);
}

function filenameSlug(input, fallback) {
  if (!input.trim()) return fallback;
  const result = input.normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!result) throw new Error('网址名请使用英文字母或数字，或留空使用时间编号。');
  return result;
}

function nextAvailablePath(baseName) {
  let suffix = 1;
  let candidate;
  do {
    candidate = path.join(postsDir, `${baseName}${suffix === 1 ? '' : `-${suffix}`}.md`);
    suffix += 1;
  } while (fs.existsSync(candidate));
  return candidate;
}

async function main() {
  const reader = readline.createInterface({ input: stdin, output: stdout });
  const ask = async (label, defaultValue = '') => {
    const hint = defaultValue ? ` [${defaultValue}]` : '';
    const answer = (await reader.question(`${label}${hint}：`)).trim();
    return answer || defaultValue;
  };

  try {
    const title = (titleArg || await ask('文章标题')).trim();
    if (!title) throw new Error('文章标题不能为空。');

    const now = shanghaiNow();
    const slugInput = await ask('网址名（英文；留空按时间命名）');
    const slug = filenameSlug(slugInput, now.stamp);
    const category = await ask('分类', '技术笔记');
    const tagsInput = await ask('标签（用逗号分隔；可留空）');
    const description = await ask('简介（可留空）');
    const cover = await ask('封面路径', '/img/journal-cover.svg');
    const tags = tagsInput.split(/[,，]/).map(tag => tag.trim()).filter(Boolean);
    const filename = nextAvailablePath(`${now.day}-${slug}`);

    const replacements = {
      TITLE: yamlString(title),
      DATE: now.frontmatter,
      CATEGORY: yamlString(category),
      TAGS: JSON.stringify(tags),
      DESCRIPTION: yamlString(description),
      COVER: yamlString(cover)
    };
    const template = fs.readFileSync(templatePath, 'utf8');
    const content = template.replace(/\{\{([A-Z]+)\}\}/g, (match, key) => replacements[key] ?? match);

    if (dryRun) {
      stdout.write(`\n预览文件：${filename}\n\n${content}`);
      return;
    }

    fs.mkdirSync(postsDir, { recursive: true });
    fs.writeFileSync(filename, content, { encoding: 'utf8', flag: 'wx' });
    stdout.write(`\n文章已创建：${filename}\n`);
    stdout.write('编辑正文后，运行 npm run server 预览；推送到 main 后网站会自动发布。\n');
  } finally {
    reader.close();
  }
}

main().catch(error => {
  process.stderr.write(`创建失败：${error.message}\n`);
  process.exitCode = 1;
});
