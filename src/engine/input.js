/**
 * Ultra-Responsive 3-Action Rhythm Input (Jump, Shield Parry/Hold, Sword Slash)
 */

const BUFFER = 0.13;

export class RunnerInput {
  constructor() {
    this.keys = new Set();
    this.touchHeld = new Set();
    this.buffers = { jump: 0, shield: 0, slash: 0 };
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
      this.touchHeld.clear();
    });
  }

  bindTouchDeck(container) {
    if (!container) return;
    const active = new Map();
    const btns = container.querySelectorAll('[data-action]');
    for (const btn of btns) {
      const action = btn.dataset.action;
      const down = (e) => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch {}
        active.set(e.pointerId, { action, btn });
        btn.classList.add('active');
        if (!this.touchHeld.has(action)) {
          this.touchHeld.add(action);
          this.buffers[action] = BUFFER;
        }
      };
      const up = (e) => {
        const rec = active.get(e.pointerId);
        if (!rec) return;
        active.delete(e.pointerId);
        rec.btn.classList.remove('active');
        let still = false;
        for (const v of active.values()) {
          if (v.action === rec.action) still = true;
        }
        if (!still) this.touchHeld.delete(rec.action);
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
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
