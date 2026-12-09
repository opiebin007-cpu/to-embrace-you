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
    groundCropY: 0.77,
    hazeTop: 'rgba(136, 184, 146, 0)', hazeBottom: 'rgba(146, 192, 142, 0.24)',
    farVeil: 'rgba(112, 168, 134, 0.22)', midTint: 'rgba(74, 128, 92, 0.24)', fgTint: 'rgba(8, 18, 12, 0.38)',
    rayColor: 'rgba(232, 246, 178, 0.11)', windColor: 'rgba(218, 248, 188, 0.24)',
    dustColor: 'rgba(210, 228, 176, 0.7)',
  },
  crimson: {
    top: '#5d3336', mid: '#381d20', bottom: '#180c0e', edge: '#e07a67',
    gapTop: '#16070a', gapBottom: '#6a1522', ripple: 'rgba(255, 118, 108, 0.42)',
    poolDark: '#3d0e15', poolBright: '#ff9684', poolMid: '#d93744', poolBubble: '#ffd0c4',
    weatherColor: '#ff9a82', wvx: -65, wvy: -22, beacon: 'rgba(255, 185, 160, 0.38)',
    groundCropY: 0.67,
    hazeTop: 'rgba(182, 74, 68, 0)', hazeBottom: 'rgba(206, 86, 68, 0.22)',
    farVeil: 'rgba(116, 48, 62, 0.24)', midTint: 'rgba(92, 32, 42, 0.26)', fgTint: 'rgba(18, 6, 10, 0.4)',
    rayColor: 'rgba(255, 152, 112, 0.1)', windColor: 'rgba(255, 186, 148, 0.24)',
    dustColor: 'rgba(248, 178, 152, 0.7)',
  },
  chalk: {
    top: '#d4c3a4', mid: '#a89677', bottom: '#584c3a', edge: '#f6ead0',
    gapTop: '#161b26', gapBottom: '#293344', ripple: 'rgba(235, 224, 198, 0.35)',
    poolDark: '#4a4134', poolBright: '#efe2c7', poolMid: '#b5a282', poolBubble: '#ffffff',
    weatherColor: '#efe6d0', wvx: -48, wvy: 26, beacon: 'rgba(255, 234, 178, 0.42)',
    groundCropY: 0.77,
    hazeTop: 'rgba(244, 236, 214, 0)', hazeBottom: 'rgba(244, 234, 206, 0.25)',
    farVeil: 'rgba(218, 224, 232, 0.22)', midTint: 'rgba(214, 206, 188, 0.22)', fgTint: 'rgba(28, 24, 18, 0.36)',
    rayColor: 'rgba(255, 244, 206, 0.12)', windColor: 'rgba(255, 246, 218, 0.26)',
    dustColor: 'rgba(245, 234, 208, 0.78)',
  },
  amber: {
    top: '#c4832b', mid: '#7d4c16', bottom: '#3a2109', edge: '#ffe188',
    gapTop: '#3c1b04', gapBottom: '#b06412', ripple: 'rgba(255, 224, 132, 0.45)',
    poolDark: '#592c07', poolBright: '#fff09c', poolMid: '#f09e2a', poolBubble: '#ffe794',
    weatherColor: '#ffd46e', wvx: -28, wvy: -12, beacon: 'rgba(255, 232, 148, 0.5)',
    groundCropY: 0.76,
    hazeTop: 'rgba(255, 218, 136, 0)', hazeBottom: 'rgba(255, 212, 122, 0.24)',
    farVeil: 'rgba(246, 198, 114, 0.22)', midTint: 'rgba(212, 146, 56, 0.22)', fgTint: 'rgba(26, 14, 4, 0.38)',
    rayColor: 'rgba(255, 236, 168, 0.12)', windColor: 'rgba(255, 242, 184, 0.24)',
    dustColor: 'rgba(255, 224, 148, 0.72)',
  },
  helix: {
    top: '#414772', mid: '#26294b', bottom: '#111229', edge: '#b8a8f7',
    gapTop: '#070818', gapBottom: '#1c1842', ripple: 'rgba(178, 158, 255, 0.4)',
    poolDark: '#1b1138', poolBright: '#e2c9ff', poolMid: '#8a58db', poolBubble: '#92ebff',
    weatherColor: '#d0beff', wvx: -42, wvy: -8, beacon: 'rgba(216, 198, 255, 0.42)',
    groundCropY: 0.72,
    hazeTop: 'rgba(148, 132, 246, 0)', hazeBottom: 'rgba(128, 156, 255, 0.22)',
    farVeil: 'rgba(48, 42, 108, 0.26)', midTint: 'rgba(56, 48, 118, 0.26)', fgTint: 'rgba(8, 6, 22, 0.42)',
    rayColor: 'rgba(186, 178, 255, 0.1)', windColor: 'rgba(184, 236, 255, 0.22)',
    dustColor: 'rgba(208, 194, 255, 0.7)',
  },
  storm: {
    top: '#6b7b94', mid: '#3a465c', bottom: '#192130', edge: '#e4eeff',
    gapTop: '#0a101b', gapBottom: '#22314a', ripple: 'rgba(196, 220, 255, 0.42)',
    poolDark: '#162033', poolBright: '#d4e8ff', poolMid: '#7698cc', poolBubble: '#ffffff',
    weatherColor: '#edf5ff', wvx: -185, wvy: 118, beacon: 'rgba(255, 228, 158, 0.55)',
    groundCropY: 0.77,
    hazeTop: 'rgba(186, 212, 246, 0)', hazeBottom: 'rgba(192, 220, 252, 0.26)',
    farVeil: 'rgba(154, 184, 218, 0.24)', midTint: 'rgba(128, 160, 198, 0.24)', fgTint: 'rgba(10, 16, 28, 0.4)',
    rayColor: 'rgba(220, 238, 255, 0.1)', windColor: 'rgba(232, 245, 255, 0.28)',
    dustColor: 'rgba(226, 240, 255, 0.78)',
  },
  sanctuary: {
    top: '#526e49', mid: '#31452b', bottom: '#172416', edge: '#f5dc99',
    gapTop: '#162617', gapBottom: '#2b4528', ripple: 'rgba(255, 232, 165, 0.4)',
    poolDark: '#2a3d24', poolBright: '#ffe9a6', poolMid: '#c4b86a', poolBubble: '#fff6cc',
    weatherColor: '#ffe79e', wvx: -22, wvy: -16, beacon: 'rgba(255, 236, 168, 0.72)',
    groundCropY: 0.78,
    hazeTop: 'rgba(255, 236, 174, 0)', hazeBottom: 'rgba(255, 234, 166, 0.24)',
    farVeil: 'rgba(248, 232, 174, 0.2)', midTint: 'rgba(214, 204, 138, 0.2)', fgTint: 'rgba(12, 22, 12, 0.34)',
    rayColor: 'rgba(255, 242, 186, 0.14)', windColor: 'rgba(255, 244, 198, 0.24)',
    dustColor: 'rgba(248, 234, 176, 0.74)',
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
    this.slowMoTimer = 0;
    this.slowMoScale = 1;

    this.slashes = [];
    this.parryFlares = [];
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

    this.windRibbons = Array.from({ length: 3 }, (_, i) => ({
      x: (i * 340) % 1080,
      y: 88 + i * 74,
      len: 115 + (i % 2) * 40,
      amp: 6 + (i % 2) * 4,
      speed: 195 + i * 36,
      phase: i * 1.4,
    }));

    this._flashCanvas = document.createElement('canvas');
    this._flashCtx = this._flashCanvas.getContext('2d');
    this._dofCache = new Map();
    this._vfxTintCache = new Map();
  }

  setBiome(key) {
    this.biome = BIOMES[key] ? key : 'swamp';
  }

  triggerHitStop(sec = 0.055) {
    this.hitStop = Math.max(this.hitStop, sec);
  }

  triggerSlowMo(dur = 0.68, scale = 0.24) {
    this.slowMoTimer = Math.max(this.slowMoTimer, dur);
    this.slowMoScale = scale;
  }

  getTimeScale(rawDt) {
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      return this.slowMoScale;
    }
    return 1;
  }

  triggerShake(amp = 7, dur = 0.22) {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  triggerFlash(color = '#fff2c4', alpha = 0.42) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnSlash(x, y, color = '#fff2bc', flipY = false) {
    this.slashes.push({ x, y, color, flipY, life: 0, maxLife: 0.22 });
    this.spawnDiamondSparks(x + 28, y, color, 6, 0.85);
  }

  spawnParryFlare(x, y, scale = 1.0) {
    this.parryFlares.push({ x, y, scale, life: 0, maxLife: 0.36, rot: (Math.random() - 0.5) * 0.28 });
  }

  spawnDiamondSparks(x, y, color = '#ffe89c', count = 10, speedMul = 1) {
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = (110 + Math.random() * 195) * speedMul;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 4 + Math.random() * 4,
        color,
        shape: 'diamond',
        gravity: 120,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.22,
      });
    }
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

  spawnDust(x, y, count = 5, speedMul = 1) {
    const cfg = BIOMES[this.biome] || BIOMES.swamp;
    const color = cfg.dustColor || 'rgba(235, 230, 208, 0.72)';
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - Math.random() * 5,
        vx: -(45 + Math.random() * 85) * speedMul,
        vy: -(18 + Math.random() * 44) * speedMul,
        r: 2.8 + Math.random() * 3.8,
        color,
        gravity: 42,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.2,
      });
    }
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

  getTintedVfx(cacheKey, img, topColor, midColor, baseColor) {
    if (this._vfxTintCache.has(cacheKey)) return this._vfxTintCache.get(cacheKey);
    const iw = img ? (img.naturalWidth || img.width || 0) : 0;
    const ih = img ? (img.naturalHeight || img.height || 0) : 0;
    if (!iw || !ih) return null;

    const w = 256;
    const h = Math.max(64, Math.round(w * (ih / iw)));
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const c = off.getContext('2d');
    c.drawImage(img, 0, 0, w, h);

    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = 0.78;
    const grad = c.createLinearGradient(0, 0, w * 0.85, h);
    grad.addColorStop(0, topColor);
    grad.addColorStop(0.5, midColor);
    grad.addColorStop(1, baseColor);
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    c.restore();

    this._vfxTintCache.set(cacheKey, off);
    return off;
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

    const windBoost = this.biome === 'storm' ? 1.85 : 1;
    for (const rb of this.windRibbons) {
      rb.phase += dt * 3.4;
      rb.x -= (rb.speed * windBoost + speed * 0.22) * dt;
      if (rb.x + rb.len < -80) {
        rb.x = 1040 + ((rb.phase * 47) % 180);
      }
    }

    for (let i = this.slashes.length - 1; i >= 0; i -= 1) {
      this.slashes[i].life += dt;
      if (this.slashes[i].life >= this.slashes[i].maxLife) this.slashes.splice(i, 1);
    }
    for (let i = this.parryFlares.length - 1; i >= 0; i -= 1) {
      this.parryFlares[i].life += dt;
      if (this.parryFlares[i].life >= this.parryFlares[i].maxLife) this.parryFlares.splice(i, 1);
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

  _getDepthCanvas(cacheKey, img, opts) {
    const iw = img ? (img.naturalWidth || img.width || 0) : 0;
    const ih = img ? (img.naturalHeight || img.height || 0) : 0;
    if (!iw || !ih) return null;
    if (this._dofCache.has(cacheKey)) return this._dofCache.get(cacheKey);
    const syRatio = opts.syRatio ?? 0;
    const shRatio = opts.shRatio ?? 1;
    const sy = Math.floor(ih * syRatio);
    const sh = Math.max(2, Math.floor(ih * shRatio));
    const pad = opts.overscan || 0;
    const off = document.createElement('canvas');
    off.width = opts.w;
    off.height = opts.h;
    const c = off.getContext('2d');
    c.save();
    if (opts.filter) c.filter = opts.filter;
    c.drawImage(img, 0, sy, iw, sh, -pad, -pad * 0.5, opts.w + pad * 2, opts.h + pad);
    c.restore();
    if (opts.veil) {
      c.fillStyle = opts.veil;
      c.fillRect(0, 0, opts.w, opts.h);
    }
    if (opts.tint) {
      c.save();
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = opts.tint;
      c.fillRect(0, 0, opts.w, opts.h);
      c.restore();
    }
    this._dofCache.set(cacheKey, off);
    return off;
  }

  _drawMirroredScroll(ctx, img, offsetPx, alpha = 1, y = 0, h = 540, syRatio = 0, shRatio = 1) {
    const iw = img ? (img.naturalWidth || img.width || 0) : 0;
    const ih = img ? (img.naturalHeight || img.height || 0) : 0;
    if (!iw || !ih || alpha <= 0) return;
    const sy = Math.floor(ih * syRatio);
    const sh = Math.max(2, Math.floor(ih * shRatio));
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
        ctx.drawImage(img, 0, sy, iw, sh, 0, 0, tileW, h);
      } else {
        ctx.drawImage(img, 0, sy, iw, sh, x, y, tileW, h);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  drawBackdrop(ctx, assets, progress = 0) {
    const cfg = BIOMES[this.biome] || BIOMES.swamp;
    const bgKey = this.biome === 'sanctuary' ? 'bg:forest' : `bg:${this.biome}`;
    const bgImg = assets.get(bgKey);

    // Plane 1 (Far Horizon, 0.16x scroll): Soft optical blur + lowered contrast + aerial veil
    const farCanvas = this._getDepthCanvas(`far:${this.biome}`, bgImg, {
      w: 960,
      h: GROUND_Y + 8,
      syRatio: 0,
      shRatio: cfg.groundCropY,
      filter: 'blur(2.4px) saturate(0.84) contrast(0.92)',
      overscan: 10,
      veil: cfg.farVeil,
    });
    if (farCanvas) {
      this._drawMirroredScroll(ctx, farCanvas, this.scrollDist * 0.16, 1, 0, GROUND_Y + 8);
    } else {
      this._drawMirroredScroll(ctx, bgImg, this.scrollDist * 0.16, 1, 0, GROUND_Y + 8, 0, cfg.groundCropY);
    }

    // Aerial perspective mist separating far sky/horizon from midground plane
    ctx.save();
    const haze = ctx.createLinearGradient(0, 240, 0, GROUND_Y);
    haze.addColorStop(0, cfg.hazeTop);
    haze.addColorStop(1, cfg.hazeBottom);
    ctx.fillStyle = haze;
    ctx.fillRect(0, 240, 960, GROUND_Y - 240);
    ctx.restore();

    // Plane 2 (Midground Parallax, 0.46x scroll): Subtle soft-focus + ambient ink softening
    const paraImg = this.biome === 'sanctuary' ? assets.get('bg:foliage') : assets.get(`para:${this.biome}`);
    const midCanvas = this._getDepthCanvas(`mid:${this.biome}`, paraImg, {
      w: 960,
      h: 240,
      syRatio: 0,
      shRatio: 1,
      filter: 'blur(1.15px) saturate(0.9) contrast(0.94)',
      overscan: 4,
      tint: cfg.midTint,
    });
    if (midCanvas) {
      this._drawMirroredScroll(ctx, midCanvas, this.scrollDist * 0.46, 0.84, GROUND_Y - 224, 234);
    } else if (paraImg && paraImg.naturalWidth > 0) {
      this._drawMirroredScroll(ctx, paraImg, this.scrollDist * 0.46, 0.84, GROUND_Y - 224, 234);
    }

    // Low ground-level mist veil seating midground softly behind razor-sharp Plane 3
    ctx.save();
    ctx.globalAlpha = 0.7;
    const lowMist = ctx.createLinearGradient(0, GROUND_Y - 58, 0, GROUND_Y + 4);
    lowMist.addColorStop(0, 'rgba(255, 255, 255, 0)');
    lowMist.addColorStop(1, cfg.hazeBottom);
    ctx.fillStyle = lowMist;
    ctx.fillRect(0, GROUND_Y - 58, 960, 62);
    ctx.restore();

    // Volumetric Tyndall god rays & delicate wind breeze lines
    this._drawGodRaysAndBreeze(ctx, cfg, progress);

    // Distant golden destination sanctuary beacon glow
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

  _drawGodRaysAndBreeze(ctx, cfg, progress) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rayScroll = this.scrollDist * 0.38;
    for (let r = 0; r < 4; r += 1) {
      const span = 1280;
      const rx = ((r * 320 - rayScroll) % span + span) % span - 140;
      const pulse = 0.65 + Math.sin(this.time * 1.1 + r * 1.6) * 0.35;
      const rayGrad = ctx.createLinearGradient(rx + 95, 0, rx - 30, GROUND_Y);
      rayGrad.addColorStop(0, cfg.rayColor);
      rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.globalAlpha = pulse * (this.biome === 'storm' ? 0.55 + progress * 0.45 : 0.85);
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx + 68, 0);
      ctx.lineTo(rx + 148, 0);
      ctx.lineTo(rx + 18, GROUND_Y);
      ctx.lineTo(rx - 74, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }

    if (this.biome === 'storm' && progress > 0.15) {
      const dawn = Math.min(1, progress);
      const skyDawn = ctx.createLinearGradient(0, 0, 0, 260);
      skyDawn.addColorStop(0, `rgba(255, 224, 148, ${0.14 * dawn})`);
      skyDawn.addColorStop(1, 'rgba(255, 224, 148, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = skyDawn;
      ctx.fillRect(0, 0, 960, 260);
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = cfg.windColor;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    for (const rb of this.windRibbons) {
      const yMid = rb.y + Math.sin(rb.phase) * rb.amp;
      ctx.beginPath();
      ctx.moveTo(rb.x, rb.y);
      ctx.quadraticCurveTo(rb.x + rb.len * 0.38, yMid - rb.amp, rb.x + rb.len * 0.72, yMid + rb.amp * 0.65);
      ctx.quadraticCurveTo(rb.x + rb.len * 0.9, yMid - rb.amp * 0.5, rb.x + rb.len, rb.y - 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGroundTrack(ctx, gaps = [], pools = [], assets = null, runnerX = -999) {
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
    // Biome-specific illustrated & animated chasms (swamp bog, crimson lava, chalk abyss, amber syrup, helix void, storm crevasse)
    for (const g of sortedGaps) {
      this._drawBiomeGap(ctx, g, cfg, assets);
    }

    // Solid hand-painted walkway masonry/snow/amber/runic ground scrolling at 1.0x
    const bgKey = this.biome === 'sanctuary' ? 'bg:forest' : `bg:${this.biome}`;
    const roadImg = assets ? assets.get(bgKey) : null;
    for (const [x1, x2] of segs) {
      const w = x2 - x1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x1, GROUND_Y, w, 540 - GROUND_Y);
      ctx.clip();

      const grad = ctx.createLinearGradient(0, GROUND_Y, 0, 540);
      grad.addColorStop(0, cfg.top);
      grad.addColorStop(0.22, cfg.mid);
      grad.addColorStop(1, cfg.bottom);
      ctx.fillStyle = grad;
      ctx.fillRect(x1, GROUND_Y, w, 540 - GROUND_Y);

      if (roadImg && roadImg.naturalWidth > 0) {
        this._drawMirroredScroll(ctx, roadImg, this.scrollDist, 1, GROUND_Y, 540 - GROUND_Y, cfg.groundCropY, 1 - cfg.groundCropY);
      }

      // Delicate sunlit rim & underside contact shadow so Ahe's feet anchor crisply
      ctx.fillStyle = cfg.edge;
      ctx.globalAlpha = 0.52;
      ctx.fillRect(x1, GROUND_Y, w, 2.5);
      ctx.globalAlpha = 1;
      const topShade = ctx.createLinearGradient(0, GROUND_Y + 2, 0, GROUND_Y + 12);
      topShade.addColorStop(0, 'rgba(8, 6, 8, 0.24)');
      topShade.addColorStop(1, 'rgba(8, 6, 8, 0)');
      ctx.fillStyle = topShade;
      ctx.fillRect(x1, GROUND_Y + 2, w, 10);
      ctx.restore();
    }

    // Broken stone ledge bevels & underside shadows at gap brinks
    for (const g of sortedGaps) {
      const brinks = [
        { x: g.x, dir: 1 },
        { x: g.x + g.w, dir: -1 },
      ];
      for (const { x, dir } of brinks) {
        if (x < -12 || x > 972) continue;
        // Underside chasm shadow
        const shGrad = ctx.createLinearGradient(x, GROUND_Y, x + dir * 24, GROUND_Y);
        shGrad.addColorStop(0, 'rgba(6, 5, 8, 0.72)');
        shGrad.addColorStop(1, 'rgba(6, 5, 8, 0)');
        ctx.fillStyle = shGrad;
        ctx.fillRect(dir > 0 ? x : x - 24, GROUND_Y, 24, 540 - GROUND_Y);

        // Chiseled broken stone lip
        ctx.fillStyle = cfg.mid;
        ctx.strokeStyle = 'rgba(18, 14, 12, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - dir * 10, GROUND_Y);
        ctx.lineTo(x + dir * 4, GROUND_Y + 4);
        ctx.lineTo(x - dir * 3, GROUND_Y + 18);
        ctx.lineTo(x + dir * 2, GROUND_Y + 34);
        ctx.lineTo(x - dir * 6, 540);
        ctx.lineTo(x - dir * 10, 540);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cfg.edge;
        ctx.beginPath();
        ctx.roundRect(dir > 0 ? x - 12 : x - 2, GROUND_Y - 1, 14, 7, 2);
        ctx.fill();
      }
      this._drawGapLedgeDetails(ctx, g);
    }

    // Biome-themed ground traps & hazards
    const crimsonTrapImg = this.biome === 'crimson' && assets ? assets.get('sprite:prop_crimson_trap') : null;
    for (const p of pools) {
      const cx = p.x + p.w * 0.5;
      ctx.save();
      if (crimsonTrapImg && crimsonTrapImg.naturalWidth > 0) {
        // Hand-painted crimson crystal floor spikes anchored flush on the bridge
        const glow = ctx.createRadialGradient(cx, GROUND_Y + 2, 6, cx, GROUND_Y + 2, p.w * 0.65);
        glow.addColorStop(0, 'rgba(255, 76, 92, 0.48)');
        glow.addColorStop(1, 'rgba(255, 76, 92, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(cx, GROUND_Y + 2, p.w * 0.65, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        const dw = p.w + 10;
        const dh = Math.min(64, dw * (crimsonTrapImg.naturalHeight / crimsonTrapImg.naturalWidth));
        ctx.drawImage(crimsonTrapImg, cx - dw * 0.5, GROUND_Y - dh + 14, dw, dh);

        for (let b = 0; b < 3; b += 1) {
          const bp = (this.time * 1.9 + b * 0.37 + p.seed) % 1;
          const bx = cx + Math.sin(b * 2.5 + p.seed) * (p.w * 0.34);
          const by = GROUND_Y - 12 - bp * 38;
          ctx.globalAlpha = 1 - bp;
          ctx.fillStyle = b === 1 ? '#ffe6a3' : '#ff6874';
          ctx.beginPath();
          ctx.arc(bx, by, 2.2 + (1 - bp) * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Organic layered swamp / biome mire crater
        ctx.fillStyle = 'rgba(14, 24, 16, 0.86)';
        ctx.strokeStyle = 'rgba(22, 34, 18, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, GROUND_Y + 6, p.w * 0.54, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const pGrad = ctx.createRadialGradient(cx, GROUND_Y + 4, 4, cx, GROUND_Y + 5, p.w * 0.48);
        pGrad.addColorStop(0, cfg.poolBright);
        pGrad.addColorStop(0.6, cfg.poolMid);
        pGrad.addColorStop(1, cfg.poolDark);
        ctx.fillStyle = pGrad;
        ctx.shadowColor = cfg.poolMid;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(cx, GROUND_Y + 5, p.w * 0.47, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Undulating acid slime ripple ring
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(228, 255, 146, 0.55)';
        ctx.lineWidth = 1.5;
        const ripR = 0.24 + ((this.time * 0.65 + p.seed) % 0.2);
        ctx.beginPath();
        ctx.ellipse(cx, GROUND_Y + 4.5, p.w * ripR, 4, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rising translucent spore bubbles
        for (let b = 0; b < 4; b += 1) {
          const bp = (this.time * 1.5 + b * 0.28 + p.seed) % 1;
          const bx = cx + Math.sin(b * 2.4 + p.seed) * (p.w * 0.34);
          const by = GROUND_Y + 2 - bp * 28;
          ctx.globalAlpha = (1 - bp) * 0.9;
          ctx.fillStyle = b % 2 === 0 ? cfg.poolBright : cfg.poolBubble;
          ctx.beginPath();
          ctx.arc(bx, by, 2.8 + (1 - bp) * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    ctx.restore();
  }

  _drawBiomeGap(ctx, g, cfg, assets) {
    const x = g.x;
    const w = g.w;
    const topY = GROUND_Y - 2;
    const pitH = 540 - topY + 2;
    const gapKey = `gap:${this.biome}`;
    const gapImg = assets ? assets.get(gapKey) : null;
    const t = this.time;
    const cx = x + w * 0.5;

    // 1. Clipped chasm interior: hand-painted biome texture + recessed depth + animated fluid/fog
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, topY, w, pitH);
    ctx.clip();

    const baseGrad = ctx.createLinearGradient(0, topY, 0, 540);
    baseGrad.addColorStop(0, cfg.gapTop);
    baseGrad.addColorStop(1, cfg.gapBottom);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, topY, w, pitH);

    if (gapImg && gapImg.naturalWidth > 0) {
      const iw = gapImg.naturalWidth;
      const ih = gapImg.naturalHeight;
      if (w <= 260) {
        const targetRatio = w / pitH;
        const srcRatio = iw / ih;
        let sx = 0;
        let sy = 0;
        let sw = iw;
        let sh = ih;
        if (targetRatio > srcRatio) {
          sh = iw / targetRatio;
          sy = (ih - sh) * 0.42;
        } else {
          sw = ih * targetRatio;
          sx = (iw - sw) * 0.5;
        }
        ctx.drawImage(gapImg, sx, sy, sw, sh, x, topY, w, pitH);
      } else {
        const hw = w * 0.5;
        const targetRatio = hw / pitH;
        const srcRatio = iw / ih;
        let sx = 0;
        let sy = 0;
        let sw = iw;
        let sh = ih;
        if (targetRatio > srcRatio) {
          sh = iw / targetRatio;
          sy = (ih - sh) * 0.42;
        } else {
          sw = ih * targetRatio;
          sx = (iw - sw) * 0.5;
        }
        ctx.drawImage(gapImg, sx, sy, sw, sh, x, topY, hw + 1, pitH);
        ctx.save();
        ctx.translate(x + w, topY);
        ctx.scale(-1, 1);
        ctx.drawImage(gapImg, sx, sy, sw, sh, 0, 0, hw + 1, pitH);
        ctx.restore();
      }
    }

    // Subtle rim depth shadow beneath the broken walkway without burying the chasm art
    const recess = ctx.createLinearGradient(0, topY, 0, topY + 14);
    recess.addColorStop(0, 'rgba(6, 8, 10, 0.45)');
    recess.addColorStop(1, 'rgba(6, 8, 10, 0)');
    ctx.fillStyle = recess;
    ctx.fillRect(x, topY, w, 14);

    // Subtle side wall vignette inside the chasm
    const leftSh = ctx.createLinearGradient(x, topY, x + 10, topY);
    leftSh.addColorStop(0, 'rgba(8, 6, 8, 0.34)');
    leftSh.addColorStop(1, 'rgba(8, 6, 8, 0)');
    ctx.fillStyle = leftSh;
    ctx.fillRect(x, topY, 10, pitH);
    const rightSh = ctx.createLinearGradient(x + w, topY, x + w - 10, topY);
    rightSh.addColorStop(0, 'rgba(8, 6, 8, 0.34)');
    rightSh.addColorStop(1, 'rgba(8, 6, 8, 0)');
    ctx.fillStyle = rightSh;
    ctx.fillRect(x + w - 10, topY, 10, pitH);

    // Non-obscuring animated surface highlights & particles per biome
    if (this.biome === 'crimson') {
      const surfY = GROUND_Y + 26;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 110, 42, ${0.14 + Math.sin(t * 5) * 0.06})`;
      ctx.fillRect(x, topY, w, pitH);
      ctx.restore();

      ctx.strokeStyle = '#ffe582';
      ctx.shadowColor = '#ff5a28';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let px = x; px <= x + w + 12; px += 12) {
        const wy = surfY + Math.sin(t * 5.2 + px * 0.05) * 3.2 + Math.cos(t * 3.1 - px * 0.03) * 1.8;
        if (px === x) ctx.moveTo(px, wy);
        else ctx.lineTo(Math.min(x + w, px), wy);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (this.biome === 'swamp') {
      const surfY = GROUND_Y + 24;
      ctx.strokeStyle = 'rgba(218, 255, 148, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let px = x; px <= x + w + 12; px += 12) {
        const wy = surfY + Math.sin(t * 4.4 + px * 0.055) * 2.8;
        if (px === x) ctx.moveTo(px, wy);
        else ctx.lineTo(Math.min(x + w, px), wy);
      }
      ctx.stroke();

      // Bursting translucent poison bubbles
      for (let b = 0; b < 4; b += 1) {
        const bp = (t * 0.95 + b * 0.27) % 1;
        const bx = x + 18 + (((b + 0.4) * (w - 36)) / 4);
        const by = surfY + 18 - bp * 28;
        ctx.globalAlpha = 1 - bp;
        ctx.fillStyle = '#c8ff78';
        ctx.strokeStyle = '#2d4e20';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, by, 3 + (1 - bp) * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (this.biome === 'chalk') {
      // Delicate thin drifting canyon mist wisps & falling dust pebbles
      for (let m = 0; m < 2; m += 1) {
        const my = GROUND_Y + 34 + m * 28 + Math.sin(t * 1.8 + m) * 4;
        const mistGrad = ctx.createLinearGradient(x, my - 10, x, my + 10);
        mistGrad.addColorStop(0, 'rgba(244, 238, 222, 0)');
        mistGrad.addColorStop(0.5, `rgba(244, 238, 222, ${0.18 - m * 0.04})`);
        mistGrad.addColorStop(1, 'rgba(244, 238, 222, 0)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(x, my - 10, w, 20);
      }
      for (let d = 0; d < 4; d += 1) {
        const dp = (t * 0.7 + d * 0.31) % 1;
        const dx = x + 12 + ((d * 47) % Math.max(20, w - 24));
        const dy = GROUND_Y + 6 + dp * 96;
        ctx.globalAlpha = 0.65 * (1 - dp);
        ctx.fillStyle = '#ede0c4';
        ctx.fillRect(dx, dy, 3, 3);
      }
      ctx.globalAlpha = 1;
    } else if (this.biome === 'amber') {
      const surfY = GROUND_Y + 23;
      ctx.strokeStyle = 'rgba(255, 244, 186, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let px = x; px <= x + w + 12; px += 12) {
        const wy = surfY + Math.sin(t * 2.6 + px * 0.04) * 2.8;
        if (px === x) ctx.moveTo(px, wy);
        else ctx.lineTo(Math.min(x + w, px), wy);
      }
      ctx.stroke();
    } else if (this.biome === 'helix') {
      // Twinkling 4-point starlight glints
      for (let s = 0; s < 5; s += 1) {
        const sx = x + 16 + (((s + 0.5) * (w - 32)) / 5);
        const sy = GROUND_Y + 24 + ((s * 29) % 66);
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 3.2 + s * 1.7));
        const r = 4 * tw + 2;
        ctx.globalAlpha = 0.85 * tw;
        ctx.fillStyle = s % 2 === 0 ? '#a8f4ff' : '#ead4ff';
        ctx.beginPath();
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx + r * 0.28, sy - r * 0.28);
        ctx.lineTo(sx + r, sy);
        ctx.lineTo(sx + r * 0.28, sy + r * 0.28);
        ctx.lineTo(sx, sy + r);
        ctx.lineTo(sx - r * 0.28, sy + r * 0.28);
        ctx.lineTo(sx - r, sy);
        ctx.lineTo(sx - r * 0.28, sy - r * 0.28);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (this.biome === 'storm') {
      // Brisk gusting white snow/frost particles streaming diagonally upward out of the crevasse
      for (let f = 0; f < 7; f += 1) {
        const fp = (t * 1.55 + f * 0.21) % 1;
        const fx = x + w - fp * (w * 0.82) - ((f * 23) % 24);
        const fy = GROUND_Y + 95 - fp * 95;
        ctx.globalAlpha = (1 - fp) * 0.72;
        ctx.fillStyle = '#edf6ff';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // 2. Atmospheric emission rising slightly above GROUND_Y (heat glow, sparks, swamp mist, astral motes)
    ctx.save();
    if (this.biome === 'crimson') {
      const upGlow = ctx.createLinearGradient(0, GROUND_Y - 34, 0, GROUND_Y + 4);
      upGlow.addColorStop(0, 'rgba(255, 92, 48, 0)');
      upGlow.addColorStop(1, `rgba(255, 108, 52, ${0.28 + Math.sin(t * 6) * 0.08})`);
      ctx.fillStyle = upGlow;
      ctx.fillRect(x + 2, GROUND_Y - 34, Math.max(0, w - 4), 38);

      const sparkCount = Math.max(3, Math.floor(w / 34));
      for (let k = 0; k < sparkCount; k += 1) {
        const sp = (t * 1.15 + k * 0.31) % 1;
        const sx = x + 12 + (((k + 0.5) * (w - 24)) / sparkCount) + Math.sin(t * 5 + k) * 6;
        const sy = GROUND_Y + 8 - sp * 46;
        ctx.globalAlpha = (1 - sp) * 0.92;
        ctx.fillStyle = k % 2 === 0 ? '#ffe582' : '#ff7242';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2 + (1 - sp) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.biome === 'swamp') {
      const mistUp = ctx.createLinearGradient(0, GROUND_Y - 22, 0, GROUND_Y + 4);
      mistUp.addColorStop(0, 'rgba(166, 236, 92, 0)');
      mistUp.addColorStop(1, 'rgba(154, 224, 88, 0.22)');
      ctx.fillStyle = mistUp;
      ctx.fillRect(x + 2, GROUND_Y - 22, Math.max(0, w - 4), 26);

      for (let k = 0; k < 3; k += 1) {
        const sp = (t * 0.85 + k * 0.37) % 1;
        const sx = x + 16 + (((k + 0.4) * (w - 32)) / 3);
        const sy = GROUND_Y + 4 - sp * 28;
        ctx.globalAlpha = (1 - sp) * 0.78;
        ctx.fillStyle = '#c8ff82';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.biome === 'amber') {
      const warmUp = ctx.createLinearGradient(0, GROUND_Y - 22, 0, GROUND_Y + 4);
      warmUp.addColorStop(0, 'rgba(255, 212, 92, 0)');
      warmUp.addColorStop(1, 'rgba(255, 208, 86, 0.24)');
      ctx.fillStyle = warmUp;
      ctx.fillRect(x + 2, GROUND_Y - 22, Math.max(0, w - 4), 26);
    } else if (this.biome === 'helix') {
      for (let k = 0; k < 3; k += 1) {
        const sp = (t * 0.75 + k * 0.34) % 1;
        const sx = x + 16 + (((k + 0.5) * (w - 32)) / 3) + Math.sin(t * 3 + k) * 5;
        const sy = GROUND_Y + 4 - sp * 34;
        ctx.globalAlpha = (1 - sp) * 0.8;
        ctx.fillStyle = k % 2 === 0 ? '#a8f4ff' : '#d8b6ff';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawGapLedgeDetails(ctx, g) {
    const brinks = [
      { x: g.x, dir: 1 },
      { x: g.x + g.w, dir: -1 },
    ];
    ctx.save();
    for (const { x, dir } of brinks) {
      if (x < -16 || x > 976) continue;
      if (this.biome === 'swamp') {
        // Hanging moss clumps & dangling swamp vines over each gap brink
        ctx.fillStyle = '#6da844';
        ctx.strokeStyle = '#1c2b18';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(x - dir * 2, GROUND_Y + 3, 9, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#4e8432';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x - dir * 1, GROUND_Y + 5);
        ctx.quadraticCurveTo(x + dir * 4, GROUND_Y + 18, x - dir * 2, GROUND_Y + 28);
        ctx.stroke();
      } else if (this.biome === 'crimson') {
        // Glowing red-hot scorched crack vein along broken stone edge
        ctx.strokeStyle = '#ff7e48';
        ctx.shadowColor = '#ff4428';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - dir * 4, GROUND_Y + 1);
        ctx.lineTo(x + dir * 2, GROUND_Y + 12);
        ctx.lineTo(x - dir * 3, GROUND_Y + 26);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (this.biome === 'amber') {
        // Thick glossy dripping golden honey tendrils
        ctx.fillStyle = '#f8b938';
        ctx.strokeStyle = '#753d08';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x - dir * 6, GROUND_Y + 2);
        ctx.quadraticCurveTo(x + dir * 2, GROUND_Y + 24, x - dir * 1, GROUND_Y + 26);
        ctx.quadraticCurveTo(x - dir * 4, GROUND_Y + 14, x + dir * 3, GROUND_Y + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (this.biome === 'helix') {
        // Glowing lavender-cyan crystal rim along broken stone brink
        ctx.strokeStyle = '#c8b8ff';
        ctx.shadowColor = '#8ee6ff';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - dir * 10, GROUND_Y + 1);
        ctx.lineTo(x + dir * 3, GROUND_Y + 2);
        ctx.lineTo(x - dir * 2, GROUND_Y + 16);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (this.biome === 'storm') {
        // Snow cap overhang & sharp translucent ice-blue icicles
        ctx.fillStyle = '#e8f4ff';
        ctx.beginPath();
        ctx.ellipse(x - dir * 3, GROUND_Y + 1, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#9fd2fa';
        ctx.strokeStyle = '#2d4b6e';
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 2; k += 1) {
          const ix = x - dir * (2 + k * 6);
          const ih = 18 - k * 5;
          ctx.beginPath();
          ctx.moveTo(ix - 3, GROUND_Y + 4);
          ctx.lineTo(ix + 3, GROUND_Y + 4);
          ctx.lineTo(ix, GROUND_Y + 4 + ih);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (this.biome === 'chalk') {
        // Weathered sunlit limestone rim highlight
        ctx.strokeStyle = '#fff5dc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - dir * 10, GROUND_Y + 1);
        ctx.lineTo(x + dir * 4, GROUND_Y + 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawForeground(ctx, assets, runner = null) {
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

    // Plane 4 (Foreground Close-Lens Bokeh, 1.28x scroll): Darkened + shallow-DoF blurred framing
    const isFoliage = this.biome === 'swamp' || this.biome === 'sanctuary';
    const fgSrcImg = isFoliage ? assets.get('bg:foliage') : assets.get(`para:${this.biome}`);
    const fgCanvas = this._getDepthCanvas(`fg:${this.biome}`, fgSrcImg, {
      w: 960,
      h: 110,
      syRatio: isFoliage ? 0.35 : 0.52,
      shRatio: isFoliage ? 0.65 : 0.48,
      filter: 'blur(2.8px) brightness(0.58) saturate(0.88)',
      overscan: 6,
      tint: cfg.fgTint,
    });
    if (fgCanvas) {
      this._drawMirroredScroll(ctx, fgCanvas, this.scrollDist * 1.28, isFoliage ? 0.68 : 0.56, 466, 78);
    }

    if (runner && runner.hearts > 0 && runner.hearts <= 2) {
      ctx.save();
      const pulse = 0.14 + (Math.sin(this.time * 5.5) + 1) * 0.06;
      const vig = ctx.createRadialGradient(480, 270, 210, 480, 270, 560);
      vig.addColorStop(0, 'rgba(215, 36, 48, 0)');
      vig.addColorStop(1, `rgba(215, 36, 48, ${pulse})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, 960, 540);
      ctx.restore();
    }

    ctx.save();
    // Hand-painted Watercolor Crescent Sword Slashes (alternating arc tilt)
    const slashImg = assets.get('vfx:slash');
    for (const s of this.slashes) {
      const p = s.life / s.maxLife;
      const alpha = p < 0.18 ? 0.65 + (p / 0.18) * 0.35 : Math.max(0, 1 - (p - 0.18) / 0.82);
      const scaleVal = 0.86 + p * 0.26;
      const dirSign = s.flipY ? 1 : -1;
      const rot = dirSign * (-0.34 + p * 0.62);
      ctx.save();
      ctx.translate(s.x + 14, s.y);
      ctx.rotate(rot);
      ctx.scale(scaleVal, (s.flipY ? -1 : 1) * scaleVal);
      if (slashImg && slashImg.naturalWidth > 0) {
        const size = 168;
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = alpha * 0.96;
        ctx.drawImage(slashImg, -size * 0.5, -size * 0.5, size, size);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.52;
        ctx.drawImage(slashImg, -size * 0.5, -size * 0.5, size, size);
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(8, 0, 62 + p * 12, -1.0, 1.0, false);
        ctx.arc(0, 0, 52 + p * 10, 1.0, -1.0, true);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Zelda-inspired Hand-Painted Perfect Parry Starburst Impact Flares
    const starImg = assets.get('vfx:parry_star');
    for (const f of this.parryFlares) {
      const p = f.life / f.maxLife;
      const ease = 1 - Math.pow(1 - p, 3);
      const scaleVal = (0.42 + ease * 0.96) * f.scale;
      const size = 210 * scaleVal;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot + p * 0.22);
      if (starImg && starImg.naturalWidth > 0) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = (1 - p) * 0.94;
        ctx.drawImage(starImg, -size * 0.5, -size * 0.5, size, size);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.pow(1 - p, 1.8) * 0.72;
        ctx.drawImage(starImg, -size * 0.5, -size * 0.5, size, size);
      }
      ctx.restore();
    }

    // Refined Double-Ring Storybook Shockwaves with Cardinal Diamond Stars
    for (const r of this.rings) {
      const p = r.life / r.maxLife;
      const rad = r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - p, 3));
      const fade = 1 - p;
      ctx.save();
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = r.color;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 10;
      ctx.lineWidth = Math.max(1.2, r.lineWidth * fade * 0.65);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = fade * 0.45;
      ctx.lineWidth = Math.max(0.8, r.lineWidth * fade * 0.35);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad * 0.88, 0, Math.PI * 2);
      ctx.stroke();

      // 4 crisp diamond glints at cardinal points of the ring
      ctx.fillStyle = '#fff8dc';
      ctx.globalAlpha = fade * 0.9;
      const starR = Math.max(2.2, (r.lineWidth * 1.15) * fade);
      for (let k = 0; k < 4; k += 1) {
        const ang = (Math.PI * 0.5) * k;
        const sx = r.x + Math.cos(ang) * rad;
        const sy = r.y + Math.sin(ang) * rad;
        ctx.beginPath();
        ctx.moveTo(sx, sy - starR * 1.4);
        ctx.lineTo(sx + starR * 0.45, sy - starR * 0.45);
        ctx.lineTo(sx + starR * 1.4, sy);
        ctx.lineTo(sx + starR * 0.45, sy + starR * 0.45);
        ctx.lineTo(sx, sy + starR * 1.4);
        ctx.lineTo(sx - starR * 0.45, sy + starR * 0.45);
        ctx.lineTo(sx - starR * 1.4, sy);
        ctx.lineTo(sx - starR * 0.45, sy - starR * 0.45);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    for (const pt of this.particles) {
      const t = 1 - pt.life / pt.maxLife;
      ctx.globalAlpha = t;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'diamond') {
        const sr = pt.r * t;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(Math.atan2(pt.vy, pt.vx) + 0.4);
        ctx.beginPath();
        ctx.moveTo(0, -sr * 1.35);
        ctx.lineTo(sr * 0.4, 0);
        ctx.lineTo(0, sr * 1.35);
        ctx.lineTo(-sr * 0.4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * t, 0, Math.PI * 2);
        ctx.fill();
      }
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
