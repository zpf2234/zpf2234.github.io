(function () {
  'use strict';

  // Renders cohesive 3D sculptural still-life art directly onto #2A30D8 ultramarine
  // canvases so every corridor card & detail drawer floats seamlessly in one unified world.
  const ULTRA = '#2A30D8';

  function createSculptureDataURL(kind) {
    const S = 720;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');

    // Exact #2A30D8 seamless ground + soft ambient studio pool
    ctx.fillStyle = ULTRA;
    ctx.fillRect(0, 0, S, S);

    const glow = ctx.createRadialGradient(S * 0.5, S * 0.48, 20, S * 0.5, S * 0.5, S * 0.46);
    glow.addColorStop(0, 'rgba(92, 102, 255, 0.34)');
    glow.addColorStop(1, 'rgba(42, 48, 216, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, S, S);

    // Soft ultramarine-indigo studio floor shadow helper
    function floorShadow(x, y, rx, ry, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot || 0);
      ctx.scale(1, ry / rx);
      const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
      sg.addColorStop(0, 'rgba(10, 14, 92, 0.62)');
      sg.addColorStop(0.6, 'rgba(14, 18, 118, 0.28)');
      sg.addColorStop(1, 'rgba(42, 48, 216, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (kind === 'slider') {
      // 1. TXT -> MD: Precision isometric frosted-glass slider rail + brushed metallic dial
      floorShadow(365, 430, 230, 68, -0.52);
      ctx.save();
      ctx.translate(360, 370);
      ctx.rotate(-0.52);

      // Glass rail body
      const railGrad = ctx.createLinearGradient(-230, -34, 230, 34);
      railGrad.addColorStop(0, 'rgba(220, 228, 255, 0.42)');
      railGrad.addColorStop(0.5, 'rgba(130, 145, 255, 0.18)');
      railGrad.addColorStop(1, 'rgba(244, 245, 255, 0.48)');
      ctx.fillStyle = railGrad;
      ctx.strokeStyle = 'rgba(244, 245, 255, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-235, -34, 470, 68, 34);
      ctx.fill();
      ctx.stroke();

      // Glowing inner track
      const trackG = ctx.createLinearGradient(-195, 0, 70, 0);
      trackG.addColorStop(0, 'rgba(255, 196, 214, 0.25)');
      trackG.addColorStop(1, '#FFC4D6');
      ctx.strokeStyle = trackG;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-190, 0);
      ctx.lineTo(52, 0);
      ctx.stroke();

      // Brushed steel cylindrical knob
      floorShadow(56, 14, 48, 36, 0);
      ctx.fillStyle = '#1d227a';
      ctx.beginPath();
      ctx.arc(52, 10, 40, 0, Math.PI * 2);
      ctx.fill();

      const knobG = ctx.createConicGradient(0.6, 52, -4);
      knobG.addColorStop(0, '#ffffff');
      knobG.addColorStop(0.22, '#aeb6e8');
      knobG.addColorStop(0.5, '#f6f7ff');
      knobG.addColorStop(0.78, '#8d96d6');
      knobG.addColorStop(1, '#ffffff');
      ctx.fillStyle = knobG;
      ctx.beginPath();
      ctx.arc(52, -4, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'workbench') {
      // 2. 2234 Workbench: Plush sakura cushion + sculpted porcelain polyhedron & brass orbit
      floorShadow(360, 470, 165, 52, 0);

      // Soft matte blush cushion base
      const cush = ctx.createRadialGradient(335, 405, 18, 360, 435, 130);
      cush.addColorStop(0, '#ffe3ec');
      cush.addColorStop(0.58, '#f0a6be');
      cush.addColorStop(1, '#9e4c78');
      ctx.fillStyle = cush;
      ctx.beginPath();
      ctx.ellipse(360, 432, 124, 52, 0, 0, Math.PI * 2);
      ctx.fill();

      // Faceted porcelain icosa-crystal resting on cushion
      const pts = [
        [360, 228], [446, 286], [424, 392], [296, 392], [274, 286]
      ];
      const center = [360, 326];
      const shades = ['#f8f9ff', '#dce1fa', '#b7bff0', '#9ca6e6', '#eef0ff'];
      for (let i = 0; i < 5; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % 5];
        ctx.fillStyle = shades[i];
        ctx.beginPath();
        ctx.moveTo(center[0], center[1]);
        ctx.lineTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Tilted luminous ring around crystal
      ctx.save();
      ctx.translate(360, 330);
      ctx.rotate(-0.34);
      ctx.strokeStyle = 'rgba(255, 224, 235, 0.88)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 158, 44, 0, -0.3, Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'disc') {
      // 3. zpf2234.com: Floating 3D Iridescent Optical CD Disc in ultramarine space
      floorShadow(360, 480, 175, 46, -0.25);
      ctx.save();
      ctx.translate(360, 345);
      ctx.rotate(-0.28);
      ctx.scale(1, 0.74);

      const cdG = ctx.createConicGradient(0.4, 0, 0);
      cdG.addColorStop(0, '#eef0ff');
      cdG.addColorStop(0.16, '#ffc4d6');
      cdG.addColorStop(0.32, '#9fb0ff');
      cdG.addColorStop(0.5, '#f8f9ff');
      cdG.addColorStop(0.68, '#ffb8cf');
      cdG.addColorStop(0.84, '#8d9cff');
      cdG.addColorStop(1, '#eef0ff');
      ctx.fillStyle = cdG;
      ctx.beginPath();
      ctx.arc(0, 0, 185, 0, Math.PI * 2);
      ctx.fill();

      // Concentric optical grooves
      ctx.strokeStyle = 'rgba(42, 48, 216, 0.14)';
      ctx.lineWidth = 1.2;
      for (let r = 68; r < 178; r += 16) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Inner polycarbonate hub + hollow center hole punched back to #2A30D8
      ctx.fillStyle = 'rgba(238, 240, 250, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ULTRA;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'arch') {
      // 4. Architectural periwinkle monolith steps + floating blush pearl
      floorShadow(360, 485, 165, 46, 0);
      const steps = [
        { x: 250, y: 390, w: 220, h: 64, c: '#9aa3f2' },
        { x: 280, y: 330, w: 160, h: 60, c: '#bec4fa' },
        { x: 310, y: 274, w: 100, h: 56, c: '#e4e7ff' }
      ];
      steps.forEach(s => {
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.roundRect(s.x, s.y, s.w, s.h, 12);
        ctx.fill();
      });
      const pearl = ctx.createRadialGradient(348, 204, 6, 360, 218, 42);
      pearl.addColorStop(0, '#ffffff');
      pearl.addColorStop(0.55, '#FFC4D6');
      pearl.addColorStop(1, '#b8628c');
      ctx.fillStyle = pearl;
      ctx.beginPath();
      ctx.arc(360, 218, 40, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'gyro') {
      // 5. Matte lavender torus & intersecting satin rings
      floorShadow(360, 485, 150, 42, 0);
      ctx.save();
      ctx.translate(360, 345);
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate(k * 1.05 - 0.4);
        ctx.strokeStyle = k === 1 ? '#FFC4D6' : '#dce0ff';
        ctx.lineWidth = k === 1 ? 18 : 22;
        ctx.beginPath();
        ctx.ellipse(0, 0, 148, 62, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else {
      // 6. Sculpted ceramic dumbbell / capsule totem (homage to shot_9 matte sculpture)
      floorShadow(375, 505, 130, 36, 0);
      const pillar = ctx.createLinearGradient(320, 220, 400, 490);
      pillar.addColorStop(0, '#e3e6ff');
      pillar.addColorStop(0.6, '#9fa8f2');
      pillar.addColorStop(1, '#6f78d8');

      ctx.fillStyle = pillar;
      ctx.beginPath();
      ctx.roundRect(332, 240, 56, 220, 24);
      ctx.fill();

      // Top & bottom octagonal ceramic caps
      [226, 462].forEach(cy => {
        const capG = ctx.createLinearGradient(280, cy - 35, 440, cy + 35);
        capG.addColorStop(0, '#eef0ff');
        capG.addColorStop(0.55, '#aeb5f5');
        capG.addColorStop(1, '#6c75d6');
        ctx.fillStyle = capG;
        ctx.beginPath();
        ctx.roundRect(288, cy - 36, 144, 72, 22);
        ctx.fill();
      });

      // Center sakura blush ring collar
      ctx.fillStyle = '#FFC4D6';
      ctx.beginPath();
      ctx.roundRect(324, 340, 72, 20, 10);
      ctx.fill();
    }

    return c.toDataURL('image/png');
  }

  const kinds = ['slider', 'workbench', 'disc', 'arch', 'gyro', 'totem'];
  const cache = {};

  function getArt(kind) {
    const key = kinds.includes(kind) ? kind : 'slider';
    if (!cache[key]) cache[key] = createSculptureDataURL(key);
    return cache[key];
  }

  document.querySelectorAll('[data-sculpture]').forEach(el => {
    const url = getArt(el.getAttribute('data-sculpture'));
    el.style.backgroundImage = `url("${url}")`;
  });

  window.BokiSculptures = { getArt };
}());
