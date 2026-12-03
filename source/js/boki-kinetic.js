(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  // ── 1. Preloader Curtain (00 -> 100 italic serif counter + upward clip wipe) ──
  const loader = document.getElementById('loader');
  const counterEl = document.getElementById('loader-counter');
  const barEl = document.getElementById('loader-bar-fill');
  const INTRO_KEY = 'boki-ultra-intro-v1';

  function runIntro(force) {
    if (!loader) {
      body.classList.add('is-loaded');
      return;
    }
    let seen = false;
    try { seen = sessionStorage.getItem(INTRO_KEY) === '1'; } catch (_) {}

    if (reduced || (seen && !force)) {
      loader.classList.add('is-done');
      loader.setAttribute('aria-hidden', 'true');
      body.classList.add('is-loaded');
      return;
    }

    body.classList.remove('is-loaded');
    loader.classList.remove('is-done', 'is-lifting');
    loader.removeAttribute('aria-hidden');

    const duration = 740;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      if (counterEl) counterEl.textContent = String(Math.round(eased * 100)).padStart(2, '0');
      if (barEl) barEl.style.transform = `scaleX(${eased.toFixed(4)})`;
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          loader.classList.add('is-lifting');
          body.classList.add('is-loaded');
          try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (_) {}
          setTimeout(() => {
            loader.classList.add('is-done');
            loader.setAttribute('aria-hidden', 'true');
          }, 900);
        }, 90);
      }
    }
    requestAnimationFrame(tick);
  }

  runIntro(false);
  document.getElementById('replay-intro')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    runIntro(true);
  });

  // ── 2. Live Shanghai Clock (HH:MM) ──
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

  // ── 3. Music Toggle (Persistent 44px Circular Button) ──
  const audio = document.getElementById('stage-audio');
  const musicBtn = document.getElementById('musicToggle');
  function syncMusic(playing) {
    musicBtn?.classList.toggle('is-playing', playing);
    musicBtn?.setAttribute('aria-pressed', String(playing));
  }
  function toggleMusic() {
    if (!audio) return;
    if (audio.paused) {
      if (!audio.src && audio.dataset.src) audio.src = audio.dataset.src;
      audio.volume = 0.36;
      audio.play().then(() => syncMusic(true)).catch(() => {});
    } else {
      audio.pause();
      syncMusic(false);
    }
  }
  musicBtn?.addEventListener('click', toggleMusic);
  audio?.addEventListener('pause', () => syncMusic(false));
  audio?.addEventListener('play', () => syncMusic(true));

  // ── 4. Scroll Choreography: Nav + Marquee Skew + 3D Work Corridor + Bridge Polarity Shift ──
  const nav = document.getElementById('nav');
  const marqueeTracks = [...document.querySelectorAll('.marquee-track')];
  const workSection = document.getElementById('work');
  const workCards = [...document.querySelectorAll('.corridor-card')];
  const hudTitle = document.getElementById('work-hud-title');
  const hudSub = document.getElementById('work-hud-sub');
  const hudCount = document.getElementById('work-hud-count');
  const hudFill = document.getElementById('work-hud-fill');

  const bridgeSection = document.getElementById('bridge');
  const bridgeBeats = [...document.querySelectorAll('.bridge-beat')];
  const bridgeLight = document.getElementById('bridge-light');
  const indexSection = document.getElementById('index');
  const contactSection = document.getElementById('contact');

  // Split bridge beat sentences into per-character spans (.ch) for 3D scatter/assemble
  bridgeBeats.forEach(beat => {
    const text = beat.textContent.trim();
    beat.textContent = '';
    [...text].forEach((ch, idx) => {
      const span = document.createElement('span');
      span.className = 'ch';
      span.textContent = ch;
      span.style.setProperty('--dx', `${((idx * 37) % 140 - 70)}px`);
      span.style.setProperty('--dy', `${((idx * 53) % 120 - 60)}px`);
      span.style.setProperty('--dz', `${((idx * 71) % 240 - 120)}px`);
      beat.append(span);
    });
  });

  let lastY = window.scrollY;
  let smoothSkew = 0;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function onScroll() {
    const y = window.scrollY;
    const vh = window.innerHeight || 900;
    const dy = y - lastY;
    lastY = y;

    // Smart top nav hide/reveal
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 40);
      if (y > 180 && dy > 7) nav.classList.add('is-hidden');
      else if (dy < -4 || y <= 140) nav.classList.remove('is-hidden');
    }

    // Marquee velocity skew
    if (!reduced && marqueeTracks.length) {
      const targetSkew = clamp(dy * 0.16, -8, 8);
      smoothSkew += (targetSkew - smoothSkew) * 0.25;
      marqueeTracks.forEach((track, i) => {
        track.style.setProperty('--skew', `${(i % 2 === 0 ? smoothSkew : -smoothSkew).toFixed(2)}deg`);
      });
    }

    // 3D Spatial Work Corridor
    if (workSection && workCards.length) {
      const rect = workSection.getBoundingClientRect();
      const span = Math.max(1, workSection.offsetHeight - vh);
      const prog = clamp(-rect.top / span, 0, 1);
      if (hudFill) hudFill.style.transform = `scaleX(${prog.toFixed(4)})`;

      const total = workCards.length;
      const focusIdx = prog * (total - 1);
      let nearestIdx = 0;
      let nearestDist = Infinity;

      workCards.forEach((card, i) => {
        const delta = i - focusIdx; // 0 = focal plane, >0 = deeper in Z, <0 = passed camera
        const absD = Math.abs(delta);
        if (absD < nearestDist) {
          nearestDist = absD;
          nearestIdx = i;
        }
        const z = -delta * 520;
        const lane = i % 2 === 0 ? 1 : -1;
        const x = lane * (window.innerWidth < 760 ? 22 : 165) + delta * lane * 45;
        const yOff = delta * 58;
        const rotY = -lane * 7 - delta * lane * 4;
        const opacity = delta < -0.75 ? clamp(1 - (-delta - 0.75) * 2.2, 0, 1) : clamp(1 - Math.max(0, delta - 0.25) * 0.65, 0, 1);
        const scale = clamp(1 - Math.max(0, delta) * 0.12 + Math.max(0, -delta) * 0.08, 0.55, 1.25);

        card.style.transform = `translate3d(${x.toFixed(1)}px, ${yOff.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.pointerEvents = absD < 0.55 ? 'auto' : 'none';
        card.classList.toggle('is-near', absD < 0.42);
      });

      const activeCard = workCards[nearestIdx];
      if (activeCard) {
        if (hudTitle) hudTitle.textContent = activeCard.dataset.title || '';
        if (hudSub) hudSub.textContent = activeCard.dataset.sub || '';
        if (hudCount) hudCount.textContent = `${nearestIdx + 1}/${total}`;
      }
    }

    // Starlight Bridge + Radial Light Orb Polarity Shift into Paper Index
    let paperActive = false;
    if (bridgeSection) {
      const rect = bridgeSection.getBoundingClientRect();
      const span = Math.max(1, bridgeSection.offsetHeight - vh);
      const prog = clamp(-rect.top / span, 0, 1);

      // 3 beats span 0..0.76, radial light orb expands 0.72..1.0
      bridgeBeats.forEach((beat, i) => {
        const start = i * 0.25;
        const mid = start + 0.12;
        const end = start + 0.26;
        let intensity = 0;
        if (prog >= start && prog <= end) {
          intensity = prog < mid ? (prog - start) / (mid - start) : 1 - (prog - mid) / (end - mid);
        }
        const scatter = 1 - clamp(intensity * 1.4, 0, 1);
        beat.style.opacity = clamp(intensity * 1.6, 0, 1).toFixed(3);
        beat.style.setProperty('--scatter', scatter.toFixed(3));
      });

      const orbProg = clamp((prog - 0.72) / 0.25, 0, 1);
      if (bridgeLight) {
        const scale = orbProg * 28;
        bridgeLight.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        bridgeLight.style.opacity = orbProg > 0.01 ? '1' : '0';
      }
      if (prog >= 0.88) paperActive = true;
    }

    if (indexSection) {
      const ir = indexSection.getBoundingClientRect();
      if (ir.top <= vh * 0.45 && ir.bottom >= vh * 0.3) paperActive = true;
    }
    if (contactSection) {
      const cr = contactSection.getBoundingClientRect();
      if (cr.top <= vh * 0.42) paperActive = false;
    }

    body.classList.toggle('theme-paper', paperActive);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  // ── 5. Filterable Paper Index ──
  const filterBtns = [...document.querySelectorAll('.index-filter')];
  const indexRows = [...document.querySelectorAll('.index-row')];
  const indexCount = document.getElementById('index-count');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat || 'all';
      filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      let visible = 0;
      indexRows.forEach(row => {
        const show = cat === 'all' || row.dataset.cat === cat;
        row.hidden = !show;
        if (show) visible += 1;
      });
      if (indexCount) indexCount.textContent = String(visible);
    });
  });

  // ── 6. 50/50 Split-Screen Detail Drawer ──
  const drawer = document.getElementById('detail-drawer');
  const detailItems = window.__BOKI_ITEMS__ || [];
  let activeDetailIdx = -1;

  function openDetail(index) {
    const item = detailItems[index];
    if (!drawer || !item) return;
    activeDetailIdx = index;

    const art = drawer.querySelector('.detail-art-img');
    const code = drawer.querySelector('.detail-code');
    const title = drawer.querySelector('.detail-title');
    const sub = drawer.querySelector('.detail-sub');
    const desc = drawer.querySelector('.detail-desc');
    const specList = drawer.querySelector('.detail-specs');
    const primaryCta = drawer.querySelector('.detail-cta-primary');
    const secondaryCta = drawer.querySelector('.detail-cta-secondary');
    const nextBtn = drawer.querySelector('.detail-next');

    if (art) {
      art.style.backgroundImage = item.cover ? `url("${item.cover}")` : 'none';
      art.dataset.stamp = item.stamp || item.title;
    }
    if (code) code.textContent = `${item.code} · ${item.category}`;
    if (title) title.textContent = item.title;
    if (sub) sub.textContent = item.subtitle || '';
    if (desc) desc.textContent = item.summary || '';

    if (specList) {
      specList.innerHTML = (item.specs || []).map(row =>
        `<div class="detail-spec-row"><dt>${row[0]}</dt><dd>${row[1]}</dd></div>`
      ).join('');
    }

    if (primaryCta) {
      primaryCta.textContent = item.actionLabel || '查看详情';
      primaryCta.onclick = () => {
        if (item.action === 'md') {
          closeDetail();
          document.querySelector('[data-open-md-studio]')?.click();
        } else if (item.url) {
          if (item.external) window.open(item.url, '_blank', 'noopener,noreferrer');
          else window.location.href = item.url;
        }
      };
    }

    if (secondaryCta) {
      if (item.secondaryUrl) {
        secondaryCta.hidden = false;
        secondaryCta.textContent = item.secondaryLabel || '了解更多';
        secondaryCta.href = item.secondaryUrl;
      } else {
        secondaryCta.hidden = true;
      }
    }

    const nextIdx = (index + 1) % detailItems.length;
    if (nextBtn && detailItems[nextIdx]) {
      nextBtn.textContent = `下一项：${detailItems[nextIdx].title} →`;
      nextBtn.onclick = () => openDetail(nextIdx);
    }

    drawer.hidden = false;
    requestAnimationFrame(() => {
      drawer.classList.add('is-open');
      body.classList.add('detail-open');
    });
  }

  function closeDetail() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    body.classList.remove('detail-open');
    setTimeout(() => {
      if (!drawer.classList.contains('is-open')) drawer.hidden = true;
    }, 520);
  }

  drawer?.querySelector('.detail-close')?.addEventListener('click', closeDetail);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && drawer && !drawer.hidden) closeDetail();
  });

  document.querySelectorAll('[data-open-detail]').forEach(el => {
    el.addEventListener('click', e => {
      const idx = Number(el.getAttribute('data-open-detail'));
      if (!Number.isNaN(idx)) {
        e.preventDefault();
        openDetail(idx);
      }
    });
  });

  // ── 7. Contact Copy Action ──
  const copyBtn = document.getElementById('copy-contact');
  const copyToast = document.getElementById('copy-toast');
  copyBtn?.addEventListener('click', async () => {
    const val = copyBtn.dataset.copy || 'https://zpf2234.com';
    try { await navigator.clipboard.writeText(val); } catch (_) {}
    if (copyToast) {
      copyToast.classList.add('is-visible');
      setTimeout(() => copyToast.classList.remove('is-visible'), 2400);
    }
  });

  // ── 8. Native 2D Physics Pit (Zero External CDN, Tactile Grab & Throw) ──
  const pit = document.getElementById('physics-pit');
  if (pit) {
    const PILLS = [
      { label: 'TXT → MD', style: 'blush', serif: true, action: 'md' },
      { label: '2234 工坊', style: 'paper' },
      { label: 'Hexo', style: 'outline' },
      { label: 'JavaScript', style: 'paper' },
      { label: 'Python', style: 'outline' },
      { label: 'Electron', style: 'paper' },
      { label: 'LaTeX', style: 'blush', serif: true },
      { label: 'AI Agent', style: 'outline' },
      { label: 'Markdown', style: 'paper' },
      { label: 'WebGL', style: 'outline' },
      { label: 'BLEACH', style: 'blush', serif: true },
      { label: 'zpf2234.com', style: 'paper', serif: true }
    ];

    const bodies = [];
    let started = false;
    let dragged = null;
    let moved = false;
    let ox = 0, oy = 0, lpx = 0, lpy = 0;

    function startPit() {
      if (started) return;
      started = true;
      const W = Math.max(300, pit.clientWidth);
      const H = Math.max(260, pit.clientHeight);

      PILLS.forEach((item, i) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `pit-pill pit-${item.style}${item.serif ? ' pit-serif' : ''}`;
        el.textContent = item.label;
        el.setAttribute('data-cursor', 'toss');
        pit.append(el);

        const bw = Math.max(96, el.offsetWidth);
        const bh = Math.max(46, el.offsetHeight);
        const cols = Math.max(3, Math.floor(W / 170));
        const col = i % cols;
        const row = Math.floor(i / cols);

        const b = {
          el, item, w: bw, h: bh,
          x: clamp((col + 0.5) * (W / cols) + (Math.random() - 0.5) * 26, bw / 2 + 12, W - bw / 2 - 12),
          y: reduced ? H - bh / 2 - 16 - row * (bh + 12) : -50 - i * 54,
          vx: (Math.random() - 0.5) * 180,
          vy: reduced ? 0 : 60 + Math.random() * 90,
          a: (Math.random() - 0.5) * 0.25,
          va: (Math.random() - 0.5) * 1.5
        };

        el.addEventListener('pointerdown', e => {
          dragged = b;
          moved = false;
          const r = pit.getBoundingClientRect();
          const px = e.clientX - r.left;
          const py = e.clientY - r.top;
          ox = b.x - px; oy = b.y - py;
          lpx = px; lpy = py;
          b.vx = 0; b.vy = 0;
          el.classList.add('is-grabbed');
          el.setPointerCapture?.(e.pointerId);
        });
        bodies.push(b);
      });

      window.addEventListener('pointermove', e => {
        if (!dragged) return;
        const r = pit.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        const dx = px - lpx, dy = py - lpy;
        if (Math.hypot(dx, dy) > 4) moved = true;
        dragged.x = px + ox; dragged.y = py + oy;
        dragged.vx = dx * 30; dragged.vy = dy * 30;
        dragged.va = dx * 0.04;
        lpx = px; lpy = py;
      }, { passive: true });

      const drop = () => {
        if (!dragged) return;
        const rel = dragged;
        rel.el.classList.remove('is-grabbed');
        dragged = null;
        if (!moved && rel.item.action === 'md') {
          document.querySelector('[data-open-md-studio]')?.click();
        }
      };
      window.addEventListener('pointerup', drop);
      window.addEventListener('pointercancel', drop);

      let prev = performance.now();
      function loop(now) {
        const dt = Math.min(0.032, (now - prev) / 1000);
        prev = now;
        const W2 = pit.clientWidth;
        const H2 = pit.clientHeight;

        for (const b of bodies) {
          if (b === dragged) continue;
          if (!reduced) {
            b.vy += 1050 * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.a += b.va * dt;
            b.vx *= Math.pow(0.86, dt);
            b.va *= Math.pow(0.35, dt);
          }
          const hw = b.w / 2, hh = b.h / 2;
          if (b.x - hw < 10) { b.x = hw + 10; b.vx = Math.abs(b.vx) * 0.55; }
          if (b.x + hw > W2 - 10) { b.x = W2 - hw - 10; b.vx = -Math.abs(b.vx) * 0.55; }
          if (b.y + hh > H2 - 10) {
            b.y = H2 - hh - 10;
            b.vy = Math.abs(b.vy) > 45 ? -b.vy * 0.42 : 0;
            b.vx *= 0.92;
            b.a *= 0.92;
          }
        }

        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i], b = bodies[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const minX = (a.w + b.w) * 0.47, minY = (a.h + b.h) * 0.52;
            const px = minX - Math.abs(dx), py = minY - Math.abs(dy);
            if (px > 0 && py > 0) {
              if (px < py) {
                const s = dx >= 0 ? 1 : -1;
                if (a !== dragged) a.x -= s * px * 0.5;
                if (b !== dragged) b.x += s * px * 0.5;
                const avg = (a.vx + b.vx) * 0.5;
                if (a !== dragged) a.vx = avg - (b.vx - a.vx) * 0.25;
                if (b !== dragged) b.vx = avg + (b.vx - a.vx) * 0.25;
              } else {
                const s = dy >= 0 ? 1 : -1;
                if (a !== dragged) a.y -= s * py * 0.5;
                if (b !== dragged) b.y += s * py * 0.5;
                const rvy = b.vy - a.vy;
                if (rvy * s < 0) {
                  if (a !== dragged) a.vy += rvy * 0.45;
                  if (b !== dragged) b.vy -= rvy * 0.45;
                }
              }
            }
          }
        }

        for (const b of bodies) {
          b.el.style.transform = `translate3d(${(b.x - b.w / 2).toFixed(1)}px, ${(b.y - b.h / 2).toFixed(1)}px, 0) rotate(${b.a.toFixed(3)}rad)`;
        }
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) { startPit(); io.disconnect(); }
      }, { rootMargin: '120px' });
      io.observe(pit);
    } else {
      startPit();
    }
  }

  // ── 9. Context-Aware Orbital Lens Cursor ──
  const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  const cDot = document.getElementById('cursor-dot');
  const cRing = document.getElementById('cursor-ring');
  const cText = document.getElementById('cursor-orbit-text');

  if (finePointer && !reduced && cDot && cRing) {
    body.classList.add('has-custom-cursor');
    let mx = -100, my = -100, rx = -100, ry = -100, shown = false;

    const LABELS = {
      view: '查看详情 · VIEW PROJECT · ',
      read: '阅读随记 · READ ARTICLE · ',
      md: '打开写MD · TXT TO MD · ',
      copy: '复制链接 · COPY DOMAIN · ',
      toss: '拖动抛掷 · GRAB & TOSS · '
    };

    window.addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      if (!shown) {
        shown = true; rx = mx; ry = my;
        cDot.classList.add('is-visible');
        cRing.classList.add('is-visible');
      }
      const target = e.target instanceof Element ? e.target : null;
      const onLight = body.classList.contains('theme-paper') || !!target?.closest('.detail-right, .md-studio-dialog');
      cDot.classList.toggle('on-light', onLight);
      cRing.classList.toggle('on-light', onLight);

      const lensEl = target?.closest('[data-cursor]');
      const mode = lensEl?.getAttribute('data-cursor') || '';
      const interactive = !!target?.closest('a, button, input, textarea, select');

      if (mode && LABELS[mode]) {
        cRing.classList.add('is-lens');
        cRing.classList.remove('is-hover');
        if (cText) cText.textContent = LABELS[mode];
      } else {
        cRing.classList.remove('is-lens');
        cRing.classList.toggle('is-hover', interactive);
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      shown = false;
      cDot.classList.remove('is-visible');
      cRing.classList.remove('is-visible');
    });

    function anim() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      cDot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      cRing.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      requestAnimationFrame(anim);
    }
    requestAnimationFrame(anim);
  }

  // ── 10. Global Shortcuts (M -> MD Studio) ──
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const t = e.target;
    if (t instanceof Element && t.closest('input, textarea, select, [contenteditable]')) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      document.querySelector('[data-open-md-studio]')?.click();
    }
  });
}());
