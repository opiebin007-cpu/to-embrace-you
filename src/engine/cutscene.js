/**
 * Seamless Dual-Video Cutscene Player for 《为了抱住你 · 追光行》
 * Strategy A: Strict 0.28 volume cap, 0.65s cubic fade-in, 0.45s fade-out, and smooth visual crossfades.
 */

const MAX_VIDEO_VOL = 0.28;
const FADE_IN_SEC = 0.65;
const FADE_OUT_SEC = 0.45;
const UNMUTE_RAMP_SEC = 0.4;

export class CutscenePlayer {
  constructor({ layer, videoA, videoB, badgeEl, captionEl, progressFill, skipBtn, unmuteBtn }) {
    this.layer = layer;
    this.videos = [videoA, videoB];
    this.badgeEl = badgeEl;
    this.captionEl = captionEl;
    this.progressFill = progressFill;
    this.skipBtn = skipBtn;
    this.unmuteBtn = unmuteBtn;

    this.preloaded = new Set();
    this.playing = false;
    this.finishing = false;
    this.playToken = 0;
    this.rafId = 0;
    this.finishTimer = 0;

    this.clips = [];
    this.index = 0;
    this.activeSlot = 0;
    this.muted = true;
    this.unmuteStart = -1;
    this.onFinish = null;
    this._cleanupFns = [];

    this.skipBtn.addEventListener('click', () => this.finish());
    if (this.unmuteBtn) {
      this.unmuteBtn.addEventListener('click', () => {
        this.muted = false;
        this.unmuteStart = performance.now();
        for (const v of this.videos) {
          try { v.volume = 0; } catch {}
          v.muted = false;
        }
        this.unmuteBtn.classList.add('hidden');
      });
    }

    this._onKey = (e) => {
      if (!this.playing || this.finishing) return;
      if (e.code === 'Escape' || e.code === 'Enter') {
        e.preventDefault();
        this.finish();
      }
    };
    window.addEventListener('keydown', this._onKey);
  }

  preload(clips = []) {
    for (const c of clips) {
      if (!c || !c.src || this.preloaded.has(c.src)) continue;
      this.preloaded.add(c.src);
      try {
        fetch(c.src, { priority: 'low' }).catch(() => {});
      } catch {}
    }
  }

  play(clips = [], { muted = false, onFinish = null } = {}) {
    this.stop(false);
    if (!clips || clips.length === 0) {
      if (onFinish) onFinish();
      return;
    }

    this.playToken += 1;
    this.clips = clips;
    this.index = 0;
    this.activeSlot = 0;
    this.muted = muted;
    this.unmuteStart = -1;
    this.onFinish = onFinish;
    this.playing = true;
    this.finishing = false;

    if (this.unmuteBtn) this.unmuteBtn.classList.add('hidden');
    if (this.progressFill) this.progressFill.style.width = '0%';

    this.layer.classList.remove('hidden');
    void this.layer.offsetWidth;
    this.layer.classList.add('visible');

    this._startVolumeEnvelope(this.playToken);
    this._playCurrentClip();
  }

  _startVolumeEnvelope(token) {
    const tick = () => {
      if (!this.playing || this.playToken !== token) return;
      const curVid = this.videos[this.activeSlot];
      if (curVid && !this.finishing) {
        if (this.muted) {
          try { curVid.volume = 0; } catch {}
        } else {
          const t = curVid.currentTime || 0;
          const dur = curVid.duration && Number.isFinite(curVid.duration) && curVid.duration > 0 ? curVid.duration : 4;
          const rawIn = Math.max(0, Math.min(1, t / FADE_IN_SEC));
          const inGain = rawIn * rawIn * (3 - 2 * rawIn);
          const rem = Math.max(0, dur - t);
          const outGain = rem < FADE_OUT_SEC ? rem / FADE_OUT_SEC : 1;
          let unmuteGain = 1;
          if (this.unmuteStart > 0) {
            unmuteGain = Math.max(0, Math.min(1, (performance.now() - this.unmuteStart) / (UNMUTE_RAMP_SEC * 1000)));
          }
          const vol = Math.max(0, Math.min(MAX_VIDEO_VOL, MAX_VIDEO_VOL * inGain * outGain * unmuteGain));
          try { curVid.volume = vol; } catch {}
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _clearListeners() {
    for (const fn of this._cleanupFns) fn();
    this._cleanupFns = [];
  }

  async _playCurrentClip() {
    const token = this.playToken;
    if (!this.playing || this.finishing) return;
    this._clearListeners();

    const clip = this.clips[this.index];
    const nextClip = this.clips[this.index + 1] || null;
    const curVid = this.videos[this.activeSlot];
    const nextVid = this.videos[1 - this.activeSlot];

    if (this.badgeEl) this.badgeEl.textContent = clip.tag || `过场 ${this.index + 1}/${this.clips.length}`;
    if (this.captionEl) this.captionEl.textContent = clip.caption || '';

    // Preload upcoming clip silently with volume 0
    if (nextClip && nextClip.src) {
      nextVid.classList.remove('active');
      nextVid.pause();
      try { nextVid.volume = 0; } catch {}
      nextVid.muted = this.muted;
      if (nextVid.getAttribute('src') !== nextClip.src) {
        nextVid.src = nextClip.src;
        nextVid.load();
      }
    }

    // Always start at volume = 0 before play() so audio never spikes
    try { curVid.volume = 0; } catch {}
    curVid.muted = this.muted;
    if (curVid.getAttribute('src') !== clip.src) {
      curVid.src = clip.src;
      curVid.load();
    } else {
      try { curVid.currentTime = 0; } catch {}
    }

    curVid.classList.add('active');
    nextVid.classList.remove('active');

    const total = this.clips.length;
    const onTime = () => {
      if (!this.playing || this.playToken !== token || !this.progressFill) return;
      const dur = curVid.duration && Number.isFinite(curVid.duration) ? curVid.duration : 4;
      const frac = Math.max(0, Math.min(1, curVid.currentTime / dur));
      const pct = ((this.index + frac) / total) * 100;
      this.progressFill.style.width = `${pct.toFixed(1)}%`;
    };

    const advance = () => {
      if (!this.playing || this.finishing || this.playToken !== token) return;
      if (this.index + 1 < this.clips.length) {
        this.index += 1;
        this.activeSlot = 1 - this.activeSlot;
        this._playCurrentClip();
      } else {
        this.finish();
      }
    };

    curVid.addEventListener('timeupdate', onTime);
    curVid.addEventListener('ended', advance);
    curVid.addEventListener('error', advance);
    this._cleanupFns.push(() => {
      curVid.removeEventListener('timeupdate', onTime);
      curVid.removeEventListener('ended', advance);
      curVid.removeEventListener('error', advance);
    });

    try {
      await curVid.play();
    } catch {
      if (!this.playing || this.finishing || this.playToken !== token) return;
      if (!curVid.muted) {
        this.muted = true;
        curVid.muted = true;
        try { curVid.volume = 0; } catch {}
        if (this.unmuteBtn) this.unmuteBtn.classList.remove('hidden');
        try {
          await curVid.play();
        } catch {
          advance();
        }
      } else {
        advance();
      }
    }
  }

  finish() {
    if (!this.playing || this.finishing) return;
    this.finishing = true;
    const token = this.playToken;
    const cb = this.onFinish;
    this.onFinish = null;
    this._clearListeners();

    const curVid = this.videos[this.activeSlot];
    const startVol = curVid ? curVid.volume : 0;
    const fadeStart = performance.now();

    const fadeOutStep = () => {
      if (this.playToken !== token) return;
      const p = Math.min(1, (performance.now() - fadeStart) / 220);
      if (curVid) {
        try { curVid.volume = startVol * (1 - p); } catch {}
      }
      if (p < 1) {
        requestAnimationFrame(fadeOutStep);
      }
    };
    requestAnimationFrame(fadeOutStep);

    this.layer.classList.remove('visible');
    this.finishTimer = window.setTimeout(() => {
      if (this.playToken !== token) return;
      this.stop(false);
      if (cb) cb();
    }, 280);
  }

  stop(triggerCallback = false) {
    this.playToken += 1;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.finishTimer) {
      clearTimeout(this.finishTimer);
      this.finishTimer = 0;
    }
    const cb = triggerCallback ? this.onFinish : null;
    this.playing = false;
    this.finishing = false;
    this.onFinish = null;
    this._clearListeners();
    for (const v of this.videos) {
      v.classList.remove('active');
      try { v.volume = 0; } catch {}
      try { v.pause(); } catch {}
    }
    if (this.unmuteBtn) this.unmuteBtn.classList.add('hidden');
    if (this.progressFill) this.progressFill.style.width = '0%';
    this.layer.classList.remove('visible');
    this.layer.classList.add('hidden');
    if (cb) cb();
  }
}
