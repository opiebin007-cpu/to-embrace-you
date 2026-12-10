/**
 * Unified 6-Stage Runner & Boss Chase Engine + Sanctuary Epilogue
 * Differentiated 6-stage traps, terrain gimmicks, Boss attack patterns & Stage 6 Resonance climax.
 */

import { BEAT_SEC } from '../engine/rhythm-audio.js?v=37';
import { GROUND_Y } from '../game/world.js?v=37';

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class StageEngine {
  constructor() {
    this.stage = null;
    this.reset(null, false);
  }

  reset(stageCfg, endlessPractice = false) {
    this.stage = stageCfg;
    this.endlessPractice = endlessPractice;
    this.progress = 0;
    this.songTime = 0;
    this.lastBeat = -1;
    this.speed = stageCfg ? stageCfg.speed : 385;

    this.gaps = [];
    this.pools = [];
    this.obstacles = [];
    this.attacks = [];
    this.geysers = [];
    this.airHazards = [];
    this.fallingRocks = [];
    this.stickyZones = [];
    this.platforms = [];
    this.boostPads = [];
    this.bouncePads = [];
    this.gravityRings = [];
    this.healOrbs = [];
    this.lasers = [];
    this.mirrorPortals = [];
    this.iceSpires = [];
    this.warmOrbs = [];
    this.pendingShots = [];

    this.swampTide = { state: 'low', timer: 3.2, level: 0 };
    this.graceTimer = 1.6;

    this.windTimer = 0;
    this.windState = 'idle'; // idle | warn | active
    this.windPush = 0;
    this.windIntensity = 0;
    this.stormParryStreak = 0;

    this.blizzardFlakes = Array.from({ length: 68 }, (_, i) => ({
      x: (i * 137.5) % 980,
      y: (i * 73.1) % 520,
      depth: 0.35 + (i % 5) * 0.21,
      len: 10 + (i % 6) * 4.5,
      r: 1.4 + (i % 4) * 0.75,
      phase: i * 0.85,
    }));
    this.blizzardMists = Array.from({ length: 8 }, (_, i) => ({
      x: (i * 175) % 1080,
      y: 75 + (i % 4) * 105,
      r: 115 + (i % 3) * 45,
      speed: 260 + (i % 4) * 68,
      alpha: 0.12 + (i % 3) * 0.04,
    }));

    this.boss = null;
    this.sanctuary = null;
    this.awaitingSanctuaryCutscene = false;
    this.whisper = stageCfg ? stageCfg.runWhisper : '';
    this.cleared = false;
  }

  getEffectiveSpeed(runner) {
    let mul = 1;
    if (runner && runner.stickyTimer > 0) mul *= 0.76;
    if (runner && runner.isBoosting) mul *= 1.42;
    if (runner && runner.isBursting && !this.boss) mul *= 1.2;
    return this.speed * mul;
  }

  enterSanctuary(runner) {
    this.boss = null;
    this.awaitingSanctuaryCutscene = false;
    this._clearAllHazards();
    if (runner) runner.swordEnabled = true;
    this.sanctuary = { cradleX: 840, arrived: false, timer: 0 };
    this.whisper = '风雪已经散去，前方的树根圣所透出晨光……';
  }

  update(dt, runner, coins, audio, world, onClear, callbacks = {}) {
    if (!this.stage) return;
    this.songTime += dt;
    if (this.graceTimer > 0) this.graceTimer = Math.max(0, this.graceTimer - dt);

    if (this.sanctuary) {
      this.windPush = 0;
      world.setBiome('sanctuary');
      audio.setBiome('sanctuary');
      audio.setWindLevel(0);
      audio.syncBeat(this.songTime, 0.85, { inBoss: false, enraged: false, stormPhase: 1 });
      this._updateSanctuary(dt, runner, audio, world, onClear);
      return;
    }

    world.setBiome(this.stage.key);
    audio.setBiome(this.stage.key);
    audio.setWindLevel(this.windIntensity);
    audio.syncBeat(this.songTime, this.boss ? 1.18 : 1.0, {
      inBoss: Boolean(this.boss && !this.boss.defeated),
      enraged: Boolean(this.boss && this.boss.enraged),
      stormPhase: this.boss ? (this.boss.stormPhase || 1) : 1,
    });

    // Once-per-stage Low-HP Husband Shield Rescue
    if (!runner.rescueUsed && runner.hearts > 0 && runner.hearts <= 2) {
      runner.rescueUsed = true;
      audio.playHeal();
      world.spawnRing(runner.x + 12, runner.y - 60, '#ffe89c', 120, 5);
      world.spawnCallout(runner.x + 18, runner.y - 135, '盾牌暖光守护!', '#ffe89c', 1.1);
      if (this.stage.rescueQuote) this.whisper = this.stage.rescueQuote;
      this.healOrbs.push({ x: 690, y: GROUND_Y - 108, r: 18, phase: 0, vx: -255 });
      if (this.stage.id !== 6) {
        this.healOrbs.push({ x: 830, y: GROUND_Y - 142, r: 18, phase: 1.5, vx: -255 });
      }
    }

    if (!this.endlessPractice) {
      if (!this.boss) {
        this.progress = Math.min(0.75, this.progress + dt / 26);
        if (this.progress >= 0.75) {
          this._spawnBoss();
          if (callbacks.onBossSpawn) callbacks.onBossSpawn();
        }
      }
    } else {
      this.speed = Math.min(520, this.stage.speed + this.songTime * 1.2);
      const cycle = this.songTime % 28;
      if (!this.boss && cycle > 18 && cycle < 18.4) {
        this._spawnBoss();
        if (callbacks.onBossSpawn) callbacks.onBossSpawn();
      }
    }

    const effSpeed = this.getEffectiveSpeed(runner);

    // Update Stage 1 rising swamp tide & Stage 6 blizzard gust
    this._updateSwampTide(dt, runner, audio, world);
    this._updateWind(dt, world);

    // Stage 6 Blizzard Shield-Push Warmth Bonus
    if (this.stage.id === 6 && !this.boss && this.windState === 'active' && (runner.isGuarding || runner.isParrying)) {
      runner.addWarmth(18 * dt, audio, world, !runner.isBursting);
    }

    // Flush delayed multi-shot Boss queue
    for (let i = this.pendingShots.length - 1; i >= 0; i -= 1) {
      this.pendingShots[i].delay -= dt;
      if (this.pendingShots[i].delay <= 0) {
        const fn = this.pendingShots[i].fire;
        this.pendingShots.splice(i, 1);
        fn();
      }
    }

    const beatIdx = Math.floor(this.songTime / BEAT_SEC);
    if (beatIdx !== this.lastBeat) {
      this.lastBeat = beatIdx;
      this._onBeat(beatIdx, coins);
    }

    if (this.boss) {
      this._updateBoss(dt, runner, audio, world, onClear, callbacks);
    }

    coins.update(dt, effSpeed, runner, audio, world);
    this._updateWorldEntities(dt, effSpeed, runner, audio, world);
  }

  _updateSwampTide(dt, runner, audio, world) {
    if (!this.stage || this.stage.id !== 1 || this.boss) {
      this.swampTide.state = 'low';
      this.swampTide.level = Math.max(0, this.swampTide.level - dt * 65);
      return;
    }
    if (this.graceTimer > 0) return;

    this.swampTide.timer -= dt;
    if (this.swampTide.state === 'low') {
      this.swampTide.level = Math.max(0, this.swampTide.level - dt * 55);
      if (this.swampTide.timer <= 0) {
        this.swampTide.state = 'warn';
        this.swampTide.timer = 1.25;
        this.whisper = '沼泽涨潮预警！快跳上苔藓石墩与荷叶浮台！';
        world.spawnCallout(480, 140, '⚠ 沼泽涨潮即将涌起！', '#c6f480', 1.05);
      }
    } else if (this.swampTide.state === 'warn') {
      this.swampTide.level = Math.min(10, this.swampTide.level + dt * 14);
      if (this.swampTide.timer <= 0) {
        this.swampTide.state = 'high';
        this.swampTide.timer = 2.55;
      }
    } else {
      this.swampTide.level = Math.min(36, this.swampTide.level + dt * 78);
      if (this.swampTide.level >= 22 && runner.y >= GROUND_Y - 10 && !runner.isBursting) {
        runner.takeDamage(audio, world, '毒潮灼伤!');
      }
      if (this.swampTide.timer <= 0) {
        this.swampTide.state = 'low';
        this.swampTide.timer = 3.5;
        this.whisper = this.stage.runWhisper;
      }
    }
  }

  _updateWind(dt, world) {
    const activePush = this.stage && this.stage.id === 6 ? 182 : 148;
    if (this.windState === 'warn') {
      this.windTimer -= dt;
      this.windPush = 0;
      this.windIntensity += (0.45 - this.windIntensity) * Math.min(1, dt * 3.5);
      if (this.windTimer <= 0) {
        this.windState = 'active';
        this.windTimer = 1.45;
        this.windPush = activePush;
      }
    } else if (this.windState === 'active') {
      this.windTimer -= dt;
      this.windPush = activePush;
      this.windIntensity += (1.0 - this.windIntensity) * Math.min(1, dt * 6);
      if (this.windIntensity > 0.68 && world && Math.random() < dt * 7) {
        world.triggerShake(1.6, 0.08);
      }
      if (this.windTimer <= 0) {
        this.windState = 'idle';
        this.windPush = 0;
      }
    } else {
      this.windPush = 0;
      this.windIntensity = Math.max(0, this.windIntensity - dt * 1.6);
    }

    if (this.windIntensity > 0.01) {
      const surge = 0.4 + this.windIntensity * 0.85;
      for (const f of this.blizzardFlakes) {
        f.phase += dt * 7;
        f.x -= (520 + f.depth * 640) * surge * dt;
        f.y += (185 + f.depth * 210 + Math.sin(f.phase) * 35) * surge * dt;
        if (f.x < -50) f.x += 1040;
        if (f.y > 545) f.y -= 560;
      }
      for (const m of this.blizzardMists) {
        m.x -= m.speed * surge * dt;
        if (m.x + m.r < -40) m.x = 980 + m.r;
      }
    }
  }

  _spawnBoss() {
    this.boss = {
      x: 1080,
      y: GROUND_Y,
      hp: this.stage.bossHp,
      maxHp: this.stage.bossHp,
      resonance: 0,
      pose: 'idle',
      poseTimer: 0,
      hurtFlash: 0,
      introTimer: 0.58,
      attackTimer: this.stage.isStormClimax ? 1.95 : 1.55,
      pattern: 0,
      lastPattern: -1,
      enraged: false,
      stormPhase: 1,
      phasePauseTimer: 0,
      chargeState: 'idle', // idle | windup | charge | stagger
      chargeTimer: 0,
      staggerTimer: 0,
      staggerHitCooldown: 0,
      chargeTriggeredMid: false,
      scale: 1,
      defeated: false,
      defeatTimer: 0,
    };
    if (this.stage.isStormClimax) {
      this.stormParryStreak = 0;
    }
    this.whisper = this.stage.bossWhisper;
  }

  _clearAllHazards() {
    this.attacks = [];
    this.pendingShots = [];
    this.lasers = [];
    this.mirrorPortals = [];
    this.iceSpires = [];
    this.fallingRocks = [];
    this.geysers = [];
    this.airHazards = [];
    this.stickyZones = [];
    this.platforms = [];
    this.boostPads = [];
    this.bouncePads = [];
    this.gravityRings = [];
    this.healOrbs = [];
    this.warmOrbs = [];
    this.obstacles = [];
    this.gaps = [];
    this.pools = [];
    this.swampTide.level = 0;
    this.swampTide.state = 'low';
    this.windState = 'idle';
    this.windPush = 0;
  }

  _clearStormPhaseHazards() {
    this.attacks = [];
    this.pendingShots = [];
    this.iceSpires = [];
    this.mirrorPortals = [];
    this.warmOrbs = [];
  }

  _applyStormBacklash(world) {
    if (!this.boss || this.boss.defeated || !this.stage.isStormClimax) return;
    this.stormParryStreak = 0;
    const floor = this.boss.stormPhase === 3 ? 70 : this.boss.stormPhase === 2 ? 35 : 0;
    if (this.boss.resonance > floor) {
      this.boss.resonance = Math.max(floor, this.boss.resonance - 4);
      world.spawnCallout(this.boss.x - 10, GROUND_Y - 195, '风雪反噬 -4%', '#9cc6ff', 0.96);
    }
  }

  /* ---------- Six Differentiated Stage Beat Choreographies ---------- */

  _onBeat(beatIdx, coins) {
    if (this.boss) return;
    if (beatIdx % 3 !== 0) return;
    const step = (beatIdx / 3) % 5;
    const id = this.stage.id;

    if (id === 1) {
      // Stage 1: Multi-height Mossy Stone Pillars & Floating Lily Pads over Swamp Tides
      if (step === 1) {
        this.gaps.push({ x: 960, w: 230 });
        this.platforms.push({ x: 1018, y: GROUND_Y - 88, w: 114, h: 16, phase: beatIdx, style: 'lily' });
        coins.spawnArc(1015, GROUND_Y - 150, 3, 46, 30);
      } else if (step === 2) {
        this.obstacles.push({ x: 1020, y: GROUND_Y - 134, w: 72, h: 134 });
        this.platforms.push({ x: 1130, y: GROUND_Y - 128, w: 122, h: 16, phase: beatIdx * 0.7, style: 'lily' });
        coins.spawnArc(1140, GROUND_Y - 184, 3, 44, 24);
      } else if (step === 3) {
        this.geysers.push({ x: 1010, w: 74, cycle: (beatIdx * 0.45) % 2.2, period: 2.2, eruptH: 132 });
        this.platforms.push({ x: 1090, y: GROUND_Y - 82, w: 134, h: 18, phase: beatIdx, style: 'moss' });
        coins.spawnArc(1000, GROUND_Y - 160, 3, 46, 28);
      } else if (step === 4) {
        this.platforms.push({ x: 960, y: GROUND_Y - 108, w: 124, h: 16, phase: beatIdx, style: 'lily' });
        this.attacks.push({
          kind: 'proj',
          projKind: this.stage.projKind,
          x: 1120,
          y: GROUND_Y - 92,
          r: 19,
          vx: -115,
          vy: -340,
          gravity: 720,
          phase: 0,
          parryable: true,
          reflected: false,
        });
        coins.spawnLine(1090, GROUND_Y - 64, 2, 46);
      } else {
        this.platforms.push({ x: 990, y: GROUND_Y - 78, w: 136, h: 18, phase: beatIdx, style: 'moss' });
        coins.spawnLine(1000, GROUND_Y - 132, 3, 46);
      }
      return;
    }

    if (id === 2) {
      // Stage 2: High-Speed Crimson Boost Pads + Wide Bridge Chasms + Slashable Crystal Spikes
      if (step === 1) {
        this.boostPads.push({ x: 920, w: 120, triggered: false });
        this.gaps.push({ x: 1110, w: 205 });
        coins.spawnArc(1140, GROUND_Y - 166, 4, 48, 42);
      } else if (step === 2) {
        this.airHazards.push({ kind: 'crimsonSpike', x: 1030, y: GROUND_Y - 148, baseY: GROUND_Y - 148, w: 58, h: 66, slashable: true, phase: 0 });
        coins.spawnLine(995, GROUND_Y - 46, 3, 44);
      } else if (step === 3) {
        this.obstacles.push({ x: 1030, y: GROUND_Y - 134, w: 72, h: 134 });
        coins.spawnLine(910, GROUND_Y - 56, 2, 46);
      } else if (step === 4) {
        this.boostPads.push({ x: 920, w: 115, triggered: false });
        this.airHazards.push({ kind: 'crimsonSpike', x: 1120, y: GROUND_Y - 132, baseY: GROUND_Y - 132, w: 54, h: 62, slashable: true, phase: 1.2 });
        coins.spawnLine(1080, GROUND_Y - 54, 3, 46);
      } else {
        this.pools.push({ x: 1010, w: 108, seed: beatIdx * 1.1 });
        this.attacks.push({
          kind: 'proj',
          projKind: 'crimsonDisc',
          x: 1140,
          y: GROUND_Y - 62,
          r: 19,
          vx: -175,
          vy: 0,
          phase: 0,
          parryable: true,
          reflected: false,
        });
      }
      return;
    }

    if (id === 3) {
      // Stage 3: Crumbling Chalk Slabs + Golden Falling Rock Parry
      if (step === 1) {
        this.gaps.push({ x: 960, w: 255 });
        this.platforms.push({
          x: 1020,
          y: GROUND_Y - 82,
          w: 136,
          h: 18,
          phase: beatIdx,
          style: 'chalk',
          triggered: false,
          crumbleTimer: 0.44,
          dropped: false,
          vy: 0,
        });
        coins.spawnArc(1022, GROUND_Y - 146, 3, 46, 28);
      } else if (step === 2) {
        this.obstacles.push({ x: 1015, y: GROUND_Y - 148, w: 74, h: 148 });
        this.fallingRocks.push({ x: 1140, y: -55, vy: 430, r: 25, dropping: false, slashable: true, goldenParry: true, phase: 0 });
        coins.spawnArc(1010, GROUND_Y - 170, 3, 44, 24);
      } else if (step === 3) {
        this.gaps.push({ x: 960, w: 295 });
        this.platforms.push({
          x: 985,
          y: GROUND_Y - 78,
          w: 120,
          h: 18,
          phase: beatIdx,
          style: 'chalk',
          triggered: false,
          crumbleTimer: 0.44,
          dropped: false,
          vy: 0,
        });
        this.platforms.push({
          x: 1130,
          y: GROUND_Y - 126,
          w: 120,
          h: 18,
          phase: beatIdx * 0.7,
          style: 'chalk',
          triggered: false,
          crumbleTimer: 0.44,
          dropped: false,
          vy: 0,
        });
        coins.spawnArc(1030, GROUND_Y - 172, 4, 48, 36);
      } else if (step === 4) {
        this.attacks.push({
          kind: 'roller',
          projKind: 'chalkDisc',
          x: 1040,
          y: GROUND_Y - 28,
          r: 28,
          vx: -145,
          vy: 0,
          phase: 0,
          parryable: false,
          reflected: false,
        });
        this.fallingRocks.push({ x: 1150, y: -55, vy: 480, r: 24, dropping: false, slashable: true, goldenParry: false, phase: 1.1 });
        coins.spawnArc(1010, GROUND_Y - 118, 3, 46, 36);
      } else {
        this.fallingRocks.push({ x: 1030, y: -55, vy: 430, r: 25, dropping: false, slashable: true, goldenParry: true, phase: 0.5 });
        coins.spawnLine(980, GROUND_Y - 54, 4, 48);
      }
      return;
    }

    if (id === 4) {
      // Stage 4: Amber Honey Bounce Cushions vs Sticky Slow Zones
      if (step === 1) {
        this.bouncePads.push({ x: 910, w: 82, triggered: false, squish: 0 });
        this.stickyZones.push({ x: 1005, w: 185 });
        this.airHazards.push({ kind: 'caramelDrip', x: 1095, y: GROUND_Y - 188, baseY: GROUND_Y - 188, w: 54, h: 72, slashable: true, phase: 0 });
        coins.spawnArc(1020, GROUND_Y - 196, 4, 48, 36);
      } else if (step === 2) {
        this.obstacles.push({ x: 1030, y: GROUND_Y - 134, w: 72, h: 134 });
        this.airHazards.push({ kind: 'caramelDrip', x: 1145, y: GROUND_Y - 154, baseY: GROUND_Y - 154, w: 54, h: 72, slashable: true, phase: 0.8 });
        coins.spawnLine(910, GROUND_Y - 56, 2, 46);
      } else if (step === 3) {
        this.bouncePads.push({ x: 915, w: 82, triggered: false, squish: 0 });
        this.gaps.push({ x: 1015, w: 205 });
        coins.spawnArc(1030, GROUND_Y - 186, 4, 50, 44);
      } else if (step === 4) {
        this.attacks.push({
          kind: 'proj',
          projKind: 'caramelGlob',
          x: 1030,
          y: GROUND_Y - 68,
          r: 20,
          vx: -135,
          vy: 0,
          timeShift: true,
          slowPhase: 0,
          phase: 0,
          parryable: true,
          reflected: false,
        });
        coins.spawnLine(1010, GROUND_Y - 52, 3, 46);
      } else {
        this.stickyZones.push({ x: 960, w: 150 });
        this.bouncePads.push({ x: 1135, w: 82, triggered: false, squish: 0 });
        coins.spawnArc(1170, GROUND_Y - 165, 3, 46, 32);
      }
      return;
    }

    if (id === 5) {
      // Stage 5: Cosmic Gravity Rings + Low-Gravity Starlight Platforming + Gold/Dark Split
      if (step === 1) {
        this.gravityRings.push({ x: 920, y: GROUND_Y - 96, r: 44, triggered: false, phase: beatIdx });
        this.gaps.push({ x: 990, w: 340 });
        this.platforms.push({ x: 1025, y: GROUND_Y - 108, w: 124, h: 16, phase: beatIdx });
        this.platforms.push({ x: 1185, y: GROUND_Y - 160, w: 124, h: 16, phase: beatIdx * 0.7 });
        coins.spawnArc(1045, GROUND_Y - 168, 3, 44, 28);
        coins.spawnArc(1200, GROUND_Y - 220, 3, 44, 28);
      } else if (step === 2) {
        this.obstacles.push({ x: 1020, y: GROUND_Y - 134, w: 72, h: 134 });
        this.airHazards.push({
          kind: 'crystalFloat',
          x: 1140,
          baseY: GROUND_Y - 150,
          y: GROUND_Y - 150,
          w: 54,
          h: 54,
          sineAmp: 36,
          sineFreq: 4.2,
          phase: 0,
          slashable: true,
        });
        coins.spawnLine(910, GROUND_Y - 56, 2, 46);
      } else if (step === 3) {
        this.gravityRings.push({ x: 925, y: GROUND_Y - 108, r: 44, triggered: false, phase: beatIdx });
        this.airHazards.push({
          kind: 'crystalFloat',
          x: 1045,
          baseY: GROUND_Y - 132,
          y: GROUND_Y - 132,
          w: 54,
          h: 54,
          sineAmp: 42,
          sineFreq: 4.4,
          phase: 0,
          slashable: true,
        });
        this.airHazards.push({
          kind: 'crystalFloat',
          x: 1175,
          baseY: GROUND_Y - 164,
          y: GROUND_Y - 164,
          w: 54,
          h: 54,
          sineAmp: 42,
          sineFreq: 4.4,
          phase: 1.5,
          slashable: true,
        });
        coins.spawnLine(1000, GROUND_Y - 52, 4, 46);
      } else if (step === 4) {
        this.gaps.push({ x: 985, w: 220 });
        this.platforms.push({ x: 1030, y: GROUND_Y - 118, w: 128, h: 16, phase: beatIdx });
        this.attacks.push({
          kind: 'proj',
          projKind: 'xCrystal',
          x: 1210,
          y: GROUND_Y - 154,
          r: 19,
          vx: -140,
          vy: 0,
          phase: 0,
          parryable: true,
          goldenCore: true,
          reflected: false,
        });
        coins.spawnArc(1048, GROUND_Y - 178, 3, 44, 26);
      } else {
        coins.spawnLine(990, GROUND_Y - 54, 4, 48);
        this.airHazards.push({
          kind: 'crystalFloat',
          x: 1070,
          baseY: GROUND_Y - 118,
          y: GROUND_Y - 118,
          w: 54,
          h: 54,
          sineAmp: 38,
          sineFreq: 4.6,
          phase: 0.9,
          slashable: true,
        });
      }
      return;
    }

    // Stage 6 (Storm Climax - High-Intensity Gauntlet)
    if (step === 1) {
      this.windState = 'warn';
      this.windTimer = 0.52;
      this.gaps.push({ x: 960, w: 225 });
      this.airHazards.push({
        kind: 'iceMirror',
        x: 1072,
        y: GROUND_Y - 146,
        baseY: GROUND_Y - 146,
        w: 58,
        h: 68,
        slashable: true,
        phase: 0,
      });
      coins.spawnArc(1015, GROUND_Y - 135, 3, 46, 36);
    } else if (step === 2) {
      this.obstacles.push({ x: 985, y: GROUND_Y - 146, w: 72, h: 146 });
      this.airHazards.push({
        kind: 'iceMirror',
        x: 1125,
        y: GROUND_Y - 138,
        baseY: GROUND_Y - 138,
        w: 58,
        h: 68,
        slashable: true,
        phase: 0.7,
      });
      this.attacks.push({
        kind: 'proj',
        projKind: 'mirrorShard',
        x: 1255,
        y: GROUND_Y - 66,
        r: 20,
        vx: -175,
        vy: 0,
        phase: 0,
        parryable: true,
        reflected: false,
      });
      coins.spawnLine(900, GROUND_Y - 56, 2, 46);
    } else if (step === 3) {
      this.gaps.push({ x: 965, w: 175 });
      this.pools.push({ x: 1175, w: 112, seed: beatIdx * 1.3 });
      this.airHazards.push({
        kind: 'iceMirror',
        x: 1055,
        y: GROUND_Y - 152,
        baseY: GROUND_Y - 152,
        w: 58,
        h: 68,
        sineAmp: 26,
        sineFreq: 4.5,
        slashable: true,
        phase: 0,
      });
      coins.spawnArc(985, GROUND_Y - 122, 3, 46, 34);
    } else if (step === 4) {
      this.windState = 'warn';
      this.windTimer = 0.45;
      this.attacks.push({
        kind: 'proj',
        projKind: 'mirrorShard',
        x: 1010,
        y: GROUND_Y - 68,
        r: 20,
        vx: -185,
        vy: 0,
        phase: 0,
        parryable: true,
        reflected: false,
      });
      this.attacks.push({
        kind: 'proj',
        projKind: 'mirrorShard',
        x: 1165,
        y: GROUND_Y - 102,
        r: 20,
        vx: -195,
        vy: 0,
        phase: 1.1,
        parryable: true,
        reflected: false,
      });
      this.warmOrbs.push({ x: 1090, y: GROUND_Y - 178, r: 17, phase: 0 });
    } else {
      this.obstacles.push({ x: 970, y: GROUND_Y - 144, w: 72, h: 144 });
      this.gaps.push({ x: 1075, w: 165 });
      this.attacks.push({
        kind: 'proj',
        projKind: 'mirrorShard',
        x: 1270,
        y: GROUND_Y - 72,
        r: 20,
        vx: -180,
        vy: 0,
        phase: 0.4,
        parryable: true,
        reflected: false,
      });
      coins.spawnArc(1095, GROUND_Y - 130, 4, 46, 36);
    }
  }

  /* ---------- Six Differentiated Boss Attack Systems ---------- */

  _updateBoss(dt, runner, audio, world, onClear, callbacks = {}) {
    const b = this.boss;

    if (b.defeated) {
      b.defeatTimer += dt;
      if (b.defeatTimer >= 1.2 && !this.cleared) {
        if (this.endlessPractice) {
          this.boss = null;
          runner.swordEnabled = true;
          this.whisper = `${this.stage.bossName}被击退！继续向前奔跑吧！`;
        } else if (this.stage.isStormClimax) {
          if (callbacks.onStormDefeated && !this.awaitingSanctuaryCutscene) {
            this.awaitingSanctuaryCutscene = true;
            callbacks.onStormDefeated();
          } else if (!callbacks.onStormDefeated) {
            this.enterSanctuary(runner);
          }
        } else {
          this.cleared = true;
          this.progress = 1;
          onClear();
        }
      }
      return;
    }

    // Trigger Phase 2 Enrage once at <= 50% HP for Stages 1-5
    if (!this.stage.isStormClimax && !b.enraged && b.hp <= Math.ceil(b.maxHp * 0.5)) {
      b.enraged = true;
      audio.playQuake();
      world.triggerShake(10, 0.3);
      world.triggerFlash(this.stage.burstColor, 0.32);
      world.spawnRing(b.x, GROUND_Y - 110, '#ff6b6b', 195, 5);
      const enrageMsgs = {
        1: '软泥沸腾 · 二阶段加速！',
        2: '红晶过载 · 激光连击开启！',
        3: '白垩暴走 · 崩山双石雨！',
        4: '沙漏狂转 · 双连时停突袭！',
        5: '星渊觉醒 · 三连双色星刃！',
      };
      world.spawnCallout(480, 165, enrageMsgs[this.stage.id] || '二阶段狂暴开启！', '#ff8c7a', 1.22);
    }

    // Stage 6 dedicated 3-Phase Climax transitions (35% -> Phase 2, 70% -> Phase 3)
    if (this.stage.isStormClimax) {
      if (b.stormPhase === 1 && b.resonance >= 35) {
        b.stormPhase = 2;
        b.phasePauseTimer = 1.2;
        b.chargeState = 'idle';
        b.scale = 1;
        b.attackTimer = 1.65;
        this._clearStormPhaseHazards();
        this.windState = 'active';
        this.windTimer = 1.8;
        this.windPush = 165;
        audio.playQuake();
        world.triggerShake(10, 0.3);
        world.triggerFlash('#98c8ff', 0.35);
        world.spawnRing(b.x, GROUND_Y - 110, '#8cc8ff', 210, 5);
        world.spawnCallout(480, 165, '第二幕 · 风雪骤紧！暗影冰刃来袭！', '#a8d8ff', 1.22);
        this.whisper = '风雪骤紧！紫暗冰刃请【挥剑】斩碎或【跳跃】躲避，亮冰真镜再【举盾】弹反！';
      } else if (b.stormPhase === 2 && b.resonance >= 70) {
        b.stormPhase = 3;
        b.enraged = true;
        b.phasePauseTimer = 1.25;
        b.chargeState = 'idle';
        b.scale = 1;
        b.attackTimer = 1.65;
        this._clearStormPhaseHazards();
        audio.playGoldenWave();
        world.triggerShake(11, 0.32);
        world.triggerFlash('#ffe9a6', 0.38);
        world.spawnRing(b.x, GROUND_Y - 110, '#ffe89c', 235, 5.5);
        world.spawnCallout(480, 165, '终幕 · 破晓决战！双暗镜折影开启！', '#ffe694', 1.24);
        this.whisper = '晨光破晓在即！躲开冰刺、斩破暗刃、连反双暗镜并顶破暴雪冲锋！';
      }
    }

    const enrageSpd = this.stage.isStormClimax
      ? (b.stormPhase === 3 ? 1.12 : b.stormPhase === 2 ? 1.06 : 1)
      : (b.enraged ? 1.15 : 1);
    const enrageCd = this.stage.isStormClimax
      ? (b.stormPhase === 3 ? 0.84 : b.stormPhase === 2 ? 0.92 : 1)
      : (b.enraged ? 0.72 : 1);

    if (b.hurtFlash > 0) b.hurtFlash = Math.max(0, b.hurtFlash - dt);
    if (b.staggerHitCooldown > 0) b.staggerHitCooldown = Math.max(0, b.staggerHitCooldown - dt);

    if (b.poseTimer > 0) {
      b.poseTimer -= dt;
      if (b.poseTimer <= 0) b.pose = 'idle';
    }

    if (b.introTimer > 0) {
      b.introTimer -= dt;
      b.x += (785 - b.x) * Math.min(1, dt * 4.2);
      b.y += (GROUND_Y - b.y) * Math.min(1, dt * 8);
      return;
    }

    if (b.phasePauseTimer > 0) {
      b.phasePauseTimer -= dt;
      b.x += (785 - b.x) * Math.min(1, dt * 5);
      b.y += (GROUND_Y - b.y) * Math.min(1, dt * 8);
      return;
    }

    // Handle active Stagger (opened by Perfect Parry against Boss melee Charge!)
    if (b.chargeState === 'stagger') {
      b.staggerTimer -= dt;
      const staggerX = runner.x + 115;
      b.x += (staggerX - b.x) * Math.min(1, dt * 8);
      const slashBox = runner.getSlashBox();
      const bossBox = { x: b.x - 105, y: b.y - 210, w: 210, h: 210 };
      if (slashBox && b.staggerHitCooldown <= 0 && (overlap(slashBox, bossBox) || b.x <= runner.x + 215)) {
        b.staggerHitCooldown = 0.5;
        if (this.stage.isStormClimax) {
          this._damageBossFromParry(runner, audio, world, 5, '破冰追斩 +5%!');
          b.chargeState = 'idle';
          b.scale = 1;
          b.attackTimer = 1.85 * enrageCd;
        } else {
          this._damageBossDirect(runner, audio, world, '挥剑追击破核!');
          b.chargeState = 'idle';
          b.scale = 1;
          b.attackTimer = 0.95 * enrageCd;
        }
        return;
      }
      if (b.staggerTimer <= 0) {
        b.chargeState = 'idle';
        b.scale = 1;
        b.attackTimer = (this.stage.isStormClimax ? 1.75 : 0.95) * enrageCd;
      }
      return;
    }

    // Handle Windup before Boss melee charge (coil slightly backward so telegraph is unmistakable)
    if (b.chargeState === 'windup') {
      const id = this.stage.id;
      b.chargeTimer -= dt;
      b.x += (834 - b.x) * Math.min(1, dt * 6);
      if (id === 1) {
        b.scale = Math.min(1.26, b.scale + dt * 0.45);
      } else if (id === 3) {
        b.scale = Math.min(1.22, b.scale + dt * 0.35);
        if (Math.random() < dt * 10) world.triggerShake(2.2, 0.08);
      } else if (id === 5) {
        b.y += (GROUND_Y - 68 - b.y) * Math.min(1, dt * 7);
      } else if (id === 6) {
        this.windState = 'active';
        this.windTimer = Math.max(this.windTimer, 1.4);
        this.windPush = 148;
      }
      if (b.chargeTimer <= 0) {
        b.chargeState = 'charge';
        b.chargeTimer = 1.7;
        b.chargeTriggeredMid = false;
        b.pose = 'attack';
        b.poseTimer = 1.0;
      }
      return;
    }

    // Handle active Charge across arena (All 6 Boss signature rush duels)
    if (b.chargeState === 'charge') {
      const id = this.stage.id;
      const baseChargeSpeed = id === 2 || id === 6 ? 760 : id === 5 ? 740 : id === 4 ? 670 : id === 3 ? 620 : 580;
      const chargeSpeed = baseChargeSpeed * enrageSpd;
      b.x -= chargeSpeed * dt;
      b.chargeTimer -= dt;

      if (id === 2 && Math.random() < dt * 26) {
        world.spawnBurst(b.x + 30, GROUND_Y - 82, '#ff6872', 3, 0.7);
      } else if (id === 3) {
        if (Math.random() < dt * 22) {
          world.spawnBurst(b.x + 25, GROUND_Y - 30, '#efe2c6', 3, 0.65);
        }
        if (!b.chargeTriggeredMid && b.x < 560) {
          b.chargeTriggeredMid = true;
          audio.playQuake();
          world.triggerShake(8, 0.22);
          this.fallingRocks.push({ x: 245, y: -95, vy: 340, r: 25, dropping: true, slashable: true, goldenParry: true, phase: 0 });
          if (b.enraged) {
            this.fallingRocks.push({ x: 350, y: -145, vy: 390, r: 23, dropping: true, slashable: true, goldenParry: false, phase: 1.1 });
          }
        }
      } else if (id === 4) {
        if (Math.random() < dt * 22) {
          world.spawnBurst(b.x + 24, GROUND_Y - 76, '#ffd46e', 3, 0.7);
        }
        if (!b.chargeTriggeredMid && b.x <= runner.x + 215) {
          b.chargeTriggeredMid = true;
          world.triggerSlowMo(0.28, 0.35);
          world.spawnRing(b.x - 40, GROUND_Y - 88, '#ffe994', 120, 4);
          world.spawnCallout(b.x - 40, GROUND_Y - 175, '鎏金定格 · 瞬按【举盾】！', '#ffe994', 1.06);
        }
      } else if (id === 5) {
        b.y += (GROUND_Y - b.y) * Math.min(1, dt * 5.2);
        if (Math.random() < dt * 26) {
          world.spawnBurst(b.x + 28, b.y - 78, Math.random() < 0.5 ? '#c8b4ff' : '#96f0ff', 3, 0.75);
        }
      } else if (id === 6 && Math.random() < dt * 26) {
        world.spawnBurst(b.x + 28, GROUND_Y - 84, '#d4e8ff', 3, 0.75);
      }

      if (runner.isParrying && b.x <= runner.x + 142 && b.x >= runner.x - 30 && runner.y >= GROUND_Y - 115) {
        runner.perfectParries += 1;
        runner.addWarmth(26, audio, world);
        audio.playClashStagger();
        world.triggerHitStop(0.11);
        world.triggerShake(11, 0.3);
        world.spawnParryFlare(runner.x + 42, runner.y - 68, 1.38);
        world.spawnRing(runner.x + 42, runner.y - 68, '#ffe896', 165, 6);
        world.spawnDiamondSparks(runner.x + 42, runner.y - 68, '#ffe99c', 16, 1.25);
        world.spawnBurst(runner.x + 42, runner.y - 68, '#ffe690', 24, 1.25);

        if (this.stage.isStormClimax) {
          audio.playGoldenWave();
          world.spawnRing(runner.x + 36, runner.y - 64, '#ffe89c', 280, 7);
          this.windState = 'idle';
          this.windPush = 0;
          this._damageBossFromParry(runner, audio, world, 12, '顶破风雪 +12%！快【挥剑】追斩！');
          if (!b.defeated) {
            b.x = Math.max(runner.x + 118, 330);
            b.y = GROUND_Y;
            b.chargeState = 'stagger';
            b.staggerTimer = b.stormPhase === 3 ? 1.55 : 1.75;
            b.staggerHitCooldown = 0.2;
            b.scale = 1;
          }
          return;
        }

        if (id === 3) audio.playQuake();
        const parryLabels = {
          1: '正面震退！趁机【挥剑】追击!',
          2: '正面拼刀震晕！快【挥剑】重击!',
          3: '硬抗崩山巨拳！快【挥剑】劈裂石甲!',
          4: '震碎焦糖外壳！趁结晶僵直【挥剑】重击!',
          5: '弹开星芒利爪！趁露核硬直【挥剑】斩断黑结!',
        };
        this._damageBossDirect(runner, audio, world, parryLabels[id] || '正面拼刀震晕！快【挥剑】重击!');
        if (!b.defeated) {
          b.x = Math.max(runner.x + 115, 325);
          b.y = GROUND_Y;
          b.chargeState = 'stagger';
          b.staggerTimer = b.enraged ? 1.95 : 2.2;
          b.staggerHitCooldown = 0.22;
          b.scale = 1;
        }
        return;
      }

      const bossHurt = { x: b.x - 62, y: b.y - 148, w: 124, h: 148 };
      if (overlap(runner.getHurtBox(), bossHurt)) {
        if (runner.isGuarding) {
          audio.playGuard();
          world.spawnBurst(runner.x + 30, runner.y - 60, '#e8ca89', 14);
          if (this.stage.isStormClimax) {
            runner.applyGuardBreak(0.55);
            b.resonance = Math.min(100, b.resonance + 3);
            world.spawnCallout(runner.x + 20, runner.y - 125, '顶风缓冲 +3%', '#ffe69c', 1.0);
            if (b.resonance >= 100) {
              this._triggerStormClear(runner, audio, world);
              return;
            }
          } else {
            runner.applyGuardBreak(0.65);
            world.triggerShake(6, 0.18);
            world.spawnCallout(runner.x + 20, runner.y - 125, '护盾震退！(破防冷却)', '#ffbe78', 1.0);
          }
        } else {
          const hitMsgs = {
            1: '被软泥滚压!',
            2: '被红晶撞飞!',
            3: '被巨拳砸退!',
            4: '被糖浆扑倒!',
            5: '被星爪俯冲斩中!',
            6: '被暴雪冲击击退!',
          };
          runner.takeDamage(audio, world, hitMsgs[id] || '被Boss撞击!');
          if (id === 6) this._applyStormBacklash(world);
        }
        b.chargeState = 'idle';
        b.scale = 1;
        b.y = GROUND_Y;
        b.attackTimer = (this.stage.isStormClimax ? 1.8 : 1.2) * enrageCd;
        return;
      }

      if (b.x <= 110 || b.chargeTimer <= 0) {
        b.chargeState = 'idle';
        b.scale = 1;
        b.attackTimer = (this.stage.isStormClimax ? 1.8 : 1.2) * enrageCd;
      }
      return;
    }

    // Idle state glides smoothly back to right-side home position
    b.x += (785 - b.x) * Math.min(1, dt * 4.5);
    b.y += (GROUND_Y - b.y) * Math.min(1, dt * 8);

    // Zero passive resonance in Stage 6: victory must be earned via parries, wind-guarding, and warm orbs
    if (this.stage.isStormClimax && !b.defeated && b.resonance >= 100) {
      this._triggerStormClear(runner, audio, world);
      return;
    }

    if (this.stage.isStormClimax && (this.pendingShots.length > 0 || this.mirrorPortals.length > 0 || this.iceSpires.length > 0)) {
      return;
    }

    b.attackTimer -= dt;
    if (b.attackTimer > 0) return;

    b.pose = 'attack';
    b.poseTimer = 0.56;
    const patCount = this.stage.isStormClimax ? 4 : 3;
    let pat;
    const useRandomPat = this.stage.isStormClimax ? b.stormPhase === 3 : b.enraged;
    if (useRandomPat) {
      const choices = Array.from({ length: patCount }, (_, idx) => idx).filter((p) => p !== b.lastPattern);
      pat = choices[Math.floor(Math.random() * choices.length)];
    } else {
      pat = b.pattern % patCount;
      b.pattern = (b.pattern + 1) % patCount;
    }
    b.lastPattern = pat;
    const id = this.stage.id;

    if (id === 1) {
      if (pat === 1) {
        b.chargeState = 'windup';
        b.chargeTimer = b.enraged ? 0.62 : 0.72;
        audio.playBossWindup();
        world.spawnCallout(b.x - 40, GROUND_Y - 195, '软泥膨胀滚压！瞬按【举盾】震退！', '#c6f480', 1.02);
      } else if (pat === 2 && b.hp <= 3) {
        if (b.enraged) {
          this._spawnBossWave('acidWave', -460 * enrageSpd);
        }
        this._spawnParabolicAcid(b.x - 65, -485 * enrageSpd, -385, 700);
        this.pendingShots.push({
          delay: 0.54,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this.boss.pose = 'attack';
              this.boss.poseTimer = 0.35;
              this._spawnParabolicAcid(this.boss.x - 65, -510 * enrageSpd, -290, 620);
            }
          },
        });
        b.attackTimer = 1.85 * enrageCd;
      } else {
        this._spawnParabolicAcid(b.x - 65, -480 * enrageSpd, -375, 690);
        b.attackTimer = 1.5 * enrageCd;
      }
    } else if (id === 2) {
      if (pat === 0) {
        b.chargeState = 'windup';
        b.chargeTimer = b.enraged ? 0.62 : 0.72;
        audio.playBossWindup();
        world.spawnCallout(b.x - 40, GROUND_Y - 205, '流星冲锋预警！亮金瞬间【举盾】拼刀！', '#ff9682', 1.04);
      } else if (pat === 1) {
        this.lasers.push({
          y: GROUND_Y - 38,
          warn: b.enraged ? 0.66 : 0.74,
          active: 0.3,
          fired: false,
          hit: false,
          startX: b.x - 60,
        });
        audio.playLaserWarn();
        world.spawnCallout(b.x - 40, GROUND_Y - 195, '⚠ 红晶激光不可格挡 · 【跳跃】躲避！', '#ff8e7a', 1.02);
        if (b.enraged) {
          this.pendingShots.push({
            delay: 0.62,
            fire: () => {
              if (this.boss && !this.boss.defeated) {
                this.boss.pose = 'attack';
                this.boss.poseTimer = 0.35;
                this._spawnBossProj('crimsonDisc', this.boss.x - 68, GROUND_Y - 118, -545, 19, true);
              }
            },
          });
        }
        b.attackTimer = 1.75 * enrageCd;
      } else {
        this._spawnBossWave('crimsonWave', -465 * enrageSpd);
        this.pendingShots.push({
          delay: 0.42,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this._spawnBossProj('crimsonDisc', this.boss.x - 68, GROUND_Y - 114, -515 * enrageSpd, 19, true);
            }
          },
        });
        b.attackTimer = 1.8 * enrageCd;
      }
    } else if (id === 3) {
      if (pat === 0) {
        b.chargeState = 'windup';
        b.chargeTimer = b.enraged ? 0.68 : 0.78;
        audio.playBossWindup();
        world.spawnCallout(b.x - 40, GROUND_Y - 205, '巨像蓄力崩山冲撞！亮金瞬间【举盾】硬抗！', '#f2e6cb', 1.04);
      } else if (pat === 1) {
        this.attacks.push({
          kind: 'roller',
          projKind: 'chalkDisc',
          bossShot: true,
          x: b.x - 68,
          y: GROUND_Y - 30,
          r: 30,
          vx: -475 * enrageSpd,
          vy: 0,
          phase: 0,
          parryable: false,
          reflected: false,
        });
        this.pendingShots.push({
          delay: 0.52,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this.boss.pose = 'attack';
              this.boss.poseTimer = 0.35;
              this._spawnBossProj('chalkDisc', this.boss.x - 68, GROUND_Y - 72, -490 * enrageSpd, 23, true);
            }
          },
        });
        b.attackTimer = 1.9 * enrageCd;
      } else {
        this._spawnBossProj('chalkDisc', b.x - 68, GROUND_Y - 72, -480 * enrageSpd, 23, true);
        this.pendingShots.push({
          delay: 0.44,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this.boss.pose = 'attack';
              this.boss.poseTimer = 0.35;
              this._spawnBossProj('chalkDisc', this.boss.x - 68, GROUND_Y - 102, -495 * enrageSpd, 23, true);
            }
          },
        });
        b.attackTimer = 1.8 * enrageCd;
      }
    } else if (id === 4) {
      if (pat === 0) {
        b.chargeState = 'windup';
        b.chargeTimer = b.enraged ? 0.68 : 0.78;
        audio.playBossWindup();
        world.spawnCallout(b.x - 40, GROUND_Y - 205, '沙漏蓄力鎏金突袭！定格刹那【举盾】震碎糖壳！', '#ffd46e', 1.04);
      } else if (pat === 1) {
        this.bouncePads.push({ x: b.x - 180, w: 82, triggered: false, squish: 0 });
        this._spawnBossWave('syrupWave', -465 * enrageSpd);
        this.pendingShots.push({
          delay: 0.52,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this._spawnBossWave('syrupWave', -480 * enrageSpd, 56);
            }
          },
        });
        b.attackTimer = 1.95 * enrageCd;
      } else {
        this.stickyZones.push({ x: b.x - 140, w: 150 });
        this.pendingShots.push({
          delay: 0.4,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this._spawnBossProj('caramelGlob', this.boss.x - 68, GROUND_Y - 72, -490 * enrageSpd, 21, true, { timeShift: true, slowPhase: 0 });
            }
          },
        });
        if (b.enraged) {
          this.pendingShots.push({
            delay: 0.98,
            fire: () => {
              if (this.boss && !this.boss.defeated) {
                this.boss.pose = 'attack';
                this.boss.poseTimer = 0.35;
                this._spawnBossProj('caramelGlob', this.boss.x - 68, GROUND_Y - 82, -520, 21, true, { timeShift: true, slowPhase: 0 });
              }
            },
          });
        }
        b.attackTimer = 1.9 * enrageCd;
      }
    } else if (id === 5) {
      if (pat === 0) {
        this._spawnBossProj('xCrystal', b.x - 68, GROUND_Y - 102, -455 * enrageSpd, 20, true, {
          baseY: GROUND_Y - 102, sineAmp: 52, sineFreq: 6.0, phaseOffset: 0, goldenCore: true,
        });
        this._spawnBossProj('xCrystal', b.x - 68, GROUND_Y - 102, -455 * enrageSpd, 19, false, {
          baseY: GROUND_Y - 102, sineAmp: 52, sineFreq: 6.0, phaseOffset: Math.PI, darkCore: true,
        });
        b.attackTimer = 1.8 * enrageCd;
      } else if (pat === 1) {
        b.chargeState = 'windup';
        b.chargeTimer = b.enraged ? 0.66 : 0.75;
        audio.playBossWindup();
        world.spawnCallout(b.x - 40, GROUND_Y - 210, '星渊蓄力俯冲斩！贴脸瞬间【举盾】弹开星爪！', '#d9c5ff', 1.04);
      } else {
        this._spawnBossProj('xCrystal', b.x - 68, GROUND_Y - 104, -485 * enrageSpd, 20, true, {
          baseY: GROUND_Y - 104, sineAmp: 56, sineFreq: 7.2, phaseOffset: 0, goldenCore: true,
        });
        this.pendingShots.push({
          delay: 0.44,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this.boss.pose = 'attack';
              this.boss.poseTimer = 0.35;
              this._spawnBossProj('xCrystal', this.boss.x - 68, GROUND_Y - 94, -490 * enrageSpd, 19, false, {
                baseY: GROUND_Y - 94, sineAmp: 46, sineFreq: 6.6, phaseOffset: Math.PI, darkCore: true,
              });
            }
          },
        });
        if (b.enraged) {
          this.pendingShots.push({
            delay: 0.86,
            fire: () => {
              if (this.boss && !this.boss.defeated) {
                this.boss.pose = 'attack';
                this.boss.poseTimer = 0.35;
                this._spawnBossProj('xCrystal', this.boss.x - 68, GROUND_Y - 108, -515, 20, true, {
                  baseY: GROUND_Y - 108, sineAmp: 44, sineFreq: 6.8, phaseOffset: 0.6, goldenCore: true,
                });
              }
            },
          });
        }
        b.attackTimer = 1.75 * enrageCd;
      }
    } else {
      // Stage 6 Storm Climax (3-Phase Climax: Spaced Cadence + True/Shadow Shards + Ice Spires + Mirror Portals)
      const phase = b.stormPhase || 1;
      if (pat === 0) {
        const volleys = phase === 1
          ? [{ dark: false, y: GROUND_Y - 72 }, { dark: true, y: GROUND_Y - 96 }]
          : phase === 2
            ? [{ dark: true, y: GROUND_Y - 74 }, { dark: false, y: GROUND_Y - 100 }]
            : [{ dark: false, y: GROUND_Y - 70 }, { dark: true, y: GROUND_Y - 98 }, { dark: false, y: GROUND_Y - 76 }];
        const stepDelay = phase === 1 ? 0.66 : phase === 2 ? 0.60 : 0.56;
        const speed = phase === 1 ? -465 : phase === 2 ? -495 : -520;
        volleys.forEach((shot, k) => {
          const fireAt = () => {
            if (this.boss && !this.boss.defeated) {
              this.boss.pose = 'attack';
              this.boss.poseTimer = 0.34;
              if (shot.dark) {
                this._spawnBossProj('mirrorShard', this.boss.x - 68, shot.y, speed, 21, false, { darkCore: true });
              } else {
                this._spawnBossProj('mirrorShard', this.boss.x - 68, shot.y, speed, 20, true);
              }
              if (k === 0) {
                world.spawnCallout(this.boss.x - 75, GROUND_Y - 196, '紫暗冰刃【挥剑】劈碎 · 亮镜【举盾】弹反！', '#d8d0ff', 1.0);
              }
            }
          };
          if (k === 0) fireAt();
          else this.pendingShots.push({ delay: stepDelay * k, fire: fireAt });
        });
        b.attackTimer = 1.6 * enrageCd;
      } else if (pat === 1) {
        // Stage 6 Exclusive: Erupting Glacial Ice Spires + Floating Dark Mirror Portals
        const x1 = Math.max(155, Math.min(390, runner.x + 14));
        const spireH = phase === 1 ? 94 : phase === 2 ? 100 : 108;
        if (phase === 1) {
          this.iceSpires.push(
            { x: x1, w: 58, h: spireH, warn: 0.78, erupt: 0.34, erupted: false, hit: false }
          );
        } else {
          const x2 = Math.min(545, x1 + 155);
          const warn1 = phase === 2 ? 0.72 : 0.66;
          const warn2 = phase === 2 ? 0.94 : 0.86;
          this.iceSpires.push(
            { x: x1, w: 58, h: spireH, warn: warn1, erupt: 0.34, erupted: false, hit: false },
            { x: x2, w: 58, h: spireH, warn: warn2, erupt: 0.34, erupted: false, hit: false }
          );
        }
        audio.playIceSpireWarn();
        this.warmOrbs.push({ x: b.x - 120, y: GROUND_Y - 178, r: 18, phase: 0, vx: -350 * enrageSpd });
        this.pendingShots.push({
          delay: phase === 2 ? 0.56 : 0.52,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              const pWarn = phase === 1 ? 0.72 : phase === 2 ? 0.66 : 0.60;
              this.mirrorPortals.push({
                x: this.boss.x - 210,
                y: GROUND_Y - 224,
                tx: runner.x + 12,
                ty: GROUND_Y - 62,
                warn: pWarn,
                life: 0.42,
                fired: false,
                phase: 0,
              });
              if (phase === 3) {
                this.mirrorPortals.push({
                  x: this.boss.x - 330,
                  y: GROUND_Y - 252,
                  tx: runner.x + 12,
                  ty: GROUND_Y - 62,
                  warn: 0.94,
                  life: 0.42,
                  fired: false,
                  phase: 1.4,
                });
              }
              audio.playMirrorPortalOpen();
              world.spawnCallout(this.boss.x - 95, GROUND_Y - 210, '暗镜折影 · 【跳跃】避冰刺并【举盾】弹反！', '#c8e4ff', 1.04);
            }
          },
        });
        b.attackTimer = 1.7 * enrageCd;
      } else if (pat === 2) {
        b.chargeState = 'windup';
        b.chargeTimer = phase === 3 ? 0.68 : 0.78;
        audio.playBossWindup();
        this.windState = 'active';
        this.windTimer = 1.9;
        this.windPush = phase === 3 ? 172 : 152;
        world.spawnCallout(b.x - 40, GROUND_Y - 205, '暴雪吞噬冲锋！亮金瞬按【举盾】顶破，再【挥剑】追斩！', '#cfe4ff', 1.04);
      } else {
        this._spawnBossWave('mistWave', -455 * enrageSpd, 52);
        this.warmOrbs.push({ x: b.x - 165, y: GROUND_Y - 166, r: 18, phase: 1.2, vx: -345 });
        if (phase === 1) {
          this.pendingShots.push({
            delay: 0.66,
            fire: () => {
              if (this.boss && !this.boss.defeated) {
                this.boss.pose = 'attack';
                this.boss.poseTimer = 0.34;
                this._spawnBossProj('mirrorShard', this.boss.x - 68, GROUND_Y - 76, -475, 20, true);
              }
            },
          });
        } else {
          this.windState = 'warn';
          this.windTimer = 0.65;
          this.pendingShots.push({
            delay: 0.62,
            fire: () => {
              if (this.boss && !this.boss.defeated) {
                this.boss.pose = 'attack';
                this.boss.poseTimer = 0.34;
                this._spawnBossProj('mirrorShard', this.boss.x - 68, GROUND_Y - 72, -495 * enrageSpd, 21, false, { darkCore: true });
              }
            },
          });
          this.pendingShots.push({
            delay: 1.24,
            fire: () => {
              if (this.boss && !this.boss.defeated) {
                this.boss.pose = 'attack';
                this.boss.poseTimer = 0.34;
                this._spawnBossProj('mirrorShard', this.boss.x - 68, GROUND_Y - 98, -505 * enrageSpd, 20, true);
              }
            },
          });
        }
        b.attackTimer = 1.65 * enrageCd;
      }
    }
  }

  _spawnBossWave(waveKind, vx, h = 48) {
    this.attacks.push({
      kind: 'wave',
      waveKind,
      bossShot: true,
      x: this.boss.x - 65,
      y: GROUND_Y,
      w: 80,
      h,
      vx,
      vy: 0,
      phase: 0,
      parryable: false,
      reflected: false,
    });
  }

  _spawnBossProj(projKind, x, y, vx, r, parryable, extra = {}) {
    this.attacks.push({
      kind: 'proj',
      projKind,
      bossShot: true,
      x,
      y,
      r,
      vx,
      vy: 0,
      phase: 0,
      parryable,
      reflected: false,
      ...extra,
    });
  }

  _spawnParabolicAcid(x, vx, vy, gravity) {
    this.attacks.push({
      kind: 'proj',
      projKind: 'acidGlob',
      bossShot: true,
      x,
      y: GROUND_Y - 88,
      r: 21,
      vx,
      vy,
      gravity,
      phase: 0,
      parryable: true,
      reflected: false,
    });
  }

  _damageBossDirect(runner, audio, world, label = null) {
    const b = this.boss;
    if (!b || b.defeated) return;
    b.pose = 'hurt';
    b.poseTimer = 0.55;
    b.hurtFlash = 0.25;
    runner.addScore(420, true);
    audio.playBossHit();
    world.triggerHitStop(0.08);
    world.triggerShake(10, 0.25);
    world.spawnBurst(b.x - 20, GROUND_Y - 95, this.stage.burstColor, 26, 1.15);
    world.spawnRing(b.x - 20, GROUND_Y - 95, '#ffe89c', 135, 4.5);

    b.hp = Math.max(0, b.hp - 1);
    if (b.hp <= 0) {
      b.defeated = true;
      b.defeatTimer = 0;
      b.chargeState = 'idle';
      this._clearAllHazards();
      this.progress = 1;
      audio.playGoldenWave();
      world.triggerSlowMo(0.68, 0.24);
      world.triggerFlash(this.stage.burstColor, 0.6);
      world.spawnBurst(b.x, GROUND_Y - 100, this.stage.burstColor, 46, 1.4);
      world.spawnCallout(480, 185, `${this.stage.clearTitle}！`, '#ffe99c', 1.25);
      this.whisper = this.stage.clearDesc;
    } else {
      world.spawnCallout(b.x, GROUND_Y - 210, label || `重击弱点 (${b.hp}/${b.maxHp})`, '#ffe89c', 1.08);
    }
  }

  _damageBossFromParry(runner, audio, world, customBonus = null, customLabel = null) {
    const b = this.boss;
    if (!b || b.defeated) return;
    b.pose = 'hurt';
    b.poseTimer = 0.55;
    b.hurtFlash = 0.22;
    runner.addScore(350, true);
    audio.playBossHit();
    world.triggerHitStop(0.07);
    world.triggerShake(9, 0.24);
    world.spawnBurst(b.x - 20, GROUND_Y - 95, this.stage.burstColor, 24, 1.1);
    world.spawnRing(b.x - 20, GROUND_Y - 95, '#ffe89c', 120, 4);

    if (this.stage.isStormClimax) {
      const gain = customBonus ?? 24;
      b.resonance = Math.min(100, b.resonance + gain);
      world.spawnCallout(b.x, GROUND_Y - 210, customLabel || `暖光共鸣 ${Math.round(b.resonance)}%`, '#ffe89c', 1.08);
      if (b.resonance >= 100) {
        this._triggerStormClear(runner, audio, world);
      }
    } else {
      b.hp = Math.max(0, b.hp - 1);
      if (b.hp <= 0) {
        b.defeated = true;
        b.defeatTimer = 0;
        b.chargeState = 'idle';
        this._clearAllHazards();
        this.progress = 1;
        audio.playGoldenWave();
        world.triggerSlowMo(0.68, 0.24);
        world.triggerFlash(this.stage.burstColor, 0.6);
        world.spawnBurst(b.x, GROUND_Y - 100, this.stage.burstColor, 46, 1.4);
        world.spawnCallout(480, 185, `${this.stage.clearTitle}！`, '#ffe99c', 1.25);
        this.whisper = this.stage.clearDesc;
      } else {
        world.spawnCallout(b.x, GROUND_Y - 210, customLabel || `命中弱点 (${b.hp}/${b.maxHp})`, '#ffe89c', 1.05);
      }
    }
  }

  _triggerStormClear(runner, audio, world) {
    const b = this.boss;
    if (!b || b.defeated) return;
    b.hp = 0;
    b.defeated = true;
    b.defeatTimer = 0;
    this._clearAllHazards();
    this.progress = 0.92;
    audio.playGoldenWave();
    world.triggerSlowMo(0.68, 0.24);
    world.triggerFlash('#fff2c4', 0.72);
    world.spawnRing(runner.x + 20, runner.y - 60, '#ffe89c', 520, 8);
    world.spawnBurst(b.x, GROUND_Y - 110, '#ffe7a0', 48, 1.4);
    world.spawnCallout(480, 180, '暖光共鸣 · 推开风雪！', '#ffe99c', 1.3);
    this.whisper = '金色光环推开了黑云与碎镜，远方的树根圣所透出晨光！';
  }

  _updateSanctuary(dt, runner, audio, world, onClear) {
    const s = this.sanctuary;
    if (!s.arrived) {
      this.speed = Math.max(0, this.speed - 180 * dt);
      s.cradleX -= 160 * dt;
      if (s.cradleX <= 670) {
        s.cradleX = 670;
        runner.x += 135 * dt;
        this.whisper = '小琳放下长剑与盾牌，一步步走到摇篮旁……';
        if (runner.x >= 560) {
          s.arrived = true;
          s.timer = 0;
          this.progress = 1;
          audio.playEmbraceChord();
          world.triggerFlash('#fff1c7', 0.65);
          world.spawnBurst(s.cradleX, GROUND_Y - 58, '#ffe89c', 42);
          this.whisper = '终于，抱住你。';
        }
      }
    } else {
      s.timer += dt;
      if (s.timer >= 2.2 && !this.cleared) {
        this.cleared = true;
        onClear();
      }
    }
  }

  _updateWorldEntities(dt, effSpeed, runner, audio, world) {
    const hurtBox = runner.getHurtBox();
    const slashBox = runner.getSlashBox();
    const parryZone = { x: runner.x - 10, y: runner.y - 114, w: 80, h: 114 };

    // Gaps
    for (let i = this.gaps.length - 1; i >= 0; i -= 1) {
      this.gaps[i].x -= effSpeed * dt;
      if (this.gaps[i].x + this.gaps[i].w < -60) this.gaps.splice(i, 1);
    }

    // Platforms (Stage 1 Moss & Lily, Stage 3 Crumbling Chalk Slabs, Stage 5 Starlight Slabs)
    for (let i = this.platforms.length - 1; i >= 0; i -= 1) {
      const p = this.platforms[i];
      p.x -= effSpeed * dt;
      p.phase += dt * 3;
      if (p.style === 'chalk') {
        if (p.triggered && !p.dropped) {
          p.crumbleTimer -= dt;
          if (Math.random() < dt * 20) {
            world.spawnBurst(p.x + p.w * Math.random(), p.y + 12, '#efe2c6', 1, 0.4);
          }
          if (p.crumbleTimer <= 0) {
            p.dropped = true;
            p.vy = 140;
            world.spawnDebris(p.x + p.w * 0.5, p.y + 8, this.stage.debrisColors);
            audio.playLand();
          }
        } else if (p.dropped) {
          p.y += p.vy * dt;
          p.vy += 1200 * dt;
        }
      }
      if (p.x + p.w < -80 || p.y > 580) this.platforms.splice(i, 1);
    }

    // Pools
    for (let i = this.pools.length - 1; i >= 0; i -= 1) {
      const p = this.pools[i];
      p.x -= effSpeed * dt;
      const pBox = { x: p.x + 14, y: GROUND_Y - 12, w: p.w - 28, h: 16 };
      if (overlap(hurtBox, pBox)) {
        runner.takeDamage(audio, world, this.stage.hurtPoolMsg);
        this.stormParryStreak = 0;
      }
      if (p.x + p.w < -60) this.pools.splice(i, 1);
    }

    // Erupting Acid Geysers (Stage 1)
    for (let i = this.geysers.length - 1; i >= 0; i -= 1) {
      const g = this.geysers[i];
      g.x -= effSpeed * dt;
      g.cycle = (g.cycle + dt) % g.period;
      const activeRatio = g.cycle > g.period * 0.55 ? Math.sin(((g.cycle - g.period * 0.55) / (g.period * 0.45)) * Math.PI) : 0;
      g.activeH = activeRatio * g.eruptH;
      if (g.activeH > 26) {
        const gBox = { x: g.x - g.w * 0.28, y: GROUND_Y - g.activeH, w: g.w * 0.56, h: g.activeH };
        if (overlap(hurtBox, gBox)) {
          runner.takeDamage(audio, world, '酸液喷发灼伤!');
        }
      }
      if (g.x < -80) this.geysers.splice(i, 1);
    }

    // Sticky Amber Zones (Stage 4 - non-lethal slowdown)
    for (let i = this.stickyZones.length - 1; i >= 0; i -= 1) {
      const z = this.stickyZones[i];
      z.x -= effSpeed * dt;
      if (runner.onGround && runner.x > z.x + 8 && runner.x < z.x + z.w - 8 && runner.y >= GROUND_Y - 6) {
        runner.applySticky(1.05, world);
      }
      if (z.x + z.w < -60) this.stickyZones.splice(i, 1);
    }

    // Crimson Boost Pads (Stage 2)
    for (let i = this.boostPads.length - 1; i >= 0; i -= 1) {
      const p = this.boostPads[i];
      p.x -= effSpeed * dt;
      if (!p.triggered && runner.onGround && runner.x > p.x + 8 && runner.x < p.x + p.w) {
        p.triggered = true;
        runner.triggerBoost(1.45, audio, world);
      }
      if (p.x + p.w < -60) this.boostPads.splice(i, 1);
    }

    // Amber Honey Bounce Pads (Stage 4)
    for (let i = this.bouncePads.length - 1; i >= 0; i -= 1) {
      const p = this.bouncePads[i];
      p.x -= effSpeed * dt;
      if (p.squish > 0) p.squish = Math.max(0, p.squish - dt * 4.5);
      if (
        !p.triggered
        && runner.vy >= -40
        && runner.x > p.x - 10
        && runner.x < p.x + p.w + 10
        && runner.y >= GROUND_Y - 38
        && runner.y <= GROUND_Y + 12
      ) {
        p.triggered = true;
        p.squish = 1;
        runner.triggerBounce(-835, audio, world);
        runner.addWarmth(10, audio, world, !runner.isBursting);
      }
      if (p.x + p.w < -60) this.bouncePads.splice(i, 1);
    }

    // Cosmic Gravity Rings (Stage 5)
    for (let i = this.gravityRings.length - 1; i >= 0; i -= 1) {
      const r = this.gravityRings[i];
      r.x -= effSpeed * dt;
      r.phase += dt * 4;
      const rBox = { x: r.x - r.r, y: r.y - r.r, w: r.r * 2, h: r.r * 2 };
      if (!r.triggered && overlap(hurtBox, rBox)) {
        r.triggered = true;
        runner.triggerLowGrav(3.2, audio, world);
        runner.addWarmth(12, audio, world, !runner.isBursting);
      }
      if (r.x + r.r < -60) this.gravityRings.splice(i, 1);
    }

    // Husband Shield Rescue Heal Orbs (All 6 stages)
    for (let i = this.healOrbs.length - 1; i >= 0; i -= 1) {
      const o = this.healOrbs[i];
      o.phase += dt * 5;
      o.x += (o.vx || -260) * dt;
      const oBox = { x: o.x - o.r - 10, y: o.y - o.r - 10, w: (o.r + 10) * 2, h: (o.r + 10) * 2 };
      if (overlap(hurtBox, oBox)) {
        if (runner.hearts < runner.maxHearts) {
          runner.hearts += 1;
          world.spawnCallout(o.x, o.y - 24, '暖心守护 +1♥', '#ffe99c', 1.05);
        } else {
          runner.addScore(250, true);
        }
        runner.addWarmth(25, audio, world, !runner.isBursting);
        audio.playHeal();
        world.spawnBurst(o.x, o.y, '#ffe89c', 16);
        this.healOrbs.splice(i, 1);
        continue;
      }
      if (o.x < -60) this.healOrbs.splice(i, 1);
    }

    // Terrain Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const o = this.obstacles[i];
      o.x -= effSpeed * dt;
      const oBox = { x: o.x - o.w * 0.44, y: o.y + 8, w: o.w * 0.88, h: o.h - 8 };

      if ((runner.isBursting || slashBox) && overlap(runner.isBursting ? hurtBox : slashBox, oBox)) {
        runner.rootsCleared += 1;
        runner.addScore(200, true);
        runner.addWarmth(14, audio, world, !runner.isBursting);
        audio.playSlashBreak();
        world.triggerHitStop(0.05);
        world.triggerShake(6, 0.16);
        world.spawnDebris(o.x, o.y + o.h * 0.5, this.stage.debrisColors);
        world.spawnDiamondSparks(o.x, o.y + o.h * 0.4, '#ffe9a8', 7, 0.95);
        world.spawnCallout(o.x, o.y - 10, runner.isBursting ? `暖光冲碎${this.stage.obstacleName}!` : `劈开${this.stage.obstacleName}!`, this.stage.accent, 1.05);
        this.obstacles.splice(i, 1);
        continue;
      }

      if (overlap(hurtBox, oBox)) {
        runner.takeDamage(audio, world, this.stage.hurtObstacleMsg);
        this.stormParryStreak = 0;
        world.spawnDebris(o.x, o.y + o.h * 0.5, this.stage.debrisColors);
        this.obstacles.splice(i, 1);
        continue;
      }

      if (o.x < -80) this.obstacles.splice(i, 1);
    }

    // Air Hazards (Crimson hanging spikes, Caramel drips, Sine crystal floats, Ice mirrors)
    for (let i = this.airHazards.length - 1; i >= 0; i -= 1) {
      const h = this.airHazards[i];
      h.x -= effSpeed * dt;
      h.phase += dt * (h.sineFreq || 3);
      if (h.sineAmp) {
        h.y = h.baseY + Math.sin(h.phase) * h.sineAmp;
      }
      const hBox = { x: h.x - h.w * 0.4, y: h.y - h.h * 0.45, w: h.w * 0.8, h: h.h * 0.9 };

      if ((runner.isBursting || (h.slashable && slashBox)) && overlap(runner.isBursting ? hurtBox : slashBox, hBox)) {
        runner.addScore(220, true);
        runner.addWarmth(14, audio, world, !runner.isBursting);
        audio.playSlashBreak();
        world.triggerHitStop(0.045);
        world.spawnDebris(h.x, h.y, this.stage.debrisColors);
        world.spawnDiamondSparks(h.x, h.y, '#ffe9a8', 7, 0.95);
        world.spawnCallout(h.x, h.y - 26, runner.isBursting ? '暖光冲碎!' : '凌空斩碎!', this.stage.accent, 0.98);
        this.airHazards.splice(i, 1);
        continue;
      }

      if (overlap(hurtBox, hBox)) {
        runner.takeDamage(audio, world, '撞上空中晶刺!');
        this.stormParryStreak = 0;
        world.spawnDebris(h.x, h.y, this.stage.debrisColors);
        this.airHazards.splice(i, 1);
        continue;
      }

      if (h.x < -80) this.airHazards.splice(i, 1);
    }

    // Falling Chalk Rocks (Stage 3)
    for (let i = this.fallingRocks.length - 1; i >= 0; i -= 1) {
      const r = this.fallingRocks[i];
      r.phase += dt * 7;
      if (!this.boss) {
        r.x -= effSpeed * dt;
        if (r.x < 680) r.dropping = true;
      } else {
        r.dropping = true;
      }

      if (r.dropping) {
        r.y += r.vy * dt;
      }

      const rBox = { x: r.x - r.r, y: r.y - r.r, w: r.r * 2, h: r.r * 2 };
      if (r.goldenParry && runner.isParrying && overlap(parryZone, rBox)) {
        runner.perfectParries += 1;
        runner.addScore(320, true);
        audio.playPerfectParry(Math.min(4, Math.max(1, runner.combo)));
        world.spawnParryFlare(runner.x + 34, runner.y - 64, 1.0);
        world.spawnDiamondSparks(runner.x + 34, runner.y - 64, '#ffe99c', 10, 1.0);
        world.spawnCallout(runner.x + 22, runner.y - 130, '反弹落石!', '#ffe999', 1.15);
        this.attacks.push({
          kind: 'proj',
          projKind: 'chalkDisc',
          bossShot: true,
          x: r.x,
          y: Math.min(GROUND_Y - 75, r.y),
          r: r.r,
          vx: 800,
          vy: (GROUND_Y - 105 - Math.min(GROUND_Y - 75, r.y)) * 1.3,
          phase: r.phase,
          parryable: false,
          reflected: true,
        });
        this.fallingRocks.splice(i, 1);
        continue;
      }

      if (r.slashable && slashBox && overlap(slashBox, rBox)) {
        runner.addScore(180, true);
        audio.playSlashBreak();
        world.spawnDebris(r.x, r.y, this.stage.debrisColors);
        this.fallingRocks.splice(i, 1);
        continue;
      }

      if (overlap(hurtBox, rBox)) {
        runner.takeDamage(audio, world, '被落石砸中!');
        world.spawnDebris(r.x, r.y, this.stage.debrisColors);
        this.fallingRocks.splice(i, 1);
        continue;
      }

      if (r.y >= GROUND_Y - 6) {
        world.spawnDebris(r.x, GROUND_Y - 10, this.stage.debrisColors);
        this.fallingRocks.splice(i, 1);
      } else if (r.x < -80) {
        this.fallingRocks.splice(i, 1);
      }
    }

    // Unblockable Low Crimson Lasers (Stage 2 exclusive) - must jump over
    for (let i = this.lasers.length - 1; i >= 0; i -= 1) {
      const l = this.lasers[i];
      if (l.warn > 0) {
        l.warn -= dt;
      } else {
        if (!l.fired) {
          l.fired = true;
          audio.playLaserFire();
        }
        l.active -= dt;
        const lBox = { x: 0, y: l.y - 13, w: l.startX, h: 26 };
        if (!l.hit && overlap(hurtBox, lBox)) {
          l.hit = true;
          const shielding = runner.isGuarding || runner.isParrying;
          const msg = shielding ? '激光穿透护盾！请【跳跃】躲避！' : '被红晶激光扫中！';
          runner.takeDamage(audio, world, msg);
        }
        if (l.active <= 0) this.lasers.splice(i, 1);
      }
    }

    // Erupting Glacial Ice Spires (Stage 6 exclusive) - pierce shields from below, jump over
    for (let i = this.iceSpires.length - 1; i >= 0; i -= 1) {
      const sp = this.iceSpires[i];
      if (sp.warn > 0) {
        sp.warn -= dt;
      } else {
        if (!sp.erupted) {
          sp.erupted = true;
          audio.playIceSpireErupt();
          world.triggerShake(4, 0.14);
          world.spawnBurst(sp.x, GROUND_Y - 12, '#cceeff', 14);
          world.spawnDiamondSparks(sp.x, GROUND_Y - 26, '#d6f4ff', 10, 0.95);
        }
        sp.erupt -= dt;
        const sBox = {
          x: sp.x - sp.w * 0.4,
          y: GROUND_Y - sp.h * 0.92,
          w: sp.w * 0.8,
          h: sp.h * 0.92,
        };
        if (!sp.hit && overlap(hurtBox, sBox)) {
          sp.hit = true;
          this._applyStormBacklash(world);
          const shielding = runner.isGuarding || runner.isParrying;
          runner.takeDamage(audio, world, shielding ? '脚下冰刺穿透护盾！请【跳跃】躲避！' : '被地下寒霜冰刺穿伤！');
        }
        if (sp.erupt <= 0) this.iceSpires.splice(i, 1);
      }
    }

    // Floating Dark Mirror Portals (Stage 6 exclusive) - aimed parryable shards
    for (let i = this.mirrorPortals.length - 1; i >= 0; i -= 1) {
      const p = this.mirrorPortals[i];
      p.phase += dt * 7;
      if (p.warn > 0) {
        p.warn -= dt;
        if (p.warn > 0.18) {
          p.tx = runner.x + 12;
          p.ty = GROUND_Y - 62;
        }
      } else {
        if (!p.fired) {
          p.fired = true;
          audio.playMirrorPortalFire();
          const dx = p.tx - p.x;
          const dy = p.ty - p.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const spd = this.boss && this.boss.enraged ? 600 : 540;
          if (this.boss) {
            this.boss.pose = 'attack';
            this.boss.poseTimer = 0.28;
          }
          this._spawnBossProj('mirrorShard', p.x, p.y, (dx / dist) * spd, 20, true, {
            vy: (dy / dist) * spd,
          });
          world.spawnRing(p.x, p.y, '#9fd6ff', 58, 3);
          world.spawnBurst(p.x, p.y, '#b6dcff', 10);
        }
        p.life -= dt;
        if (p.life <= 0) this.mirrorPortals.splice(i, 1);
      }
    }

    // Warm Light Orbs (Stage 6 airborne resonance pickups)
    for (let i = this.warmOrbs.length - 1; i >= 0; i -= 1) {
      const o = this.warmOrbs[i];
      o.phase += dt * 5;
      o.x += (o.vx || -effSpeed) * dt;
      const oBox = { x: o.x - o.r - 8, y: o.y - o.r - 8, w: (o.r + 8) * 2, h: (o.r + 8) * 2 };
      if (overlap(hurtBox, oBox)) {
        runner.addScore(220, true);
        audio.playCoin(runner.combo);
        world.spawnBurst(o.x, o.y, '#ffe89c', 14);
        if (this.boss && this.stage.isStormClimax) {
          this.boss.resonance = Math.min(100, this.boss.resonance + 5);
          world.spawnCallout(o.x, o.y - 24, '吸收暖光 +5%', '#ffe99c', 1.0);
          if (this.boss.resonance >= 100) {
            this._triggerStormClear(runner, audio, world);
            return;
          }
        }
        this.warmOrbs.splice(i, 1);
        continue;
      }
      if (o.x < -60) this.warmOrbs.splice(i, 1);
    }

    // Boss & Stray Attacks (Projectiles, Ground Waves, Rollers)
    for (let i = this.attacks.length - 1; i >= 0; i -= 1) {
      const a = this.attacks[i];
      a.phase += dt * 9.5;

      if (a.reflected) {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (this.boss && !this.boss.defeated && a.x >= this.boss.x - 65) {
          if (this.stage.isStormClimax) {
            this.stormParryStreak += 1;
            const bonus = this.stormParryStreak >= 3 ? 9 : this.stormParryStreak === 2 ? 7 : 5;
            const label = this.stormParryStreak >= 2 ? `连环共鸣 +${bonus}%!` : `暖光共鸣 +${bonus}%`;
            this._damageBossFromParry(runner, audio, world, bonus, label);
          } else {
            this._damageBossFromParry(runner, audio, world);
          }
          this.attacks.splice(i, 1);
          continue;
        }
        if (a.x > 1060) this.attacks.splice(i, 1);
        continue;
      }

      // Movement by attack type
      if (a.kind === 'wave') {
        a.x += (a.bossShot ? a.vx : -effSpeed + a.vx) * dt;
      } else if (a.kind === 'roller') {
        a.x += (a.bossShot ? a.vx : -effSpeed + a.vx) * dt;
      } else {
        let speedScale = 1;
        if (a.timeShift && a.x <= 465 && a.slowPhase < 0.52) {
          a.slowPhase += dt;
          speedScale = 0.1;
          if (!a.timePulseTriggered) {
            a.timePulseTriggered = true;
            if (this.boss) world.triggerSlowMo(0.2, 0.55);
            world.spawnRing(a.x, a.y, '#ffe994', 95, 3.5);
            world.spawnCallout(a.x, a.y - 46, '鎏金定格 · 瞬按【举盾】!', '#ffe994', 0.96);
          }
        } else if (a.timeShift && a.slowPhase >= 0.52) {
          speedScale = 1.32;
        }
        const vx = a.bossShot ? a.vx * speedScale : -effSpeed + a.vx * 0.45 * speedScale;
        a.x += vx * dt;
        if (a.gravity) {
          a.vy += a.gravity * dt;
          a.y += a.vy * dt;
          if (a.y > GROUND_Y - a.r) {
            a.y = GROUND_Y - a.r;
            a.vy = -Math.abs(a.vy) * 0.45;
          }
        } else if (a.sineAmp) {
          a.y = a.baseY + Math.sin(a.phase * (a.sineFreq / 9.5) + (a.phaseOffset || 0)) * a.sineAmp;
        } else if (a.vy) {
          a.y += a.vy * dt;
        }
      }

      const aBox = a.kind === 'wave'
        ? { x: a.x - a.w * 0.44, y: a.y - a.h * 0.85, w: a.w * 0.88, h: a.h * 0.85 }
        : { x: a.x - a.r, y: a.y - a.r, w: a.r * 2, h: a.r * 2 };

      if (slashBox && a.darkCore && overlap(slashBox, aBox)) {
        runner.addScore(200, true);
        runner.addWarmth(14, audio, world, !runner.isBursting);
        audio.playSlashBreak();
        world.spawnDebris(a.x, a.y, this.stage.debrisColors);
        world.spawnDiamondSparks(a.x, a.y, '#e8d4ff', 7, 0.95);
        if (this.boss && !this.boss.defeated && this.stage.isStormClimax) {
          this.boss.resonance = Math.min(100, this.boss.resonance + 2);
          world.spawnCallout(a.x, a.y - 26, '斩碎暗影冰刃 +2%!', '#d8b6ff', 1.0);
          if (this.boss.resonance >= 100) {
            this._triggerStormClear(runner, audio, world);
            return;
          }
        } else {
          world.spawnCallout(a.x, a.y - 26, '斩碎暗晶!', '#d8b6ff', 1.0);
        }
        this.attacks.splice(i, 1);
        continue;
      }

      if (a.parryable && runner.isParrying && overlap(parryZone, aBox)) {
        runner.perfectParries += 1;
        runner.addScore(a.timeShift ? 400 : 300, true);
        runner.addWarmth(a.timeShift ? 30 : 20, audio, world, !runner.isBursting);
        audio.playPerfectParry(Math.min(4, Math.max(1, runner.combo)));
        world.triggerHitStop(0.065);
        world.triggerShake(7, 0.2);
        world.spawnParryFlare(runner.x + 36, runner.y - 64, a.timeShift ? 1.28 : 1.08);
        world.spawnRing(runner.x + 34, runner.y - 64, '#ffe89c', 115, 5);
        world.spawnDiamondSparks(runner.x + 36, runner.y - 64, '#ffe99c', 12, 1.1);
        world.spawnBurst(runner.x + 34, runner.y - 64, '#ffe690', 14);
        world.spawnCallout(runner.x + 22, runner.y - 130, a.timeShift ? '时停破盾弹反!' : '完美弹反!', '#ffe999', 1.15);

        if (this.boss) {
          a.reflected = true;
          a.gravity = 0;
          a.sineAmp = 0;
          a.vx = 810;
          a.vy = (GROUND_Y - 105 - a.y) * 1.4;
        } else {
          this.attacks.splice(i, 1);
        }
        continue;
      }

      if (overlap(hurtBox, aBox)) {
        if (a.parryable && runner.isGuarding) {
          audio.playGuard();
          world.spawnBurst(runner.x + 30, runner.y - 60, '#e8ca89', 10);
          if (this.boss && this.stage.isStormClimax) {
            this.boss.resonance = Math.min(100, this.boss.resonance + 2);
            world.spawnCallout(runner.x + 20, runner.y - 122, '暖光护盾 +2%', '#ffe69c', 0.96);
            if (this.boss.resonance >= 100) {
              this._triggerStormClear(runner, audio, world);
              return;
            }
          } else {
            world.spawnCallout(runner.x + 20, runner.y - 122, '盾牌格挡', '#e8ca89', 0.92);
          }
          this.attacks.splice(i, 1);
        } else {
          this._applyStormBacklash(world);
          const msg = a.darkCore
            ? ((runner.isGuarding || runner.isParrying) ? '暗影冰刃破盾！请【挥剑】劈碎或【跳跃】！' : '被暗影冰刃斩伤！')
            : a.kind === 'wave' ? '被冲击波及!' : a.kind === 'roller' ? '被滚石撞伤!' : '被飞弹命中!';
          runner.takeDamage(audio, world, msg);
          this.attacks.splice(i, 1);
        }
        continue;
      }

      if (a.x < -80 || a.x > 1060 || a.y > GROUND_Y + 40 || a.y < -80) this.attacks.splice(i, 1);
    }
  }

  /* ---------- Renderers ---------- */

  draw(ctx, assets, world, runner = null) {
    if (!this.stage) return;

    // Sticky Amber Zones (Stage 4 glossy wavy honey glaze)
    for (const z of this.stickyZones) {
      ctx.save();
      const grad = ctx.createLinearGradient(z.x, GROUND_Y - 5, z.x + z.w, GROUND_Y + 9);
      grad.addColorStop(0, 'rgba(182, 98, 18, 0.25)');
      grad.addColorStop(0.25, 'rgba(246, 178, 52, 0.92)');
      grad.addColorStop(0.5, 'rgba(255, 226, 132, 0.96)');
      grad.addColorStop(0.75, 'rgba(246, 178, 52, 0.92)');
      grad.addColorStop(1, 'rgba(182, 98, 18, 0.25)');
      ctx.fillStyle = grad;
      ctx.shadowColor = '#f5b33d';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(z.x, GROUND_Y + 4);
      for (let t = 0; t <= 8; t += 1) {
        const px = z.x + (z.w * t) / 8;
        const py = GROUND_Y - 3 - Math.sin(this.songTime * 5 + t * 1.1) * 2.2;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(z.x + z.w, GROUND_Y + 6);
      ctx.closePath();
      ctx.fill();

      // Inked storybook contour + glossy honey rim highlight
      ctx.shadowBlur = 0;
      ctx.beginPath();
      for (let t = 0; t <= 8; t += 1) {
        const px = z.x + (z.w * t) / 8;
        const py = GROUND_Y - 3 - Math.sin(this.songTime * 5 + t * 1.1) * 2.2;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(88, 38, 6, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 206, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = '#fff4be';
      for (let b = 0; b < 3; b += 1) {
        const bx = z.x + z.w * (0.22 + b * 0.28);
        const bp = (this.songTime * 1.1 + b * 0.35) % 1;
        ctx.globalAlpha = 1 - bp;
        ctx.beginPath();
        ctx.arc(bx, GROUND_Y - 2 - bp * 12, 2.5 + (1 - bp) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Erupting Acid Geysers (Stage 1 hand-painted splash sprite)
    const geyserImg = assets.get('sprite:prop_geyser');
    for (const g of this.geysers) {
      ctx.save();
      ctx.fillStyle = 'rgba(34, 52, 20, 0.72)';
      ctx.beginPath();
      ctx.ellipse(g.x, GROUND_Y + 4, g.w * 0.46, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      if (geyserImg && geyserImg.naturalWidth > 0) {
        const ratio = Math.max(0.22, g.activeH / g.eruptH);
        const fullH = 148;
        const fullW = fullH * (geyserImg.naturalWidth / geyserImg.naturalHeight);
        const drawH = fullH * ratio;
        if (g.activeH > 18) {
          ctx.shadowColor = '#b7f25c';
          ctx.shadowBlur = 14;
        }
        const sy = Math.max(0, Math.round(geyserImg.naturalHeight * (1 - ratio)));
        const sh = Math.max(2, geyserImg.naturalHeight - sy);
        ctx.drawImage(geyserImg, 0, sy, geyserImg.naturalWidth, sh, g.x - fullW * 0.5, GROUND_Y - drawH + 8, fullW, drawH);
      }
      if (g.activeH <= 18) {
        ctx.fillStyle = '#d4ff72';
        ctx.beginPath();
        ctx.arc(g.x + Math.sin(this.songTime * 12) * 8, GROUND_Y - 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Crimson Boost Pads (Stage 2 hand-painted basalt rune pad + animated speed chevrons)
    const boostImg = assets.get('sprite:prop_crimson_boost');
    for (const p of this.boostPads) {
      ctx.save();
      const padW = p.w + 14;
      const glow = ctx.createRadialGradient(p.x + p.w * 0.5, GROUND_Y - 2, 6, p.x + p.w * 0.5, GROUND_Y - 2, padW * 0.65);
      glow.addColorStop(0, 'rgba(255, 114, 92, 0.52)');
      glow.addColorStop(1, 'rgba(255, 114, 92, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(p.x + p.w * 0.5, GROUND_Y - 2, padW * 0.62, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      if (boostImg && boostImg.naturalWidth > 0) {
        const dh = padW * (boostImg.naturalHeight / boostImg.naturalWidth);
        ctx.drawImage(boostImg, p.x - 7, GROUND_Y - dh * 0.72, padW, dh);
      } else {
        const grad = ctx.createLinearGradient(p.x, GROUND_Y - 6, p.x + p.w, GROUND_Y + 6);
        grad.addColorStop(0, 'rgba(218, 38, 62, 0.2)');
        grad.addColorStop(0.5, 'rgba(255, 114, 96, 0.92)');
        grad.addColorStop(1, 'rgba(255, 224, 132, 0.95)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(p.x, GROUND_Y - 4, p.w, 9, 5);
        ctx.fill();
      }

      // Animated forward chevrons & trailing sparks
      ctx.strokeStyle = 'rgba(255, 236, 178, 0.9)';
      ctx.shadowColor = '#ff7258';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.4;
      for (let c = 0; c < 3; c += 1) {
        const cx = p.x + 18 + c * 32 + ((this.songTime * 95) % 24);
        if (cx < p.x + p.w - 10) {
          ctx.beginPath();
          ctx.moveTo(cx - 7, GROUND_Y - 16);
          ctx.lineTo(cx, GROUND_Y - 10);
          ctx.lineTo(cx - 7, GROUND_Y - 4);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Amber Honey Bounce Cushions (Stage 4)
    const bounceImg = assets.get('sprite:prop_amber_bounce');
    for (const p of this.bouncePads) {
      ctx.save();
      const cx = p.x + p.w * 0.5;
      const sx = 1 + p.squish * 0.24;
      const sy = 1 - p.squish * 0.34;
      const glow = ctx.createRadialGradient(cx, GROUND_Y - 12, 6, cx, GROUND_Y - 12, p.w * 0.68);
      glow.addColorStop(0, 'rgba(255, 224, 118, 0.56)');
      glow.addColorStop(1, 'rgba(255, 224, 118, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, GROUND_Y - 12, p.w * 0.68, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(cx, GROUND_Y + 4);
      ctx.scale(sx, sy);
      if (bounceImg && bounceImg.naturalWidth > 0) {
        const dw = p.w + 16;
        const dh = dw * (bounceImg.naturalHeight / bounceImg.naturalWidth);
        ctx.drawImage(bounceImg, -dw * 0.5, -dh + 4, dw, dh);
      } else {
        ctx.fillStyle = '#f8b938';
        ctx.beginPath();
        ctx.ellipse(0, -18, p.w * 0.48, 22, 0, Math.PI, 0);
        ctx.fill();
      }
      ctx.restore();
    }

    // Cosmic Gravity Rings (Stage 5)
    const ringImg = assets.get('sprite:prop_gravity_ring');
    for (const r of this.gravityRings) {
      ctx.save();
      const floatY = r.y + Math.sin(r.phase) * 5;
      const aura = ctx.createRadialGradient(r.x, floatY, 8, r.x, floatY, r.r * 1.45);
      aura.addColorStop(0, r.triggered ? 'rgba(168, 240, 255, 0.55)' : 'rgba(184, 166, 255, 0.42)');
      aura.addColorStop(1, 'rgba(184, 166, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(r.x, floatY, r.r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      if (ringImg && ringImg.naturalWidth > 0) {
        const dh = r.r * 2.15;
        const dw = dh * (ringImg.naturalWidth / ringImg.naturalHeight);
        ctx.drawImage(ringImg, r.x - dw * 0.5, floatY - dh * 0.5, dw, dh);
      } else {
        ctx.strokeStyle = '#c8b8ff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(r.x, floatY, r.r * 0.55, r.r, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Subtle upward levitation sparkle chevrons inside/above ring
      ctx.strokeStyle = 'rgba(176, 244, 255, 0.85)';
      ctx.lineWidth = 2;
      for (let c = 0; c < 2; c += 1) {
        const cy = floatY + 12 - (((this.songTime * 42 + c * 18) % 34));
        ctx.beginPath();
        ctx.moveTo(r.x - 8, cy + 5);
        ctx.lineTo(r.x, cy);
        ctx.lineTo(r.x + 8, cy + 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Floating Platforms (Stage 1 Moss & Lily, Stage 3 Crumbling Chalk Slabs, Stage 5 Starlight Slabs)
    const platImg = assets.get('sprite:prop_helix_platform');
    const mossImg = assets.get('sprite:prop_moss_pillar');
    const lilyImg = assets.get('sprite:prop_lily_pad');
    const chalkSlabImg = assets.get('sprite:prop_chalk_slab');
    for (const p of this.platforms) {
      ctx.save();
      const bob = Math.sin(p.phase) * (p.style === 'lily' ? 3 : p.style === 'moss' ? 0 : 2.2);
      if (p.style === 'moss') {
        if (mossImg && mossImg.naturalWidth > 0) {
          const dw = p.w + 18;
          const dh = dw * (mossImg.naturalHeight / mossImg.naturalWidth);
          const colX = p.x + p.w * 0.16;
          const colW = p.w * 0.68;
          const colTop = p.y - 6 + dh - 14;
          if (colTop < 540) {
            const colGrad = ctx.createLinearGradient(colX, colTop, colX + colW, colTop);
            colGrad.addColorStop(0, '#2a3326');
            colGrad.addColorStop(0.45, '#46523e');
            colGrad.addColorStop(1, '#1c2419');
            ctx.fillStyle = colGrad;
            ctx.strokeStyle = 'rgba(18, 22, 16, 0.85)';
            ctx.lineWidth = 2;
            ctx.fillRect(colX, colTop, colW, 540 - colTop);
            ctx.strokeRect(colX, colTop, colW, 540 - colTop);

            ctx.strokeStyle = 'rgba(20, 26, 18, 0.55)';
            for (let sy = colTop + 26; sy < 540; sy += 28) {
              ctx.beginPath();
              ctx.moveTo(colX, sy);
              ctx.lineTo(colX + colW, sy);
              ctx.stroke();
            }
          }
          ctx.shadowColor = 'rgba(8, 16, 10, 0.5)';
          ctx.shadowBlur = 10;
          ctx.drawImage(mossImg, p.x - 9, p.y - 6, dw, dh);
        } else {
          const capGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 20);
          capGrad.addColorStop(0, '#a6d96a');
          capGrad.addColorStop(1, '#2b3d26');
          ctx.fillStyle = capGrad;
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, p.w, 20, 8);
          ctx.fill();
        }
      } else if (p.style === 'lily') {
        // Concentric emerald water ripple underneath floating lily pad
        const cx = p.x + p.w * 0.5;
        ctx.strokeStyle = 'rgba(182, 238, 134, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, p.y + 24 + bob, p.w * 0.58 + Math.sin(p.phase * 2) * 5, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(182, 238, 134, 0.22)';
        ctx.beginPath();
        ctx.ellipse(cx, p.y + 24 + bob, p.w * 0.72 + Math.sin(p.phase * 2) * 7, 14, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (lilyImg && lilyImg.naturalWidth > 0) {
          const dw = p.w + 22;
          const dh = dw * (lilyImg.naturalHeight / lilyImg.naturalWidth);
          ctx.shadowColor = 'rgba(148, 224, 98, 0.35)';
          ctx.shadowBlur = 12;
          ctx.drawImage(lilyImg, cx - dw * 0.5, p.y - 10 + bob, dw, dh);
        } else {
          const lGrad = ctx.createLinearGradient(p.x, p.y + bob, p.x, p.y + 18 + bob);
          lGrad.addColorStop(0, '#b8ea72');
          lGrad.addColorStop(1, '#2c5420');
          ctx.fillStyle = lGrad;
          ctx.beginPath();
          ctx.roundRect(p.x, p.y + bob, p.w, 16, 10);
          ctx.fill();
        }
      } else if (p.style === 'chalk') {
        const shakeX = p.triggered && !p.dropped ? (Math.random() - 0.5) * 6 : 0;
        if (p.dropped) ctx.globalAlpha = Math.max(0.2, 1 - (p.y - GROUND_Y) / 140);
        if (chalkSlabImg && chalkSlabImg.naturalWidth > 0) {
          const dw = p.w + 16;
          const dh = dw * (chalkSlabImg.naturalHeight / chalkSlabImg.naturalWidth);
          ctx.drawImage(chalkSlabImg, p.x - 8 + shakeX, p.y - 4, dw, dh);
        } else {
          ctx.fillStyle = '#e5d4b2';
          ctx.beginPath();
          ctx.roundRect(p.x + shakeX, p.y, p.w, 18, 6);
          ctx.fill();
        }
      } else {
        const glow = ctx.createRadialGradient(p.x + p.w * 0.5, p.y + 18 + bob, 6, p.x + p.w * 0.5, p.y + 18 + bob, p.w * 0.65);
        glow.addColorStop(0, 'rgba(191, 168, 255, 0.42)');
        glow.addColorStop(1, 'rgba(191, 168, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(p.x + p.w * 0.5, p.y + 18 + bob, p.w * 0.65, 28, 0, 0, Math.PI * 2);
        ctx.fill();

        if (platImg && platImg.naturalWidth > 0) {
          const dw = p.w + 18;
          const dh = dw * (platImg.naturalHeight / platImg.naturalWidth);
          ctx.drawImage(platImg, p.x - 9, p.y - 6 + bob, dw, dh);
        }
      }
      ctx.restore();
    }

    // Stage 1 Rising Toxic Swamp Tide overlay (dual-wave water + inked algae crest + spores)
    if (this.stage.id === 1 && (this.swampTide.level > 1 || this.swampTide.state === 'warn')) {
      ctx.save();
      const topY = GROUND_Y - this.swampTide.level;
      if (this.swampTide.state === 'warn') {
        ctx.fillStyle = `rgba(176, 232, 92, ${0.22 + Math.sin(this.songTime * 16) * 0.14})`;
        ctx.fillRect(0, GROUND_Y - 10, 960, 14);
      }
      if (this.swampTide.level > 1) {
        // Soft rising swamp mist above water surface
        const mistGrad = ctx.createLinearGradient(0, topY - 22, 0, topY + 6);
        mistGrad.addColorStop(0, 'rgba(182, 240, 118, 0)');
        mistGrad.addColorStop(1, 'rgba(156, 224, 86, 0.24)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, topY - 22, 960, 28);

        // Translucent murky emerald tide body
        const tideGrad = ctx.createLinearGradient(0, topY, 0, 540);
        tideGrad.addColorStop(0, 'rgba(152, 224, 72, 0.72)');
        tideGrad.addColorStop(0.22, 'rgba(78, 146, 44, 0.68)');
        tideGrad.addColorStop(1, 'rgba(18, 36, 16, 0.88)');
        ctx.fillStyle = tideGrad;
        ctx.beginPath();
        ctx.moveTo(0, 540);
        for (let x = 0; x <= 960; x += 32) {
          const wave = Math.sin(this.songTime * 5.2 + x * 0.025) * 4 + Math.cos(this.songTime * 3.1 - x * 0.015) * 2.5;
          ctx.lineTo(x, topY + wave);
        }
        ctx.lineTo(960, 540);
        ctx.closePath();
        ctx.fill();

        // Dark-inked & bright-rim algae crest
        ctx.strokeStyle = 'rgba(26, 48, 20, 0.78)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x <= 960; x += 32) {
          const wave = Math.sin(this.songTime * 5.2 + x * 0.025) * 4 + Math.cos(this.songTime * 3.1 - x * 0.015) * 2.5;
          if (x === 0) ctx.moveTo(x, topY + wave);
          else ctx.lineTo(x, topY + wave);
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(222, 255, 138, 0.88)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Floating glowing spore specks
        ctx.fillStyle = 'rgba(232, 255, 152, 0.75)';
        for (let s = 0; s < 10; s += 1) {
          const sx = ((s * 107 + this.songTime * (34 + s * 3)) % 980) - 10;
          const sy = topY + 12 + Math.sin(this.songTime * 3 + s) * 6;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2 + (s % 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Terrain Obstacles
    const obsImg = assets.get(`sprite:${this.stage.obstacleKey}`);
    for (const o of this.obstacles) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 14, 10, 0.45)';
      ctx.beginPath();
      ctx.ellipse(o.x, GROUND_Y + 3, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (obsImg && obsImg.naturalWidth > 0) {
        const dw = o.h * (obsImg.naturalWidth / obsImg.naturalHeight);
        ctx.drawImage(obsImg, o.x - dw * 0.5, o.y, dw, o.h);
      }

      if (o.x < 470 && o.x > 210) {
        ctx.strokeStyle = 'rgba(255, 229, 148, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(o.x - 24, o.y + 34);
        ctx.lineTo(o.x + 24, o.y + 92);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Air Hazards (Hand-painted spikes, drips, crystals & ice mirrors)
    for (const h of this.airHazards) {
      this._drawAirHazard(ctx, assets, h);
    }

    // Falling Rocks (Hand-painted Golden Meteor Boulder & Chalk Tablet + Vertical Landing Telegraph)
    const chalkImg = assets.get('sprite:proj_chalk_disc');
    const goldenRockImg = assets.get('sprite:prop_golden_rock');
    for (const r of this.fallingRocks) {
      ctx.save();
      if (r.goldenParry) {
        const beamGrad = ctx.createLinearGradient(r.x, Math.max(0, r.y), r.x, GROUND_Y);
        beamGrad.addColorStop(0, 'rgba(255, 232, 148, 0.06)');
        beamGrad.addColorStop(1, 'rgba(255, 232, 148, 0.34)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(r.x - r.r * 0.72, Math.max(0, r.y), r.r * 1.44, GROUND_Y - Math.max(0, r.y));
      }
      ctx.fillStyle = r.goldenParry ? 'rgba(255, 224, 120, 0.72)' : 'rgba(240, 90, 80, 0.48)';
      ctx.beginPath();
      ctx.ellipse(r.x, GROUND_Y + 3, r.r * 1.15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (r.dropping) {
        ctx.translate(r.x, r.y);
        ctx.rotate(r.phase * 0.45);
        const size = r.r * 2.35;
        if (r.goldenParry) {
          ctx.strokeStyle = '#ffe994';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#ffd86b';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(0, 0, r.r + 7, 0, Math.PI * 2);
          ctx.stroke();
          if (goldenRockImg && goldenRockImg.naturalWidth > 0) {
            ctx.drawImage(goldenRockImg, -size * 0.5, -size * 0.5, size, size);
          } else if (chalkImg && chalkImg.naturalWidth > 0) {
            world.drawTintedSprite(ctx, chalkImg, -size * 0.5, -size * 0.5, size, size, 'rgba(255, 232, 138, 0.42)');
          }
        } else if (chalkImg && chalkImg.naturalWidth > 0) {
          ctx.drawImage(chalkImg, -size * 0.5, -size * 0.5, size, size);
        }
      }
      ctx.restore();
    }

    // Unblockable Low Crimson Lasers (Stage 2 exclusive)
    const muzzleStarImg = assets.get('vfx:parry_star');
    for (const l of this.lasers) {
      ctx.save();
      if (l.warn > 0) {
        const pulse = 0.5 + Math.sin(this.songTime * 28) * 0.35;
        const warnBand = ctx.createLinearGradient(0, l.y - 16, 0, l.y + 16);
        warnBand.addColorStop(0, 'rgba(255, 58, 72, 0)');
        warnBand.addColorStop(0.5, `rgba(255, 72, 86, ${0.22 + pulse * 0.16})`);
        warnBand.addColorStop(1, 'rgba(255, 58, 72, 0)');
        ctx.fillStyle = warnBand;
        ctx.fillRect(0, l.y - 16, l.startX, 32);

        // Double hairline sightline
        ctx.strokeStyle = `rgba(255, 118, 128, ${0.42 + pulse * 0.3})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, l.y);
        ctx.lineTo(l.startX, l.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 236, 224, ${0.5 + pulse * 0.4})`;
        ctx.setLineDash([14, 9]);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, l.y);
        ctx.lineTo(l.startX, l.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Rotating crystalline focal reticle at Boss muzzle
        ctx.save();
        ctx.translate(l.startX, l.y);
        ctx.rotate(this.songTime * 4.5);
        const reticleR = 14 + pulse * 6;
        ctx.strokeStyle = 'rgba(255, 198, 182, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, reticleR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffeae0';
        for (let k = 0; k < 4; k += 1) {
          const ang = (Math.PI * 0.5) * k;
          const dx = Math.cos(ang) * reticleR;
          const dy = Math.sin(ang) * reticleR;
          ctx.beginPath();
          ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.fillStyle = '#ffd6cc';
        ctx.font = '700 14px "Songti SC", "PingFang SC", serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 6;
        ctx.fillText('⚠ 激光不可格挡 · 【跳跃】躲避！', 340, l.y - 24);
      } else {
        // Layer 1: Luminous crimson atmospheric beam bloom
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const bloom = ctx.createLinearGradient(0, l.y - 34, 0, l.y + 34);
        bloom.addColorStop(0, 'rgba(255, 52, 74, 0)');
        bloom.addColorStop(0.28, 'rgba(255, 52, 74, 0.58)');
        bloom.addColorStop(0.5, 'rgba(255, 206, 182, 0.96)');
        bloom.addColorStop(0.72, 'rgba(255, 52, 74, 0.58)');
        bloom.addColorStop(1, 'rgba(255, 52, 74, 0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, l.y - 34, l.startX, 68);

        // Layer 2: Twin braided sinusoidal plasma waves
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 144, 136, 0.82)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let x = 0; x <= l.startX; x += 20) {
          const yOff = Math.sin(x * 0.045 + this.songTime * 48) * 7.5;
          if (x === 0) ctx.moveTo(x, l.y + yOff);
          else ctx.lineTo(x, l.y + yOff);
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 246, 224, 0.9)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let x = 0; x <= l.startX; x += 20) {
          const yOff = -Math.sin(x * 0.052 + this.songTime * 44) * 5.2;
          if (x === 0) ctx.moveTo(x, l.y + yOff);
          else ctx.lineTo(x, l.y + yOff);
        }
        ctx.stroke();

        // Layer 3: Razor-bright core
        const coreGrad = ctx.createLinearGradient(0, l.y - 4, 0, l.y + 4);
        coreGrad.addColorStop(0, 'rgba(255, 224, 210, 0.2)');
        coreGrad.addColorStop(0.5, '#fffaf2');
        coreGrad.addColorStop(1, 'rgba(255, 224, 210, 0.2)');
        ctx.fillStyle = coreGrad;
        ctx.fillRect(0, l.y - 4, l.startX, 8);

        // Layer 4: Blazing crystal muzzle flare at Boss focal point
        ctx.save();
        ctx.translate(l.startX, l.y);
        ctx.rotate(this.songTime * 11);
        const flareSize = 86 + Math.sin(this.songTime * 40) * 12;
        if (muzzleStarImg && muzzleStarImg.naturalWidth > 0) {
          world.drawTintedSprite(ctx, muzzleStarImg, -flareSize * 0.5, -flareSize * 0.5, flareSize, flareSize, 'rgba(255, 96, 108, 0.65)');
        } else {
          const mGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, flareSize * 0.5);
          mGrad.addColorStop(0, '#fff9ee');
          mGrad.addColorStop(0.45, 'rgba(255, 92, 108, 0.8)');
          mGrad.addColorStop(1, 'rgba(255, 58, 78, 0)');
          ctx.fillStyle = mGrad;
          ctx.beginPath();
          ctx.arc(0, 0, flareSize * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Layer 5: Streaming crimson-gold diamond heat sparks along the beam
        for (let s = 0; s < 9; s += 1) {
          const span = Math.max(120, l.startX);
          const sx = ((l.startX - ((this.songTime * 920 + s * (span / 9)) % span)) + span) % span;
          const sy = l.y + Math.sin(this.songTime * 24 + s * 2.1) * 14;
          const sr = 3.2 + (s % 3) * 1.4;
          ctx.fillStyle = s % 2 === 0 ? '#fff2cc' : '#ff8c82';
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr);
          ctx.lineTo(sx + sr * 1.35, sy);
          ctx.lineTo(sx, sy + sr);
          ctx.lineTo(sx - sr * 1.35, sy);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // Erupting Glacial Ice Spires (Stage 6 exclusive, hand-painted cluster)
    const iceSpireImg = assets.get('sprite:prop_ice_spire');
    for (const sp of this.iceSpires) {
      ctx.save();
      if (sp.warn > 0) {
        const pulse = 0.48 + Math.sin(this.songTime * 28) * 0.35;
        // Soft frost-glow ground rune + crisp inner ellipse + cardinal frost glints
        const runeGlow = ctx.createRadialGradient(sp.x, GROUND_Y + 2, 4, sp.x, GROUND_Y + 2, sp.w * 0.92);
        runeGlow.addColorStop(0, `rgba(176, 234, 255, ${0.42 + pulse * 0.25})`);
        runeGlow.addColorStop(1, 'rgba(128, 212, 255, 0)');
        ctx.fillStyle = runeGlow;
        ctx.beginPath();
        ctx.ellipse(sp.x, GROUND_Y + 2, sp.w * 0.88, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(216, 246, 255, ${0.58 + pulse * 0.38})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(sp.x, GROUND_Y + 2, sp.w * 0.56, 7.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rising frost-mist column telegraph
        const mistVeil = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y - sp.h * 0.92);
        mistVeil.addColorStop(0, `rgba(164, 228, 255, ${0.26 + pulse * 0.16})`);
        mistVeil.addColorStop(1, 'rgba(164, 228, 255, 0)');
        ctx.fillStyle = mistVeil;
        ctx.fillRect(sp.x - sp.w * 0.32, GROUND_Y - sp.h * 0.92, sp.w * 0.64, sp.h * 0.92);

        // Ascending frost specks & diamond rune glints
        ctx.fillStyle = '#effaff';
        for (let k = 0; k < 4; k += 1) {
          const rise = ((this.songTime * 2.4 + k * 0.25) % 1);
          const fx = sp.x + Math.sin(k * 2.1 + this.songTime * 6) * (sp.w * 0.24);
          const fy = GROUND_Y - rise * sp.h * 0.78;
          ctx.globalAlpha = (1 - rise) * 0.85;
          ctx.beginPath();
          ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#dff5ff';
        ctx.font = '700 13px "Songti SC", "PingFang SC", serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 5;
        ctx.fillText('⚠ 冰刺 · 【跳跃】', sp.x, GROUND_Y - 26);
      } else {
        const prog = Math.min(1, (0.34 - sp.erupt) / 0.08);
        const fade = sp.erupt < 0.06 ? Math.max(0, sp.erupt / 0.06) : 1;
        const curH = sp.h * prog * 1.15;
        ctx.globalAlpha = fade;

        // Ground crack frost aura
        const baseGlow = ctx.createRadialGradient(sp.x, GROUND_Y + 2, 4, sp.x, GROUND_Y + 2, sp.w * 0.85);
        baseGlow.addColorStop(0, 'rgba(182, 236, 255, 0.68)');
        baseGlow.addColorStop(1, 'rgba(128, 212, 255, 0)');
        ctx.fillStyle = baseGlow;
        ctx.beginPath();
        ctx.ellipse(sp.x, GROUND_Y + 2, sp.w * 0.82, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowColor = '#8ed8ff';
        ctx.shadowBlur = 16;
        if (iceSpireImg && iceSpireImg.naturalWidth > 0) {
          const drawW = Math.max(sp.w * 1.45, 76);
          const sy = Math.max(0, Math.floor(iceSpireImg.naturalHeight * (1 - prog)));
          const sh = Math.max(2, iceSpireImg.naturalHeight - sy);
          ctx.drawImage(
            iceSpireImg,
            0,
            sy,
            iceSpireImg.naturalWidth,
            sh,
            sp.x - drawW * 0.5,
            GROUND_Y + 6 - curH,
            drawW,
            curH
          );
        } else {
          ctx.fillStyle = '#b8e8ff';
          ctx.strokeStyle = '#1b2c44';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sp.x - sp.w * 0.45, GROUND_Y + 4);
          ctx.lineTo(sp.x, GROUND_Y - curH);
          ctx.lineTo(sp.x + sp.w * 0.45, GROUND_Y + 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Floating Dark Mirror Portals (Stage 6 exclusive)
    const portalMirrorImg = assets.get('sprite:prop_ice_mirror');
    for (const p of this.mirrorPortals) {
      ctx.save();
      if (p.warn > 0) {
        const pulse = 0.4 + Math.sin(this.songTime * 26) * 0.35;
        ctx.strokeStyle = `rgba(176, 212, 255, ${0.42 + pulse * 0.4})`;
        ctx.setLineDash([8, 7]);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.tx, p.ty);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const scale = p.fired ? Math.max(0.25, p.life / 0.42) : 1 + Math.sin(p.phase) * 0.07;
      const aura = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 52 * scale);
      aura.addColorStop(0, 'rgba(208, 232, 255, 0.85)');
      aura.addColorStop(0.5, 'rgba(104, 128, 224, 0.48)');
      aura.addColorStop(1, 'rgba(42, 46, 98, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 52 * scale, 0, Math.PI * 2);
      ctx.fill();

      if (portalMirrorImg && portalMirrorImg.naturalWidth > 0) {
        const dh = 76 * scale;
        const dw = dh * (portalMirrorImg.naturalWidth / portalMirrorImg.naturalHeight);
        ctx.drawImage(portalMirrorImg, p.x - dw * 0.5, p.y - dh * 0.5, dw, dh);
      }

      if (p.warn > 0) {
        const ringR = 26 + p.warn * 34;
        ctx.strokeStyle = p.warn < 0.22 ? '#ffe994' : '#b4dcff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Warm Light Orbs (Stage 6) & Husband Shield Rescue Heal Orbs (All stages)
    const warmImg = assets.get('sprite:prop_warm_orb');
    for (const o of [...this.warmOrbs, ...this.healOrbs]) {
      ctx.save();
      const grad = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, o.r * 2.0);
      grad.addColorStop(0, 'rgba(255, 244, 188, 0.72)');
      grad.addColorStop(1, 'rgba(255, 224, 132, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 2.0, 0, Math.PI * 2);
      ctx.fill();
      if (warmImg && warmImg.naturalWidth > 0) {
        const pulse = 1 + Math.sin(o.phase) * 0.09;
        const dh = o.r * 2.8 * pulse;
        const dw = dh * (warmImg.naturalWidth / warmImg.naturalHeight);
        ctx.drawImage(warmImg, o.x - dw * 0.5, o.y - dh * 0.5, dw, dh);
      }
      ctx.restore();
    }

    // Sanctuary Cradle & Golden Morning Epilogue Light
    if (this.sanctuary) {
      const s = this.sanctuary;
      const cx = s.cradleX;
      ctx.save();
      // Diagonal warm golden forest sunbeams descending over cradle
      for (let r = 0; r < 3; r += 1) {
        const bx = cx - 95 + r * 72;
        const beam = ctx.createLinearGradient(bx + 120, 0, bx - 40, GROUND_Y);
        beam.addColorStop(0, 'rgba(255, 242, 184, 0.22)');
        beam.addColorStop(0.7, 'rgba(255, 232, 152, 0.14)');
        beam.addColorStop(1, 'rgba(255, 224, 132, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(bx + 90, 0);
        ctx.lineTo(bx + 150, 0);
        ctx.lineTo(bx + 10, GROUND_Y);
        ctx.lineTo(bx - 60, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }

      const baby = assets.get('sprite:baby');
      if (baby && baby.naturalWidth > 0) {
        const dh = 108;
        const dw = dh * (baby.naturalWidth / baby.naturalHeight);
        const aura = ctx.createRadialGradient(cx, GROUND_Y - 56, 12, cx, GROUND_Y - 56, 165);
        aura.addColorStop(0, 'rgba(255, 236, 174, 0.68)');
        aura.addColorStop(1, 'rgba(255, 232, 162, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, GROUND_Y - 56, 165, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(baby, cx - dw * 0.5, GROUND_Y - dh, dw, dh);
      }

      // Drifting golden firefly / pollen motes around Ahe & cradle
      for (let m = 0; m < 16; m += 1) {
        const mp = (this.songTime * 0.35 + m * 0.19) % 1;
        const mx = cx - 180 + ((m * 37) % 340) + Math.sin(this.songTime * 2 + m) * 14;
        const my = GROUND_Y - 12 - mp * 185;
        ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.85;
        ctx.fillStyle = m % 2 === 0 ? '#fff2b2' : '#ffe08a';
        ctx.beginPath();
        ctx.arc(mx, my, 2 + (m % 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.arrived) {
        const ringR = 50 + Math.min(180, s.timer * 140);
        ctx.globalAlpha = Math.max(0, 0.65 - s.timer * 0.28);
        ctx.strokeStyle = '#ffe99c';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx - 48, GROUND_Y - 62, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Animated 3-Pose Boss + Swell / Windup / Charge / Stagger Combat Cues
    if (this.boss) {
      const b = this.boss;
      const chargeStyles = {
        1: { lane: 'rgba(180, 240, 92, 0.52)', tint: 'rgba(164, 232, 86, 0.35)' },
        2: { lane: 'rgba(255, 90, 96, 0.56)', tint: 'rgba(255, 112, 98, 0.42)' },
        3: { lane: 'rgba(242, 228, 196, 0.56)', tint: 'rgba(242, 226, 188, 0.36)' },
        4: { lane: 'rgba(255, 200, 74, 0.56)', tint: 'rgba(255, 214, 92, 0.42)' },
        5: { lane: 'rgba(194, 166, 255, 0.56)', tint: 'rgba(192, 162, 255, 0.42)' },
        6: { lane: 'rgba(164, 212, 255, 0.56)', tint: 'rgba(176, 220, 255, 0.42)' },
      }[this.stage.id] || { lane: 'rgba(255, 220, 120, 0.5)', tint: 'rgba(255, 220, 120, 0.35)' };

      if (!b.defeated || b.defeatTimer < 0.75) {
        const key = `sprite:${this.stage.bossKey}_${b.pose}`;
        const img = assets.get(key);
        const bob = b.pose === 'idle' ? Math.sin(this.songTime * 5.0) * 5 : 0;
        const recoil = b.pose === 'hurt' ? 14 : b.pose === 'attack' ? -10 : 0;
        const scale = b.scale || 1;

        ctx.save();
        if (b.defeated) ctx.globalAlpha = Math.max(0, 1 - b.defeatTimer / 0.75);

        if (b.enraged && !b.defeated) {
          const enrageR = 128 + Math.sin(this.songTime * 14) * 8;
          const aura = ctx.createRadialGradient(b.x, b.y - 115, 16, b.x, b.y - 115, enrageR);
          aura.addColorStop(0, 'rgba(255, 86, 86, 0.34)');
          aura.addColorStop(1, 'rgba(255, 86, 86, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(b.x, b.y - 115, enrageR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = 'rgba(8, 14, 12, 0.48)';
        ctx.beginPath();
        ctx.ellipse(b.x + recoil, GROUND_Y + 4, 78 * scale, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        if (b.chargeState === 'windup' || b.chargeState === 'charge') {
          // Ground danger-lane rush trajectory toward Ahe
          const laneLeft = runner ? Math.max(80, runner.x - 40) : 140;
          const laneW = Math.max(40, b.x - laneLeft);
          const laneGrad = ctx.createLinearGradient(b.x, GROUND_Y - 14, laneLeft, GROUND_Y - 14);
          laneGrad.addColorStop(0, chargeStyles.lane);
          laneGrad.addColorStop(1, 'rgba(255, 220, 120, 0.08)');
          ctx.fillStyle = laneGrad;
          ctx.fillRect(laneLeft, GROUND_Y - 14, laneW, 12);

          if (b.chargeState === 'windup') {
            ctx.strokeStyle = `rgba(255, 214, 118, ${0.5 + Math.sin(this.songTime * 28) * 0.4})`;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(b.x, b.y - 110, 96, 0, Math.PI * 2);
            ctx.stroke();
          } else if (runner && b.x <= runner.x + 185 && b.x >= runner.x - 30) {
            // Crisp golden parry-timing ring at Boss leading edge on all 6 stages
            ctx.strokeStyle = '#ffe994';
            ctx.shadowColor = '#ffd86b';
            ctx.shadowBlur = 18;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(b.x - 50, b.y - 82, 42 + Math.sin(this.songTime * 24) * 5, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (b.chargeState === 'stagger') {
          ctx.strokeStyle = '#ffe994';
          ctx.shadowColor = '#ffd86b';
          ctx.shadowBlur = 18;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(b.x, GROUND_Y - 108, 86 + Math.sin(this.songTime * 14) * 5, 0, Math.PI * 2);
          ctx.stroke();

          ctx.shadowBlur = 8;
          ctx.fillStyle = '#fff0b2';
          ctx.font = '700 15px "Songti SC", "PingFang SC", serif';
          ctx.textAlign = 'center';
          ctx.fillText('破绽露出 · 【挥剑】重击！', b.x, GROUND_Y - 216 + Math.sin(this.songTime * 10) * 4);
        }

        if (img && img.naturalWidth > 0) {
          const dh = 236 * scale;
          const dw = dh * (img.naturalWidth / img.naturalHeight);
          const dx = b.x + recoil - dw * 0.5;
          const dy = b.y - dh + bob;
          if (b.hurtFlash > 0 || b.chargeState === 'charge') {
            const tint = b.hurtFlash > 0 ? 'rgba(255, 245, 195, 0.85)' : chargeStyles.tint;
            world.drawTintedSprite(ctx, img, dx, dy, dw, dh, tint);
          } else {
            ctx.drawImage(img, dx, dy, dw, dh);
          }
        }
        ctx.restore();
      }
    }

    // Boss Projectiles, Waves & Rollers
    for (const a of this.attacks) {
      if (a.kind === 'wave') {
        this._drawWaveVfx(ctx, assets, world, a);
      } else {
        this._drawProjVfx(ctx, assets, world, a);
      }
    }

    // Stage 2 Crimson Bridge Pressure Aura + High-Speed Boost Streaks
    if (this.stage.id === 2 && !this.boss) {
      ctx.save();
      const leftUrgency = ctx.createLinearGradient(0, 0, 56, 0);
      leftUrgency.addColorStop(0, `rgba(220, 36, 56, ${0.28 + Math.sin(this.songTime * 7) * 0.1})`);
      leftUrgency.addColorStop(1, 'rgba(220, 36, 56, 0)');
      ctx.fillStyle = leftUrgency;
      ctx.fillRect(0, 0, 56, 540);
      ctx.restore();
    }

    if (runner && runner.isBoosting) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 168, 138, 0.42)';
      ctx.lineWidth = 2;
      for (let s = 0; s < 7; s += 1) {
        const y = 70 + s * 62;
        const x = 960 - ((this.songTime * 1450 + s * 165) % 1120);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 110, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Stage 6 Progressive Dawn Light piercing the storm as Resonance rises
    if (this.boss && this.stage.isStormClimax && this.boss.resonance > 8) {
      ctx.save();
      const dawn = Math.min(1, this.boss.resonance / 100);
      const skyWarm = ctx.createLinearGradient(960, 0, 480, 420);
      skyWarm.addColorStop(0, `rgba(255, 232, 156, ${0.32 * dawn})`);
      skyWarm.addColorStop(1, 'rgba(255, 232, 156, 0)');
      ctx.fillStyle = skyWarm;
      ctx.beginPath();
      ctx.moveTo(680, 0);
      ctx.lineTo(960, 0);
      ctx.lineTo(960, 440);
      ctx.lineTo(420, 440);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Stage 6 Atmospheric Heavy Blizzard Surge
    if (this.windIntensity > 0.01) {
      this._drawBlizzardSurge(ctx, runner);
    }
  }

  _drawAirHazard(ctx, assets, h) {
    const spriteMap = {
      crimsonSpike: 'sprite:prop_crimson_spike',
      caramelDrip: 'sprite:prop_caramel_drip',
      crystalFloat: 'sprite:prop_crystal_float',
      iceMirror: 'sprite:prop_ice_mirror',
    };
    const img = assets.get(spriteMap[h.kind]);
    ctx.save();
    ctx.translate(h.x, h.y);
    if (h.kind === 'crystalFloat') {
      ctx.rotate(Math.sin(h.phase * 0.45) * 0.25);
      ctx.shadowColor = '#c8a6ff';
      ctx.shadowBlur = 14;
    } else if (h.kind === 'crimsonSpike') {
      ctx.shadowColor = '#ff5768';
      ctx.shadowBlur = 10;
    } else if (h.kind === 'caramelDrip') {
      ctx.shadowColor = '#ffc857';
      ctx.shadowBlur = 10;
    } else {
      ctx.shadowColor = '#a8c8f5';
      ctx.shadowBlur = 12;
    }

    if (img && img.naturalWidth > 0) {
      const dh = h.h * 1.25;
      const dw = dh * (img.naturalWidth / img.naturalHeight);
      ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
    }
    ctx.restore();
  }

  _drawWaveVfx(ctx, assets, world, a) {
    const gx = a.x;
    const gy = GROUND_Y;
    const colors = {
      acidWave: ['#e3ff7a', '#8cd644', '#4c802b'],
      crimsonWave: ['#ffb2a2', '#e23b49', '#6e111a'],
      chalkWave: ['#fff9eb', '#d8c8a8', '#786b56'],
      syrupWave: ['#fff29a', '#f2a129', '#8a460b'],
      ribbonWave: ['#f0dcff', '#9c5ee8', '#3c186e'],
      mistWave: ['#dceaff', '#6b85b8', '#1e283b'],
    }[a.waveKind] || ['#e3ff7a', '#8cd644', '#4c802b'];

    const waveImg = assets.get('vfx:ground_wave');
    const tinted = world.getTintedVfx(`wave:${a.waveKind}`, waveImg, colors[0], colors[1], colors[2]);

    ctx.save();
    if (tinted) {
      const w = Math.max(a.w * 1.44, 132);
      const h = Math.max(a.h * 1.48, 80);
      const surge = Math.sin(this.songTime * 16 + gx * 0.03) * 3;
      const drawX = gx - w * 0.5;
      const drawY = gy - h + 10 + surge;

      // Ground contact glow beneath crest
      const groundGlow = ctx.createRadialGradient(gx - w * 0.12, gy + 2, 4, gx, gy + 2, w * 0.48);
      groundGlow.addColorStop(0, colors[1]);
      groundGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = 0.36;
      ctx.fillStyle = groundGlow;
      ctx.beginPath();
      ctx.ellipse(gx, gy + 2, w * 0.48, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Primary hand-painted biome-tinted shockwave sprite
      ctx.globalAlpha = 0.96;
      ctx.shadowColor = colors[0];
      ctx.shadowBlur = 14;
      ctx.drawImage(tinted, drawX, drawY, w, h);

      // Luminous crest highlight pass
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.42;
      ctx.drawImage(waveImg, drawX, drawY, w, h);
      ctx.restore();

      // Trailing spray droplets & diamond wisps behind wave tail
      ctx.shadowBlur = 6;
      ctx.fillStyle = colors[0];
      for (let d = 0; d < 4; d += 1) {
        const phase = (this.songTime * 4.5 + d * 0.27) % 1;
        const dx = gx + w * (0.22 + d * 0.09) + phase * 18;
        const dy = gy - 12 - Math.sin(phase * Math.PI) * (a.h * 0.52) - d * 4;
        const sr = (1 - phase * 0.6) * 3.4;
        ctx.globalAlpha = (1 - phase) * 0.85;
        ctx.beginPath();
        ctx.moveTo(dx, dy - sr * 1.3);
        ctx.lineTo(dx + sr * 0.5, dy);
        ctx.lineTo(dx, dy + sr * 1.3);
        ctx.lineTo(dx - sr * 0.5, dy);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const grad = ctx.createLinearGradient(gx - a.w * 0.5, gy - a.h, gx + a.w * 0.5, gy);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(0.55, colors[1]);
      grad.addColorStop(1, colors[2]);
      ctx.fillStyle = grad;
      ctx.shadowColor = colors[0];
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(gx - a.w * 0.5, gy + 2);
      ctx.quadraticCurveTo(gx - a.w * 0.25, gy - a.h * 1.18, gx + a.w * 0.1, gy - a.h * 0.72);
      ctx.quadraticCurveTo(gx + a.w * 0.42, gy - a.h * 0.45, gx + a.w * 0.5, gy + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawProjVfx(ctx, assets, world, a) {
    const projSpriteMap = {
      acidGlob: 'sprite:proj_acid_glob',
      crimsonDisc: 'sprite:proj_crimson_disc',
      chalkDisc: 'sprite:proj_chalk_disc',
      caramelGlob: 'sprite:proj_caramel_glob',
      xCrystal: 'sprite:proj_x_crystal',
      mirrorShard: 'sprite:proj_mirror_shard',
    };
    const img = assets.get(projSpriteMap[a.projKind]);
    const trailColor = a.reflected
      ? '#ffe88a'
      : a.darkCore
        ? '#5b2a96'
        : {
          acidGlob: '#b7f25c',
          crimsonDisc: '#ff6472',
          chalkDisc: '#efe2c6',
          caramelGlob: '#ffb838',
          xCrystal: '#cfaeff',
          mirrorShard: '#bcd9ff',
        }[a.projKind] || '#ffe88a';

    ctx.save();
    const tailDir = a.reflected ? -1 : 1;

    // Motion trail particles behind sprite
    for (let t = 1; t <= 3; t += 1) {
      ctx.globalAlpha = 0.42 - t * 0.11;
      ctx.fillStyle = trailColor;
      ctx.beginPath();
      ctx.arc(a.x + tailDir * t * 14, a.y + Math.sin(a.phase + t) * 3.5, a.r * (0.45 - t * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Special state rings (Hourglass pause, Parry readiness, Dark vs Golden distinction)
    if (a.timeShift && a.x <= 500 && a.slowPhase < 0.38) {
      ctx.strokeStyle = '#ffe994';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r + 10 + Math.sin(a.phase * 2) * 3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (a.parryable && !a.reflected && a.x < 430) {
      ctx.strokeStyle = 'rgba(255, 232, 148, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (a.darkCore) {
      ctx.strokeStyle = 'rgba(65, 22, 112, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(a.x, a.y);
    const spin = a.kind === 'roller'
      ? -a.phase * 0.85
      : a.projKind === 'acidGlob'
        ? Math.sin(a.phase * 0.6) * 0.16
        : a.phase * 0.55;
    ctx.rotate(spin);

    if (img && img.naturalWidth > 0) {
      const dh = a.r * (a.kind === 'roller' ? 2.2 : 2.6);
      const dw = dh * (img.naturalWidth / img.naturalHeight);
      if (a.reflected) {
        world.drawTintedSprite(ctx, img, -dw * 0.5, -dh * 0.5, dw, dh, 'rgba(255, 240, 165, 0.55)');
      } else if (a.darkCore) {
        world.drawTintedSprite(ctx, img, -dw * 0.5, -dh * 0.5, dw, dh, 'rgba(42, 16, 78, 0.58)');
      } else {
        ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
      }
    }
    ctx.restore();
  }

  _drawBlizzardSurge(ctx, runner) {
    const inten = this.windIntensity;
    ctx.save();

    // 1. Cold frost-blue atmospheric wash & radial vignette
    const vig = ctx.createRadialGradient(480, 270, 120, 480, 270, 560);
    vig.addColorStop(0, `rgba(180, 215, 248, ${0.06 * inten})`);
    vig.addColorStop(1, `rgba(145, 190, 238, ${0.28 * inten})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 960, 540);

    // 2. Soft drifting snow-mist clouds
    for (const m of this.blizzardMists) {
      const grad = ctx.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r);
      grad.addColorStop(0, `rgba(232, 244, 255, ${m.alpha * inten})`);
      grad.addColorStop(1, 'rgba(232, 244, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Swirling S-curve wind-snow eddies (painterly curves, never straight bars)
    ctx.strokeStyle = `rgba(225, 242, 255, ${0.32 * inten})`;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) {
      const baseX = 980 - ((this.songTime * (540 + i * 75) + i * 190) % 1200);
      const baseY = 95 + i * 64 + Math.sin(this.songTime * 4 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(baseX + 120, baseY - 26);
      ctx.bezierCurveTo(baseX + 60, baseY + 14, baseX + 20, baseY - 18, baseX - 35, baseY + 18);
      ctx.stroke();
    }

    // 4. Multi-depth wind-blown snow flurries & soft snowflakes
    for (const f of this.blizzardFlakes) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(-0.34);
      ctx.globalAlpha = Math.min(0.88, (0.28 + f.depth * 0.48) * inten);
      ctx.fillStyle = f.depth > 0.9 ? '#ffffff' : '#d6e9ff';
      ctx.beginPath();
      ctx.ellipse(0, 0, f.len * 0.42 * (0.5 + inten * 0.5), f.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Golden shield wind-deflection sparks when Ahe raises her shield into the gale
    if (runner && (runner.isGuarding || runner.isParrying) && inten > 0.25) {
      const sx = runner.x + 28;
      const sy = runner.y - 62;
      ctx.strokeStyle = `rgba(255, 232, 152, ${0.72 * inten})`;
      ctx.shadowColor = '#ffe492';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sx - 6, sy, 56, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();

      ctx.fillStyle = '#fff0b2';
      for (let k = 0; k < 5; k += 1) {
        const ang = -0.8 + k * 0.4 + Math.sin(this.songTime * 14 + k) * 0.12;
        const dist = 54 + ((this.songTime * 90 + k * 17) % 18);
        ctx.beginPath();
        ctx.arc(sx + Math.cos(ang) * dist, sy + Math.sin(ang) * dist, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
