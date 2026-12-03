(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.BokiTxtToMd = api;
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CN_NUM = '一二三四五六七八九十百千万零〇两';
  const SENTENCE_END = /[。！？!?；;，,、]$/;

  function shanghaiNow(dateInput) {
    const date = dateInput instanceof Date ? dateInput : new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return {
      day: `${values.year}-${values.month}-${values.day}`,
      stamp: `${values.hour}${values.minute}`,
      frontmatter: `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`
    };
  }

  function yamlString(value) {
    return JSON.stringify(String(value ?? ''));
  }

  function stripExtension(name) {
    return String(name || '').replace(/\.[^.\\/]+$/, '').trim();
  }

  function cleanFileBase(input, fallback) {
    const raw = stripExtension(input)
      .replace(/[\\/:*?"<>|]/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    return raw || fallback;
  }

  function asciiSlug(input) {
    return String(input || '')
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function isHorizontalRule(line) {
    return /^\s*(?:[-*_—–=])\1{2,}\s*$/.test(line) || /^\s*(?:[-*_]\s*){3,}$/.test(line);
  }

  function isLikelyUrlOnly(line) {
    return /^https?:\/\/\S+$/i.test(line.trim());
  }

  function looksLikeListItem(line) {
    return /^\s*(?:[•·●○▪■◆◇★☆\-*+]\s+|(?:\d+\.\s+|\d+[、)）]\s*|[（(]\d+[)）]\s*)\S|(?:[-*•·]\s*)?\[[ xX✓√]\]\s*)/.test(line);
  }

  function looksLikeQuote(line) {
    return /^\s*(?:>|(?:注|注意|提示|引用|说明|小结|Note|Tip|Warning)\s*[：:])/i.test(line);
  }

  function looksLikeTableRow(line) {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (trimmed.includes('\t')) {
      const cols = trimmed.split(/\t+/).filter(Boolean);
      return cols.length >= 2;
    }
    if (trimmed.includes('|')) {
      const cells = splitPipeCells(trimmed);
      return cells.length >= 2;
    }
    return false;
  }

  function splitPipeCells(line) {
    const cleaned = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    return cleaned.split('|').map(cell => cell.trim());
  }

  function splitTableRow(line) {
    const trimmed = line.trim();
    if (trimmed.includes('\t')) {
      return trimmed.split(/\t+/).map(cell => cell.trim());
    }
    return splitPipeCells(trimmed);
  }

  function isTableDividerRow(cells) {
    return cells.length >= 2 && cells.every(cell => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, '')));
  }

  function looksLikeCodeLine(line) {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (/^(?:\$|#|PS>|C:\\>)\s+\S+/.test(trimmed)) return true;
    if (/^(?:npm|pnpm|yarn|npx|git|cd|ls|dir|mkdir|rm|cp|mv|curl|wget|docker|python3?|pip3?|node|hexo|gh)\s+\S+/.test(trimmed)) return true;
    if (/^(?:import|export|from|const|let|var|function|async\s+function|class|def|return|if\s*\(|for\s*\(|while\s*\(|try\s*\{|catch\s*\(|switch\s*\(|SELECT\s+|INSERT\s+INTO|UPDATE\s+|CREATE\s+TABLE|<!doctype|<html|<div|<script)/i.test(trimmed)) return true;
    if (/^[\]}),;]+$/.test(trimmed)) return true;
    if (/^\s{4,}\S/.test(line) && !looksLikeListItem(line)) return true;
    if (/=>\s*\{|console\.\w+\(|print\(|document\.\w+\(/.test(trimmed)) return true;
    return false;
  }

  function guessCodeLanguage(lines) {
    const joined = lines.join('\n');
    if (/(?:^|\n)\s*(?:\$|npm|pnpm|yarn|npx|git|cd|curl|docker|hexo|gh|pip3?|python3?)\b/m.test(joined)) return 'bash';
    if (/\b(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE)\b/i.test(joined)) return 'sql';
    if (/^\s*[\[{][\s\S]*[\]}]\s*$/.test(joined) && /"[^"]+"\s*:/.test(joined)) return 'json';
    if (/\b(?:def\s+\w+\(|import\s+\w+|from\s+\w+\s+import|print\()/m.test(joined)) return 'python';
    if (/\b(?:const|let|var|function|export|console\.|document\.|=>)\b/.test(joined)) return 'js';
    if (/<\/?[a-z][\w-]*[\s>]/i.test(joined)) return 'html';
    return '';
  }

  function detectHeadingLevel(line, prevBlank, nextBlank, hasFollowingBody) {
    const trimmed = line.trim();
    if (!trimmed) return null;

    const existing = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (existing) {
      return { level: existing[1].length, text: existing[2].trim(), explicit: true };
    }

    const bracketHeading = trimmed.match(/^【([^】]{1,36})】$/);
    if (bracketHeading) {
      return { level: 2, text: bracketHeading[1].trim() };
    }

    if (trimmed.length <= 42 && !SENTENCE_END.test(trimmed)) {
      if (new RegExp(`^第[${CN_NUM}0-9]+[章部分篇节回]\\s*.*$`).test(trimmed)) {
        return { level: 2, text: trimmed };
      }
      if (new RegExp(`^[${CN_NUM}]+[、.．]\\s*\\S+`).test(trimmed)) {
        return { level: 2, text: trimmed };
      }
      if (new RegExp(`^[（(][${CN_NUM}]+[)）]\\s*\\S+`).test(trimmed)) {
        return { level: 3, text: trimmed };
      }
      if (/^\d+\.\d+\.\d+\s+\S+/.test(trimmed)) {
        return { level: 4, text: trimmed };
      }
      if (/^\d+\.\d+\s+\S+/.test(trimmed)) {
        return { level: 3, text: trimmed };
      }
    }

    // Standalone short line framed by blank lines (and followed by body content)
    if (
      prevBlank &&
      nextBlank &&
      hasFollowingBody &&
      trimmed.length >= 2 &&
      trimmed.length <= 32 &&
      !SENTENCE_END.test(trimmed) &&
      !isLikelyUrlOnly(trimmed) &&
      !looksLikeListItem(trimmed) &&
      !looksLikeQuote(trimmed) &&
      !looksLikeCodeLine(line) &&
      !looksLikeTableRow(trimmed) &&
      !isHorizontalRule(trimmed)
    ) {
      return { level: 2, text: trimmed.replace(/[：:]$/, '') };
    }

    return null;
  }

  function applyInlineFormatting(text, options) {
    let out = text;

    if (options.autoSpace) {
      // Protect inline code and URLs while spacing CJK and ASCII alphanumerics
      const tokens = [];
      out = out.replace(/(`[^`]+`|https?:\/\/[^\s<>()]+|\[[^\]]+\]\([^)]+\))/g, match => {
        const tag = match.startsWith('`') ? 'C' : 'T';
        const key = `\u0000${tag}${tokens.length}\u0000`;
        tokens.push(match);
        return key;
      });
      out = out
        .replace(/([\u4e00-\u9fff])([A-Za-z0-9])/g, '$1 $2')
        .replace(/([A-Za-z0-9])([\u4e00-\u9fff])/g, '$1 $2')
        .replace(/([\u4e00-\u9fff])(\u0000C\d+\u0000)/g, '$1 $2')
        .replace(/(\u0000C\d+\u0000)([\u4e00-\u9fff])/g, '$1 $2')
        .replace(/\u0000[CT](\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
    }

    if (options.detectTablesAndLinks) {
      // Protect existing markdown links, autolinks, and inline code before autolinking bare URLs
      const tokens = [];
      out = out.replace(/(`[^`]+`|\[[^\]]+\]\([^)]+\)|<https?:\/\/[^>]+>)/g, match => {
        const key = `\u0000L${tokens.length}\u0000`;
        tokens.push(match);
        return key;
      });
      out = out.replace(/(https?:\/\/[^\s<>()[\]"'，。！？；：、]+)/g, url => {
        const cleaned = url.replace(/[.,;:!?]+$/, '');
        const suffix = url.slice(cleaned.length);
        return `<${cleaned}>${suffix}`;
      });
      out = out.replace(/\u0000L(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
    }

    return out;
  }

  function parseListLine(line) {
    const taskMatch = line.match(/^(\s*)(?:[-*+•·●○▪■]\s*)?\[([ xX✓√])\]\s*(.+)$/);
    if (taskMatch) {
      const checked = taskMatch[2].trim() !== '' ? 'x' : ' ';
      const indent = '  '.repeat(Math.min(3, Math.floor(taskMatch[1].replace(/\t/g, '  ').length / 2)));
      return { type: 'task', indent, text: taskMatch[3].trim(), checked };
    }

    const bulletMatch = line.match(/^(\s*)[•·●○▪■◆◇★☆\-*+]\s+(.+)$/);
    if (bulletMatch) {
      const indent = '  '.repeat(Math.min(3, Math.floor(bulletMatch[1].replace(/\t/g, '  ').length / 2)));
      return { type: 'ul', indent, text: bulletMatch[2].trim() };
    }

    const parenOrdMatch = line.match(/^(\s*)[（(](\d+)[)）]\s*(.+)$/);
    if (parenOrdMatch) {
      const indent = '  '.repeat(Math.min(3, Math.floor(parenOrdMatch[1].replace(/\t/g, '  ').length / 2)));
      return { type: 'ol', indent, num: parenOrdMatch[2], text: parenOrdMatch[3].trim() };
    }

    const ordMatch = line.match(/^(\s*)(\d+)(?:\.\s+|[、)）]\s*)(.+)$/);
    if (ordMatch && !/^\s*\d+\.\d+/.test(line)) {
      const indent = '  '.repeat(Math.min(3, Math.floor(ordMatch[1].replace(/\t/g, '  ').length / 2)));
      return { type: 'ol', indent, num: ordMatch[2], text: ordMatch[3].trim() };
    }

    return null;
  }

  function formatQuoteLine(line, options) {
    const trimmed = line.trim();
    if (trimmed.startsWith('>')) {
      const content = trimmed.replace(/^>\s?/, '');
      return `> ${applyInlineFormatting(content, options)}`;
    }
    const callout = trimmed.match(/^(注|注意|提示|引用|说明|小结|Note|Tip|Warning)\s*[：:]\s*(.*)$/i);
    if (callout) {
      const label = callout[1];
      const rest = applyInlineFormatting(callout[2], options);
      return `> **${label}：** ${rest}`.trimEnd();
    }
    return `> ${applyInlineFormatting(trimmed, options)}`;
  }

  function buildTable(rows, options) {
    const parsed = rows.map(splitTableRow);
    const hasExplicitDivider = parsed.length >= 2 && isTableDividerRow(parsed[1]);
    const dataRows = hasExplicitDivider ? [parsed[0], ...parsed.slice(2)] : parsed;
    const colCount = Math.max(...dataRows.map(row => row.length));
    const normalize = row => {
      const padded = [...row];
      while (padded.length < colCount) padded.push('');
      return '| ' + padded.map(cell => applyInlineFormatting(cell.replace(/\|/g, '\\|'), options)).join(' | ') + ' |';
    };
    const header = normalize(dataRows[0]);
    const divider = '| ' + Array.from({ length: colCount }, () => '---').join(' | ') + ' |';
    const body = dataRows.slice(1).map(normalize);
    return [header, divider, ...body];
  }

  function inferTitleFromLines(lines) {
    const firstIdx = lines.findIndex(line => line.trim() !== '');
    if (firstIdx === -1) return { title: '', consumedIndex: -1 };
    const first = lines[firstIdx].trim();
    const explicitH1 = first.match(/^#\s+(.+)$/);
    if (explicitH1) {
      return { title: explicitH1[1].trim(), consumedIndex: firstIdx };
    }
    const bracketTitle = first.match(/^【([^】]{1,48})】$/);
    if (bracketTitle) {
      return { title: bracketTitle[1].trim(), consumedIndex: firstIdx };
    }
    const nextLine = lines[firstIdx + 1];
    const followedByBlankOrMore = nextLine === undefined || nextLine.trim() === '' || lines.slice(firstIdx + 1).some(l => l.trim() !== '');
    if (
      followedByBlankOrMore &&
      first.length >= 2 &&
      first.length <= 54 &&
      !SENTENCE_END.test(first) &&
      !looksLikeListItem(first) &&
      !looksLikeQuote(first) &&
      !looksLikeCodeLine(lines[firstIdx]) &&
      !looksLikeTableRow(first) &&
      !isLikelyUrlOnly(first) &&
      !isHorizontalRule(first) &&
      !/^#{2,6}\s+/.test(first)
    ) {
      return { title: first, consumedIndex: firstIdx };
    }
    return { title: '', consumedIndex: -1 };
  }

  function extractDescription(body) {
    const lines = body.split('\n');
    let inCode = false;
    for (const raw of lines) {
      const line = raw.trim();
      if (line.startsWith('```')) {
        inCode = !inCode;
        continue;
      }
      if (inCode || !line) continue;
      if (/^(?:#{1,6}\s|[-*+]\s|\d+\.\s|>\s|\||---|<!--)/.test(line)) continue;
      const plain = line
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/<([^>]+)>/g, '$1')
        .replace(/[*_`~]/g, '')
        .trim();
      if (plain.length >= 6) {
        return plain.length > 88 ? plain.slice(0, 87).trimEnd() + '…' : plain;
      }
    }
    return '';
  }

  function convertTxtToMd(rawText, userOptions) {
    const options = {
      frontMatter: false,
      title: '',
      category: '技术笔记',
      tags: '',
      description: '',
      cover: '/img/journal-cover.svg',
      fileName: '',
      detectHeadings: true,
      detectLists: true,
      detectCodeAndQuote: true,
      detectTablesAndLinks: true,
      autoSpace: false,
      now: null,
      ...(userOptions || {})
    };

    const normalized = String(rawText ?? '')
      .replace(/^\uFEFF/, '')
      .replace(/\r\n?/g, '\n');

    if (!normalized.trim()) {
      return {
        markdown: '',
        body: '',
        title: options.title || stripExtension(options.fileName) || '未命名文档',
        suggestedFileName: suggestFileName(options),
        stats: { chars: 0, lines: 0, headings: 0, lists: 0, codeBlocks: 0, tables: 0 }
      };
    }

    const rawLines = normalized.split('\n').map(line => line.replace(/[ \t]+$/, ''));
    const inferred = inferTitleFromLines(rawLines);
    const resolvedTitle = String(options.title || '').trim() || inferred.title || stripExtension(options.fileName) || '未命名随记';

    // When generating Hexo front-matter, drop the title line so the blog doesn't show duplicate H1
    let startIndex = 0;
    const consumeFirstAsH1 = inferred.consumedIndex !== -1 && (!String(options.title || '').trim() || String(options.title).trim() === inferred.title);
    if (options.frontMatter && consumeFirstAsH1) {
      startIndex = inferred.consumedIndex + 1;
    }

    const lines = rawLines.slice(startIndex);
    const out = [];
    const stats = { headings: 0, lists: 0, codeBlocks: 0, tables: 0 };

    const pushBlank = () => {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
    };

    let i = 0;
    let promotedLeadTitle = false;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        pushBlank();
        i += 1;
        continue;
      }

      // 1. Preserve existing fenced code blocks verbatim
      const fenceMatch = trimmed.match(/^(`{3,}|~{3,})(.*)$/);
      if (fenceMatch) {
        pushBlank();
        const fence = fenceMatch[1];
        out.push(trimmed);
        i += 1;
        while (i < lines.length) {
          out.push(lines[i]);
          if (lines[i].trim().startsWith(fence)) {
            i += 1;
            break;
          }
          i += 1;
        }
        stats.codeBlocks += 1;
        pushBlank();
        continue;
      }

      // 2. Horizontal rules
      if (isHorizontalRule(trimmed)) {
        pushBlank();
        out.push('---');
        pushBlank();
        i += 1;
        continue;
      }

      // 3. First non-empty line in pure Markdown mode -> promote to H1 if title-like
      if (!options.frontMatter && options.detectHeadings && !promotedLeadTitle && out.length === 0) {
        const nextNonEmpty = lines.slice(i + 1).some(l => l.trim() !== '');
        const nextBlank = i + 1 >= lines.length || lines[i + 1].trim() === '';
        const explicitH = trimmed.match(/^(#{1,6})\s+(.+)$/);
        if (explicitH) {
          out.push(`${explicitH[1]} ${applyInlineFormatting(explicitH[2].trim(), options)}`);
          stats.headings += 1;
          promotedLeadTitle = true;
          pushBlank();
          i += 1;
          continue;
        }
        const bracketH = trimmed.match(/^【([^】]{1,48})】$/);
        if (bracketH) {
          out.push(`# ${applyInlineFormatting(bracketH[1].trim(), options)}`);
          stats.headings += 1;
          promotedLeadTitle = true;
          pushBlank();
          i += 1;
          continue;
        }
        if (
          nextNonEmpty &&
          nextBlank &&
          trimmed.length <= 54 &&
          !SENTENCE_END.test(trimmed) &&
          !looksLikeListItem(trimmed) &&
          !looksLikeQuote(trimmed) &&
          !looksLikeCodeLine(line) &&
          !looksLikeTableRow(trimmed) &&
          !isLikelyUrlOnly(trimmed)
        ) {
          out.push(`# ${applyInlineFormatting(trimmed, options)}`);
          stats.headings += 1;
          promotedLeadTitle = true;
          pushBlank();
          i += 1;
          continue;
        }
      }
      promotedLeadTitle = true;

      // 4. Tables (Tab-separated or pipe-separated, >= 2 consecutive rows)
      if (options.detectTablesAndLinks && looksLikeTableRow(line)) {
        const tableLines = [line];
        let j = i + 1;
        while (j < lines.length && looksLikeTableRow(lines[j])) {
          tableLines.push(lines[j]);
          j += 1;
        }
        if (tableLines.length >= 2) {
          pushBlank();
          out.push(...buildTable(tableLines, options));
          stats.tables += 1;
          pushBlank();
          i = j;
          continue;
        }
      }

      // 5. Headings
      if (options.detectHeadings) {
        const prevBlank = i === 0 || lines[i - 1].trim() === '';
        const nextBlank = i + 1 >= lines.length || lines[i + 1].trim() === '';
        const hasFollowingBody = lines.slice(i + 1).some(l => l.trim() !== '');
        const heading = detectHeadingLevel(line, prevBlank, nextBlank, hasFollowingBody);
        if (heading) {
          pushBlank();
          const level = options.frontMatter && heading.level === 1 ? 2 : heading.level;
          out.push(`${'#'.repeat(level)} ${applyInlineFormatting(heading.text, options)}`);
          stats.headings += 1;
          pushBlank();
          i += 1;
          continue;
        }
      }

      // 6. Quotes / Callouts
      if (options.detectCodeAndQuote && looksLikeQuote(line)) {
        pushBlank();
        while (i < lines.length && lines[i].trim() !== '' && looksLikeQuote(lines[i])) {
          out.push(formatQuoteLine(lines[i], options));
          i += 1;
        }
        pushBlank();
        continue;
      }

      // 7. Lists (Unordered, Ordered, Tasks)
      if (options.detectLists && parseListLine(line)) {
        pushBlank();
        while (i < lines.length) {
          const parsed = parseListLine(lines[i]);
          if (!parsed) break;
          const formatted = applyInlineFormatting(parsed.text, options);
          if (parsed.type === 'task') {
            out.push(`${parsed.indent}- [${parsed.checked}] ${formatted}`);
          } else if (parsed.type === 'ul') {
            out.push(`${parsed.indent}- ${formatted}`);
          } else {
            out.push(`${parsed.indent}${parsed.num}. ${formatted}`);
          }
          stats.lists += 1;
          i += 1;
        }
        pushBlank();
        continue;
      }

      // 8. Auto-detected Code Blocks (indented or code/shell signature block)
      if (options.detectCodeAndQuote && looksLikeCodeLine(line)) {
        const codeLines = [];
        let j = i;
        let strongHits = 0;
        while (j < lines.length) {
          const cur = lines[j];
          if (cur.trim() === '') {
            // Keep single blank line inside code block if followed by another code line
            if (j + 1 < lines.length && looksLikeCodeLine(lines[j + 1])) {
              codeLines.push('');
              j += 1;
              continue;
            }
            break;
          }
          if (looksLikeCodeLine(cur) || /^\s{2,}\S/.test(cur)) {
            if (looksLikeCodeLine(cur)) strongHits += 1;
            codeLines.push(cur);
            j += 1;
          } else {
            break;
          }
        }
        if (strongHits >= 1 && codeLines.length >= 1) {
          // Dedent common leading spaces
          const nonEmpty = codeLines.filter(l => l.trim() !== '');
          const minIndent = nonEmpty.reduce((min, l) => {
            const spaces = l.match(/^[ ]*/)[0].length;
            return Math.min(min, spaces);
          }, Infinity);
          const dedented = codeLines.map(l => (minIndent > 0 && minIndent < Infinity ? l.slice(Math.min(minIndent, l.length)) : l));
          const lang = guessCodeLanguage(dedented);
          pushBlank();
          out.push('```' + lang);
          out.push(...dedented);
          out.push('```');
          stats.codeBlocks += 1;
          pushBlank();
          i = j;
          continue;
        }
      }

      // 9. Standard paragraph (join consecutive prose lines cleanly, or keep intentional breaks)
      const paraLines = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (!curTrim) break;
        if (
          paraLines.length > 0 &&
          (
            /^(`{3,}|~{3,})/.test(curTrim) ||
            isHorizontalRule(curTrim) ||
            (options.detectLists && parseListLine(cur)) ||
            (options.detectCodeAndQuote && (looksLikeQuote(cur) || looksLikeCodeLine(cur))) ||
            (options.detectTablesAndLinks && looksLikeTableRow(cur)) ||
            (options.detectHeadings && detectHeadingLevel(cur, false, false, true))
          )
        ) {
          break;
        }
        paraLines.push(applyInlineFormatting(curTrim, options));
        i += 1;
      }
      out.push(paraLines.join('\n'));
      pushBlank();
    }

    while (out.length && out[0] === '') out.shift();
    while (out.length && out[out.length - 1] === '') out.pop();

    const body = out.join('\n');
    let markdown = body;

    if (options.frontMatter) {
      const now = shanghaiNow(options.now);
      const category = String(options.category || '技术笔记').trim() || '技术笔记';
      const tags = Array.isArray(options.tags)
        ? options.tags.map(t => String(t).trim()).filter(Boolean)
        : String(options.tags || '').split(/[,，]/).map(t => t.trim()).filter(Boolean);
      const description = String(options.description || '').trim() || extractDescription(body);
      const cover = String(options.cover || '/img/journal-cover.svg').trim() || '/img/journal-cover.svg';

      const header = [
        '---',
        `title: ${yamlString(resolvedTitle)}`,
        `date: ${now.frontmatter}`,
        `updated: ${now.frontmatter}`,
        'categories:',
        `  - ${yamlString(category)}`,
        `tags: ${JSON.stringify(tags)}`,
        `description: ${yamlString(description)}`,
        `cover: ${yamlString(cover)}`,
        `banner_img: ${yamlString(cover)}`,
        '---',
        ''
      ].join('\n');

      markdown = header + (body ? '\n' + body + '\n' : '\n');
    } else if (body) {
      markdown = body + '\n';
    }

    const chars = markdown.replace(/\s+/g, '').length;
    const lineCount = markdown ? markdown.trimEnd().split('\n').length : 0;

    return {
      markdown,
      body,
      title: resolvedTitle,
      suggestedFileName: suggestFileName({ ...options, title: resolvedTitle }),
      stats: { ...stats, chars, lines: lineCount }
    };
  }

  function suggestFileName(options) {
    const opts = options || {};
    const now = shanghaiNow(opts.now);
    if (opts.frontMatter) {
      const fromFile = asciiSlug(stripExtension(opts.fileName));
      const fromTitle = asciiSlug(opts.title);
      const slug = fromFile || fromTitle || now.stamp;
      return `${now.day}-${slug}.md`;
    }
    const base = cleanFileBase(opts.fileName || opts.title, `note-${now.day}`);
    return `${base}.md`;
  }

  function escapeHtml(text) {
    return String(text ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderInline(text) {
    const tokens = [];
    let html = escapeHtml(text);

    // Inline code first
    html = html.replace(/`([^`]+)`/g, (_, code) => {
      const key = `\u0000C${tokens.length}\u0000`;
      tokens.push(`<code>${code}</code>`);
      return key;
    });

    // Links [label](url)
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
      const key = `\u0000A${tokens.length}\u0000`;
      tokens.push(`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`);
      return key;
    });

    // Autolinks &lt;https://...&gt;
    html = html.replace(/&lt;(https?:\/\/[^&\s]+)&gt;/g, (_, url) => {
      const key = `\u0000U${tokens.length}\u0000`;
      tokens.push(`<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
      return key;
    });

    html = html
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>');

    return html.replace(/\u0000[CAU](\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
  }

  function renderMarkdownPreview(markdown) {
    let source = String(markdown || '').replace(/\r\n?/g, '\n');
    if (!source.trim()) {
      return '<p class="md-preview-empty">在左侧输入文字或拖入 <code>.txt</code> 文件，这里会实时呈现转换后的 Markdown 排版效果。</p>';
    }

    const blocks = [];
    const fmMatch = source.match(/^---\n([\s\S]*?)\n---\n*/);
    if (fmMatch) {
      const fmLines = fmMatch[1].split('\n').filter(Boolean);
      const titleLine = fmLines.find(l => l.startsWith('title:'));
      const dateLine = fmLines.find(l => l.startsWith('date:'));
      const catIdx = fmLines.findIndex(l => l.startsWith('categories:'));
      const titleVal = titleLine ? titleLine.replace(/^title:\s*/, '').replace(/^"|"$/g, '') : '';
      const dateVal = dateLine ? dateLine.replace(/^date:\s*/, '').trim() : '';
      const catVal = catIdx !== -1 && fmLines[catIdx + 1] ? fmLines[catIdx + 1].replace(/^\s*-\s*/, '').replace(/^"|"$/g, '') : '';
      blocks.push(
        `<div class="md-preview-fm"><span class="md-fm-badge">Hexo Front-Matter</span>${titleVal ? `<strong>${escapeHtml(titleVal)}</strong>` : ''}<span class="md-fm-meta">${escapeHtml([catVal, dateVal].filter(Boolean).join(' · '))}</span></div>`
      );
      source = source.slice(fmMatch[0].length);
    }

    const lines = source.split('\n');
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) {
        i += 1;
        continue;
      }

      // Fenced code
      const fence = trimmed.match(/^(`{3,}|~{3,})(.*)$/);
      if (fence) {
        const lang = fence[2].trim();
        const codeLines = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith(fence[1])) {
          codeLines.push(lines[i]);
          i += 1;
        }
        if (i < lines.length) i += 1;
        blocks.push(`<pre class="md-preview-code"${lang ? ` data-lang="${escapeHtml(lang)}"` : ''}><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        continue;
      }

      // HR
      if (/^---+$/.test(trimmed)) {
        blocks.push('<hr>');
        i += 1;
        continue;
      }

      // Heading
      const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length;
        blocks.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
        i += 1;
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          qLines.push(renderInline(lines[i].trim().replace(/^>\s?/, '')));
          i += 1;
        }
        blocks.push(`<blockquote>${qLines.join('<br>')}</blockquote>`);
        continue;
      }

      // Table
      if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
        const headCells = splitPipeCells(trimmed);
        i += 2;
        const bodyRows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          bodyRows.push(splitPipeCells(lines[i].trim()));
          i += 1;
        }
        const th = headCells.map(c => `<th>${renderInline(c)}</th>`).join('');
        const trs = bodyRows.map(r => `<tr>${r.map(c => `<td>${renderInline(c)}</td>`).join('')}</tr>`).join('');
        blocks.push(`<div class="md-preview-table-wrap"><table><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table></div>`);
        continue;
      }

      // Unordered / Task list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          const item = lines[i].replace(/^\s*[-*+]\s+/, '');
          const task = item.match(/^\[([ xX])\]\s+(.*)$/);
          if (task) {
            const done = task[1].toLowerCase() === 'x';
            items.push(`<li class="md-task-item${done ? ' is-done' : ''}"><span class="md-task-box" aria-hidden="true">${done ? '✓' : ''}</span>${renderInline(task[2])}</li>`);
          } else {
            items.push(`<li>${renderInline(item)}</li>`);
          }
          i += 1;
        }
        blocks.push(`<ul>${items.join('')}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
          i += 1;
        }
        blocks.push(`<ol>${items.join('')}</ol>`);
        continue;
      }

      // Paragraph
      const pLines = [];
      while (i < lines.length && lines[i].trim() !== '' && !/^(?:#{1,6}\s|```|~~~|>\s?|[-*+]\s|\d+\.\s|\||---+$)/.test(lines[i].trim())) {
        pLines.push(renderInline(lines[i].trim()));
        i += 1;
      }
      blocks.push(`<p>${pLines.join('<br>')}</p>`);
    }

    return blocks.join('');
  }

  return {
    convertTxtToMd,
    renderMarkdownPreview,
    suggestFileName,
    shanghaiNow
  };
}));
