(function () {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COUNT = window.innerWidth < 700 ? 4200 : 7800;
  const AMBIENT = window.innerWidth < 700 ? 180 : 360;
  const TOTAL = COUNT + AMBIENT;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Sample monumental italic serif "Boki" across ~80% of viewport width,
  // enriching glyph stroke edges so letterforms look crisp and luminous like stardust calligraphy.
  function sampleWordmarkPoints(count, width, height) {
    const off = document.createElement('canvas');
    const ow = Math.max(640, Math.min(1680, Math.round(width)));
    const oh = Math.max(300, Math.min(760, Math.round(height * 0.78)));
    off.width = ow;
    off.height = oh;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, ow, oh);

    const fontSize = Math.round(Math.min(ow * 0.39, oh * 0.82));
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 300 ${fontSize}px "Noto Serif Display", Georgia, "Times New Roman", serif`;
    ctx.fillText('Boki', ow * 0.5, oh * 0.51);

    const data = ctx.getImageData(0, 0, ow, oh).data;
    const edgeCandidates = [];
    const fillCandidates = [];
    const stride = width < 700 ? 3 : 2;

    for (let y = stride; y < oh - stride; y += stride) {
      for (let x = stride; x < ow - stride; x += stride) {
        const a = data[(y * ow + x) * 4 + 3];
        if (a > 96) {
          const aL = data[(y * ow + (x - stride)) * 4 + 3];
          const aR = data[(y * ow + (x + stride)) * 4 + 3];
          const aU = data[((y - stride) * ow + x) * 4 + 3];
          const aD = data[((y + stride) * ow + x) * 4 + 3];
          const isEdge = (aL < 96 || aR < 96 || aU < 96 || aD < 96);
          const px = x + (width - ow) * 0.5;
          const py = y + (height - oh) * 0.47;
          if (isEdge) edgeCandidates.push([px, py, 1]);
          else fillCandidates.push([px, py, 0]);
        }
      }
    }

    const out = new Float32Array(count * 3);
    const edgeTarget = Math.floor(count * 0.46);
    for (let i = 0; i < count; i++) {
      let pt;
      if (i < edgeTarget && edgeCandidates.length > 0) {
        pt = edgeCandidates[Math.floor(Math.random() * edgeCandidates.length)];
      } else if (fillCandidates.length > 0) {
        pt = fillCandidates[Math.floor(Math.random() * fillCandidates.length)];
      } else if (edgeCandidates.length > 0) {
        pt = edgeCandidates[i % edgeCandidates.length];
      } else {
        pt = [width * 0.5, height * 0.5, 0];
      }
      const jitter = pt[2] ? 1.6 : 3.4;
      // Convert screen pixels to normalized clip-like stage coords (-aspect..aspect, -1..1)
      out[i * 3 + 0] = pt[0] + (Math.random() - 0.5) * jitter;
      out[i * 3 + 1] = pt[1] + (Math.random() - 0.5) * jitter;
      out[i * 3 + 2] = (Math.random() - 0.5) * (pt[2] ? 8 : 26);
    }
    return out;
  }

  // Stage 2 (About + Marquee): Right-aligned 3D celestial astrolabe / tilted double ring
  function buildAstrolabePoints(count, width, height) {
    const out = new Float32Array(count * 3);
    const cx = width * (width < 800 ? 0.5 : 0.73);
    const cy = height * 0.54;
    const R = Math.min(width, height) * 0.27;

    for (let i = 0; i < count; i++) {
      const u = i / count;
      let x, y, z;
      if (u < 0.42) {
        // Outer tilted ring
        const a = (u / 0.42) * Math.PI * 2 * 3 + (Math.random() - 0.5) * 0.08;
        const r = R * (0.94 + (Math.random() - 0.5) * 0.09);
        const lx = Math.cos(a) * r;
        const ly = Math.sin(a) * r * 0.44;
        const lz = Math.sin(a) * r * 0.85;
        const tilt = -0.38;
        x = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt);
        y = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
        z = lz;
      } else if (u < 0.74) {
        // Inner counter-tilted ring
        const a = ((u - 0.42) / 0.32) * Math.PI * 2 * 2;
        const r = R * (0.62 + (Math.random() - 0.5) * 0.08);
        const lx = Math.cos(a) * r;
        const ly = Math.sin(a) * r * 0.52;
        const lz = Math.cos(a) * r * 0.75;
        const tilt = 0.52;
        x = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt);
        y = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
        z = lz;
      } else {
        // Central luminous core sphere
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = R * 0.24 * Math.cbrt(Math.random());
        x = cx + r * Math.sin(phi) * Math.cos(theta);
        y = cy + r * Math.sin(phi) * Math.sin(theta);
        z = r * Math.cos(phi);
      }
      out[i * 3 + 0] = x;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = z;
    }
    return out;
  }

  // Stage 3 (Work Corridor + Bridge): Deep 3D cosmic spiral & tunnel
  function buildCorridorPoints(count, width, height) {
    const out = new Float32Array(count * 3);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const span = Math.max(width, height);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 * 7 + Math.random() * 0.4;
      const rad = span * (0.12 + 0.58 * Math.sqrt(Math.random()));
      out[i * 3 + 0] = cx + Math.cos(a) * rad;
      out[i * 3 + 1] = cy + Math.sin(a) * rad * 0.72;
      out[i * 3 + 2] = (Math.random() - 0.5) * 320;
    }
    return out;
  }

  // Stage 4 (Bridge): Ethereal 3D Mobius starlight halo framing the manifesto
  function buildBridgeHaloPoints(count, width, height) {
    const out = new Float32Array(count * 3);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const rx = Math.min(width * 0.42, 560);
    const ry = Math.min(height * 0.34, 290);
    for (let i = 0; i < count; i++) {
      const u = i / count;
      if (u < 0.68) {
        const t = (u / 0.68) * Math.PI * 2;
        const twist = t * 1.5;
        const band = (Math.random() - 0.5) * 2 * (Math.random() < 0.65 ? 0.95 : 0.35);
        const w = 36 * band;
        const x = (rx + w * Math.cos(twist)) * Math.cos(t);
        const y = (ry + w * Math.cos(twist)) * Math.sin(t) * 0.72 + w * Math.sin(twist) * 0.65;
        const z = w * Math.sin(twist) * 1.8;
        out[i * 3 + 0] = cx + x;
        out[i * 3 + 1] = cy + y;
        out[i * 3 + 2] = z;
      } else {
        // Surrounding cosmic stardust
        out[i * 3 + 0] = Math.random() * width;
        out[i * 3 + 1] = Math.random() * height;
        out[i * 3 + 2] = (Math.random() - 0.5) * 240;
      }
    }
    return out;
  }

  // Stage 5 (Contact): Sculpted 3/4-view 3D blooming lotus/lily with pointed petals & glowing stamen core
  function buildBlossomPoints(count, width, height) {
    const out = new Float32Array(count * 3);
    const pad = Math.min(68, Math.max(24, width * 0.045));
    const cx = width < 760 ? width * 0.32 : pad + 96;
    const cy = height * 0.36;
    const R = Math.min(108, Math.max(76, Math.min(width, height) * 0.112));

    // 9 sculpted pointed lotus petals in 2 cupped tiers (matching side-3/4 botanical silhouette)
    const outerAngles = [-2.55, -1.92, -1.28, -0.62, -0.05, 0.58];
    const innerAngles = [-2.22, -1.58, -0.95];

    for (let i = 0; i < count; i++) {
      const u = i / count;
      let lx = 0, ly = 0, lz = 0;

      if (u < 0.54) {
        // Outer spreading pointed lotus petals
        const pIdx = i % outerAngles.length;
        const dir = outerAngles[pIdx];
        const t = Math.random(); // 0 = base, 1 = pointed tip
        // Lanceolate pointed petal width: widest around t=0.45, sharp tip at t=1
        const halfW = Math.sin(Math.pow(t, 0.82) * Math.PI) * 0.34;
        const side = Math.random() < 0.68
          ? (Math.random() < 0.5 ? -1 : 1) * (0.86 + Math.random() * 0.14)
          : (Math.random() * 2 - 1) * 0.85;
        const len = R * (0.12 + 0.92 * t);
        const wid = R * halfW * side;
        // Cup upward along length + slight trough across width
        const lift = Math.pow(t, 1.45) * R * 0.56 + (1 - side * side) * R * 0.05;
        lx = Math.cos(dir) * len - Math.sin(dir) * wid;
        lz = Math.sin(dir) * len + Math.cos(dir) * wid;
        ly = -lift;
      } else if (u < 0.80) {
        // Inner taller upright pointed petals
        const pIdx = i % innerAngles.length;
        const dir = innerAngles[pIdx];
        const t = Math.random();
        const halfW = Math.sin(Math.pow(t, 0.85) * Math.PI) * 0.28;
        const side = Math.random() < 0.70
          ? (Math.random() < 0.5 ? -1 : 1) * (0.85 + Math.random() * 0.15)
          : (Math.random() * 2 - 1) * 0.82;
        const len = R * (0.08 + 0.74 * t);
        const wid = R * halfW * side;
        const lift = Math.pow(t, 1.25) * R * 0.78;
        lx = Math.cos(dir) * len - Math.sin(dir) * wid;
        lz = Math.sin(dir) * len + Math.cos(dir) * wid;
        ly = -lift;
      } else {
        // Dense luminous stamen cluster & radiating anther tips at flower heart
        const stIdx = i % 28;
        const ang = (stIdx / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
        const t = Math.random() < 0.42 ? (0.88 + Math.random() * 0.12) : Math.pow(Math.random(), 0.7);
        const spread = R * 0.30 * t;
        lx = Math.cos(ang) * spread;
        lz = Math.sin(ang) * spread;
        ly = -R * (0.06 + 0.34 * Math.pow(t, 1.2));
      }

      // 3/4 botanical viewing tilt
      const tiltX = 0.42, tiltZ = -0.14;
      const y1 = ly * Math.cos(tiltX) - lz * Math.sin(tiltX);
      const z1 = ly * Math.sin(tiltX) + lz * Math.cos(tiltX);
      const x2 = lx * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
      const y2 = lx * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);

      out[i * 3 + 0] = cx + x2;
      out[i * 3 + 1] = cy + y2;
      out[i * 3 + 2] = z1;
    }
    return out;
  }

  // GPU WebGL Renderer (with automatic smooth 2D fallback if WebGL context unavailable)
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });

  // Dynamic simulation arrays (smooth velocity-spring physics + mouse repulsion at 60-120fps)
  const posX = new Float32Array(TOTAL);
  const posY = new Float32Array(TOTAL);
  const posZ = new Float32Array(TOTAL);
  const velX = new Float32Array(TOTAL);
  const velY = new Float32Array(TOTAL);
  const seedArr = new Float32Array(TOTAL);
  const sizeArr = new Float32Array(TOTAL);
  const depthAlphaArr = new Float32Array(TOTAL);
  const toneArr = new Float32Array(TOTAL); // 0 = ice-white, 1 = sakura blush

  let tHero, tAstro, tCorridor, tBridge, tBlossom;

  function rebuildTargets() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);

    tHero = sampleWordmarkPoints(COUNT, W, H);
    tAstro = buildAstrolabePoints(COUNT, W, H);
    tCorridor = buildCorridorPoints(COUNT, W, H);
    tBridge = buildBridgeHaloPoints(COUNT, W, H);
    tBlossom = buildBlossomPoints(COUNT, W, H);
  }

  for (let i = 0; i < TOTAL; i++) {
    seedArr[i] = Math.random() * Math.PI * 2;
    const isAmb = i >= COUNT;
    sizeArr[i] = isAmb ? (1.1 + Math.random() * 1.8) : (Math.random() < 0.14 ? 2.2 + Math.random() * 1.15 : 1.05 + Math.random() * 0.95);
    depthAlphaArr[i] = isAmb ? 0.72 : (0.30 + 0.70 * Math.pow(Math.random(), 1.25));
    toneArr[i] = Math.random() < 0.15 ? 1.0 : 0.0;
  }

  rebuildTargets();

  // Initialize particle starting positions (gentle inward convergence on load)
  for (let i = 0; i < TOTAL; i++) {
    if (i < COUNT) {
      posX[i] = reduced ? tHero[i * 3] : W * 0.5 + (Math.random() - 0.5) * W * 0.9;
      posY[i] = reduced ? tHero[i * 3 + 1] : H * 0.5 + (Math.random() - 0.5) * H * 0.8;
      posZ[i] = tHero[i * 3 + 2];
    } else {
      posX[i] = Math.random() * W;
      posY[i] = Math.random() * H;
      posZ[i] = (Math.random() - 0.5) * 100;
    }
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      tHero = sampleWordmarkPoints(COUNT, W, H);
    }).catch(() => {});
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuildTargets, 160);
  });

  // Mouse interaction state
  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0, lastX: 0, lastY: 0, active: false };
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

  // Compile WebGL soft-glow point sprite program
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
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r2 = dot(d, d);
        if (r2 > 0.25) discard;
        // Smooth radial stardust falloff (no boxy edges!)
        float falloff = exp(-r2 * 11.5);
        vec3 darkCol = mix(vec3(0.957, 0.961, 1.0), vec3(1.0, 0.769, 0.839), vTone);
        vec3 paperCol = mix(vec3(0.165, 0.188, 0.847), vec3(0.059, 0.078, 0.376), vTone);
        vec3 col = mix(darkCol, paperCol, uPaper);
        gl_FragColor = vec4(col, vAlpha * falloff);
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

  // Smooth stage weights driven by virtual smooth scroll position + click ripple pulse
  let paperBlend = 0;
  const ripple = { x: 0, y: 0, r: 0, strength: 0 };
  window.addEventListener('pointerdown', e => {
    ripple.x = e.clientX;
    ripple.y = e.clientY;
    ripple.r = 12;
    ripple.strength = 1;
  }, { passive: true });

  function computeStageWeights() {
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

    // 5-stage continuous morph: w0 (Hero Boki) -> w1 (About Astrolabe) -> w2 (Work Starstream) -> w3 (Bridge Mobius Halo) -> w4 (Contact Lotus Blossom)
    let w0 = 0, w1 = 0, w2 = 0, w3 = 0, w4 = 0;
    const smooth = t => t * t * (3 - 2 * t);

    if (y < aboutTop * 0.85) {
      const s = smooth(Math.max(0, Math.min(1, y / Math.max(1, aboutTop * 0.85))));
      w0 = 1 - s;
      w1 = s;
    } else if (y < workTop) {
      const s = smooth(Math.max(0, Math.min(1, (y - aboutTop * 0.85) / Math.max(1, workTop - aboutTop * 0.85))));
      w1 = 1 - s;
      w2 = s;
    } else if (y < bridgeTop - vh * 0.5) {
      w2 = 1;
    } else if (y < bridgeTop + vh * 0.4) {
      const s = smooth(Math.max(0, Math.min(1, (y - (bridgeTop - vh * 0.5)) / Math.max(1, vh * 0.9))));
      w2 = 1 - s;
      w3 = s;
    } else if (y < contactTop - vh * 0.88) {
      w3 = 1;
    } else {
      const s = smooth(Math.max(0, Math.min(1, (y - (contactTop - vh * 0.88)) / Math.max(1, vh * 0.72))));
      w3 = 1 - s;
      w4 = s;
    }

    return { w0, w1, w2, w3, w4, y };
  }

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;
    const time = now * 0.001;

    const { w0, w1, w2, w3, w4, y } = computeStageWeights();
    const onPaper = document.body.classList.contains('theme-paper') ? 1 : 0;
    paperBlend += (onPaper - paperBlend) * Math.min(1, dt * 6);

    if (ripple.strength > 0.01) {
      ripple.r += 540 * dt;
      ripple.strength *= Math.pow(0.08, dt);
    } else {
      ripple.strength = 0;
    }

    const rotAngle = time * 0.28;
    const cosA = Math.cos(rotAngle), sinA = Math.sin(rotAngle);
    const bridgeAngle = time * 0.16;
    const cosBr = Math.cos(bridgeAngle), sinBr = Math.sin(bridgeAngle);
    const blossomSpin = Math.sin(time * 0.52) * 0.06;
    const cosB = Math.cos(blossomSpin), sinB = Math.sin(blossomSpin);

    const bBaseX = W < 760 ? W * 0.32 : Math.min(68, Math.max(24, W * 0.045)) + 96;
    const bBaseY = H * 0.36;

    // Contact anchor tracks actual viewport position of #contact-flower-anchor
    const anchor = document.getElementById('contact-flower-anchor');
    let flowerDX = 0, flowerDY = 0;
    if (anchor && w4 > 0.01) {
      const r = anchor.getBoundingClientRect();
      flowerDX = (r.left + r.width * 0.5) - bBaseX;
      flowerDY = (r.top + r.height * 0.5) - bBaseY;
    }

    const astroCx = W * (W < 800 ? 0.5 : 0.73);
    const astroCy = H * 0.54;
    const midX = W * 0.5, midY = H * 0.5;
    const mouseRad = 136;
    const mouseRad2 = mouseRad * mouseRad;

    const corridorDim = 1 - w2 * 0.62 - w3 * 0.32;
    const mainAlphaBase = (1 - paperBlend * 0.88) * corridorDim;

    // Update morphing particles
    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      const sd = seedArr[i];

      // 1. Hero Boki target
      const hx = tHero[i3];
      const hy = tHero[i3 + 1];

      // 2. Rotating 3D Astrolabe target (About)
      const ax = tAstro[i3] - astroCx;
      const ay = tAstro[i3 + 1] - astroCy;
      const rxA = ax * cosA - ay * sinA + astroCx;
      const ryA = ax * sinA + ay * cosA + astroCy;

      // 3. Corridor drifting starstream (Work)
      const cx = tCorridor[i3] + Math.sin(time * 0.4 + sd) * 28;
      const cy = ((tCorridor[i3 + 1] - y * 0.18) % H + H) % H;

      // 4. Bridge Mobius starlight halo
      const brx0 = tBridge[i3] - midX;
      const bry0 = tBridge[i3 + 1] - midY;
      const brx = brx0 * cosBr - bry0 * sinBr * 0.35 + midX;
      const bry = brx0 * sinBr * 0.25 + bry0 * cosBr + midY;

      // 5. Breathing 3D Lotus Blossom perched above domain CTA (Contact)
      const bx0 = tBlossom[i3] - bBaseX;
      const by0 = tBlossom[i3 + 1] - bBaseY;
      const bx = bx0 * cosB - by0 * sinB + bBaseX + flowerDX;
      const by = bx0 * sinB + by0 * cosB + bBaseY + flowerDY;

      const gx = hx * w0 + rxA * w1 + cx * w2 + brx * w3 + bx * w4 + Math.sin(time * 1.25 + sd) * 1.2;
      const gy = hy * w0 + ryA * w1 + cy * w2 + bry * w3 + by * w4 + Math.cos(time * 1.1 + sd) * 1.2;

      if (!reduced) {
        let vx = velX[i] + (gx - posX[i]) * 0.095;
        let vy = velY[i] + (gy - posY[i]) * 0.095;

        if (mouse.active) {
          const dx = posX[i] - mouse.x;
          const dy = posY[i] - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < mouseRad2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const fall = 1 - d / mouseRad;
            const push = fall * fall * 7.5;
            // Radial push + silky tangential swirl from cursor velocity
            vx += (dx / d) * push + mouse.vx * fall * 0.15 - (dy / d) * fall * 0.65;
            vy += (dy / d) * push + mouse.vy * fall * 0.15 + (dx / d) * fall * 0.65;
          }
        }

        if (ripple.strength > 0.01) {
          const rdx = posX[i] - ripple.x;
          const rdy = posY[i] - ripple.y;
          const rd = Math.hypot(rdx, rdy);
          const band = Math.abs(rd - ripple.r);
          if (band < 48 && rd > 0.1) {
            const wave = (1 - band / 48) * ripple.strength * 6.5;
            vx += (rdx / rd) * wave;
            vy += (rdy / rd) * wave;
          }
        }

        vx *= 0.80;
        vy *= 0.80;
        velX[i] = vx;
        velY[i] = vy;
        posX[i] += vx;
        posY[i] += vy;
      } else {
        posX[i] = gx;
        posY[i] = gy;
      }

      const twinkle = 0.74 + 0.26 * Math.sin(time * 2.1 + sd * 3.0);
      const o = i * 5;
      interleaved[o + 0] = posX[i];
      interleaved[o + 1] = posY[i];
      interleaved[o + 2] = sizeArr[i] * dpr * (w4 > 0.4 ? 0.88 : 1.0);
      interleaved[o + 3] = mainAlphaBase * depthAlphaArr[i] * twinkle * (w4 > 0.4 && i >= COUNT * 0.8 ? 1.35 : 1.0);
      interleaved[o + 4] = toneArr[i];
    }

    // Ambient cosmic dust across the entire viewport
    const ambAlpha = 1 - paperBlend * 0.75;
    for (let i = COUNT; i < TOTAL; i++) {
      const sd = seedArr[i];
      if (!reduced) {
        posY[i] -= (8 + (i % 5) * 3.5) * dt;
        posX[i] += Math.sin(time * 0.5 + sd) * 6 * dt;
        if (posY[i] < -8) { posY[i] = H + 8; posX[i] = Math.random() * W; }
        if (posX[i] < -8) posX[i] = W + 8;
        if (posX[i] > W + 8) posX[i] = -8;
      }
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.4 + sd));
      const o = i * 5;
      interleaved[o + 0] = posX[i];
      interleaved[o + 1] = posY[i];
      interleaved[o + 2] = sizeArr[i] * dpr;
      interleaved[o + 3] = ambAlpha * twinkle * 0.68;
      interleaved[o + 4] = toneArr[i];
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
      for (let i = 0; i < TOTAL; i++) {
        const o = i * 5;
        ctx2d.globalAlpha = interleaved[o + 3];
        ctx2d.fillStyle = paperBlend > 0.5 ? '#2A30D8' : (interleaved[o + 4] > 0.5 ? '#FFC4D6' : '#F4F5FF');
        ctx2d.beginPath();
        ctx2d.arc(interleaved[o], interleaved[o + 1], Math.max(0.8, interleaved[o + 2] / (2 * dpr)), 0, Math.PI * 2);
        ctx2d.fill();
      }
      ctx2d.globalAlpha = 1;
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}());
