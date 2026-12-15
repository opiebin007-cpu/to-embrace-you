/**
 * Procedural 112 BPM Storybook-Fantasy Adaptive Soundtrack & Tactile Combat SFX
 * Routes 4-track BGM through a warm lowpass filter + stereo hall reverb + DynamicsCompressor.
 */

export const BPM = 112;
export const BEAT_SEC = 60 / BPM; // ~0.5357s

// 32-step (4-bar, 8th-note grid) storybook themes per biome
const BIOME_THEMES = {
  // Stage 1: Sticky Swamp Forest — A Aeolian mysterious forest ocarina/flute
  // Am9 -> Fmaj7 -> Dm9 -> Em7
  swamp: {
    leadStyle: 'flute',
    chords: [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [164.81, 246.94, 293.66],
    ],
    bass: [110.0, 87.31, 73.42, 82.41],
    arp: [0, 1, 2, 1, 0, 2, 1, 2],
    melody: [
      440.0, null, 523.25, 493.88, 440.0, null, 392.0, null,
      349.23, null, 440.0, 523.25, 493.88, null, 329.63, null,
      293.66, 329.63, 349.23, null, 440.0, null, 392.0, 349.23,
      329.63, null, 392.0, 493.88, 440.0, null, null, null,
    ],
  },
  // Stage 2: Red Crystal Bridge — E Phrygian/Minor energetic plucked lute
  // Em -> Cmaj7 -> Am -> B7
  crimson: {
    leadStyle: 'lute',
    chords: [
      [164.81, 246.94, 329.63],
      [196.0, 261.63, 329.63],
      [220.0, 261.63, 329.63],
      [185.0, 246.94, 311.13],
    ],
    bass: [82.41, 130.81, 110.0, 123.47],
    arp: [0, 2, 1, 2, 0, 1, 2, 1],
    melody: [
      659.25, null, 587.33, 659.25, 493.88, null, 523.25, 493.88,
      392.0, null, 493.88, 523.25, 659.25, null, 523.25, null,
      440.0, 523.25, 587.33, null, 659.25, 587.33, 523.25, 493.88,
      493.88, null, 622.25, 493.88, 659.25, null, null, null,
    ],
  },
  // Stage 3: Chalk Cliff — D Dorian / Lydian noble horn & cello cliff march
  // Dm -> Bbmaj7 -> C -> Asus4->A
  chalk: {
    leadStyle: 'horn',
    chords: [
      [174.61, 220.0, 293.66],
      [174.61, 233.08, 293.66],
      [196.0, 261.63, 329.63],
      [164.81, 220.0, 329.63],
    ],
    bass: [73.42, 116.54, 130.81, 110.0],
    arp: [0, 1, 2, 0, 1, 2, 1, 2],
    melody: [
      293.66, null, 349.23, 440.0, 523.25, null, 440.0, null,
      466.16, null, 440.0, 392.0, 349.23, null, 293.66, null,
      392.0, null, 440.0, 523.25, 587.33, null, 523.25, 440.0,
      440.0, null, 392.0, 329.63, 293.66, null, null, null,
    ],
  },
  // Stage 4: Amber Lake — B Dorian / D Major sunlit dreamy fairytale music-box celesta
  // Bm7 -> Gmaj7 -> Dmaj7 -> F#m7
  amber: {
    leadStyle: 'celesta',
    chords: [
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 369.99],
      [220.0, 293.66, 369.99],
      [185.0, 277.18, 329.63],
    ],
    bass: [123.47, 98.0, 146.83, 92.5],
    arp: [0, 1, 2, 1, 2, 0, 1, 2],
    melody: [
      739.99, null, 659.25, 587.33, 493.88, null, 587.33, null,
      493.88, 587.33, 739.99, null, 783.99, null, 659.25, null,
      587.33, null, 659.25, 739.99, 880.0, null, 739.99, 659.25,
      554.37, null, 659.25, 554.37, 493.88, null, null, null,
    ],
  },
  // Stage 5: Helix Starry Void — Bb Minor floating cosmic crystal glass-harp
  // Bbm -> Gbmaj7 -> Ebm7 -> F7
  helix: {
    leadStyle: 'glass',
    chords: [
      [233.08, 277.18, 349.23],
      [185.0, 233.08, 277.18, 349.23],
      [155.56, 233.08, 277.18, 311.13],
      [174.61, 220.0, 261.63, 311.13],
    ],
    bass: [116.54, 92.5, 77.78, 87.31],
    arp: [0, 2, 1, 3, 2, 1, 0, 2],
    melody: [
      698.46, null, 622.25, 554.37, 466.16, null, 554.37, null,
      622.25, null, 554.37, 466.16, 554.37, null, 415.3, null,
      466.16, 554.37, 622.25, null, 698.46, null, 622.25, 554.37,
      523.25, null, 466.16, 415.3, 466.16, null, null, null,
    ],
  },
  // Stage 6: Winter Storm Climax — F Minor poignant fairytale piano + strings (shifts Bar 4 on Phase 3 dawn)
  // Fm -> Dbmaj7 -> Eb -> C7 (Phase 3 shifts Bar 4 to Abmaj7 dawn lift)
  storm: {
    leadStyle: 'piano',
    chords: [
      [174.61, 207.65, 261.63],
      [174.61, 207.65, 277.18, 349.23],
      [155.56, 233.08, 311.13],
      [196.0, 261.63, 329.63],
    ],
    chordsClimax: [
      [174.61, 207.65, 261.63],
      [174.61, 207.65, 277.18, 349.23],
      [155.56, 233.08, 311.13],
      [207.65, 261.63, 311.13, 392.0],
    ],
    bass: [87.31, 138.59, 77.78, 130.81],
    arp: [0, 1, 2, 1, 0, 2, 1, 2],
    melody: [
      523.25, null, 622.25, 587.33, 523.25, null, 466.16, 415.3,
      349.23, null, 415.3, 523.25, 466.16, null, 349.23, null,
      466.16, null, 523.25, 622.25, 698.46, null, 622.25, 523.25,
      523.25, null, 466.16, 415.3, 392.0, null, null, null,
    ],
  },
  // Epilogue Sanctuary: Warm sunlit morning embrace lullaby
  // Cmaj9 -> Fmaj7 -> Am9 -> G6
  sanctuary: {
    leadStyle: 'lullaby',
    chords: [
      [261.63, 329.63, 392.0],
      [174.61, 261.63, 329.63],
      [220.0, 261.63, 392.0],
      [196.0, 293.66, 329.63],
    ],
    bass: [130.81, 87.31, 110.0, 98.0],
    arp: [0, 1, 2, 1, 0, 1, 2, 1],
    melody: [
      523.25, null, 659.25, null, 783.99, null, 659.25, null,
      523.25, null, 587.33, null, 659.25, null, null, null,
      783.99, null, 659.25, null, 587.33, null, 523.25, null,
      587.33, null, 659.25, null, 523.25, null, null, null,
    ],
  },
};

const semi = (root, st) => root * Math.pow(2, st / 12);
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Original 16-bar Storybook Launch Theme 《追光之约》 (D Major / B Minor, 74 BPM)
// Felt concert piano + legato strings + warm cello + crystalline celesta sparkles (100% original procedural composition)
const LAUNCH_THEME = {
  bpm: 74,
  bars: [
    // --- A Section (Bars 0-7): Intimate felt piano & solo cello ---
    { // Bar 0: Dadd9
      bass: 38,
      pad: [50, 57, 64, 66],
      arp: [50, 57, 64, 66, 69, 64, 66, 69],
      melody: [[74, 3], null, null, [76, 1], [78, 2], null, [76, 2], null],
      sparkle: [86, null, null, null, 81, null, null, null],
    },
    { // Bar 1: A/C#
      bass: 37,
      pad: [49, 57, 64, 69],
      arp: [49, 57, 64, 69, 73, 69, 64, 57],
      melody: [[73, 4], null, null, null, [69, 2], null, [73, 2], null],
      sparkle: null,
    },
    { // Bar 2: Bm7(11)
      bass: 47,
      pad: [47, 54, 57, 62, 64],
      arp: [47, 54, 57, 62, 64, 66, 62, 57],
      melody: [[74, 3], null, null, [76, 1], [78, 2], null, [81, 2], null],
      sparkle: [86, null, null, null, null, null, 88, null],
    },
    { // Bar 3: F#m7
      bass: 42,
      pad: [54, 61, 64, 69],
      arp: [54, 61, 64, 69, 73, 69, 64, 61],
      melody: [[76, 5], null, null, null, null, [73, 1.5], [74, 1.5], null],
      sparkle: null,
    },
    { // Bar 4: Gmaj7 (Strings & cello softly enter)
      bass: 43,
      pad: [55, 62, 66, 71],
      arp: [55, 62, 66, 71, 74, 71, 66, 62],
      melody: [[79, 3], null, null, [78, 1], [76, 2], null, [74, 2], null],
      sparkle: [91, null, null, null, 86, null, null, null],
      strings: true,
    },
    { // Bar 5: D/F#
      bass: 42,
      pad: [54, 62, 66, 69],
      arp: [54, 62, 69, 74, 69, 66, 62, 57],
      melody: [[78, 4], null, null, null, [74, 2], null, [73, 2], null],
      sparkle: null,
      strings: true,
    },
    { // Bar 6: Em7(9)
      bass: 40,
      pad: [52, 59, 62, 66],
      arp: [52, 59, 66, 67, 71, 67, 66, 59],
      melody: [[71, 3], null, null, [73, 1], [74, 2], null, [76, 2], null],
      sparkle: [88, null, null, null, null, null, 86, null],
      strings: true,
    },
    { // Bar 7: A7sus4 -> A7
      bass: 45,
      pad: [57, 64, 67, 73],
      arp: [57, 64, 67, 74, 64, 69, 73, 67],
      melody: [[74, 3], null, null, [73, 1], [73, 3], null, null, [69, 1]],
      sparkle: null,
      strings: true,
    },
    // --- B Section (Bars 8-15): Lush swelling strings, soaring piano & poignant Gm6 turn ---
    { // Bar 8: Gmaj9
      bass: 43,
      pad: [55, 62, 66, 69, 71],
      arp: [55, 62, 66, 69, 71, 74, 69, 66],
      melody: [[83, 3], null, null, [81, 1], [78, 2], null, [79, 2], null],
      sparkle: [91, null, 86, null, 93, null, null, null],
      strings: true,
      climax: true,
    },
    { // Bar 9: A/G
      bass: 43,
      pad: [57, 61, 64, 69],
      arp: [55, 61, 64, 69, 73, 69, 64, 61],
      melody: [[81, 4], null, null, null, [76, 2], null, [78, 2], null],
      sparkle: [88, null, null, null, 85, null, null, null],
      strings: true,
      climax: true,
    },
    { // Bar 10: F#m7
      bass: 42,
      pad: [54, 61, 64, 69],
      arp: [54, 61, 64, 69, 73, 69, 64, 61],
      melody: [[81, 3], null, null, [78, 1], [76, 2], null, [74, 2], null],
      sparkle: [88, null, null, null, null, null, 86, null],
      strings: true,
      climax: true,
    },
    { // Bar 11: Bm9
      bass: 47,
      pad: [47, 54, 57, 61, 62],
      arp: [47, 54, 61, 62, 66, 69, 66, 61],
      melody: [[78, 4], null, null, null, [74, 2], null, [76, 2], null],
      sparkle: [90, null, null, null, 86, null, null, null],
      strings: true,
      climax: true,
    },
    { // Bar 12: Em9
      bass: 40,
      pad: [52, 59, 62, 66, 67],
      arp: [52, 59, 66, 67, 71, 74, 71, 66],
      melody: [[79, 3], null, null, [78, 1], [76, 2], null, [74, 2], null],
      sparkle: [91, null, null, null, 88, null, null, null],
      strings: true,
      climax: true,
    },
    { // Bar 13: Gm6 (poignant minor subdominant turn)
      bass: 43,
      pad: [55, 58, 62, 64],
      arp: [55, 58, 62, 64, 67, 64, 62, 58],
      melody: [[79, 3], null, null, [76, 1], [74, 2], null, [70, 2], null],
      sparkle: [86, null, null, null, 82, null, null, null],
      strings: true,
      climax: true,
    },
    { // Bar 14: D/A -> Asus4
      bass: 45,
      pad: [57, 62, 66, 69],
      arp: [57, 62, 64, 69, 74, 69, 64, 62],
      melody: [[69, 2], null, [74, 2], null, [78, 2], null, [76, 2], null],
      sparkle: [86, null, null, null, 90, null, 88, null],
      strings: true,
      climax: true,
    },
    { // Bar 15: Dadd9 (peaceful cadence & breath into Bar 0)
      bass: 38,
      pad: [50, 57, 64, 66],
      arp: [50, 57, 64, 66, 69, 74, 69, 66],
      melody: [[74, 6], null, null, null, null, null, null, null],
      sparkle: [86, null, 90, null, 93, null, null, null],
      strings: true,
    },
  ],
};

// Dark minor / Phrygian Battle Theme per biome (instantly replaces cozy exploration theme on Boss spawn)
const BOSS_ROOTS = {
  swamp: 110.0,     // A Phrygian / Harmonic Minor
  crimson: 82.41,   // E Phrygian Dominant
  chalk: 73.42,     // D Minor heavy cliff
  amber: 92.5,      // F# Minor (breaks sunlit D Major celesta immediately!)
  helix: 116.54,    // Bb Minor cosmic peril
  storm: 87.31,     // F Minor tragic-epic final climax
};

// Relentless i -> bVI -> bII -> V7 4-bar minor/Phrygian battle progression
const BOSS_BAR_ROOTS = [0, 8, 1, 7];
const BOSS_CHORDS_SEMI = [
  [0, 3, 7],       // i
  [8, 12, 15],     // bVI
  [1, 5, 8],       // bII (ominous Phrygian tension!)
  [7, 11, 14, 17], // V7
];

// Sharp, leaping dark showdown melody (semitones above BOSS_ROOTS[biome])
const BOSS_MELODY_SEMI = [
  12, null, 15, 19, 20, 19, 15, 13,
  12, null, 20, null, 19, 15, 13, 12,
  13, null, 17, 20, 19, null, 17, 15,
  19, 18, 19, 20, 23, null, 24, 23,
];

// Desperate high-register climax battle melody (Enraged / Stage 6 Phase 3)
const BOSS_CLIMAX_SEMI = [
  24, 23, 24, 27, 26, 24, 20, 19,
  20, null, 24, 27, 29, 27, 24, 20,
  25, 24, 25, 29, 27, 25, 24, 20,
  23, 24, 26, 27, 31, 29, 27, 26,
];

export class RhythmAudio {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.reverb = null;
    this.bgmBus = null;
    this.bgmDuckGain = null;
    this.bgmToneFilter = null;
    this.bgmDryGain = null;
    this.bgmWetGain = null;
    this.sfxBus = null;
    this.sfxWetSend = null;
    this.impactBus = null;
    this.impactShaper = null;
    this.impactWetSend = null;
    this.noiseBuffer = null;
    this.windSource = null;
    this.windFilter = null;
    this.windGain = null;
    this.enabled = true;
    this.ducked = false;
    this.biome = 'swamp';
    this.lastStep = -1;
    this.lastSongTime = 0;
    this.musicEighths = 0;
    this.currentBpm = BPM;
    this.inBossMix = false;

    this.launchBus = null;
    this.launchDryGain = null;
    this.launchWetGain = null;
    this.launchTargetVol = 0.72;
    this.launchWanted = true;
    this._launchTimer = 0;
    this._launchStopTimeout = 0;
    this._launchNextNoteTime = 0;
    this._launchStep = 0;
    this._launchPlaying = false;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this._stopLaunchScheduler();
        if (this.launchBus && this.ctx) {
          this.launchBus.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        }
        if (this.ctx && this.ctx.state === 'running') {
          this.setWindLevel(0);
          this.ctx.suspend().catch(() => {});
        }
      } else {
        if (this.ctx && this.enabled && this.ctx.state === 'suspended') {
          this.ctx.resume().then(() => {
            if (this.enabled && this.launchWanted && !document.hidden) {
              this.startLaunchBgm(420);
            }
          }).catch(() => {});
        } else if (this.enabled && this.launchWanted) {
          this.startLaunchBgm(420);
        }
      }
    });
  }

  isLaunchPlaying() {
    return Boolean(this._launchPlaying && this.ctx && this.ctx.state === 'running');
  }

  async startLaunchBgm(fadeMs = 500) {
    this.launchWanted = true;
    if (!this.enabled || document.hidden) return false;
    if (!this._initGraph() || !this.ctx || !this.launchBus) return false;
    if (this._launchStopTimeout) {
      clearTimeout(this._launchStopTimeout);
      this._launchStopTimeout = 0;
    }
    if (this.ctx.state === 'suspended') {
      await Promise.race([
        this.ctx.resume().catch(() => {}),
        new Promise((r) => setTimeout(r, 80)),
      ]);
    }
    if (this.ctx.state !== 'running') return false;
    this._startLaunchScheduler();
    const now = this.ctx.currentTime;
    const rampSec = Math.max(0.03, fadeMs / 1000);
    try {
      this.launchBus.gain.cancelScheduledValues(now);
      const cur = Math.max(0.0001, this.launchBus.gain.value);
      this.launchBus.gain.setValueAtTime(cur, now);
      this.launchBus.gain.exponentialRampToValueAtTime(this.launchTargetVol, now + rampSec);
    } catch {
      this.launchBus.gain.value = this.launchTargetVol;
    }
    return true;
  }

  stopLaunchBgm(fadeMs = 420) {
    this.launchWanted = false;
    if (this._launchStopTimeout) {
      clearTimeout(this._launchStopTimeout);
      this._launchStopTimeout = 0;
    }
    if (!this.ctx || !this.launchBus || fadeMs <= 0) {
      this._stopLaunchScheduler();
      if (this.launchBus && this.ctx) {
        try {
          this.launchBus.gain.cancelScheduledValues(this.ctx.currentTime);
          this.launchBus.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        } catch {}
      }
      return;
    }
    const now = this.ctx.currentTime;
    const rampSec = Math.max(0.04, fadeMs / 1000);
    try {
      this.launchBus.gain.cancelScheduledValues(now);
      const cur = Math.max(0.0001, this.launchBus.gain.value);
      this.launchBus.gain.setValueAtTime(cur, now);
      this.launchBus.gain.exponentialRampToValueAtTime(0.0001, now + rampSec);
    } catch {}
    this._launchStopTimeout = setTimeout(() => {
      this._launchStopTimeout = 0;
      if (!this.launchWanted) {
        this._stopLaunchScheduler();
      }
    }, fadeMs + 45);
  }

  _makeSoftClipCurve(drive = 2.2) {
    const n = 1024;
    const curve = new Float32Array(n);
    const norm = Math.tanh(drive) || 1;
    for (let i = 0; i < n; i += 1) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * drive) / norm;
    }
    return curve;
  }

  resetClock() {
    this.lastSongTime = 0;
    this.musicEighths = 0;
    this.lastStep = -1;
    this.currentBpm = BPM;
    this.inBossMix = false;
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.bgmToneFilter) this.bgmToneFilter.frequency.setTargetAtTime(4600, now, 0.12);
      if (this.bgmWetGain) this.bgmWetGain.gain.setTargetAtTime(0.42, now, 0.12);
      if (this.bgmDuckGain) this.bgmDuckGain.gain.setTargetAtTime(1.0, now, 0.08);
    } catch {}
  }

  _duckImpact(depth = 0.44, holdSec = 0.085) {
    if (!this.ctx || !this.bgmDuckGain) return;
    try {
      const now = this.ctx.currentTime;
      this.bgmDuckGain.gain.cancelScheduledValues(now);
      this.bgmDuckGain.gain.setTargetAtTime(depth, now, 0.008);
      this.bgmDuckGain.gain.setTargetAtTime(1.0, now + holdSec, 0.09);
    } catch {}
  }

  _updateBossMix(inBoss) {
    if (this.inBossMix === inBoss) return;
    this.inBossMix = inBoss;
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.bgmToneFilter) {
        this.bgmToneFilter.frequency.setTargetAtTime(inBoss ? 7800 : 4600, now, 0.22);
      }
      if (this.bgmWetGain) {
        this.bgmWetGain.gain.setTargetAtTime(inBoss ? 0.18 : 0.42, now, 0.22);
      }
      if (this.bgmBus && !this.ducked) {
        this.bgmBus.gain.setTargetAtTime(inBoss ? 0.54 : 0.48, now, 0.22);
      }
    } catch {}
  }

  _buildHallImpulse(seconds = 1.85) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const impulse = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i += 1) {
        const decay = Math.pow(1 - i / len, 2.6);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * decay;
      }
    }
    return impulse;
  }

  _initGraph() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 5;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.16;
    this.compressor.connect(this.ctx.destination);

    // Stereo acoustic hall reverb
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this._buildHallImpulse(1.85);
    this.reverb.connect(this.compressor);

    // BGM master bus -> micro-duck gain -> warm lowpass -> dry + stereo hall reverb
    this.bgmBus = this.ctx.createGain();
    this.bgmBus.gain.value = 0.48;

    this.bgmDuckGain = this.ctx.createGain();
    this.bgmDuckGain.gain.value = 1.0;
    this.bgmBus.connect(this.bgmDuckGain);

    this.bgmToneFilter = this.ctx.createBiquadFilter();
    this.bgmToneFilter.type = 'lowpass';
    this.bgmToneFilter.frequency.value = 4600;
    this.bgmToneFilter.Q.value = 0.6;
    this.bgmDuckGain.connect(this.bgmToneFilter);

    this.bgmDryGain = this.ctx.createGain();
    this.bgmDryGain.gain.value = 0.78;
    this.bgmToneFilter.connect(this.bgmDryGain);
    this.bgmDryGain.connect(this.compressor);

    this.bgmWetGain = this.ctx.createGain();
    this.bgmWetGain.gain.value = 0.42;
    this.bgmToneFilter.connect(this.bgmWetGain);
    this.bgmWetGain.connect(this.reverb);

    // Launch cover ballad bus -> concert hall stereo space (dry + lush hall reverb)
    this.launchBus = this.ctx.createGain();
    this.launchBus.gain.value = 0.0001;

    this.launchDryGain = this.ctx.createGain();
    this.launchDryGain.gain.value = 0.72;
    this.launchBus.connect(this.launchDryGain);
    this.launchDryGain.connect(this.compressor);

    this.launchWetGain = this.ctx.createGain();
    this.launchWetGain.gain.value = 0.54;
    this.launchBus.connect(this.launchWetGain);
    this.launchWetGain.connect(this.reverb);

    // SFX bus -> dry compressor + subtle space send
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.74;
    this.sfxBus.connect(this.compressor);

    this.sfxWetSend = this.ctx.createGain();
    this.sfxWetSend.gain.value = 0.1;
    this.sfxBus.connect(this.sfxWetSend);
    this.sfxWetSend.connect(this.reverb);

    // Dedicated punch/impact bus -> soft-clip analog saturation -> compressor
    this.impactBus = this.ctx.createGain();
    this.impactBus.gain.value = 0.86;

    this.impactShaper = this.ctx.createWaveShaper();
    this.impactShaper.curve = this._makeSoftClipCurve(2.2);
    this.impactShaper.oversample = '2x';

    this.impactBus.connect(this.impactShaper);
    this.impactShaper.connect(this.compressor);

    this.impactWetSend = this.ctx.createGain();
    this.impactWetSend.gain.value = 0.11;
    this.impactShaper.connect(this.impactWetSend);
    this.impactWetSend.connect(this.reverb);

    // Shared 2.5s white noise buffer for percussion, SFX, and looping blizzard wind
    const noiseLen = Math.floor(this.ctx.sampleRate * 2.5);
    this.noiseBuffer = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    // Continuous blizzard ambient wind loop (modulated via setWindLevel)
    this.windSource = this.ctx.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 420;
    this.windFilter.Q.value = 2.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.0001;

    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.compressor);
    this.windSource.start();
    return true;
  }

  async enable(allowAutoplay = false) {
    this.enabled = true;
    this._initGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      const res = this.ctx.resume().catch(() => {});
      if (!allowAutoplay) await Promise.race([res, new Promise((r) => setTimeout(r, 80))]);
    }
    if (this.launchWanted && !document.hidden) {
      await this.startLaunchBgm(480);
    }
    return true;
  }

  async tryAutoplayLaunch() {
    this.enabled = true;
    this.launchWanted = true;
    this._initGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!document.hidden) {
      return this.startLaunchBgm(550);
    }
    return false;
  }

  unlockFromGesture() {
    if (!this.enabled) return;
    this._initGraph();
    const startIfWanted = () => {
      if (this.enabled && this.launchWanted && !document.hidden && !this._launchPlaying) {
        this.startLaunchBgm(360);
      }
    };
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(startIfWanted).catch(() => {});
    } else {
      startIfWanted();
    }
  }

  async toggle() {
    if (this.enabled) {
      this.enabled = false;
      this.setWindLevel(0);
      this._stopLaunchScheduler();
      if (this.launchBus && this.ctx) {
        try {
          this.launchBus.gain.cancelScheduledValues(this.ctx.currentTime);
          this.launchBus.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        } catch {}
      }
      if (this.ctx && this.ctx.state === 'running') await this.ctx.suspend();
      return false;
    }
    return this.enable();
  }

  setBiome(biome) {
    this.biome = BIOME_THEMES[biome] ? biome : 'swamp';
  }

  setDucked(ducked) {
    this.ducked = Boolean(ducked);
    if (!this.bgmBus || !this.ctx) return;
    const target = this.ducked ? 0.1 : (this.inBossMix ? 0.54 : 0.48);
    try {
      this.bgmBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.18);
    } catch {
      this.bgmBus.gain.value = target;
    }
    if (this.ducked) this.setWindLevel(0);
  }

  setWindLevel(level = 0) {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const clamped = !this.enabled || this.ducked || document.hidden
      ? 0
      : Math.max(0, Math.min(1, level));
    const targetGain = 0.0001 + clamped * 0.14;
    const targetFreq = 320 + clamped * 640;
    try {
      const now = this.ctx.currentTime;
      this.windGain.gain.setTargetAtTime(targetGain, now, 0.14);
      this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.16);
    } catch {
      this.windGain.gain.value = targetGain;
      this.windFilter.frequency.value = targetFreq;
    }
  }

  /** Called every frame with current song clock; snaps immediately to high-tension Battle Theme on Boss spawn */
  syncBeat(songTime, intensity = 1, state = {}) {
    if (!this.enabled || !this.ctx || !this.bgmBus || document.hidden) return;

    let dt = 0;
    if (songTime < this.lastSongTime) {
      this.musicEighths = 0;
      this.lastStep = -1;
      dt = Math.min(0.05, Math.max(0, songTime));
    } else {
      dt = Math.min(0.08, Math.max(0, songTime - this.lastSongTime));
    }
    this.lastSongTime = songTime;

    const isSanctuary = this.biome === 'sanctuary';
    const inBoss = Boolean(state.inBoss) && !isSanctuary;
    const climax = Boolean(state.enraged || state.stormPhase === 3) && !isSanctuary;
    const targetBpm = isSanctuary ? 96 : !inBoss ? 112 : climax ? 156 : 142;

    const enteringBoss = inBoss && !this.inBossMix;
    if (enteringBoss) {
      // Snap immediately onto Bar 0 Downbeat at battle speed
      this.currentBpm = targetBpm;
      this.musicEighths = Math.ceil(this.musicEighths / 32) * 32;
      this.lastStep = Math.floor(this.musicEighths) - 1;
    } else {
      this.currentBpm += (targetBpm - this.currentBpm) * Math.min(1, dt * 5.0);
    }
    this.musicEighths += dt * (this.currentBpm / 60) * 2;

    const eighth = Math.floor(this.musicEighths);
    if (eighth === this.lastStep) return;
    this.lastStep = eighth;

    this._updateBossMix(inBoss);

    const step = ((eighth % 32) + 32) % 32;
    const bar = Math.floor(step / 8);
    const inBar = step % 8;
    const sixteenthSec = (60 / this.currentBpm) * 0.25;

    if (inBoss) {
      const root = BOSS_ROOTS[this.biome] || 110.0;
      const barSemi = BOSS_BAR_ROOTS[bar];
      const barBass = semi(root, barSemi);
      const bossChord = BOSS_CHORDS_SEMI[bar].map((s) => semi(root, s + 12));

      // Downbeat Crash Cymbal every 4-bar cycle + dark minor chord pad & low War Brass
      if (step === 0) {
        this._playCrashCymbal(climax ? 0.165 : 0.13);
      }
      if (inBar === 0) {
        const isPhrygian = bar === 2;
        this._playBossBrass(barBass, climax ? 0.21 : 0.18, 0.56, isPhrygian);
        bossChord.forEach((f) => this._playPadNote(f, climax ? 0.08 : 0.068, 1.45));
      } else if (bar % 2 === 1 && inBar === 6) {
        const stabSemi = barSemi + (bar === 3 ? 1 : 0);
        this._playBossBrass(semi(root, stabSemi), 0.18, 0.34, true);
      }

      // Piercing Orchestral Battle Violin/Brass Lead
      const leadSemi = (climax ? BOSS_CLIMAX_SEMI : BOSS_MELODY_SEMI)[step];
      if (leadSemi !== null) {
        this._playBossLead(semi(root, leadSemi), (climax ? 0.215 : 0.19) * Math.min(1.15, intensity), climax);
      }

      // Relentless 16th-note Galloping Cello/Harpsichord Ostinato
      const accent = inBar === 0 || inBar === 3 || inBar === 6;
      const chugBase = semi(root, barSemi + 12);
      const chugGallop = semi(root, barSemi + (inBar % 2 === 0 ? 19 : 24));
      this._playBossOstinato(chugBase, (accent ? 0.2 : 0.145) * Math.min(1.15, intensity), accent);
      this._playBossOstinato(chugGallop, (climax ? 0.155 : 0.125) * Math.min(1.15, intensity), false, sixteenthSec);

      // Driving Sub-Bass Heartbeat Pulse
      if (inBar % 2 === 0 || climax) {
        this._tone(barBass, 'triangle', 0.24 * Math.min(1.15, intensity), 0.17, 0.004, barBass * 0.96, this.bgmBus);
      }

      // Shimmering High-String Tremolo Anxiety in Enraged / Final Climax
      if (climax) {
        const tremFreq = semi(root, 24 + (bar === 3 ? 11 : 7));
        this._filteredTone(tremFreq, 'sawtooth', 0.064, 0.08, 0.003, 4200, 1800, this.bgmBus);
        this._filteredTone(tremFreq, 'sawtooth', 0.056, 0.08, 0.003, 4200, 1800, this.bgmBus, sixteenthSec);
      }

      // Pounding War Taiko + Military Snare + 16th-Note Marching Rolls
      this._playPercussion(inBar, bar, true, climax, sixteenthSec);
      return;
    }

    const theme = BIOME_THEMES[this.biome] || BIOME_THEMES.swamp;
    const chords = (this.biome === 'storm' && state.stormPhase === 3 && theme.chordsClimax)
      ? theme.chordsClimax
      : theme.chords;
    const chord = chords[bar];
    const bassFreq = theme.bass[bar];

    // Track 1: Warm String / Choir Pad on bar downbeats
    if (inBar === 0) {
      const padVol = (isSanctuary ? 0.075 : 0.088) * Math.min(1.18, intensity);
      const padDur = isSanctuary ? 2.85 : 2.35;
      chord.forEach((f) => this._playPadNote(f, padVol, padDur));
    }

    // Track 2: Lyrical Storybook Lead Melody
    const melNote = theme.melody[step];
    if (melNote) {
      const melPeak = (isSanctuary ? 0.135 : 0.175) * Math.min(1.22, intensity);
      this._playLeadNote(melNote, theme.leadStyle, melPeak, false);
    }

    // Track 3: Gentle Harp Arpeggio + Cello Bass
    const arpFreq = chord[theme.arp[inBar] % chord.length] * (isSanctuary ? 1 : 1.5);
    if (inBar % 2 === 1) {
      this._playHarpNote(arpFreq, (isSanctuary ? 0.062 : 0.072) * Math.min(1.2, intensity));
    }
    if (isSanctuary) {
      if (inBar === 0) this._tone(bassFreq, 'sine', 0.12, 1.4, 0.06, null, this.bgmBus);
      return;
    }
    if (inBar === 0 || inBar === 4) {
      this._tone(bassFreq, 'triangle', 0.18, 0.48, 0.014, bassFreq * 0.97, this.bgmBus);
    }

    // Track 4: Calm Storybook Exploration Frame Drum
    this._playPercussion(inBar, bar, false, false, sixteenthSec);
  }

  _playPadNote(freq, peak, dur) {
    if (!this.enabled || !this.ctx || !this.bgmBus) return;
    const start = this.ctx.currentTime;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1050, start);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.24);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    lp.connect(g);
    g.connect(this.bgmBus);

    [-4.5, 4.5].forEach((cents, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime(cents, start);
      const subGain = this.ctx.createGain();
      subGain.gain.value = idx === 0 ? 0.65 : 0.28;
      osc.connect(subGain);
      subGain.connect(lp);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    });
  }

  _playLeadNote(freq, style, peak, inBoss = false) {
    if (!this.enabled || !this.ctx || !this.bgmBus) return;
    const dur = inBoss ? 0.38 : 0.48;
    if (style === 'flute') {
      this._tone(freq, 'triangle', peak * 0.92, dur, 0.035, null, this.bgmBus);
      this._tone(freq * 2, 'sine', peak * 0.22, dur * 0.85, 0.04, null, this.bgmBus);
    } else if (style === 'lute') {
      this._filteredTone(freq, 'sawtooth', peak * 0.72, 0.34, 0.006, 2200, 620, this.bgmBus);
      this._tone(freq, 'triangle', peak * 0.55, 0.32, 0.005, null, this.bgmBus);
    } else if (style === 'horn') {
      this._filteredTone(freq * 0.5, 'sawtooth', peak * 0.55, 0.5, 0.045, 1150, 720, this.bgmBus);
      this._tone(freq, 'triangle', peak * 0.72, 0.46, 0.035, null, this.bgmBus);
    } else if (style === 'celesta') {
      this._tone(freq, 'sine', peak * 0.9, 0.52, 0.005, null, this.bgmBus);
      this._tone(freq * 2, 'sine', peak * 0.3, 0.34, 0.004, null, this.bgmBus);
      this._tone(freq * 3, 'sine', peak * 0.1, 0.2, 0.004, null, this.bgmBus);
    } else if (style === 'glass') {
      this._tone(freq, 'sine', peak * 0.86, 0.56, 0.012, null, this.bgmBus);
      this._tone(freq * 1.004, 'sine', peak * 0.4, 0.52, 0.02, null, this.bgmBus);
    } else if (style === 'lullaby') {
      this._tone(freq, 'sine', peak * 0.9, 0.78, 0.015, null, this.bgmBus);
      this._tone(freq * 2, 'sine', peak * 0.16, 0.48, 0.02, null, this.bgmBus);
    } else {
      // Warm storybook piano / violin blend (Stage 6 Storm)
      this._tone(freq, 'triangle', peak * 0.92, 0.52, 0.008, null, this.bgmBus);
      this._tone(freq * 2, 'sine', peak * 0.28, 0.36, 0.006, null, this.bgmBus);
    }
  }

  _playHarpNote(freq, peak) {
    this._tone(freq, 'triangle', peak, 0.24, 0.004, null, this.bgmBus);
  }

  _playBossOstinato(freq, peak, accent = false, delay = 0) {
    if (!this.enabled || !this.ctx || !this.bgmBus) return;
    const dur = accent ? 0.16 : 0.11;
    const startCut = accent ? 2550 : 1750;
    this._filteredTone(freq, 'sawtooth', peak * 0.78, dur, 0.003, startCut, 440, this.bgmBus, delay);
    this._tone(freq, 'triangle', peak * 0.58, dur * 0.9, 0.003, null, this.bgmBus, delay);
  }

  _playBossLead(freq, peak = 0.19, climax = false) {
    if (!this.enabled || !this.ctx || !this.bgmBus) return;
    const start = this.ctx.currentTime;
    const dur = climax ? 0.22 : 0.26;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 1.6;
    lp.frequency.setValueAtTime(3400, start);
    lp.frequency.exponentialRampToValueAtTime(1200, start + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    lp.connect(g);
    g.connect(this.bgmBus);

    [-6, 6].forEach((cents) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(Math.max(20, freq), start);
      osc.detune.setValueAtTime(cents, start);
      const sg = this.ctx.createGain();
      sg.gain.value = 0.42;
      osc.connect(sg);
      sg.connect(lp);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    });
    this._tone(freq, 'triangle', peak * 0.52, dur * 0.9, 0.006, null, this.bgmBus);
  }

  _playCrashCymbal(peak = 0.14) {
    this._noise({
      dur: 0.85,
      peak,
      filterType: 'highpass',
      startFreq: 3800,
      endFreq: 2400,
      q: 0.9,
      attack: 0.004,
      bus: this.bgmBus,
    });
  }

  _playBossBrass(bassFreq, peak = 0.145, dur = 0.52, tenseSecond = false) {
    if (!this.enabled || !this.ctx || !this.bgmBus) return;
    const start = this.ctx.currentTime;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 1.4;
    lp.frequency.setValueAtTime(360, start);
    lp.frequency.linearRampToValueAtTime(1650, start + 0.08);
    lp.frequency.exponentialRampToValueAtTime(580, start + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.028);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    lp.connect(g);
    g.connect(this.bgmBus);

    const ratios = tenseSecond ? [1, 1.0595, 1.498] : [1, 1.498];
    ratios.forEach((ratio, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(bassFreq * ratio, start);
      osc.detune.setValueAtTime(idx === 1 ? 4 : -4, start);
      const sg = this.ctx.createGain();
      sg.gain.value = idx === 0 ? 0.58 : 0.36;
      osc.connect(sg);
      sg.connect(lp);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    });
  }

  _playPercussion(inBar, bar, inBoss, climax, sixteenthSec = 0.11) {
    if (inBoss) {
      // Heavy War Taiko / Timpani hits driving relentless Boss meter
      if (inBar === 0 || inBar === 2 || inBar === 3 || inBar === 6 || (climax && (inBar === 4 || inBar === 7))) {
        const strong = inBar === 0;
        this._tone(strong ? 136 : 118, 'sine', strong ? 0.34 : 0.26, 0.21, 0.002, 38, this.bgmBus);
        this._tone(strong ? 210 : 182, 'triangle', 0.12, 0.08, 0.002, 102, this.bgmBus);
      }
      // Sharp Military Snare backbeat
      if (inBar === 2 || inBar === 6) {
        this._noise({
          dur: 0.09,
          peak: 0.21,
          filterType: 'bandpass',
          startFreq: 2100,
          endFreq: 1100,
          q: 1.6,
          attack: 0.002,
          bus: this.bgmBus,
        });
        this._tone(240, 'triangle', 0.13, 0.055, 0.002, 125, this.bgmBus);
      }
      // Frantic 16th-note Marching Snare Build Roll at phrase endings (or every bar in climax)
      if ((climax || bar % 2 === 1) && inBar >= 6) {
        this._noise({
          dur: 0.05,
          peak: inBar === 7 ? 0.17 : 0.13,
          filterType: 'bandpass',
          startFreq: 2250,
          endFreq: 1250,
          q: 1.8,
          attack: 0.002,
          delay: sixteenthSec,
          bus: this.bgmBus,
        });
        if (inBar === 7) {
          this._tone(255, 'triangle', 0.09, 0.04, 0.002, 140, this.bgmBus, sixteenthSec);
        }
      }
      // Urgent driving metallic hi-hats (16th-note tick drive in climax)
      if (inBar % 2 === 1 || climax) {
        this._noise({
          dur: 0.04,
          peak: climax ? 0.095 : 0.07,
          filterType: 'highpass',
          startFreq: 3400,
          endFreq: 5200,
          q: 1.2,
          attack: 0.002,
          bus: this.bgmBus,
        });
      }
    } else {
      if (inBar === 0 || inBar === 4) {
        this._tone(96, 'sine', 0.11, 0.13, 0.004, 48, this.bgmBus);
      }
      if (inBar % 2 === 1) {
        this._noise({
          dur: 0.045,
          peak: 0.036,
          filterType: 'highpass',
          startFreq: 3200,
          endFreq: 4600,
          q: 1.1,
          attack: 0.003,
          bus: this.bgmBus,
        });
      }
    }
  }

  _filteredTone(freq, type, peak, dur, attack, startCut, endCut, bus = null, delay = 0) {
    if (!this.enabled || !this.ctx || !this.sfxBus) return;
    const targetBus = bus || this.sfxBus;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(startCut, start);
    if (endCut && endCut !== startCut) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, endCut), start + dur);
    }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + Math.min(attack, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(targetBus);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  _tone(freq, type, peak, dur, attack = 0.008, endFreq = null, bus = null, delay = 0) {
    if (!this.enabled || !this.ctx || !this.sfxBus) return;
    const targetBus = bus || this.sfxBus;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + Math.min(attack, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(targetBus);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  _noise({
    dur = 0.12,
    peak = 0.25,
    filterType = 'bandpass',
    startFreq = 1600,
    endFreq = 500,
    q = 1.6,
    attack = 0.004,
    delay = 0,
    bus = null,
  } = {}) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer || !this.sfxBus) return;
    const targetBus = bus || this.sfxBus;
    const start = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(40, startFreq), start);
    if (endFreq && endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur);
    }

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(targetBus);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  _punch(startFreq = 160, endFreq = 42, peak = 0.45, dur = 0.14, delay = 0, bus = null) {
    this._tone(startFreq, 'sine', peak, dur, 0.002, endFreq, bus || this.sfxBus, delay);
  }

  _transientSnap(freq = 2400, peak = 0.55, dur = 0.028, bus = null, delay = 0) {
    const target = bus || this.impactBus || this.sfxBus;
    this._noise({
      dur,
      peak,
      filterType: 'bandpass',
      startFreq: freq,
      endFreq: Math.max(240, freq * 0.45),
      q: 1.9,
      attack: 0.0015,
      delay,
      bus: target,
    });
    this._tone(Math.max(180, freq * 0.65), 'triangle', peak * 0.48, Math.min(0.022, dur), 0.0015, 160, target, delay);
  }

  _metallicRing(freqs, peak = 0.2, dur = 0.48, bus = null, delay = 0) {
    const target = bus || this.impactBus || this.sfxBus;
    freqs.forEach((f, idx) => {
      const att = 0.002;
      const g = peak / (1 + idx * 0.42);
      const decay = dur * (1 - idx * 0.12);
      this._tone(f, idx === 0 ? 'triangle' : 'sine', g, Math.max(0.08, decay), att, null, target, delay);
    });
  }

  playJump(isDouble = false) {
    this._noise({
      dur: 0.065,
      peak: isDouble ? 0.14 : 0.11,
      filterType: 'highpass',
      startFreq: 700,
      endFreq: 2000,
      q: 1.2,
    });
    this._tone(isDouble ? 360 : 240, 'sine', 0.22, 0.16, 0.004, isDouble ? 740 : 480);
    if (isDouble) {
      this._tone(720, 'triangle', 0.11, 0.14, 0.004, 1180, this.sfxBus, 0.02);
    }
  }

  playLand() {
    this._punch(115, 50, 0.14, 0.06);
    this._noise({
      dur: 0.045,
      peak: 0.08,
      filterType: 'lowpass',
      startFreq: 480,
      endFreq: 180,
      q: 0.9,
    });
  }

  playMote(combo = 1) {
    const pitch = Math.min(1.6, 1 + Math.min(combo, 12) * 0.03);
    this._tone(587.33 * pitch, 'sine', 0.12, 0.22, 0.004);
  }

  playCoin(combo = 1) {
    const pitch = Math.min(1.45, 1 + Math.min(combo, 10) * 0.025);
    this._tone(987.77 * pitch, 'sine', 0.16, 0.14, 0.003);
    this._tone(1318.51 * pitch, 'sine', 0.15, 0.22, 0.003, null, this.sfxBus, 0.042);
    this._tone(1975.54 * pitch, 'sine', 0.06, 0.16, 0.003, null, this.sfxBus, 0.045);
  }

  playSlashAir() {
    // Steel draw shimmer + sharp whip-crack wind cut + blade swoop
    this._noise({
      dur: 0.032,
      peak: 0.26,
      filterType: 'highpass',
      startFreq: 3600,
      endFreq: 1400,
      q: 1.6,
      attack: 0.002,
      bus: this.sfxBus,
    });
    this._noise({
      dur: 0.13,
      peak: 0.42,
      filterType: 'bandpass',
      startFreq: 2900,
      endFreq: 480,
      q: 2.5,
      attack: 0.003,
      bus: this.sfxBus,
    });
    this._filteredTone(1180, 'sawtooth', 0.14, 0.095, 0.003, 2600, 600, this.sfxBus);
    this._tone(960, 'triangle', 0.12, 0.09, 0.003, 260, this.sfxBus);
  }

  playSlashBreak() {
    // Crisp transient crack + heavy punch + material-specific shatter
    this._transientSnap(2400, 0.56, 0.03, this.impactBus);
    this._punch(195, 44, 0.62, 0.13, 0, this.impactBus);

    const isCrystalline = this.biome === 'crimson' || this.biome === 'helix' || this.biome === 'storm';
    if (isCrystalline) {
      this._noise({
        dur: 0.12,
        peak: 0.36,
        filterType: 'highpass',
        startFreq: 2800,
        endFreq: 4400,
        q: 1.7,
        attack: 0.002,
        bus: this.impactBus,
      });
      [1320, 1890, 2540, 3380].forEach((f, idx) => {
        this._tone(f, 'sine', 0.16 - idx * 0.025, 0.14, 0.002, f * 0.76, this.sfxBus, 0.015 + idx * 0.026);
      });
    } else {
      this._noise({
        dur: 0.13,
        peak: 0.44,
        filterType: 'bandpass',
        startFreq: 1250,
        endFreq: 340,
        q: 1.4,
        attack: 0.002,
        bus: this.impactBus,
      });
      [440, 690, 980].forEach((f, idx) => {
        this._tone(f, 'triangle', 0.18 - idx * 0.03, 0.11, 0.002, f * 0.68, this.impactBus, 0.014 + idx * 0.028);
      });
    }
  }

  playPerfectParry(streak = 1) {
    // Micro-duck BGM -> steel clang transient -> metallic overtones -> climbing chime
    this._duckImpact(0.42, 0.09);
    const pitch = 1 + Math.min(Math.max(0, streak - 1), 3) * 0.08;
    this._transientSnap(3600, 0.68, 0.026, this.impactBus);
    this._punch(225, 56, 0.58, 0.16, 0, this.impactBus);
    this._metallicRing([740 * pitch, 1118 * pitch, 1615 * pitch, 2380 * pitch], 0.22, 0.52, this.impactBus);
    this._tone(587.33 * pitch, 'triangle', 0.24, 0.42, 0.003, null, this.sfxBus);
    this._tone(880 * pitch, 'sine', 0.2, 0.54, 0.003, null, this.sfxBus);
    this._tone(1174.66 * pitch, 'sine', 0.17, 0.64, 0.003, null, this.sfxBus, 0.018);
  }

  playGuard() {
    // Solid wood-and-iron shield block: heavy punch + crisp wooden knock + short iron rattle
    this._punch(155, 46, 0.56, 0.13, 0, this.impactBus);
    this._transientSnap(980, 0.5, 0.032, this.impactBus);
    this._metallicRing([385, 620], 0.12, 0.11, this.impactBus);
    this._noise({
      dur: 0.085,
      peak: 0.3,
      filterType: 'lowpass',
      startFreq: 620,
      endFreq: 210,
      q: 1.1,
      attack: 0.002,
      bus: this.impactBus,
    });
  }

  playBossHit() {
    // Micro-duck BGM -> chest sub boom -> armor crack -> tearing mid -> rewarding ring
    this._duckImpact(0.45, 0.1);
    this._punch(200, 34, 0.74, 0.24, 0, this.impactBus);
    this._transientSnap(1950, 0.64, 0.034, this.impactBus);
    this._noise({
      dur: 0.16,
      peak: 0.42,
      filterType: 'bandpass',
      startFreq: 1350,
      endFreq: 250,
      q: 1.4,
      attack: 0.002,
      bus: this.impactBus,
    });
    this._tone(523.25, 'triangle', 0.2, 0.28, 0.003, 783.99, this.sfxBus);
    this._tone(1046.5, 'sine', 0.15, 0.46, 0.008, null, this.sfxBus, 0.04);
  }

  playBossWindup() {
    // Deep ominous horn swell + rising air rush ahead of Boss charge
    this._filteredTone(130, 'sawtooth', 0.22, 0.42, 0.12, 540, 1400, this.sfxBus);
    this._tone(130, 'triangle', 0.24, 0.42, 0.1, 195, this.sfxBus);
    this._noise({
      dur: 0.4,
      peak: 0.18,
      filterType: 'bandpass',
      startFreq: 380,
      endFreq: 1350,
      q: 2.0,
      attack: 0.08,
    });
  }

  playBossIntro(stageId = 1) {
    // Zelda-inspired ceremonial Boss entrance fanfare: heavy timpani impact + brass fifths + flourish
    this._duckImpact(0.48, 0.18);
    this._punch(138, 34, 0.76, 0.38, 0, this.impactBus);
    this._transientSnap(1100, 0.42, 0.04, this.impactBus);
    const base = stageId === 6 ? 116.54 : 110.0;
    this._filteredTone(base, 'sawtooth', 0.15, 1.55, 0.12, 520, 1650, this.bgmBus);
    this._filteredTone(base * 1.5, 'sawtooth', 0.12, 1.55, 0.14, 660, 1850, this.bgmBus);
    this._tone(base, 'triangle', 0.19, 1.45, 0.07, null, this.bgmBus);
    [base * 2, base * 3, base * 4, base * 5].forEach((freq, idx) => {
      this._tone(freq, idx % 2 === 0 ? 'triangle' : 'sine', 0.12 - idx * 0.014, 0.72, 0.015, null, this.bgmBus, idx * 0.06);
    });
  }

  playLaserWarn() {
    // Rising crystalline charge whine for Stage 2 crimson laser
    this._tone(340, 'sine', 0.19, 0.52, 0.08, 1180, this.sfxBus);
    this._noise({
      dur: 0.48,
      peak: 0.12,
      filterType: 'bandpass',
      startFreq: 850,
      endFreq: 2600,
      q: 3.2,
      attack: 0.1,
    });
  }

  playLaserFire() {
    // Sub thump + searing laser discharge
    this._punch(190, 44, 0.48, 0.22);
    this._filteredTone(780, 'sawtooth', 0.24, 0.26, 0.005, 3200, 520, this.sfxBus);
    this._noise({
      dur: 0.24,
      peak: 0.34,
      filterType: 'bandpass',
      startFreq: 2400,
      endFreq: 680,
      q: 1.5,
      attack: 0.004,
    });
  }

  playIceSpireWarn() {
    // Low frost-crack rumble + cold glassy tick beneath the snow
    this._punch(110, 48, 0.22, 0.18);
    this._noise({
      dur: 0.18,
      peak: 0.16,
      filterType: 'bandpass',
      startFreq: 1100,
      endFreq: 2200,
      q: 2.4,
      attack: 0.01,
    });
    this._tone(1046.5, 'sine', 0.11, 0.18, 0.004, 1396.9, this.sfxBus, 0.04);
  }

  playIceSpireErupt() {
    // Sharp glacial ice shatter burst
    this._punch(170, 42, 0.44, 0.16);
    this._noise({
      dur: 0.15,
      peak: 0.34,
      filterType: 'highpass',
      startFreq: 1950,
      endFreq: 4200,
      q: 1.5,
      attack: 0.002,
    });
    [1380, 1860, 2480].forEach((f, idx) => {
      this._tone(f, 'sine', 0.14 - idx * 0.02, 0.18, 0.002, f * 0.78, this.sfxBus, idx * 0.025);
    });
  }

  playMirrorPortalOpen() {
    // Ethereal two-voice detuned mirror rift chime
    this._tone(660, 'sine', 0.15, 0.42, 0.05, 990, this.sfxBus);
    this._tone(664, 'sine', 0.13, 0.42, 0.05, 995, this.sfxBus);
    this._tone(1320, 'triangle', 0.07, 0.32, 0.04, 1760, this.sfxBus, 0.04);
  }

  playMirrorPortalFire() {
    // Crystalline lens snap + swift glint
    this._noise({
      dur: 0.06,
      peak: 0.22,
      filterType: 'highpass',
      startFreq: 2600,
      endFreq: 1400,
      q: 1.8,
      attack: 0.002,
    });
    this._tone(1760, 'sine', 0.18, 0.18, 0.003, 880, this.sfxBus);
  }

  playHurt() {
    this._duckImpact(0.48, 0.11);
    this._punch(168, 36, 0.64, 0.2, 0, this.impactBus);
    this._noise({
      dur: 0.15,
      peak: 0.38,
      filterType: 'lowpass',
      startFreq: 940,
      endFreq: 170,
      q: 1.1,
      attack: 0.002,
      bus: this.impactBus,
    });
    this._tone(190, 'sawtooth', 0.16, 0.22, 0.003, 66, this.impactBus);
    this._tone(181, 'sawtooth', 0.13, 0.22, 0.003, 62, this.impactBus);
  }

  playGoldenWave() {
    [261.63, 329.63, 392.0, 523.25, 587.33, 659.25].forEach((n, i) => {
      this._tone(n, 'sine', 0.14, 1.5, 0.03, null, this.bgmBus, i * 0.065);
    });
  }

  playCutscenePad() {
    [261.63, 392.0, 659.25].forEach((n, i) => {
      this._tone(n, 'sine', 0.08, 3.6, 0.7, null, this.bgmBus, i * 0.08);
    });
  }

  playBoost() {
    this._noise({
      dur: 0.24,
      peak: 0.28,
      filterType: 'bandpass',
      startFreq: 800,
      endFreq: 3200,
      q: 1.8,
      attack: 0.008,
    });
    this._tone(440, 'triangle', 0.16, 0.22, 0.005, 660);
    this._tone(880, 'sine', 0.1, 0.24, 0.006, 1320, this.sfxBus, 0.03);
  }

  playClashStagger() {
    this._duckImpact(0.32, 0.14);
    this._punch(230, 30, 0.82, 0.3, 0, this.impactBus);
    this._transientSnap(3200, 0.74, 0.036, this.impactBus);
    this._metallicRing([585, 910, 1365, 2140], 0.26, 0.76, this.impactBus);
    [523.25, 783.99, 1318.51, 1975.54].forEach((n, idx) => {
      this._tone(n, idx === 0 ? 'triangle' : 'sine', 0.24 - idx * 0.03, 0.72, 0.003, null, this.sfxBus);
    });
  }

  playHeal() {
    [523.25, 659.25, 783.99].forEach((n, i) => {
      this._tone(n, 'sine', 0.13, 0.34, 0.01, null, this.sfxBus, i * 0.065);
    });
  }

  playBounce() {
    this._tone(260, 'triangle', 0.2, 0.2, 0.005, 640);
    this._tone(784, 'sine', 0.14, 0.24, 0.006, 1174, this.sfxBus, 0.03);
  }

  playQuake() {
    this._punch(135, 32, 0.62, 0.3);
    this._noise({
      dur: 0.26,
      peak: 0.34,
      filterType: 'lowpass',
      startFreq: 460,
      endFreq: 95,
      q: 1.2,
      attack: 0.004,
    });
  }

  playLowGrav() {
    [523.25, 659.25, 987.77, 1318.51].forEach((n, i) => {
      this._tone(n, 'sine', 0.1, 0.32, 0.012, null, this.sfxBus, i * 0.04);
    });
  }

  playEmbraceChord() {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((n, i) => {
      this._tone(n, 'sine', 0.14, 3.2, 0.1, null, this.bgmBus, i * 0.13);
    });
  }

  /* ---------- Original Launch Cover Ballad 《追光之约》 ---------- */

  _scheduleBalladPiano(freq, when, peak, dur, bright = 1.0) {
    if (!this.ctx || !this.launchBus) return;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(Math.min(5200, freq * 5.2 * bright), when);
    lp.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 2.1), when + Math.min(dur, 1.4));

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.014);
    env.gain.exponentialRampToValueAtTime(peak * 0.42, when + Math.min(0.45, dur * 0.45));
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    lp.connect(env);
    env.connect(this.launchBus);

    // Warm felt-piano body (triangle fundamental + 2nd/3rd harmonics)
    const o1 = this.ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(freq, when);
    const g1 = this.ctx.createGain();
    g1.gain.value = 0.78;
    o1.connect(g1);
    g1.connect(lp);
    o1.start(when);
    o1.stop(when + dur + 0.04);

    const o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(freq * 2, when);
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.24 * bright, when);
    g2.gain.exponentialRampToValueAtTime(0.03, when + Math.min(0.85, dur * 0.65));
    o2.connect(g2);
    g2.connect(lp);
    o2.start(when);
    o2.stop(when + dur + 0.04);

    if (freq < 900) {
      const o3 = this.ctx.createOscillator();
      o3.type = 'sine';
      o3.frequency.setValueAtTime(freq * 3, when);
      const g3 = this.ctx.createGain();
      g3.gain.setValueAtTime(0.075 * bright, when);
      g3.gain.exponentialRampToValueAtTime(0.005, when + Math.min(0.4, dur * 0.4));
      o3.connect(g3);
      g3.connect(lp);
      o3.start(when);
      o3.stop(when + dur + 0.04);
    }
  }

  _scheduleBalladString(freq, when, peak, dur) {
    if (!this.ctx || !this.launchBus) return;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.65;
    lp.frequency.setValueAtTime(1250, when);
    lp.frequency.linearRampToValueAtTime(1880, when + dur * 0.42);
    lp.frequency.exponentialRampToValueAtTime(920, when + dur);

    const env = this.ctx.createGain();
    const atk = Math.min(0.75, dur * 0.3);
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peak, when + atk);
    env.gain.linearRampToValueAtTime(peak * 0.72, when + dur * 0.78);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    lp.connect(env);
    env.connect(this.launchBus);

    // Subtle vibrato shared across string voices
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.1, when);
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.setValueAtTime(0, when);
    lfoDepth.gain.linearRampToValueAtTime(4.5, when + atk);
    lfo.connect(lfoDepth);
    lfo.start(when);
    lfo.stop(when + dur + 0.05);

    [-6.5, 0, 6.5].forEach((cents, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, when);
      osc.detune.setValueAtTime(cents, when);
      lfoDepth.connect(osc.detune);

      const g = this.ctx.createGain();
      g.gain.value = idx === 1 ? 0.45 : 0.24;
      osc.connect(g);
      g.connect(lp);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    });
  }

  _scheduleBalladCello(freq, when, peak, dur) {
    if (!this.ctx || !this.launchBus) return;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(620, when);
    lp.frequency.linearRampToValueAtTime(840, when + dur * 0.35);
    lp.frequency.exponentialRampToValueAtTime(460, when + dur);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.16);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    lp.connect(env);
    env.connect(this.launchBus);

    const saw = this.ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, when);
    const sg = this.ctx.createGain();
    sg.gain.value = 0.34;
    saw.connect(sg);
    sg.connect(lp);
    saw.start(when);
    saw.stop(when + dur + 0.04);

    const tri = this.ctx.createOscillator();
    tri.type = 'triangle';
    tri.frequency.setValueAtTime(freq, when);
    const tg = this.ctx.createGain();
    tg.gain.value = 0.72;
    tri.connect(tg);
    tg.connect(lp);
    tri.start(when);
    tri.stop(when + dur + 0.04);
  }

  _scheduleBalladSparkle(freq, when, peak, dur) {
    if (!this.ctx || !this.launchBus) return;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    env.connect(this.launchBus);

    const o1 = this.ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(freq, when);
    o1.connect(env);
    o1.start(when);
    o1.stop(when + dur + 0.04);

    const o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(freq * 2, when);
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.22;
    o2.connect(g2);
    g2.connect(env);
    o2.start(when);
    o2.stop(when + dur + 0.04);
  }

  _scheduleLaunchStep(step, when) {
    if (!this.enabled || !this.launchWanted || !this.ctx || !this.launchBus || document.hidden) return;
    const totalSteps = LAUNCH_THEME.bars.length * 8;
    const idx = ((step % totalSteps) + totalSteps) % totalSteps;
    const barIdx = Math.floor(idx / 8);
    const inBar = idx % 8;
    const bar = LAUNCH_THEME.bars[barIdx];
    const eighthSec = 60 / LAUNCH_THEME.bpm / 2;
    const barSec = eighthSec * 8;

    // Subtle organic timing micro-rubato (up to 9ms)
    const human = (inBar % 4 === 0) ? 0 : ((idx * 37) % 9) * 0.001;

    // 1. Deep piano bass + warm cello sustain on bar downbeat (and gentle pulse at beat 3 in B climax)
    if (inBar === 0) {
      const bassFreq = midiToFreq(bar.bass);
      this._scheduleBalladPiano(bassFreq, when, bar.climax ? 0.19 : 0.16, barSec * 0.96, 0.78);
      if (barIdx >= 2) {
        this._scheduleBalladCello(bassFreq * 2, when + 0.02, bar.climax ? 0.115 : 0.075, barSec * 0.94);
      }
      if (bar.strings) {
        const strPeak = bar.climax ? 0.056 : 0.036;
        bar.pad.forEach((m, i) => {
          this._scheduleBalladString(midiToFreq(m), when + i * 0.02, strPeak, barSec * 1.02);
        });
      }
    }

    // 2. Left-hand felt piano broken-chord arpeggio
    const arpMidi = bar.arp[inBar % bar.arp.length];
    const arpShape = inBar === 0 ? 1.0 : inBar === 4 ? 0.92 : (inBar % 2 === 1 ? 0.72 : 0.82);
    const arpPeak = (bar.climax ? 0.092 : 0.078) * arpShape;
    this._scheduleBalladPiano(midiToFreq(arpMidi), when + human, arpPeak, eighthSec * 2.4, 0.86);

    // 3. Lyrical expressive right-hand melody
    const melItem = bar.melody[inBar];
    if (melItem) {
      const [melMidi, durEighths] = melItem;
      const melFreq = midiToFreq(melMidi);
      const melPeak = bar.climax ? 0.165 : 0.14;
      const melDur = Math.max(0.65, durEighths * eighthSec * 1.15);
      this._scheduleBalladPiano(melFreq, when + human * 0.5, melPeak, melDur, bar.climax ? 1.08 : 0.96);
      // Warm lower octave doubling on Chorus (Bars 8-14)
      if (bar.climax) {
        this._scheduleBalladPiano(melFreq * 0.5, when + human * 0.5 + 0.008, melPeak * 0.45, melDur * 0.9, 0.82);
      }
    }

    // 4. Delicate crystalline celesta overtone sparkles
    if (bar.sparkle && bar.sparkle[inBar]) {
      this._scheduleBalladSparkle(midiToFreq(bar.sparkle[inBar]), when + 0.012, 0.048, eighthSec * 2.8);
    }
  }

  _startLaunchScheduler() {
    if (this._launchTimer) return;
    if (!this.ctx) return;
    this._launchPlaying = true;
    this._launchStep = 0;
    this._launchNextNoteTime = this.ctx.currentTime + 0.05;
    const eighthSec = 60 / LAUNCH_THEME.bpm / 2;
    this._launchTimer = setInterval(() => {
      if (!this.enabled || !this.launchWanted || document.hidden || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      if (this._launchNextNoteTime < this.ctx.currentTime - 0.5) {
        this._launchNextNoteTime = this.ctx.currentTime + 0.04;
      }
      while (this._launchNextNoteTime < this.ctx.currentTime + 0.2) {
        this._scheduleLaunchStep(this._launchStep, this._launchNextNoteTime);
        this._launchNextNoteTime += eighthSec;
        this._launchStep = (this._launchStep + 1) % (LAUNCH_THEME.bars.length * 8);
      }
    }, 45);
  }

  _stopLaunchScheduler() {
    if (this._launchTimer) {
      clearInterval(this._launchTimer);
      this._launchTimer = 0;
    }
    this._launchPlaying = false;
  }
}
