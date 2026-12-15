// Twinlight Atelier — shared constants: stage geometry, level table, scoring.
export const STAGE_W = 1280;
export const STAGE_H = 720;

// The two picture panels. Both are painted in a 600x500 scene space.
export const PANEL_W = 600;
export const PANEL_H = 500;
export const PANEL_Y = 108;
export const PANEL_LEFT_X = 24;
export const PANEL_RIGHT_X = 656;

// A click this far (scene px) from a difference centre still counts,
// scaled up a little for big elements. Generous on purpose: the game
// is about spotting, not pixel-hunting.
export const HIT_RADIUS_MIN = 34;
export const WRONG_TIME_PENALTY = 5; // seconds
export const HINTS_PER_LEVEL = 3;
export const HINT_SCORE_COST = 150;
export const HINT_PULSE_SECONDS = 2.6;
export const BASE_FIND_SCORE = 100;
export const COMBO_STEP_SCORE = 25;
export const TIME_BONUS_PER_SECOND = 4;

// Eight paintings, each hiding more differences in denser scenery.
// `seed` fixes the composition so a level is the same picture every
// visit — fair to retry, and screenshots stay reproducible.
export const LEVELS = [
  { id: 'harbor',      name: 'Harbor Dawn',      sub: 'Level 1 · warm-up',   diffs: 5,  seconds: 150, seed: 1101 },
  { id: 'forest',      name: 'Forest Camp',      sub: 'Level 2 · fireflies', diffs: 6,  seconds: 160, seed: 2202 },
  { id: 'bakery',      name: 'Bakery Street',    sub: 'Level 3 · rush hour', diffs: 7,  seconds: 170, seed: 3303 },
  { id: 'observatory', name: 'Observatory Hill', sub: 'Level 4 · starlight', diffs: 8,  seconds: 180, seed: 4404 },
  { id: 'pond',        name: 'Garden Pond',      sub: 'Level 5 · still water', diffs: 9, seconds: 190, seed: 5505 },
  { id: 'market',      name: 'Winter Market',    sub: 'Level 6 · snowfall',  diffs: 10, seconds: 210, seed: 6606 },
  { id: 'oasis',       name: 'Desert Oasis',     sub: 'Level 7 · mirage',    diffs: 11, seconds: 220, seed: 7707 },
  { id: 'aurora',      name: 'Aurora Fjord',     sub: 'Level 8 · finale',    diffs: 12, seconds: 240, seed: 8808 },
];

// Three ways to hang the gallery. Relaxed is for a slow coffee;
// Expert pays double for every ring but starves you of hints and time.
export const DIFFICULTIES = [
  { id: 'relaxed', name: 'Relaxed', timeMul: 1.6, hints: 5, scoreMul: 1, wrongPenalty: 3 },
  { id: 'normal',  name: 'Normal',  timeMul: 1.0, hints: 3, scoreMul: 1, wrongPenalty: 5 },
  { id: 'expert',  name: 'Expert',  timeMul: 0.7, hints: 1, scoreMul: 2, wrongPenalty: 10 },
];

export const SAVE_KEY = 'twinlight-atelier-save-v1';

// Ink-and-gold frame colours shared by every screen.
export const INK = '#1d2438';
export const PAPER = '#f6ecd9';
export const GOLD = '#f2b544';
export const GOLD_DEEP = '#c47f1d';
export const TEAL = '#2a9d8f';
export const ROSE = '#e4572e';
export const CREAM_TEXT = '#fdf6e3';

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
export function easeOutBack(t) { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

// Deterministic PRNG (mulberry32): same seed, same painting.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function rngRange(rng, lo, hi) { return lo + rng() * (hi - lo); }
export function rngPick(rng, list) { return list[Math.floor(rng() * list.length) % list.length]; }
export function rngInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
