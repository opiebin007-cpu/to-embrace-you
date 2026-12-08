/**
 * Unified 6-Stage Runner & Boss Chase Engine + Sanctuary Epilogue
 * Differentiated 6-stage traps, terrain gimmicks, Boss attack patterns & Stage 6 Resonance climax.
 */

import { BEAT_SEC } from '../engine/rhythm-audio.js';
import { GROUND_Y } from '../game/world.js';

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
    this.lasers = [];
    this.warmOrbs = [];
    this.pendingShots = [];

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
    return runner && runner.stickyTimer > 0 ? this.speed * 0.76 : this.speed;
  }

  enterSanctuary(runner) {
    this.boss = null;
    this.awaitingSanctuaryCutscene = false;
    this._clearAllHazards();
    if (runner) runner.swordEnabled = true;
    this.sanctuary = { cradleX: 840, arrived: false, timer: 0 };
    this.whisper = '风雪已经散去，前方就是树根圣所的摇篮……';
  }

  update(dt, runner, coins, audio, world, onClear, callbacks = {}) {
    if (!this.stage) return;
    this.songTime += dt;

    if (this.sanctuary) {
      this.windPush = 0;
      world.setBiome('sanctuary');
      audio.setBiome('sanctuary');
      audio.syncBeat(this.songTime, 0.8);
      this._updateSanctuary(dt, runner, audio, world, onClear);
      return;
    }

    world.setBiome(this.stage.key);
    audio.setBiome(this.stage.key);
    audio.syncBeat(this.songTime, this.boss ? 1.25 : 1.0);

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

    // Update blizzard gust state (Stage 6)
    this._updateWind(dt, world);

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

  _updateWind(dt, world) {
    if (this.windState === 'warn') {
      this.windTimer -= dt;
      this.windPush = 0;
      this.windIntensity += (0.45 - this.windIntensity) * Math.min(1, dt * 3.5);
      if (this.windTimer <= 0) {
        this.windState = 'active';
        this.windTimer = 1.45;
        this.windPush = 148;
      }
    } else if (this.windState === 'active') {
      this.windTimer -= dt;
      this.windPush = 148;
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
      x: 1050,
      y: GROUND_Y,
      hp: this.stage.bossHp,
      maxHp: this.stage.bossHp,
      resonance: 0,
      pose: 'idle',
      poseTimer: 0,
      hurtFlash: 0,
      attackTimer: 1.35,
      pattern: 0,
      defeated: false,
      defeatTimer: 0,
    };
    if (this.stage.isStormClimax) {
      // Sword disables when facing Storm Boss
      this.stormParryStreak = 0;
    }
    this.whisper = this.stage.bossWhisper;
  }

  _clearAllHazards() {
    this.attacks = [];
    this.pendingShots = [];
    this.lasers = [];
    this.fallingRocks = [];
    this.geysers = [];
    this.airHazards = [];
    this.stickyZones = [];
    this.platforms = [];
    this.warmOrbs = [];
    this.obstacles = [];
    this.gaps = [];
    this.pools = [];
    this.windState = 'idle';
    this.windPush = 0;
  }

  /* ---------- Six Differentiated Stage Beat Choreographies ---------- */

  _onBeat(beatIdx, coins) {
    if (this.boss) return;
    if (beatIdx % 3 !== 0) return;
    const step = (beatIdx / 3) % 5;
    const id = this.stage.id;

    if (id === 1) {
      if (step === 1) {
        this.gaps.push({ x: 1020, w: 118 });
        coins.spawnArc(1032, GROUND_Y - 110, 3, 48, 38);
      } else if (step === 2) {
        this.obstacles.push({ x: 1030, y: GROUND_Y - 134, w: 72, h: 134 });
        coins.spawnLine(910, GROUND_Y - 56, 2, 46);
      } else if (step === 3) {
        this.geysers.push({ x: 1020, w: 74, cycle: (beatIdx * 0.45) % 2.2, period: 2.2, eruptH: 132 });
        coins.spawnArc(1020, GROUND_Y - 160, 3, 46, 28);
      } else if (step === 4) {
        this.attacks.push({
          kind: 'proj',
          projKind: this.stage.projKind,
          x: 1020,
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
        coins.spawnLine(1010, GROUND_Y - 54, 4, 48);
      }
      return;
    }

    if (id === 2) {
      if (step === 1) {
        this.gaps.push({ x: 1020, w: 124 });
        coins.spawnArc(1034, GROUND_Y - 112, 3, 48, 38);
      } else if (step === 2) {
        this.airHazards.push({ kind: 'crimsonSpike', x: 1030, y: GROUND_Y - 148, baseY: GROUND_Y - 148, w: 58, h: 66, slashable: true, phase: 0 });
        coins.spawnLine(995, GROUND_Y - 46, 3, 44);
      } else if (step === 3) {
        this.obstacles.push({ x: 1030, y: GROUND_Y - 134, w: 72, h: 134 });
        coins.spawnLine(910, GROUND_Y - 56, 2, 46);
      } else if (step === 4) {
        this.airHazards.push({ kind: 'crimsonSpike', x: 1000, y: GROUND_Y - 142, baseY: GROUND_Y - 142, w: 54, h: 62, slashable: true, phase: 1.2 });
        this.attacks.push({
          kind: 'proj',
          projKind: 'crimsonDisc',
          x: 1060,
          y: GROUND_Y - 62,
          r: 19,
          vx: -175,
          vy: 0,
          phase: 0,
          parryable: true,
          reflected: false,
        });
      } else {
        this.pools.push({ x: 1020, w: 108, seed: beatIdx * 1.1 });
        coins.spawnArc(1030, GROUND_Y - 104, 3, 46, 36);
      }
      return;
    }

    if (id === 3) {
      if (step === 1) {
        this.fallingRocks.push({ x: 960, y: -50, vy: 500, r: 24, dropping: false, slashable: true, goldenParry: false, phase: 0 });
        this.fallingRocks.push({ x: 1135, y: -50, vy: 500, r: 24, dropping: false, slashable: true, goldenParry: false, phase: 1.1 });
        coins.spawnLine(1010, GROUND_Y - 54, 3, 48);
      } else if (step === 2) {
        this.obstacles.push({ x: 1030, y: GROUND_Y - 148, w: 74, h: 148 });
        coins.spawnArc(1010, GROUND_Y - 170, 3, 44, 24);
      } else if (step === 3) {
        this.gaps.push({ x: 1020, w: 126 });
        coins.spawnArc(1036, GROUND_Y - 114, 3, 48, 38);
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
        coins.spawnArc(1010, GROUND_Y - 118, 3, 46, 36);
      } else {
        coins.spawnLine(1010, GROUND_Y - 54, 4, 48);
      }
      return;
    }

    if (id === 4) {
      if (step === 1) {
        this.stickyZones.push({ x: 980, w: 168 });
        this.gaps.push({ x: 1248, w: 106 });
        coins.spawnArc(1020, GROUND_Y - 108, 3, 48, 34);
      } else if (step === 2) {
        this.obstacles.push({ x: 1030, y: GROUND_Y - 134, w: 72, h: 134 });
        coins.spawnLine(910, GROUND_Y - 56, 2, 46);
      } else if (step === 3) {
        this.airHazards.push({ kind: 'caramelDrip', x: 1030, y: GROUND_Y - 154, baseY: GROUND_Y - 154, w: 54, h: 72, slashable: true, phase: 0 });
        coins.spawnLine(995, GROUND_Y - 48, 3, 46);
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
      } else {
        this.stickyZones.push({ x: 1010, w: 145 });
        coins.spawnLine(1020, GROUND_Y - 104, 3, 48);
      }
      return;
    }

    if (id === 5) {
      if (step === 1) {
        this.gaps.push({ x: 980, w: 330 });
        this.platforms.push({ x: 1076, y: GROUND_Y - 104, w: 138, h: 16, phase: beatIdx });
        coins.spawnArc(1105, GROUND_Y - 165, 3, 44, 28);
      } else if (step === 2) {
        this.obstacles.push({ x: 1030, y: GROUND_Y - 134, w: 72, h: 134 });
        coins.spawnLine(910, GROUND_Y - 56, 2, 46);
      } else if (step === 3) {
        this.airHazards.push({
          kind: 'crystalFloat',
          x: 1030,
          baseY: GROUND_Y - 120,
          y: GROUND_Y - 120,
          w: 54,
          h: 54,
          sineAmp: 42,
          sineFreq: 4.4,
          phase: 0,
          slashable: true,
        });
        coins.spawnLine(995, GROUND_Y - 52, 3, 46);
      } else if (step === 4) {
        this.gaps.push({ x: 1010, w: 136 });
        coins.spawnArc(1026, GROUND_Y - 118, 3, 48, 38);
      } else {
        coins.spawnLine(1010, GROUND_Y - 54, 4, 48);
      }
      return;
    }

    // Stage 6 (Storm)
    if (step === 1) {
      this.windState = 'warn';
      this.windTimer = 0.65;
      this.gaps.push({ x: 1020, w: 118 });
      coins.spawnArc(1032, GROUND_Y - 110, 3, 48, 38);
    } else if (step === 2) {
      this.obstacles.push({ x: 1030, y: GROUND_Y - 134, w: 72, h: 134 });
      coins.spawnLine(910, GROUND_Y - 56, 2, 46);
    } else if (step === 3) {
      this.airHazards.push({ kind: 'iceMirror', x: 1030, y: GROUND_Y - 144, baseY: GROUND_Y - 144, w: 58, h: 68, slashable: true, phase: 0 });
      coins.spawnLine(995, GROUND_Y - 48, 3, 46);
    } else if (step === 4) {
      this.attacks.push({
        kind: 'proj',
        projKind: 'mirrorShard',
        x: 1030,
        y: GROUND_Y - 68,
        r: 20,
        vx: -135,
        vy: 0,
        phase: 0,
        parryable: true,
        reflected: false,
      });
      this.warmOrbs.push({ x: 1040, y: GROUND_Y - 156, r: 17, phase: 0 });
    } else {
      coins.spawnLine(1010, GROUND_Y - 54, 4, 48);
    }
  }

  /* ---------- Six Differentiated Boss Attack Systems ---------- */

  _updateBoss(dt, runner, audio, world, onClear, callbacks = {}) {
    const b = this.boss;
    if (this.stage.isStormClimax) {
      runner.swordEnabled = false;
    }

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

    b.x += (785 - b.x) * Math.min(1, dt * 4);
    if (b.hurtFlash > 0) b.hurtFlash = Math.max(0, b.hurtFlash - dt);

    if (b.poseTimer > 0) {
      b.poseTimer -= dt;
      if (b.poseTimer <= 0) b.pose = 'idle';
    }

    // Gentle passive resonance trickle in Stage 6 so players never stall
    if (this.stage.isStormClimax && !b.defeated) {
      b.resonance = Math.min(100, b.resonance + 2.4 * dt);
      if (b.resonance >= 100) {
        this._triggerStormClear(runner, audio, world);
        return;
      }
    }

    b.attackTimer -= dt;
    if (b.attackTimer > 0) return;

    b.pose = 'attack';
    b.poseTimer = 0.56;
    const pat = b.pattern;
    b.pattern = (b.pattern + 1) % 3;
    const id = this.stage.id;

    if (id === 1) {
      if (pat === 1) {
        this._spawnBossWave('acidWave', -445);
        b.attackTimer = 1.9;
      } else if (pat === 2 && b.hp <= 2) {
        this._spawnParabolicAcid(b.x - 65, -485, -385, 700);
        this.pendingShots.push({
          delay: 0.58,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this.boss.pose = 'attack';
              this.boss.poseTimer = 0.35;
              this._spawnParabolicAcid(this.boss.x - 65, -510, -290, 620);
            }
          },
        });
        b.attackTimer = 2.05;
      } else {
        this._spawnParabolicAcid(b.x - 65, -480, -375, 690);
        b.attackTimer = 1.7;
      }
    } else if (id === 2) {
      if (pat === 0) {
        this._spawnBossWave('crimsonWave', -460);
        this.pendingShots.push({
          delay: 0.44,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this._spawnBossProj('crimsonDisc', this.boss.x - 68, GROUND_Y - 114, -505, 19, true);
            }
          },
        });
        b.attackTimer = 1.95;
      } else if (pat === 1) {
        this.lasers.push({ y: GROUND_Y - 68, warn: 0.68, active: 0.28, parried: false, startX: b.x - 60 });
        world.spawnCallout(b.x - 40, GROUND_Y - 195, '红晶激光锁定!', '#ff9682', 0.95);
        b.attackTimer = 1.85;
      } else {
        this._spawnBossProj('crimsonDisc', b.x - 68, GROUND_Y - 68, -540, 20, true);
        b.attackTimer = 1.65;
      }
    } else if (id === 3) {
      if (pat === 0) {
        this._spawnBossWave('chalkWave', -445);
        this.fallingRocks.push({ x: 225, y: -110, vy: 325, r: 25, dropping: true, slashable: true, goldenParry: true, phase: 0 });
        this.fallingRocks.push({ x: 375, y: -140, vy: 410, r: 23, dropping: true, slashable: true, goldenParry: false, phase: 1.2 });
        b.attackTimer = 2.15;
      } else if (pat === 1) {
        this.attacks.push({
          kind: 'roller',
          projKind: 'chalkDisc',
          bossShot: true,
          x: b.x - 68,
          y: GROUND_Y - 30,
          r: 30,
          vx: -460,
          vy: 0,
          phase: 0,
          parryable: false,
          reflected: false,
        });
        b.attackTimer = 1.85;
      } else {
        this._spawnBossProj('chalkDisc', b.x - 68, GROUND_Y - 72, -460, 23, true);
        b.attackTimer = 1.65;
      }
    } else if (id === 4) {
      if (pat === 0) {
        this._spawnBossProj('caramelGlob', b.x - 68, GROUND_Y - 70, -485, 21, true, { timeShift: true, slowPhase: 0 });
        b.attackTimer = 1.95;
      } else if (pat === 1) {
        this._spawnBossWave('syrupWave', -450);
        this.pendingShots.push({
          delay: 0.58,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this._spawnBossWave('syrupWave', -470, 56);
            }
          },
        });
        b.attackTimer = 2.15;
      } else {
        this.stickyZones.push({ x: b.x - 140, w: 150 });
        this.pendingShots.push({
          delay: 0.4,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this._spawnBossProj('caramelGlob', this.boss.x - 68, GROUND_Y - 72, -475, 21, true, { timeShift: true, slowPhase: 0 });
            }
          },
        });
        b.attackTimer = 2.0;
      }
    } else if (id === 5) {
      if (pat === 0) {
        this._spawnBossProj('xCrystal', b.x - 68, GROUND_Y - 102, -435, 20, true, {
          baseY: GROUND_Y - 102, sineAmp: 52, sineFreq: 6.0, phaseOffset: 0, goldenCore: true,
        });
        this._spawnBossProj('xCrystal', b.x - 68, GROUND_Y - 102, -435, 19, false, {
          baseY: GROUND_Y - 102, sineAmp: 52, sineFreq: 6.0, phaseOffset: Math.PI, darkCore: true,
        });
        b.attackTimer = 1.95;
      } else if (pat === 1) {
        this._spawnBossWave('ribbonWave', -455);
        this.pendingShots.push({
          delay: 0.42,
          fire: () => {
            if (this.boss && !this.boss.defeated) {
              this._spawnBossProj('xCrystal', this.boss.x - 68, GROUND_Y - 96, -470, 20, true, {
                baseY: GROUND_Y - 96, sineAmp: 38, sineFreq: 5.5, phaseOffset: 0, goldenCore: true,
              });
            }
          },
        });
        b.attackTimer = 1.9;
      } else {
        this._spawnBossProj('xCrystal', b.x - 68, GROUND_Y - 104, -475, 20, true, {
          baseY: GROUND_Y - 104, sineAmp: 56, sineFreq: 7.2, phaseOffset: 0, goldenCore: true,
        });
        b.attackTimer = 1.65;
      }
    } else {
      // Stage 6 Storm Climax
      if (pat === 0) {
        const fireShard = () => {
          if (this.boss && !this.boss.defeated) {
            this.boss.pose = 'attack';
            this.boss.poseTimer = 0.35;
            this._spawnBossProj('mirrorShard', this.boss.x - 68, GROUND_Y - 68, -465, 20, true);
          }
        };
        fireShard();
        this.pendingShots.push({ delay: 0.52, fire: fireShard });
        this.pendingShots.push({ delay: 1.04, fire: fireShard });
        b.attackTimer = 2.3;
      } else if (pat === 1) {
        this._spawnBossWave('mistWave', -440);
        this.warmOrbs.push({ x: b.x - 90, y: GROUND_Y - 140, r: 18, phase: 0, vx: -340 });
        this.warmOrbs.push({ x: b.x - 210, y: GROUND_Y - 168, r: 18, phase: 1.4, vx: -340 });
        b.attackTimer = 1.85;
      } else {
        this.windState = 'active';
        this.windTimer = 1.25;
        this.windPush = 140;
        this._spawnBossProj('mirrorShard', b.x - 68, GROUND_Y - 70, -450, 20, true);
        b.attackTimer = 1.75;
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
        this._clearAllHazards();
        this.progress = 1;
        audio.playGoldenWave();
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
        this.whisper = '阿禾放下长剑与盾牌，轻轻走到摇篮旁……';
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

    // Floating Starlight Platforms (Stage 5)
    for (let i = this.platforms.length - 1; i >= 0; i -= 1) {
      const p = this.platforms[i];
      p.x -= effSpeed * dt;
      p.phase += dt * 3;
      if (p.x + p.w < -80) this.platforms.splice(i, 1);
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

    // Terrain Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const o = this.obstacles[i];
      o.x -= effSpeed * dt;
      const oBox = { x: o.x - o.w * 0.44, y: o.y + 8, w: o.w * 0.88, h: o.h - 8 };

      if (slashBox && overlap(slashBox, oBox)) {
        runner.rootsCleared += 1;
        runner.addScore(200, true);
        audio.playSlashBreak();
        world.triggerHitStop(0.05);
        world.triggerShake(6, 0.16);
        world.spawnDebris(o.x, o.y + o.h * 0.5, this.stage.debrisColors);
        world.spawnCallout(o.x, o.y - 10, `劈开${this.stage.obstacleName}!`, this.stage.accent, 1.05);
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

      if (h.slashable && slashBox && overlap(slashBox, hBox)) {
        runner.addScore(220, true);
        audio.playSlashBreak();
        world.triggerHitStop(0.045);
        world.spawnDebris(h.x, h.y, this.stage.debrisColors);
        world.spawnCallout(h.x, h.y - 26, '凌空斩碎!', this.stage.accent, 0.98);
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
        audio.playPerfectParry();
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

    // Red Boss Lock-On Crimson Lasers (Stage 2)
    for (let i = this.lasers.length - 1; i >= 0; i -= 1) {
      const l = this.lasers[i];
      if (l.warn > 0) {
        l.warn -= dt;
      } else {
        l.active -= dt;
        const lBox = { x: 0, y: l.y - 16, w: l.startX, h: 32 };
        if (!l.parried && runner.isParrying && overlap(parryZone, lBox)) {
          l.parried = true;
          runner.perfectParries += 1;
          audio.playPerfectParry();
          world.spawnCallout(runner.x + 28, runner.y - 134, '弹反激光!', '#ffe999', 1.2);
          this._damageBossFromParry(runner, audio, world, null, '激光反制!');
          this.lasers.splice(i, 1);
          continue;
        }
        if (!l.parried && overlap(hurtBox, lBox)) {
          l.parried = true;
          runner.takeDamage(audio, world, '激光横扫!');
        }
        if (l.active <= 0) this.lasers.splice(i, 1);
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
          this.boss.resonance = Math.min(100, this.boss.resonance + 14);
          world.spawnCallout(o.x, o.y - 24, '吸收暖光 +14%', '#ffe99c', 1.0);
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
            const bonus = this.stormParryStreak >= 3 ? 32 : this.stormParryStreak === 2 ? 24 : 18;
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
        if (a.timeShift && a.x <= 500 && a.slowPhase < 0.38) {
          a.slowPhase += dt;
          speedScale = 0.12;
        } else if (a.timeShift && a.slowPhase >= 0.38) {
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
        }
      }

      const aBox = a.kind === 'wave'
        ? { x: a.x - a.w * 0.44, y: a.y - a.h * 0.85, w: a.w * 0.88, h: a.h * 0.85 }
        : { x: a.x - a.r, y: a.y - a.r, w: a.r * 2, h: a.r * 2 };

      if (a.parryable && runner.isParrying && overlap(parryZone, aBox)) {
        runner.perfectParries += 1;
        runner.addScore(300, true);
        audio.playPerfectParry();
        world.triggerHitStop(0.065);
        world.triggerShake(7, 0.2);
        world.spawnRing(runner.x + 34, runner.y - 64, '#ffe89c', 115, 5);
        world.spawnBurst(runner.x + 34, runner.y - 64, '#ffe690', 18);
        world.spawnCallout(runner.x + 22, runner.y - 130, '完美弹反!', '#ffe999', 1.15);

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
            this.boss.resonance = Math.min(100, this.boss.resonance + 12);
            world.spawnCallout(runner.x + 20, runner.y - 122, '暖光护盾 +12%', '#ffe69c', 0.96);
          } else {
            world.spawnCallout(runner.x + 20, runner.y - 122, '盾牌格挡', '#e8ca89', 0.92);
          }
          this.attacks.splice(i, 1);
        } else {
          this.stormParryStreak = 0;
          const msg = a.kind === 'wave' ? '被冲击波及!' : a.kind === 'roller' ? '被滚石撞伤!' : '被飞弹命中!';
          runner.takeDamage(audio, world, msg);
          this.attacks.splice(i, 1);
        }
        continue;
      }

      if (a.x < -80) this.attacks.splice(i, 1);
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

    // Floating Starlight Platforms (Stage 5 hand-painted crystal slab)
    const platImg = assets.get('sprite:prop_helix_platform');
    for (const p of this.platforms) {
      ctx.save();
      const bob = Math.sin(p.phase) * 2.2;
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

    // Falling Rocks (Hand-painted Chalk Tablet + Ground Warning Shadow)
    const chalkImg = assets.get('sprite:proj_chalk_disc');
    for (const r of this.fallingRocks) {
      ctx.save();
      ctx.fillStyle = r.goldenParry ? 'rgba(255, 224, 120, 0.58)' : 'rgba(240, 90, 80, 0.48)';
      ctx.beginPath();
      ctx.ellipse(r.x, GROUND_Y + 3, r.r * 1.15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (r.dropping) {
        ctx.translate(r.x, r.y);
        ctx.rotate(r.phase * 0.45);
        const size = r.r * 2.25;
        if (r.goldenParry) {
          ctx.strokeStyle = '#ffe994';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#ffd86b';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(0, 0, r.r + 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (chalkImg && chalkImg.naturalWidth > 0) {
          if (r.goldenParry) {
            world.drawTintedSprite(ctx, chalkImg, -size * 0.5, -size * 0.5, size, size, 'rgba(255, 232, 138, 0.42)');
          } else {
            ctx.drawImage(chalkImg, -size * 0.5, -size * 0.5, size, size);
          }
        }
      }
      ctx.restore();
    }

    // Red Boss Lock-On Crimson Lasers
    for (const l of this.lasers) {
      ctx.save();
      if (l.warn > 0) {
        ctx.strokeStyle = `rgba(255, 88, 96, ${0.45 + Math.sin(this.songTime * 28) * 0.35})`;
        ctx.setLineDash([12, 8]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, l.y);
        ctx.lineTo(l.startX, l.y);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255, 68, 86, 0.88)';
        ctx.shadowColor = '#ff4456';
        ctx.shadowBlur = 22;
        ctx.fillRect(0, l.y - 16, l.startX, 32);
        ctx.fillStyle = '#fff0ea';
        ctx.fillRect(0, l.y - 5, l.startX, 10);
      }
      ctx.restore();
    }

    // Warm Light Orbs (Stage 6 hand-painted sanctuary orb)
    const warmImg = assets.get('sprite:prop_warm_orb');
    for (const o of this.warmOrbs) {
      ctx.save();
      const grad = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, o.r * 1.9);
      grad.addColorStop(0, 'rgba(255, 240, 178, 0.65)');
      grad.addColorStop(1, 'rgba(255, 224, 132, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 1.9, 0, Math.PI * 2);
      ctx.fill();
      if (warmImg && warmImg.naturalWidth > 0) {
        const pulse = 1 + Math.sin(o.phase) * 0.08;
        const dh = o.r * 2.8 * pulse;
        const dw = dh * (warmImg.naturalWidth / warmImg.naturalHeight);
        ctx.drawImage(warmImg, o.x - dw * 0.5, o.y - dh * 0.5, dw, dh);
      }
      ctx.restore();
    }

    // Sanctuary Cradle
    if (this.sanctuary) {
      const baby = assets.get('sprite:baby');
      if (baby && baby.naturalWidth > 0) {
        const cx = this.sanctuary.cradleX;
        const dh = 108;
        const dw = dh * (baby.naturalWidth / baby.naturalHeight);
        const aura = ctx.createRadialGradient(cx, GROUND_Y - 56, 12, cx, GROUND_Y - 56, 150);
        aura.addColorStop(0, 'rgba(255, 232, 162, 0.58)');
        aura.addColorStop(1, 'rgba(255, 232, 162, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, GROUND_Y - 56, 150, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(baby, cx - dw * 0.5, GROUND_Y - dh, dw, dh);
      }
      return;
    }

    // Animated 3-Pose Boss
    if (this.boss) {
      const b = this.boss;
      if (!b.defeated || b.defeatTimer < 0.75) {
        const key = `sprite:${this.stage.bossKey}_${b.pose}`;
        const img = assets.get(key);
        const bob = b.pose === 'idle' ? Math.sin(this.songTime * 5.0) * 5 : 0;
        const recoil = b.pose === 'hurt' ? 14 : b.pose === 'attack' ? -10 : 0;

        ctx.save();
        if (b.defeated) ctx.globalAlpha = Math.max(0, 1 - b.defeatTimer / 0.75);

        ctx.fillStyle = 'rgba(8, 14, 12, 0.48)';
        ctx.beginPath();
        ctx.ellipse(b.x + recoil, GROUND_Y + 4, 78, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        if (img && img.naturalWidth > 0) {
          const dh = 236;
          const dw = dh * (img.naturalWidth / img.naturalHeight);
          const dx = b.x + recoil - dw * 0.5;
          const dy = b.y - dh + bob;
          if (b.hurtFlash > 0) {
            world.drawTintedSprite(ctx, img, dx, dy, dw, dh, 'rgba(255, 245, 195, 0.85)');
          } else {
            ctx.drawImage(img, dx, dy, dw, dh);
          }
        }

        if (!b.defeated && !this.stage.isStormClimax) {
          for (let i = 0; i < b.maxHp; i += 1) {
            const px = b.x - ((b.maxHp - 1) * 18) / 2 + i * 18;
            const py = b.y - 252;
            ctx.fillStyle = i < b.hp ? this.stage.accent : 'rgba(30, 30, 40, 0.65)';
            ctx.strokeStyle = '#fff0b8';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // Boss Projectiles, Waves & Rollers
    for (const a of this.attacks) {
      if (a.kind === 'wave') {
        this._drawWaveVfx(ctx, a);
      } else {
        this._drawProjVfx(ctx, assets, world, a);
      }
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

  _drawWaveVfx(ctx, a) {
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

    ctx.save();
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
