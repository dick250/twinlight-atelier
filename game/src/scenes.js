// Scene definitions: six hand-composed procedural paintings.
// Each builder returns a backdrop description plus a list of elements.
// Elements flagged with `mut` are difference candidates; applyDifferences
// picks a spaced, varied subset and produces the left/right element lists.
import { makeRng, rngRange, rngPick, rngInt } from './config.js';

// Compact element factory. s = scale, c/c2 = main/accent colours,
// mut = how this element may differ in the right-hand panel.
function el(k, x, y, s, o = {}) {
  return {
    k, x, y, s: s || 1,
    c: o.c || '#888', c2: o.c2 || '#fff', flip: o.flip || 1,
    layer: o.layer !== undefined ? o.layer : 5,
    seed: o.seed || 0, pat: o.pat || 0,
    mut: o.mut || null, alt: o.alt, dx: o.dx || 0, dy: o.dy || 0,
    r: o.r || 34, label: o.label || k, addOnly: !!o.addOnly,
  };
}
function scatter(rng, n, x0, x1, y0, y1) {
  const pts = [];
  for (let i = 0; i < n; i++) pts.push([rngRange(rng, x0, x1), rngRange(rng, y0, y1)]);
  return pts;
}
function clouds(rng, n, tint, yMax = 120) {
  return scatter(rng, n, 40, 560, 26, yMax).map(([x, y], i) =>
    el('cloud', x, y, rngRange(rng, 0.7, 1.25), { c: tint, layer: 1, seed: i * 7 + 3 }));
}
function birds(rng, n, colour, yMax = 150) {
  return scatter(rng, n, 50, 550, 40, yMax).map(([x, y], i) =>
    el('bird', x, y, rngRange(rng, 0.7, 1.1), { c: colour, layer: 2, seed: i * 13 + 5, flip: rng() < 0.5 ? -1 : 1 }));
}
function stars(rng, n, yMax = 260) {
  return scatter(rng, n, 8, 592, 8, yMax).map(([x, y], i) =>
    el('star', x, y, rngRange(rng, 0.35, 1), { c: '#fff7d6', layer: 0, seed: i * 3 + 1 }));
}
function flowers(rng, n, x0, x1, y0, y1, palette) {
  return scatter(rng, n, x0, x1, y0, y1).map(([x, y], i) =>
    el('flower', x, y, rngRange(rng, 0.7, 1.15), { c: rngPick(rng, palette), layer: 6, seed: i * 11 + 2 }));
}
function grassTufts(rng, n, x0, x1, y0, y1, colour) {
  return scatter(rng, n, x0, x1, y0, y1).map(([x, y], i) =>
    el('grass', x, y, rngRange(rng, 0.7, 1.2), { c: colour, layer: 5, seed: i * 5 + 9 }));
}

// ---------------------------------------------------------------- Harbor Dawn
function buildHarbor(rng) {
  const els = [];
  els.push(el('sun', 452, 128, 1.15, { c: '#ffd166', c2: '#ff9e5e', layer: 0 }));
  els.push(...clouds(rng, 6, '#ffe8d6'));
  els.push(el('cloud', 150, 66, 1.0, { c: '#ffe8d6', layer: 1, seed: 41, mut: 'move', dx: 46, dy: 14, r: 40, label: 'the drifting cloud' }));
  els.push(...birds(rng, 5, '#5b4a68'));
  els.push(el('bird', 300, 84, 1.0, { c: '#5b4a68', layer: 2, seed: 7, mut: 'remove', r: 30, label: 'the lone gull' }));
  els.push(el('hill', 90, 308, 1.5, { c: '#7a6a9b', layer: 1 }));
  els.push(el('hill', 520, 312, 1.25, { c: '#8a76a8', layer: 1, flip: -1 }));
  // Lighthouse on its rock, left.
  els.push(el('rock', 78, 330, 1.5, { c: '#6b5b7e', layer: 3 }));
  els.push(el('lighthouse', 78, 262, 1.15, { c: '#f4f1de', c2: '#e4572e', layer: 4, pat: 0, mut: 'pattern', r: 44, label: 'the lighthouse stripes' }));
  // Shore houses.
  const houseCols = ['#f2cc8f', '#e8a2a2', '#a8c3a0', '#f4f1de', '#e0b1cb'];
  const roofCols = ['#bc4749', '#6a4c93', '#386641', '#bc4749', '#457b9d'];
  for (let i = 0; i < 5; i++) {
    const x = 178 + i * 82, y = 292 - (i % 2) * 8;
    els.push(el('house', x, y, 0.92, {
      c: houseCols[i], c2: roofCols[i], layer: 3, seed: i * 17 + 4, pat: i % 2,
      mut: i === 1 ? 'recolor2' : i === 3 ? 'pattern' : null,
      alt: '#2a9d8f', r: 42, label: i === 1 ? 'the rose house roof' : 'the lit windows',
    }));
  }
  els.push(el('lamp', 150, 318, 0.95, { c: '#ffd166', layer: 5, mut: 'recolor', alt: '#7fe7dc', r: 32, label: 'the harbour lamp' }));
  els.push(el('lamp', 556, 316, 0.95, { c: '#ffd166', layer: 5 }));
  // Boats on the water.
  els.push(el('boat', 215, 392, 1.15, { c: '#bc4749', c2: '#fdf6e3', layer: 6, seed: 3, mut: 'recolor2', alt: '#ffd166', r: 46, label: 'the big sail' }));
  els.push(el('boat', 392, 432, 0.95, { c: '#457b9d', c2: '#f4f1de', layer: 6, seed: 9, flip: 1, mut: 'flip', r: 42, label: 'the blue boat' }));
  els.push(el('boat', 505, 372, 0.72, { c: '#386641', c2: '#ffe8d6', layer: 6, seed: 15, mut: 'resize', alt: 1.45, r: 38, label: 'the little green boat' }));
  els.push(el('boat', 118, 448, 0.8, { c: '#6a4c93', c2: '#fdf6e3', layer: 6, seed: 21, flip: -1 }));
  // Buoys, crates, barrels, flags along the dock.
  els.push(el('buoy', 318, 470, 1.0, { c: '#e4572e', c2: '#fdf6e3', layer: 7, mut: 'remove', r: 32, label: 'the red buoy' }));
  els.push(el('buoy', 462, 478, 0.85, { c: '#f2b544', c2: '#1d2438', layer: 7 }));
  els.push(el('buoy', 60, 404, 0.8, { c: '#2a9d8f', c2: '#fdf6e3', layer: 7, mut: 'recolor', alt: '#e4572e', r: 30, label: 'the teal buoy' }));
  els.push(el('crate', 262, 332, 1.0, { c: '#b08968', layer: 6, mut: 'add', addOnly: true, r: 32, label: 'the extra crate' }));
  els.push(el('crate', 232, 334, 0.9, { c: '#9c6644', layer: 6 }));
  els.push(el('barrel', 420, 336, 0.95, { c: '#7f5539', c2: '#5e3d27', layer: 6, mut: 'remove', r: 30, label: 'the dock barrel' }));
  els.push(el('barrel', 446, 338, 0.85, { c: '#9c6644', c2: '#6f4518', layer: 6 }));
  els.push(el('flag', 352, 300, 1.0, { c: '#e4572e', layer: 5, mut: 'recolor', alt: '#2a9d8f', r: 32, label: 'the dock flag' }));
  els.push(el('flag', 128, 306, 0.85, { c: '#f2b544', layer: 5 }));
  els.push(el('fish', 300, 420, 0.9, { c: '#7fe7dc', layer: 7, mut: 'add', addOnly: true, r: 32, label: 'the leaping fish' }));
  els.push(...scatter(rng, 26, 16, 584, 330, 488).map(([x, y], i) =>
    el('wave', x, y, rngRange(rng, 0.7, 1.3), { c: '#ffffff', layer: 4, seed: i })));
  return { sky: ['#ffd9a0', '#ff9e7d', '#c86b98'], ground: { y: 318, c: '#3d7ea6', c2: '#2b5f83' }, els };
}

// ---------------------------------------------------------------- Forest Camp
function buildForest(rng) {
  const els = [];
  els.push(el('moon', 508, 74, 0.95, { c: '#fdf6e3', c2: '#e8dcc0', layer: 0, pat: 0, mut: 'pattern', r: 38, label: 'the moon craters' }));
  els.push(...stars(rng, 46, 210));
  els.push(...clouds(rng, 3, '#3d5a80', 90));
  // Pine layers, back to front.
  for (let i = 0; i < 9; i++) els.push(el('pine', 30 + i * 68 + rngRange(rng, -8, 8), 252, rngRange(rng, 1.15, 1.5), { c: '#1b4332', layer: 1, seed: i }));
  for (let i = 0; i < 7; i++) {
    const x = 24 + i * 92 + rngRange(rng, -10, 10);
    els.push(el('pine', x, 330, rngRange(rng, 1.3, 1.7), { c: '#2d6a4f', layer: 2, seed: i + 20 }));
  }
  els.push(el('pine', 566, 352, 1.55, { c: '#40916c', layer: 3, seed: 31, mut: 'resize', alt: 0.72, r: 44, label: 'the tall pine' }));
  els.push(el('roundTree', 66, 372, 1.25, { c: '#40916c', c2: '#74c69d', layer: 3, seed: 8 }));
  els.push(el('owl', 66, 330, 0.95, { c: '#b08968', c2: '#fdf6e3', layer: 6, mut: 'flip', r: 32, label: 'the owl' }));
  // Tents around the fire.
  els.push(el('tent', 168, 398, 1.2, { c: '#e4572e', c2: '#f2b544', layer: 5, mut: 'recolor', alt: '#2a9d8f', r: 46, label: 'the orange tent' }));
  els.push(el('tent', 448, 392, 1.05, { c: '#457b9d', c2: '#a8dadc', layer: 5, flip: -1, mut: 'pattern', pat: 0, r: 44, label: 'the blue tent window' }));
  els.push(el('tent', 316, 348, 0.8, { c: '#6a4c93', c2: '#e0b1cb', layer: 4 }));
  els.push(el('campfire', 306, 438, 1.25, { c: '#f4845f', c2: '#ffd166', layer: 7 }));
  els.push(el('log', 238, 452, 1.0, { c: '#7f5539', layer: 7, mut: 'move', dx: 34, dy: 16, r: 34, label: 'the sitting log' }));
  els.push(el('log', 382, 456, 0.9, { c: '#9c6644', layer: 7, flip: -1 }));
  // Lantern string between two poles.
  els.push(el('stringLights', 300, 300, 1.0, { c: '#ffd166', c2: '#f4845f', layer: 6, seed: 4, pat: 0, mut: 'pattern', r: 40, label: 'the lantern string' }));
  els.push(el('lantern', 118, 442, 0.95, { c: '#ffd166', layer: 7, mut: 'recolor', alt: '#7fe7dc', r: 30, label: 'the ground lantern' }));
  els.push(el('lantern', 500, 448, 0.9, { c: '#f4845f', layer: 7 }));
  els.push(el('backpack', 212, 446, 0.95, { c: '#bc4749', c2: '#f2cc8f', layer: 7, mut: 'recolor', alt: '#386641', r: 32, label: 'the backpack' }));
  els.push(el('signpost', 528, 428, 1.0, { c: '#b08968', layer: 6, flip: 1, mut: 'flip', r: 34, label: 'the signpost arrow' }));
  // Mushrooms, bushes, flowers, stones, fireflies.
  const shroomCols = ['#e4572e', '#bc4749', '#f2b544'];
  scatter(rng, 9, 30, 570, 420, 486).forEach(([x, y], i) =>
    els.push(el('mushroom', x, y, rngRange(rng, 0.7, 1.1), { c: shroomCols[i % 3], layer: 7, seed: i })));
  els.push(el('mushroom', 96, 470, 1.15, { c: '#e4572e', layer: 8, mut: 'remove', r: 30, label: 'the spotted mushroom' }));
  els.push(el('mushroom', 478, 476, 1.05, { c: '#bc4749', layer: 8, mut: 'add', addOnly: true, r: 30, label: 'the new mushroom' }));
  scatter(rng, 8, 24, 576, 392, 470).forEach(([x, y], i) =>
    els.push(el('bush', x, y, rngRange(rng, 0.8, 1.2), { c: '#2d6a4f', c2: '#e4572e', layer: 4, seed: i, pat: i % 2 })));
  els.push(el('bush', 402, 470, 1.1, { c: '#2d6a4f', c2: '#ffd166', layer: 6, pat: 1, mut: 'pattern', r: 36, label: 'the berry bush' }));
  els.push(...flowers(rng, 16, 20, 580, 428, 492, ['#f2b544', '#e0b1cb', '#fdf6e3', '#f4845f']));
  els.push(...grassTufts(rng, 22, 14, 586, 400, 494, '#40916c'));
  els.push(...scatter(rng, 20, 30, 570, 300, 460).map(([x, y], i) =>
    el('firefly', x, y, rngRange(rng, 0.6, 1.1), { c: '#ffe66d', layer: 8, seed: i * 7 })));
  els.push(el('fox', 150, 478, 0.9, { c: '#f4845f', c2: '#fdf6e3', layer: 8, mut: 'add', addOnly: true, r: 34, label: 'the visiting fox' }));
  return { sky: ['#14213d', '#1d3557', '#2a6f77'], ground: { y: 356, c: '#1e4d3a', c2: '#173c2d' }, els };
}

// ---------------------------------------------------------------- Bakery Street
function buildBakery(rng) {
  const els = [];
  els.push(el('sun', 84, 70, 0.9, { c: '#ffd166', c2: '#ffb703', layer: 0 }));
  els.push(...clouds(rng, 5, '#ffffff', 96));
  els.push(...birds(rng, 4, '#457b9d', 110));
  els.push(el('hill', 560, 250, 1.1, { c: '#a8c3a0', layer: 0, flip: -1 }));
  // Row of shops.
  const shops = [
    { c: '#f6e7c1', c2: '#bc4749', sign: 'pretzel' },
    { c: '#f9dcc4', c2: '#2a9d8f', sign: 'cup' },
    { c: '#e8eaf6', c2: '#6a4c93', sign: 'cake' },
    { c: '#fde2e4', c2: '#e4572e', sign: 'bread' },
  ];
  shops.forEach((sh, i) => {
    const x = 92 + i * 140;
    els.push(el('shop', x, 268, 1.12, {
      c: sh.c, c2: sh.c2, layer: 3, seed: i * 23 + 6, pat: 0,
      mut: i === 0 ? 'pattern' : i === 2 ? 'recolor2' : null,
      alt: '#f2b544', r: 48, label: i === 0 ? 'the striped awning' : 'the violet awning',
    }));
    els.push(el('sign', x, 158, 0.95, { c: sh.c2, layer: 5, seed: i, mut: i === 1 ? 'recolor' : null, alt: '#bc4749', r: 32, label: 'the hanging sign' }));
  });
  // Window goods, cat, planters.
  els.push(el('cake', 232, 300, 0.95, { c: '#f4a6c0', c2: '#bc4749', layer: 6, mut: 'remove', r: 30, label: 'the pink cake' }));
  els.push(el('cake', 512, 302, 0.9, { c: '#fdf6e3', c2: '#f2b544', layer: 6 }));
  els.push(el('cat', 372, 318, 0.95, { c: '#3d405b', c2: '#f2cc8f', layer: 7, flip: 1, mut: 'flip', r: 32, label: 'the shop cat' }));
  els.push(el('planter', 150, 392, 1.0, { c: '#bc4749', c2: '#e4572e', layer: 7, mut: 'recolor2', alt: '#ffd166', r: 34, label: 'the planter blooms' }));
  els.push(el('planter', 442, 394, 1.0, { c: '#386641', c2: '#f4a6c0', layer: 7 }));
  els.push(el('planter', 298, 396, 0.9, { c: '#6a4c93', c2: '#fdf6e3', layer: 7, mut: 'remove', r: 32, label: 'the middle planter' }));
  // Street life.
  els.push(el('lamp', 58, 356, 1.1, { c: '#ffd166', layer: 6 }));
  els.push(el('lamp', 548, 356, 1.1, { c: '#ffd166', layer: 6, mut: 'recolor', alt: '#f4a6c0', r: 34, label: 'the street lamp' }));
  els.push(el('stringLights', 300, 128, 1.15, { c: '#f2b544', c2: '#e4572e', layer: 4, seed: 9, pat: 1, mut: 'pattern', r: 42, label: 'the bunting lights' }));
  scatter(rng, 7, 60, 540, 436, 484).forEach(([x, y], i) =>
    els.push(el('pigeon', x, y, rngRange(rng, 0.75, 1.05), { c: '#8d99ae', c2: '#457b9d', layer: 8, seed: i, flip: rng() < 0.5 ? -1 : 1 })));
  els.push(el('pigeon', 196, 452, 1.05, { c: '#8d99ae', c2: '#2a9d8f', layer: 8, mut: 'remove', r: 30, label: 'the plump pigeon' }));
  els.push(el('balloon', 486, 210, 1.0, { c: '#e4572e', layer: 6, mut: 'recolor', alt: '#2a9d8f', r: 34, label: 'the red balloon' }));
  els.push(el('balloon', 520, 238, 0.85, { c: '#f2b544', layer: 6 }));
  els.push(el('balloon', 104, 196, 0.9, { c: '#6a4c93', layer: 6, mut: 'add', addOnly: true, r: 32, label: 'the extra balloon' }));
  els.push(el('crate', 84, 404, 0.95, { c: '#b08968', layer: 7, mut: 'move', dx: 40, dy: 10, r: 32, label: 'the bread crate' }));
  els.push(el('barrel', 524, 408, 0.9, { c: '#7f5539', c2: '#5e3d27', layer: 7 }));
  els.push(el('bicycle', 330, 430, 1.05, { c: '#bc4749', layer: 7, mut: 'recolor', alt: '#2a9d8f', r: 40, label: 'the bicycle frame' }));
  els.push(...flowers(rng, 10, 24, 576, 402, 428, ['#e4572e', '#f2b544', '#f4a6c0']));
  return { sky: ['#a8dadc', '#caf0f8', '#fdf0d5'], ground: { y: 404, c: '#cbb9a0', c2: '#b39d7d' }, els };
}

// ---------------------------------------------------------------- Observatory Hill
function buildObservatory(rng) {
  const els = [];
  els.push(...stars(rng, 90, 330));
  els.push(el('moon', 92, 82, 1.05, { c: '#fdf6e3', c2: '#e8dcc0', layer: 0, pat: 1, mut: 'pattern', r: 40, label: 'the crescent moon' }));
  els.push(el('comet', 430, 92, 1.0, { c: '#a8dadc', layer: 1, mut: 'move', dx: -64, dy: 30, r: 38, label: 'the comet' }));
  els.push(el('comet', 210, 150, 0.7, { c: '#f4a6c0', layer: 1, mut: 'add', addOnly: true, r: 34, label: 'the second comet' }));
  els.push(...clouds(rng, 3, '#2b2d5c', 120));
  els.push(el('hill', 300, 470, 2.6, { c: '#232946', layer: 1 }));
  els.push(el('hill', 70, 430, 1.4, { c: '#1b1f3b', layer: 1 }));
  // Observatory dome.
  els.push(el('dome', 300, 300, 1.35, { c: '#e8eaf6', c2: '#6a4c93', layer: 4, pat: 0, mut: 'pattern', r: 52, label: 'the dome window' }));
  els.push(el('telescope', 452, 392, 1.1, { c: '#f2b544', c2: '#457b9d', layer: 6, flip: 1, mut: 'flip', r: 40, label: 'the brass telescope' }));
  els.push(el('flag', 300, 168, 0.95, { c: '#e4572e', layer: 5, mut: 'recolor', alt: '#ffd166', r: 32, label: 'the dome flag' }));
  // Cottages with lit windows.
  els.push(el('house', 118, 372, 0.95, { c: '#3d405b', c2: '#bc4749', layer: 4, seed: 12, pat: 1, mut: 'pattern', r: 42, label: 'the cottage windows' }));
  els.push(el('house', 512, 386, 0.85, { c: '#2b2d5c', c2: '#386641', layer: 4, seed: 19, pat: 0 }));
  els.push(el('house', 196, 404, 0.72, { c: '#343a5e', c2: '#6a4c93', layer: 4, seed: 27, pat: 1, mut: 'recolor2', alt: '#e4572e', r: 38, label: 'the small roof' }));
  // Pines, fence, path lanterns.
  for (let i = 0; i < 8; i++) {
    const x = 26 + i * 78 + rngRange(rng, -9, 9);
    if (x > 220 && x < 385) continue;
    els.push(el('pine', x, 420, rngRange(rng, 1.0, 1.45), { c: '#14213d', layer: 3, seed: i + 40 }));
  }
  els.push(el('pine', 556, 440, 1.3, { c: '#1d3557', layer: 5, seed: 55, mut: 'resize', alt: 0.7, r: 42, label: 'the hill pine' }));
  els.push(el('fence', 150, 452, 1.0, { c: '#5e503f', layer: 6, pat: 0, mut: 'pattern', r: 38, label: 'the fence rail' }));
  els.push(el('fence', 452, 462, 1.0, { c: '#5e503f', layer: 6, pat: 0 }));
  els.push(el('lantern', 252, 448, 0.95, { c: '#ffd166', layer: 7, mut: 'recolor', alt: '#7fe7dc', r: 30, label: 'the path lantern' }));
  els.push(el('lantern', 352, 470, 0.9, { c: '#ffd166', layer: 7 }));
  els.push(el('lantern', 300, 428, 0.8, { c: '#f4845f', layer: 7, mut: 'remove', r: 28, label: 'the step lantern' }));
  els.push(el('owl', 84, 322, 0.9, { c: '#8d6e63', c2: '#fdf6e3', layer: 6, mut: 'remove', r: 30, label: 'the night owl' }));
  els.push(el('fox', 404, 472, 0.9, { c: '#f4845f', c2: '#fdf6e3', layer: 8, flip: -1, mut: 'flip', r: 34, label: 'the hill fox' }));
  els.push(el('crate', 382, 420, 0.85, { c: '#7f5539', layer: 6, mut: 'add', addOnly: true, r: 30, label: 'the star-chart crate' }));
  els.push(...scatter(rng, 16, 24, 576, 430, 492).map(([x, y], i) =>
    el('rock', x, y, rngRange(rng, 0.4, 0.8), { c: '#3d405b', layer: 5, seed: i })));
  els.push(...scatter(rng, 14, 30, 570, 380, 470).map(([x, y], i) =>
    el('firefly', x, y, rngRange(rng, 0.55, 1), { c: '#a8dadc', layer: 8, seed: i * 9 })));
  return { sky: ['#0b1026', '#1b1f3b', '#2b2d5c'], ground: { y: 404, c: '#1e2447', c2: '#161b38' }, els };
}

// ---------------------------------------------------------------- Garden Pond
function buildPond(rng) {
  const els = [];
  els.push(el('sun', 528, 66, 0.9, { c: '#ffd166', c2: '#ffb703', layer: 0 }));
  els.push(...clouds(rng, 5, '#ffffff', 100));
  els.push(el('cloud', 210, 58, 0.95, { c: '#ffffff', layer: 1, seed: 33, mut: 'remove', r: 38, label: 'the small cloud' }));
  els.push(...birds(rng, 4, '#386641', 120));
  // Willow trees framing the pond.
  els.push(el('willow', 74, 268, 1.35, { c: '#588157', c2: '#a3b18a', layer: 3, seed: 5 }));
  els.push(el('willow', 532, 262, 1.25, { c: '#3a5a40', c2: '#588157', layer: 3, seed: 11, flip: -1, mut: 'resize', alt: 0.78, r: 48, label: 'the right willow' }));
  els.push(el('roundTree', 300, 196, 1.0, { c: '#74c69d', c2: '#b7e4c7', layer: 2, seed: 17 }));
  els.push(el('bridge', 300, 330, 1.15, { c: '#bc4749', c2: '#7f5539', layer: 5, pat: 0, mut: 'pattern', r: 46, label: 'the bridge lanterns' }));
  els.push(el('fence', 150, 286, 0.95, { c: '#a3b18a', layer: 3, pat: 1 }));
  els.push(el('fence', 456, 286, 0.95, { c: '#a3b18a', layer: 3, pat: 1, mut: 'pattern', r: 36, label: 'the bamboo fence' }));
  // Pond life: lilies, lotus, koi, ducks, frogs.
  const lilySpots = [[150, 420], [228, 458], [368, 446], [452, 416], [300, 478], [110, 462], [492, 462]];
  lilySpots.forEach(([x, y], i) =>
    els.push(el('lily', x, y, rngRange(rng, 0.85, 1.2), { c: '#40916c', layer: 6, seed: i, pat: i % 3 === 0 ? 1 : 0 })));
  els.push(el('lily', 262, 414, 1.05, { c: '#2d6a4f', layer: 6, seed: 21, pat: 1, mut: 'pattern', r: 34, label: 'the flowering lily pad' }));
  els.push(el('lotus', 404, 472, 1.0, { c: '#f4a6c0', layer: 7, mut: 'recolor', alt: '#fdf6e3', r: 32, label: 'the pink lotus' }));
  els.push(el('lotus', 176, 446, 0.9, { c: '#f9c6d8', layer: 7 }));
  els.push(el('lotus', 330, 424, 0.85, { c: '#f4a6c0', layer: 7, mut: 'add', addOnly: true, r: 30, label: 'the new lotus' }));
  els.push(el('koi', 216, 432, 1.0, { c: '#f4845f', c2: '#fdf6e3', layer: 6, flip: 1, mut: 'flip', r: 36, label: 'the orange koi' }));
  els.push(el('koi', 420, 452, 0.9, { c: '#fdf6e3', c2: '#e4572e', layer: 6, flip: -1, mut: 'recolor2', alt: '#3d405b', r: 34, label: 'the spotted koi' }));
  els.push(el('koi', 312, 462, 0.8, { c: '#ffd166', c2: '#f4845f', layer: 6 }));
  els.push(el('duck', 128, 398, 0.95, { c: '#fdf6e3', c2: '#f2b544', layer: 7, flip: 1, mut: 'flip', r: 34, label: 'the mother duck' }));
  els.push(el('duck', 170, 410, 0.62, { c: '#ffe66d', c2: '#f4845f', layer: 7 }));
  els.push(el('duck', 478, 392, 0.85, { c: '#a8dadc', c2: '#457b9d', layer: 7, flip: -1, mut: 'remove', r: 32, label: 'the blue duck' }));
  els.push(el('frog', 96, 478, 0.95, { c: '#74c69d', c2: '#fdf6e3', layer: 8, mut: 'remove', r: 30, label: 'the little frog' }));
  els.push(el('frog', 520, 482, 0.9, { c: '#40916c', c2: '#ffe66d', layer: 8, flip: -1 }));
  els.push(el('dragonfly', 252, 356, 0.95, { c: '#2a9d8f', layer: 8, mut: 'move', dx: 52, dy: -26, r: 32, label: 'the dragonfly' }));
  els.push(el('butterfly', 150, 300, 0.95, { c: '#6a4c93', c2: '#f4a6c0', layer: 8, mut: 'recolor', alt: '#f2b544', r: 30, label: 'the violet butterfly' }));
  els.push(el('butterfly', 452, 316, 0.85, { c: '#e4572e', c2: '#ffd166', layer: 8 }));
  els.push(el('stoneLantern', 66, 392, 1.05, { c: '#8d99ae', c2: '#ffd166', layer: 7, pat: 1, mut: 'pattern', r: 36, label: 'the stone lantern' }));
  els.push(el('stoneLantern', 540, 398, 1.0, { c: '#8d99ae', c2: '#ffd166', layer: 7, pat: 1 }));
  scatter(rng, 12, 30, 570, 360, 410).forEach(([x, y], i) => {
    if (x > 190 && x < 410) return;
    els.push(el('reed', x, y, rngRange(rng, 0.8, 1.25), { c: '#588157', layer: 5, seed: i }));
  });
  els.push(el('reed', 372, 388, 1.1, { c: '#588157', layer: 6, seed: 44, mut: 'resize', alt: 0.62, r: 32, label: 'the tall reeds' }));
  els.push(...flowers(rng, 18, 18, 582, 300, 360, ['#f4a6c0', '#ffd166', '#fdf6e3', '#e4572e']));
  els.push(...grassTufts(rng, 18, 14, 586, 320, 380, '#74c69d'));
  return { sky: ['#8ecae6', '#caf0f8', '#e9f5db'], ground: { y: 300, c: '#95d5b2', c2: '#74c69d' }, pond: { x: 300, y: 438, rx: 268, ry: 62, c: '#48cae4', c2: '#0096c7' }, els };
}

// ---------------------------------------------------------------- Winter Market
function buildMarket(rng) {
  const els = [];
  els.push(...stars(rng, 40, 180));
  els.push(el('moon', 540, 62, 0.85, { c: '#fdf6e3', c2: '#e8dcc0', layer: 0, pat: 0 }));
  els.push(...clouds(rng, 3, '#355070', 80));
  // Houses behind the stalls.
  [86, 214, 398, 518].forEach((x, i) =>
    els.push(el('house', x, 218, 1.0, {
      c: ['#5e503f', '#6d597a', '#355070', '#7f5539'][i], c2: '#e8eaf6', layer: 2, seed: i * 29 + 8, pat: 1,
      mut: i === 2 ? 'pattern' : null, r: 44, label: 'the snowy house windows',
    })));
  // The great decorated pine.
  els.push(el('ornamentTree', 300, 318, 1.5, { c: '#1b4332', c2: '#ffd166', layer: 4, seed: 6, pat: 0, mut: 'pattern', r: 54, label: 'the tree ornaments' }));
  els.push(el('star', 300, 118, 1.7, { c: '#ffd166', layer: 6, seed: 2, mut: 'resize', alt: 0.6, r: 36, label: 'the tree-top star' }));
  // Market stalls.
  els.push(el('stall', 118, 392, 1.15, { c: '#bc4749', c2: '#fdf6e3', layer: 6, seed: 3, pat: 0, mut: 'pattern', r: 48, label: 'the red stall roof' }));
  els.push(el('stall', 482, 392, 1.15, { c: '#2a9d8f', c2: '#fdf6e3', layer: 6, seed: 9, pat: 1, mut: 'recolor', alt: '#6a4c93', r: 48, label: 'the teal stall' }));
  els.push(el('stall', 300, 440, 0.0, { c: '#000', layer: 0 })); // placeholder removed below
  els.pop();
  els.push(el('stringLights', 300, 236, 1.25, { c: '#ffd166', c2: '#e4572e', layer: 5, seed: 12, pat: 0, mut: 'pattern', r: 44, label: 'the market lights' }));
  els.push(el('snowman', 196, 448, 1.1, { c: '#ffffff', c2: '#e4572e', layer: 7, mut: 'recolor2', alt: '#2a9d8f', r: 40, label: "the snowman's scarf" }));
  els.push(el('snowman', 420, 462, 0.8, { c: '#ffffff', c2: '#6a4c93', layer: 7, flip: -1, mut: 'flip', r: 34, label: 'the small snowman' }));
  els.push(el('gift', 262, 470, 0.95, { c: '#bc4749', c2: '#ffd166', layer: 8, mut: 'recolor', alt: '#2a9d8f', r: 30, label: 'the red gift' }));
  els.push(el('gift', 340, 476, 0.85, { c: '#457b9d', c2: '#fdf6e3', layer: 8 }));
  els.push(el('gift', 300, 488, 0.8, { c: '#6a4c93', c2: '#f4a6c0', layer: 8, mut: 'add', addOnly: true, r: 28, label: 'the extra gift' }));
  els.push(el('wreath', 118, 330, 0.95, { c: '#2d6a4f', c2: '#e4572e', layer: 7, pat: 1, mut: 'pattern', r: 32, label: 'the stall wreath' }));
  els.push(el('wreath', 482, 330, 0.9, { c: '#2d6a4f', c2: '#ffd166', layer: 7, pat: 1 }));
  els.push(el('lantern', 58, 452, 0.95, { c: '#ffd166', layer: 7, mut: 'remove', r: 30, label: 'the snow lantern' }));
  els.push(el('lantern', 548, 452, 0.95, { c: '#f4845f', layer: 7, mut: 'recolor', alt: '#7fe7dc', r: 30, label: 'the market lantern' }));
  els.push(el('sled', 150, 486, 0.95, { c: '#bc4749', layer: 8, mut: 'move', dx: 48, dy: -6, r: 36, label: 'the wooden sled' }));
  els.push(el('barrel', 530, 430, 0.85, { c: '#7f5539', c2: '#5e3d27', layer: 6, mut: 'remove', r: 30, label: 'the cider barrel' }));
  els.push(el('crate', 66, 424, 0.9, { c: '#b08968', layer: 6 }));
  els.push(el('cat', 372, 414, 0.85, { c: '#f4845f', c2: '#fdf6e3', layer: 8, mut: 'add', addOnly: true, r: 30, label: 'the market cat' }));
  scatter(rng, 10, 24, 576, 420, 492).forEach(([x, y], i) =>
    els.push(el('pine', x, y + 26, rngRange(rng, 0.45, 0.7), { c: '#2d6a4f', layer: 5, seed: i + 60 })));
  els.push(...scatter(rng, 42, 8, 592, 10, 480).map(([x, y], i) =>
    el('snowflake', x, y, rngRange(rng, 0.5, 1.1), { c: '#ffffff', layer: 9, seed: i * 3 })));
  return { sky: ['#1d3557', '#355070', '#6d597a'], ground: { y: 392, c: '#e8eef7', c2: '#c9d6ea' }, els };
}

// ---------------------------------------------------------------- Desert Oasis
function buildOasis(rng) {
  const els = [];
  els.push(el('sun', 96, 84, 1.25, { c: '#ffd166', c2: '#ff9e5e', layer: 0 }));
  els.push(...clouds(rng, 3, '#fff3e0', 80));
  els.push(...birds(rng, 4, '#7f5539', 120));
  els.push(el('bird', 420, 70, 1.0, { c: '#7f5539', layer: 2, seed: 21, mut: 'remove', r: 30, label: 'the desert bird' }));
  // Dunes rolling behind the water.
  els.push(el('hill', 90, 330, 1.7, { c: '#e9c46a', layer: 1 }));
  els.push(el('hill', 520, 322, 1.45, { c: '#f4a261', layer: 1, flip: -1 }));
  els.push(el('hill', 310, 356, 1.9, { c: '#e76f51', layer: 1 }));
  // Palms leaning over the pool.
  els.push(el('palm', 84, 336, 1.3, { c: '#2d6a4f', c2: '#40916c', layer: 5, seed: 4, pat: 1, mut: 'pattern', r: 48, label: 'the date cluster' }));
  els.push(el('palm', 500, 330, 1.15, { c: '#40916c', c2: '#74c69d', layer: 5, seed: 9, flip: -1, pat: 0 }));
  els.push(el('palm', 188, 352, 0.85, { c: '#2d6a4f', c2: '#588157', layer: 4, seed: 14, mut: 'resize', alt: 1.5, r: 42, label: 'the young palm' }));
  // Caravan resting at the water's edge.
  els.push(el('camel', 392, 404, 1.05, { c: '#d9a05b', c2: '#bc4749', layer: 7, seed: 6, mut: 'recolor2', alt: '#2a9d8f', r: 46, label: "the camel's blanket" }));
  els.push(el('camel', 150, 440, 0.8, { c: '#c98f4e', c2: '#6a4c93', layer: 7, seed: 11, flip: -1, mut: 'flip', r: 40, label: 'the second camel' }));
  els.push(el('tent', 300, 368, 0.95, { c: '#f4f1de', c2: '#e4572e', layer: 5, mut: 'pattern', pat: 0, r: 44, label: 'the caravan tent window' }));
  // Cacti, rocks and camp clutter.
  els.push(el('cactus', 548, 420, 1.1, { c: '#2d6a4f', c2: '#f4a6c0', layer: 7, pat: 1, mut: 'pattern', r: 40, label: 'the cactus bloom' }));
  els.push(el('cactus', 44, 452, 0.85, { c: '#40916c', c2: '#ffd166', layer: 7, flip: -1, pat: 0 }));
  els.push(el('cactus', 478, 468, 0.7, { c: '#386641', c2: '#f4a6c0', layer: 8, mut: 'add', addOnly: true, r: 32, label: 'the baby cactus' }));
  els.push(el('crate', 248, 430, 0.95, { c: '#b08968', layer: 7, mut: 'move', dx: 44, dy: 12, r: 34, label: 'the supply crate' }));
  els.push(el('barrel', 332, 438, 0.9, { c: '#7f5539', c2: '#5e3d27', layer: 7, mut: 'remove', r: 30, label: 'the water barrel' }));
  els.push(el('lantern', 282, 402, 0.9, { c: '#ffd166', layer: 8, mut: 'recolor', alt: '#7fe7dc', r: 30, label: 'the camp lantern' }));
  els.push(el('flag', 300, 292, 0.95, { c: '#e4572e', layer: 6, mut: 'recolor', alt: '#ffd166', r: 32, label: 'the tent flag' }));
  els.push(el('fox', 470, 478, 0.85, { c: '#f4845f', c2: '#fdf6e3', layer: 8, mut: 'add', addOnly: true, r: 32, label: 'the desert fox' }));
  els.push(el('duck', 196, 470, 0.8, { c: '#fdf6e3', c2: '#f2b544', layer: 8, mut: 'remove', r: 30, label: 'the oasis duck' }));
  els.push(el('lily', 128, 486, 0.9, { c: '#40916c', layer: 7, seed: 31, pat: 1, mut: 'pattern', r: 32, label: 'the pool lily' }));
  els.push(el('lotus', 252, 492, 0.85, { c: '#f4a6c0', layer: 8, mut: 'recolor', alt: '#fdf6e3', r: 30, label: 'the oasis lotus' }));
  scatter(rng, 12, 20, 580, 400, 490).forEach(([x, y], i) =>
    els.push(el('rock', x, y, rngRange(rng, 0.4, 0.85), { c: '#c98f4e', layer: 5, seed: i + 70 })));
  els.push(...grassTufts(rng, 16, 16, 584, 396, 452, '#a3b18a'));
  els.push(...flowers(rng, 10, 30, 570, 420, 470, ['#e4572e', '#f4a6c0', '#ffd166']));
  return {
    sky: ['#ffe5b4', '#ffb703', '#fb8500'], ground: { y: 348, c: '#f2cc8f', c2: '#e9c46a' },
    pond: { x: 180, y: 482, rx: 150, ry: 30, c: '#48cae4', c2: '#0096c7' }, els,
  };
}

// ---------------------------------------------------------------- Aurora Fjord
function buildAurora(rng) {
  const els = [];
  els.push(...stars(rng, 80, 300));
  els.push(el('aurora', 300, 96, 1.05, { layer: 0, seed: 3, pat: 0, mut: 'pattern', r: 52, label: 'the aurora colour' }));
  els.push(el('moon', 536, 66, 0.9, { c: '#fdf6e3', c2: '#e8dcc0', layer: 1, pat: 0, mut: 'pattern', r: 36, label: 'the fjord moon' }));
  els.push(el('comet', 150, 130, 0.8, { c: '#a8dadc', layer: 1, mut: 'move', dx: 58, dy: 24, r: 34, label: 'the fjord comet' }));
  // Snowy headlands either side of the water.
  els.push(el('hill', 60, 360, 1.6, { c: '#355070', layer: 1 }));
  els.push(el('hill', 548, 352, 1.5, { c: '#2b2d5c', layer: 1, flip: -1 }));
  for (let i = 0; i < 6; i++) els.push(el('pine', 24 + i * 44, 338, rngRange(rng, 0.95, 1.3), { c: '#14213d', layer: 2, seed: i + 80 }));
  for (let i = 0; i < 5; i++) els.push(el('pine', 428 + i * 40, 330, rngRange(rng, 0.9, 1.25), { c: '#1d3557', layer: 2, seed: i + 90 }));
  els.push(el('pine', 566, 402, 1.35, { c: '#1b4332', layer: 5, seed: 97, mut: 'resize', alt: 0.7, r: 42, label: 'the shore pine' }));
  // Cabins and the igloo on the ice.
  els.push(el('house', 128, 366, 0.95, { c: '#5e503f', c2: '#e8eaf6', layer: 4, seed: 41, pat: 1, mut: 'pattern', r: 44, label: 'the cabin windows' }));
  els.push(el('house', 486, 360, 0.85, { c: '#6d597a', c2: '#e8eaf6', layer: 4, seed: 47, pat: 1 }));
  els.push(el('igloo', 300, 398, 1.1, { c: '#eef6fb', layer: 6, pat: 1, mut: 'pattern', r: 48, label: 'the igloo lamp' }));
  els.push(el('snowman', 196, 446, 0.95, { c: '#ffffff', c2: '#bc4749', layer: 7, mut: 'recolor2', alt: '#2a9d8f', r: 38, label: "the snowman's scarf" }));
  els.push(el('sled', 404, 460, 0.95, { c: '#457b9d', layer: 8, mut: 'move', dx: -46, dy: 8, r: 36, label: 'the ice sled' }));
  // Boats frozen at the jetty.
  els.push(el('boat', 108, 468, 0.85, { c: '#bc4749', c2: '#fdf6e3', layer: 7, seed: 51, mut: 'recolor2', alt: '#ffd166', r: 40, label: 'the red boat sail' }));
  els.push(el('boat', 520, 462, 0.78, { c: '#457b9d', c2: '#f4f1de', layer: 7, seed: 57, flip: -1, mut: 'flip', r: 38, label: 'the blue boat' }));
  els.push(el('lantern', 240, 438, 0.9, { c: '#ffd166', layer: 8, mut: 'recolor', alt: '#f4a6c0', r: 30, label: 'the ice lantern' }));
  els.push(el('lantern', 366, 432, 0.85, { c: '#f4845f', layer: 8, mut: 'remove', r: 28, label: 'the second lantern' }));
  els.push(el('fox', 452, 486, 0.85, { c: '#f4845f', c2: '#fdf6e3', layer: 8, flip: -1, mut: 'flip', r: 32, label: 'the arctic fox' }));
  els.push(el('owl', 76, 300, 0.85, { c: '#8d6e63', c2: '#fdf6e3', layer: 6, mut: 'remove', r: 30, label: 'the snowy owl' }));
  els.push(el('gift', 330, 478, 0.8, { c: '#2a9d8f', c2: '#ffd166', layer: 8, mut: 'add', addOnly: true, r: 28, label: 'the left-behind gift' }));
  els.push(el('stringLights', 300, 262, 1.1, { c: '#ffd166', c2: '#7fe7dc', layer: 4, seed: 18, pat: 0, mut: 'pattern', r: 42, label: 'the jetty lights' }));
  els.push(...scatter(rng, 36, 8, 592, 10, 480).map(([x, y], i) =>
    el('snowflake', x, y, rngRange(rng, 0.5, 1.05), { c: '#ffffff', layer: 9, seed: i * 5 })));
  els.push(...scatter(rng, 18, 16, 584, 430, 492).map(([x, y], i) =>
    el('wave', x, y, rngRange(rng, 0.6, 1.1), { c: '#a8dadc', layer: 4, seed: i + 30 })));
  return { sky: ['#0b1026', '#14213d', '#1d3557'], ground: { y: 396, c: '#dcecf7', c2: '#b8d4ea' }, els };
}

const BUILDERS = {
  harbor: buildHarbor, forest: buildForest, bakery: buildBakery,
  observatory: buildObservatory, pond: buildPond, market: buildMarket,
  oasis: buildOasis, aurora: buildAurora,
};

// Build one level: identical base painting, then mutate `diffCount`
// well-spaced candidates in the right panel only.
export function buildLevel(level) {
  const rng = makeRng(level.seed);
  const scene = BUILDERS[level.id](rng);
  const { left, right, diffs } = applyDifferences(scene.els, level.diffs, level.seed * 7 + 13);
  return { level, sky: scene.sky, ground: scene.ground, pond: scene.pond || null, left, right, diffs };
}

export function applyDifferences(elements, count, seed) {
  const rng = makeRng(seed);
  const candidates = elements.filter((e) => e.mut);
  // Shuffle, then prefer a mix of mutation kinds and wide spacing.
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const chosen = [];
  const usedKinds = new Set();
  for (const pass of [0, 1, 2]) {
    for (const cand of candidates) {
      if (chosen.length >= count || chosen.includes(cand)) continue;
      if (pass === 0 && usedKinds.has(cand.mut)) continue;
      const minGap = pass === 2 ? 58 : 86;
      if (chosen.some((c) => Math.hypot(c.x - cand.x, c.y - cand.y) < minGap)) continue;
      chosen.push(cand); usedKinds.add(cand.mut);
    }
  }
  const chosenSet = new Set(chosen);
  const left = [], right = [], diffs = [];
  for (const e of elements) {
    const isDiff = chosenSet.has(e);
    if (e.addOnly && !isDiff) continue; // spare "added" props stay hidden
    if (!e.addOnly) left.push({ ...e });
    if (!isDiff) { if (!e.addOnly) right.push({ ...e }); continue; }
    const mutated = mutateElement(e);
    if (mutated) right.push(mutated);
    diffs.push(makeDiff(e, diffs.length));
  }
  const byLayer = (a, b) => a.layer - b.layer || a.y - b.y;
  left.sort(byLayer); right.sort(byLayer);
  return { left, right, diffs };
}

// The right-panel version of a chosen element (null when it vanishes).
export function mutateElement(e) {
  if (e.mut === 'remove') return null;
  const m = { ...e };
  if (e.mut === 'recolor') m.c = e.alt;
  else if (e.mut === 'recolor2') m.c2 = e.alt;
  else if (e.mut === 'move') { m.x += e.dx; m.y += e.dy; }
  else if (e.mut === 'resize') m.s = e.s * e.alt;
  else if (e.mut === 'flip') m.flip = -e.flip;
  else if (e.mut === 'pattern') m.pat = e.pat ? 0 : 1;
  return m;
}

function makeDiff(e, id) {
  const pts = [{ x: e.x, y: e.y }];
  if (e.mut === 'move') pts.push({ x: e.x + e.dx, y: e.y + e.dy });
  return { id, x: e.x, y: e.y, pts, r: Math.max(30, e.r), label: e.label, mut: e.mut, found: false, foundAt: 0 };
}

export { rngInt };
