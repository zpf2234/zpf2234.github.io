(function () {
  'use strict';

  // Renders 2:3 vertical studio 3D still-life sculptures directly onto #2A30D8 ultramarine
  // so every card in the 1000px .world corridor floats seamlessly in the same ultramarine void!
  const ULTRA = '#2A30D8';

  function createSculptureDataURL(kind) {
    const W = 640;
    const H = 960;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    ctx.fillStyle = ULTRA;
    ctx.fillRect(0, 0, W, H);

    // Subtle studio rim-light pool in the center so sculptures glow softly out of #2A30D8
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.48, 24, W * 0.5, H * 0.5, W * 0.56);
    glow.addColorStop(0, 'rgba(116, 126, 255, 0.36)');
    glow.addColorStop(0.65, 'rgba(66, 74, 232, 0.14)');
    glow.addColorStop(1, 'rgba(42, 48, 216, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    function floorShadow(x, y, rx, ry, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot || 0);
      ctx.scale(1, ry / rx);
      const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
      sg.addColorStop(0, 'rgba(8, 12, 86, 0.68)');
      sg.addColorStop(0.58, 'rgba(14, 18, 116, 0.30)');
      sg.addColorStop(1, 'rgba(42, 48, 216, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const cx = W * 0.5;
    const cy = H * 0.50;

    if (kind === 'slider') {
      // 1. TXT -> MD: Isometric frosted acrylic slider rail + brushed steel rotary knob
      floorShadow(cx + 8, cy + 92, 225, 68, -0.54);
      ctx.save();
      ctx.translate(cx, cy + 16);
      ctx.rotate(-0.54);

      const railGrad = ctx.createLinearGradient(-225, -36, 225, 36);
      railGrad.addColorStop(0, 'rgba(228, 234, 255, 0.46)');
      railGrad.addColorStop(0.5, 'rgba(136, 150, 255, 0.20)');
      railGrad.addColorStop(1, 'rgba(246, 248, 255, 0.52)');
      ctx.fillStyle = railGrad;
      ctx.strokeStyle = 'rgba(246, 248, 255, 0.78)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-230, -36, 460, 72, 36);
      ctx.fill();
      ctx.stroke();

      const trackG = ctx.createLinearGradient(-190, 0, 68, 0);
      trackG.addColorStop(0, 'rgba(255, 196, 214, 0.28)');
      trackG.addColorStop(1, '#FFC4D6');
      ctx.strokeStyle = trackG;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-185, 0);
      ctx.lineTo(54, 0);
      ctx.stroke();

      floorShadow(56, 16, 50, 38, 0);
      ctx.fillStyle = '#191e78';
      ctx.beginPath();
      ctx.arc(54, 12, 42, 0, Math.PI * 2);
      ctx.fill();

      const knobG = ctx.createConicGradient(0.6, 54, -4);
      knobG.addColorStop(0, '#ffffff');
      knobG.addColorStop(0.22, '#aeb6e8');
      knobG.addColorStop(0.5, '#f8f9ff');
      knobG.addColorStop(0.78, '#8992d6');
      knobG.addColorStop(1, '#ffffff');
      ctx.fillStyle = knobG;
      ctx.beginPath();
      ctx.arc(54, -4, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'workbench') {
      // 2. 2234 Workbench: Plush sakura velvet pedestal + faceted porcelain polyhedron & orbital ring
      floorShadow(cx, cy + 145, 175, 54, 0);

      const cush = ctx.createRadialGradient(cx - 28, cy + 72, 18, cx, cy + 105, 138);
      cush.addColorStop(0, '#ffe6ee');
      cush.addColorStop(0.58, '#f0a2bc');
      cush.addColorStop(1, '#984673');
      ctx.fillStyle = cush;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 102, 132, 56, 0, 0, Math.PI * 2);
      ctx.fill();

      const pts = [
        [cx, cy - 118], [cx + 94, cy - 52], [cx + 68, cy + 62], [cx - 68, cy + 62], [cx - 94, cy - 52]
      ];
      const center = [cx, cy - 12];
      const shades = ['#f9faff', '#dde2fb', '#b5bef0', '#98a3e6', '#eef0ff'];
      for (let i = 0; i < 5; i++) {
        const a = pts[i], b = pts[(i + 1) % 5];
        ctx.fillStyle = shades[i];
        ctx.beginPath();
        ctx.moveTo(center[0], center[1]);
        ctx.lineTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.72)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(cx, cy - 8);
      ctx.rotate(-0.34);
      ctx.strokeStyle = 'rgba(255, 224, 236, 0.92)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 168, 48, 0, -0.3, Math.PI * 1.38);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'disc') {
      // 3. zpf2234.com: Floating 3D Iridescent Optical CD Disc in ultramarine space
      floorShadow(cx, cy + 155, 180, 48, -0.25);
      ctx.save();
      ctx.translate(cx, cy + 6);
      ctx.rotate(-0.28);
      ctx.scale(1, 0.76);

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
      ctx.arc(0, 0, 188, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(42, 48, 216, 0.14)';
      ctx.lineWidth = 1.2;
      for (let r = 68; r < 180; r += 16) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(238, 240, 250, 0.58)';
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ULTRA;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'arch') {
      // 4. Architectural porcelain monolith + levitating blush sphere
      floorShadow(cx, cy + 165, 168, 46, 0);
      const steps = [
        { x: cx - 115, y: cy + 56, w: 230, h: 72, c: '#9aa3f2' },
        { x: cx - 84, y: cy - 12, w: 168, h: 68, c: '#bec4fa' },
        { x: cx - 52, y: cy - 76, w: 104, h: 64, c: '#e6e9ff' }
      ];
      steps.forEach(s => {
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.roundRect(s.x, s.y, s.w, s.h, 14);
        ctx.fill();
      });
      const pearl = ctx.createRadialGradient(cx - 14, cy - 154, 6, cx, cy - 138, 48);
      pearl.addColorStop(0, '#ffffff');
      pearl.addColorStop(0.55, '#FFC4D6');
      pearl.addColorStop(1, '#b85c89');
      ctx.fillStyle = pearl;
      ctx.beginPath();
      ctx.arc(cx, cy - 138, 46, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'gyro') {
      // 5. Sculpted satin interlocking gimbal rings
      floorShadow(cx, cy + 160, 155, 44, 0);
      ctx.save();
      ctx.translate(cx, cy + 8);
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate(k * 1.05 - 0.4);
        ctx.strokeStyle = k === 1 ? '#FFC4D6' : '#dfe3ff';
        ctx.lineWidth = k === 1 ? 20 : 24;
        ctx.beginPath();
        ctx.ellipse(0, 0, 156, 66, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    } else {
      // 6. Matte ceramic totem pillar with blush collar
      floorShadow(cx + 12, cy + 175, 138, 38, 0);
      const pillar = ctx.createLinearGradient(cx - 40, cy - 140, cx + 40, cy + 150);
      pillar.addColorStop(0, '#e5e8ff');
      pillar.addColorStop(0.6, '#9fa8f2');
      pillar.addColorStop(1, '#6d76d8');

      ctx.fillStyle = pillar;
      ctx.beginPath();
      ctx.roundRect(cx - 30, cy - 115, 60, 240, 26);
      ctx.fill();

      [cy - 130, cy + 130].forEach(capY => {
        const capG = ctx.createLinearGradient(cx - 80, capY - 38, cx + 80, capY + 38);
        capG.addColorStop(0, '#f0f2ff');
        capG.addColorStop(0.55, '#aeb5f5');
        capG.addColorStop(1, '#6a73d6');
        ctx.fillStyle = capG;
        ctx.beginPath();
        ctx.roundRect(cx - 76, capY - 38, 152, 76, 24);
        ctx.fill();
      });

      ctx.fillStyle = '#FFC4D6';
      ctx.beginPath();
      ctx.roundRect(cx - 40, cy - 10, 80, 22, 11);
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
