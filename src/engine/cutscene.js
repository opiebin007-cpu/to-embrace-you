/**
 * WeChat-Hardened Dual-Video Cutscene Player for 《为了抱住你 · 追光行》
 * Features:
 * - Serial in-memory Blob preloading so Boss victory plays instantaneously from RAM
 * - Poster fallback background + loading spinner pill (zero black-screen stalls)
 * - WeixinJSBridgeReady hook + interactive Tap-to-Play CTA if strict autoplay blocks
 * - 8.5s weak-network timeout gracefully falling back to Ken Burns storybook slides
 */

const MAX_VIDEO_VOL = 0.28;
const FADE_IN_SEC = 0.65;
const FADE_OUT_SEC = 0.45;
const UNMUTE_RAMP_SEC = 0.4;
const LOAD_TIMEOUT_MS = 8500;
const FALLBACK_SLIDE_MS = 4200;

export class CutscenePlayer {
  constructor({
    layer,
    videoA,
    videoB,
    posterEl,
    statusEl,
    statusTextEl,
    playBtn,
    badgeEl,
    captionEl,
    progressFill,
    skipBtn,
    unmuteBtn,
  }) {
    this.layer = layer;
    this.videos = [videoA, videoB];
    this.posterEl = posterEl;
    this.statusEl = statusEl;
    this.statusTextEl = statusTextEl;
    this.playBtn = playBtn;
    this.badgeEl = badgeEl;
    this.captionEl = captionEl;
    this.progressFill = progressFill;
    this.skipBtn = skipBtn;
    this.unmuteBtn = unmuteBtn;

    this.blobUrls = new Map();
    this.inflightBlobs = new Map();
    this.preloadQueue = [];
    this.preloading = false;

    this.playing = false;
    this.finishing = false;
    this.waitingForTap = false;
    this.playToken = 0;
    this.rafId = 0;
    this.finishTimer = 0;
    this.loadTimer = 0;
    this.fallbackRaf = 0;

    this.clips = [];
    this.index = 0;
    this.activeSlot = 0;
    this.muted = true;
    this.posterSrc = '';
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

    if (this.playBtn) {
      this.playBtn.addEventListener('click', () => this._handleManualPlay());
    }

    document.addEventListener('WeixinJSBridgeReady', () => {
      if (!this.playing || this.finishing) return;
      const curVid = this.videos[this.activeSlot];
      if (curVid && curVid.paused) {
        curVid.play().catch(() => {});
      }
    });

    this._onKey = (e) => {
      if (!this.playing || this.finishing) return;
      if (e.code === 'Escape' || e.code === 'Enter') {
        e.preventDefault();
        this.finish();
      }
    };
    window.addEventListener('keydown', this._onKey);
  }

  _fetchBlobUrl(src) {
    if (!src) return Promise.resolve(null);
    if (this.blobUrls.has(src)) return Promise.resolve(this.blobUrls.get(src));
    if (this.inflightBlobs.has(src)) return this.inflightBlobs.get(src);

    const p = fetch(src)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!blob || blob.size < 1024) return null;
        const url = URL.createObjectURL(blob);
        this.blobUrls.set(src, url);
        return url;
      })
      .catch(() => null)
      .finally(() => {
        this.inflightBlobs.delete(src);
      });

    this.inflightBlobs.set(src, p);
    return p;
  }

  async _drainPreloadQueue() {
    if (this.preloading) return;
    this.preloading = true;
    try {
      while (this.preloadQueue.length > 0) {
        const src = this.preloadQueue.shift();
        if (!src || this.blobUrls.has(src)) continue;
        await this._fetchBlobUrl(src);
      }
    } finally {
      this.preloading = false;
    }
  }

  preload(clips = []) {
    for (const c of clips) {
      if (!c || !c.src) continue;
      if (this.blobUrls.has(c.src) || this.preloadQueue.includes(c.src)) continue;
      this.preloadQueue.push(c.src);
    }
    this._drainPreloadQueue();
  }

  _setStatus(visible, text = '绘本过场加载中…') {
    if (this.statusTextEl) this.statusTextEl.textContent = text;
    if (this.statusEl) this.statusEl.classList.toggle('hidden', !visible);
  }

  _setTapPlay(visible) {
    this.waitingForTap = visible;
    if (this.playBtn) this.playBtn.classList.toggle('hidden', !visible);
  }

  async _handleManualPlay() {
    if (!this.playing || this.finishing) return;
    const curVid = this.videos[this.activeSlot];
    if (!curVid) return;
    this._setTapPlay(false);
    this._setStatus(true, '正在唤醒画面…');
    this.muted = false;
    curVid.muted = false;
    try { curVid.volume = MAX_VIDEO_VOL * 0.5; } catch {}
    try {
      await curVid.play();
    } catch {
      this.muted = true;
      curVid.muted = true;
      try { curVid.volume = 0; } catch {}
      if (this.unmuteBtn) this.unmuteBtn.classList.remove('hidden');
      try {
        await curVid.play();
      } catch {
        this._runFallbackSlide(this.playToken);
      }
    }
  }

  play(clips = [], { muted = false, poster = '', onFinish = null } = {}) {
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
    this.posterSrc = poster || '';
    this.unmuteStart = -1;
    this.onFinish = onFinish;
    this.playing = true;
    this.finishing = false;
    this.waitingForTap = false;

    if (this.unmuteBtn) this.unmuteBtn.classList.add('hidden');
    if (this.progressFill) this.progressFill.style.width = '0%';
    this._setTapPlay(false);
    this._setStatus(true, '绘本过场加载中…');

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
    if (this.loadTimer) {
      clearTimeout(this.loadTimer);
      this.loadTimer = 0;
    }
    if (this.fallbackRaf) {
      cancelAnimationFrame(this.fallbackRaf);
      this.fallbackRaf = 0;
    }
    for (const fn of this._cleanupFns) fn();
    this._cleanupFns = [];
  }

  _advanceClip(token) {
    if (!this.playing || this.finishing || this.playToken !== token) return;
    if (this.index + 1 < this.clips.length) {
      this.index += 1;
      this.activeSlot = 1 - this.activeSlot;
      this._playCurrentClip();
    } else {
      this.finish();
    }
  }

  _runFallbackSlide(token) {
    if (!this.playing || this.finishing || this.playToken !== token) return;
    this._clearListeners();
    this._setStatus(false);
    this._setTapPlay(false);

    const curVid = this.videos[this.activeSlot];
    if (curVid) {
      curVid.classList.remove('active');
      try { curVid.pause(); } catch {}
    }

    if (this.posterEl) {
      this.posterEl.classList.remove('dimmed', 'fallback-kenburns');
      void this.posterEl.offsetWidth;
      this.posterEl.classList.add('fallback-kenburns');
    }

    const total = this.clips.length;
    const idxNow = this.index;
    const started = performance.now();
    const step = (now) => {
      if (!this.playing || this.finishing || this.playToken !== token) return;
      const frac = Math.min(1, (now - started) / FALLBACK_SLIDE_MS);
      if (this.progressFill) {
        const pct = ((idxNow + frac) / total) * 100;
        this.progressFill.style.width = `${pct.toFixed(1)}%`;
      }
      if (frac >= 1) {
        this._advanceClip(token);
      } else {
        this.fallbackRaf = requestAnimationFrame(step);
      }
    };
    this.fallbackRaf = requestAnimationFrame(step);
  }

  async _resolvePlayableSrc(src) {
    if (this.blobUrls.has(src)) return this.blobUrls.get(src);
    if (this.inflightBlobs.has(src)) {
      const quick = await Promise.race([
        this.inflightBlobs.get(src),
        new Promise((resolve) => setTimeout(() => resolve(null), 2200)),
      ]);
      if (quick) return quick;
    }
    return src;
  }

  async _attemptPlay(vid, token) {
    const kickWeChat = () => {
      try {
        if (window.WeixinJSBridge && typeof window.WeixinJSBridge.invoke === 'function') {
          window.WeixinJSBridge.invoke('getNetworkType', {}, () => {
            if (this.playing && !this.finishing && this.playToken === token && vid.paused) {
              vid.play().catch(() => {});
            }
          });
        }
      } catch {}
    };

    try {
      await vid.play();
      return;
    } catch {
      kickWeChat();
      if (!this.playing || this.finishing || this.playToken !== token) return;
      if (!vid.muted) {
        this.muted = true;
        vid.muted = true;
        try { vid.volume = 0; } catch {}
        if (this.unmuteBtn) this.unmuteBtn.classList.remove('hidden');
        try {
          await vid.play();
          return;
        } catch {}
      }
    }

    // Autoplay blocked by browser/WeChat without direct gesture: keep poster visible & show Tap-to-Play CTA
    if (!this.playing || this.finishing || this.playToken !== token) return;
    if (this.loadTimer) {
      clearTimeout(this.loadTimer);
      this.loadTimer = 0;
    }
    this._setStatus(false);
    this._setTapPlay(true);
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

    const poster = clip.poster || this.posterSrc || '';
    if (this.posterEl) {
      this.posterEl.classList.remove('dimmed', 'fallback-kenburns');
      if (poster) {
        this.posterEl.src = poster;
        this.posterEl.classList.remove('hidden');
      } else {
        this.posterEl.classList.add('hidden');
      }
    }

    nextVid.classList.remove('active');
    try { nextVid.pause(); } catch {}
    curVid.classList.remove('active');
    this._setTapPlay(false);
    this._setStatus(true, '绘本过场加载中…');

    // Weak-network timeout -> gracefully convert to animated storybook illustration slide
    this.loadTimer = window.setTimeout(() => {
      if (this.playing && !this.finishing && this.playToken === token && !this.waitingForTap) {
        this._runFallbackSlide(token);
      }
    }, LOAD_TIMEOUT_MS);

    const playSrc = await this._resolvePlayableSrc(clip.src);
    if (!this.playing || this.finishing || this.playToken !== token) return;

    try { curVid.volume = 0; } catch {}
    curVid.muted = this.muted;
    if (curVid.getAttribute('src') !== playSrc) {
      curVid.src = playSrc;
      curVid.load();
    } else {
      try { curVid.currentTime = 0; } catch {}
    }

    const total = this.clips.length;
    let nextPreloadStarted = false;

    const onPlaying = () => {
      if (!this.playing || this.finishing || this.playToken !== token) return;
      if (this.loadTimer) {
        clearTimeout(this.loadTimer);
        this.loadTimer = 0;
      }
      this._setStatus(false);
      this._setTapPlay(false);
      curVid.classList.add('active');
      if (this.posterEl) this.posterEl.classList.add('dimmed');

      // Only preload the next clip after the active clip is smoothly playing (no bandwidth contention)
      if (!nextPreloadStarted && nextClip && nextClip.src) {
        nextPreloadStarted = true;
        this._fetchBlobUrl(nextClip.src).then((blobSrc) => {
          if (!this.playing || this.playToken !== token || !blobSrc) return;
          if (nextVid.getAttribute('src') !== blobSrc) {
            nextVid.src = blobSrc;
            nextVid.load();
          }
        });
      }
    };

    const onWaiting = () => {
      if (!this.playing || this.finishing || this.playToken !== token || this.waitingForTap) return;
      if (curVid.readyState < 3) {
        this._setStatus(true, '缓冲画面中…');
      }
    };

    const onTime = () => {
      if (!this.playing || this.playToken !== token || !this.progressFill) return;
      const dur = curVid.duration && Number.isFinite(curVid.duration) ? curVid.duration : 4;
      const frac = Math.max(0, Math.min(1, curVid.currentTime / dur));
      const pct = ((this.index + frac) / total) * 100;
      this.progressFill.style.width = `${pct.toFixed(1)}%`;
    };

    const onEnded = () => this._advanceClip(token);
    const onError = () => this._runFallbackSlide(token);

    curVid.addEventListener('playing', onPlaying);
    curVid.addEventListener('waiting', onWaiting);
    curVid.addEventListener('timeupdate', onTime);
    curVid.addEventListener('ended', onEnded);
    curVid.addEventListener('error', onError);
    this._cleanupFns.push(() => {
      curVid.removeEventListener('playing', onPlaying);
      curVid.removeEventListener('waiting', onWaiting);
      curVid.removeEventListener('timeupdate', onTime);
      curVid.removeEventListener('ended', onEnded);
      curVid.removeEventListener('error', onError);
    });

    await this._attemptPlay(curVid, token);
  }

  finish() {
    if (!this.playing || this.finishing) return;
    this.finishing = true;
    const token = this.playToken;
    const cb = this.onFinish;
    this.onFinish = null;
    this._clearListeners();
    this._setStatus(false);
    this._setTapPlay(false);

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
    this.waitingForTap = false;
    this.onFinish = null;
    this._clearListeners();
    this._setStatus(false);
    this._setTapPlay(false);
    for (const v of this.videos) {
      v.classList.remove('active');
      try { v.volume = 0; } catch {}
      try { v.pause(); } catch {}
    }
    if (this.posterEl) {
      this.posterEl.classList.remove('dimmed', 'fallback-kenburns');
    }
    if (this.unmuteBtn) this.unmuteBtn.classList.add('hidden');
    if (this.progressFill) this.progressFill.style.width = '0%';
    this.layer.classList.remove('visible');
    this.layer.classList.add('hidden');
    if (cb) cb();
  }
}
