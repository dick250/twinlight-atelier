// Twinlight Atelier — game state, screens, HUD and effects.
// Two near-identical paintings hang side by side; ring every place
// where the twin quietly disagrees with the original, against the clock.
import {
  STAGE_W, STAGE_H, PANEL_W, PANEL_H, PANEL_Y, PANEL_LEFT_X, PANEL_RIGHT_X,
  LEVELS, DIFFICULTIES, SAVE_KEY, INK, PAPER, GOLD, GOLD_DEEP, TEAL, ROSE, CREAM_TEXT,
  HIT_RADIUS_MIN, WRONG_TIME_PENALTY, HINTS_PER_LEVEL, HINT_SCORE_COST,
  HINT_PULSE_SECONDS, BASE_FIND_SCORE, COMBO_STEP_SCORE, TIME_BONUS_PER_SECOND,
  clamp, easeOutBack, easeOutCubic,
} from './config.js';
import { buildLevel } from './scenes.js';
import { paintScene } from './render.js';
import { ButtonLayer, bindInput } from './input.js';
import { readShotPreset } from './shots.js';
import * as sfx from './audio.js';

const DISPLAY_FONT = 'Georgia, "Times New Roman", serif';
const UI_FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const buttons = new ButtonLayer();
const shot = readShotPreset(window.location.search);

const game = {
  screen: 'title',            // title | play | complete | over | win
  paused: false,
  levelIndex: 0,
  built: null,                // { left, right, diffs, sky, ground, pond }
  timeLeft: 0, timeTotal: 1,
  score: 0, totalScore: 0, combo: 0, bestCombo: 0, wrongs: 0,
  hintsLeft: HINTS_PER_LEVEL, hint: null, // { diffId, startedAt }
  message: '', messageUntil: 0,
  particles: [], popups: [], wrongMarks: [],
  shakeUntil: 0, lastTickSecond: -1,
  reticle: { panel: 1, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  mouse: null, lensOn: true, daily: false,
  save: loadSave(),
  startedAt: performance.now(),
  completeInfo: null,
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { unlocked: 1, stars: {}, best: {}, difficulty: 'normal', dailyDone: '', ...JSON.parse(raw) };
  } catch (err) { /* private mode etc. — play without saving */ }
  return { unlocked: 1, stars: {}, best: {}, difficulty: 'normal', dailyDone: '' };
}
function persistSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(game.save)); } catch (err) { /* ignore */ }
}
function nowSeconds() {
  if (shot) return shot.frozenAt;
  return (performance.now() - game.startedAt) / 1000;
}

// ------------------------------------------------------------ level flow
function difficulty() {
  return DIFFICULTIES.find((d) => d.id === game.save.difficulty) || DIFFICULTIES[1];
}
export function startLevel(index, overrideLevel = null) {
  game.levelIndex = clamp(index, 0, LEVELS.length - 1);
  const level = overrideLevel || LEVELS[game.levelIndex];
  const diff = difficulty();
  game.daily = !!overrideLevel;
  game.built = buildLevel(level);
  game.built.level = level;
  game.timeLeft = Math.round(level.seconds * diff.timeMul);
  game.timeTotal = game.timeLeft;
  game.score = 0; game.combo = 0; game.bestCombo = 0; game.wrongs = 0; game.clicks = 0;
  game.hintsLeft = diff.hints; game.hint = null;
  game.particles = []; game.popups = []; game.wrongMarks = [];
  game.paused = false; game.screen = 'play'; game.lastTickSecond = -1;
  game.reticle = { panel: 1, x: PANEL_W / 2, y: PANEL_H / 2, visible: false };
  say(`${level.name} (${diff.name}) — ${level.diffs} differences are hiding. Click either painting!`, 4);
}
// One fresh painting a day: the date seeds both the scene choice and
// the composition, so everyone who visits today hunts the same twin.
export function startDaily() {
  const now = new Date();
  const stamp = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  let seed = 0;
  for (const ch of stamp) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const base = LEVELS[seed % LEVELS.length];
  const level = {
    ...base, id: 'daily', name: `Daily Twin · ${base.name}`,
    sub: `Daily challenge · ${stamp}`, diffs: 8, seconds: 180, seed: seed % 90000 + 1000,
  };
  startLevel(LEVELS.indexOf(base), level);
}
function remainingCount() { return game.built.diffs.filter((d) => !d.found).length; }
function say(text, seconds = 2.6) { game.message = text; game.messageUntil = nowSeconds() + seconds; }

function completeLevel() {
  const timeBonus = Math.round(game.timeLeft) * TIME_BONUS_PER_SECOND;
  game.score += timeBonus;
  game.totalScore += game.score;
  const frac = game.timeLeft / game.timeTotal;
  const stars = frac > 0.32 && game.wrongs <= 2 ? 3 : frac > 0.14 ? 2 : 1;
  const id = LEVELS[game.levelIndex].id;
  if (game.daily) {
    const now = new Date();
    game.save.dailyDone = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    game.save.best.daily = Math.max(game.save.best.daily || 0, game.score);
  } else {
    game.save.stars[id] = Math.max(game.save.stars[id] || 0, stars);
    game.save.best[id] = Math.max(game.save.best[id] || 0, game.score);
    game.save.unlocked = Math.max(game.save.unlocked, Math.min(LEVELS.length, game.levelIndex + 2));
  }
  persistSave();
  const accuracy = game.clicks ? Math.round(((game.clicks - game.wrongs) / game.clicks) * 100) : 100;
  const grade = stars === 3 && game.wrongs === 0 ? 'S' : stars === 3 ? 'A' : stars === 2 ? 'B' : 'C';
  game.completeInfo = { stars, timeBonus, timeLeft: Math.ceil(game.timeLeft), accuracy, grade };
  game.screen = !game.daily && game.levelIndex === LEVELS.length - 1 ? 'win' : 'complete';
  if (game.screen === 'win') sfx.playWin(); else sfx.playLevelComplete();
  burstConfetti();
}
function gameOver() {
  game.screen = 'over';
  sfx.playGameOver();
}

// ------------------------------------------------------------ actions
export function markAt(panel, x, y) {
  if (game.screen !== 'play' || game.paused) return;
  sfx.ensureAudio();
  const diffs = game.built.diffs;
  let nearest = null, nearestDist = Infinity;
  for (const d of diffs) {
    for (const p of d.pts) {
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist < nearestDist) { nearestDist = dist; nearest = d; }
    }
  }
  const hitR = nearest ? Math.max(HIT_RADIUS_MIN, nearest.r) : HIT_RADIUS_MIN;
  if (nearest && nearestDist <= hitR) {
    if (nearest.found) { say('Already ringed — keep hunting!', 1.6); sfx.playClick(); return; }
    findDifference(nearest);
    return;
  }
  // Wrong guess: time penalty, combo reset, red X where they clicked.
  game.wrongs += 1; game.clicks += 1;
  game.combo = 0;
  const penalty = difficulty().wrongPenalty;
  game.timeLeft = Math.max(0, game.timeLeft - penalty);
  game.shakeUntil = nowSeconds() + 0.32;
  game.wrongMarks.push({ panel, x, y, at: nowSeconds() });
  say(`Not there! −${penalty}s`, 1.8);
  sfx.playWrong();
  if (game.timeLeft <= 0) gameOver();
}
function findDifference(diff) {
  diff.found = true;
  diff.foundAt = nowSeconds();
  game.combo += 1; game.clicks += 1;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  const gained = (BASE_FIND_SCORE + (game.combo - 1) * COMBO_STEP_SCORE) * difficulty().scoreMul;
  game.score += gained;
  if (game.hint && game.hint.diffId === diff.id) game.hint = null;
  for (const panel of [0, 1]) {
    const p = panel === 0 ? diff.pts[0] : diff.pts[diff.pts.length - 1];
    spawnSparkles(panel, p.x, p.y);
  }
  const right = diff.pts[diff.pts.length - 1];
  game.popups.push({ panel: 1, x: right.x, y: right.y - diff.r - 8, text: `+${gained}`, at: nowSeconds(), colour: GOLD });
  const left = remainingCount();
  say(left > 0 ? `Found ${diff.label}! ${left} to go.` : `Found ${diff.label} — that's all of them!`, 2.6);
  sfx.playFind(game.combo - 1);
  if (left === 0) completeLevel();
}
export function useHint() {
  if (game.screen !== 'play' || game.paused) return;
  sfx.ensureAudio();
  const open = game.built.diffs.filter((d) => !d.found);
  if (!open.length) return;
  if (game.hintsLeft <= 0) { say('No hints left — trust your eyes!', 2); sfx.playWrong(); return; }
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - HINT_SCORE_COST);
  const target = open[Math.floor(Math.random() * open.length)];
  game.hint = { diffId: target.id, startedAt: nowSeconds() };
  say(`Hint: watch the shrinking ring… (−${HINT_SCORE_COST})`, 2.4);
  sfx.playHint();
}
function togglePause() {
  if (game.screen !== 'play') return;
  game.paused = !game.paused;
  sfx.playClick();
}
function toggleMute() {
  sfx.ensureAudio();
  sfx.setMuted(!sfx.isMuted());
  say(sfx.isMuted() ? 'Sound off (M)' : 'Sound on (M)', 1.4);
}

// ------------------------------------------------------------ effects
function spawnSparkles(panel, x, y) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 46 + Math.random() * 105;
    game.particles.push({
      panel, x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 34,
      at: nowSeconds(), life: 0.75 + Math.random() * 0.4,
      size: 2.4 + Math.random() * 3.6,
      colour: ['#ffd166', '#fdf6e3', '#7fe7dc', '#f4a6c0'][i % 4],
    });
  }
}
function burstConfetti() {
  for (let i = 0; i < 130; i++) {
    game.particles.push({
      panel: i % 2, x: Math.random() * PANEL_W, y: -12 - Math.random() * 130,
      vx: (Math.random() - 0.5) * 46, vy: 66 + Math.random() * 95,
      at: nowSeconds(), life: 2.4 + Math.random() * 1.2,
      size: 3 + Math.random() * 4.5,
      colour: ['#ffd166', '#e4572e', '#2a9d8f', '#f4a6c0', '#a8dadc'][i % 5],
      confetti: true,
    });
  }
}

// ------------------------------------------------------------ drawing helpers
function text(str, x, y, size, colour, align = 'left', font = UI_FONT, weight = 700) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = colour; ctx.fillText(str, x, y);
}
function rrectPath(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function drawButton(id, x, y, w, h, label, onClick, opts = {}) {
  const hover = buttons.add(id, x, y, w, h, onClick, opts);
  const fill = opts.disabled ? '#4a4e69' : opts.primary ? (hover ? '#ffc65c' : GOLD) : hover ? '#3d4468' : '#2b3153';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = hover && !opts.disabled ? 14 : 7; ctx.shadowOffsetY = 3;
  rrectPath(x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  rrectPath(x, y, w, h, h / 2);
  ctx.strokeStyle = opts.primary ? GOLD_DEEP : 'rgba(246,236,217,0.4)';
  ctx.lineWidth = 1.6; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19,
    opts.disabled ? '#9aa0b8' : opts.primary ? INK : CREAM_TEXT, 'center');
  return hover;
}
function drawStageBackdrop(t) {
  const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  g.addColorStop(0, '#232946'); g.addColorStop(0.6, '#1d2438'); g.addColorStop(1, '#141a2e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.save(); ctx.globalAlpha = 0.5;
  for (let i = 0; i < 70; i++) {
    const x = ((i * 173) % STAGE_W) + Math.sin(t * 0.4 + i) * 2;
    const y = (i * 97) % STAGE_H;
    ctx.fillStyle = i % 5 ? '#3d4468' : '#f2b544';
    ctx.beginPath(); ctx.arc(x, y, i % 5 ? 1.6 : 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(242,181,68,0.5)'; ctx.lineWidth = 2;
  ctx.strokeRect(9, 9, STAGE_W - 18, STAGE_H - 18);
}

// One framed painting with its found-rings, hint pulse and marks.
function drawPanel(panel, px, t, scale = 1, interactive = true) {
  const built = game.built;
  const w = PANEL_W * scale, h = PANEL_H * scale;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  rrectPath(px - 6, PANEL_Y - 6, w + 12, h + 12, 16);
  ctx.fillStyle = '#0f1426'; ctx.fill();
  ctx.restore();
  rrectPath(px - 6, PANEL_Y - 6, w + 12, h + 12, 16);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  ctx.save();
  rrectPath(px, PANEL_Y, w, h, 11); ctx.clip();
  ctx.translate(px, PANEL_Y); ctx.scale(scale, scale);
  paintScene(ctx, built, panel === 0 ? built.left : built.right, t);
  if (interactive) {
    drawHintPulse(panel, t);
    for (const d of built.diffs) if (d.found) drawFoundRing(panel, d, t);
    drawWrongMarks(panel, t);
    drawParticles(panel, t);
    drawPopups(panel, t);
    if (game.reticle.visible && game.reticle.panel === panel && game.screen === 'play') drawReticle(t);
  }
  ctx.restore();
  // Corner tag: ORIGINAL / TWIN.
  const tag = panel === 0 ? 'ORIGINAL' : 'THE TWIN';
  ctx.font = `800 ${Math.round(15 * Math.max(scale, 0.72))}px ${UI_FONT}`;
  const tw = ctx.measureText(tag).width + 26;
  rrectPath(px + 12, PANEL_Y + 12, tw, 30, 15);
  ctx.fillStyle = panel === 0 ? 'rgba(29,36,56,0.88)' : 'rgba(196,127,29,0.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(253,246,227,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(tag, px + 12 + tw / 2, PANEL_Y + 28, Math.round(15 * Math.max(scale, 0.72)), CREAM_TEXT, 'center', UI_FONT, 800);
}
function ringPoint(panel, diff) { return panel === 0 ? diff.pts[0] : diff.pts[diff.pts.length - 1]; }
function drawFoundRing(panel, diff, t) {
  const p = ringPoint(panel, diff);
  const age = clamp((t - diff.foundAt) / 0.45, 0, 1);
  const r = Math.max(30, diff.r) * (0.55 + 0.45 * easeOutBack(age));
  const pulse = 1 + Math.sin(t * 3 + diff.id) * 0.02;
  ctx.save();
  ctx.shadowColor = 'rgba(242,181,68,0.9)'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 7; ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse - 6, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  // Check badge at the ring's shoulder.
  const bx = p.x + r * 0.72, by = p.y - r * 0.72;
  ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
  ctx.fillStyle = TEAL; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx - 6, by + 0.5); ctx.lineTo(bx - 1.8, by + 4.8); ctx.lineTo(bx + 6.4, by - 4.6);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}
function drawHintPulse(panel, t) {
  if (!game.hint) return;
  const diff = game.built.diffs.find((d) => d.id === game.hint.diffId);
  if (!diff || diff.found) return;
  const age = t - game.hint.startedAt;
  if (age > HINT_PULSE_SECONDS) { if (!shot) game.hint = null; return; }
  const p = ringPoint(panel, diff);
  const frac = shot ? 0.45 : age / HINT_PULSE_SECONDS;
  const r = 118 - frac * 74 + Math.sin(t * 9) * 4;
  ctx.save();
  ctx.setLineDash([12, 9]); ctx.lineDashOffset = -t * 46;
  ctx.shadowColor = 'rgba(127,231,220,0.95)'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#7fe7dc'; ctx.lineWidth = 6; ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(30, diff.r), 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.restore();
}
function drawWrongMarks(panel, t) {
  game.wrongMarks = game.wrongMarks.filter((m) => t - m.at < 0.85);
  for (const m of game.wrongMarks) {
    if (m.panel !== panel) continue;
    const age = (t - m.at) / 0.85;
    ctx.save(); ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = ROSE; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const s = 17 * (0.7 + 0.3 * easeOutCubic(clamp(age * 2.4, 0, 1)));
    ctx.beginPath();
    ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s);
    ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s);
    ctx.stroke(); ctx.restore();
  }
}
function drawParticles(panel, t) {
  game.particles = game.particles.filter((p) => t - p.at < p.life);
  for (const p of game.particles) {
    if (p.panel !== panel) continue;
    const age = t - p.at;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + (p.confetti ? 26 : 118) * age * age;
    ctx.save(); ctx.globalAlpha = clamp(1 - age / p.life, 0, 1);
    if (p.confetti) {
      ctx.translate(x, y); ctx.rotate(age * 6 + p.x);
      ctx.fillStyle = p.colour; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.translate(x, y); ctx.rotate(age * 5);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.7); ctx.lineTo(p.size * 0.55, 0); ctx.lineTo(0, p.size * 1.7); ctx.lineTo(-p.size * 0.55, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
function drawPopups(panel, t) {
  game.popups = game.popups.filter((p) => t - p.at < 1.25);
  for (const p of game.popups) {
    if (p.panel !== panel) continue;
    const age = t - p.at;
    ctx.save(); ctx.globalAlpha = clamp(1.25 - age, 0, 1);
    ctx.font = `900 34px ${UI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(29,36,56,0.85)';
    const y = p.y - easeOutCubic(clamp(age, 0, 1)) * 44;
    ctx.strokeText(p.text, p.x, y);
    ctx.fillStyle = p.colour; ctx.fillText(p.text, p.x, y);
    ctx.restore();
  }
}
function drawReticle(t) {
  const { x, y } = game.reticle;
  ctx.save();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 6;
  ctx.beginPath(); ctx.arc(x, y, 19 + Math.sin(t * 5) * 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = GOLD;
  [[-30, 0, -11, 0], [11, 0, 30, 0], [0, -30, 0, -11], [0, 11, 0, 30]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath(); ctx.moveTo(x + x1, y + y1); ctx.lineTo(x + x2, y + y2); ctx.stroke();
  });
  ctx.restore();
}

// ------------------------------------------------------------ HUD
function drawHud(t) {
  const level = (game.built && game.built.level) || LEVELS[game.levelIndex];
  const left = remainingCount();
  const found = game.built.diffs.length - left;
  // Left: level identity.
  text('TWINLIGHT ATELIER', 30, 34, 17, GOLD, 'left', UI_FONT, 800);
  text(`${level.name}`, 30, 66, 31, CREAM_TEXT, 'left', DISPLAY_FONT, 700);
  text(`${level.sub} · ${difficulty().name}`, 30, 90, 15, '#b8bdd6', 'left', UI_FONT, 600);
  // Centre: the big remaining counter + pips. This is the number
  // the whole game revolves around, so it shouts.
  const cx = STAGE_W / 2;
  rrectPath(cx - 168, 10, 336, 86, 20);
  ctx.fillStyle = 'rgba(15,20,38,0.82)'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  text(`${left}`, cx - 58, 44, 58, left <= 2 ? ROSE : GOLD, 'center', UI_FONT, 900);
  text('LEFT', cx + 44, 34, 27, CREAM_TEXT, 'left', UI_FONT, 900);
  text(`${found} of ${game.built.diffs.length} ringed`, cx + 44, 60, 16, '#b8bdd6', 'left', UI_FONT, 700);
  const total = game.built.diffs.length;
  for (let i = 0; i < total; i++) {
    const px = cx - ((total - 1) * 24) / 2 + i * 24;
    ctx.beginPath(); ctx.arc(px, 82, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = i < found ? TEAL : 'rgba(246,236,217,0.22)'; ctx.fill();
    ctx.strokeStyle = i < found ? '#ffffff' : 'rgba(246,236,217,0.55)'; ctx.lineWidth = 1.8; ctx.stroke();
    if (i < found) text('✓', px, 83, 10, '#ffffff', 'center', UI_FONT, 900);
  }
  // Right: score, combo, clock digits.
  text('SCORE', 1052, 30, 14, '#b8bdd6', 'right', UI_FONT, 800);
  text(`${game.score}`, 1052, 58, 34, CREAM_TEXT, 'right', UI_FONT, 900);
  if (game.combo >= 2) text(`COMBO ×${game.combo}`, 1052, 86, 17, GOLD, 'right', UI_FONT, 900);
  const secs = Math.max(0, Math.ceil(game.timeLeft));
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  text(`${mm}:${ss}`, 1236, 58, 40, secs <= 20 ? ROSE : CREAM_TEXT, 'right', UI_FONT, 900);
  text('TIME', 1236, 28, 14, '#b8bdd6', 'right', UI_FONT, 800);
  // Timer bar across the top of the panels; reddens as it drains.
  const frac = clamp(game.timeLeft / game.timeTotal, 0, 1);
  rrectPath(24, 100, STAGE_W - 48, 8, 4);
  ctx.fillStyle = 'rgba(246,236,217,0.18)'; ctx.fill();
  if (frac > 0) {
    const grad = ctx.createLinearGradient(24, 0, STAGE_W - 24, 0);
    if (frac < 0.18) { grad.addColorStop(0, '#e4572e'); grad.addColorStop(1, '#f4845f'); }
    else if (frac < 0.4) { grad.addColorStop(0, '#f2b544'); grad.addColorStop(1, '#ffd166'); }
    else { grad.addColorStop(0, '#2a9d8f'); grad.addColorStop(1, '#7fe7dc'); }
    rrectPath(24, 100, (STAGE_W - 48) * frac, 8, 4);
    ctx.fillStyle = grad; ctx.fill();
  }
  void t;
}
function drawBottomBar(t) {
  const y = 622;
  const msg = t < game.messageUntil ? game.message : 'Click a difference in either painting · H hint · L lens · P pause · R restart';
  text(msg, 30, y + 24, 19, t < game.messageUntil ? PAPER : '#9aa0b8', 'left', UI_FONT, 600);
  text(`Wrong click −${difficulty().wrongPenalty}s · hover a painting to magnify`, 30, y + 56, 15, '#7c82a0', 'left', UI_FONT, 600);
  drawButton('lens', 700, y + 2, 118, 46, game.lensOn ? '⌕ Lens on' : '⌕ Lens off',
    () => { game.lensOn = !game.lensOn; sfx.playClick(); }, { size: 16 });
  drawButton('hint', 830, y + 2, 196, 46,
    `Hint (${game.hintsLeft}) · H`, useHint, { primary: game.hintsLeft > 0, disabled: game.hintsLeft <= 0, size: 20 });
  drawButton('pause', 1040, y + 2, 96, 46, game.paused ? '▶ Resume' : '❚❚ Pause', togglePause, { size: 17 });
  drawButton('menu', 1150, y + 2, 100, 46, '☰ Menu', () => { game.screen = 'title'; sfx.playClick(); }, { size: 17 });
  drawButton('mute', 1150, y + 54, 100, 32, sfx.isMuted() ? 'Sound: off' : 'Sound: on', toggleMute, { size: 14 });
  drawButton('restart', 1040, y + 54, 96, 32, '↻ Restart', () => startLevel(game.levelIndex), { size: 14 });
}

// ------------------------------------------------------------ screens
// Magnifying lens: hover either painting and a brass-rimmed circle
// shows that patch at 1.9x. It repaints the scene clipped to the
// circle, so rings and hint pulses magnify too.
function drawLens(t) {
  if (!game.lensOn || !game.mouse || game.paused) return;
  const hit = panelAt(game.mouse);
  if (!hit) return;
  const R = 104, ZOOM = 1.9;
  const cx = game.mouse.x, cy = game.mouse.y;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = '#0f1426'; ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy); ctx.scale(ZOOM, ZOOM); ctx.translate(-hit.x, -hit.y);
  paintScene(ctx, game.built, hit.panel === 0 ? game.built.left : game.built.right, t);
  drawHintPulse(hit.panel, t);
  for (const d of game.built.diffs) if (d.found) drawFoundRing(hit.panel, d, t);
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R - 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(253,246,227,0.75)'; ctx.lineWidth = 2; ctx.stroke();
  // Handle + crosshair so it reads as a tool, not a bubble.
  const hx = cx + R * 0.72, hy = cy + R * 0.72;
  ctx.strokeStyle = GOLD_DEEP; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 34, hy + 34); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy); ctx.lineTo(cx - 4, cy);
  ctx.moveTo(cx + 4, cy); ctx.lineTo(cx + 13, cy);
  ctx.moveTo(cx, cy - 13); ctx.lineTo(cx, cy - 4);
  ctx.moveTo(cx, cy + 4); ctx.lineTo(cx, cy + 13);
  ctx.stroke();
}
function drawPlayScreen(t) {
  const shake = t < game.shakeUntil ? Math.sin(t * 90) * 5 * (game.shakeUntil - t) * 3 : 0;
  ctx.save(); ctx.translate(shake, 0);
  drawPanel(0, PANEL_LEFT_X, t);
  drawPanel(1, PANEL_RIGHT_X, t);
  ctx.restore();
  drawHud(t);
  drawBottomBar(t);
  drawLens(t);
  if (game.paused) drawOverlayCard(t, 'Paused', 'The paintings wait for you.', [
    { label: '▶ Resume', primary: true, fn: togglePause },
    { label: '↻ Restart level', fn: () => startLevel(game.levelIndex) },
    { label: '☰ Level menu', fn: () => { game.screen = 'title'; game.paused = false; } },
  ]);
}
function drawOverlayCard(t, title, subtitle, actions, extra) {
  ctx.fillStyle = 'rgba(13,17,34,0.72)'; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const w = 560, h = extra ? 470 : 360, x = (STAGE_W - w) / 2, y = (STAGE_H - h) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
  rrectPath(x, y, w, h, 26); ctx.fillStyle = '#232946'; ctx.fill();
  ctx.restore();
  rrectPath(x, y, w, h, 26); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; ctx.stroke();
  text(title, STAGE_W / 2, y + 62, 46, CREAM_TEXT, 'center', DISPLAY_FONT, 700);
  text(subtitle, STAGE_W / 2, y + 104, 19, '#b8bdd6', 'center', UI_FONT, 600);
  let cy = y + 138;
  if (extra) cy = extra(x, cy, w, t);
  actions.forEach((a, i) => {
    drawButton(`overlay-${i}`, STAGE_W / 2 - 150, cy + i * 66, 300, 54, a.label, a.fn, { primary: !!a.primary, size: 20 });
  });
}
function drawStars(cx, cy, earned, scale = 1) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 62 * scale;
    ctx.save(); ctx.translate(x, cy); ctx.scale(scale, scale);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 11 : 26, a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = i < earned ? GOLD : 'rgba(246,236,217,0.16)'; ctx.fill();
    ctx.strokeStyle = i < earned ? GOLD_DEEP : 'rgba(246,236,217,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
}
function drawCompleteScreen(t) {
  drawPanel(0, PANEL_LEFT_X, t);
  drawPanel(1, PANEL_RIGHT_X, t);
  drawHud(t);
  const info = game.completeInfo || { stars: 1, timeBonus: 0, timeLeft: 0 };
  const isWin = game.screen === 'win';
  drawOverlayCard(t,
    isWin ? 'Gallery Complete!' : 'Painting Restored!',
    isWin ? `Every twin unmasked. Total score ${game.totalScore}.`
      : `${game.built.level.name} — all ${game.built.diffs.length} differences ringed.`,
    isWin ? [
      { label: '↻ Play again from Level 1', primary: true, fn: () => { game.totalScore = 0; startLevel(0); } },
      { label: '☰ Level menu', fn: () => { game.screen = 'title'; } },
    ] : game.daily ? [
      { label: '☀ Replay today\'s Daily Twin', primary: true, fn: () => startDaily() },
      { label: '☰ Level menu', fn: () => { game.screen = 'title'; } },
    ] : [
      { label: `▶ Next: ${LEVELS[game.levelIndex + 1].name}`, primary: true, fn: () => startLevel(game.levelIndex + 1) },
      { label: '↻ Replay for more stars', fn: () => startLevel(game.levelIndex) },
      { label: '☰ Level menu', fn: () => { game.screen = 'title'; } },
    ],
    (x, cy, w) => {
      drawStars(STAGE_W / 2 - 56, cy + 30, info.stars, 1.15);
      text(info.grade || 'C', STAGE_W / 2 + 128, cy + 30, 54, GOLD, 'center', DISPLAY_FONT, 900);
      text('GRADE', STAGE_W / 2 + 128, cy + 64, 12, '#b8bdd6', 'center', UI_FONT, 800);
      text(`Time left ${info.timeLeft}s  ·  time bonus +${info.timeBonus}  ·  accuracy ${info.accuracy ?? 100}%`, STAGE_W / 2, cy + 92, 19, PAPER, 'center', UI_FONT, 700);
      text(`Level score ${game.score}   ·   best combo ×${game.bestCombo}   ·   wrong clicks ${game.wrongs}   ·   ${difficulty().name}`,
        STAGE_W / 2, cy + 118, 17, '#b8bdd6', 'center', UI_FONT, 600);
      return cy + 142;
    });
}
function drawOverScreen(t) {
  drawPanel(0, PANEL_LEFT_X, t);
  drawPanel(1, PANEL_RIGHT_X, t);
  drawHud(t);
  const left = remainingCount();
  drawOverlayCard(t, 'Time Up!', `${left} difference${left === 1 ? '' : 's'} stayed hidden in ${LEVELS[game.levelIndex].name}.`,
    [
      { label: '↻ Try again', primary: true, fn: () => startLevel(game.levelIndex) },
      { label: '☰ Level menu', fn: () => { game.screen = 'title'; } },
    ],
    (x, cy) => {
      text('Still hiding: ' + game.built.diffs.filter((d) => !d.found).map((d) => d.label).join(', '),
        STAGE_W / 2, cy + 26, 16, '#f4a6c0', 'center', UI_FONT, 600);
      return cy + 58;
    });
}
function drawTitleScreen(t) {
  text('TWINLIGHT ATELIER', STAGE_W / 2, 50, 54, CREAM_TEXT, 'center', DISPLAY_FONT, 700);
  text('Eight paintings. Each twin hides a handful of quiet lies. Ring them all before the light runs out.',
    STAGE_W / 2, 88, 19, '#b8bdd6', 'center', UI_FONT, 600);
  // Live preview: the harbor pair with three rings already placed.
  const savedY = PANEL_Y;
  drawPreviewPanels(t);
  void savedY;
  // Level gallery cards: two rows of four.
  LEVELS.forEach((level, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 66 + col * 292, y = 448 + row * 104, w = 276, h = 94;
    const locked = i + 1 > game.save.unlocked && !shot;
    const hover = buttons.add(`level-${i}`, x, y, w, h, () => { sfx.ensureAudio(); sfx.playClick(); startLevel(i); }, { disabled: locked });
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = hover ? 18 : 9; ctx.shadowOffsetY = 4;
    rrectPath(x, y, w, h, 18); ctx.fillStyle = locked ? '#1a1f38' : hover ? '#323a63' : '#272e52'; ctx.fill();
    ctx.restore();
    rrectPath(x, y, w, h, 18);
    ctx.strokeStyle = locked ? 'rgba(246,236,217,0.18)' : GOLD; ctx.lineWidth = hover ? 3 : 1.8; ctx.stroke();
    text(`LEVEL ${i + 1}`, x + 18, y + 22, 13, GOLD, 'left', UI_FONT, 800);
    drawStars(x + w - 52, y + 22, locked ? 0 : (game.save.stars[level.id] || 0), 0.42);
    text(level.name, x + 18, y + 50, 22, locked ? '#7c82a0' : CREAM_TEXT, 'left', DISPLAY_FONT, 700);
    if (locked) {
      text('🔒 locked — clear the painting before it', x + 18, y + 76, 14.5, '#7c82a0', 'left', UI_FONT, 600);
    } else {
      const secs = Math.round(level.seconds * difficulty().timeMul);
      text(`${level.diffs} differences · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${game.save.best[level.id] ? ` · best ${game.save.best[level.id]}` : ''}`,
        x + 18, y + 76, 14.5, '#b8bdd6', 'left', UI_FONT, 600);
    }
  });
  // Difficulty picker + daily challenge + continue, one row.
  DIFFICULTIES.forEach((d, i) => {
    const active = game.save.difficulty === d.id;
    drawButton(`diff-${d.id}`, 66 + i * 148, 664, 138, 40, `${active ? '● ' : ''}${d.name}`,
      () => { game.save.difficulty = d.id; persistSave(); sfx.ensureAudio(); sfx.playClick(); },
      { primary: active, size: 16 });
  });
  const now = new Date();
  const stamp = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const dailyDone = game.save.dailyDone === stamp;
  drawButton('daily', 522, 664, 252, 40,
    dailyDone ? `✓ Daily done · best ${game.save.best.daily || 0}` : '☀ Daily Twin challenge',
    () => { sfx.ensureAudio(); startDaily(); }, { size: 16 });
  drawButton('play-first', 790, 664, 424, 40,
    game.save.unlocked > 1 ? `▶ Continue at Level ${Math.min(game.save.unlocked, LEVELS.length)}` : '▶ Start with Harbor Dawn',
    () => { sfx.ensureAudio(); startLevel(Math.min(game.save.unlocked, LEVELS.length) - 1); },
    { primary: true, size: 17 });
}
function drawPreviewPanels(t) {
  if (!game.built) game.built = buildLevel(LEVELS[0]);
  const preview = game.built.level.id === 'harbor' ? game.built : buildLevel(LEVELS[0]);
  const keep = game.built;
  game.built = preview;
  const scale = 0.52, w = PANEL_W * scale;
  const y0 = 106;
  // Temporarily paint at title position by translating the whole stage.
  ctx.save(); ctx.translate(0, y0 - PANEL_Y);
  const ringed = preview.diffs.slice(0, 3);
  const wasFound = ringed.map((d) => d.found);
  ringed.forEach((d) => { d.found = true; d.foundAt = t - 2; });
  drawPanel(0, (STAGE_W / 2) - w - 16, t, scale);
  drawPanel(1, (STAGE_W / 2) + 16, t, scale);
  ringed.forEach((d, i) => { d.found = wasFound[i]; });
  ctx.restore();
  game.built = keep;
  text('Click either painting where they disagree · hover to magnify · H hint · L lens · P pause · R restart · arrows + Enter = keyboard',
    STAGE_W / 2, y0 + PANEL_H * scale + 30, 15.5, '#9aa0b8', 'center', UI_FONT, 600);
}

// ------------------------------------------------------------ update + loop
let lastFrame = performance.now();
function update(dt, t) {
  if (shot) return; // frozen tableau for screenshots
  if (game.screen === 'play' && !game.paused) {
    game.timeLeft -= dt;
    const secs = Math.ceil(game.timeLeft);
    if (secs <= 10 && secs > 0 && secs !== game.lastTickSecond) {
      game.lastTickSecond = secs; sfx.playTick();
    }
    if (game.timeLeft <= 0) { game.timeLeft = 0; gameOver(); }
  }
  void t;
}
function frame() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const t = nowSeconds();
  update(dt, t);
  buttons.beginFrame();
  drawStageBackdrop(t);
  if (game.screen === 'title') drawTitleScreen(t);
  else if (game.screen === 'play') drawPlayScreen(t);
  else if (game.screen === 'complete' || game.screen === 'win') drawCompleteScreen(t);
  else if (game.screen === 'over') drawOverScreen(t);
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ input wiring
function panelAt(p) {
  if (p.y < PANEL_Y || p.y > PANEL_Y + PANEL_H) return null;
  if (p.x >= PANEL_LEFT_X && p.x <= PANEL_LEFT_X + PANEL_W) return { panel: 0, x: p.x - PANEL_LEFT_X, y: p.y - PANEL_Y };
  if (p.x >= PANEL_RIGHT_X && p.x <= PANEL_RIGHT_X + PANEL_W) return { panel: 1, x: p.x - PANEL_RIGHT_X, y: p.y - PANEL_Y };
  return null;
}
bindInput(canvas, {
  onMove(p) {
    game.mouse = p;
    const overButton = buttons.updateHover(p);
    canvas.style.cursor = overButton ? 'pointer' : (p && panelAt(p) && game.screen === 'play' ? 'crosshair' : 'default');
  },
  onDown(p) {
    sfx.ensureAudio();
    if (buttons.click(p)) return;
    const hit = panelAt(p);
    if (hit && game.screen === 'play') {
      game.reticle = { panel: hit.panel, x: hit.x, y: hit.y, visible: false };
      markAt(hit.panel, hit.x, hit.y);
    }
  },
  onKey(action, repeat) {
    sfx.ensureAudio();
    if (action === 'mute') { toggleMute(); return; }
    if (game.screen === 'title') {
      if (action === 'mark') startLevel(Math.min(game.save.unlocked, LEVELS.length) - 1);
      return;
    }
    if (game.screen !== 'play') {
      if (action === 'mark' || action === 'restart') {
        if (game.screen === 'over') startLevel(game.levelIndex);
        else if (game.screen === 'complete') startLevel(game.levelIndex + 1);
        else if (game.screen === 'win') { game.totalScore = 0; startLevel(0); }
      }
      return;
    }
    const step = repeat ? 22 : 15;
    if (action === 'left') { game.reticle.visible = true; game.reticle.x = clamp(game.reticle.x - step, 8, PANEL_W - 8); }
    else if (action === 'right') { game.reticle.visible = true; game.reticle.x = clamp(game.reticle.x + step, 8, PANEL_W - 8); }
    else if (action === 'up') { game.reticle.visible = true; game.reticle.y = clamp(game.reticle.y - step, 8, PANEL_H - 8); }
    else if (action === 'down') { game.reticle.visible = true; game.reticle.y = clamp(game.reticle.y + step, 8, PANEL_H - 8); }
    else if (action === 'switchPanel') { game.reticle.visible = true; game.reticle.panel = 1 - game.reticle.panel; }
    else if (action === 'mark') { game.reticle.visible = true; markAt(game.reticle.panel, game.reticle.x, game.reticle.y); }
    else if (action === 'hint') useHint();
    else if (action === 'lens') { game.lensOn = !game.lensOn; say(game.lensOn ? 'Lens on — hover to magnify' : 'Lens off', 1.4); }
    else if (action === 'pause') togglePause();
    else if (action === 'restart') startLevel(game.levelIndex);
  },
});

// ------------------------------------------------------------ boot
function applyShotPreset() {
  if (!shot) return;
  if (shot.screen === 'title') {
    game.screen = 'title';
    game.built = buildLevel(LEVELS[0]);
    return;
  }
  startLevel(shot.levelIndex);
  game.timeLeft = shot.timeLeft;
  game.score = shot.score;
  game.combo = shot.combo;
  game.bestCombo = shot.combo;
  game.hintsLeft = shot.hintsLeft;
  for (const id of shot.found) {
    const d = game.built.diffs[id];
    if (d) { d.found = true; d.foundAt = shot.frozenAt - 2; }
  }
  if (shot.hintOn !== undefined) {
    game.hint = { diffId: game.built.diffs[shot.hintOn].id, startedAt: shot.frozenAt - 1 };
  }
  game.message = '';
  game.messageUntil = 0;
}
applyShotPreset();
requestAnimationFrame(frame);
