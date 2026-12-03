(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function enhance() {
    document.querySelectorAll('img').forEach(function (img) {
      if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
      if (!img.getAttribute('alt')) img.setAttribute('alt', 'boki 的技术站配图');
    });

    decorateBrand();

    if (!document.getElementById('boki-theme-toggle')) {
      var navRight = document.getElementById('nav-right');
      var searchButton = document.getElementById('search-button');
      if (navRight) {
        var wrap = document.createElement('div');
        var button = document.createElement('button');
        wrap.id = 'boki-theme-toggle-wrap';
        wrap.className = 'nav-button';
        button.id = 'boki-theme-toggle';
        button.type = 'button';
        button.addEventListener('click', function () {
          var originalToggle = document.getElementById('darkmode');
          if (originalToggle) originalToggle.click();
        });
        wrap.appendChild(button);
        navRight.insertBefore(wrap, searchButton || navRight.firstChild);
      }
    }

    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var toggle = document.getElementById('boki-theme-toggle');
    if (toggle) {
      toggle.textContent = isDark ? '☀' : '☾';
      toggle.title = isDark ? '切换到亮色纸面' : '切换到深色展厅';
      toggle.setAttribute('aria-label', toggle.title);
    }
  }

  function decorateBrand() {
    document.querySelectorAll('#site-title, #nav #site-name .title').forEach(function (brand) {
      if (brand.dataset.brandDecorated === 'true') return;
      var label = brand.textContent.trim();
      if (label.indexOf('boki') !== 0) return;
      brand.textContent = '';
      var mark = document.createElement('span');
      var cn = document.createElement('span');
      mark.className = 'boki-brand-mark';
      cn.className = 'boki-brand-cn';
      mark.textContent = 'boki';
      cn.textContent = label.slice(4);
      brand.appendChild(mark);
      brand.appendChild(cn);
      brand.dataset.brandDecorated = 'true';
    });
  }

  ready(enhance);
  document.addEventListener('pjax:complete', enhance);
  new MutationObserver(enhance).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}());
