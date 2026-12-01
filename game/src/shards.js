// shards.js — star shards: the score fuel of VOIDLIGHT.
//
// Kills drop shards. Touching one banks it and feeds the combo meter:
// each shard inside the combo window raises the multiplier by one step,
// up to x8, and the window decays. Risk pays: diving into the thick of
// the fight to grab shards is how big scores are made.

export const COMBO_MAX = 8;
export const COMBO_WINDOW = 3.0; // seconds without a shard before decay starts

export function makeCombo() {
  return { multiplier: 1, timer: 0, shardsBanked: 0 };
}

/** Score value of one shard at the current multiplier. */
export function shardValue(combo) {
  return 25 * combo.multiplier;
}

/** Feed the combo: returns the points the shard is worth right now. */
export function collectShard(combo, now) {
  const points = shardValue(combo);
  combo.shardsBanked += 1;
  if (combo.multiplier < COMBO_MAX) combo.multiplier += 1;
  combo.timer = COMBO_WINDOW;
  return points;
}

export function updateCombo(combo, dt) {
  if (combo.timer > 0) {
    combo.timer -= dt;
    if (combo.timer <= 0 && combo.multiplier > 1) {
      combo.multiplier = Math.max(1, combo.multiplier - 1);
      combo.timer = 0.8; // decay one step at a time, not all at once
    }
  }
}

export function spawnShard(x, y) {
  const angle = Math.random() * Math.PI * 2;
  const speed = 40 + Math.random() * 90;
  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 7,
    age: 0,
    life: 9,
    spin: Math.random() * Math.PI * 2,
  };
}

/**
 * Shards drift, then magnetise toward the ship when it comes close.
 * Returns the shards the ship collected this frame.
 */
export function updateShards(shards, player, dt) {
  const collected = [];
  for (let i = shards.length - 1; i >= 0; i--) {
    const s = shards[i];
    s.age += dt;
    s.life -= dt;
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (player.alive && dist < 140) {
      const pull = 900 * (1 - dist / 140) + 200;
      s.vx += (dx / dist) * pull * dt;
      s.vy += (dy / dist) * pull * dt;
    } else {
      s.vx *= Math.pow(0.2, dt);
      s.vy *= Math.pow(0.2, dt);
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += dt * 4;
    if (s.life <= 0) { shards.splice(i, 1); continue; }
    if (player.alive && dist < player.radius + s.radius + 6) {
      collected.push(s);
      shards.splice(i, 1);
    }
  }
  return collected;
}

/** A four-point star, cyan with a white core, pulsing as it fades. */
export function drawShard(ctx, s) {
  const fade = Math.min(1, s.life / 2);
  const pulse = 0.75 + 0.25 * Math.sin(s.age * 6);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.spin);
  ctx.globalAlpha = fade;
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#67e8f9';
  const r = s.radius * pulse;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
