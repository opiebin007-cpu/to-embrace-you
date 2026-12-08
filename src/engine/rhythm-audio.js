/**
 * Procedural 112 BPM Rhythm Soundtrack & 3-Layer Tactile Combat SFX
 * Routes BGM & SFX through separate buses into a master soft DynamicsCompressorNode.
 */

export const BPM = 112;
export const BEAT_SEC = 60 / BPM; // ~0.5357s

const BIOME_SCALES = {
  swamp: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  crimson: [196.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88],
  chalk: [174.61, 220.0, 261.63, 329.63, 392.0, 440.0, 523.25],
  amber: [246.94, 293.66, 369.99, 440.0, 493.88, 554.37, 659.25],
  helix: [233.08, 277.18, 349.23, 415.3, 466.16, 523.25, 622.25],
  storm: [174.61, 207.65, 261.63, 311.13, 349.23, 415.3, 523.25],
  sanctuary: [261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99],
};

export class RhythmAudio {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.bgmBus = null;
    this.sfxBus = null;
    this.noiseBuffer = null;
    this.enabled = false;
    this.biome = 'swamp';
    this.lastStep = -1;

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      } else if (!document.hidden && this.enabled && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  async enable() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.14;
      this.compressor.connect(this.ctx.destination);

      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.value = 0.22;
      this.bgmBus.connect(this.compressor);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.42;
      this.sfxBus.connect(this.compressor);

      const len = Math.floor(this.ctx.sampleRate * 0.6);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.enabled = true;
    return true;
  }

  async toggle() {
    if (this.enabled) {
      this.enabled = false;
      if (this.ctx && this.ctx.state === 'running') await this.ctx.suspend();
      return false;
    }
    return this.enable();
  }

  setBiome(biome) {
    this.biome = BIOME_SCALES[biome] ? biome : 'swamp';
  }

  setDucked(ducked) {
    if (!this.bgmBus || !this.ctx) return;
    const target = ducked ? 0.05 : 0.22;
    try {
      this.bgmBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.18);
    } catch {
      this.bgmBus.gain.value = target;
    }
  }

  /** Called every frame with current song clock so music stays locked to obstacle beats */
  syncBeat(songTime, intensity = 1) {
    if (!this.enabled || !this.ctx || !this.bgmBus || document.hidden) return;
    const eighth = Math.floor(songTime / (BEAT_SEC * 0.5));
    if (eighth === this.lastStep) return;
    this.lastStep = eighth;

    const scale = BIOME_SCALES[this.biome] || BIOME_SCALES.swamp;
    const pattern = [0, 2, 4, 2, 5, 4, 3, 1];
    const note = scale[pattern[eighth % pattern.length]];

    if (this.biome === 'sanctuary') {
      if (eighth % 2 === 0) this._tone(note, 'sine', 0.055, 1.4, 0.05, null, this.bgmBus);
      return;
    }

    // Soft rhythmic celesta arpeggio on BGM bus
    this._tone(note, 'sine', 0.044 * intensity, 0.34, 0.01, null, this.bgmBus);

    // Warm pulse on downbeats
    if (eighth % 2 === 0) {
      const root = scale[0] * 0.5;
      this._tone(root, 'triangle', 0.05 * intensity, 0.24, 0.008, root * 0.94, this.bgmBus);
    }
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

  _punch(startFreq = 160, endFreq = 42, peak = 0.45, dur = 0.14, delay = 0) {
    this._tone(startFreq, 'sine', peak, dur, 0.003, endFreq, this.sfxBus, delay);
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
    this._noise({
      dur: 0.13,
      peak: 0.3,
      filterType: 'bandpass',
      startFreq: 2600,
      endFreq: 620,
      q: 2.2,
      attack: 0.004,
    });
    this._tone(940, 'triangle', 0.1, 0.09, 0.004, 310);
  }

  playSlashBreak() {
    // Low punch + crisp noise crack + biome-adapted staggered debris pings
    this._punch(155, 48, 0.42, 0.11);
    this._noise({
      dur: 0.11,
      peak: 0.36,
      filterType: 'bandpass',
      startFreq: 1900,
      endFreq: 520,
      q: 1.5,
      attack: 0.003,
    });

    const isCrystalline = this.biome === 'crimson' || this.biome === 'helix' || this.biome === 'storm';
    const basePings = isCrystalline ? [1180, 1620, 2120] : [540, 790, 1060];
    const waveType = isCrystalline ? 'sine' : 'triangle';
    basePings.forEach((f, idx) => {
      this._tone(f, waveType, 0.14 - idx * 0.02, 0.12, 0.003, f * 0.72, this.sfxBus, 0.02 + idx * 0.035);
    });
  }

  playPerfectParry(streak = 1) {
    // Crisp metallic shield clang + sub punch + escalating inharmonic bell harmonics
    const pitch = 1 + Math.min(Math.max(0, streak - 1), 3) * 0.08;
    this._noise({
      dur: 0.045,
      peak: 0.34,
      filterType: 'highpass',
      startFreq: 2200,
      endFreq: 3400,
      q: 1.8,
      attack: 0.002,
    });
    this._punch(185, 56, 0.4, 0.14);
    this._tone(587.33 * pitch, 'triangle', 0.24, 0.42, 0.003, 720 * pitch);
    this._tone(918 * pitch, 'sine', 0.18, 0.54, 0.003);
    this._tone(1480 * pitch, 'sine', 0.15, 0.65, 0.003);
    this._tone(2350 * pitch, 'sine', 0.09, 0.48, 0.003);
  }

  playGuard() {
    // Solid heavy wooden/iron shield thud
    this._punch(145, 58, 0.36, 0.12);
    this._noise({
      dur: 0.08,
      peak: 0.24,
      filterType: 'lowpass',
      startFreq: 520,
      endFreq: 220,
      q: 1.1,
      attack: 0.003,
    });
  }

  playBossHit() {
    // Deep weak-point impact + crunch crack + bright shatter chime
    this._punch(180, 38, 0.56, 0.22);
    this._noise({
      dur: 0.16,
      peak: 0.38,
      filterType: 'bandpass',
      startFreq: 1150,
      endFreq: 260,
      q: 1.4,
      attack: 0.003,
    });
    this._tone(523.25, 'triangle', 0.18, 0.28, 0.004, 784);
    this._tone(1046.5, 'sine', 0.13, 0.45, 0.01, null, this.sfxBus, 0.045);
  }

  playHurt() {
    this._punch(155, 44, 0.42, 0.18);
    this._noise({
      dur: 0.14,
      peak: 0.22,
      filterType: 'lowpass',
      startFreq: 760,
      endFreq: 190,
      q: 1.0,
      attack: 0.004,
    });
    this._tone(175, 'sawtooth', 0.14, 0.22, 0.004, 72);
  }

  playGoldenWave() {
    [261.63, 329.63, 392.0, 523.25, 587.33, 659.25].forEach((n, i) => {
      this._tone(n, 'sine', 0.11, 1.5, 0.03, null, this.bgmBus, i * 0.065);
    });
  }

  playCutscenePad() {
    // Soft warm sustained victory pad gently bridging Boss defeat into cutscene fade-in
    [261.63, 392.0, 659.25].forEach((n, i) => {
      this._tone(n, 'sine', 0.045, 3.6, 0.7, null, this.bgmBus, i * 0.08);
    });
  }

  playEmbraceChord() {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((n, i) => {
      this._tone(n, 'sine', 0.1, 3.2, 0.1, null, this.bgmBus, i * 0.13);
    });
  }
}
