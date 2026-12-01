// player.js — the VOIDLIGHT ship: movement, aiming, firing, lives and hits.

export const PLAYER_RADIUS = 14;
export const PLAYER_MAX_SPEED = 340;

export function makePlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER_RADIUS,
    lives: 3,
    invulnerableUntil: 0,
    thrust: 0,
    fireCooldown: 0,
    alive: true,
  };
}

/**
 * Steer the ship. `keys` is a Set of pressed key codes, `mouse` holds the
 * aim point in canvas coordinates, `dt` is seconds since the last frame.
 * Returns true while the thrust key is held (for the engine glow).
 */
export function updatePlayer(player, keys, mouse, dt, now) {
  const accel = 1500;
  let ax = 0;
  let ay = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) ay -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) ay += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ax -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ax += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    player.vx += (ax / len) * accel * dt;
    player.vy += (ay / len) * accel * dt;
    player.thrust = 1;
  } else {
    player.thrust = 0;
  }
  // Drag keeps the ship from sliding forever; cap top speed.
  player.vx *= Math.pow(0.12, dt);
  player.vy *= Math.pow(0.12, dt);
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER_MAX_SPEED) {
    player.vx = (player.vx / speed) * PLAYER_MAX_SPEED;
    player.vy = (player.vy / speed) * PLAYER_MAX_SPEED;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  // The arena walls bounce the ship softly.
  const m = player.radius + 4;
  if (player.x < m) { player.x = m; player.vx = Math.abs(player.vx) * 0.5; }
  if (player.x > 1280 - m) { player.x = 1280 - m; player.vx = -Math.abs(player.vx) * 0.5; }
  if (player.y < m) { player.y = m; player.vy = Math.abs(player.vy) * 0.5; }
  if (player.y > 720 - m) { player.y = 720 - m; player.vy = -Math.abs(player.vy) * 0.5; }
  player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  return player.thrust > 0;
}

/** True while the ship is flashing after taking a hit. */
export function isInvulnerable(player, now) {
  return now < player.invulnerableUntil;
}

/** Fire one bolt from the nose if the cooldown has elapsed. */
export function tryFire(player, bullets, now) {
  if (player.fireCooldown > 0) return false;
  player.fireCooldown = 0.16;
  const nx = Math.cos(player.angle);
  const ny = Math.sin(player.angle);
  bullets.push({
    x: player.x + nx * (player.radius + 6),
    y: player.y + ny * (player.radius + 6),
    vx: nx * 620 + player.vx * 0.4,
    vy: ny * 620 + player.vy * 0.4,
    radius: 4,
    life: 0.9,
    friendly: true,
  });
  return true;
}

/** Apply a hit: lose a life, start the invulnerability window. */
export function damagePlayer(player, now) {
  if (isInvulnerable(player, now) || !player.alive) return false;
  player.lives -= 1;
  player.invulnerableUntil = now + 2.0;
  player.vx = 0;
  player.vy = 0;
  if (player.lives <= 0) player.alive = false;
  return true;
}

/** Draw the ship as a neon arrowhead with a glowing engine flame. */
export function drawPlayer(ctx, player, now) {
  if (!player.alive) return;
  if (isInvulnerable(player, now) && Math.floor(now * 12) % 2 === 0) return; // blink
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#a5f3fc';
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (player.thrust > 0) {
    const flick = 10 + Math.random() * 8;
    ctx.fillStyle = '#fb923c';
    ctx.shadowColor = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.lineTo(-8 - flick, 0);
    ctx.lineTo(-8, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
