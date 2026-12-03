(function () {
  'use strict';

  const dialog = document.querySelector('.md-studio-dialog');
  const api = window.BokiTxtToMd;
  if (!dialog || !api) return;

  const DRAFT_KEY = 'boki-md-studio-draft-v1';
  const SAMPLE_TXT = [
    '把零碎想法整理成 Markdown 笔记',
    '',
    '一、为什么要从 TXT 自动转 MD',
    '平时在记事本或手机里随手记录想法，写完往往是一大段纯文本。',
    '导入到这里后，标题、列表、代码块和链接都会自动排版好。',
    '',
    '二、常用格式都能自动识别',
    '• 无序列表（支持 • / · / - / *）',
    '1、有序编号会自动整理成标准序号',
    '[x] 支持待办事项已完成状态',
    '[ ] 支持未完成待办事项',
    '',
    '提示：开启上方的「附带博客 Front-Matter」后，下载的 .md 可以直接放进 source/_posts/ 发布。',
    '',
    '三、代码与数据表也能保留',
    'npm run build',
    'git push origin main',
    '',
    '字段\t说明\t示例',
    'title\t文章标题\t自动读取首行',
    'categories\t文章分类\t技术笔记',
    '',
    '参考站点：https://zpf2234.com'
  ].join('\n');

  const inputEl = dialog.querySelector('.md-editor-area');
  const outputEl = dialog.querySelector('.md-output-area');
  const previewEl = dialog.querySelector('.md-preview');
  const inputPane = dialog.querySelector('.md-pane-input');
  const fileInput = dialog.querySelector('.md-txt-file');
  const fileNameInput = dialog.querySelector('.md-filename-input');
  const statusEl = dialog.querySelector('.md-status');
  const inputCountEl = dialog.querySelector('.md-input-count');
  const outputCountEl = dialog.querySelector('.md-output-count');
  const metaRow = dialog.querySelector('.md-meta-row');

  const optFrontMatter = dialog.querySelector('[data-md-opt="frontMatter"]');
  const optHeadings = dialog.querySelector('[data-md-opt="detectHeadings"]');
  const optLists = dialog.querySelector('[data-md-opt="detectLists"]');
  const optCodeQuote = dialog.querySelector('[data-md-opt="detectCodeAndQuote"]');
  const optTablesLinks = dialog.querySelector('[data-md-opt="detectTablesAndLinks"]');
  const optAutoSpace = dialog.querySelector('[data-md-opt="autoSpace"]');

  const titleInput = dialog.querySelector('[data-md-meta="title"]');
  const categoryInput = dialog.querySelector('[data-md-meta="category"]');
  const tagsInput = dialog.querySelector('[data-md-meta="tags"]');

  const tabSource = dialog.querySelector('[data-md-tab="source"]');
  const tabPreview = dialog.querySelector('[data-md-tab="preview"]');

  let importedFileName = '';
  let fileNameTouched = false;
  let activeTab = 'source';
  let lastResult = null;
  let statusTimer = 0;

  function setTransientStatus(text) {
    clearTimeout(statusTimer);
    if (statusEl) statusEl.textContent = text;
    statusTimer = setTimeout(() => {
      if (lastResult && statusEl) statusEl.textContent = formatSummary(lastResult);
    }, 3200);
  }

  function formatSummary(result) {
    if (!result || !result.markdown) return '在左侧输入文字或导入 .txt 文件，即时自动转为 Markdown。';
    const parts = [`${result.stats.chars} 字`, `${result.stats.lines} 行`];
    if (result.stats.headings) parts.push(`${result.stats.headings} 个标题`);
    if (result.stats.lists) parts.push(`${result.stats.lists} 条列表`);
    if (result.stats.codeBlocks) parts.push(`${result.stats.codeBlocks} 段代码`);
    if (result.stats.tables) parts.push(`${result.stats.tables} 个表格`);
    return `已自动转换 · ${parts.join(' / ')}`;
  }

  function currentOptions() {
    return {
      frontMatter: !!optFrontMatter?.checked,
      detectHeadings: optHeadings ? optHeadings.checked : true,
      detectLists: optLists ? optLists.checked : true,
      detectCodeAndQuote: optCodeQuote ? optCodeQuote.checked : true,
      detectTablesAndLinks: optTablesLinks ? optTablesLinks.checked : true,
      autoSpace: !!optAutoSpace?.checked,
      title: titleInput?.value || '',
      category: categoryInput?.value || '技术笔记',
      tags: tagsInput?.value || '',
      fileName: importedFileName
    };
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        text: inputEl.value,
        fileName: importedFileName,
        frontMatter: !!optFrontMatter?.checked,
        title: titleInput?.value || '',
        category: categoryInput?.value || '技术笔记',
        tags: tagsInput?.value || ''
      }));
    } catch (_) {}
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.text === 'string') inputEl.value = saved.text;
      if (typeof saved.fileName === 'string') importedFileName = saved.fileName;
      if (optFrontMatter && typeof saved.frontMatter === 'boolean') optFrontMatter.checked = saved.frontMatter;
      if (titleInput && typeof saved.title === 'string') titleInput.value = saved.title;
      if (categoryInput && typeof saved.category === 'string') categoryInput.value = saved.category;
      if (tagsInput && typeof saved.tags === 'string') tagsInput.value = saved.tags;
    } catch (_) {}
  }

  function syncMetaVisibility() {
    if (metaRow && optFrontMatter) {
      metaRow.hidden = !optFrontMatter.checked;
    }
  }

  function syncTab(nextTab) {
    activeTab = nextTab === 'preview' ? 'preview' : 'source';
    const isPreview = activeTab === 'preview';
    tabSource?.setAttribute('aria-selected', String(!isPreview));
    tabPreview?.setAttribute('aria-selected', String(isPreview));
    if (outputEl) outputEl.hidden = isPreview;
    if (previewEl) previewEl.hidden = !isPreview;
    if (isPreview && previewEl) {
      previewEl.innerHTML = api.renderMarkdownPreview(lastResult ? lastResult.markdown : '');
    }
  }

  function render() {
    syncMetaVisibility();
    const raw = inputEl.value;
    const result = api.convertTxtToMd(raw, currentOptions());
    lastResult = result;
    if (outputEl) outputEl.value = result.markdown;
    if (inputCountEl) {
      const len = raw.replace(/\s+/g, '').length;
      inputCountEl.textContent = importedFileName ? `${importedFileName} · ${len} 字` : `${len} 字`;
    }
    if (outputCountEl) {
      outputCountEl.textContent = `${result.stats.chars} 字`;
    }
    if (fileNameInput && !fileNameTouched) {
      fileNameInput.value = result.suggestedFileName;
    }
    if (activeTab === 'preview' && previewEl) {
      previewEl.innerHTML = api.renderMarkdownPreview(result.markdown);
    }
    if (statusEl) {
      statusEl.textContent = formatSummary(result);
    }
    saveDraft();
  }

  async function readTxtFile(file) {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    let text = '';
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch (_) {
      try {
        text = new TextDecoder('gb18030').decode(buffer);
      } catch (_) {
        text = new TextDecoder('utf-8').decode(buffer);
      }
    }
    importedFileName = file.name || '';
    fileNameTouched = false;
    inputEl.value = text;
    render();
    setTransientStatus(`已导入 ${file.name} 并自动转换为 Markdown。`);
  }

  function openStudio() {
    render();
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    inputEl?.focus();
  }

  function closeStudio() {
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  document.querySelectorAll('[data-open-md-studio]').forEach(btn => {
    btn.addEventListener('click', openStudio);
  });

  dialog.querySelector('.md-close-btn')?.addEventListener('click', closeStudio);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeStudio();
  });

  dialog.querySelector('.md-import-btn')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (file) readTxtFile(file).catch(() => setTransientStatus('读取文件失败，请确认是纯文本 .txt 文件。'));
    fileInput.value = '';
  });

  if (inputPane) {
    ['dragenter', 'dragover'].forEach(type => {
      inputPane.addEventListener(type, event => {
        event.preventDefault();
        inputPane.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach(type => {
      inputPane.addEventListener(type, event => {
        event.preventDefault();
        inputPane.classList.remove('is-dragover');
      });
    });
    inputPane.addEventListener('drop', event => {
      const file = event.dataTransfer?.files?.[0];
      if (file) readTxtFile(file).catch(() => setTransientStatus('读取拖拽文件失败，请确认是文本文件。'));
    });
  }

  dialog.querySelector('.md-sample-btn')?.addEventListener('click', () => {
    importedFileName = '';
    fileNameTouched = false;
    inputEl.value = SAMPLE_TXT;
    render();
    setTransientStatus('已填入示例纯文本，右侧已实时生成标准 Markdown。');
  });

  dialog.querySelector('.md-clear-btn')?.addEventListener('click', () => {
    importedFileName = '';
    fileNameTouched = false;
    inputEl.value = '';
    if (titleInput) titleInput.value = '';
    if (tagsInput) tagsInput.value = '';
    render();
    setTransientStatus('已清空编辑区。');
    inputEl.focus();
  });

  tabSource?.addEventListener('click', () => syncTab('source'));
  tabPreview?.addEventListener('click', () => syncTab('preview'));

  inputEl?.addEventListener('input', render);
  inputEl?.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = inputEl.selectionStart;
      const end = inputEl.selectionEnd;
      inputEl.value = inputEl.value.slice(0, start) + '\t' + inputEl.value.slice(end);
      inputEl.selectionStart = inputEl.selectionEnd = start + 1;
      render();
    }
  });

  [optFrontMatter, optHeadings, optLists, optCodeQuote, optTablesLinks, optAutoSpace].forEach(el => {
    el?.addEventListener('change', () => {
      if (el === optFrontMatter) fileNameTouched = false;
      render();
    });
  });

  [titleInput, categoryInput, tagsInput].forEach(el => {
    el?.addEventListener('input', render);
  });

  fileNameInput?.addEventListener('input', () => {
    fileNameTouched = true;
  });

  dialog.querySelector('.md-copy-btn')?.addEventListener('click', async () => {
    const text = lastResult ? lastResult.markdown : '';
    if (!text.trim()) {
      setTransientStatus('还没有可复制的 Markdown 内容。');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setTransientStatus('已复制 Markdown 到剪贴板。');
    } catch (_) {
      outputEl.hidden = false;
      outputEl.select();
      document.execCommand('copy');
      syncTab(activeTab);
      setTransientStatus('已复制 Markdown 到剪贴板。');
    }
  });

  dialog.querySelector('.md-download-btn')?.addEventListener('click', () => {
    const text = lastResult ? lastResult.markdown : '';
    if (!text.trim()) {
      setTransientStatus('请先输入或导入 TXT 内容再下载 .md。');
      return;
    }
    let name = (fileNameInput?.value || lastResult.suggestedFileName || 'document.md').trim();
    if (!/\.md$/i.test(name)) name += '.md';
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setTransientStatus(`已下载 ${name}`);
  });

  loadDraft();
  syncTab('source');
  render();
}());
