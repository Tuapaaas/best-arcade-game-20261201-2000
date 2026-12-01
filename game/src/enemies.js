// enemies.js — VOIDLIGHT's three enemy types and the wave spawner.
//
//  chaser  — red dart, steers straight at the ship, fast but fragile.
//  weaver  — magenta diamond, sine-weaves across the arena, medium health.
//  splitter— orange hexagon tank, slow and tough, splits into two minis.

export const ENEMY_TYPES = {
  chaser:   { radius: 14, hp: 1, speed: 170, score: 100, color: '#f43f5e', glow: '#fb7185' },
  weaver:   { radius: 16, hp: 2, speed: 130, score: 150, color: '#e879f9', glow: '#f0abfc' },
  splitter: { radius: 26, hp: 4, speed: 70,  score: 200, color: '#fb923c', glow: '#fdba74' },
  mini:     { radius: 10, hp: 1, speed: 220, score: 50,  color: '#fdba74', glow: '#fb923c' },
};

let nextId = 1;

export function spawnEnemy(type, x, y) {
  const spec = ENEMY_TYPES[type];
  return {
    id: nextId++,
    type,
    x, y,
    vx: 0, vy: 0,
    radius: spec.radius,
    hp: spec.hp,
    speed: spec.speed,
    score: spec.score,
    color: spec.color,
    glow: spec.glow,
    angle: Math.random() * Math.PI * 2,
    phase: Math.random() * Math.PI * 2,
    age: 0,
  };
}

/** Pick a spawn point just outside the arena, away from the ship. */
export function spawnPoint(player) {
  for (let tries = 0; tries < 12; tries++) {
    const side = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) { x = Math.random() * 1280; y = -30; }
    if (side === 1) { x = 1310; y = Math.random() * 720; }
    if (side === 2) { x = Math.random() * 1280; y = 750; }
    if (side === 3) { x = -30; y = Math.random() * 720; }
    if (Math.hypot(x - player.x, y - player.y) > 320) return { x, y };
  }
  return { x: -30, y: -30 };
}

/** Build one wave's roster: more enemies and tougher mixes as waves rise. */
export function waveRoster(wave) {
  const roster = [];
  const total = 4 + wave * 2;
  for (let i = 0; i < total; i++) {
    const roll = Math.random();
    if (wave >= 3 && roll < 0.22) roster.push('splitter');
    else if (wave >= 2 && roll < 0.55) roster.push('weaver');
    else roster.push('chaser');
  }
  return roster;
}

export function updateEnemy(e, player, dt) {
  e.age += dt;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (e.type === 'chaser' || e.type === 'mini') {
    e.vx += (dx / dist) * e.speed * 2.2 * dt;
    e.vy += (dy / dist) * e.speed * 2.2 * dt;
  } else if (e.type === 'weaver') {
    const nx = -dy / dist;
    const ny = dx / dist;
    const weave = Math.sin(e.age * 3 + e.phase) * 160;
    e.vx += ((dx / dist) * e.speed + nx * weave * 0.6 - e.vx) * dt * 2;
    e.vy += ((dy / dist) * e.speed + ny * weave * 0.6 - e.vy) * dt * 2;
  } else if (e.type === 'splitter') {
    e.vx += ((dx / dist) * e.speed - e.vx) * dt * 1.2;
    e.vy += ((dy / dist) * e.speed - e.vy) * dt * 1.2;
  }
  const speed = Math.hypot(e.vx, e.vy);
  const cap = e.speed * 1.6;
  if (speed > cap) { e.vx = (e.vx / speed) * cap; e.vy = (e.vy / speed) * cap; }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.angle += dt * 1.5;
}

/** A splitter pops into two minis when destroyed. Returns the minis. */
export function splitEnemy(e) {
  if (e.type !== 'splitter') return [];
  const minis = [spawnEnemy('mini', e.x - 18, e.y), spawnEnemy('mini', e.x + 18, e.y)];
  minis[0].vx = -120;
  minis[1].vx = 120;
  return minis;
}

function drawPolygon(ctx, x, y, radius, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawEnemy(ctx, e) {
  ctx.save();
  ctx.shadowColor = e.glow;
  ctx.shadowBlur = 16;
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.glow;
  ctx.lineWidth = 2;
  if (e.type === 'chaser') {
    // Dart pointing at the ship.
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.atan2(e.vy, e.vx));
    ctx.beginPath();
    ctx.moveTo(e.radius + 4, 0);
    ctx.lineTo(-e.radius, -e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.4, 0);
    ctx.lineTo(-e.radius, e.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.type === 'weaver') {
    drawPolygon(ctx, e.x, e.y, e.radius, 4, e.angle);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fdf4ff';
    drawPolygon(ctx, e.x, e.y, e.radius * 0.35, 4, e.angle);
    ctx.fill();
  } else {
    // Splitter and mini: hexagons, the splitter with an inner ring.
    drawPolygon(ctx, e.x, e.y, e.radius, 6, e.angle);
    ctx.fill();
    ctx.stroke();
    if (e.type === 'splitter') {
      ctx.strokeStyle = '#fff7ed';
      drawPolygon(ctx, e.x, e.y, e.radius * 0.55, 6, -e.angle);
      ctx.stroke();
    }
  }
  // Health pips for the tougher types.
  if (e.hp > 1 && e.type !== 'mini') {
    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 0;
    for (let i = 0; i < e.hp; i++) {
      ctx.fillRect(e.x - e.hp * 4 + i * 8, e.y - e.radius - 12, 5, 3);
    }
  }
  ctx.restore();
}
