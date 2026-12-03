(function () {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1;
  let particles = [];
  let stars = [];
  let mouse = { x: -9999, y: -9999, active: false };
  let scrollProgress = 0; // 0 in hero, 1 once scrolled away
  let contactProgress = 0; // 0..1 near contact section
  let isPaper = false;

  function sampleWordmarkTargets(width, height) {
    const off = document.createElement('canvas');
    const ow = Math.min(1200, Math.max(480, Math.round(width)));
    const oh = Math.min(460, Math.max(220, Math.round(height * 0.48)));
    off.width = ow;
    off.height = oh;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, ow, oh);

    const fontSize = Math.round(Math.min(ow * 0.28, oh * 0.68, 250));
    octx.fillStyle = '#ffffff';
    octx.font = `italic 300 ${fontSize}px "Noto Serif Display", Georgia, "Times New Roman", serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText('boki.', ow / 2, oh / 2 + fontSize * 0.04);

    const img = octx.getImageData(0, 0, ow, oh).data;
    const step = width < 640 ? 5 : 4;
    const points = [];
    const offsetX = (width - ow) / 2;
    const offsetY = (height - oh) / 2 - height * 0.02;

    for (let y = 0; y < oh; y += step) {
      for (let x = 0; x < ow; x += step) {
        const a = img[(y * ow + x) * 4 + 3];
        if (a > 120) {
          points.push({
            tx: offsetX + x + (Math.random() - 0.5) * 1.4,
            ty: offsetY + y + (Math.random() - 0.5) * 1.4
          });
        }
      }
    }

    // Cap particle count for 60fps butter smoothness
    const maxCount = width < 640 ? 900 : 1650;
    if (points.length > maxCount) {
      const ratio = points.length / maxCount;
      const sampled = [];
      for (let i = 0; i < maxCount; i++) {
        sampled.push(points[Math.floor(i * ratio)]);
      }
      return sampled;
    }
    return points;
  }

  function buildScene() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targets = sampleWordmarkTargets(W, H);
    const blossomRadius = Math.min(W, H) * 0.14;

    particles = targets.map((pt, i) => {
      // Polar rose petal silhouette for contact section reunion
      const theta = (i / Math.max(1, targets.length)) * Math.PI * 2 * 5;
      const petalR = blossomRadius * (0.35 + 0.65 * Math.abs(Math.cos(2.5 * theta)));
      const bx = W * 0.5 + Math.cos(theta) * petalR;
      const by = H * 0.29 + Math.sin(theta) * petalR * 0.85;

      // Scattered cosmic drift coordinates
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.max(W, H) * (0.25 + Math.random() * 0.55);

      return {
        x: reduced ? pt.tx : W * 0.5 + (Math.random() - 0.5) * W * 0.7,
        y: reduced ? pt.ty : H * 0.5 + (Math.random() - 0.5) * H * 0.6,
        vx: 0,
        vy: 0,
        tx: pt.tx,
        ty: pt.ty,
        sx: W * 0.5 + Math.cos(angle) * dist,
        sy: H * 0.5 + Math.sin(angle) * dist,
        bx,
        by,
        size: 1.0 + Math.random() * 1.4,
        blush: Math.random() < 0.14,
        phase: Math.random() * Math.PI * 2
      };
    });

    const starCount = W < 640 ? 60 : 120;
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.6 + Math.random() * 1.35,
      vx: (Math.random() - 0.5) * 10,
      vy: -6 - Math.random() * 14,
      alpha: 0.2 + Math.random() * 0.55,
      blush: Math.random() < 0.18,
      twinkle: Math.random() * Math.PI * 2
    }));
  }

  window.addEventListener('pointermove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  }, { passive: true });
  document.addEventListener('mouseleave', () => { mouse.active = false; });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildScene, 180);
  });

  function updateScrollState() {
    const y = window.scrollY;
    scrollProgress = Math.max(0, Math.min(1, y / Math.max(1, H * 0.85)));
    const contact = document.getElementById('contact');
    if (contact) {
      const rect = contact.getBoundingClientRect();
      const enter = 1 - Math.max(0, Math.min(1, (rect.top - H * 0.15) / (H * 0.85)));
      contactProgress = enter;
    } else {
      contactProgress = 0;
    }
    isPaper = document.body.classList.contains('theme-paper');
  }

  window.addEventListener('scroll', updateScrollState, { passive: true });

  let last = performance.now();
  function render(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now * 0.001;

    updateScrollState();
    ctx.clearRect(0, 0, W, H);

    // Subtle global opacity drop when in paper index so text stays razor-crisp
    const fieldAlpha = isPaper ? 0.18 : 1;

    // 1. Ambient drifting starfield
    for (const s of stars) {
      if (!reduced) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y < -10) { s.y = H + 10; s.x = Math.random() * W; }
        if (s.x < -10) s.x = W + 10;
        if (s.x > W + 10) s.x = -10;
      }
      const pulse = 0.65 + 0.35 * Math.sin(t * 1.6 + s.twinkle);
      ctx.globalAlpha = s.alpha * pulse * fieldAlpha;
      ctx.fillStyle = isPaper ? '#2A30D8' : (s.blush ? '#FFC4D6' : '#F4F5FF');
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Hero wordmark particle cloud -> cosmic scatter -> contact blossom
    const inHero = 1 - scrollProgress;
    const inContact = contactProgress;
    const activeOpacity = Math.max(inHero, inContact * 0.9, isPaper ? 0.05 : 0.26);

    for (const p of particles) {
      let gx, gy;
      if (inContact > 0.15) {
        gx = p.sx + (p.bx - p.sx) * inContact;
        gy = p.sy + (p.by - p.sy) * inContact;
      } else {
        gx = p.tx + (p.sx - p.tx) * scrollProgress;
        gy = p.ty + (p.sy - p.ty) * scrollProgress;
      }

      if (!reduced) {
        const wobble = inHero > 0.2 ? 1.6 : 6.0;
        gx += Math.sin(t * 1.2 + p.phase) * wobble;
        gy += Math.cos(t * 1.1 + p.phase) * wobble;

        const dx = gx - p.x;
        const dy = gy - p.y;
        p.vx += dx * 0.075;
        p.vy += dy * 0.075;

        if (mouse.active) {
          const mdx = p.x - mouse.x;
          const mdy = p.y - mouse.y;
          const d2 = mdx * mdx + mdy * mdy;
          const rad = 115;
          if (d2 < rad * rad && d2 > 0.1) {
            const d = Math.sqrt(d2);
            const force = (1 - d / rad) * 9.5;
            p.vx += (mdx / d) * force;
            p.vy += (mdy / d) * force;
          }
        }

        p.vx *= 0.82;
        p.vy *= 0.82;
        p.x += p.vx;
        p.y += p.vy;
      } else {
        p.x = gx;
        p.y = gy;
      }

      ctx.globalAlpha = activeOpacity * (p.blush ? 0.92 : 0.82);
      ctx.fillStyle = isPaper ? '#2A30D8' : (p.blush ? '#FFC4D6' : '#F4F5FF');
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(render);
  }

  buildScene();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => buildScene()).catch(() => {});
  }
  requestAnimationFrame(render);

  window.BokiParticleStage = { rebuild: buildScene };
}());
