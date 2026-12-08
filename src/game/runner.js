/**
 * Multi-Frame Animated Side-View Runner: Ahe (阿禾, facing RIGHT →)
 * Cycles ahe_run_0..3, ahe_jump, ahe_shield, and ahe_slash cleanly.
 */

import { GROUND_Y } from './world.js';

const GRAVITY = 1980;
const JUMP_VY = -675;
const DOUBLE_JUMP_VY = -605;
const PARRY_WINDOW = 0.27;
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

    this.scaleX = 1;
    this.scaleY = 1;
    this.runClock = 0;
    this.trail = [];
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
    if (this.stickyTimer <= 0 && world) {
      world.spawnCallout(this.x, this.y - 118, '糖浆黏脚!', '#ffd46e', 0.9);
      world.spawnBurst(this.x, this.y - 8, '#f5b53d', 8, 0.7);
    }
    this.stickyTimer = Math.max(this.stickyTimer, duration);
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

  update(dt, input, audio, world, gaps = [], allowControl = true, speed = 380, platforms = [], windPush = 0) {
    this.runClock += dt * (speed / 360);
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.parryTimer > 0) this.parryTimer = Math.max(0, this.parryTimer - dt);
    if (this.shieldCooldown > 0) this.shieldCooldown = Math.max(0, this.shieldCooldown - dt);
    if (this.slashTimer > 0) this.slashTimer = Math.max(0, this.slashTimer - dt);
    if (this.stickyTimer > 0) this.stickyTimer = Math.max(0, this.stickyTimer - dt);

    if (allowControl) {
      if (input.consumeJump() && this.jumpsUsed < this.maxJumps) {
        const isDouble = this.jumpsUsed === 1;
        const stickyFactor = this.stickyTimer > 0 ? (isDouble ? 0.8 : 0.76) : 1;
        this.vy = (isDouble ? DOUBLE_JUMP_VY : JUMP_VY) * stickyFactor;
        this.onGround = false;
        this.jumpsUsed += 1;
        this.scaleX = 0.84;
        this.scaleY = 1.2;
        audio.playJump(isDouble);
        if (isDouble) {
          world.spawnRing(this.x, this.y, '#ffe69c', 56, 3.5);
          world.spawnCallout(this.x, this.y - 122, '二段跳', '#ffe8a8', 0.82);
        } else {
          world.spawnBurst(this.x, this.y, 'rgba(218, 232, 186, 0.75)', 7);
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
          world.spawnSlash(this.x + 36, this.y - 62, '#fff2bc');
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
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;

    let landedPlatform = false;
    if (this.vy >= 0 && platforms && platforms.length > 0) {
      for (const p of platforms) {
        if (this.x >= p.x - 10 && this.x <= p.x + p.w + 10 && prevY <= p.y + 12 && this.y >= p.y) {
          if (!this.onGround && this.vy > 180) {
            this.scaleX = 1.14;
            this.scaleY = 0.88;
            audio.playLand();
            world.spawnBurst(this.x, p.y, 'rgba(216, 198, 255, 0.8)', 6);
          }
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
          world.spawnBurst(this.x, GROUND_Y, 'rgba(205, 224, 168, 0.6)', 5);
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

    // Golden cloak trail
    this.trail.unshift({ x: this.x - 24, y: this.y - 68 });
    for (const pt of this.trail) pt.x -= speed * dt;
    const maxLen = this.combo >= 8 ? 15 : 8;
    while (this.trail.length > maxLen) this.trail.pop();
  }

  takeDamage(audio, world, msg = '受击') {
    if (this.invulnTimer > 0) return false;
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

  draw(ctx, assets) {
    // Ribbon trail
    if (this.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = this.combo >= 8 ? '#ffe796' : 'rgba(232, 202, 137, 0.42)';
      ctx.lineCap = 'round';
      for (let i = 0; i < this.trail.length - 1; i += 1) {
        const p1 = this.trail[i];
        const p2 = this.trail[i + 1];
        const t = 1 - i / this.trail.length;
        ctx.globalAlpha = t * 0.55;
        ctx.lineWidth = t * 7;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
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

    // Golden Shield Defense Aura around her raised shield
    if (this.isParrying || this.isGuarding) {
      const parrying = this.isParrying;
      ctx.save();
      ctx.strokeStyle = parrying ? '#fff4b6' : 'rgba(232, 202, 137, 0.78)';
      ctx.shadowColor = '#ffd875';
      ctx.shadowBlur = parrying ? 24 : 12;
      ctx.lineWidth = parrying ? 5 : 3;
      ctx.beginPath();
      ctx.arc(this.x + 18, this.y - 62, 52, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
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
