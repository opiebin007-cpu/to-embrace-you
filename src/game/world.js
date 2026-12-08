/**
 * Multi-Stage World Renderer: Seamless Scroll, Terrain Gaps/Pools, Weather & Debris VFX
 * Supports all 6 Biomes: swamp, crimson, chalk, amber, helix, storm, plus sanctuary.
 */

export const GROUND_Y = 434;

const BIOMES = {
  swamp: {
    top: '#445940', mid: '#2d402f', bottom: '#152219', edge: '#87b762',
    gapTop: '#0a1914', gapBottom: '#224f35', ripple: 'rgba(181, 229, 134, 0.35)',
    poolDark: '#25391e', poolBright: '#d8ff72', poolMid: '#8fce48', poolBubble: '#b27ae6',
    weatherColor: '#c5e884', wvx: -35, wvy: -16, beacon: 'rgba(248, 232, 160, 0.45)',
  },
  crimson: {
    top: '#5d3336', mid: '#381d20', bottom: '#180c0e', edge: '#e07a67',
    gapTop: '#16070a', gapBottom: '#6a1522', ripple: 'rgba(255, 118, 108, 0.42)',
    poolDark: '#3d0e15', poolBright: '#ff9684', poolMid: '#d93744', poolBubble: '#ffd0c4',
    weatherColor: '#ff9a82', wvx: -65, wvy: -22, beacon: 'rgba(255, 185, 160, 0.38)',
  },
  chalk: {
    top: '#d4c3a4', mid: '#a89677', bottom: '#584c3a', edge: '#f6ead0',
    gapTop: '#161b26', gapBottom: '#293344', ripple: 'rgba(235, 224, 198, 0.35)',
    poolDark: '#4a4134', poolBright: '#efe2c7', poolMid: '#b5a282', poolBubble: '#ffffff',
    weatherColor: '#efe6d0', wvx: -48, wvy: 26, beacon: 'rgba(255, 234, 178, 0.42)',
  },
  amber: {
    top: '#c4832b', mid: '#7d4c16', bottom: '#3a2109', edge: '#ffe188',
    gapTop: '#3c1b04', gapBottom: '#b06412', ripple: 'rgba(255, 224, 132, 0.45)',
    poolDark: '#592c07', poolBright: '#fff09c', poolMid: '#f09e2a', poolBubble: '#ffe794',
    weatherColor: '#ffd46e', wvx: -28, wvy: -12, beacon: 'rgba(255, 232, 148, 0.5)',
  },
  helix: {
    top: '#414772', mid: '#26294b', bottom: '#111229', edge: '#b8a8f7',
    gapTop: '#070818', gapBottom: '#1c1842', ripple: 'rgba(178, 158, 255, 0.4)',
    poolDark: '#1b1138', poolBright: '#e2c9ff', poolMid: '#8a58db', poolBubble: '#92ebff',
    weatherColor: '#d0beff', wvx: -42, wvy: -8, beacon: 'rgba(216, 198, 255, 0.42)',
  },
  storm: {
    top: '#6b7b94', mid: '#3a465c', bottom: '#192130', edge: '#e4eeff',
    gapTop: '#0a101b', gapBottom: '#22314a', ripple: 'rgba(196, 220, 255, 0.42)',
    poolDark: '#162033', poolBright: '#d4e8ff', poolMid: '#7698cc', poolBubble: '#ffffff',
    weatherColor: '#edf5ff', wvx: -185, wvy: 118, beacon: 'rgba(255, 228, 158, 0.55)',
  },
  sanctuary: {
    top: '#526e49', mid: '#31452b', bottom: '#172416', edge: '#f5dc99',
    gapTop: '#162617', gapBottom: '#2b4528', ripple: 'rgba(255, 232, 165, 0.4)',
    poolDark: '#2a3d24', poolBright: '#ffe9a6', poolMid: '#c4b86a', poolBubble: '#fff6cc',
    weatherColor: '#ffe79e', wvx: -22, wvy: -16, beacon: 'rgba(255, 236, 168, 0.72)',
  },
};

export class WorldRenderer {
  constructor() {
    this.biome = 'swamp';
    this.scrollDist = 0;
    this.time = 0;
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.flashAlpha = 0;
    this.flashColor = '#fff2c4';
    this.hitStop = 0;

    this.slashes = [];
    this.rings = [];
    this.particles = [];
    this.callouts = [];

    this.weather = Array.from({ length: 48 }, (_, i) => ({
      x: (i * 89.3) % 960,
      y: (i * 53.7) % 540,
      r: 1.5 + (i % 4) * 0.55,
      phase: i * 1.13,
      speed: 0.65 + (i % 5) * 0.14,
    }));

    this._flashCanvas = document.createElement('canvas');
    this._flashCtx = this._flashCanvas.getContext('2d');
  }

  setBiome(key) {
    this.biome = BIOMES[key] ? key : 'swamp';
  }

  triggerHitStop(sec = 0.055) {
    this.hitStop = Math.max(this.hitStop, sec);
  }

  triggerShake(amp = 7, dur = 0.22) {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  triggerFlash(color = '#fff2c4', alpha = 0.42) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnSlash(x, y, color = '#fff2bc') {
    this.slashes.push({ x, y, color, life: 0, maxLife: 0.22 });
  }

  spawnRing(x, y, color = '#ffe79e', maxRadius = 115, lineWidth = 4) {
    this.rings.push({ x, y, radius: 10, maxRadius, color, lineWidth, life: 0, maxLife: 0.42 });
  }

  spawnBurst(x, y, color = '#ffe596', count = 16, speedMul = 1) {
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = (80 + Math.random() * 210) * speedMul;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        r: 2.2 + Math.random() * 3.6,
        color,
        gravity: 380,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.28,
      });
    }
  }

  spawnDebris(x, y, colors = ['#59432a', '#7c623d', '#86bd48', '#b7e272']) {
    for (let i = 0; i < 20; i += 1) {
      const a = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.4;
      const spd = 115 + Math.random() * 225;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 44,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 85,
        r: 3 + Math.random() * 4.2,
        color: colors[i % colors.length],
        gravity: 520,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  spawnCallout(x, y, text, color = '#ffe99c', scale = 1) {
    this.callouts.push({ x, y, text, color, scale, life: 0, maxLife: 0.85 });
  }

  drawTintedSprite(ctx, img, dx, dy, dw, dh, flashColor = 'rgba(255, 248, 200, 0.85)') {
    const cw = Math.max(2, Math.round(dw));
    const ch = Math.max(2, Math.round(dh));
    if (this._flashCanvas.width !== cw || this._flashCanvas.height !== ch) {
      this._flashCanvas.width = cw;
      this._flashCanvas.height = ch;
    }
    const fc = this._flashCtx;
    fc.clearRect(0, 0, cw, ch);
    fc.globalCompositeOperation = 'source-over';
    fc.drawImage(img, 0, 0, cw, ch);
    fc.globalCompositeOperation = 'source-atop';
    fc.fillStyle = flashColor;
    fc.fillRect(0, 0, cw, ch);
    fc.globalCompositeOperation = 'source-over';
    ctx.drawImage(this._flashCanvas, dx, dy, dw, dh);
  }

  update(dt, speed) {
    this.time += dt;
    this.scrollDist += speed * dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.7);

    const cfg = BIOMES[this.biome] || BIOMES.swamp;
    for (const w of this.weather) {
      w.phase += dt * 1.9;
      w.x += (cfg.wvx - speed * 0.12) * w.speed * dt;
      w.y += cfg.wvy * w.speed * dt;
      if (w.x < -12) w.x += 984;
      if (w.x > 972) w.x -= 984;
      if (w.y < -12) w.y += 564;
      if (w.y > 552) w.y -= 564;
    }

    for (let i = this.slashes.length - 1; i >= 0; i -= 1) {
      this.slashes[i].life += dt;
      if (this.slashes[i].life >= this.slashes[i].maxLife) this.slashes.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.callouts.length - 1; i >= 0; i -= 1) {
      const c = this.callouts[i];
      c.life += dt;
      c.y -= 30 * dt;
      if (c.life >= c.maxLife) this.callouts.splice(i, 1);
    }
  }

  _drawMirroredScroll(ctx, img, offsetPx, alpha = 1, y = 0, h = 540) {
    if (!img || !img.naturalWidth || alpha <= 0) return;
    const tileW = 960;
    const period = tileW * 2;
    const mod = ((offsetPx % period) + period) % period;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let idx = -1; idx <= 2; idx += 1) {
      const x = idx * tileW - mod;
      if (x + tileW < 0 || x > 960) continue;
      const flipped = Math.abs(idx) % 2 === 1;
      ctx.save();
      if (flipped) {
        ctx.translate(x + tileW, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, tileW, h);
      } else {
        ctx.drawImage(img, x, y, tileW, h);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  drawBackdrop(ctx, assets, progress = 0) {
    const bgKey = this.biome === 'sanctuary' ? 'bg:forest' : `bg:${this.biome}`;
    this._drawMirroredScroll(ctx, assets.get(bgKey), this.scrollDist * 0.24, 1);

    const cfg = BIOMES[this.biome] || BIOMES.swamp;
    const bx = 880;
    const by = 220;
    const bg = ctx.createRadialGradient(bx, by, 4, bx, by, 85 + progress * 65);
    bg.addColorStop(0, cfg.beacon);
    bg.addColorStop(1, 'rgba(248, 232, 160, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, 150, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGroundTrack(ctx, gaps = [], pools = []) {
    const cfg = BIOMES[this.biome] || BIOMES.swamp;
    const sortedGaps = [...gaps].sort((a, b) => a.x - b.x);
    const segs = [];
    let cursor = 0;
    for (const g of sortedGaps) {
      const gx1 = Math.max(0, g.x);
      const gx2 = Math.min(960, g.x + g.w);
      if (gx1 > cursor) segs.push([cursor, gx1]);
      cursor = Math.max(cursor, gx2);
    }
    if (cursor < 960) segs.push([cursor, 960]);

    ctx.save();
    // Gap water / chasm / lake below walkway
    for (const g of sortedGaps) {
      const waterGrad = ctx.createLinearGradient(0, GROUND_Y, 0, 540);
      waterGrad.addColorStop(0, cfg.gapTop);
      waterGrad.addColorStop(1, cfg.gapBottom);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(g.x, GROUND_Y - 2, g.w, 540 - GROUND_Y + 4);

      ctx.fillStyle = cfg.ripple;
      ctx.fillRect(g.x + 8, GROUND_Y + 44 + Math.sin(this.time * 4 + g.x) * 2, g.w - 16, 4);
    }

    // Solid ground walkway
    for (const [x1, x2] of segs) {
      const w = x2 - x1;
      const grad = ctx.createLinearGradient(0, GROUND_Y, 0, 540);
      grad.addColorStop(0, cfg.top);
      grad.addColorStop(0.22, cfg.mid);
      grad.addColorStop(1, cfg.bottom);
      ctx.fillStyle = grad;
      ctx.fillRect(x1, GROUND_Y, w, 540 - GROUND_Y);

      ctx.fillStyle = cfg.edge;
      ctx.fillRect(x1, GROUND_Y, w, 5);
      ctx.strokeStyle = 'rgba(24, 18, 14, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, GROUND_Y + 5);
      ctx.lineTo(x2, GROUND_Y + 5);
      ctx.stroke();
    }

    // Scrolling stone seams
    const step = 84;
    const off = this.scrollDist % step;
    ctx.strokeStyle = 'rgba(20, 20, 22, 0.42)';
    ctx.lineWidth = 2;
    for (let x = -off; x < 960; x += step) {
      if (sortedGaps.some((g) => x >= g.x - 6 && x <= g.x + g.w + 6)) continue;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 6);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }

    // Biome-themed ground hazards (acid pools / red spikes / chalk pit / syrup pool / void rift / ice pit)
    for (const p of pools) {
      const cx = p.x + p.w * 0.5;
      ctx.save();
      ctx.fillStyle = cfg.poolDark;
      ctx.beginPath();
      ctx.ellipse(cx, GROUND_Y + 6, p.w * 0.52, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const pGrad = ctx.createRadialGradient(cx, GROUND_Y + 4, 4, cx, GROUND_Y + 5, p.w * 0.5);
      pGrad.addColorStop(0, cfg.poolBright);
      pGrad.addColorStop(0.65, cfg.poolMid);
      pGrad.addColorStop(1, cfg.poolDark);
      ctx.fillStyle = pGrad;
      ctx.shadowColor = cfg.poolMid;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.ellipse(cx, GROUND_Y + 5, p.w * 0.46, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rising bubbles / sparks above pool
      ctx.shadowBlur = 6;
      for (let b = 0; b < 3; b += 1) {
        const bp = (this.time * 1.6 + b * 0.37 + p.seed) % 1;
        const bx = cx + Math.sin(b * 2.4 + p.seed) * (p.w * 0.3);
        const by = GROUND_Y + 2 - bp * 26;
        ctx.globalAlpha = 1 - bp;
        ctx.fillStyle = b === 1 ? cfg.poolBubble : cfg.poolBright;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2 + (1 - bp) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  drawForeground(ctx, assets) {
    const cfg = BIOMES[this.biome] || BIOMES.swamp;
    ctx.save();
    ctx.fillStyle = cfg.weatherColor;
    for (const w of this.weather) {
      ctx.globalAlpha = 0.28 + (Math.sin(w.phase) + 1) * 0.24;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (this.biome === 'swamp' || this.biome === 'sanctuary') {
      const foliage = assets.get('bg:foliage');
      if (foliage && foliage.naturalWidth > 0) {
        this._drawMirroredScroll(ctx, foliage, this.scrollDist * 1.18, 0.38, 422, 122);
      }
    }

    ctx.save();
    for (const s of this.slashes) {
      const p = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 16;
      ctx.lineWidth = (1 - p) * 14 + 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(12, 0, 62 + p * 14, -1.05, 0.95);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (1 - p) * 4 + 1;
      ctx.beginPath();
      ctx.arc(16, 0, 64 + p * 14, -0.82, 0.72);
      ctx.stroke();
      ctx.restore();
    }

    for (const r of this.rings) {
      const p = r.life / r.maxLife;
      const rad = r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - p, 3));
      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.strokeStyle = r.color;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = r.lineWidth * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const pt of this.particles) {
      const t = 1 - pt.life / pt.maxLife;
      ctx.globalAlpha = t;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * t, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 6;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    for (const c of this.callouts) {
      const p = c.life / c.maxLife;
      ctx.globalAlpha = p < 0.7 ? 1 : (1 - p) / 0.3;
      ctx.fillStyle = c.color;
      ctx.font = `700 ${Math.round(18 * c.scale)}px "Songti SC", "PingFang SC", serif`;
      ctx.textAlign = 'center';
      ctx.fillText(c.text, c.x, c.y);
    }

    if (this.flashAlpha > 0) {
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, 960, 540);
    }
    ctx.restore();
  }
}
