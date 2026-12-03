(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  const body = document.body;

  // Shared 60fps 3D Camera & Timeline State read by particle-stage.js for 1:1 physical lockstep!
  const STAGE = {
    smoothY: window.scrollY,
    camZ: 0,
    lookX: 0,
    lookY: 0,
    workP: 0,
    bridgeP: 0,
    warp: 0,
    mobius: 0,
    conv: 0,
    paperActive: false
  };
  window.__BOKI_STAGE__ = STAGE;
  window.__BOKI_SMOOTH_Y__ = STAGE.smoothY;

  // ── 1. Lenis-Grade Smooth Inertia Scroll Engine (lerp 0.088) ──
  let targetY = window.scrollY;
  let smoothY = window.scrollY;
  let velocityY = 0;

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }
  function isModalLocked() {
    return body.classList.contains('detail-open') || !!document.querySelector('dialog[open]');
  }

  if (finePointer && !reduced) {
    window.addEventListener('wheel', e => {
      if (isModalLocked() || e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 36 : (e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY);
      targetY = Math.max(0, Math.min(maxScroll(), targetY + delta * 0.96));
    }, { passive: false });

    window.addEventListener('scroll', () => {
      if (Math.abs(window.scrollY - smoothY) > 4) {
        targetY = window.scrollY;
      }
    }, { passive: true });
  } else {
    window.addEventListener('scroll', () => {
      targetY = window.scrollY;
      smoothY = window.scrollY;
      STAGE.smoothY = smoothY;
      window.__BOKI_SMOOTH_Y__ = smoothY;
    }, { passive: true });
  }

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      const dest = hash === '#top' ? document.body : document.querySelector(hash);
      if (!dest) return;
      e.preventDefault();
      const top = hash === '#top' ? 0 : Math.max(0, dest.getBoundingClientRect().top + window.scrollY);
      if (finePointer && !reduced) targetY = Math.min(maxScroll(), top);
      else window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  // ── 2. Preloader Curtain (0 -> 100 italic serif counter + upward clip-path wipe) ──
  const loader = document.getElementById('loader');
  const counterEl = document.getElementById('loader-counter');
  const barEl = document.getElementById('loader-bar-fill');
  const INTRO_KEY = 'boki-ultra-intro-v3';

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

    const duration = 760;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      if (counterEl) counterEl.textContent = String(Math.round(eased * 100));
      if (barEl) barEl.style.transform = `scaleX(${eased.toFixed(4)})`;
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => {
          loader.classList.add('is-lifting');
          body.classList.add('is-loaded');
          try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (_) {}
          setTimeout(() => {
            loader.classList.add('is-done');
            loader.setAttribute('aria-hidden', 'true');
          }, 900);
        }, 80);
      }
    }
    requestAnimationFrame(step);
  }

  runIntro(false);
  document.getElementById('replay-intro')?.addEventListener('click', () => {
    targetY = 0; smoothY = 0; STAGE.smoothY = 0; window.__BOKI_SMOOTH_Y__ = 0;
    window.scrollTo(0, 0);
    runIntro(true);
  });

  // ── 3. Magnetic Controls ──
  if (finePointer && !reduced) {
    document.querySelectorAll('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.24;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.24;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  // ── 4. Split-Line Mask Reveal ──
  const revealEls = [...document.querySelectorAll('[data-reveal]')];
  if ('IntersectionObserver' in window && !reduced) {
    const revIO = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-inview');
          revIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16 });
    revealEls.forEach(el => revIO.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-inview'));
  }

  // ── 5. Live Shanghai Clock ──
  const clockEl = document.getElementById('live-clock');
  function updateClock() {
    if (!clockEl) return;
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    clockEl.textContent = `${map.hour}:${map.minute}`;
  }
  updateClock();
  setInterval(updateClock, 15000);

  // ── 6. Persistent Speaker Audio Toggle ──
  const audio = document.getElementById('stage-audio');
  const musicBtn = document.getElementById('musicToggle');
  function syncMusic(playing) {
    musicBtn?.classList.toggle('is-playing', playing);
    musicBtn?.setAttribute('aria-pressed', String(playing));
  }
  musicBtn?.addEventListener('click', () => {
    if (!audio) return;
    if (audio.paused) {
      if (!audio.src && audio.dataset.src) audio.src = audio.dataset.src;
      audio.volume = 0.36;
      audio.play().then(() => syncMusic(true)).catch(() => {});
    } else {
      audio.pause();
      syncMusic(false);
    }
  });
  audio?.addEventListener('pause', () => syncMusic(false));
  audio?.addEventListener('play', () => syncMusic(true));

  // ── 7. True 1000px .world 3D Corridor + Bridge Singularity Choreography ──
  const nav = document.getElementById('nav');
  const marqueeTracks = [...document.querySelectorAll('.marquee-track')];
  const workSection = document.getElementById('work');
  const workIntro = document.getElementById('work-intro');
  const worldEl = document.getElementById('corridor-world');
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

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function smoothstep(t) {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  // Exact static 3D world coordinates for each sculpture card inside .world (DZ = 1150px!)
  const DZ = 1150;
  const cardSpecs = [];

  function layoutCorridorCards() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const small = W <= 860;
    const cw = Math.max(220, Math.min(344, W * 0.20));
    const ch = cw * 1.5; // 2:3 vertical studio aspect ratio

    if (workSection && workCards.length) {
      workSection.style.height = `${workCards.length * 75 + 140}vh`;
    }

    cardSpecs.length = 0;
    workCards.forEach((el, i) => {
      const side = (i % 2 === 0) ? -1 : 1; // even left, odd right
      const x = side * W * (small ? 0.08 : 0.13) + Math.sin(i * 2.1) * W * 0.015;
      const y = Math.cos(i * 1.7) * H * 0.065;
      const z = -(i + 1) * DZ; // -1150, -2300, -3450, -4600, -5750, -6900
      const rot = -side * 8; // +8deg on left, -8deg on right (angled inward toward walkway!)
      cardSpecs.push({ el, i, x, y, z, rot, cw, ch });
    });
  }
  layoutCorridorCards();
  window.addEventListener('resize', layoutCorridorCards);

  // Split each bridge beat's main text into character spans (.ch) with measured center pull-in vectors!
  const beatMeta = bridgeBeats.map(beat => {
    const mainEl = beat.querySelector('.beat-main');
    const subEl = beat.querySelector('.beat-sub');
    const charEls = [];
    if (mainEl) {
      const lines = mainEl.innerHTML.split(/<br\s*\/?>/i);
      mainEl.innerHTML = lines.map(line => {
        const spans = [...line.trim()].map(ch => `<span class="ch">${ch}</span>`).join('');
        return `<span class="beat-line">${spans}</span>`;
      }).join('');
      charEls.push(...mainEl.querySelectorAll('.ch'));
    }
    // Pre-assign deterministic organic stagger & pull offsets per character
    const chData = charEls.map((el, idx) => ({
      el,
      stagger: ((idx * 37) % 100) / 100,
      pullX: 0,
      pullY: 0
    }));
    return { beat, subEl, chData, measured: false };
  });

  function measureBeatPullVectors() {
    beatMeta.forEach(bm => {
      const prevOp = bm.beat.style.opacity;
      bm.beat.style.opacity = '0';
      const br = bm.beat.getBoundingClientRect();
      const cx = br.left + br.width * 0.5;
      const cy = br.top + br.height * 0.5;
      bm.chData.forEach(c => {
        c.el.style.transform = '';
        const r = c.el.getBoundingClientRect();
        c.pullX = cx - (r.left + r.width * 0.5);
        c.pullY = cy - (r.top + r.height * 0.5);
      });
      bm.beat.style.opacity = prevOp;
      bm.measured = true;
    });
  }
  setTimeout(measureBeatPullVectors, 200);
  window.addEventListener('resize', () => { beatMeta.forEach(b => { b.measured = false; }); });

  // Mouse camera look target (-0.5 .. +0.5)
  const look = { tx: 0, ty: 0, x: 0, y: 0 };
  if (finePointer && !reduced) {
    window.addEventListener('pointermove', e => {
      look.tx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      look.ty = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    }, { passive: true });
  }

  let smoothSkew = 0;

  function masterLoop() {
    // 1. Advance smooth inertia scroll (lerp 0.088 matching Lenis silk feel!)
    if (finePointer && !reduced && !isModalLocked()) {
      const diff = targetY - smoothY;
      if (Math.abs(diff) > 0.12) {
        const step = diff * 0.088;
        smoothY += step;
        velocityY = step;
        window.scrollTo(0, Math.round(smoothY));
      } else {
        smoothY = targetY;
        velocityY *= 0.8;
      }
    } else {
      velocityY = window.scrollY - smoothY;
      smoothY = window.scrollY;
    }
    STAGE.smoothY = smoothY;
    window.__BOKI_SMOOTH_Y__ = smoothY;

    look.x += (look.tx - look.x) * 0.055;
    look.y += (look.ty - look.y) * 0.055;
    STAGE.lookX = look.x;
    STAGE.lookY = look.y;

    const y = smoothY;
    const vh = window.innerHeight || 900;

    // 2. Smart top nav
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 48);
      if (y > 200 && velocityY > 2.2) nav.classList.add('is-hidden');
      else if (velocityY < -1.5 || y <= 140) nav.classList.remove('is-hidden');
    }

    // 3. Marquee kinetic skew
    if (!reduced && marqueeTracks.length) {
      const goalSkew = clamp(velocityY * 0.22, -7.5, 7.5);
      smoothSkew += (goalSkew - smoothSkew) * 0.18;
      marqueeTracks.forEach((track, i) => {
        track.style.setProperty('--skew', `${(i % 2 === 0 ? smoothSkew : -smoothSkew).toFixed(2)}deg`);
      });
    }

    // 4. True 1000px .world 3D Camera Corridor (1:1 Reference Mechanics!)
    if (workSection && worldEl && cardSpecs.length) {
      const top = workSection.offsetTop;
      const span = Math.max(1, workSection.offsetHeight - vh);
      const workP = clamp((y - top) / span, 0, 1);
      STAGE.workP = workP;

      if (hudFill) hudFill.style.transform = `scaleX(${workP.toFixed(4)})`;

      // "Selected work" zooms 1.0 -> 1.5 and optically blurs 0 -> 10px as camera steps right through it!
      if (workIntro) {
        const tp = clamp(workP * 9, 0, 1);
        workIntro.style.opacity = (1 - tp).toFixed(3);
        workIntro.style.transform = `translateY(-50%) scale(${(1 + tp * 0.5).toFixed(3)})`;
        workIntro.style.filter = tp > 0.01 ? `blur(${(tp * 10).toFixed(1)}px)` : 'none';
      }

      const total = cardSpecs.length;
      const totalTravel = (total + 0.55) * DZ; // 6.55 * 1150 = 7532.5px
      const camZ = workP * totalTravel;
      STAGE.camZ = camZ;

      // Move the entire 3D .world camera rig!
      worldEl.style.transform = `translateZ(${camZ.toFixed(1)}px) rotateY(${(look.x * 7).toFixed(2)}deg) rotateX(${(-look.y * 4).toFixed(2)}deg)`;

      // Outro smoothstep over final 10% of #work as #bridge (-100vh) seamlessly takes over
      const outro = smoothstep((1 - workP) / 0.10);
      const activeIdx = clamp(Math.round((camZ + 700) / DZ - 1), 0, total - 1);

      cardSpecs.forEach(c => {
        const dz = c.z + camZ; // relative Z to camera
        const far = clamp((dz + 5200) / 2600, 0, 1);
        const near = clamp(1 - (dz - 250) / 450, 0, 1);
        const o = far * near * outro;
        const turn = clamp((dz + 1400) / 1400, 0, 1);

        c.el.style.transform = `translate3d(${(c.x - c.cw * 0.5).toFixed(1)}px, ${(c.y - c.ch * 0.5).toFixed(1)}px, ${c.z}px) rotateY(${(c.rot * turn).toFixed(2)}deg)`;
        c.el.style.opacity = o.toFixed(3);
        c.el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        c.el.style.pointerEvents = o > 0.5 ? 'auto' : 'none';

        const isLast = c.i === total - 1;
        const showCap = c.i === activeIdx && workP > 0.02 && (isLast ? outro > 0.02 : dz < 160);
        c.el.classList.toggle('is-near', showCap);
      });

      const cur = cardSpecs[activeIdx]?.el;
      if (cur) {
        if (hudTitle) hudTitle.textContent = cur.dataset.title || '';
        if (hudSub) hudSub.textContent = cur.dataset.sub || '';
        if (hudCount) hudCount.textContent = `${activeIdx + 1} / ${total}`;
      }
    }

    // 5. #bridge Timeline: 3D ∞ Möbius Strip + 3 Manifesto Beats + Singularity Collapse -> #bridge-light Flood!
    let paperActive = false;
    if (bridgeSection) {
      const top = bridgeSection.offsetTop;
      const span = Math.max(1, bridgeSection.offsetHeight - vh);
      // Start slightly early as #work outro completes (-100vh overlap!)
      const p = clamp((y - (top - vh * 0.12)) / (span + vh * 0.12), 0, 1);
      STAGE.bridgeP = p;

      // 0..0.14: hyperspace warp into 3D ∞ Möbius Strip; 0.14..0.78: bold 3D ∞ Möbius Strip holds & rotates; 0.76..0.91: singularity spiral collapse!
      STAGE.warp = clamp(p / 0.82, 0, 1);
      const mobIn = smoothstep((p - 0.03) / 0.13);
      const mobOut = 1 - smoothstep((p - 0.80) / 0.11);
      STAGE.mobius = mobIn * mobOut;
      STAGE.conv = smoothstep((p - 0.76) / 0.15);

      if (p > 0.02 && !beatMeta[0]?.measured) measureBeatPullVectors();

      // 3 Manifesto Beats: rise cleanly into focus, hold inside the glowing 3D ∞ Möbius Strip, then get pulled into the center singularity!
      beatMeta.forEach((bm, k) => {
        const tStart = 0.06 + k * 0.25;
        const tInEnd = tStart + 0.07;
        const tOutStart = tStart + 0.17;
        const tEnd = tStart + 0.25;

        if (p < tStart || p > tEnd) {
          bm.beat.style.opacity = '0';
          return;
        }
        bm.beat.style.opacity = '1';

        const inProg = clamp((p - tStart) / (tInEnd - tStart), 0, 1);
        const outProg = clamp((p - tOutStart) / (tEnd - tOutStart), 0, 1);

        bm.chData.forEach(c => {
          if (outProg <= 0) {
            // Staggered upward rise into sharp focus
            const ci = clamp((inProg * 1.45) - c.stagger * 0.45, 0, 1);
            const easeIn = 1 - Math.pow(1 - ci, 3);
            const yOff = (1 - easeIn) * 28;
            c.el.style.opacity = easeIn.toFixed(3);
            c.el.style.transform = `translate3d(0, ${yOff.toFixed(1)}px, 0)`;
          } else {
            // Pulled inward into the center singularity (toCenter + scale down to 0.15)!
            const co = clamp((outProg * 1.38) - c.stagger * 0.38, 0, 1);
            const pull = co * co;
            const sc = 1 - pull * 0.85;
            c.el.style.opacity = (1 - pull).toFixed(3);
            c.el.style.transform = `translate3d(${(c.pullX * pull).toFixed(1)}px, ${(c.pullY * pull).toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
          }
        });

        if (bm.subEl) {
          const subIn = smoothstep((p - (tStart + 0.03)) / 0.06);
          const subOut = 1 - smoothstep((p - tOutStart) / 0.06);
          bm.subEl.style.opacity = (subIn * subOut).toFixed(3);
        }
      });

      // Two-stage radial light explosion (#bridge-light: 0 -> 0.35 spark -> 15x full-viewport paper flood!)
      if (bridgeLight) {
        let scale = 0;
        if (p > 0.82 && p <= 0.88) {
          const t1 = (p - 0.82) / 0.06;
          scale = (1 - Math.pow(1 - t1, 2)) * 0.38;
        } else if (p > 0.88) {
          const t2 = clamp((p - 0.88) / 0.09, 0, 1);
          scale = 0.38 + (t2 * t2) * 14.8;
        }
        bridgeLight.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        bridgeLight.style.opacity = p > 0.82 ? '1' : '0';
      }

      if (p >= 0.95) paperActive = true;
    }

    if (indexSection) {
      const irTop = indexSection.offsetTop;
      const irBot = irTop + indexSection.offsetHeight;
      if (y + vh * 0.35 >= irTop && y + vh * 0.35 <= irBot) paperActive = true;
    }
    if (contactSection && y + vh * 0.42 >= contactSection.offsetTop) {
      paperActive = false;
    }

    STAGE.paperActive = paperActive;
    body.classList.toggle('theme-paper', paperActive);

    requestAnimationFrame(masterLoop);
  }
  requestAnimationFrame(masterLoop);

  // ── 8. Filterable Paper Index ──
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

  // ── 9. Seamless #transit FLIP Zoom Transition + 50/50 Split-Screen Detail Drawer ──
  const drawer = document.getElementById('detail-drawer');
  const transit = document.getElementById('transit');
  const transitArt = document.getElementById('transit-art');
  const detailItems = window.__BOKI_ITEMS__ || [];
  let lastTriggerMedia = null;

  function animateRect(el, fromR, toR, durationMs, onDone) {
    el.style.visibility = 'visible';
    el.style.width = `${toR.width}px`;
    el.style.height = `${toR.height}px`;
    const dx = fromR.left - toR.left;
    const dy = fromR.top - toR.top;
    const sx = fromR.width / Math.max(1, toR.width);
    const sy = fromR.height / Math.max(1, toR.height);

    el.style.transformOrigin = '0 0';
    el.style.transition = 'none';
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    void el.offsetWidth;

    el.style.transition = `transform ${durationMs}ms cubic-bezier(0.16, 1, 0.3, 1)`;
    el.style.transform = `translate3d(${toR.left.toFixed(1)}px, ${toR.top.toFixed(1)}px, 0) scale(1, 1)`;
    el.style.left = '0px';
    el.style.top = '0px';

    // Wait: since left:0, top:0, initial translate3d must start at fromR.left, fromR.top!
    el.style.transition = 'none';
    el.style.transform = `translate3d(${fromR.left.toFixed(1)}px, ${fromR.top.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    void el.offsetWidth;
    el.style.transition = `transform ${durationMs}ms cubic-bezier(0.16, 1, 0.3, 1)`;
    el.style.transform = `translate3d(${toR.left.toFixed(1)}px, ${toR.top.toFixed(1)}px, 0) scale(1, 1)`;

    setTimeout(() => {
      if (onDone) onDone();
    }, durationMs);
  }

  function openDetail(index, sourceMediaEl) {
    const item = detailItems[index];
    if (!drawer || !item) return;

    const art = drawer.querySelector('.detail-art-img');
    const code = drawer.querySelector('.detail-code');
    const title = drawer.querySelector('.detail-title');
    const sub = drawer.querySelector('.detail-sub');
    const desc = drawer.querySelector('.detail-desc');
    const specList = drawer.querySelector('.detail-specs');
    const primaryCta = drawer.querySelector('.detail-cta-primary');
    const secondaryCta = drawer.querySelector('.detail-cta-secondary');
    const nextBtn = drawer.querySelector('.detail-next-btn');
    const nextName = drawer.querySelector('.detail-next-name');

    const artUrl = window.BokiSculptures ? window.BokiSculptures.getArt(item.sculpture) : '';
    if (art && artUrl) art.style.backgroundImage = `url("${artUrl}")`;
    if (code) code.textContent = `${item.category}，${item.date}`;
    if (title) title.textContent = item.title;
    if (sub) sub.textContent = item.enTitle || item.subtitle || '';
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
    if (nextName && detailItems[nextIdx]) nextName.textContent = detailItems[nextIdx].title;
    if (nextBtn) nextBtn.onclick = () => openDetail(nextIdx, null);

    lastTriggerMedia = sourceMediaEl || null;
    const fromRect = (!reduced && sourceMediaEl) ? sourceMediaEl.getBoundingClientRect() : null;

    drawer.hidden = false;
    body.classList.add('detail-open');

    if (fromRect && transit && transitArt && art && fromRect.width > 20) {
      art.style.opacity = '0';
      transitArt.style.backgroundImage = `url("${artUrl}")`;
      requestAnimationFrame(() => {
        drawer.classList.add('is-open');
        const toRect = art.getBoundingClientRect();
        animateRect(transit, fromRect, toRect, 820, () => {
          art.style.opacity = '1';
          transit.style.visibility = 'hidden';
        });
      });
    } else {
      if (art) art.style.opacity = '1';
      requestAnimationFrame(() => drawer.classList.add('is-open'));
    }
  }

  function closeDetail() {
    if (!drawer) return;
    const art = drawer.querySelector('.detail-art-img');
    const fromRect = (!reduced && art) ? art.getBoundingClientRect() : null;
    const toRect = (!reduced && lastTriggerMedia && lastTriggerMedia.isConnected)
      ? lastTriggerMedia.getBoundingClientRect()
      : null;

    drawer.classList.remove('is-open');
    body.classList.remove('detail-open');

    if (fromRect && toRect && transit && toRect.width > 20 && toRect.bottom > 0 && toRect.top < window.innerHeight) {
      if (art) art.style.opacity = '0';
      animateRect(transit, fromRect, toRect, 680, () => {
        transit.style.visibility = 'hidden';
        if (art) art.style.opacity = '1';
      });
    }

    setTimeout(() => {
      if (!drawer.classList.contains('is-open')) drawer.hidden = true;
    }, 680);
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
        const mediaEl = el.querySelector('.corridor-media');
        openDetail(idx, mediaEl);
      }
    });
  });

  // ── 10. Contact Domain Copy Toast ──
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

  // ── 11. Open-Stage 2D Physics Toybox ──
  const pit = document.getElementById('physics-pit');
  if (pit) {
    const PILLS = [
      { label: 'TXT → MD', style: 'blush', serif: true, action: 'md' },
      { label: 'TypeScript', style: 'paper' },
      { label: 'Python', style: 'outline' },
      { label: '2234 工坊', style: 'paper' },
      { label: 'Electron', style: 'outline' },
      { label: 'LaTeX', style: 'blush', serif: true },
      { label: 'DeepSeek', style: 'paper' },
      { label: 'Hexo', style: 'outline' },
      { label: 'WebGL', style: 'blush' },
      { label: 'Markdown', style: 'paper' },
      { label: 'AI Agent', style: 'outline' },
      { label: 'SQLite', style: 'paper', serif: true },
      { label: 'BLEACH', style: 'blush', serif: true },
      { label: 'zpf2234.com', style: 'paper', serif: true }
    ];

    const bodies = [];
    let started = false, dragged = null, moved = false;
    let ox = 0, oy = 0, lpx = 0, lpy = 0;

    function startPit() {
      if (started) return;
      started = true;
      const W = Math.max(320, pit.clientWidth);
      const H = Math.max(260, pit.clientHeight);

      PILLS.forEach((item, i) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `pit-pill pit-${item.style}${item.serif ? ' pit-serif' : ''}`;
        el.textContent = item.label;
        el.setAttribute('data-cursor', 'toss');
        pit.append(el);

        const bw = Math.max(104, el.offsetWidth);
        const bh = Math.max(48, el.offsetHeight);
        const cols = Math.max(3, Math.floor(W / 175));
        const col = i % cols;
        const row = Math.floor(i / cols);

        const b = {
          el, item, w: bw, h: bh,
          x: clamp((col + 0.5) * (W / cols) + (Math.random() - 0.5) * 34, bw / 2 + 12, W - bw / 2 - 12),
          y: reduced ? H - bh / 2 - 14 - row * (bh + 12) : -60 - i * 56,
          vx: (Math.random() - 0.5) * 190,
          vy: reduced ? 0 : 70 + Math.random() * 110,
          a: (Math.random() - 0.5) * 0.34,
          va: (Math.random() - 0.5) * 1.6
        };

        el.addEventListener('pointerdown', e => {
          dragged = b; moved = false;
          const r = pit.getBoundingClientRect();
          const px = e.clientX - r.left, py = e.clientY - r.top;
          ox = b.x - px; oy = b.y - py; lpx = px; lpy = py;
          b.vx = 0; b.vy = 0;
          el.classList.add('is-grabbed');
          el.setPointerCapture?.(e.pointerId);
        });
        bodies.push(b);
      });

      window.addEventListener('pointermove', e => {
        if (!dragged) return;
        const r = pit.getBoundingClientRect();
        const px = e.clientX - r.left, py = e.clientY - r.top;
        const dx = px - lpx, dy = py - lpy;
        if (Math.hypot(dx, dy) > 4) moved = true;
        dragged.x = px + ox; dragged.y = py + oy;
        dragged.vx = dx * 32; dragged.vy = dy * 32;
        dragged.va = dx * 0.045;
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
        const W2 = pit.clientWidth, H2 = pit.clientHeight;

        for (const b of bodies) {
          if (b === dragged) continue;
          if (!reduced) {
            b.vy += 1100 * dt;
            b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
            b.vx *= Math.pow(0.87, dt);
            b.va *= Math.pow(0.35, dt);
          }
          const hw = b.w / 2, hh = b.h / 2;
          if (b.x - hw < 6) { b.x = hw + 6; b.vx = Math.abs(b.vx) * 0.58; }
          if (b.x + hw > W2 - 6) { b.x = W2 - hw - 6; b.vx = -Math.abs(b.vx) * 0.58; }
          if (b.y + hh > H2 - 8) {
            b.y = H2 - hh - 8;
            b.vy = Math.abs(b.vy) > 48 ? -b.vy * 0.44 : 0;
            b.vx *= 0.92; b.a *= 0.93;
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
                if (a !== dragged) a.vx = avg - (b.vx - a.vx) * 0.28;
                if (b !== dragged) b.vx = avg + (b.vx - a.vx) * 0.28;
              } else {
                const s = dy >= 0 ? 1 : -1;
                if (a !== dragged) a.y -= s * py * 0.5;
                if (b !== dragged) b.y += s * py * 0.5;
                const rvy = b.vy - a.vy;
                if (rvy * s < 0) {
                  if (a !== dragged) a.vy += rvy * 0.46;
                  if (b !== dragged) b.vy -= rvy * 0.46;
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
      }, { rootMargin: '150px' });
      io.observe(pit);
    } else {
      startPit();
    }
  }

  // ── 12. Orbital Crosshair Lens Cursor ──
  const cDot = document.getElementById('cursor-dot');
  const cRing = document.getElementById('cursor-ring');
  const cText = document.getElementById('cursor-orbit-text');

  if (finePointer && !reduced && cDot && cRing) {
    body.classList.add('has-custom-cursor');
    let mx = -100, my = -100, rx = -100, ry = -100, shown = false;

    const LABELS = {
      view: '查看作品 · View project · ',
      read: '阅读随记 · Read note · ',
      md: '打开写MD · Open studio · ',
      copy: '复制域名 · Copy link · ',
      toss: '抓起抛掷 · Grab & toss · '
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

    function animCursor() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      cDot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      cRing.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      requestAnimationFrame(animCursor);
    }
    requestAnimationFrame(animCursor);
  }

  // ── 13. Keyboard Shortcut: M opens TXT -> MD Studio ──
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
