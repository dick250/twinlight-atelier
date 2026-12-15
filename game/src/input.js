// Pointer + keyboard plumbing. The game draws its own buttons on the
// canvas; this module turns raw events into stage coordinates and
// keeps a simple registry of clickable rectangles for the current frame.
import { STAGE_W, STAGE_H } from './config.js';

export function stagePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE_W,
    y: ((event.clientY - rect.top) / rect.height) * STAGE_H,
  };
}

// Buttons are re-registered every frame by the renderer, so hit tests
// always match what is on screen. Later registrations win (on top).
export class ButtonLayer {
  constructor() { this.buttons = []; this.hoverId = null; }
  beginFrame() { this.buttons = []; }
  add(id, x, y, w, h, onClick, opts = {}) {
    this.buttons.push({ id, x, y, w, h, onClick, disabled: !!opts.disabled });
    return this.hoverId === id && !opts.disabled;
  }
  hit(p) {
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (!b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
    }
    return null;
  }
  updateHover(p) {
    const b = p ? this.hit(p) : null;
    this.hoverId = b ? b.id : null;
    return !!b;
  }
  click(p) {
    const b = this.hit(p);
    if (b) { b.onClick(); return true; }
    return false;
  }
}

const KEY_ACTIONS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  a: 'left', d: 'right', w: 'up', s: 'down',
  A: 'left', D: 'right', W: 'up', S: 'down',
  Enter: 'mark', ' ': 'mark',
  h: 'hint', H: 'hint',
  p: 'pause', P: 'pause', Escape: 'pause',
  r: 'restart', R: 'restart',
  m: 'mute', M: 'mute',
  l: 'lens', L: 'lens',
  Tab: 'switchPanel',
};

export function bindInput(canvas, handlers) {
  let pointer = null;
  canvas.addEventListener('pointermove', (ev) => {
    pointer = stagePoint(canvas, ev);
    handlers.onMove(pointer);
  });
  canvas.addEventListener('pointerdown', (ev) => {
    pointer = stagePoint(canvas, ev);
    handlers.onDown(pointer);
  });
  canvas.addEventListener('pointerleave', () => { pointer = null; handlers.onMove(null); });
  window.addEventListener('keydown', (ev) => {
    const action = KEY_ACTIONS[ev.key];
    if (!action) return;
    if (ev.key === ' ' || ev.key === 'Tab' || ev.key.startsWith('Arrow')) ev.preventDefault();
    handlers.onKey(action, ev.repeat);
  });
  return { pointer: () => pointer };
}
