(function () {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 760;
  // 54,000 GPU particles on desktop (48,000 sculptural morphing + 6,000 3D deep-space stardust/pollen)
  const COUNT = isMobile ? 19000 : 48000;
  const AMBIENT = isMobile ? 2600 : 6000;
  const TOTAL = COUNT + AMBIENT;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // 5-Tone Botanical & Cosmic Shader Palette:
  // 0 = Crisp Starlight Ivory (#F8F9FF)
  // 1 = Soft Porcelain Blush (#FFE4EF)
  // 2 = Rich Crabapple Rouge-Pink (#FF669E — 西府海棠胭脂红)
  // 3 = Warm Golden Stamen Pollen (#FFD978 — 金黄花蕊)
  // 4 = Misty Periwinkle-Celadon (#9FE4CC / #B6C2FF)

  function rot3D(x, y, z, rx, ry, rz) {
    const y1 = y * Math.cos(rx) - z * Math.sin(rx);
    const z1 = y * Math.sin(rx) + z * Math.cos(rx);
    const x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
    const z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
    const x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
    const y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
    return [x3, y3, z2];
  }

  // Build 3x3 rotation matrix once per frame (zero trig inside 54k particle loop!)
  function makeMat3(rx, ry, rz) {
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);
    // Combined Rz * Ry * Rx matching rot3D()
    return [
      cy * cz,                 sx * sy * cz - cx * sz,  cx * sy * cz + sx * sz,
      cy * sz,                 sx * sy * sz + cx * cz,  cx * sy * sz - sx * cz,
      -sy,                     sx * cy,                 cx * cy
    ];
  }

  // ── 1. Monumental Italic "Boki" Wordmark (48,000 Velvet-Dense Stardust Calligraphy) ──
  function sampleWordmarkPoints(count, width, height) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);

    const off = document.createElement('canvas');
    const ow = Math.max(680, Math.min(1760, Math.round(width)));
    const oh = Math.max(320, Math.min(800, Math.round(height * 0.78)));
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
        if (a > 92) {
          const aL = data[(y * ow + (x - 2)) * 4 + 3];
          const aR = data[(y * ow + (x + 2)) * 4 + 3];
          const aU = data[((y - 2) * ow + x) * 4 + 3];
          const aD = data[((y + 2) * ow + x) * 4 + 3];
          const px = x + (width - ow) * 0.5 - width * 0.5;
          const py = y + (height - oh) * 0.47 - height * 0.5;
          if (aL < 92 || aR < 92 || aU < 92 || aD < 92) edgePts.push([px, py]);
          else innerPts.push([px, py]);
        }
      }
    }

    const edgeQuota = Math.floor(count * 0.48);
    const haloQuota = edgeQuota + Math.floor(count * 0.08); // Soft stardust aura around letterforms!

    for (let i = 0; i < count; i++) {
      let pt;
      let mode = 0; // 0=edge, 1=halo, 2=inner
      if (i < edgeQuota && edgePts.length > 0) {
        pt = edgePts[(i * 97) % edgePts.length];
        mode = 0;
      } else if (i < haloQuota && edgePts.length > 0) {
        pt = edgePts[(i * 53) % edgePts.length];
        mode = 1;
      } else if (innerPts.length > 0) {
        pt = innerPts[(i * 131) % innerPts.length];
        mode = 2;
      } else {
        pt = [0, 0];
      }

      const jitter = mode === 0 ? 0.9 : (mode === 1 ? 16.0 : 2.1);
      pos[i * 3 + 0] = pt[0] + (Math.random() - 0.5) * jitter;
      pos[i * 3 + 1] = pt[1] + (Math.random() - 0.5) * jitter;
      pos[i * 3 + 2] = (Math.random() - 0.5) * (mode === 0 ? 14 : (mode === 1 ? 85 : 44));

      const r = Math.random();
      tone[i] = mode === 0
        ? (r < 0.16 ? 1 : 0)
        : (mode === 1 ? (r < 0.45 ? 2 : 1) : (r < 0.24 ? 1 : (r < 0.31 ? 2 : 0)));
    }

    return { pos, tone };
  }

  // ── 2. Lush 48,000-Particle 3D Semi-Double Crabapple Blossom Branch (盛放西府海棠花枝 — Seamless Closed Petals!) ──
  function buildCrabappleSculpture(count, radius, withBranch) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);
    const R = radius;

    // Painter's Order (Back-to-Front)
    const qTwig = Math.floor(count * (withBranch ? 0.065 : 0));
    const qLeaf = qTwig + Math.floor(count * (withBranch ? 0.065 : 0));
    const qBud = qLeaf + Math.floor(count * (withBranch ? 0.060 : 0));
    const qOuter = qBud + Math.floor(count * (withBranch ? 0.430 : 0.50));
    const qInner = qOuter + Math.floor(count * (withBranch ? 0.230 : 0.29));

    // Closed obovate notched crabapple petal curve for s in [-1, 1] and radial fill rho in [0, 1]
    function evalClosedPetal(s, rho, scaleR, widthRatio, notchDepth, pSeed) {
      const alpha = s * Math.PI * 0.5; // -pi/2 .. +pi/2 (base -> apex -> base)
      const cosA = Math.cos(alpha);
      const sinA = Math.sin(alpha);
      // Obovate profile: slender base claw, wide rounded upper belly, seamless closed tip at s=0!
      const lenEnv = Math.pow(Math.max(0, cosA), 0.46);
      const widEnv = sinA * Math.pow(Math.max(0, cosA), 0.34);
      const notch = 1 - notchDepth * Math.exp(-s * s * 38);
      const ruffle = 1 + 0.024 * Math.sin(s * 17 + pSeed) * lenEnv;

      const px = scaleR * widthRatio * widEnv * rho * ruffle;
      const py = -scaleR * (0.04 + 0.96 * lenEnv * notch * ruffle) * rho;
      return [px, py, lenEnv * rho];
    }

    for (let i = 0; i < count; i++) {
      let lx = 0, ly = 0, lz = 0, col = 0;

      if (i < qTwig) {
        // 1. Poetic S-Curved Branch & Bud Stem
        const k = i;
        if (k % 5 === 0) {
          const s = Math.random();
          lx = R * (0.44 + 0.50 * s) + (Math.random() - 0.5) * R * 0.014;
          ly = R * (-0.28 - 0.38 * Math.sin(s * 1.32)) + (Math.random() - 0.5) * R * 0.014;
          lz = R * (-0.25 - 0.06 * s);
          col = 2;
        } else {
          const s = Math.random();
          const bx = R * (-1.12 + 2.24 * s);
          const by = R * (0.80 - 1.38 * s + 0.12 * Math.sin(s * Math.PI * 2));
          const bz = R * (-0.34 - 0.10 * Math.cos(s * Math.PI));
          const thick = R * (0.026 * (1 - 0.52 * s)) * Math.sqrt(Math.random());
          const th = Math.random() * Math.PI * 2;
          lx = bx + Math.cos(th) * thick;
          ly = by + Math.sin(th) * thick;
          lz = bz + (Math.random() - 0.5) * thick;
          col = 4;
        }
      } else if (i < qLeaf) {
        // 2. Two Closed-Contour Serrated Young Leaves
        const k = i - qTwig;
        const leafIdx = k & 1;
        const s = (Math.random() * 2 - 1); // -1..1 around closed acute leaf blade
        const alpha = s * Math.PI * 0.5;
        const cosA = Math.max(0, Math.cos(alpha));
        const rho = Math.random() < 0.36 ? (0.95 + Math.random() * 0.05) : (Math.random() < 0.22 ? Math.random() * 0.06 : Math.sqrt(Math.random()));

        const leafLen = R * (leafIdx === 0 ? 0.72 : 0.58);
        const serrate = 1 + 0.04 * Math.sin(s * 28);
        const px = leafLen * 0.34 * Math.sin(alpha) * Math.pow(cosA, 0.55) * serrate * rho;
        const py = -leafLen * Math.pow(cosA, 0.62) * rho;
        const pz = -Math.pow(rho * cosA, 1.3) * leafLen * 0.16 + Math.abs(Math.sin(alpha)) * leafLen * 0.05 * rho;

        const rL = leafIdx === 0
          ? rot3D(px, py, pz, 0.28, 0.18, -2.22)
          : rot3D(px, py, pz, -0.22, -0.16, 1.02);
        lx = (leafIdx === 0 ? -0.48 : 0.44) * R + rL[0];
        ly = (leafIdx === 0 ? 0.42 : -0.24) * R + rL[1];
        lz = -0.30 * R + rL[2];
        col = 4;
      } else if (i < qBud) {
        // 3. Plump Pointed Unopened Crimson-Rouge Crabapple Bud (含苞花蕾)
        const budCx = R * 0.96, budCy = R * -0.66, budCz = R * -0.23;
        const br = R * 0.24;
        const u = Math.random();
        const ang = Math.random() * Math.PI * 2;
        const env = Math.sin(Math.pow(u, 0.76) * Math.PI);
        const shell = Math.random() < 0.58 ? (0.90 + Math.random() * 0.10) : Math.sqrt(Math.random());
        const rad = br * 0.52 * env * shell;
        const spiralSeam = 1 + 0.06 * Math.cos(ang * 3 - u * 2.4);
        const tilted = rot3D(Math.cos(ang) * rad * spiralSeam, -br * 0.92 * (u - 0.32), Math.sin(ang) * rad * spiralSeam, 0.22, -0.18, 0.52);
        lx = budCx + tilted[0];
        ly = budCy + tilted[1];
        lz = budCz + tilted[2];
        col = u > 0.18 ? 2 : 4;
      } else if (i < qOuter) {
        // 4. 5 Seamless Closed Obovate Outer Crabapple Petals (外轮五瓣，圆润微凹闭合瓣尖 + 胭脂晕染)
        const k = i - qBud;
        const pIdx = k % 5;
        const pStep = Math.floor(k / 5); // decoupled from %5 so all 5 petals are 100% balanced!
        const rotAng = (pIdx / 5) * Math.PI * 2;
        const bucket = pStep % 20;

        let s, rho;
        if (bucket < 6) {
          // 30%: Crisp, seamlessly closed notched petal rim!
          s = (Math.random() * 2 - 1);
          rho = 0.965 + Math.random() * 0.035;
        } else if (bucket < 11) {
          // 25%: Rich outer-blush sub-rim halo (西府海棠瓣尖胭脂晕染)
          s = (Math.random() * 2 - 1) * 0.92;
          rho = 0.70 + Math.random() * 0.27;
        } else if (bucket < 15) {
          // 20%: 7 delicate curved botanical petal veins
          const vIdx = ((pStep * 7) % 7) - 3;
          rho = 0.08 + 0.86 * Math.pow(Math.random(), 0.78);
          s = (vIdx / 3.6) * (0.35 + 0.55 * rho) + (Math.random() - 0.5) * 0.035;
        } else {
          // 25%: Velvety volumetric petal blade fill
          s = (Math.random() * 2 - 1);
          rho = Math.pow(Math.random(), 0.58) * 0.96;
        }

        const pt = evalClosedPetal(s, rho, R, 0.60, 0.072, pIdx * 1.7);
        const px = pt[0], py = pt[1], reach = pt[2];
        // Graceful 3D concave cup + gentle recurve near petal margin + imbricate pinwheel overlap
        const bowlZ = Math.pow(reach, 1.28) * R * 0.34 - Math.pow(Math.max(0, reach - 0.78), 2) * R * 0.75 + (1 - s * s) * rho * R * 0.07;
        const pinwheel = 0.16;
        const rxP = px * Math.cos(pinwheel) - bowlZ * Math.sin(pinwheel);
        const rzP = px * Math.sin(pinwheel) + bowlZ * Math.cos(pinwheel);

        lx = rxP * Math.cos(rotAng) - py * Math.sin(rotAng);
        ly = rxP * Math.sin(rotAng) + py * Math.cos(rotAng);
        lz = rzP;

        // Smooth organic blush shading: snow-ivory base & veins -> soft blush -> crabapple rouge outer tips!
        const blush = reach * (0.78 + 0.22 * Math.abs(s)) + (Math.random() - 0.5) * 0.08;
        col = blush > 0.68 ? 2 : (blush > 0.36 ? 1 : 0);
      } else if (i < qInner) {
        // 5. 5 Seamless Closed Semi-Double Inner Petals (内轮半重瓣，立体抱合)
        const k = i - qOuter;
        const pIdx = k % 5;
        const pStep = Math.floor(k / 5);
        const rotAng = ((pIdx + 0.5) / 5) * Math.PI * 2;
        const bucket = pStep % 10;

        let s, rho;
        if (bucket < 4) {
          s = (Math.random() * 2 - 1);
          rho = 0.955 + Math.random() * 0.045;
        } else if (bucket < 6) {
          const vIdx = ((pStep * 5) % 5) - 2;
          rho = 0.10 + 0.82 * Math.random();
          s = (vIdx / 2.8) * (0.35 + 0.55 * rho) + (Math.random() - 0.5) * 0.04;
        } else {
          s = (Math.random() * 2 - 1);
          rho = Math.pow(Math.random(), 0.60) * 0.95;
        }

        const pt = evalClosedPetal(s, rho, R * 0.66, 0.56, 0.065, pIdx * 2.3 + 1.0);
        const px = pt[0], py = pt[1], reach = pt[2];
        const bowlZ = R * 0.07 + Math.pow(reach, 1.12) * R * 0.44 + (1 - s * s) * rho * R * 0.06;
        const pinwheel = -0.15;
        const rxP = px * Math.cos(pinwheel) - bowlZ * Math.sin(pinwheel);
        const rzP = px * Math.sin(pinwheel) + bowlZ * Math.cos(pinwheel);

        lx = rxP * Math.cos(rotAng) - py * Math.sin(rotAng);
        ly = rxP * Math.sin(rotAng) + py * Math.cos(rotAng);
        lz = rzP;

        const blush = reach * (0.76 + 0.24 * Math.abs(s)) + (Math.random() - 0.5) * 0.08;
        col = blush > 0.64 ? 2 : (blush > 0.30 ? 1 : 0);
      } else {
        // 6. Warm Nectar Receptacle + 48 Gently Curved Filaments & Golden-Amber Pollen Anthers!
        const k = i - qInner;
        if (k % 8 === 0) {
          // Soft glowing receptacle center (eliminates any hollow gap at r=0!)
          const rC = R * 0.085 * Math.sqrt(Math.random());
          const aC = Math.random() * Math.PI * 2;
          lx = Math.cos(aC) * rC;
          ly = Math.sin(aC) * rC;
          lz = R * (0.08 + Math.random() * 0.06);
          col = Math.random() < 0.55 ? 3 : 1;
        } else {
          const stIdx = k % 48;
          const ring = stIdx < 28 ? 1.0 : 0.62;
          const baseAng = (stIdx / (stIdx < 28 ? 28 : 20)) * Math.PI * 2 + (stIdx * 0.17);
          const isAnther = Math.random() < 0.46;
          const t = isAnther ? (0.92 + Math.random() * 0.08) : Math.pow(Math.random(), 0.86) * 0.92;

          const curveAng = baseAng + 0.12 * Math.sin(t * 2.6 + stIdx);
          const rad = R * (0.02 + 0.32 * ring * Math.pow(t, 0.90));
          const jitter = isAnther ? R * 0.018 : R * 0.004;
          lx = Math.cos(curveAng) * rad + (Math.random() - 0.5) * jitter;
          ly = Math.sin(curveAng) * rad + (Math.random() - 0.5) * jitter;
          lz = R * 0.10 + Math.sin(t * Math.PI * 0.58) * R * (0.44 * ring) + (Math.random() - 0.5) * jitter;
          col = isAnther ? 3 : 0;
        }
      }

      const viewTilt = withBranch
        ? rot3D(lx, ly, lz, 0.34, -0.20, -0.05)
        : rot3D(lx, ly, lz, 0.48, -0.16, -0.06);

      pos[i * 3 + 0] = viewTilt[0];
      pos[i * 3 + 1] = viewTilt[1];
      pos[i * 3 + 2] = viewTilt[2];
      tone[i] = col;
    }

    return { pos, tone };
  }

  // ── 3. Deep 3D Perspective Z-Camera Vortex Tunnel (#about -> #work -> #bridge) ──
  function build3DTunnel(count, width, height) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);
    const maxR = Math.hypot(width, height) * 0.72;
    const minR = Math.min(width, height) * 0.07;

    for (let i = 0; i < count; i++) {
      const arm = (i % 8) * ((Math.PI * 2) / 8);
      const zNorm = ((i * 79) % 2000) / 2000;
      const theta = arm + zNorm * Math.PI * 3.4 + (Math.random() - 0.5) * 0.52;
      const rad = minR + (maxR - minR) * Math.pow(Math.random(), 0.66);

      pos[i * 3 + 0] = Math.cos(theta) * rad;
      pos[i * 3 + 1] = Math.sin(theta) * rad * 0.78;
      pos[i * 3 + 2] = zNorm * 2600;

      const r = Math.random();
      tone[i] = r < 0.24 ? 2 : (r < 0.50 ? 1 : (r < 0.56 ? 3 : 0));
    }
    return { pos, tone };
  }

  // ── 4. Zero-Inner-Trig Precomputed 3D Mathematical Möbius Strip (三维莫比乌斯环, 48,000 pts!) ──
  function buildMobiusParams(count) {
    const cosU = new Float32Array(count);
    const sinU = new Float32Array(count);
    const cosH = new Float32Array(count);
    const sinH = new Float32Array(count);
    const vArr = new Float32Array(count);
    const jitArr = new Float32Array(count);
    const ribFlag = new Uint8Array(count);
    const tone = new Float32Array(count);

    const RIBS = 72;
    for (let i = 0; i < count; i++) {
      const m = i % 20;
      let u, v;
      if (m < 6) {
        // 30%: Crisp glowing continuous 4π Möbius single-boundary rail!
        u = Math.random() * Math.PI * 4;
        v = 0.982 + (Math.random() - 0.5) * 0.036;
      } else if (m < 9) {
        // 15%: Fine architectural cross-twist rulings revealing the 180° surface flip!
        const ribIdx = i % RIBS;
        u = (ribIdx / RIBS) * Math.PI * 2 + (Math.random() - 0.5) * 0.014;
        v = Math.random() * 2 - 1;
        ribFlag[i] = 1;
      } else {
        // 55%: Velvety Milky-Way silk surface + 9 flowing longitudinal streams around the 4π twist!
        u = Math.random() * Math.PI * 4;
        if (m < 14) {
          const lane = ((i % 9) - 4) / 4.5;
          v = lane + (Math.random() - 0.5) * 0.09;
        } else {
          // Edge-enriched organic silk shimmer
          const sign = Math.random() < 0.5 ? -1 : 1;
          v = sign * Math.pow(Math.random(), 0.72);
        }
      }

      cosU[i] = Math.cos(u);
      sinU[i] = Math.sin(u);
      cosH[i] = Math.cos(u * 0.5);
      sinH[i] = Math.sin(u * 0.5);
      vArr[i] = v;
      jitArr[i] = (Math.random() - 0.5) * 1.8;

      const phase = 0.5 + 0.5 * sinH[i];
      if (m === 0 && i % 50 === 0) tone[i] = 3;
      else if (Math.abs(v) > 0.92) tone[i] = phase > 0.55 ? 1 : 0;
      else tone[i] = phase > 0.66 ? 2 : (phase > 0.32 ? 1 : 0);
    }
    return { cosU, sinU, cosH, sinH, vArr, jitArr, ribFlag, tone };
  }

  // ── 5. GPU WebGL Context & Crisp 5-Tone Botanical Shader ──
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });

  const dispX = new Float32Array(COUNT);
  const dispY = new Float32Array(COUNT);
  const velX = new Float32Array(COUNT);
  const velY = new Float32Array(COUNT);

  // 3D Deep-Space Ambient Stars & Pollen
  const ambX = new Float32Array(AMBIENT);
  const ambY = new Float32Array(AMBIENT);
  const ambZ = new Float32Array(AMBIENT);

  const curTone = new Float32Array(TOTAL);
  const cosSd = new Float32Array(TOTAL);
  const sinSd = new Float32Array(TOTAL);
  const sizeArr = new Float32Array(TOTAL);
  const brightArr = new Float32Array(TOTAL);

  let sHero, sCrabMain, sTunnel, sMobius, sCrabContact;

  function rebuildTargets() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);

    const heroFlowerR = Math.min(W, H) * (W < 760 ? 0.31 : 0.28);
    const contactFlowerR = Math.min(128, Math.max(86, Math.min(W, H) * 0.13));

    sHero = sampleWordmarkPoints(COUNT, W, H);
    sCrabMain = buildCrabappleSculpture(COUNT, heroFlowerR, true);
    sTunnel = build3DTunnel(COUNT, W, H);
    sMobius = buildMobiusParams(COUNT);
    sCrabContact = buildCrabappleSculpture(COUNT, contactFlowerR, false);
  }

  for (let i = 0; i < TOTAL; i++) {
    const sd = Math.random() * Math.PI * 2;
    cosSd[i] = Math.cos(sd);
    sinSd[i] = Math.sin(sd);

    const isAmb = i >= COUNT;
    const r = Math.random();
    if (isAmb) {
      const a = i - COUNT;
      sizeArr[i] = 1.4 + Math.random() * 2.6;
      brightArr[i] = 0.42 + Math.random() * 0.48;
      curTone[i] = r < 0.36 ? 1 : (r < 0.52 ? 2 : (r < 0.58 ? 3 : 0));
      ambX[a] = (Math.random() - 0.5) * 2.2;
      ambY[a] = (Math.random() - 0.5) * 2.2;
      ambZ[a] = Math.random() * 1800;
    } else if (r < 0.74) {
      sizeArr[i] = 1.85 + Math.random() * 1.05;
      brightArr[i] = 0.74 + Math.random() * 0.24;
    } else if (r < 0.94) {
      sizeArr[i] = 3.0 + Math.random() * 1.35;
      brightArr[i] = 0.66 + Math.random() * 0.28;
    } else {
      sizeArr[i] = 4.4 + Math.random() * 1.85;
      brightArr[i] = 0.84 + Math.random() * 0.16;
    }

    if (!isAmb && !reduced) {
      dispX[i] = (Math.random() - 0.5) * W * 0.50;
      dispY[i] = (Math.random() - 0.5) * H * 0.42;
    }
  }

  rebuildTargets();
  for (let i = 0; i < COUNT; i++) curTone[i] = sHero.tone[i];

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

  let heroFlowerManual = 0;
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

  let glProg = null;
  let glBuffer = null;
  const interleaved = new Float32Array(TOTAL * 5);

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
        vec3 c0 = vec3(0.976, 0.982, 1.000); // 0: Starlight Ivory
        vec3 c1 = vec3(1.000, 0.878, 0.928); // 1: Porcelain Blush
        vec3 c2 = vec3(1.000, 0.425, 0.645); // 2: Crabapple Rouge-Pink (海棠胭脂红)
        vec3 c3 = vec3(1.000, 0.855, 0.440); // 3: Warm Golden Pollen (金黄花蕊)
        vec3 c4 = vec3(0.695, 0.915, 0.840); // 4: Misty Celadon Leaf & Branch

        if (t < 1.0) return mix(c0, c1, clamp(t, 0.0, 1.0));
        if (t < 2.0) return mix(c1, c2, clamp(t - 1.0, 0.0, 1.0));
        if (t < 3.0) return mix(c2, c3, clamp(t - 2.0, 0.0, 1.0));
        return mix(c3, c4, clamp(t - 3.0, 0.0, 1.0));
      }

      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float dist = length(d);
        if (dist > 0.5) discard;

        float core = smoothstep(0.5, 0.12, dist);
        float hot = smoothstep(0.22, 0.0, dist) * 0.24;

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
    const bridgeTop = bridgeEl ? bridgeEl.offsetTop : vh * 8.2;
    const contactTop = contactEl ? contactEl.offsetTop : vh * 11.6;

    const smooth = t => t * t * (3 - 2 * t);

    let heroAutoGoal = 0;
    if (!reduced && y < vh * 0.25) {
      if (heroFlowerManual !== 0 && (time - heroToggleTime) < 10.0) {
        heroAutoGoal = heroFlowerManual === 1 ? 1 : 0;
      } else {
        heroFlowerManual = 0;
        const cyc = time % 15.1;
        if (cyc < 6.2) heroAutoGoal = 0;
        else if (cyc < 7.8) heroAutoGoal = smooth((cyc - 6.2) / 1.6);
        else if (cyc < 13.5) heroAutoGoal = 1;
        else heroAutoGoal = 1 - smooth((cyc - 13.5) / 1.6);
      }
    }

    let wHero = 0, wAbout = 0, wTunnel = 0, wMobius = 0, wContact = 0;

    if (y < aboutTop * 0.88) {
      const s = smooth(Math.max(0, Math.min(1, y / Math.max(1, aboutTop * 0.88))));
      wHero = 1 - s;
      wAbout = s;
    } else if (y < workTop - vh * 0.15) {
      const s = smooth(Math.max(0, Math.min(1, (y - aboutTop * 0.88) / Math.max(1, (workTop - vh * 0.15) - aboutTop * 0.88))));
      wAbout = 1 - s;
      wTunnel = s;
    } else if (y < bridgeTop - vh * 0.55) {
      wTunnel = 1;
    } else if (y < bridgeTop + vh * 0.22) {
      const s = smooth(Math.max(0, Math.min(1, (y - (bridgeTop - vh * 0.55)) / Math.max(1, vh * 0.77))));
      wTunnel = 1 - s;
      wMobius = s;
    } else if (y < contactTop - vh * 0.88) {
      wMobius = 1;
    } else {
      const s = smooth(Math.max(0, Math.min(1, (y - (contactTop - vh * 0.88)) / Math.max(1, vh * 0.72))));
      wMobius = 1 - s;
      wContact = s;
    }

    return { wHero, wAbout, wTunnel, wMobius, wContact, heroAutoGoal, y };
  }

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;
    const time = now * 0.001;

    const { wHero, wAbout, wTunnel, wMobius, wContact, heroAutoGoal, y } = computeStageWeights(time);
    heroCrabBlend += (heroAutoGoal - heroCrabBlend) * Math.min(1, dt * 4.2);

    const onPaper = document.body.classList.contains('theme-paper') ? 1 : 0;
    paperBlend += (onPaper - paperBlend) * Math.min(1, dt * 6);

    if (ripple.strength > 0.01) {
      ripple.r += 600 * dt;
      ripple.strength *= Math.pow(0.08, dt);
    } else {
      ripple.strength = 0;
    }

    const midX = W * 0.5;
    const midY = H * 0.5;
    const aboutCx = W < 820 ? W * 0.5 : W * 0.73;
    const aboutCy = H * 0.50;

    let contactCx = W < 760 ? W * 0.34 : Math.min(68, Math.max(24, W * 0.045)) + 104;
    let contactCy = H * 0.36;
    const anchor = document.getElementById('contact-flower-anchor');
    if (anchor && wContact > 0.01) {
      const r = anchor.getBoundingClientRect();
      contactCx = r.left + r.width * 0.5;
      contactCy = r.top + r.height * 0.5;
    }

    const mTiltY = mouse.active ? ((mouse.x - midX) / Math.max(1, W)) * 0.32 : 0;
    const mTiltX = mouse.active ? ((mouse.y - midY) / Math.max(1, H)) * -0.24 : 0;
    const yaw = Math.sin(time * 0.48) * 0.28 + mTiltY;
    const pitch = Math.cos(time * 0.36) * 0.12 + mTiltX;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

    // Precompute 3x3 rotation matrix + trig angle-sum scalars for 3D Möbius Strip ONCE per frame!
    const mobMat = makeMat3(
      0.62 + Math.sin(time * 0.30) * 0.10 + mTiltX * 0.85,
      Math.cos(time * 0.24) * 0.22 + mTiltY * 0.95,
      -0.22 + Math.sin(time * 0.18) * 0.06
    );
    const m00 = mobMat[0], m01 = mobMat[1], m02 = mobMat[2];
    const m10 = mobMat[3], m11 = mobMat[4], m12 = mobMat[5];
    const m20 = mobMat[6], m21 = mobMat[7], m22 = mobMat[8];

    const rxRing = Math.min(W * 0.39, 515);
    const ryRing = Math.min(H * 0.34, 288);
    const mobHalfW = Math.min(84, Math.max(48, Math.min(W, H) * 0.09));
    const mobHalfZ = mobHalfW * 1.50;
    const invMobSpan = 1 / (mobHalfZ * 2.8);

    const phiStream = time * 0.32;
    const cPhiS = Math.cos(phiStream), sPhiS = Math.sin(phiStream);
    const cHalfS = Math.cos(phiStream * 0.5), sHalfS = Math.sin(phiStream * 0.5);

    const phiRib = time * 0.07;
    const cPhiR = Math.cos(phiRib), sPhiR = Math.sin(phiRib);
    const cHalfR = Math.cos(phiRib * 0.5), sHalfR = Math.sin(phiRib * 0.5);

    // Precompute frame-level micro-breeze & twinkle scalars (zero trig inside 54k loop!)
    const sinBreeze = Math.sin(time * 1.4), cosBreeze = Math.cos(time * 1.4);
    const sinTwk = Math.sin(time * 2.2), cosTwk = Math.cos(time * 2.2);

    // True 3D Z-Travel Camera for Work Corridor Hyperspace Tunnel
    const camZ = y * 1.95 + time * 64;
    const camPanX = mouse.active ? (mouse.x - midX) * -0.15 : 0;
    const camPanY = mouse.active ? (mouse.y - midY) * -0.15 : 0;

    const morphTransition = Math.max(
      4 * heroCrabBlend * (1 - heroCrabBlend) * wHero,
      4 * wHero * wAbout
    );
    const swirlTheta = morphTransition * 0.55;
    const cosSw = Math.cos(swirlTheta), sinSw = Math.sin(swirlTheta);

    const mouseRad = 148;
    const mouseRad2 = mouseRad * mouseRad;
    const stageVis = 1 - paperBlend * 0.85;
    const fov = 760;
    const toneLerp = Math.min(1, dt * 8.0);

    const hPos = sHero.pos, hTone = sHero.tone;
    const cPos = sCrabMain.pos, cTone = sCrabMain.tone;
    const tPos = sTunnel.pos, tTone = sTunnel.tone;
    const mCosU = sMobius.cosU, mSinU = sMobius.sinU, mCosH = sMobius.cosH, mSinH = sMobius.sinH;
    const mV = sMobius.vArr, mJit = sMobius.jitterArr, mRib = sMobius.ribFlag, mTone = sMobius.tone;
    const kPos = sCrabContact.pos, kTone = sCrabContact.tone;

    const wWord = wHero * (1 - heroCrabBlend);
    const wCrabHero = wHero * heroCrabBlend;
    const wCrabTotal = wCrabHero + wAbout;

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      let gx = 0, gy = 0, goalTone = 0, depthScale = 1.0, alphaMul = 1.0;

      // 1. Tack-Sharp Monumental "Boki" Wordmark
      if (wWord > 0.001) {
        const wx = hPos[i3] + mTiltY * hPos[i3 + 2] * 0.85;
        const wy = hPos[i3 + 1] + mTiltX * hPos[i3 + 2] * 0.85;
        gx += (midX + wx) * wWord;
        gy += (midY + wy) * wWord;
        goalTone += hTone[i] * wWord;
      }

      // 2. Tack-Sharp 3D Blooming Crabapple Branch
      if (wCrabTotal > 0.001) {
        const lx = cPos[i3], ly = cPos[i3 + 1], lz = cPos[i3 + 2];
        const x1 = lx * cosY + lz * sinY;
        const z1 = -lx * sinY + lz * cosY;
        const y2 = ly * cosP - z1 * sinP;
        const z2 = ly * sinP + z1 * cosP;
        const persp = fov / (fov - z2 > 220 ? fov - z2 : 220);

        const cxBlend = (midX * wCrabHero + aboutCx * wAbout) / wCrabTotal;
        const cyBlend = ((midY - H * 0.02) * wCrabHero + aboutCy * wAbout) / wCrabTotal;
        const scale = (wCrabHero * 1.05 + wAbout * 0.96) / wCrabTotal;

        gx += (cxBlend + x1 * persp * scale) * wCrabTotal;
        gy += (cyBlend + y2 * persp * scale) * wCrabTotal;
        goalTone += cTone[i] * wCrabTotal;
        depthScale = 0.84 + 0.30 * persp;
      }

      // 3. Immersive 3D Perspective Z-Camera Tunnel
      if (wTunnel > 0.001) {
        let relZ = (tPos[i3 + 2] + camZ) % 2600;
        if (relZ < 0) relZ += 2600;
        relZ -= 2120; // [-2120 .. +480] relative to camera!
        const denom = fov - relZ;
        const perspT = fov / (denom > 150 ? denom : 150);
        const tx = midX + (tPos[i3] + camPanX) * perspT;
        const ty = midY + (tPos[i3 + 1] + camPanY) * perspT;

        gx += tx * wTunnel;
        gy += ty * wTunnel;
        goalTone += tTone[i] * wTunnel;

        const fogIn = relZ < -1350 ? (relZ + 2120) / 770 : 1;
        const fogOut = relZ > 220 ? (480 - relZ) / 260 : 1;
        const tAlpha = 0.76 * (fogIn > 0 ? fogIn : 0) * (fogOut > 0 ? fogOut : 0);
        alphaMul = alphaMul * (1 - wTunnel) + tAlpha * wTunnel;
        const tScale = perspT * 0.95;
        depthScale = depthScale * (1 - wTunnel) + (tScale < 2.3 ? tScale : 2.3) * wTunnel;
      }

      // 4. Sculpted 3D Mathematical Möbius Strip (莫比乌斯环 — Fast Zero-Trig 4π Flow!)
      if (wMobius > 0.001) {
        const cu0 = mCosU[i], su0 = mSinU[i];
        const ch0 = mCosH[i], sh0 = mSinH[i];
        let cu, su, ch, sh;
        if (mRib[i]) {
          cu = cu0 * cPhiR - su0 * sPhiR;
          su = su0 * cPhiR + cu0 * sPhiR;
          ch = ch0 * cHalfR - sh0 * sHalfR;
          sh = sh0 * cHalfR + ch0 * sHalfR;
        } else {
          cu = cu0 * cPhiS - su0 * sPhiS;
          su = su0 * cPhiS + cu0 * sPhiS;
          ch = ch0 * cHalfS - sh0 * sHalfS;
          sh = sh0 * cHalfS + ch0 * sHalfS;
        }

        const vi = mV[i];
        const jit = mJit[i];
        const radialOff = mobHalfW * vi * ch;
        const lx = (rxRing + radialOff) * cu + jit;
        const ly = (ryRing + radialOff) * su + jit;
        const lz = mobHalfZ * vi * sh;

        const rx3 = m00 * lx + m01 * ly + m02 * lz;
        const ry3 = m10 * lx + m11 * ly + m12 * lz;
        const rz3 = m20 * lx + m21 * ly + m22 * lz;

        const denomM = fov - rz3;
        const perspM = fov / (denomM > 220 ? denomM : 220);

        gx += (midX + rx3 * perspM) * wMobius;
        gy += (midY + ry3 * perspM) * wMobius;
        goalTone += mTone[i] * wMobius;

        let normZ = (rz3 + mobHalfZ * 1.4) * invMobSpan;
        if (normZ < 0) normZ = 0; else if (normZ > 1) normZ = 1;
        const zShade = 0.50 + 0.50 * normZ;
        alphaMul = alphaMul * (1 - wMobius) + zShade * wMobius;
        depthScale = depthScale * (1 - wMobius) + (0.78 + 0.36 * perspM) * wMobius;
      }

      // 5. Contact Close-Up 3D Blooming Crabapple Blossom
      if (wContact > 0.001) {
        const lx = kPos[i3], ly = kPos[i3 + 1], lz = kPos[i3 + 2];
        const x1 = lx * cosY + lz * sinY;
        const z1 = -lx * sinY + lz * cosY;
        const y2 = ly * cosP - z1 * sinP;
        const z2 = ly * sinP + z1 * cosP;
        const persp = fov / (fov - z2 > 240 ? fov - z2 : 240);

        gx += (contactCx + x1 * persp) * wContact;
        gy += (contactCy + y2 * persp) * wContact;
        goalTone += kTone[i] * wContact;
      }

      if (morphTransition > 0.02) {
        const pivX = (midX * wHero + aboutCx * wAbout) / Math.max(0.001, wHero + wAbout);
        const dxM = gx - pivX;
        const dyM = gy - midY;
        const expand = 1 + morphTransition * 0.10;
        gx = pivX + (dxM * cosSw - dyM * sinSw) * expand;
        gy = midY + (dxM * sinSw + dyM * cosSw) * expand;
      }

      const cSd = cosSd[i], sSd = sinSd[i];
      gx += (sinBreeze * cSd + cosBreeze * sSd) * 0.65;
      gy += (cosBreeze * cSd - sinBreeze * sSd) * 0.65;

      if (!reduced) {
        let vx = velX[i] - dispX[i] * 0.13;
        let vy = velY[i] - dispY[i] * 0.13;

        const curX = gx + dispX[i];
        const curY = gy + dispY[i];

        if (mouse.active) {
          const dx = curX - mouse.x;
          const dy = curY - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < mouseRad2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const fall = 1 - d / mouseRad;
            const push = fall * fall * 7.8;
            vx += (dx / d) * push + mouse.vx * fall * 0.16 - (dy / d) * fall * 0.90;
            vy += (dy / d) * push + mouse.vy * fall * 0.16 + (dx / d) * fall * 0.90;
          }
        }

        if (ripple.strength > 0.01) {
          const rdx = curX - ripple.x;
          const rdy = curY - ripple.y;
          const d2R = rdx * rdx + rdy * rdy;
          const rd = Math.sqrt(d2R);
          const band = Math.abs(rd - ripple.r);
          if (band < 56 && rd > 0.1) {
            const wave = (1 - band / 56) * ripple.strength * 7.6;
            vx += (rdx / rd) * wave;
            vy += (rdy / rd) * wave;
          }
        }

        vx *= 0.74;
        vy *= 0.74;
        velX[i] = vx;
        velY[i] = vy;
        dispX[i] += vx;
        dispY[i] += vy;
      }

      curTone[i] += (goalTone - curTone[i]) * toneLerp;

      const twinkle = 0.84 + 0.16 * (sinTwk * cSd + cosTwk * sSd);
      const pollenBoost = curTone[i] > 2.4 && curTone[i] < 3.5 ? 1.25 : 1.0;
      const aOut = stageVis * alphaMul * brightArr[i] * twinkle * pollenBoost;
      const o = i * 5;
      interleaved[o + 0] = gx + dispX[i];
      interleaved[o + 1] = gy + dispY[i];
      interleaved[o + 2] = sizeArr[i] * dpr * depthScale * (wContact > 0.4 ? 0.90 : 1.0);
      interleaved[o + 3] = aOut < 0.98 ? aOut : 0.98;
      interleaved[o + 4] = curTone[i];
    }

    // 6,000 True 3D Deep-Space Ambient Stars & Floating Crabapple Pollen across the entire site!
    const ambVis = 1 - paperBlend * 0.72;
    const ambZTravel = y * 0.85 + time * 32;
    for (let a = 0; a < AMBIENT; a++) {
      const i = COUNT + a;
      let rz = (ambZ[a] + ambZTravel) % 1800;
      if (rz < 0) rz += 1800;
      rz -= 1420; // [-1420 .. +380] 3D depth!

      const denomA = fov - rz;
      const perspA = fov / (denomA > 160 ? denomA : 160);
      const sx = midX + (ambX[a] * W * 0.55 + camPanX * 0.5) * perspA;
      const sy = midY + (ambY[a] * H * 0.55 + camPanY * 0.5) * perspA;

      const fadeNear = rz > 180 ? (380 - rz) / 200 : 1;
      const fadeFar = rz < -1050 ? (rz + 1420) / 370 : 1;
      const tw = 0.48 + 0.52 * Math.abs(sinTwk * cosSd[i] + cosTwk * sinSd[i]);
      const o = i * 5;
      interleaved[o + 0] = sx;
      interleaved[o + 1] = sy;
      interleaved[o + 2] = sizeArr[i] * dpr * (perspA < 1.8 ? perspA : 1.8);
      interleaved[o + 3] = ambVis * brightArr[i] * tw * 0.75 * (fadeNear > 0 ? fadeNear : 0) * (fadeFar > 0 ? fadeFar : 0);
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
      for (let i = 0; i < TOTAL; i += 3) {
        const o = i * 5;
        ctx2d.globalAlpha = interleaved[o + 3];
        const t = interleaved[o + 4];
        ctx2d.fillStyle = paperBlend > 0.5 ? '#2A30D8' : (t > 2.5 ? '#FFD978' : (t > 1.5 ? '#FF669E' : (t > 0.5 ? '#FFE4EF' : '#F8F9FF')));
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
