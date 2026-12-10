/**
 * Multi-Frame Animated Side-View Runner: Ahe (小琳, facing RIGHT →)
 * Cycles ahe_run_0..3, ahe_jump, ahe_shield, and ahe_slash cleanly.
 */

import { GROUND_Y } from './world.js?v=37';

const GRAVITY = 1980;
const JUMP_VY = -675;
const DOUBLE_JUMP_VY = -605;
const PARRY_WINDOW = 0.21;
const SLASH_DURATION = 0.24;

export class Runner {
  constructor() {
    this.reset();
  }

  reset() {
    this.baseX = 185;
    this.x = this.baseX;
    this.y = GROUND_Y;
    this.vy = 0;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.maxJumps = 2;

    this.maxHearts = 5;
    this.hearts = 5;
    this.invulnTimer = 0;
    this.slashTimer = 0;
    this.parryTimer = 0;
    this.shieldHeld = false;
    this.shieldCooldown = 0;
    this.stickyTimer = 0;
    this.warmth = 0;
    this.burstTimer = 0;
    this.boostTimer = 0;
    this.lowGravTimer = 0;
    this.rescueUsed = false;

    this.scaleX = 1;
    this.scaleY = 1;
    this.runClock = 0;
    this.trail = [];
    this.afterimages = [];
    this.afterimageTimer = 0;
    this.dustTimer = 0;
    this.burstSparkTimer = 0;
    this.slashParity = 0;
    this.swordEnabled = true;

    this.coins = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.perfectParries = 0;
    this.rootsCleared = 0;
    this.hitsTaken = 0;
  }

  applySticky(duration = 1.15, world = null) {
    if (this.isBursting) return;
    if (this.stickyTimer <= 0 && world) {
      world.spawnCallout(this.x, this.y - 118, '糖浆黏脚!', '#ffd46e', 0.9);
      world.spawnBurst(this.x, this.y - 8, '#f5b53d', 8, 0.7);
    }
    this.stickyTimer = Math.max(this.stickyTimer, duration);
  }

  get isBursting() {
    return this.burstTimer > 0;
  }

  get isBoosting() {
    return this.boostTimer > 0;
  }

  get isLowGrav() {
    return this.lowGravTimer > 0;
  }

  addWarmth(amount, audio, world, allowBurst = true) {
    if (this.burstTimer > 0 || !allowBurst) return;
    this.warmth = Math.min(100, this.warmth + amount);
    if (this.warmth >= 100) {
      this.warmth = 0;
      this.burstTimer = 4.0;
      this.invulnTimer = Math.max(this.invulnTimer, 4.0);
      this.addScore(250, false);
      if (audio) {
        audio.playGoldenWave();
      }
      if (world) {
        world.triggerFlash('#fff1b8', 0.38);
        world.spawnRing(this.x, this.y - 60, '#ffe896', 180, 6);
        world.spawnBurst(this.x, this.y - 60, '#ffe68c', 26, 1.2);
        world.spawnCallout(this.x + 20, this.y - 140, '✦ 暖光护盾 · 限时无敌！', '#fff0a6', 1.2);
      }
    }
  }

  triggerBoost(duration = 1.45, audio = null, world = null) {
    this.boostTimer = Math.max(this.boostTimer, duration);
    if (audio) audio.playBoost();
    if (world) {
      world.spawnRing(this.x, this.y - 40, '#ff8d7a', 95, 4);
      world.spawnBurst(this.x, this.y - 16, '#ff9884', 14, 1.1);
      world.spawnCallout(this.x + 10, this.y - 125, '赤流加速!', '#ffaa96', 1.05);
    }
  }

  triggerBounce(vy = -835, audio = null, world = null) {
    this.stickyTimer = 0;
    this.vy = vy;
    this.onGround = false;
    this.jumpsUsed = 0;
    this.scaleX = 0.78;
    this.scaleY = 1.28;
    if (audio) audio.playBounce();
    if (world) {
      world.spawnRing(this.x, this.y - 10, '#ffe48c', 92, 4);
      world.spawnBurst(this.x, this.y - 8, '#ffd46e', 16, 1.1);
      world.spawnCallout(this.x + 8, this.y - 124, '蜜泡弹射!', '#ffe99c', 1.05);
    }
  }

  triggerLowGrav(duration = 3.2, audio = null, world = null) {
    this.lowGravTimer = Math.max(this.lowGravTimer, duration);
    this.jumpsUsed = 0;
    this.vy = Math.min(this.vy, -360);
    if (audio) audio.playLowGrav();
    if (world) {
      world.spawnRing(this.x, this.y - 54, '#b8a6ff', 105, 4);
      world.spawnBurst(this.x, this.y - 54, '#a8f0ff', 18, 1.1);
      world.spawnCallout(this.x + 12, this.y - 130, '星渊低重力跃迁!', '#d8c4ff', 1.05);
    }
  }

  get isParrying() {
    return this.parryTimer > 0;
  }

  get isGuarding() {
    return this.shieldHeld && this.slashTimer <= 0;
  }

  get isSlashing() {
    return this.slashTimer > 0;
  }

  getSlashBox() {
    if (this.slashTimer <= 0 || !this.swordEnabled) return null;
    return {
      x: this.x + 8,
      y: this.y - 120,
      w: 112,
      h: 118,
    };
  }

  getHurtBox() {
    return {
      x: this.x - 20,
      y: this.y - 98,
      w: 40,
      h: 94,
    };
  }

  addScore(base, comboUp = true) {
    if (comboUp) {
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    }
    const mult = 1 + Math.min(3, Math.floor(this.combo / 5));
    this.score += Math.round(base * mult);
  }

  breakCombo() {
    this.combo = 0;
  }

  applyGuardBreak(cooldown = 0.65) {
    this.shieldCooldown = Math.max(this.shieldCooldown, cooldown);
    this.parryTimer = 0;
    this.shieldHeld = false;
    this.breakCombo();
    this.x = Math.max(132, this.x - 28);
  }

  update(dt, input, audio, world, gaps = [], allowControl = true, speed = 380, platforms = [], windPush = 0) {
    this.runClock += dt * (speed / 360);
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.parryTimer > 0) this.parryTimer = Math.max(0, this.parryTimer - dt);
    if (this.shieldCooldown > 0) this.shieldCooldown = Math.max(0, this.shieldCooldown - dt);
    if (this.slashTimer > 0) this.slashTimer = Math.max(0, this.slashTimer - dt);
    if (this.stickyTimer > 0) this.stickyTimer = Math.max(0, this.stickyTimer - dt);
    if (this.burstTimer > 0) this.burstTimer = Math.max(0, this.burstTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.lowGravTimer > 0) this.lowGravTimer = Math.max(0, this.lowGravTimer - dt);

    if (allowControl) {
      if (input.consumeJump() && this.jumpsUsed < this.maxJumps) {
        const isDouble = this.jumpsUsed === 1;
        const stickyFactor = this.stickyTimer > 0 ? (isDouble ? 0.8 : 0.76) : 1;
        const boostFactor = this.boostTimer > 0 ? 1.07 : 1;
        this.vy = (isDouble ? DOUBLE_JUMP_VY : JUMP_VY) * stickyFactor * boostFactor;
        this.onGround = false;
        this.jumpsUsed += 1;
        this.scaleX = 0.84;
        this.scaleY = 1.2;
        audio.playJump(isDouble);
        if (isDouble) {
          world.spawnRing(this.x, this.y, '#ffe69c', 56, 3.5);
          world.spawnCallout(this.x, this.y - 122, '二段跳', '#ffe8a8', 0.82);
        } else {
          world.spawnDust(this.x, this.y, 6, 1.0);
        }
      }

      if (input.consumeSlash() && this.slashTimer <= 0) {
        this.slashTimer = SLASH_DURATION;
        this.parryTimer = 0;
        this.shieldHeld = false;
        this.scaleX = 1.16;
        this.scaleY = 0.9;
        if (!this.onGround) this.vy = Math.min(this.vy, 35);
        if (this.swordEnabled) {
          audio.playSlashAir();
          this.slashParity += 1;
          world.spawnSlash(this.x + 36, this.y - 62, '#fff2bc', this.slashParity % 2 === 1);
        } else {
          world.spawnSlash(this.x + 36, this.y - 62, 'rgba(205, 224, 250, 0.45)');
          world.spawnCallout(this.x + 42, this.y - 104, '穿雾无效', '#c7d9f6', 0.85);
        }
      }

      if (input.consumeShield() && this.shieldCooldown <= 0) {
        this.parryTimer = PARRY_WINDOW;
        this.shieldCooldown = 0.14;
        this.slashTimer = 0;
      }
      this.shieldHeld = input.shieldHeld;

      if (windPush > 0 && !(this.isGuarding || this.isParrying)) {
        this.x = Math.max(122, this.x - windPush * dt);
      } else {
        this.x += (this.baseX - this.x) * Math.min(1, dt * 3.5);
      }
    } else {
      this.shieldHeld = false;
    }

    const prevY = this.y;
    const grav = this.lowGravTimer > 0 ? GRAVITY * 0.56 : GRAVITY;
    this.vy += grav * dt;
    this.y += this.vy * dt;

    let landedPlatform = false;
    if (this.vy >= 0 && platforms && platforms.length > 0) {
      for (const p of platforms) {
        if (p.dropped) continue;
        if (this.x >= p.x - 10 && this.x <= p.x + p.w + 10 && prevY <= p.y + 12 && this.y >= p.y) {
          if (!this.onGround && this.vy > 180) {
            this.scaleX = 1.14;
            this.scaleY = 0.88;
            audio.playLand();
            world.spawnDust(this.x, p.y, 6, 0.9);
          }
          if (p.style === 'chalk') p.triggered = true;
          this.y = p.y;
          this.vy = 0;
          this.onGround = true;
          this.jumpsUsed = 0;
          landedPlatform = true;
          break;
        }
      }
    }

    const overGap = gaps.some((g) => this.x > g.x + 12 && this.x < g.x + g.w - 12);
    if (!landedPlatform) {
      if (!overGap && this.y >= GROUND_Y && this.y <= GROUND_Y + 34 && this.vy >= 0) {
        if (!this.onGround && this.vy > 180) {
          this.scaleX = 1.18;
          this.scaleY = 0.84;
          audio.playLand();
          world.spawnDust(this.x, GROUND_Y, 6, 0.95);
        }
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.jumpsUsed = 0;
      } else if (overGap && this.y >= GROUND_Y) {
        this.onGround = false;
      } else if (this.y < GROUND_Y - 2) {
        this.onGround = false;
      }
    }

    if (this.y > 515) {
      this.y = GROUND_Y - 12;
      this.vy = -630;
      this.jumpsUsed = 1;
      if (this.invulnTimer <= 0) {
        this.takeDamage(audio, world, '踏空!');
      }
    }

    // Periodic footstep dust puffs while sprinting
    if (this.onGround && allowControl) {
      this.dustTimer += dt;
      const stepPeriod = (this.isBoosting || this.isBursting) ? 0.14 : 0.24;
      if (this.dustTimer >= stepPeriod) {
        this.dustTimer = 0;
        world.spawnDust(this.x - 10, this.y, 2, 0.65);
      }
    } else {
      this.dustTimer = 0;
    }

    // Golden cloak trail
    this.trail.unshift({ x: this.x - 24, y: this.y - 68 });
    for (const pt of this.trail) pt.x -= speed * dt;
    const maxLen = this.isBursting ? 20 : this.isBoosting ? 16 : this.combo >= 8 ? 15 : 8;
    while (this.trail.length > maxLen) this.trail.pop();

    // Heroic golden/crimson sprint & parry afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i -= 1) {
      const a = this.afterimages[i];
      a.life += dt;
      a.x -= speed * dt;
      if (a.life >= a.maxLife) this.afterimages.splice(i, 1);
    }
    if (this.isBursting || this.isBoosting || this.isParrying) {
      this.afterimageTimer += dt;
      if (this.afterimageTimer >= 0.045) {
        this.afterimageTimer = 0;
        if (this.afterimages.length >= 5) this.afterimages.shift();
        this.afterimages.push({
          x: this.x,
          y: this.y,
          key: this._selectSpriteKey(),
          scaleX: this.scaleX,
          scaleY: this.scaleY,
          color: this.isBursting
            ? 'rgba(255, 238, 152, 0.72)'
            : this.isBoosting
              ? 'rgba(255, 138, 118, 0.65)'
              : 'rgba(255, 245, 190, 0.75)',
          life: 0,
          maxLife: 0.22,
        });
      }
    } else {
      this.afterimageTimer = 0;
    }

    if (this.isBursting) {
      this.burstSparkTimer += dt;
      if (this.burstSparkTimer >= 0.14) {
        this.burstSparkTimer = 0;
        world.spawnDiamondSparks(
          this.x + (Math.random() - 0.5) * 72,
          this.y - 60 + (Math.random() - 0.5) * 72,
          '#ffe9a6',
          1,
          0.35
        );
      }
    } else {
      this.burstSparkTimer = 0;
    }
  }

  takeDamage(audio, world, msg = '受击') {
    if (this.invulnTimer > 0 || this.isBursting) return false;
    this.hearts = Math.max(0, this.hearts - 1);
    this.hitsTaken += 1;
    this.invulnTimer = 1.1;
    this.breakCombo();
    audio.playHurt();
    world.triggerHitStop(0.05);
    world.triggerShake(8, 0.26);
    world.spawnBurst(this.x, this.y - 54, '#ff8d78', 18);
    world.spawnCallout(this.x, this.y - 120, msg, '#ff9985', 1.0);
    return true;
  }

  _selectSpriteKey() {
    if (this.isSlashing) return 'sprite:ahe_slash';
    if (this.isParrying || this.isGuarding) return 'sprite:ahe_shield';
    if (!this.onGround) return 'sprite:ahe_jump';
    const idx = Math.floor(this.runClock * 10.5) % 4;
    return `sprite:ahe_run_${idx}`;
  }

  draw(ctx, assets, world = null) {
    // Heroic Sprint / Parry / Warmth Burst Afterimages
    if (this.afterimages.length > 0) {
      for (const a of this.afterimages) {
        const aImg = assets.get(a.key);
        if (!aImg || !aImg.naturalWidth) continue;
        const alpha = (1 - a.life / a.maxLife) * 0.45;
        const dh = 128;
        const dw = dh * (aImg.naturalWidth / aImg.naturalHeight);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(a.x, a.y);
        ctx.scale(a.scaleX, a.scaleY);
        if (world) {
          world.drawTintedSprite(ctx, aImg, -dw * 0.5, -dh, dw, dh, a.color);
        } else {
          ctx.drawImage(aImg, -dw * 0.5, -dh, dw, dh);
        }
        ctx.restore();
      }
    }

    // Ribbon trail (Gold during Warmth Burst / Crimson-Gold during Boost)
    if (this.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = this.isBursting
        ? '#fff2a6'
        : this.isBoosting
          ? '#ff907a'
          : this.combo >= 8
            ? '#ffe796'
            : 'rgba(232, 202, 137, 0.42)';
      ctx.lineCap = 'round';
      for (let i = 0; i < this.trail.length - 1; i += 1) {
        const p1 = this.trail[i];
        const p2 = this.trail[i + 1];
        const t = 1 - i / this.trail.length;
        ctx.globalAlpha = t * (this.isBursting ? 0.85 : 0.55);
        ctx.lineWidth = t * (this.isBursting ? 12 : this.isBoosting ? 9.5 : 7);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Hand-Painted Warmth Burst Golden Sanctuary Orb
    if (this.isBursting) {
      const orbImg = assets.get('vfx:warmth_orb');
      const cx = this.x + 4;
      const cy = this.y - 60;
      const fadeWarn = this.burstTimer < 0.9 ? 0.55 + Math.abs(Math.sin(this.runClock * 24)) * 0.45 : 1;
      const breathe = 1 + Math.sin(this.runClock * 10) * 0.035;
      ctx.save();
      if (orbImg && orbImg.naturalWidth > 0) {
        const size = 158 * breathe;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.runClock * 0.75);
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.92 * fadeWarn;
        ctx.drawImage(orbImg, -size * 0.5, -size * 0.5, size, size);
        ctx.restore();

        ctx.save();
        const shimmerSize = size * 1.04;
        ctx.translate(cx, cy);
        ctx.rotate(-this.runClock * 0.45);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.32 * fadeWarn;
        ctx.drawImage(orbImg, -shimmerSize * 0.5, -shimmerSize * 0.5, shimmerSize, shimmerSize);
        ctx.restore();
      } else {
        const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 78);
        grad.addColorStop(0, 'rgba(255, 244, 182, 0.35)');
        grad.addColorStop(0.7, 'rgba(255, 224, 118, 0.25)');
        grad.addColorStop(1, 'rgba(255, 224, 118, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 78, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 238, 160, 0.88)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 60 + Math.sin(this.runClock * 16) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (this.isLowGrav) {
      // Storybook Double-Ring Cosmic Starlight Halo with Rotating Diamond Motes
      const cx = this.x + 2;
      const cy = this.y - 60;
      const rad = 52 + Math.sin(this.runClock * 12) * 3;
      ctx.save();
      ctx.strokeStyle = 'rgba(184, 166, 255, 0.72)';
      ctx.shadowColor = '#a8f0ff';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(168, 240, 255, 0.48)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.88, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#e8f6ff';
      for (let k = 0; k < 4; k += 1) {
        const ang = this.runClock * 1.4 + (Math.PI * 0.5) * k;
        const sx = cx + Math.cos(ang) * rad;
        const sy = cy + Math.sin(ang) * rad;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4.5);
        ctx.lineTo(sx + 1.6, sy - 1.6);
        ctx.lineTo(sx + 4.5, sy);
        ctx.lineTo(sx + 1.6, sy + 1.6);
        ctx.lineTo(sx, sy + 4.5);
        ctx.lineTo(sx - 1.6, sy + 1.6);
        ctx.lineTo(sx - 4.5, sy);
        ctx.lineTo(sx - 1.6, sy - 1.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Ground shadow
    if (this.y <= GROUND_Y + 6) {
      const airRatio = Math.max(0.35, 1 - (GROUND_Y - this.y) / 240);
      ctx.save();
      ctx.fillStyle = 'rgba(7, 14, 11, 0.46)';
      ctx.beginPath();
      ctx.ellipse(this.x, GROUND_Y + 4, 30 * airRatio, 7.5 * airRatio, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const key = this._selectSpriteKey();
    const img = assets.get(key);
    const bob = this.onGround && !this.isGuarding && !this.isSlashing ? Math.abs(Math.sin(this.runClock * 10.5)) * 3 : 0;
    const airTilt = !this.onGround ? Math.max(-0.14, Math.min(0.14, this.vy * 0.00022)) : 0;

    ctx.save();
    if (this.invulnTimer > 0 && Math.floor(this.runClock * 20) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    if (img && img.naturalWidth > 0) {
      const dh = 128;
      const dw = dh * (img.naturalWidth / img.naturalHeight);
      ctx.save();
      ctx.translate(this.x + (this.isSlashing ? 10 : 0), this.y - bob);
      ctx.rotate(airTilt);
      ctx.scale(this.scaleX, this.scaleY);
      ctx.drawImage(img, -dw * 0.5, -dh, dw, dh);
      ctx.restore();
    }

    // Hand-Painted Warm-Gold Storybook Shield Defense Veil
    if (this.isParrying || this.isGuarding) {
      const parrying = this.isParrying;
      const auraImg = assets.get('vfx:shield_aura');
      ctx.save();
      if (auraImg && auraImg.naturalWidth > 0) {
        const breathe = 1 + Math.sin(this.runClock * 12) * 0.03;
        const size = (parrying ? 152 : 136) * breathe;
        const cx = this.x + 26;
        const cy = this.y - 62;
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = parrying ? 0.96 : 0.74;
        ctx.drawImage(auraImg, cx - size * 0.5, cy - size * 0.5, size, size);
        if (parrying) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.48;
          ctx.drawImage(auraImg, cx - size * 0.5, cy - size * 0.5, size, size);
        }
      } else {
        ctx.strokeStyle = parrying ? '#fff4b6' : 'rgba(232, 202, 137, 0.78)';
        ctx.shadowColor = '#ffd875';
        ctx.shadowBlur = parrying ? 24 : 12;
        ctx.lineWidth = parrying ? 5 : 3;
        ctx.beginPath();
        ctx.arc(this.x + 18, this.y - 62, 52, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sticky Amber Glaze Indicator around boots
    if (this.stickyTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(245, 181, 61, 0.72)';
      ctx.shadowColor = '#ffd46e';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.ellipse(this.x, this.y - 2, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
