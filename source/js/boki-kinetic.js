(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  // ── 1. Theme Sync with Anzhiyu Inner Pages (localStorage.theme) ──
  function readStoredTheme() {
    try {
      const raw = localStorage.getItem('theme');
      if (!raw) return 'light';
      const parsed = JSON.parse(raw);
      if (parsed && parsed.expiry && Date.now() > parsed.expiry) return 'light';
      return parsed && parsed.value === 'dark' ? 'dark' : 'light';
    } catch (_) {
      return 'light';
    }
  }

  function writeStoredTheme(mode) {
    try {
      localStorage.setItem('theme', JSON.stringify({
        value: mode,
        expiry: Date.now() + 30 * 86400000
      }));
    } catch (_) {}
  }

  function applyTheme(mode, persist) {
    const target = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', target);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(target === 'dark'));
      btn.title = target === 'dark' ? '切换到亮色纸面 (T)' : '切换到深色展厅 (T)';
    }
    if (persist) writeStoredTheme(target);
  }

  applyTheme(readStoredTheme(), false);
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
  });

  // ── 2. Architectural Opening Curtain (00 -> 100 + Upward Wipe) ──
  const curtain = document.getElementById('intro-curtain');
  const counterEl = document.getElementById('intro-counter');
  const barEl = document.getElementById('intro-bar-fill');
  const INTRO_KEY = 'boki-intro-seen-v2';

  function runIntro(force) {
    if (!curtain) {
      body.classList.add('is-ready');
      window.BokiDiscStage?.triggerEntrance();
      return;
    }
    let seen = false;
    try { seen = sessionStorage.getItem(INTRO_KEY) === '1'; } catch (_) {}

    if (reduced || (seen && !force)) {
      curtain.classList.add('is-done');
      curtain.setAttribute('aria-hidden', 'true');
      body.classList.add('is-ready');
      return;
    }

    body.classList.remove('is-ready');
    curtain.classList.remove('is-done', 'is-lifting');
    curtain.removeAttribute('aria-hidden');

    const duration = 680;
    const start = performance.now();

    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      // Fast precision ease-out curve
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(eased * 100);
      if (counterEl) counterEl.textContent = String(val).padStart(2, '0');
      if (barEl) barEl.style.transform = `scaleX(${eased.toFixed(4)})`;

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => {
          curtain.classList.add('is-lifting');
          body.classList.add('is-ready');
          window.BokiDiscStage?.triggerEntrance();
          try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (_) {}
          setTimeout(() => {
            curtain.classList.add('is-done');
            curtain.setAttribute('aria-hidden', 'true');
          }, 860);
        }, 90);
      }
    }
    requestAnimationFrame(step);
  }

  runIntro(false);
  document.getElementById('replay-intro')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    runIntro(true);
  });

  // ── 3. Live Shanghai Clock (HH:MM) ──
  const clockEl = document.getElementById('live-clock');
  function updateClock() {
    if (!clockEl) return;
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    clockEl.textContent = `${map.hour}:${map.minute}`;
  }
  updateClock();
  setInterval(updateClock, 15000);

  // ── 4. 5-Disc Catalog Switcher & Swiss Liner Notes Sync ──
  const specPanels = [...document.querySelectorAll('.disc-spec-panel')];
  const discDots = [...document.querySelectorAll('.disc-switcher [data-disc-index]')];
  const discCounter = document.getElementById('disc-counter');
  let activeDisc = 0;

  function setDisc(index) {
    const total = specPanels.length;
    if (!total) return;
    activeDisc = ((index % total) + total) % total;
    specPanels.forEach((panel, i) => {
      const active = i === activeDisc;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
    discDots.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === activeDisc));
    });
    if (discCounter) {
      discCounter.textContent = `${String(activeDisc + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }
    window.BokiDiscStage?.select(activeDisc);
  }

  discDots.forEach(btn => {
    btn.addEventListener('click', () => setDisc(Number(btn.dataset.discIndex)));
  });
  document.getElementById('disc-prev')?.addEventListener('click', () => setDisc(activeDisc - 1));
  document.getElementById('disc-next')?.addEventListener('click', () => setDisc(activeDisc + 1));

  // ── 5. Scroll-Aware Top Nav + Kinetic Marquee Skew + Section Polarity ──
  const nav = document.getElementById('site-nav');
  const paperBand = document.getElementById('index');
  const marqueeTracks = [...document.querySelectorAll('.marquee-track')];
  let lastY = window.scrollY;
  let smoothSkew = 0;

  function onScroll() {
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;

    if (nav) {
      nav.classList.toggle('is-scrolled', y > 32);
      if (y > 160 && dy > 6) nav.classList.add('is-hidden');
      else if (dy < -4 || y <= 120) nav.classList.remove('is-hidden');

      if (paperBand) {
        const rect = paperBand.getBoundingClientRect();
        const onPaper = rect.top <= 64 && rect.bottom >= 64;
        nav.classList.toggle('is-on-paper', onPaper);
      }
    }

    if (!reduced && marqueeTracks.length) {
      const targetSkew = Math.max(-7, Math.min(7, dy * 0.14));
      smoothSkew += (targetSkew - smoothSkew) * 0.25;
      marqueeTracks.forEach((track, i) => {
        track.style.setProperty('--skew', `${(i % 2 === 0 ? smoothSkew : -smoothSkew).toFixed(2)}deg`);
      });
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ── 6. Filterable Chronological Article Index ──
  const filterBtns = [...document.querySelectorAll('.index-filter')];
  const postRows = [...document.querySelectorAll('.index-row')];
  const visibleCountEl = document.getElementById('index-visible-count');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.category || 'all';
      filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      let shown = 0;
      postRows.forEach(row => {
        const match = cat === 'all' || row.dataset.category === cat;
        row.hidden = !match;
        if (match) shown += 1;
      });
      if (visibleCountEl) visibleCountEl.textContent = String(shown);
    });
  });

  // ── 7. Minimal Circular Audio Player (Syncs with 3D CD Spin) ──
  const audio = document.getElementById('stage-audio');
  const audioBtn = document.getElementById('audio-toggle');
  const audioLabel = document.getElementById('audio-label');

  function syncAudioUI(playing) {
    audioBtn?.classList.toggle('is-playing', playing);
    audioBtn?.setAttribute('aria-pressed', String(playing));
    if (audioLabel) audioLabel.textContent = playing ? '正在播放 · 螺旋' : '播放 · 螺旋';
    window.BokiDiscStage?.setPlaying(playing);
  }

  function toggleAudio() {
    if (!audio) return;
    if (audio.paused) {
      if (!audio.src && audio.dataset.src) audio.src = audio.dataset.src;
      audio.volume = 0.36;
      audio.play().then(() => syncAudioUI(true)).catch(() => {});
    } else {
      audio.pause();
      syncAudioUI(false);
    }
  }

  audioBtn?.addEventListener('click', toggleAudio);
  audio?.addEventListener('pause', () => syncAudioUI(false));
  audio?.addEventListener('play', () => syncAudioUI(true));

  // ── 8. Native 2D Rigid-Body Physics Tag Pit (Zero External Libraries) ──
  const pit = document.getElementById('physics-pit');
  if (pit) {
    const TAGS = [
      { label: 'Hexo', tone: 'paper' },
      { label: 'TXT → MD', tone: 'accent', action: 'md' },
      { label: 'WebGL', tone: 'outline' },
      { label: '2234 工坊', tone: 'paper' },
      { label: 'JavaScript', tone: 'outline' },
      { label: 'Python', tone: 'paper' },
      { label: 'Electron', tone: 'outline' },
      { label: 'LaTeX', tone: 'accent' },
      { label: 'AI Agent', tone: 'paper' },
      { label: 'BLEACH', tone: 'outline' },
      { label: 'Markdown', tone: 'paper' },
      { label: 'zpf2234.com', tone: 'accent' }
    ];

    const bodies = [];
    let pitRunning = false;
    let dragged = null;
    let dragMoved = false;
    let dragOffsetX = 0, dragOffsetY = 0;
    let lastPX = 0, lastPY = 0;

    function setupPit() {
      if (pitRunning) return;
      pitRunning = true;
      const rect = pit.getBoundingClientRect();
      const W = Math.max(300, rect.width);
      const H = Math.max(260, rect.height);

      TAGS.forEach((item, i) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `pit-pill pit-${item.tone}`;
        el.textContent = item.label;
        el.setAttribute('data-cursor', 'toss');
        pit.append(el);

        const bw = Math.max(88, el.offsetWidth);
        const bh = Math.max(40, el.offsetHeight);
        const cols = Math.max(3, Math.floor(W / 165));
        const col = i % cols;
        const row = Math.floor(i / cols);

        const b = {
          el,
          item,
          w: bw,
          h: bh,
          r: Math.max(bw * 0.42, bh * 0.55),
          x: Math.min(W - bw / 2 - 12, Math.max(bw / 2 + 12, (col + 0.5) * (W / cols) + (Math.random() - 0.5) * 24)),
          y: reduced ? H - bh / 2 - 18 - row * (bh + 14) : -40 - i * 48,
          vx: (Math.random() - 0.5) * 160,
          vy: reduced ? 0 : 40 + Math.random() * 80,
          angle: (Math.random() - 0.5) * 0.24,
          va: (Math.random() - 0.5) * 1.4
        };

        el.addEventListener('pointerdown', e => {
          dragged = b;
          dragMoved = false;
          const pr = pit.getBoundingClientRect();
          const px = e.clientX - pr.left;
          const py = e.clientY - pr.top;
          dragOffsetX = b.x - px;
          dragOffsetY = b.y - py;
          lastPX = px;
          lastPY = py;
          b.vx = 0;
          b.vy = 0;
          el.classList.add('is-grabbed');
          el.setPointerCapture?.(e.pointerId);
        });

        bodies.push(b);
      });

      window.addEventListener('pointermove', e => {
        if (!dragged) return;
        const pr = pit.getBoundingClientRect();
        const px = e.clientX - pr.left;
        const py = e.clientY - pr.top;
        const dx = px - lastPX;
        const dy = py - lastPY;
        if (Math.hypot(dx, dy) > 4) dragMoved = true;
        dragged.x = px + dragOffsetX;
        dragged.y = py + dragOffsetY;
        dragged.vx = dx * 28;
        dragged.vy = dy * 28;
        dragged.va = dx * 0.04;
        lastPX = px;
        lastPY = py;
      }, { passive: true });

      const release = () => {
        if (!dragged) return;
        const released = dragged;
        released.el.classList.remove('is-grabbed');
        dragged = null;
        if (!dragMoved && released.item.action === 'md') {
          document.querySelector('[data-open-md-studio]')?.click();
        }
      };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);

      let prev = performance.now();
      function step(now) {
        const dt = Math.min(0.032, (now - prev) / 1000);
        prev = now;
        const W2 = pit.clientWidth;
        const H2 = pit.clientHeight;
        const gravity = 980;

        for (const b of bodies) {
          if (b === dragged) continue;
          if (!reduced) {
            b.vy += gravity * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.angle += b.va * dt;
            b.vx *= Math.pow(0.86, dt);
            b.va *= Math.pow(0.35, dt);
          }

          const hw = b.w / 2;
          const hh = b.h / 2;
          if (b.x - hw < 8) { b.x = hw + 8; b.vx = Math.abs(b.vx) * 0.55; }
          if (b.x + hw > W2 - 8) { b.x = W2 - hw - 8; b.vx = -Math.abs(b.vx) * 0.55; }
          if (b.y + hh > H2 - 8) {
            b.y = H2 - hh - 8;
            if (Math.abs(b.vy) > 45) b.vy = -b.vy * 0.42;
            else b.vy = 0;
            b.vx *= 0.92;
            b.angle *= 0.92;
          }
          if (b.y - hh < -180 && b.vy < 0) {
            b.y = -180 + hh;
            b.vy = 0;
          }
        }

        // Pairwise capsule/box-aware separation & bounce
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i];
            const b = bodies[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minX = (a.w + b.w) * 0.47;
            const minY = (a.h + b.h) * 0.52;
            const ox = minX - Math.abs(dx);
            const oy = minY - Math.abs(dy);
            if (ox > 0 && oy > 0) {
              if (ox < oy) {
                const sign = dx >= 0 ? 1 : -1;
                const shift = ox * 0.5;
                if (a !== dragged) a.x -= sign * shift;
                if (b !== dragged) b.x += sign * shift;
                const avg = (a.vx + b.vx) * 0.5;
                const sep = (b.vx - a.vx) * 0.3;
                if (a !== dragged) a.vx = avg - sep;
                if (b !== dragged) b.vx = avg + sep;
              } else {
                const sign = dy >= 0 ? 1 : -1;
                const shift = oy * 0.5;
                if (a !== dragged) a.y -= sign * shift;
                if (b !== dragged) b.y += sign * shift;
                const rvy = b.vy - a.vy;
                if (rvy * sign < 0) {
                  const imp = rvy * 0.45;
                  if (a !== dragged) a.vy += imp;
                  if (b !== dragged) b.vy -= imp;
                }
              }
            }
          }
        }

        for (const b of bodies) {
          b.el.style.transform = `translate3d(${(b.x - b.w / 2).toFixed(1)}px, ${(b.y - b.h / 2).toFixed(1)}px, 0) rotate(${b.angle.toFixed(3)}rad)`;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {
          setupPit();
          io.disconnect();
        }
      }, { rootMargin: '120px' });
      io.observe(pit);
    } else {
      setupPit();
    }
  }

  // ── 9. Context-Aware Optical Cursor (Fine Pointer Desktop Only) ──
  const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  const cursorDot = document.getElementById('cursor-dot');
  const cursorRing = document.getElementById('cursor-ring');
  const cursorLabel = document.getElementById('cursor-label');

  if (finePointer && !reduced && cursorDot && cursorRing) {
    let mx = -100, my = -100, rx = -100, ry = -100;
    let visible = false;

    const LABELS = {
      spin: 'DRAG · 旋转',
      read: 'READ',
      md: '写 MD',
      toss: '抓取 · 抛掷',
      action: 'OPEN'
    };

    window.addEventListener('pointermove', e => {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        rx = mx; ry = my;
        cursorDot.classList.add('is-visible');
        cursorRing.classList.add('is-visible');
      }
      const target = e.target instanceof Element ? e.target : null;
      const inPaper = !!target?.closest('.paper-section, .md-studio-dialog');
      cursorDot.classList.toggle('is-on-paper', inPaper);
      cursorRing.classList.toggle('is-on-paper', inPaper);

      const hintEl = target?.closest('[data-cursor]');
      const hint = hintEl?.getAttribute('data-cursor') || '';
      const interactive = !!target?.closest('a, button, input, textarea, select');

      if (hint && LABELS[hint]) {
        cursorRing.classList.add('has-label');
        cursorRing.classList.remove('is-hover');
        if (cursorLabel) cursorLabel.textContent = LABELS[hint];
      } else {
        cursorRing.classList.remove('has-label');
        cursorRing.classList.toggle('is-hover', interactive);
        if (cursorLabel) cursorLabel.textContent = '';
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      visible = false;
      cursorDot.classList.remove('is-visible');
      cursorRing.classList.remove('is-visible');
    });

    function animateCursor() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      cursorDot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      cursorRing.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      requestAnimationFrame(animateCursor);
    }
    requestAnimationFrame(animateCursor);
  }

  // ── 10. Keyboard Shortcuts (M: Write MD, T: Theme, Arrows: Discs, Space: Music) ──
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const t = e.target;
    if (t instanceof Element && t.closest('input, textarea, select, [contenteditable]')) return;
    if (document.querySelector('dialog[open]')) return;

    const k = e.key.toLowerCase();
    if (k === 'm') {
      e.preventDefault();
      document.querySelector('[data-open-md-studio]')?.click();
    } else if (k === 't') {
      e.preventDefault();
      document.getElementById('theme-toggle')?.click();
    } else if (k === 'arrowright') {
      setDisc(activeDisc + 1);
    } else if (k === 'arrowleft') {
      setDisc(activeDisc - 1);
    } else if (k === ' ' && window.scrollY < window.innerHeight * 0.9) {
      e.preventDefault();
      toggleAudio();
    }
  });
}());
