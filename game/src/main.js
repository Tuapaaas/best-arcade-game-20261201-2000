// main.js — VOIDLIGHT: the game loop, waves, collisions and screens.
//
// One arena, 1280x720. The ship fights waves of chasers, weavers and
// splitters; kills drop star shards that feed a combo multiplier up to x8.
// ?shot=start | ?shot=play | ?shot=end renders a fixed, deterministic
// frame for screenshots (title screen, mid-action, game over).

import { makePlayer, updatePlayer, tryFire, damagePlayer, drawPlayer, isInvulnerable } from './player.js';
import { spawnEnemy, spawnPoint, waveRoster, updateEnemy, splitEnemy, drawEnemy } from './enemies.js';
import { makeCombo, collectShard, updateCombo, spawnShard, updateShards, drawShard, COMBO_MAX } from './shards.js';
import { drawHud, drawTitle, drawWaveBanner, drawGameOver } from './hud.js';
import { ensureAudio, sfx, setMuted } from './audio.js';

const W = 1280;
const H = 720;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ---- deterministic helper: a tiny seeded RNG for screenshot states ----
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- background starfield (two drifting layers, drawn cheaply) ----
const stars = [];
for (let layer = 0; layer < 2; layer++) {
  for (let i = 0; i < 70; i++) {
    stars.push({
      x: Math.random() * W, y: Math.random() * H,
      size: layer === 0 ? 1 : 2,
      speed: layer === 0 ? 6 : 16,
      twinkle: Math.random() * Math.PI * 2,
    });
  }
}

function drawBackground(dt, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#050514');
  g.addColorStop(0.55, '#0a0a2e');
  g.addColorStop(1, '#12041f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // A soft nebula glow in one corner, purely decorative.
  const neb = ctx.createRadialGradient(980, 120, 20, 980, 120, 420);
  neb.addColorStop(0, 'rgba(124, 58, 237, 0.20)');
  neb.addColorStop(1, 'rgba(124, 58, 237, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, W, H);
  for (const s of stars) {
    s.y += s.speed * dt;
    if (s.y > H + 2) { s.y = -2; s.x = Math.random() * W; }
    const a = 0.35 + 0.3 * Math.sin(time * 2 + s.twinkle);
    ctx.globalAlpha = Math.max(0.1, a);
    ctx.fillStyle = '#e0e7ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

// ---- game state ----
const state = {
  screen: 'title', // 'title' | 'playing' | 'over'
  score: 0,
  best: 0,
  wave: 1,
  lives: 3,
  combo: makeCombo(),
  player: makePlayer(W / 2, H / 2),
  enemies: [],
  bullets: [],
  shards: [],
  particles: [],
  spawnQueue: [],
  spawnTimer: 0,
  waveBannerTimer: 0,
  shake: 0,
  time: 0,
  shot: null,
};

try {
  state.best = Number(window.localStorage.getItem('voidlight-best') || 0) || 0;
} catch { state.best = 0; }

const keys = new Set();
const mouse = { x: W / 2, y: H / 2 - 100, down: false };

// ---- particles: sparks and expanding rings on kills and hits ----
function burst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.4 + Math.random() * 0.35,
      age: 0, color, size: 2 + Math.random() * 3,
    });
  }
}

function ring(x, y, color) {
  state.particles.push({ x, y, vx: 0, vy: 0, life: 0.5, age: 0, color, size: 4, ring: true });
}

function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.1, dt);
    p.vy *= Math.pow(0.1, dt);
    if (p.age >= p.life) state.particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of state.particles) {
    const frac = 1 - p.age / p.life;
    ctx.save();
    ctx.globalAlpha = frac;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = p.color;
    if (p.ring) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10 + (1 - frac) * 60, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * frac, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ---- waves ----
function startWave(n) {
  state.wave = n;
  state.spawnQueue = waveRoster(n);
  state.spawnTimer = 0.4;
  state.waveBannerTimer = 2.2;
}

function startGame() {
  state.score = 0;
  state.wave = 1;
  state.lives = 3;
  state.combo = makeCombo();
  state.player = makePlayer(W / 2, H / 2);
  state.enemies = [];
  state.bullets = [];
  state.shards = [];
  state.particles = [];
  state.screen = 'playing';
  startWave(1);
}

function endGame() {
  state.screen = 'over';
  state.player.alive = false;
  if (state.score > state.best) {
    state.best = state.score;
    try { window.localStorage.setItem('voidlight-best', String(state.best)); } catch { /* private mode */ }
  }
  sfx.gameOver();
}

// ---- collisions ----
function circleHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

function killEnemy(e, index) {
  state.enemies.splice(index, 1);
  state.score += e.score * state.combo.multiplier;
  burst(e.x, e.y, e.color, 18, 260);
  ring(e.x, e.y, e.glow);
  sfx.explode();
  const minis = splitEnemy(e);
  for (const m of minis) state.enemies.push(m);
  // Splitters drop a burst of shards; others drop one or two.
  const drops = e.type === 'splitter' ? 3 : (Math.random() < 0.6 ? 1 : 2);
  for (let i = 0; i < drops; i++) state.shards.push(spawnShard(e.x, e.y));
}

function updatePlaying(dt) {
  const p = state.player;
  const now = state.time;

  // Spawn the wave's roster a little at a time.
  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const type = state.spawnQueue.shift();
      const pos = spawnPoint(p);
      state.enemies.push(spawnEnemy(type, pos.x, pos.y));
      state.spawnTimer = 0.55;
    }
  }

  updatePlayer(p, keys, mouse, dt, now);
  if ((mouse.down || keys.has('Space')) && tryFire(p, state.bullets, now)) sfx.shoot();
  updateCombo(state.combo, dt);

  for (const e of state.enemies) updateEnemy(e, p, dt);

  // Bullets: move, age out, hit enemies.
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) {
      state.bullets.splice(i, 1);
      continue;
    }
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const e = state.enemies[j];
      if (circleHit(b, e)) {
        state.bullets.splice(i, 1);
        e.hp -= 1;
        burst(b.x, b.y, '#fde68a', 5, 140);
        if (e.hp <= 0) killEnemy(e, j);
        else sfx.enemyHit();
        break;
      }
    }
  }

  // Enemies touching the ship.
  if (p.alive) {
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const e = state.enemies[j];
      if (circleHit(p, e)) {
        killEnemy(e, j);
        if (damagePlayer(p, now)) {
          state.shake = 14;
          state.combo = makeCombo(); // a hit breaks the combo
          burst(p.x, p.y, '#22d3ee', 24, 320);
          sfx.hurt();
          if (!p.alive) endGame();
        }
        break;
      }
    }
  }

  // Shards: magnet, collect, feed the combo.
  const got = updateShards(state.shards, p, dt);
  for (const s of got) {
    const before = state.combo.multiplier;
    const pts = collectShard(state.combo, now);
    state.score += pts;
    burst(s.x, s.y, '#67e8f9', 6, 120);
    if (state.combo.multiplier > before && state.combo.multiplier >= COMBO_MAX) sfx.comboUp();
    else sfx.shard();
  }

  // Wave cleared: bonus, then the next wave.
  if (state.spawnQueue.length === 0 && state.enemies.length === 0 && state.screen === 'playing') {
    const bonus = 250 * state.wave;
    state.score += bonus;
    sfx.waveClear();
    startWave(state.wave + 1);
  }

  if (state.waveBannerTimer > 0) state.waveBannerTimer -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
}

// ---- drawing ----
function drawBullets() {
  for (const b of state.bullets) {
    ctx.save();
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function draw() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(0.016, state.time);
  if (state.screen === 'title') {
    // A few drifters behind the title so the menu feels alive.
    for (const e of state.enemies) drawEnemy(ctx, e);
    drawHud(ctx, { score: 0, wave: 1, lives: 3, combo: makeCombo() });
    drawTitle(ctx, state.best);
  } else {
    for (const s of state.shards) drawShard(ctx, s);
    for (const e of state.enemies) drawEnemy(ctx, e);
    drawBullets();
    drawPlayer(ctx, state.player, state.time);
    drawParticles();
    drawHud(ctx, {
      score: state.score,
      wave: state.wave,
      lives: Math.max(0, state.player.lives),
      combo: state.combo,
    });
    if (state.waveBannerTimer > 0 && state.screen === 'playing') {
      drawWaveBanner(ctx, state.wave, state.waveBannerTimer / 2.2);
    }
    if (state.screen === 'over') {
      drawGameOver(ctx, state.score, state.best, state.wave);
    }
  }
  ctx.restore();
}

// ---- screenshot states: fixed, deterministic frames ----
function applyShot(shot) {
  state.shot = shot;
  const rng = mulberry32(1337);
  const savedRandom = Math.random;
  Math.random = rng;
  if (shot === 'start') {
    state.screen = 'title';
    state.enemies = [
      spawnEnemy('chaser', 260, 480),
      spawnEnemy('weaver', 980, 470),
      spawnEnemy('splitter', 640, 645),
    ];
  } else if (shot === 'play' || shot === 'play2') {
    state.screen = 'playing';
    state.score = shot === 'play2' ? 3420 : 1250;
    state.wave = shot === 'play2' ? 4 : 3;
    state.player = makePlayer(shot === 'play2' ? 760 : 480, shot === 'play2' ? 520 : 430);
    state.player.lives = shot === 'play2' ? 2 : 2;
    state.player.angle = shot === 'play2' ? -2.4 : -0.6;
    state.combo = makeCombo();
    state.combo.multiplier = shot === 'play2' ? 6 : 4;
    state.combo.timer = 2.2;
    state.enemies = shot === 'play2' ? [
      spawnEnemy('splitter', 420, 250),
      spawnEnemy('chaser', 300, 480),
      spawnEnemy('weaver', 1020, 300),
      spawnEnemy('mini', 560, 620),
      spawnEnemy('chaser', 1100, 560),
    ] : [
      spawnEnemy('chaser', 820, 300),
      spawnEnemy('weaver', 950, 480),
      spawnEnemy('splitter', 700, 210),
      spawnEnemy('chaser', 1050, 180),
      spawnEnemy('mini', 880, 560),
    ];
    state.bullets = shot === 'play2' ? [
      { x: 680, y: 480, vx: -480, vy: -220, radius: 4, life: 0.8, friendly: true },
      { x: 610, y: 450, vx: -500, vy: -180, radius: 4, life: 0.8, friendly: true },
      { x: 540, y: 410, vx: -520, vy: -140, radius: 4, life: 0.8, friendly: true },
    ] : [
      { x: 560, y: 400, vx: 500, vy: -180, radius: 4, life: 0.8, friendly: true },
      { x: 640, y: 360, vx: 520, vy: -140, radius: 4, life: 0.8, friendly: true },
      { x: 720, y: 330, vx: 540, vy: -100, radius: 4, life: 0.8, friendly: true },
    ];
    state.shards = shot === 'play2'
      ? [spawnShard(480, 380), spawnShard(420, 430), spawnShard(560, 330)]
      : [spawnShard(760, 420), spawnShard(820, 470), spawnShard(690, 500)];
    state.waveBannerTimer = 0;
    // One burst frozen mid-sparkle for action.
    burst(900, 260, '#f43f5e', 10, 200);
    for (const pt of state.particles) pt.age = 0.15;
  } else if (shot === 'end') {
    state.screen = 'over';
    state.score = 2480;
    state.best = 2480;
    state.wave = 5;
    state.player = makePlayer(640, 360);
    state.player.alive = false;
    state.player.lives = 0;
    state.combo = makeCombo();
  }
  Math.random = savedRandom;
  // Render one frozen frame immediately so a screenshot catches it.
  state.time = shot === 'play' || shot === 'play2' ? 1.0 : 0;
  draw();
}

// ---- input ----
function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * W,
    y: ((evt.clientY - rect.top) / rect.height) * H,
  };
}

window.addEventListener('keydown', (evt) => {
  if (evt.code === 'Space') evt.preventDefault();
  keys.add(evt.code);
  ensureAudio();
  if (evt.code === 'KeyM') setMuted(!isMuted());
  if (state.screen !== 'playing' && (evt.code === 'Space' || evt.code === 'Enter')) {
    if (state.shot) return; // screenshot states stay frozen
    startGame();
  }
});

window.addEventListener('keyup', (evt) => keys.delete(evt.code));

canvas.addEventListener('mousemove', (evt) => {
  const pos = canvasPos(evt);
  mouse.x = pos.x;
  mouse.y = pos.y;
});

canvas.addEventListener('mousedown', (evt) => {
  ensureAudio();
  const pos = canvasPos(evt);
  mouse.x = pos.x;
  mouse.y = pos.y;
  mouse.down = true;
  if (state.screen !== 'playing') {
    if (!state.shot) startGame();
  }
});

window.addEventListener('mouseup', () => { mouse.down = false; });
canvas.addEventListener('contextmenu', (evt) => evt.preventDefault());

// ---- boot ----
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(shot);
} else {
  // A few ambient drifters behind the title screen.
  state.enemies = [
    spawnEnemy('chaser', 220, 520),
    spawnEnemy('weaver', 1020, 520),
  ];
  let last = performance.now();
  function loop(nowMs) {
    const dt = Math.min(0.05, (nowMs - last) / 1000);
    last = nowMs;
    state.time += dt;
    if (state.screen === 'playing') updatePlaying(dt);
    updateParticles(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
