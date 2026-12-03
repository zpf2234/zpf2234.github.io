(function () {
  'use strict';

  const canvas = document.getElementById('disc-canvas');
  if (!canvas) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DISCS = [
    {
      id: 'index',
      code: 'DISC 01 / 05',
      stamp: 'BOKI',
      sub: 'ZPF2234.COM // 2026',
      img: '/img/orihime-main.jpg',
      tint: [0.91, 0.72, 0.49],
      bgHex: '#152a25'
    },
    {
      id: 'notes',
      code: 'DISC 02 / 05',
      stamp: 'NOTES',
      sub: 'JOURNAL // ARCHIVE',
      img: '/img/covers/light-closeup.jpg',
      tint: [0.78, 0.86, 0.82],
      bgHex: '#1b2b28'
    },
    {
      id: 'md',
      code: 'DISC 03 / 05',
      stamp: 'TXT→MD',
      sub: 'LOCAL MARKDOWN STUDIO',
      img: '',
      tint: [0.92, 0.76, 0.52],
      bgHex: '#122420'
    },
    {
      id: 'work',
      code: 'DISC 04 / 05',
      stamp: '2234',
      sub: 'MODELING WORKBENCH',
      img: '/img/covers/red-scene.jpg',
      tint: [0.89, 0.67, 0.52],
      bgHex: '#241b1b'
    },
    {
      id: 'about',
      code: 'DISC 05 / 05',
      stamp: 'ABOUT',
      sub: 'BOKI // SHANGHAI',
      img: '/img/orihime-flowers.jpg',
      tint: [0.84, 0.82, 0.72],
      bgHex: '#192623'
    }
  ];

  // Compose a crisp 1024x1024 CD face texture (artwork + brushed silver + editorial print)
  function buildDiscTextureCanvas(disc, image) {
    const size = 1024;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const rOuter = size * 0.495;
    const rHub = size * 0.165;

    ctx.clearRect(0, 0, size, size);

    // Clip to outer disc
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.clip();

    // Base silver-brushed substrate
    const baseGrad = ctx.createRadialGradient(cx * 0.85, cy * 0.75, rHub * 0.5, cx, cy, rOuter);
    baseGrad.addColorStop(0, '#eef0ea');
    baseGrad.addColorStop(0.55, '#d5dcd7');
    baseGrad.addColorStop(1, '#adb7b1');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    if (image && image.naturalWidth > 0) {
      const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight);
      const dw = image.naturalWidth * scale;
      const dh = image.naturalHeight * scale;
      ctx.save();
      ctx.globalAlpha = 0.84;
      ctx.drawImage(image, (size - dw) / 2, (size - dh) / 2, dw, dh);
      ctx.restore();

      // Gentle editorial silver wash so artwork blends like screen-printed CD ink
      const wash = ctx.createLinearGradient(0, 0, size, size);
      wash.addColorStop(0, 'rgba(244, 245, 240, 0.34)');
      wash.addColorStop(0.45, 'rgba(220, 228, 224, 0.12)');
      wash.addColorStop(1, 'rgba(11, 31, 27, 0.28)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, size, size);
    } else {
      // Procedural architectural graphic for the TXT->MD Studio disc
      const studioGrad = ctx.createLinearGradient(0, 0, size, size);
      studioGrad.addColorStop(0, '#eceae2');
      studioGrad.addColorStop(0.55, '#d2d8d3');
      studioGrad.addColorStop(1, '#18332c');
      ctx.fillStyle = studioGrad;
      ctx.fillRect(0, 0, size, size);

      // Fine blueprint radial & grid lines
      ctx.strokeStyle = 'rgba(20, 38, 33, 0.14)';
      ctx.lineWidth = 1.5;
      for (let g = 64; g < size; g += 64) {
        ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(size, g); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(232, 184, 125, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter * 0.72, -0.4, 2.2);
      ctx.stroke();

      // Mock markdown lines printed on lower-left quadrant
      ctx.fillStyle = 'rgba(20, 38, 33, 0.42)';
      ctx.font = '600 22px Consolas, "SFMono-Regular", monospace';
      ctx.fillText('# MARKDOWN', 175, 675);
      ctx.fillText('- auto headings', 175, 712);
      ctx.fillText('- hexo frontmatter', 175, 748);
      ctx.fillText('> local only', 175, 784);
    }

    // Subtle concentric optical data tracks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let rad = rHub + 36; rad < rOuter - 12; rad += 18) {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Anisotropic silver wedge highlights baked softly into texture
    ctx.save();
    ctx.translate(cx, cy);
    for (let k = 0; k < 2; k++) {
      ctx.rotate(Math.PI);
      const wedge = ctx.createLinearGradient(-rOuter, -rOuter * 0.3, rOuter, rOuter * 0.3);
      wedge.addColorStop(0, 'rgba(255,255,255,0)');
      wedge.addColorStop(0.46, 'rgba(255,255,255,0.22)');
      wedge.addColorStop(0.5, 'rgba(255,255,255,0.34)');
      wedge.addColorStop(0.54, 'rgba(255,255,255,0.16)');
      wedge.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = wedge;
      ctx.fillRect(-rOuter, -rOuter, size, size);
    }
    ctx.restore();

    // Bold silkscreened editorial title on upper-right quadrant (like physical CD print)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.22);
    ctx.fillStyle = 'rgba(14, 24, 21, 0.88)';
    ctx.font = '800 84px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(disc.stamp, 118, -42);

    ctx.fillStyle = 'rgba(14, 24, 21, 0.56)';
    ctx.font = '600 18px Consolas, "SFMono-Regular", monospace';
    ctx.fillText(disc.code, 122, -10);
    ctx.fillText(disc.sub, 122, 16);
    ctx.restore();

    // Inner metallic clamping ring & specular lip
    ctx.beginPath();
    ctx.arc(cx, cy, rHub + 18, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, rHub + 32, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(16, 28, 24, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Outer edge bevel highlight
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter - 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.restore();
    return c;
  }

  // Minimal 4x4 matrix math (no external deps)
  function mat4Perspective(fov, aspect, near, far) {
    const f = 1.0 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function mat4Translate(x, y, z) {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  }

  function mat4Scale(s) {
    return new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
  }

  function mat4RotX(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  }

  function mat4RotY(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  }

  function mat4RotZ(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  // Build 3D annular CD geometry: front face, back mirror face, outer rim, inner hole rim
  function createDiscMesh(segments, rInner, rOuter, thickness) {
    const pos = [];
    const norm = [];
    const uv = [];
    const part = []; // 0 = front, 1 = back, 2 = rim
    const idx = [];
    const hz = thickness / 2;

    function addRing(z, nz, pId, flip) {
      const base = pos.length / 3;
      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * Math.PI * 2;
        const ct = Math.cos(t), st = Math.sin(t);
        // inner vertex
        pos.push(ct * rInner, st * rInner, z);
        norm.push(0, 0, nz);
        uv.push(0.5 + ct * rInner * 0.5, 0.5 - st * rInner * 0.5);
        part.push(pId);
        // outer vertex
        pos.push(ct * rOuter, st * rOuter, z);
        norm.push(0, 0, nz);
        uv.push(0.5 + ct * rOuter * 0.5, 0.5 - st * rOuter * 0.5);
        part.push(pId);
      }
      for (let i = 0; i < segments; i++) {
        const a = base + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        if (!flip) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
    }

    function addWall(radius, normalSign) {
      const base = pos.length / 3;
      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * Math.PI * 2;
        const ct = Math.cos(t), st = Math.sin(t);
        pos.push(ct * radius, st * radius, hz);
        norm.push(ct * normalSign, st * normalSign, 0);
        uv.push(i / segments, 1);
        part.push(2);
        pos.push(ct * radius, st * radius, -hz);
        norm.push(ct * normalSign, st * normalSign, 0);
        uv.push(i / segments, 0);
        part.push(2);
      }
      for (let i = 0; i < segments; i++) {
        const a = base + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        if (normalSign > 0) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
    }

    addRing(hz, 1, 0, false);
    addRing(-hz, -1, 1, true);
    addWall(rOuter, 1);
    addWall(rInner, -1);

    return {
      positions: new Float32Array(pos),
      normals: new Float32Array(norm),
      uvs: new Float32Array(uv),
      parts: new Float32Array(part),
      indices: new Uint16Array(idx)
    };
  }

  const VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUv;
    attribute float aPart;
    uniform mat4 uProj;
    uniform mat4 uModel;
    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec2 vUv;
    varying float vPart;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize(mat3(uModel) * aNorm);
      vUv = aUv;
      vPart = aPart;
      gl_Position = uProj * wp;
    }
  `;

  const FS = `
    precision highp float;
    uniform sampler2D uTex;
    uniform float uTime;
    uniform vec3 uTint;
    uniform float uSweep;
    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec2 vUv;
    varying float vPart;

    void main() {
      vec3 N = normalize(vNorm);
      vec3 V = normalize(vec3(0.0, 0.0, 3.35) - vWorldPos);
      vec3 L1 = normalize(vec3(-1.3, 1.8, 2.5));
      vec3 L2 = normalize(vec3(1.8, -1.1, 1.6));

      vec2 centered = (vUv - 0.5) * 2.0;
      float r = length(centered);
      float ang = atan(centered.y, centered.x);

      // Metallic rim edge
      if (vPart > 1.5) {
        float rimLit = 0.45 + 0.55 * max(dot(N, L1), 0.0);
        vec3 rimCol = mix(vec3(0.62, 0.68, 0.66), vec3(0.96, 0.94, 0.88), rimLit);
        gl_FragColor = vec4(rimCol, 0.96);
        return;
      }

      // Fresnel & anisotropic CD butterfly specular
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      vec3 H1 = normalize(L1 + V);
      float spec = pow(max(dot(N, H1), 0.0), 42.0);
      float butterfly = pow(abs(sin(ang * 2.0 - V.x * 2.4 + V.y * 1.6)), 3.0);

      // Physical CD rainbow diffraction grating (subtle, editorial, angle-dependent)
      float phase = ang * 3.0 + r * 6.5 + (V.x - V.y) * 5.2 + uTime * 0.25;
      vec3 spectrum = 0.5 + 0.5 * cos(phase + vec3(0.0, 2.094, 4.188));
      vec3 iridescence = mix(spectrum, uTint, 0.35);

      // Clear polycarbonate inner clamping hub (0.155 .. 0.335)
      if (r < 0.335) {
        float hubAlpha = mix(0.28, 0.58, fresnel);
        float ringLine = smoothstep(0.305, 0.32, r) * (1.0 - smoothstep(0.32, 0.335, r));
        float innerEdge = 1.0 - smoothstep(0.155, 0.185, r);
        vec3 hubCol = vec3(0.86, 0.90, 0.89) + spec * 0.65 + (ringLine + innerEdge) * 0.35;
        gl_FragColor = vec4(hubCol, clamp(hubAlpha + ringLine * 0.38 + innerEdge * 0.35, 0.0, 0.92));
        return;
      }

      // Micro-groove ring shimmer
      float grooves = 0.975 + 0.025 * sin(r * 210.0);

      // Back mirror data side (pure silver optical side)
      if (vPart > 0.5) {
        vec3 mirrorBase = vec3(0.76, 0.80, 0.79) * grooves;
        vec3 col = mirrorBase + iridescence * (0.38 + butterfly * 0.42) + spec * 0.7 + fresnel * 0.25;
        gl_FragColor = vec4(col, 1.0);
        return;
      }

      // Front silkscreened artwork side
      vec4 tex = texture2D(uTex, vUv);
      float diff = 0.72 + 0.32 * max(dot(N, L1), 0.0) + 0.12 * max(dot(N, L2), 0.0);
      vec3 col = tex.rgb * diff * grooves;

      // Subtle holographic CD sheen + butterfly highlight
      col += iridescence * (0.09 + butterfly * 0.16 + fresnel * 0.14);
      col += vec3(1.0, 0.98, 0.94) * (spec * 0.42 + butterfly * 0.09);

      // Opening / swap light sweep across disc face
      float sweepBand = exp(-pow((centered.x * 0.75 + centered.y * 0.45 - uSweep) * 4.5, 2.0));
      col += vec3(1.0, 0.95, 0.86) * sweepBand * 0.42;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  // State shared with boki-kinetic.js
  const state = {
    activeIndex: 0,
    rotX: -0.34,
    rotY: 0.42,
    rotZ: 0.0,
    targetX: -0.34,
    targetY: 0.42,
    velX: 0,
    velY: 0,
    velZ: 0,
    scale: reduced ? 1 : 0.76,
    targetScale: 1,
    posY: reduced ? 0 : -0.45,
    targetPosY: 0,
    sweep: -1.8,
    playing: false,
    dragging: false,
    lastX: 0,
    lastY: 0,
    pointerX: 0,
    pointerY: 0,
    time: 0
  };

  let gl = null;
  let glTextures = [];
  let glReady = false;
  let fallbackCtx = null;
  let fallbackCanvases = [];

  function initWebGL() {
    const context = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!context) return false;
    gl = context;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    }

    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

    const mesh = createDiscMesh(120, 0.155, 1.0, 0.032);

    function makeBuf(data, target) {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    }

    const posBuf = makeBuf(mesh.positions, gl.ARRAY_BUFFER);
    const normBuf = makeBuf(mesh.normals, gl.ARRAY_BUFFER);
    const uvBuf = makeBuf(mesh.uvs, gl.ARRAY_BUFFER);
    const partBuf = makeBuf(mesh.parts, gl.ARRAY_BUFFER);
    const idxBuf = makeBuf(mesh.indices, gl.ELEMENT_ARRAY_BUFFER);

    gl.useProgram(prog);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    const aNorm = gl.getAttribLocation(prog, 'aNorm');
    const aUv = gl.getAttribLocation(prog, 'aUv');
    const aPart = gl.getAttribLocation(prog, 'aPart');

    const uProj = gl.getUniformLocation(prog, 'uProj');
    const uModel = gl.getUniformLocation(prog, 'uModel');
    const uTex = gl.getUniformLocation(prog, 'uTex');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uTint = gl.getUniformLocation(prog, 'uTint');
    const uSweep = gl.getUniformLocation(prog, 'uSweep');

    function uploadTexture(texCanvas, existingTex) {
      const tex = existingTex || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texCanvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      return tex;
    }

    // Immediate procedural textures so frame 1 is instant; upgrade when images load
    glTextures = DISCS.map((disc, i) => {
      const texCanvas = buildDiscTextureCanvas(disc, null);
      fallbackCanvases[i] = texCanvas;
      const tex = uploadTexture(texCanvas, null);
      if (disc.img) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const upgraded = buildDiscTextureCanvas(disc, img);
          fallbackCanvases[i] = upgraded;
          uploadTexture(upgraded, tex);
        };
        img.src = disc.img;
      }
      return tex;
    });

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    glReady = { prog, posBuf, normBuf, uvBuf, partBuf, idxBuf, count: mesh.indices.length, aPos, aNorm, aUv, aPart, uProj, uModel, uTex, uTime, uTint, uSweep };
    return true;
  }

  function initFallback2D() {
    fallbackCtx = canvas.getContext('2d');
    DISCS.forEach((disc, i) => {
      fallbackCanvases[i] = buildDiscTextureCanvas(disc, null);
      if (disc.img) {
        const img = new Image();
        img.onload = () => { fallbackCanvases[i] = buildDiscTextureCanvas(disc, img); };
        img.src = disc.img;
      }
    });
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      if (gl) gl.viewport(0, 0, w, h);
    }
  }

  function renderGL() {
    const r = glReady;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const aspect = canvas.width / Math.max(1, canvas.height);
    const proj = mat4Perspective(36 * Math.PI / 180, aspect, 0.1, 20.0);

    let model = mat4Translate(0, state.posY + Math.sin(state.time * 1.4) * (reduced ? 0 : 0.032), -3.35);
    model = mat4Multiply(model, mat4Scale(state.scale));
    model = mat4Multiply(model, mat4RotX(state.rotX));
    model = mat4Multiply(model, mat4RotY(state.rotY));
    model = mat4Multiply(model, mat4RotZ(state.rotZ));

    gl.useProgram(r.prog);
    gl.uniformMatrix4fv(r.uProj, false, proj);
    gl.uniformMatrix4fv(r.uModel, false, model);
    gl.uniform1f(r.uTime, state.time);
    gl.uniform1f(r.uSweep, state.sweep);
    const tint = DISCS[state.activeIndex].tint;
    gl.uniform3f(r.uTint, tint[0], tint[1], tint[2]);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glTextures[state.activeIndex]);
    gl.uniform1i(r.uTex, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, r.posBuf);
    gl.enableVertexAttribArray(r.aPos);
    gl.vertexAttribPointer(r.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, r.normBuf);
    gl.enableVertexAttribArray(r.aNorm);
    gl.vertexAttribPointer(r.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, r.uvBuf);
    gl.enableVertexAttribArray(r.aUv);
    gl.vertexAttribPointer(r.aUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, r.partBuf);
    gl.enableVertexAttribArray(r.aPart);
    gl.vertexAttribPointer(r.aPart, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, r.idxBuf);
    gl.drawElements(gl.TRIANGLES, r.count, gl.UNSIGNED_SHORT, 0);
  }

  function renderFallback() {
    if (!fallbackCtx) return;
    const w = canvas.width, h = canvas.height;
    const rad = Math.min(w, h) * 0.41 * state.scale;
    const cx = w / 2, cy = h / 2;
    fallbackCtx.clearRect(0, 0, w, h);
    fallbackCtx.save();
    fallbackCtx.translate(cx, cy);
    fallbackCtx.scale(Math.max(0.25, Math.cos(state.rotY * 0.55)), Math.max(0.25, Math.cos(state.rotX * 0.55)));
    fallbackCtx.rotate(state.rotZ);
    const tex = fallbackCanvases[state.activeIndex];
    if (tex) fallbackCtx.drawImage(tex, -rad, -rad, rad * 2, rad * 2);
    // Cut spindle hole
    fallbackCtx.globalCompositeOperation = 'destination-out';
    fallbackCtx.beginPath();
    fallbackCtx.arc(0, 0, rad * 0.155, 0, Math.PI * 2);
    fallbackCtx.fill();
    fallbackCtx.restore();
  }

  let lastFrame = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    state.time += dt;

    resize();

    if (!state.dragging) {
      // Gentle return toward editorial tilted pose + subtle cursor parallax
      const goalX = -0.32 + state.pointerY * 0.24;
      const goalY = 0.38 + state.pointerX * 0.34;
      state.rotX += (goalX - state.rotX) * Math.min(1, dt * 4.5) + state.velX * dt;
      state.rotY += (goalY - state.rotY) * Math.min(1, dt * 4.5) + state.velY * dt;
      state.velX *= Math.pow(0.08, dt);
      state.velY *= Math.pow(0.08, dt);
    }

    // Continuous spin when music is playing or gentle idle spin
    const baseSpin = reduced ? 0 : (state.playing ? 1.45 : 0.18);
    state.rotZ -= (baseSpin + state.velZ) * dt;
    state.velZ *= Math.pow(0.14, dt);

    state.scale += (state.targetScale - state.scale) * Math.min(1, dt * 6.5);
    state.posY += (state.targetPosY - state.posY) * Math.min(1, dt * 5.8);

    if (state.sweep < 2.2) {
      state.sweep += dt * 2.4;
    }

    if (glReady) renderGL();
    else renderFallback();

    requestAnimationFrame(tick);
  }

  // Pointer drag to spin/tilt the 3D CD
  canvas.addEventListener('pointerdown', event => {
    state.dragging = true;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    canvas.setPointerCapture?.(event.pointerId);
    canvas.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', event => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      state.pointerX = Math.max(-1, Math.min(1, nx));
      state.pointerY = Math.max(-1, Math.min(1, ny));
    }
    if (!state.dragging) return;
    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.rotY += dx * 0.011;
    state.rotX = Math.max(-1.15, Math.min(1.15, state.rotX + dy * 0.011));
    state.velY = dx * 0.14;
    state.velX = dy * 0.14;
    state.velZ = dx * 0.08;
  }, { passive: true });

  const stopDrag = () => {
    if (!state.dragging) return;
    state.dragging = false;
    canvas.classList.remove('is-dragging');
  };
  window.addEventListener('pointerup', stopDrag);
  window.addEventListener('pointercancel', stopDrag);

  if (!initWebGL()) initFallback2D();
  requestAnimationFrame(tick);

  window.BokiDiscStage = {
    discs: DISCS,
    select(index) {
      const next = ((index % DISCS.length) + DISCS.length) % DISCS.length;
      if (next === state.activeIndex) return;
      const dir = next > state.activeIndex ? 1 : -1;
      state.activeIndex = next;
      state.rotY -= dir * 1.15;
      state.velZ = dir * 5.2;
      state.scale = 0.88;
      state.sweep = -1.6;
    },
    triggerEntrance() {
      if (reduced) return;
      state.scale = 0.72;
      state.posY = -0.42;
      state.rotY = 1.65;
      state.velZ = 6.5;
      state.sweep = -1.8;
    },
    setPlaying(playing) {
      state.playing = !!playing;
    }
  };
}());
