(function () {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 760;
  // 92,000 GPU particles on desktop (80,000 sculptural morphing + 12,000 3D deep-space stars/pollen)
  const COUNT = isMobile ? 26000 : 80000;
  const AMBIENT = isMobile ? 4000 : 12000;
  const TOTAL = COUNT + AMBIENT;
  const FOV = 1000; // Matches CSS .work-sticky & .bridge-sticky { perspective: 1000px } 1:1!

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

  function makeMat3(rx, ry, rz) {
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);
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
    const narrow = width < 680;
    const ow = narrow ? Math.max(280, Math.round(width * 0.94)) : Math.max(680, Math.min(1760, Math.round(width)));
    const oh = narrow ? Math.max(200, Math.round(height * 0.42)) : Math.max(320, Math.min(800, Math.round(height * 0.78)));
    off.width = ow;
    off.height = oh;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, ow, oh);

    const fontSize = Math.round(Math.min(ow * (narrow ? 0.36 : 0.39), oh * 0.78));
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
    const haloQuota = edgeQuota + Math.floor(count * 0.08);

    for (let i = 0; i < count; i++) {
      let pt;
      let mode = 0;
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

      const jitter = mode === 0 ? 0.9 : (mode === 1 ? 15.0 : 2.1);
      pos[i * 3 + 0] = pt[0] + (Math.random() - 0.5) * jitter;
      pos[i * 3 + 1] = pt[1] + (Math.random() - 0.5) * jitter;
      pos[i * 3 + 2] = (Math.random() - 0.5) * (mode === 0 ? 16 : (mode === 1 ? 80 : 42));

      const r = Math.random();
      tone[i] = mode === 0
        ? (r < 0.16 ? 1 : 0)
        : (mode === 1 ? (r < 0.45 ? 2 : 1) : (r < 0.24 ? 1 : (r < 0.31 ? 2 : 0)));
    }

    return { pos, tone };
  }

  // ── 2. Lush 48,000-Particle 3D Semi-Double Crabapple Blossom Branch (盛放西府海棠花枝) ──
  function buildCrabappleSculpture(count, radius, withBranch) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);
    const R = radius;

    const qTwig = Math.floor(count * (withBranch ? 0.065 : 0));
    const qLeaf = qTwig + Math.floor(count * (withBranch ? 0.065 : 0));
    const qBud = qLeaf + Math.floor(count * (withBranch ? 0.060 : 0));
    const qOuter = qBud + Math.floor(count * (withBranch ? 0.430 : 0.50));
    const qInner = qOuter + Math.floor(count * (withBranch ? 0.230 : 0.29));

    function evalClosedPetal(s, rho, scaleR, widthRatio, notchDepth, pSeed) {
      const alpha = s * Math.PI * 0.5;
      const cosA = Math.cos(alpha);
      const sinA = Math.sin(alpha);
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
        if (i % 5 === 0) {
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
        const k = i - qTwig;
        const leafIdx = k & 1;
        const s = (Math.random() * 2 - 1);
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
        const k = i - qBud;
        const pIdx = k % 5;
        const pStep = Math.floor(k / 5);
        const rotAng = (pIdx / 5) * Math.PI * 2;
        const bucket = pStep % 20;

        let s, rho;
        if (bucket < 6) {
          s = (Math.random() * 2 - 1);
          rho = 0.965 + Math.random() * 0.035;
        } else if (bucket < 11) {
          s = (Math.random() * 2 - 1) * 0.92;
          rho = 0.70 + Math.random() * 0.27;
        } else if (bucket < 15) {
          const vIdx = ((pStep * 7) % 7) - 3;
          rho = 0.08 + 0.86 * Math.pow(Math.random(), 0.78);
          s = (vIdx / 3.6) * (0.35 + 0.55 * rho) + (Math.random() - 0.5) * 0.035;
        } else {
          s = (Math.random() * 2 - 1);
          rho = Math.pow(Math.random(), 0.58) * 0.96;
        }

        const pt = evalClosedPetal(s, rho, R, 0.60, 0.072, pIdx * 1.7);
        const px = pt[0], py = pt[1], reach = pt[2];
        const bowlZ = Math.pow(reach, 1.28) * R * 0.34 - Math.pow(Math.max(0, reach - 0.78), 2) * R * 0.75 + (1 - s * s) * rho * R * 0.07;
        const pinwheel = 0.16;
        const rxP = px * Math.cos(pinwheel) - bowlZ * Math.sin(pinwheel);
        const rzP = px * Math.sin(pinwheel) + bowlZ * Math.cos(pinwheel);

        lx = rxP * Math.cos(rotAng) - py * Math.sin(rotAng);
        ly = rxP * Math.sin(rotAng) + py * Math.cos(rotAng);
        lz = rzP;

        const blush = reach * (0.78 + 0.22 * Math.abs(s)) + (Math.random() - 0.5) * 0.08;
        col = blush > 0.68 ? 2 : (blush > 0.36 ? 1 : 0);
      } else if (i < qInner) {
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
        const k = i - qInner;
        if (k % 8 === 0) {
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

  // ── 3. Shared 1000px 3D Corridor Star & Petal Universe (Synced 1:1 with .world camZ!) ──
  function buildCorridorWorldStars(count, width, height) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);
    const spanX = width * 0.94;
    const spanY = height * 0.94;

    for (let i = 0; i < count; i++) {
      // Wide 3D volume [-0.94W..+0.94W, -0.94H..+0.94H, -1500..+600] matching reference particles.js!
      pos[i * 3 + 0] = (Math.random() * 2 - 1) * spanX;
      pos[i * 3 + 1] = (Math.random() * 2 - 1) * spanY;
      pos[i * 3 + 2] = -1500 + Math.random() * 2100;

      const r = Math.random();
      tone[i] = r < 0.22 ? 2 : (r < 0.48 ? 1 : (r < 0.53 ? 3 : 0));
    }
    return { pos, tone };
  }

  // ── 4. Iconic 3D ∞ Infinity Twisted Möbius Ribbon (三维 ∞ 莫比乌斯环 — Frenet-Frame 4π Twist!) ──
  // Ordered monotonically along u in [0, 4π) so advancing flowStep glides all 48,000 particles seamlessly along the ∞ twist!
  function buildInfinityMobius(count, width, height) {
    const pos = new Float32Array(count * 3);
    const tone = new Float32Array(count);
    const dim = new Float32Array(count);

    const Ax = Math.min(width * 0.42, 600);
    const Ay = Math.min(height * 0.58, 520);
    const Az = Math.min(170, Math.max(95, width * 0.115));
    const halfW = Math.min(70, Math.max(40, Math.min(width, height) * 0.076));
    const eps = 0.002;

    function spine(u) {
      const su = Math.sin(u), cu = Math.cos(u);
      const d = 1 + 0.62 * su * su;
      return [(Ax * cu) / d, (Ay * su * cu) / d, Az * su];
    }
    function norm3(x, y, z) {
      const L = Math.hypot(x, y, z) || 1;
      return [x / L, y / L, z / L];
    }
    function cross3(a, b) {
      return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    }

    const RIBS = 84;
    for (let i = 0; i < count; i++) {
      // Monotonic base parameter u0 around [0, 4π) so index-shift produces silky continuous 4π flow!
      const uBase = (i / count) * Math.PI * 4;
      const m = i % 20;
      let u = uBase;
      let v;

      if (m < 7) {
        // 35%: Razor-sharp glowing continuous 4π Möbius boundary rail!
        v = 0.982 + (Math.random() - 0.5) * 0.036;
      } else if (m < 11) {
        // 20%: Architectural cross-twist rulings snapping cleanly to 84 ribs around the loop!
        const ribIdx = Math.round((uBase / (Math.PI * 4)) * (RIBS * 2));
        u = (ribIdx / (RIBS * 2)) * Math.PI * 4 + (Math.random() - 0.5) * 0.008;
        v = Math.random() * 2 - 1;
      } else {
        // 45%: Velvety Milky-Way silk surface across the twisted ribbon!
        u = uBase + (Math.random() - 0.5) * 0.04;
        const sign = (i & 1) ? 1 : -1;
        v = sign * Math.pow(Math.random(), 0.72);
      }

      const c0 = spine(u);
      const c1 = spine(u + eps);
      const T = norm3(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]);
      let N = cross3(T, [0, 0, 1]);
      if (Math.hypot(N[0], N[1], N[2]) < 0.05) N = [0, 1, 0];
      else N = norm3(N[0], N[1], N[2]);
      const B = norm3(...cross3(T, N));

      // 3 half-twists (3 * u/2): after one 2π lap around ∞, v flips to -v (authentic one-sided 4π Möbius surface!)
      const tw = u * 1.5;
      const ct = Math.cos(tw), st = Math.sin(tw);
      const off = halfW * v;
      const px = c0[0] + off * (ct * N[0] + st * B[0]);
      const py = c0[1] + off * (ct * N[1] + st * B[1]);
      const pz = c0[2] + off * (ct * N[2] + st * B[2]);

      const base3D = rot3D(px, py, pz, 0.26, -0.16, -0.10);
      pos[i * 3 + 0] = base3D[0];
      pos[i * 3 + 1] = base3D[1];
      pos[i * 3 + 2] = base3D[2];

      // Subtle center readability pocket so centered Chinese manifesto text gleams effortlessly over the ∞ crossing!
      const cDist = Math.hypot(base3D[0] / Math.max(140, Ax * 0.36), base3D[1] / Math.max(90, Ay * 0.22));
      dim[i] = cDist < 1 ? (0.42 + 0.58 * Math.pow(cDist, 1.5)) : 1.0;

      const phase = 0.5 + 0.5 * Math.sin(tw);
      if (m === 0 && i % 40 === 0) tone[i] = 3;
      else if (Math.abs(v) > 0.92) tone[i] = phase > 0.55 ? 1 : 0;
      else tone[i] = phase > 0.62 ? 2 : (phase > 0.28 ? 1 : 0);
    }

    return { pos, tone, dim, spanZ: Az + halfW };
  }

  // ── 5. GPU WebGL Context & Crisp 5-Tone Botanical Shader ──
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });

  const dispX = new Float32Array(COUNT);
  const dispY = new Float32Array(COUNT);
  const velX = new Float32Array(COUNT);
  const velY = new Float32Array(COUNT);

  const ambX = new Float32Array(AMBIENT);
  const ambY = new Float32Array(AMBIENT);
  const ambZ = new Float32Array(AMBIENT);

  const curTone = new Float32Array(TOTAL);
  const cosSd = new Float32Array(TOTAL);
  const sinSd = new Float32Array(TOTAL);
  const sizeArr = new Float32Array(TOTAL);
  const brightArr = new Float32Array(TOTAL);

  let sHero, sCrabMain, sStars, sMobius, sCrabContact;

  function rebuildTargets() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);

    const heroFlowerR = Math.min(W, H) * (W < 760 ? 0.31 : 0.29);
    const contactFlowerR = Math.min(126, Math.max(84, Math.min(W, H) * 0.128));

    sHero = sampleWordmarkPoints(COUNT, W, H);
    sCrabMain = buildCrabappleSculpture(COUNT, heroFlowerR, true);
    sStars = buildCorridorWorldStars(COUNT, W, H);
    sMobius = buildInfinityMobius(COUNT, W, H);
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
      sizeArr[i] = 1.4 + Math.random() * 2.5;
      brightArr[i] = 0.40 + Math.random() * 0.48;
      curTone[i] = r < 0.36 ? 1 : (r < 0.52 ? 2 : (r < 0.58 ? 3 : 0));
      ambX[a] = (Math.random() * 2 - 1);
      ambY[a] = (Math.random() * 2 - 1);
      ambZ[a] = Math.random() * 2100;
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
      dispX[i] = (Math.random() - 0.5) * W * 0.52;
      dispY[i] = (Math.random() - 0.5) * H * 0.44;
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
        vec3 c0 = vec3(0.955, 0.937, 0.906); // 0: Warm Moon-White Ivory (#F3EFE7)
        vec3 c1 = vec3(1.000, 0.808, 0.651); // 1: Soft Apricot Glow (#FFCEA6)
        vec3 c2 = vec3(0.910, 0.478, 0.243); // 2: Orihime Amber (#E87A3E)
        vec3 c3 = vec3(1.000, 0.843, 0.478); // 3: Warm Golden Pollen (#FFD77A)
        vec3 c4 = vec3(0.286, 0.714, 0.635); // 4: Celadon Jade (#49B6A2)

        if (t < 1.0) return mix(c0, c1, clamp(t, 0.0, 1.0));
        if (t < 2.0) return mix(c1, c2, clamp(t - 1.0, 0.0, 1.0));
        if (t < 3.0) return mix(c2, c3, clamp(t - 2.0, 0.0, 1.0));
        return mix(c3, c4, clamp(t - 3.0, 0.0, 1.0));
      }

      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float dist = length(d);
        if (dist > 0.5) discard;

        // Silky radial glow falloff tailored for 92k additive starlight accumulation
        float core = smoothstep(0.5, 0.08, dist);
        core = core * core;

        vec3 darkCol = palette(vTone);
        vec3 paperCol = mix(vec3(0.094, 0.125, 0.149), vec3(0.831, 0.396, 0.165), clamp(vTone * 0.35, 0.0, 1.0));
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
  let contactBloomBlend = 0;

  function smoothstep(t) {
    const c = t < 0 ? 0 : (t > 1 ? 1 : t);
    return c * c * (3 - 2 * c);
  }

  function computeStageWeights(time) {
    const st = window.__BOKI_STAGE__;
    const y = st ? st.smoothY : (window.__BOKI_SMOOTH_Y__ ?? window.scrollY);
    const vh = H || 900;

    const aboutEl = document.getElementById('about');
    const workEl = document.getElementById('work');
    const contactEl = document.getElementById('contact');

    const aboutTop = aboutEl ? aboutEl.offsetTop : vh;
    const workTop = workEl ? workEl.offsetTop : vh * 2.4;
    const contactTop = contactEl ? contactEl.offsetTop : vh * 10.5;

    let heroAutoGoal = 0;
    if (!reduced && y < vh * 0.25) {
      if (heroFlowerManual !== 0 && (time - heroToggleTime) < 10.0) {
        heroAutoGoal = heroFlowerManual === 1 ? 1 : 0;
      } else {
        heroFlowerManual = 0;
        const cyc = time % 15.2;
        if (cyc < 6.2) heroAutoGoal = 0;
        else if (cyc < 7.8) heroAutoGoal = smoothstep((cyc - 6.2) / 1.6);
        else if (cyc < 13.6) heroAutoGoal = 1;
        else heroAutoGoal = 1 - smoothstep((cyc - 13.6) / 1.6);
      }
    }

    // Section morph timeline synced directly with STAGE.mobius & STAGE.bloom!
    let wHero = 0, wAbout = 0, wStars = 0, wMobius = 0, wContact = 0;
    const mobGoal = st ? st.mobius : 0;
    const bloomGoal = st && typeof st.bloom === 'number'
      ? st.bloom
      : (y > contactTop - vh * 0.80 ? smoothstep((y - (contactTop - vh * 0.80)) / Math.max(1, vh * 0.68)) : 0);

    if (bloomGoal > 0.001) {
      wContact = 1;
    } else if (mobGoal > 0.001) {
      wMobius = mobGoal;
      wStars = 1 - mobGoal;
    } else if (y < aboutTop * 0.88) {
      const s = smoothstep(y / Math.max(1, aboutTop * 0.88));
      wHero = 1 - s;
      wAbout = s;
    } else if (y < workTop - vh * 0.12) {
      const s = smoothstep((y - aboutTop * 0.88) / Math.max(1, (workTop - vh * 0.12) - aboutTop * 0.88));
      wAbout = 1 - s;
      wStars = s;
    } else {
      wStars = 1;
    }

    return { wHero, wAbout, wStars, wMobius, wContact, bloomGoal, heroAutoGoal, y };
  }

  let lastTime = performance.now();
  function frame(now) {
    // Pause heavy rendering while detail drawer covers 100% of viewport
    if (document.body.classList.contains('detail-open')) {
      lastTime = now;
      requestAnimationFrame(frame);
      return;
    }

    const dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;
    const time = now * 0.001;
    const st = window.__BOKI_STAGE__;

    const { wHero, wAbout, wStars, wMobius, wContact, bloomGoal, heroAutoGoal, y } = computeStageWeights(time);
    heroCrabBlend += (heroAutoGoal - heroCrabBlend) * Math.min(1, dt * 4.2);
    // Smoothly advance/rewind contactBloomBlend so even fast wheel flicks visibly cascade particles down from above!
    const bloomRate = bloomGoal > contactBloomBlend ? 2.4 : 4.8;
    contactBloomBlend += (bloomGoal - contactBloomBlend) * Math.min(1, dt * bloomRate);

    const onPaper = document.body.classList.contains('theme-paper') ? 1 : 0;
    paperBlend += (onPaper - paperBlend) * Math.min(1, dt * 6.5);

    if (ripple.strength > 0.01) {
      ripple.r += 600 * dt;
      ripple.strength *= Math.pow(0.08, dt);
    } else {
      ripple.strength = 0;
    }

    const midX = W * 0.5;
    const midY = H * 0.5;
    const aboutCx = W < 820 ? W * 0.5 : W * 0.74;
    const aboutCy = H * 0.50;

    let contactCx = W < 760 ? W * 0.34 : Math.min(68, Math.max(24, W * 0.045)) + 104;
    let contactCy = H * 0.36;
    const anchor = document.getElementById('contact-flower-anchor');
    if (anchor && wContact > 0.01) {
      const r = anchor.getBoundingClientRect();
      contactCx = r.left + r.width * 0.5;
      contactCy = r.top + r.height * 0.5;
    }

    const lookX = st ? st.lookX : (mouse.active ? (mouse.x / Math.max(1, W) - 0.5) : 0);
    const lookY = st ? st.lookY : (mouse.active ? (mouse.y / Math.max(1, H) - 0.5) : 0);

    // 1:1 Camera Rotation Matrix matching worldEl.style.transform = rotateY(lookX*7deg) rotateX(-lookY*4deg)!
    const deg = Math.PI / 180;
    const worldMat = makeMat3(-lookY * 4 * deg, lookX * 7 * deg, 0);
    const wm00 = worldMat[0], wm01 = worldMat[1], wm02 = worldMat[2];
    const wm10 = worldMat[3], wm11 = worldMat[4], wm12 = worldMat[5];
    const wm20 = worldMat[6], wm21 = worldMat[7], wm22 = worldMat[8];

    // 1:1 Camera Z Flight matching particles.js: uFly = camZ * 0.9 + time * 18 + warp^2 * 5200!
    const warp = st ? st.warp : 0;
    const conv = st ? st.conv : 0;
    const camFly = (st ? st.camZ * 0.90 : y * 1.1) + time * 18 + warp * warp * 4200;

    // 3D Crabapple Blossom rotation + scroll spin
    const yaw = Math.sin(time * 0.46) * 0.26 + lookX * 0.65;
    const pitch = Math.cos(time * 0.34) * 0.12 - lookY * 0.48;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

    // 3D ∞ Infinity Möbius Gentle Precession + Mouse 3D Parallax + Continuous 4π Flow Index!
    const mobMat = makeMat3(
      Math.sin(time * 0.32) * 0.11 - lookY * 0.45,
      Math.cos(time * 0.25) * 0.18 + lookX * 0.58,
      Math.sin(time * 0.20) * 0.05
    );
    const mm00 = mobMat[0], mm01 = mobMat[1], mm02 = mobMat[2];
    const mm10 = mobMat[3], mm11 = mobMat[4], mm12 = mobMat[5];
    const mm20 = mobMat[6], mm21 = mobMat[7], mm22 = mobMat[8];
    const mobFlowStep = reduced ? 0 : Math.floor(time * 1650) % COUNT;
    const invMobSpan = 1 / Math.max(1, sMobius.spanZ * 2.2);

    // Singularity Spiral Collapse scalars at end of #bridge (conv: 0 -> 1)
    const convSwirl = conv * 2.4;
    const cosCv = Math.cos(convSwirl), sinCv = Math.sin(convSwirl);
    const convKeep = 1 - conv;

    const sinBreeze = Math.sin(time * 1.4), cosBreeze = Math.cos(time * 1.4);
    const sinTwk = Math.sin(time * 2.2), cosTwk = Math.cos(time * 2.2);

    const morphTransition = Math.max(
      4 * heroCrabBlend * (1 - heroCrabBlend) * wHero,
      4 * wHero * wAbout
    );
    const swirlTheta = morphTransition * 0.52;
    const cosSw = Math.cos(swirlTheta), sinSw = Math.sin(swirlTheta);

    const mouseRad = 156;
    const mouseRad2 = mouseRad * mouseRad;
    // Fade cleanly to 0 on #index paper section just like reference!
    const stageVis = 1 - paperBlend * 0.94;
    const toneLerp = Math.min(1, dt * 8.0);

    const hPos = sHero.pos, hTone = sHero.tone;
    const cPos = sCrabMain.pos, cTone = sCrabMain.tone;
    const stPos = sStars.pos, stTone = sStars.tone;
    const mPos = sMobius.pos, mTone = sMobius.tone, mDim = sMobius.dim;
    const kPos = sCrabContact.pos, kTone = sCrabContact.tone;

    const wWord = wHero * (1 - heroCrabBlend);
    const wCrabHero = wHero * heroCrabBlend;
    const wCrabTotal = wCrabHero + wAbout;

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      let gx = 0, gy = 0, goalTone = 0, depthScale = 1.0, alphaMul = 1.0;

      // 1. Hero "Boki" Wordmark (calibrated for 80k additive luminous glow)
      if (wWord > 0.001) {
        const wx = hPos[i3] + lookX * hPos[i3 + 2] * 0.9;
        const wy = hPos[i3 + 1] - lookY * hPos[i3 + 2] * 0.9;
        gx += (midX + wx) * wWord;
        gy += (midY + wy) * wWord;
        goalTone += hTone[i] * wWord;
        alphaMul = alphaMul * (1 - wWord) + 0.42 * wWord;
      }

      // 2. 3D Blooming Crabapple Branch (Hero bloom OR About right-stage)
      if (wCrabTotal > 0.001) {
        const lx = cPos[i3], ly = cPos[i3 + 1], lz = cPos[i3 + 2];
        const x1 = lx * cosY + lz * sinY;
        const z1 = -lx * sinY + lz * cosY;
        const y2 = ly * cosP - z1 * sinP;
        const z2 = ly * sinP + z1 * cosP;
        const persp = FOV / (FOV - z2 > 240 ? FOV - z2 : 240);

        const cxBlend = (midX * wCrabHero + aboutCx * wAbout) / wCrabTotal;
        const cyBlend = ((midY - H * 0.02) * wCrabHero + aboutCy * wAbout) / wCrabTotal;
        const scale = (wCrabHero * 1.05 + wAbout * 0.98) / wCrabTotal;

        gx += (cxBlend + x1 * persp * scale) * wCrabTotal;
        gy += (cyBlend + y2 * persp * scale) * wCrabTotal;
        goalTone += cTone[i] * wCrabTotal;
        depthScale = 0.85 + 0.28 * persp;
        alphaMul = alphaMul * (1 - wCrabTotal) + 0.34 * wCrabTotal;
      }

      // 3. 1:1 Camera-Synced 3D Corridor Starfield (Exact perspective: 1000px + camZ*0.9 + worldMat!)
      if (wStars > 0.001) {
        const sx0 = stPos[i3];
        const sy0 = stPos[i3 + 1];
        let sz0 = (stPos[i3 + 2] + 1500 + camFly) % 2100;
        if (sz0 < 0) sz0 += 2100;
        sz0 -= 1500; // [-1500 .. +600] matching particles.js!

        // Apply exact same .world camera rotation!
        const rxW = wm00 * sx0 + wm01 * sy0 + wm02 * sz0;
        const ryW = wm10 * sx0 + wm11 * sy0 + wm12 * sz0;
        const rzW = wm20 * sx0 + wm21 * sy0 + wm22 * sz0;

        const denom = FOV - rzW;
        const perspS = FOV / (denom > 140 ? denom : 140);
        gx += (midX + rxW * perspS) * wStars;
        gy += (midY + ryW * perspS) * wStars;
        goalTone += stTone[i] * wStars;

        // Smooth near/far depth-fog matching smoothstep(-1500, -900, z) * smoothstep(600, 320, z)
        const fogFar = rzW < -900 ? (rzW + 1500) / 600 : 1;
        const fogNear = rzW > 320 ? (600 - rzW) / 280 : 1;
        const sAlpha = 0.86 * (fogFar > 0 ? (fogFar < 1 ? fogFar : 1) : 0) * (fogNear > 0 ? (fogNear < 1 ? fogNear : 1) : 0);
        alphaMul = alphaMul * (1 - wStars) + sAlpha * wStars;
        const sScale = perspS * (1 + warp * 0.55);
        depthScale = depthScale * (1 - wStars) + (sScale < 2.6 ? sScale : 2.6) * wStars;
      }

      // 4. Iconic 3D ∞ Infinity Twisted Möbius Ribbon (Continuous 4π Flowing Stream!)
      if (wMobius > 0.001) {
        // Index shift makes all 80,000 particles glide endlessly along the 4π ∞ Möbius twist!
        const mi = (i + mobFlowStep) % COUNT;
        const m3 = mi * 3;
        const lx = mPos[m3], ly = mPos[m3 + 1], lz = mPos[m3 + 2];

        const rxM = mm00 * lx + mm01 * ly + mm02 * lz;
        const ryM = mm10 * lx + mm11 * ly + mm12 * lz;
        const rzM = mm20 * lx + mm21 * ly + mm22 * lz;

        const denomM = FOV - rzM;
        const perspM = FOV / (denomM > 240 ? denomM : 240);

        gx += (midX + rxM * perspM) * wMobius;
        gy += (midY + ryM * perspM) * wMobius;
        goalTone += mTone[mi] * wMobius;

        let normZ = (rzM + sMobius.spanZ * 1.1) * invMobSpan;
        if (normZ < 0) normZ = 0; else if (normZ > 1) normZ = 1;
        const mAlpha = (0.20 + 0.24 * normZ) * mDim[mi];
        alphaMul = alphaMul * (1 - wMobius) + mAlpha * wMobius;
        depthScale = depthScale * (1 - wMobius) + (0.80 + 0.34 * perspM) * wMobius;
      }

      // 5. Contact Close-Up 3D Crabapple Blossom: Staggered Top-Down Cascade Stream from Upper Sky!
      if (wContact > 0.001 || contactBloomBlend > 0.002) {
        const lx = kPos[i3], ly = kPos[i3 + 1], lz = kPos[i3 + 2];
        const x1 = lx * cosY + lz * sinY;
        const z1 = -lx * sinY + lz * cosY;
        const y2 = ly * cosP - z1 * sinP;
        const z2 = ly * sinP + z1 * cosP;
        const perspK = FOV / (FOV - z2 > 260 ? FOV - z2 : 260);

        const targetX = contactCx + x1 * perspK;
        const targetY = contactCy + y2 * perspK;

        // Deterministic per-particle stagger (0..1) so particles pour downward in a continuous luminous ribbon!
        const stag = ((i * 73) & 1023) * 0.0009765625;
        let tbRaw = contactBloomBlend * 1.72 - stag * 0.72;
        if (tbRaw < 0) tbRaw = 0; else if (tbRaw > 1) tbRaw = 1;
        const tb = tbRaw * tbRaw * (3 - 2 * tbRaw);

        // Celestial upper-sky origin stream (matching reference center-top radiant flowing down toward the flower!)
        const cSdLocal = cosSd[i], sSdLocal = sinSd[i];
        const origX = midX * 0.88 + cSdLocal * (W * 0.14);
        const origY = -36 - (sSdLocal > 0 ? sSdLocal : -sSdLocal) * (H * 0.18);
        const arc = tb * (1 - tb) * 4;

        const streamX = origX + (targetX - origX) * tb - arc * (92 + cSdLocal * 38);
        const streamY = origY + (targetY - origY) * tb + arc * (sSdLocal * 24);

        const wC = wContact > 0.001 ? 1 : smoothstep(contactBloomBlend * 5);
        gx = gx * (1 - wC) + streamX * wC;
        gy = gy * (1 - wC) + streamY * wC;
        goalTone = goalTone * (1 - wC) + kTone[i] * wC;

        const keepK = (i % 5 === 0) ? 0.36 : 0.055;
        // Brighter while streaming down in ribbon, settling to crisp delicate keepK inside the miniature flower!
        const streamGlow = (1 - tb) * tb * 1.15;
        const entryFade = tbRaw < 0.08 ? tbRaw / 0.08 : 1;
        const kAlpha = (keepK + streamGlow * 0.22) * entryFade;
        alphaMul = alphaMul * (1 - wC) + kAlpha * wC;
      }

      // Singularity Spiral Collapse at end of #bridge before #bridge-light floods the screen!
      if (conv > 0.002 && wContact < 0.05) {
        const dxC = (gx - midX) * convKeep;
        const dyC = (gy - midY) * convKeep;
        gx = midX + dxC * cosCv - dyC * sinCv;
        gy = midY + dxC * sinCv + dyC * cosCv;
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
            const push = fall * fall * 8.0;
            vx += (dx / d) * push + mouse.vx * fall * 0.17 - (dy / d) * fall * 0.92;
            vy += (dy / d) * push + mouse.vy * fall * 0.17 + (dx / d) * fall * 0.92;
          }
        }

        if (ripple.strength > 0.01) {
          const rdx = curX - ripple.x;
          const rdy = curY - ripple.y;
          const rd = Math.sqrt(rdx * rdx + rdy * rdy);
          const band = Math.abs(rd - ripple.r);
          if (band < 58 && rd > 0.1) {
            const wave = (1 - band / 58) * ripple.strength * 7.8;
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
      interleaved[o + 2] = sizeArr[i] * dpr * depthScale * (wContact > 0.4 ? 0.88 : 1.0);
      interleaved[o + 3] = aOut < 0.98 ? aOut : 0.98;
      interleaved[o + 4] = curTone[i];
    }

    // 6,000 True 1000px 3D Ambient Stars & Pollen synced with camera flight!
    const ambVis = 1 - paperBlend * 0.92;
    const ambFly = camFly * 0.65;
    for (let a = 0; a < AMBIENT; a++) {
      const i = COUNT + a;
      let rz = (ambZ[a] + ambFly) % 2100;
      if (rz < 0) rz += 2100;
      rz -= 1500;

      const sx0 = ambX[a] * W * 0.88;
      const sy0 = ambY[a] * H * 0.88;
      const rxA = wm00 * sx0 + wm01 * sy0 + wm02 * rz;
      const ryA = wm10 * sx0 + wm11 * sy0 + wm12 * rz;
      const rzA = wm20 * sx0 + wm21 * sy0 + wm22 * rz;

      const denomA = FOV - rzA;
      const perspA = FOV / (denomA > 150 ? denomA : 150);
      let ax = midX + rxA * perspA;
      let ay = midY + ryA * perspA;

      if (conv > 0.002 && wContact < 0.05) {
        const dxC = (ax - midX) * convKeep;
        const dyC = (ay - midY) * convKeep;
        ax = midX + dxC * cosCv - dyC * sinCv;
        ay = midY + dxC * sinCv + dyC * cosCv;
      }

      const fadeNear = rzA > 320 ? (600 - rzA) / 280 : 1;
      const fadeFar = rzA < -950 ? (rzA + 1500) / 550 : 1;
      const tw = 0.48 + 0.52 * Math.abs(sinTwk * cosSd[i] + cosTwk * sinSd[i]);
      const o = i * 5;
      interleaved[o + 0] = ax;
      interleaved[o + 1] = ay;
      interleaved[o + 2] = sizeArr[i] * dpr * (perspA < 1.9 ? perspA : 1.9);
      interleaved[o + 3] = ambVis * brightArr[i] * tw * 0.72 * (fadeNear > 0 ? (fadeNear < 1 ? fadeNear : 1) : 0) * (fadeFar > 0 ? (fadeFar < 1 ? fadeFar : 1) : 0);
      interleaved[o + 4] = curTone[i];
    }

    mouse.vx *= 0.85;
    mouse.vy *= 0.85;

    if (glProg) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // Additive luminous starlight blend on #2A30D8 ultramarine (matching reference particles.js!), crisp alpha blend on #EEF0FA paper
      if (paperBlend < 0.45) gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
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
        ctx2d.fillStyle = paperBlend > 0.5 ? '#182026' : (t > 2.5 ? '#FFD77A' : (t > 1.5 ? '#E87A3E' : (t > 0.5 ? '#FFCEA6' : '#F3EFE7')));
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
