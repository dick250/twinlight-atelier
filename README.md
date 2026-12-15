# Twinlight Atelier

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/dick250/twinlight-atelier/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/dick250/twinlight-atelier/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Eight paintings hang in the atelier, and every one of them has a twin.
The twin looks identical — until you study it. A sail changed colour,
a buoy vanished, the owl turned its head, the awning lost its stripes.
Ring every quiet lie before the light runs out.

## The paintings

1. **Harbor Dawn** — 5 differences among boats, buoys and shore houses
2. **Forest Camp** — 6 differences around the campfire
3. **Bakery Street** — 7 differences in the morning rush
4. **Observatory Hill** — 8 differences under the stars
5. **Garden Pond** — 9 differences on still water
6. **Winter Market** — 10 differences in the snow
7. **Desert Oasis** — 11 differences around the caravan pool
8. **Aurora Fjord** — 12 differences under the northern lights

Differences are recolours, removals, additions, moves, resizes, flips
and pattern changes, hidden among dozens of similar elements. Every
scene is painted procedurally on canvas — no images, no fonts, no
network requests — and each composition is seeded, so a level is the
same fair picture on every visit.

## How to play

- **Click either painting** where the two disagree. A gold ring and a
  burst of sparkles mark the find on both panels; the big counter
  counts down what is left.
- **Wrong click** costs seconds and resets your combo. Finds in a row
  build a combo worth bonus points.
- **Magnifying lens (L)** — hover either painting and a brass-rimmed
  lens shows that patch at 1.9x, rings and all.
- **Hint (H)** — a shrinking ring closes in on one hiding difference,
  for 150 points.
- **Three difficulties** — Relaxed (more time, five hints), Normal,
  and Expert (less time, one hint, double points, −10s mistakes).
- **Daily Twin** — one fresh painting a day, seeded by the date, so
  everyone who visits today hunts the same twin.
- **Pause (P / Esc)**, **restart (R)**, **mute (M)**.
- Keyboard play is real: **arrows / WASD** move a reticle,
  **Tab** switches panel, **Enter / Space** marks.
- Finish with time to spare for up to three stars and an S/A/B/C
  grade with accuracy; progress, stars, best scores and your
  difficulty are saved in `localStorage`.
- All sound effects are synthesised live with WebAudio.

## Run it

Serve the `game/` folder statically, or simply open
`game/index.html` in a desktop browser:

```sh
python3 -m http.server --directory game
# then visit http://localhost:8000
```

Build the make.fun dossier (Node 22+, standard library only):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json`.

Deterministic screenshot states are available at `?shot=1` … `?shot=4`
(fixed level, rings, clock and score) for reproducible captures.

## Layout

- `game/index.html` — the stage shell
- `game/src/config.js` — geometry, level table, scoring, seeded RNG
- `game/src/scenes.js` — the eight procedural paintings and difference picking
- `game/src/render.js` — canvas painters for every element kind
- `game/src/main.js` — game state, screens, HUD, effects
- `game/src/input.js` — pointer/keyboard plumbing and canvas buttons
- `game/src/audio.js` — original WebAudio sound effects
- `game/src/shots.js` — deterministic screenshot presets
- `main.ts` — dossier builder; `vendor/makefun-game.ts` is the make.fun kit

MIT licensed — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=11h4eb64&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
