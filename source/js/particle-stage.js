(function () {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 760;
  const COUNT = isMobile ? 11000 : 24000;
  const AMBIENT = isMobile ? 900 : 2200;
  const TOTAL = COUNT + AMBIENT;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Palette tones in shader:
  // 0 = Crisp Starlight Ivory (#F8F9FF)
  // 1 = Soft Porcelain Petal Blush (#FFE3EE)
  // 2 = Rich Crabapple Rouge-Pink (#FF6FA5 — 西府海棠胭脂红)
  // 3 = Warm Golden Stamen Pollen (#FFD978 — 金黄花蕊)
  // 4 = Misty Celadon-Periwinkle Leaf & Twig (#A8E6CF / #C2C8FF)

  // ── 1. Sample Monumental Italic "Boki" Wordmark (Dense Stroke Edges + Volumetric Fill) ──
  function sampleWordmarkPoints(count, width, height) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);

    const off = document.createElement('canvas');
    const ow = Math.max(680, Math.min(1720, Math.round(width)));
    const oh = Math.max(320, Math.min(780, Math.round(height * 0.78)));
    off.width = ow;
    off.height = oh;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, ow, oh);

    const fontSize = Math.round(Math.min(ow * 0.39, oh * 0.82));
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 300 ${fontSize}px "Noto Serif Display", Georgia, "Times New Roman", serif`;
    ctx.fillText('Boki', ow * 0.5, oh * 0.50);

    const data = ctx.getImageData(0, 0, ow, oh).data;
    const edgePts = [];
    const innerPts = [];
    const stride = isMobile ? 2 : 1;

    for (let y = 2; y < oh - 2; y += stride) {
      for (let x = 2; x < ow - 2; x += stride) {
        const a = data[(y * ow + x) * 4 + 3];
        if (a > 90) {
          const aL = data[(y * ow + (x - 2)) * 4 + 3];
          const aR = data[(y * ow + (x + 2)) * 4 + 3];
          const aU = data[((y - 2) * ow + x) * 4 + 3];
          const aD = data[((y + 2) * ow + x) * 4 + 3];
          const isEdge = (aL < 90 || aR < 90 || aU < 90 || aD < 90);
          const px = x + (width - ow) * 0.5 - width * 0.5;
          const py = y + (height - oh) * 0.47 - height * 0.5;
          if (isEdge) edgePts.push([px, py]);
          else if (((x + y) & 1) === 0) innerPts.push([px, py]);
        }
      }
    }

    const edgeQuota = Math.floor(count * 0.48);
    for (let i = 0; i < count; i++) {
      let pt;
      let isEdge = false;
      if (i < edgeQuota && edgePts.length > 0) {
        pt = edgePts[(i * 73) % edgePts.length];
        isEdge = true;
      } else if (innerPts.length > 0) {
        pt = innerPts[Math.floor(Math.random() * innerPts.length)];
      } else if (edgePts.length > 0) {
        pt = edgePts[i % edgePts.length];
        isEdge = true;
      } else {
        pt = [0, 0];
      }

      const jitter = isEdge ? 1.3 : 2.8;
      pos[i * 3 + 0] = pt[0] + (Math.random() - 0.5) * jitter;
      pos[i * 3 + 1] = pt[1] + (Math.random() - 0.5) * jitter;
      pos[i * 3 + 2] = (Math.random() - 0.5) * (isEdge ? 14 : 42);

      // Subtle blush & golden stardust woven into crisp ivory calligraphy
      const r = Math.random();
      tone[i] = isEdge ? (r < 0.16 ? 1 : 0) : (r < 0.22 ? 1 : (r < 0.30 ? 2 : (r < 0.33 ? 3 : 0)));
    }

    return { pos, tone };
  }

  // ── 2. Botanical 3D Semi-Double Crabapple Blossom Branch (盛放西府海棠花枝) ──
  // Local coordinates centered at (0, 0, 0) so we can rotate in true 3D and place at any anchor!
  function buildCrabappleSculpture(count, radius, withBranch) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);
    const R = radius;

    // Painter's Order (BACK-TO-FRONT so leaves/branch sit behind petals, and golden stamens crown the center!)
    const qTwig = Math.floor(count * (withBranch ? 0.07 : 0));
    const qBud = qTwig + Math.floor(count * (withBranch ? 0.07 : 0));
    const qLeaf = qBud + Math.floor(count * (withBranch ? 0.07 : 0));
    const qOuter = qLeaf + Math.floor(count * (withBranch ? 0.40 : 0.49));
    const qInner = qOuter + Math.floor(count * (withBranch ? 0.24 : 0.29));

    // Helper: 3D rotation around arbitrary tilt
    function rot3D(x, y, z, rx, ry, rz) {
      let y1 = y * Math.cos(rx) - z * Math.sin(rx);
      let z1 = y * Math.sin(rx) + z * Math.cos(rx);
      let x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
      let z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
      let x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
      let y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
      return [x3, y3, z2];
    }

    for (let i = 0; i < count; i++) {
      let lx = 0, ly = 0, lz = 0, col = 0;

      if (i < qTwig) {
        // 1 (Back): Poetic S-Curved Crabapple Branch & Drooping Pedicel (斜逸海棠枝干与垂丝花梗)
        const isPedicel = Math.random() < 0.28;
        if (isPedicel) {
          const s = Math.random();
          lx = R * (0.52 + 0.46 * s);
          ly = R * (-0.34 - 0.36 * Math.sin(s * 1.35));
          lz = R * (-0.28 - 0.08 * s) + (Math.random() - 0.5) * R * 0.02;
          col = 2;
        } else {
          const s = Math.random();
          const bx = R * (-1.18 + 2.35 * s);
          const by = R * (0.86 - 1.46 * s + 0.14 * Math.sin(s * Math.PI * 2));
          const bz = R * (-0.36 - 0.12 * Math.cos(s * Math.PI));
          const thick = R * (0.036 * (1 - 0.55 * s));
          const th = Math.random() * Math.PI * 2;
          lx = bx + Math.cos(th) * thick;
          ly = by + Math.sin(th) * thick;
          lz = bz + (Math.random() - 0.5) * thick;
          col = 4;
        }
      } else if (i < qBud) {
        // 2 (Back-Mid): Plump Unopened Deep-Rouge Crabapple Bud (含苞待放胭脂花苞)
        const budCx = R * 0.98;
        const budCy = R * -0.68;
        const budCz = R * -0.26;
        const br = R * 0.25;

        const pBud = i % 4;
        const u = Math.random();
        const ang = (pBud / 4) * Math.PI * 2 + u * 0.45 + (Math.random() - 0.5) * 0.85;
        const env = Math.sin(Math.pow(u, 0.78) * Math.PI);
        const rad = br * 0.56 * env * (Math.random() < 0.65 ? 1.0 : Math.sqrt(Math.random()));
        const bx = Math.cos(ang) * rad;
        const by = -br * (0.85 * (u - 0.35));
        const bz = Math.sin(ang) * rad;
        const tilted = rot3D(bx, by, bz, 0.22, -0.18, 0.52);
        lx = budCx + tilted[0];
        ly = budCy + tilted[1];
        lz = budCz + tilted[2];
        col = u > 0.22 ? 2 : 4;
      } else if (i < qLeaf) {
        // 3 (Back-Mid): Two Veined Translucent Young Crabapple Leaves (两片清透叶脉衬叶)
        const leafIdx = i % 2;
        const u = Math.pow(Math.random(), 0.85);
        const isVein = Math.random() < 0.28;
        const v = isVein
          ? (Math.random() < 0.45 ? 0 : (Math.random() < 0.5 ? -1 : 1) * Math.random() * 0.85)
          : (Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : (Math.random() * 2 - 1));

        const leafLen = R * (leafIdx === 0 ? 0.70 : 0.56);
        const serrate = 1 + 0.06 * Math.sin(u * 26);
        const wid = leafLen * 0.36 * Math.sin(Math.pow(u, 0.75) * Math.PI) * serrate;
        const px = v * wid;
        const py = leafLen * u;
        const pz = -Math.pow(u, 1.4) * leafLen * 0.18 + Math.abs(v) * leafLen * 0.08;

        if (leafIdx === 0) {
          const rL = rot3D(px, py, pz, 0.32, 0.22, -2.18);
          lx = R * -0.54 + rL[0];
          ly = R * 0.48 + rL[1];
          lz = R * -0.30 + rL[2];
        } else {
          const rL = rot3D(px, py, pz, -0.26, -0.20, 0.95);
          lx = R * 0.48 + rL[0];
          ly = R * -0.28 + rL[1];
          lz = R * -0.32 + rL[2];
        }
        col = 4;
      } else if (i < qOuter) {
        // 4 (Main Tier): 5 Broadly-Obovate Ruffled Outer Crabapple Petals (外轮五瓣，12点方向正瓣朝上，胭脂晕染)
        const pIdx = i % 5;
        const rotAng = (pIdx / 5) * Math.PI * 2;

        const mode = Math.random();
        let u, v;
        if (mode < 0.36) {
          u = 0.20 + 0.80 * Math.random();
          v = (Math.random() < 0.5 ? -1 : 1) * (0.93 + Math.random() * 0.07);
        } else if (mode < 0.56) {
          const veinIdx = (i % 5) - 2;
          u = Math.pow(Math.random(), 0.82) * 0.92;
          v = (veinIdx / 2.5) * (0.28 + 0.72 * u) + (Math.random() - 0.5) * 0.038;
        } else {
          u = Math.pow(Math.random(), 0.72);
          v = (Math.random() * 2 - 1) * 0.96;
        }

        const obovate = Math.sin(Math.pow(u, 0.68) * Math.PI * 0.94) * (0.20 + 0.80 * Math.pow(u, 0.45));
        const notch = 1 - 0.085 * Math.exp(-Math.pow(v * 5.2, 2)) * Math.pow(u, 3.0);
        const ruffle = 1 + 0.042 * Math.sin(v * 10.5 + pIdx) * Math.pow(u, 1.5);
        const halfWidth = R * 0.62 * obovate;

        const px = v * halfWidth;
        const py = -R * (0.09 + 0.94 * u) * notch * ruffle; // -Y = upright 12-o'clock top petal!
        const bowlZ = Math.pow(u, 1.35) * R * 0.34 - Math.pow(Math.max(0, u - 0.78), 2) * R * 0.85 + (1 - v * v) * R * 0.08;
        const pinwheel = 0.17;
        const rxP = px * Math.cos(pinwheel) - bowlZ * Math.sin(pinwheel);
        const rzP = px * Math.sin(pinwheel) + bowlZ * Math.cos(pinwheel);

        lx = rxP * Math.cos(rotAng) - py * Math.sin(rotAng);
        ly = rxP * Math.sin(rotAng) + py * Math.cos(rotAng);
        lz = rzP;

        const tipDist = u * (0.66 + 0.34 * Math.abs(v));
        if (tipDist > 0.66) col = 2;
        else if (tipDist > 0.34) col = 1;
        else col = 0;
      } else if (i < qInner) {
        // 5 (Inner Tier): 5 Semi-Double Upright Ruffled Inner Petals (内轮半重瓣，立体抱合)
        const pIdx = i % 5;
        const rotAng = ((pIdx + 0.5) / 5) * Math.PI * 2;

        const onRim = Math.random() < 0.40;
        const u = onRim ? (0.24 + 0.76 * Math.random()) : Math.pow(Math.random(), 0.75);
        const v = onRim ? (Math.random() < 0.5 ? -1 : 1) * (0.91 + Math.random() * 0.09) : (Math.random() * 2 - 1);

        const obovate = Math.sin(Math.pow(u, 0.7) * Math.PI * 0.93);
        const ruffle = 1 + 0.055 * Math.sin(v * 9.0 - pIdx) * u;
        const halfWidth = R * 0.42 * obovate;
        const px = v * halfWidth;
        const py = -R * (0.06 + 0.64 * u) * ruffle;
        const bowlZ = R * 0.08 + Math.pow(u, 1.15) * R * 0.48 + (1 - v * v) * R * 0.06;
        const pinwheel = -0.15;
        const rxP = px * Math.cos(pinwheel) - bowlZ * Math.sin(pinwheel);
        const rzP = px * Math.sin(pinwheel) + bowlZ * Math.cos(pinwheel);

        lx = rxP * Math.cos(rotAng) - py * Math.sin(rotAng);
        ly = rxP * Math.sin(rotAng) + py * Math.cos(rotAng);
        lz = rzP;

        const tipDist = u * (0.6 + 0.4 * Math.abs(v));
        col = tipDist > 0.60 ? 2 : (tipDist > 0.26 ? 1 : 0);
      } else {
        // 6 (Front Crown): 44 Arching Filaments + Golden-Amber Pollen Anthers (44 根花丝与金黄花蕊，顶层点睛)
        const stIdx = i % 44;
        const ring = stIdx < 26 ? 1.0 : 0.66;
        const ang = (stIdx / (stIdx < 26 ? 26 : 18)) * Math.PI * 2 + (stIdx * 0.13);
        const isAnther = Math.random() < 0.48;
        const t = isAnther ? (0.91 + Math.random() * 0.09) : Math.pow(Math.random(), 0.85) * 0.91;

        const rad = R * (0.04 + 0.34 * ring * Math.pow(t, 0.88));
        const jitter = isAnther ? R * 0.022 : R * 0.005;
        lx = Math.cos(ang) * rad + (Math.random() - 0.5) * jitter;
        ly = Math.sin(ang) * rad + (Math.random() - 0.5) * jitter;
        lz = R * 0.10 + Math.sin(t * Math.PI * 0.58) * R * (0.46 * ring) + (Math.random() - 0.5) * jitter;

        col = isAnther ? 3 : 0;
      }

      // Graceful upward-cupping 3/4 gallery angle (+rx lifts +Z petals & golden stamens upward!)
      const viewTilt = withBranch
        ? rot3D(lx, ly, lz, 0.36, -0.22, -0.06)
        : rot3D(lx, ly, lz, 0.52, -0.18, -0.08);

      pos[i * 3 + 0] = viewTilt[0];
      pos[i * 3 + 1] = viewTilt[1];
      pos[i * 3 + 2] = viewTilt[2];
      tone[i] = col;
    }

    return { pos, tone };
  }

  // ── 3. Swirling Crabapple Petal & Starlight Corridor Stream (Work Section) ──
  function buildCorridorStream(count, width, height) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);
    const spanX = width * 0.62;
    const spanY = height * 0.62;

    for (let i = 0; i < count; i++) {
      // 12 drifting sculpted mini crabapple petals + cosmic stardust ribbons
      if (i < count * 0.36) {
        const cluster = i % 12;
        const cAng = (cluster / 12) * Math.PI * 2;
        const cx = Math.cos(cAng * 1.7) * spanX * 0.72;
        const cy = Math.sin(cAng * 1.3) * spanY * 0.72;
        const u = Math.random();
        const v = (Math.random() * 2 - 1);
        const pr = 26 * Math.sin(Math.pow(u, 0.7) * Math.PI);
        const rot = cluster * 1.1;
        const lx = v * pr * 0.55;
        const ly = u * 38 - 19;
        pos[i * 3 + 0] = cx + lx * Math.cos(rot) - ly * Math.sin(rot);
        pos[i * 3 + 1] = cy + lx * Math.sin(rot) + ly * Math.cos(rot);
        pos[i * 3 + 2] = (cluster - 6) * 35 + u * 16;
        tone[i] = u > 0.55 ? 2 : 1;
      } else {
        const a = (i / count) * Math.PI * 2 * 9 + Math.random() * 0.35;
        const r = Math.max(width, height) * (0.10 + 0.56 * Math.sqrt(Math.random()));
        pos[i * 3 + 0] = Math.cos(a) * r;
        pos[i * 3 + 1] = Math.sin(a) * r * 0.74;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 320;
        tone[i] = Math.random() < 0.25 ? 1 : 0;
      }
    }
    return { pos, tone };
  }

  // ── 4. Bridge Twin-Arc Crabapple Floral Garland & Starlight Wreath ──
  function buildBridgeGarland(count, width, height) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);
    const rx = Math.min(width * 0.42, 560);
    const ry = Math.min(height * 0.35, 300);

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const petalWave = 1 + 0.09 * Math.cos(t * 5);
      const ribbon = (Math.random() - 0.5) * 46;
      const twist = t * 2.5;
      pos[i * 3 + 0] = (rx * petalWave + ribbon * Math.cos(twist)) * Math.cos(t);
      pos[i * 3 + 1] = (ry * petalWave + ribbon * Math.cos(twist)) * Math.sin(t) * 0.82 + ribbon * Math.sin(twist) * 0.5;
      pos[i * 3 + 2] = ribbon * Math.sin(twist) * 2.2;

      const m = Math.random();
      tone[i] = m < 0.28 ? 2 : (m < 0.58 ? 1 : (m < 0.66 ? 3 : 0));
    }
    return { pos, tone };
  }

  // ── 5. GPU WebGL Context & Crisp Botanical Point-Sprite Shader ──
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });

  const posX = new Float32Array(TOTAL);
  const posY = new Float32Array(TOTAL);
  const velX = new Float32Array(TOTAL);
  const velY = new Float32Array(TOTAL);
  const curTone = new Float32Array(TOTAL);
  const seedArr = new Float32Array(TOTAL);
  const sizeArr = new Float32Array(TOTAL);
  const brightArr = new Float32Array(TOTAL);

  let sHero, sCrabMain, sCorridor, sBridge, sCrabContact;

  function rebuildTargets() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);

    const heroFlowerR = Math.min(W, H) * (W < 760 ? 0.30 : 0.27);
    const contactFlowerR = Math.min(126, Math.max(84, Math.min(W, H) * 0.128));

    sHero = sampleWordmarkPoints(COUNT, W, H);
    sCrabMain = buildCrabappleSculpture(COUNT, heroFlowerR, true);
    sCorridor = buildCorridorStream(COUNT, W, H);
    sBridge = buildBridgeGarland(COUNT, W, H);
    sCrabContact = buildCrabappleSculpture(COUNT, contactFlowerR, false);
  }

  // Three rich particle size tiers: fine silk grains (70%), volumetric pearls (23%), starlight/pollen sparks (7%)
  for (let i = 0; i < TOTAL; i++) {
    seedArr[i] = Math.random() * Math.PI * 2;
    const isAmb = i >= COUNT;
    const r = Math.random();
    if (isAmb) {
      sizeArr[i] = 1.6 + Math.random() * 2.6;
      brightArr[i] = 0.45 + Math.random() * 0.45;
      curTone[i] = r < 0.35 ? 1 : (r < 0.5 ? 2 : 0);
    } else if (r < 0.70) {
      sizeArr[i] = 2.0 + Math.random() * 1.15;
      brightArr[i] = 0.72 + Math.random() * 0.26;
    } else if (r < 0.93) {
      sizeArr[i] = 3.2 + Math.random() * 1.5;
      brightArr[i] = 0.64 + Math.random() * 0.28;
    } else {
      sizeArr[i] = 4.8 + Math.random() * 2.1;
      brightArr[i] = 0.82 + Math.random() * 0.18;
    }
  }

  rebuildTargets();

  for (let i = 0; i < TOTAL; i++) {
    if (i < COUNT) {
      posX[i] = reduced ? (W * 0.5 + sHero.pos[i * 3]) : W * 0.5 + (Math.random() - 0.5) * W * 0.95;
      posY[i] = reduced ? (H * 0.5 + sHero.pos[i * 3 + 1]) : H * 0.5 + (Math.random() - 0.5) * H * 0.85;
      curTone[i] = sHero.tone[i];
    } else {
      posX[i] = Math.random() * W;
      posY[i] = Math.random() * H;
    }
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      sHero = sampleWordmarkPoints(COUNT, W, H);
    }).catch(() => {});
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuildTargets, 160);
  });

  // Mouse fluid swirl + click morph/ripple interaction
  const mouse = { x: W * 0.5, y: H * 0.5, vx: 0, vy: 0, lastX: W * 0.5, lastY: H * 0.5, active: false };
  window.addEventListener('pointermove', e => {
    mouse.vx = e.clientX - mouse.lastX;
    mouse.vy = e.clientY - mouse.lastY;
    mouse.lastX = e.clientX;
    mouse.lastY = e.clientY;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  }, { passive: true });
  document.addEventListener('mouseleave', () => { mouse.active = false; });

  // Hero interactive toggle + auto-bloom cycle between "Boki" and 3D Crabapple Blossom (海棠花)!
  let heroFlowerManual = 0; // 0 = auto cycle, 1 = user toggled to Crabapple, -1 = user toggled to Boki
  let heroToggleTime = 0;
  const ripple = { x: 0, y: 0, r: 0, strength: 0 };

  window.addEventListener('pointerdown', e => {
    ripple.x = e.clientX;
    ripple.y = e.clientY;
    ripple.r = 10;
    ripple.strength = 1;

    const t = e.target;
    const isUI = t instanceof Element && t.closest('a, button, dialog, input, textarea, .detail');
    const yNow = window.__BOKI_SMOOTH_Y__ ?? window.scrollY;
    if (!isUI && yNow < H * 0.35) {
      heroFlowerManual = heroFlowerManual === 1 ? -1 : 1;
      heroToggleTime = performance.now() * 0.001;
    }
  }, { passive: true });

  // Compile WebGL 5-tone botanical shader
  let glProg = null;
  let glBuffer = null;
  const interleaved = new Float32Array(TOTAL * 5); // x, y, size, alpha, tone

  if (gl) {
    const vsSrc = `
      attribute vec2 aPos;
      attribute float aSize;
      attribute float aAlpha;
      attribute float aTone;
      uniform vec2 uRes;
      varying float vAlpha;
      varying float vTone;
      void main() {
        vec2 clip = (aPos / uRes) * 2.0 - 1.0;
        gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
        gl_PointSize = aSize;
        vAlpha = aAlpha;
        vTone = aTone;
      }
    `;
    const fsSrc = `
      precision mediump float;
      uniform float uPaper;
      varying float vAlpha;
      varying float vTone;

      vec3 palette(float t) {
        vec3 c0 = vec3(0.973, 0.980, 1.000); // 0: Crisp Starlight Ivory
        vec3 c1 = vec3(1.000, 0.875, 0.925); // 1: Soft Porcelain Blush
        vec3 c2 = vec3(1.000, 0.445, 0.655); // 2: Crabapple Rouge-Pink (海棠胭脂粉红)
        vec3 c3 = vec3(1.000, 0.855, 0.450); // 3: Warm Golden Pollen (金黄花蕊)
        vec3 c4 = vec3(0.710, 0.910, 0.845); // 4: Misty Celadon Leaf & Branch

        if (t < 1.0) return mix(c0, c1, clamp(t, 0.0, 1.0));
        if (t < 2.0) return mix(c1, c2, clamp(t - 1.0, 0.0, 1.0));
        if (t < 3.0) return mix(c2, c3, clamp(t - 2.0, 0.0, 1.0));
        return mix(c3, c4, clamp(t - 3.0, 0.0, 1.0));
      }

      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float dist = length(d);
        if (dist > 0.5) discard;

        // Crisp luminous core + silky feathered aura (10x richer visibility!)
        float core = smoothstep(0.5, 0.11, dist);
        float hot = smoothstep(0.24, 0.0, dist) * 0.25;

        vec3 darkCol = min(vec3(1.0), palette(vTone) + vec3(hot));
        vec3 paperCol = mix(vec3(0.165, 0.188, 0.847), vec3(0.85, 0.34, 0.55), clamp(vTone * 0.35, 0.0, 1.0));
        vec3 col = mix(darkCol, paperCol, uPaper);

        gl_FragColor = vec4(col, vAlpha * core);
      }
    `;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (vs && fs) {
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (gl.getProgramParameter(p, gl.LINK_STATUS)) {
        glProg = {
          prog: p,
          aPos: gl.getAttribLocation(p, 'aPos'),
          aSize: gl.getAttribLocation(p, 'aSize'),
          aAlpha: gl.getAttribLocation(p, 'aAlpha'),
          aTone: gl.getAttribLocation(p, 'aTone'),
          uRes: gl.getUniformLocation(p, 'uRes'),
          uPaper: gl.getUniformLocation(p, 'uPaper')
        };
        glBuffer = gl.createBuffer();
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
    }
  }

  const ctx2d = !glProg ? canvas.getContext('2d') : null;

  let paperBlend = 0;
  let heroCrabBlend = 0;

  function computeStageWeights(time) {
    const y = window.__BOKI_SMOOTH_Y__ ?? window.scrollY;
    const vh = H || 900;

    const aboutEl = document.getElementById('about');
    const workEl = document.getElementById('work');
    const bridgeEl = document.getElementById('bridge');
    const contactEl = document.getElementById('contact');

    const aboutTop = aboutEl ? aboutEl.offsetTop : vh;
    const workTop = workEl ? workEl.offsetTop : vh * 2.4;
    const bridgeTop = bridgeEl ? bridgeEl.offsetTop : vh * 7.8;
    const contactTop = contactEl ? contactEl.offsetTop : vh * 11.2;

    const smooth = t => t * t * (3 - 2 * t);

    // On Hero (#top): Boki gracefully breathes & reconstructs into the 3D Crabapple Blossom (auto cycle or click!)
    let heroAutoGoal = 0;
    if (!reduced && y < vh * 0.25) {
      if (heroFlowerManual !== 0 && (time - heroToggleTime) < 9.0) {
        heroAutoGoal = heroFlowerManual === 1 ? 1 : 0;
      } else {
        heroFlowerManual = 0;
        // 12.5s poetic cycle: 0..4.6s Boki -> 4.6..6.2s bloom into 海棠花 -> 6.2..10.8s 3D 海棠花 -> 10.8..12.5s back to Boki
        const cyc = time % 12.5;
        if (cyc < 4.6) heroAutoGoal = 0;
        else if (cyc < 6.2) heroAutoGoal = smooth((cyc - 4.6) / 1.6);
        else if (cyc < 10.8) heroAutoGoal = 1;
        else heroAutoGoal = 1 - smooth((cyc - 10.8) / 1.7);
      }
    }

    // Scroll weights:
    // wHero (Hero center) -> wAbout (Right-side 3D Crabapple Branch) -> wWork (Petal Starstream) -> wBridge (Floral Wreath) -> wContact (Contact 3D Crabapple)
    let wHero = 0, wAbout = 0, wWork = 0, wBridge = 0, wContact = 0;

    if (y < aboutTop * 0.88) {
      const s = smooth(Math.max(0, Math.min(1, y / Math.max(1, aboutTop * 0.88))));
      wHero = 1 - s;
      wAbout = s;
    } else if (y < workTop) {
      const s = smooth(Math.max(0, Math.min(1, (y - aboutTop * 0.88) / Math.max(1, workTop - aboutTop * 0.88))));
      wAbout = 1 - s;
      wWork = s;
    } else if (y < bridgeTop - vh * 0.48) {
      wWork = 1;
    } else if (y < bridgeTop + vh * 0.42) {
      const s = smooth(Math.max(0, Math.min(1, (y - (bridgeTop - vh * 0.48)) / Math.max(1, vh * 0.9))));
      wWork = 1 - s;
      wBridge = s;
    } else if (y < contactTop - vh * 0.88) {
      wBridge = 1;
    } else {
      const s = smooth(Math.max(0, Math.min(1, (y - (contactTop - vh * 0.88)) / Math.max(1, vh * 0.72))));
      wBridge = 1 - s;
      wContact = s;
    }

    return { wHero, wAbout, wWork, wBridge, wContact, heroAutoGoal, y };
  }

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;
    const time = now * 0.001;

    const { wHero, wAbout, wWork, wBridge, wContact, heroAutoGoal, y } = computeStageWeights(time);
    heroCrabBlend += (heroAutoGoal - heroCrabBlend) * Math.min(1, dt * 3.2);

    const onPaper = document.body.classList.contains('theme-paper') ? 1 : 0;
    paperBlend += (onPaper - paperBlend) * Math.min(1, dt * 6);

    if (ripple.strength > 0.01) {
      ripple.r += 580 * dt;
      ripple.strength *= Math.pow(0.08, dt);
    } else {
      ripple.strength = 0;
    }

    const midX = W * 0.5;
    const midY = H * 0.5;
    const aboutCx = W < 820 ? W * 0.5 : W * 0.72;
    const aboutCy = H * 0.50;

    // Contact flower anchor tracking above zpf2234.com
    let contactCx = W < 760 ? W * 0.34 : Math.min(68, Math.max(24, W * 0.045)) + 104;
    let contactCy = H * 0.36;
    const anchor = document.getElementById('contact-flower-anchor');
    if (anchor && wContact > 0.01) {
      const r = anchor.getBoundingClientRect();
      contactCx = r.left + r.width * 0.5;
      contactCy = r.top + r.height * 0.5;
    }

    // True 3D breathing + mouse parallax tilt for the Crabapple Blossom!
    const mTiltY = mouse.active ? ((mouse.x - midX) / Math.max(1, W)) * 0.34 : 0;
    const mTiltX = mouse.active ? ((mouse.y - midY) / Math.max(1, H)) * -0.26 : 0;
    const yaw = Math.sin(time * 0.52) * 0.34 + mTiltY;
    const pitch = Math.cos(time * 0.39) * 0.14 + mTiltX;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

    const garlandAng = time * 0.14;
    const cosG = Math.cos(garlandAng), sinG = Math.sin(garlandAng);

    // Silky spiral swirl during Boki <-> Crabapple transition
    const morphTransition = Math.max(
      4 * heroCrabBlend * (1 - heroCrabBlend) * wHero,
      4 * wHero * wAbout
    );
    const swirlTheta = morphTransition * 0.85;
    const cosSw = Math.cos(swirlTheta), sinSw = Math.sin(swirlTheta);

    const mouseRad = 152;
    const mouseRad2 = mouseRad * mouseRad;
    const stageVisibility = (1 - paperBlend * 0.84) * (1 - wWork * 0.42 - wBridge * 0.18);
    const fov = 760;

    const hPos = sHero.pos, hTone = sHero.tone;
    const cPos = sCrabMain.pos, cTone = sCrabMain.tone;
    const wPos = sCorridor.pos, wTone = sCorridor.tone;
    const bPos = sBridge.pos, bTone = sBridge.tone;
    const kPos = sCrabContact.pos, kTone = sCrabContact.tone;

    // Effective weights combining Hero (Boki vs Hero-Crabapple) + About-Crabapple + Work + Bridge + Contact-Crabapple
    const wWord = wHero * (1 - heroCrabBlend);
    const wCrabHero = wHero * heroCrabBlend;
    const wCrabTotal = wCrabHero + wAbout;

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      const sd = seedArr[i];

      let gx = 0, gy = 0, goalTone = 0, depthScale = 1.0;

      // 1. Monumental "Boki" wordmark
      if (wWord > 0.001) {
        const wx = hPos[i3] + mTiltY * hPos[i3 + 2] * 0.8;
        const wy = hPos[i3 + 1] + mTiltX * hPos[i3 + 2] * 0.8;
        gx += (midX + wx) * wWord;
        gy += (midY + wy) * wWord;
        goalTone += hTone[i] * wWord;
      }

      // 2. 3D Blooming Crabapple Branch (Hero auto-bloom OR About section right-stage!)
      if (wCrabTotal > 0.001) {
        const lx = cPos[i3];
        const ly = cPos[i3 + 1];
        const lz = cPos[i3 + 2];
        // True 3D Yaw + Pitch rotation + perspective projection
        const x1 = lx * cosY + lz * sinY;
        const z1 = -lx * sinY + lz * cosY;
        const y2 = ly * cosP - z1 * sinP;
        const z2 = ly * sinP + z1 * cosP;
        const persp = fov / Math.max(220, fov - z2);

        const cxBlend = (midX * wCrabHero + aboutCx * wAbout) / wCrabTotal;
        const cyBlend = ((midY - H * 0.02) * wCrabHero + aboutCy * wAbout) / wCrabTotal;
        const scale = (wCrabHero * 1.06 + wAbout * 0.96) / wCrabTotal;

        gx += (cxBlend + x1 * persp * scale) * wCrabTotal;
        gy += (cyBlend + y2 * persp * scale) * wCrabTotal;
        goalTone += cTone[i] * wCrabTotal;
        depthScale = 0.82 + 0.34 * persp;
      }

      // 3. Corridor Swirling Petal & Starlight Stream
      if (wWork > 0.001) {
        const sx = midX + wPos[i3] + Math.sin(time * 0.45 + sd) * 32;
        const sy = ((midY + wPos[i3 + 1] - y * 0.20) % H + H) % H;
        gx += sx * wWork;
        gy += sy * wWork;
        goalTone += wTone[i] * wWork;
      }

      // 4. Bridge Twin-Arc Crabapple Floral Garland
      if (wBridge > 0.001) {
        const bx0 = bPos[i3];
        const by0 = bPos[i3 + 1];
        const rxB = bx0 * cosG - by0 * sinG * 0.32;
        const ryB = bx0 * sinG * 0.24 + by0 * cosG;
        gx += (midX + rxB) * wBridge;
        gy += (midY + ryB) * wBridge;
        goalTone += bTone[i] * wBridge;
      }

      // 5. Contact Close-Up 3D Blooming Crabapple Blossom perched above zpf2234.com
      if (wContact > 0.001) {
        const lx = kPos[i3];
        const ly = kPos[i3 + 1];
        const lz = kPos[i3 + 2];
        const x1 = lx * cosY + lz * sinY;
        const z1 = -lx * sinY + lz * cosY;
        const y2 = ly * cosP - z1 * sinP;
        const z2 = ly * sinP + z1 * cosP;
        const persp = fov / Math.max(240, fov - z2);

        gx += (contactCx + x1 * persp) * wContact;
        gy += (contactCy + y2 * persp) * wContact;
        goalTone += kTone[i] * wContact;
      }

      // Apply gentle organic vortex arc during Boki <-> Crabapple morph
      if (morphTransition > 0.02) {
        const pivX = (midX * wHero + aboutCx * wAbout) / Math.max(0.001, wHero + wAbout);
        const pivY = midY;
        const dxM = gx - pivX;
        const dyM = gy - pivY;
        const expand = 1 + morphTransition * 0.14;
        gx = pivX + (dxM * cosSw - dyM * sinSw) * expand;
        gy = pivY + (dxM * sinSw + dyM * cosSw) * expand;
      }

      // Gentle living botanical breeze
      gx += Math.sin(time * 1.35 + sd) * 1.4;
      gy += Math.cos(time * 1.15 + sd) * 1.4;

      if (!reduced) {
        let vx = velX[i] + (gx - posX[i]) * 0.105;
        let vy = velY[i] + (gy - posY[i]) * 0.105;

        if (mouse.active) {
          const dx = posX[i] - mouse.x;
          const dy = posY[i] - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < mouseRad2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const fall = 1 - d / mouseRad;
            const push = fall * fall * 8.2;
            // Fluid radial part + tangential silk swirl!
            vx += (dx / d) * push + mouse.vx * fall * 0.16 - (dy / d) * fall * 0.85;
            vy += (dy / d) * push + mouse.vy * fall * 0.16 + (dx / d) * fall * 0.85;
          }
        }

        if (ripple.strength > 0.01) {
          const rdx = posX[i] - ripple.x;
          const rdy = posY[i] - ripple.y;
          const rd = Math.hypot(rdx, rdy);
          const band = Math.abs(rd - ripple.r);
          if (band < 56 && rd > 0.1) {
            const wave = (1 - band / 56) * ripple.strength * 7.4;
            vx += (rdx / rd) * wave;
            vy += (rdy / rd) * wave;
          }
        }

        vx *= 0.79;
        vy *= 0.79;
        velX[i] = vx;
        velY[i] = vy;
        posX[i] += vx;
        posY[i] += vy;
      } else {
        posX[i] = gx;
        posY[i] = gy;
      }

      curTone[i] += (goalTone - curTone[i]) * Math.min(1, dt * 6.5);

      const twinkle = 0.80 + 0.20 * Math.sin(time * 2.3 + sd * 3.0);
      const pollenBoost = curTone[i] > 2.4 && curTone[i] < 3.5 ? 1.22 : 1.0;
      const o = i * 5;
      interleaved[o + 0] = posX[i];
      interleaved[o + 1] = posY[i];
      interleaved[o + 2] = sizeArr[i] * dpr * depthScale * (wContact > 0.4 ? 0.90 : 1.0);
      interleaved[o + 3] = Math.min(0.98, stageVisibility * brightArr[i] * twinkle * pollenBoost);
      interleaved[o + 4] = curTone[i];
    }

    // Floating ambient crabapple pollen & stardust across the entire viewport
    const ambVis = 1 - paperBlend * 0.72;
    for (let i = COUNT; i < TOTAL; i++) {
      const sd = seedArr[i];
      if (!reduced) {
        posY[i] -= (10 + (i % 6) * 3.8) * dt;
        posX[i] += Math.sin(time * 0.55 + sd) * 9 * dt;
        if (posY[i] < -10) { posY[i] = H + 10; posX[i] = Math.random() * W; }
        if (posX[i] < -10) posX[i] = W + 10;
        if (posX[i] > W + 10) posX[i] = -10;
      }
      const twinkle = 0.38 + 0.62 * Math.abs(Math.sin(time * 1.5 + sd));
      const o = i * 5;
      interleaved[o + 0] = posX[i];
      interleaved[o + 1] = posY[i];
      interleaved[o + 2] = sizeArr[i] * dpr;
      interleaved[o + 3] = ambVis * brightArr[i] * twinkle * 0.78;
      interleaved[o + 4] = curTone[i];
    }

    mouse.vx *= 0.85;
    mouse.vy *= 0.85;

    if (glProg) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(glProg.prog);
      gl.uniform2f(glProg.uRes, W, H);
      gl.uniform1f(glProg.uPaper, paperBlend);

      gl.bindBuffer(gl.ARRAY_BUFFER, glBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, interleaved, gl.DYNAMIC_DRAW);

      const strideBytes = 5 * 4;
      gl.enableVertexAttribArray(glProg.aPos);
      gl.vertexAttribPointer(glProg.aPos, 2, gl.FLOAT, false, strideBytes, 0);
      gl.enableVertexAttribArray(glProg.aSize);
      gl.vertexAttribPointer(glProg.aSize, 1, gl.FLOAT, false, strideBytes, 8);
      gl.enableVertexAttribArray(glProg.aAlpha);
      gl.vertexAttribPointer(glProg.aAlpha, 1, gl.FLOAT, false, strideBytes, 12);
      gl.enableVertexAttribArray(glProg.aTone);
      gl.vertexAttribPointer(glProg.aTone, 1, gl.FLOAT, false, strideBytes, 16);

      gl.drawArrays(gl.POINTS, 0, TOTAL);
    } else if (ctx2d) {
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, W, H);
      for (let i = 0; i < TOTAL; i += 2) {
        const o = i * 5;
        ctx2d.globalAlpha = interleaved[o + 3];
        const t = interleaved[o + 4];
        ctx2d.fillStyle = paperBlend > 0.5 ? '#2A30D8' : (t > 2.5 ? '#FFD978' : (t > 1.5 ? '#FF6FA5' : (t > 0.5 ? '#FFE3EE' : '#F8F9FF')));
        ctx2d.beginPath();
        ctx2d.arc(interleaved[o], interleaved[o + 1], Math.max(1.0, interleaved[o + 2] / (2 * dpr)), 0, Math.PI * 2);
        ctx2d.fill();
      }
      ctx2d.globalAlpha = 1;
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}());
