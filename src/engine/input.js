/**
 * Ultra-Responsive 3-Action Rhythm Input (Jump, Shield Parry/Hold, Sword Slash)
 */

const BUFFER = 0.13;

export class RunnerInput {
  constructor() {
    this.keys = new Set();
    this.touchHeld = new Set();
    this.buffers = { jump: 0, shield: 0, slash: 0 };
    this._resetCallbacks = [];
    this._gestureGuarded = false;
    this._bindKeyboard();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const c = e.code;
      if (['Space', 'KeyW', 'ArrowUp', 'KeyK', 'KeyS', 'ArrowDown', 'KeyX', 'KeyJ', 'KeyD', 'ArrowRight', 'KeyZ'].includes(c)) {
        if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
          return;
        }
        e.preventDefault();
      }
      if (!this.keys.has(c)) {
        this.keys.add(c);
        if (c === 'Space' || c === 'KeyW' || c === 'ArrowUp') this.buffers.jump = BUFFER;
        if (c === 'KeyK' || c === 'KeyS' || c === 'ArrowDown' || c === 'KeyX') this.buffers.shield = BUFFER;
        if (c === 'KeyJ' || c === 'KeyD' || c === 'ArrowRight' || c === 'KeyZ') this.buffers.slash = BUFFER;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.resetTouchState();
    });

    window.addEventListener('pagehide', () => {
      this.keys.clear();
      this.resetTouchState();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.keys.clear();
        this.resetTouchState();
      }
    });
  }

  resetTouchState() {
    this.touchHeld.clear();
    for (const cb of this._resetCallbacks) {
      cb();
    }
  }

  bindTouchDeck(container, arenaEl = null) {
    if (!container) return;
    const activeTouches = new Map();
    const activePointers = new Map();
    const btns = Array.from(container.querySelectorAll('[data-action]'));

    const syncActionHeld = (action, btn) => {
      let stillHeld = false;
      for (const rec of activeTouches.values()) {
        if (rec.action === action) {
          stillHeld = true;
          break;
        }
      }
      if (!stillHeld) {
        for (const rec of activePointers.values()) {
          if (rec.action === action) {
            stillHeld = true;
            break;
          }
        }
      }
      if (!stillHeld) {
        this.touchHeld.delete(action);
        if (btn) btn.classList.remove('active');
      }
    };

    const activateAction = (action, btn) => {
      btn.classList.add('active');
      if (!this.touchHeld.has(action)) {
        this.touchHeld.add(action);
        this.buffers[action] = BUFFER;
      }
    };

    this._resetCallbacks.push(() => {
      activeTouches.clear();
      activePointers.clear();
      for (const b of btns) b.classList.remove('active');
    });

    const stopNative = (e) => {
      const target = e.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
    };

    for (const evt of ['contextmenu', 'selectstart', 'dragstart', 'dblclick']) {
      container.addEventListener(evt, stopNative, { passive: false });
    }

    for (const btn of btns) {
      const action = btn.dataset.action;

      // Primary touch path for mobile browsers & WeChat WKWebView/X5
      const onTouchStart = (e) => {
        e.preventDefault();
        for (const touch of e.changedTouches) {
          activeTouches.set(touch.identifier, { action, btn });
        }
        activateAction(action, btn);
      };

      const onTouchMove = (e) => {
        e.preventDefault();
      };

      const onTouchEnd = (e) => {
        e.preventDefault();
        for (const touch of e.changedTouches) {
          const rec = activeTouches.get(touch.identifier);
          if (!rec) continue;
          activeTouches.delete(touch.identifier);
          syncActionHeld(rec.action, rec.btn);
        }
      };

      btn.addEventListener('touchstart', onTouchStart, { passive: false });
      btn.addEventListener('touchmove', onTouchMove, { passive: false });
      btn.addEventListener('touchend', onTouchEnd, { passive: false });
      btn.addEventListener('touchcancel', onTouchEnd, { passive: false });

      // Fallback non-touch pointer path (mouse / pen)
      const onPointerDown = (e) => {
        if (e.pointerType === 'touch') return;
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch {}
        activePointers.set(e.pointerId, { action, btn });
        activateAction(action, btn);
      };

      const onPointerUp = (e) => {
        if (e.pointerType === 'touch') return;
        const rec = activePointers.get(e.pointerId);
        if (!rec) return;
        activePointers.delete(e.pointerId);
        syncActionHeld(rec.action, rec.btn);
      };

      btn.addEventListener('pointerdown', onPointerDown);
      btn.addEventListener('pointerup', onPointerUp);
      btn.addEventListener('pointercancel', onPointerUp);

      for (const evt of ['contextmenu', 'selectstart', 'dragstart', 'dblclick']) {
        btn.addEventListener(evt, stopNative, { passive: false });
      }
    }

    const arena = arenaEl || (container.closest ? container.closest('.arena-wrap') : null);
    if (arena) {
      const canvas = arena.querySelector('#runner-canvas');
      if (canvas) {
        const blockCanvasTouch = (e) => e.preventDefault();
        for (const evt of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
          canvas.addEventListener(evt, blockCanvasTouch, { passive: false });
        }
      }
      for (const evt of ['contextmenu', 'selectstart', 'dragstart', 'dblclick']) {
        arena.addEventListener(evt, stopNative, { passive: false });
      }
    }

    if (!this._gestureGuarded) {
      this._gestureGuarded = true;
      const blockGesture = (e) => e.preventDefault();
      for (const evt of ['gesturestart', 'gesturechange', 'gestureend']) {
        document.addEventListener(evt, blockGesture, { passive: false });
      }
    }
  }

  update(dt) {
    for (const k of Object.keys(this.buffers)) {
      if (this.buffers[k] > 0) this.buffers[k] = Math.max(0, this.buffers[k] - dt);
    }
  }

  get shieldHeld() {
    return this.keys.has('KeyK') || this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.keys.has('KeyX') || this.touchHeld.has('shield');
  }

  consumeJump() {
    if (this.buffers.jump > 0) {
      this.buffers.jump = 0;
      return true;
    }
    return false;
  }

  consumeShield() {
    if (this.buffers.shield > 0) {
      this.buffers.shield = 0;
      return true;
    }
    return false;
  }

  consumeSlash() {
    if (this.buffers.slash > 0) {
      this.buffers.slash = 0;
      return true;
    }
    return false;
  }
}
