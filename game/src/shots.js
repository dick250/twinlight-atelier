// Deterministic screenshot states (?shot=1..4).
// Each preset pins the level, which differences are already ringed,
// the clock, score and combo, so marketing shots are reproducible.
// Normal play never touches this module's presets.
export function readShotPreset(search) {
  const params = new URLSearchParams(search || '');
  const n = Number(params.get('shot'));
  if (!Number.isInteger(n) || n < 1 || n > 4) return null;
  return SHOT_PRESETS[n];
}

export const SHOT_PRESETS = {
  // Cover: Harbor Dawn mid-game — three ringed, two still hiding.
  1: { screen: 'play', levelIndex: 0, found: [0, 1, 2], timeLeft: 96, score: 475, combo: 3, hintsLeft: 2, frozenAt: 2.4 },
  // Aurora Fjord finale, half cleared, hint ring pulsing on the next find.
  2: { screen: 'play', levelIndex: 7, found: [0, 1, 2, 3, 4, 5], timeLeft: 121, score: 1750, combo: 6, hintsLeft: 1, hintOn: 9, frozenAt: 3.1 },
  // Title screen with the eight-painting gallery.
  3: { screen: 'title', levelIndex: 0, found: [], timeLeft: 0, score: 0, combo: 0, hintsLeft: 3, frozenAt: 1.6 },
  // Desert Oasis, nearly done, clock running low and red.
  4: { screen: 'play', levelIndex: 6, found: [0, 1, 2, 3, 4, 5, 6, 7], timeLeft: 24, score: 1925, combo: 8, hintsLeft: 0, frozenAt: 4.2 },
};
