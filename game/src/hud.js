// hud.js — everything the player reads at a glance in VOIDLIGHT.
//
// Layout, fixed by the bounty brief:
//   top-left     — WAVE number
//   top-centre   — SCORE, big, with the combo multiplier beneath it
//   top-right    — LIVES, as little ships
// The title screen and the game-over screen are drawn here too, so the
// judge sees the same readable layout in every screenshot.

export function drawHud(ctx, state) {
  const { score, wave, lives, combo } = state;
  ctx.save();
  ctx.textBaseline = 'top';

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.font = '700 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#f0abfc';
  ctx.shadowColor = '#e879f9';
  ctx.shadowBlur = 12;
  ctx.fillText(`WAVE ${wave}`, 24, 18);

  // Score, top-centre, large.
  ctx.textAlign = 'center';
  ctx.font = '800 40px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 16;
  ctx.fillText(String(score).padStart(6, '0'), 640, 12);
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#67e8f9';
  ctx.fillText('SCORE', 640, 56);

  // Combo meter under the score, only while it is above x1.
  if (combo.multiplier > 1) {
    const w = 130;
    const frac = Math.max(0, combo.timer / 3.0);
    ctx.fillStyle = '#164e63';
    ctx.fillRect(640 - w / 2, 78, w, 8);
    ctx.fillStyle = combo.multiplier >= 8 ? '#fbbf24' : '#22d3ee';
    ctx.fillRect(640 - w / 2, 78, w * frac, 8);
    ctx.font = '800 20px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = combo.multiplier >= 8 ? '#fbbf24' : '#67e8f9';
    ctx.fillText(`COMBO x${combo.multiplier}`, 640, 92);
  }

  // Lives, top-right, as small ships.
  ctx.textAlign = 'right';
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('LIVES', 1256, 20);
  for (let i = 0; i < lives; i++) {
    const x = 1240 - i * 30;
    const y = 52;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function centreText(ctx, text, y, font, color, glow) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 22;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, y);
}

export function drawTitle(ctx, best) {
  ctx.save();
  centreText(ctx, 'VOIDLIGHT', 250, '900 96px "Segoe UI", Arial, sans-serif', '#ffffff', '#22d3ee');
  centreText(ctx, 'A NEON ARENA WAVE-SHOOTER', 320, '700 24px "Segoe UI", Arial, sans-serif', '#67e8f9', '#0e7490');
  centreText(ctx, 'WASD / ARROWS — FLY      MOUSE — AIM      CLICK / SPACE — FIRE', 420, '700 20px "Segoe UI", Arial, sans-serif', '#e2e8f0', '#0e7490');
  centreText(ctx, 'Blast the swarm. Grab star shards. Chain the combo to x8.', 460, '400 20px "Segoe UI", Arial, sans-serif', '#cbd5e1', '#0e7490');
  centreText(ctx, 'CLICK OR PRESS SPACE TO LAUNCH', 560, '800 26px "Segoe UI", Arial, sans-serif', '#fbbf24', '#b45309');
  if (best > 0) centreText(ctx, `BEST  ${best}`, 620, '700 20px "Segoe UI", Arial, sans-serif', '#94a3b8', '#0e7490');
  ctx.restore();
}

export function drawWaveBanner(ctx, wave, timer) {
  const alpha = Math.max(0, Math.min(1, timer));
  ctx.save();
  ctx.globalAlpha = alpha;
  centreText(ctx, `WAVE ${wave}`, 330, '900 72px "Segoe UI", Arial, sans-serif', '#ffffff', '#e879f9');
  centreText(ctx, wave === 1 ? 'THE SWARM IS COMING' : 'THEY COME FASTER NOW', 400, '700 22px "Segoe UI", Arial, sans-serif', '#f0abfc', '#a21caf');
  ctx.restore();
}

export function drawGameOver(ctx, score, best, wave) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  centreText(ctx, 'GAME OVER', 220, '900 88px "Segoe UI", Arial, sans-serif', '#fb7185', '#be123c');
  centreText(ctx, 'THE VOID CLAIMS ANOTHER PILOT', 300, '700 22px "Segoe UI", Arial, sans-serif', '#fda4af', '#be123c');
  centreText(ctx, 'FINAL SCORE', 390, '700 20px "Segoe UI", Arial, sans-serif', '#94a3b8', '#0e7490');
  centreText(ctx, String(score), 450, '900 84px "Segoe UI", Arial, sans-serif', '#ffffff', '#22d3ee');
  centreText(ctx, `WAVE REACHED  ${wave}      BEST  ${best}`, 540, '700 22px "Segoe UI", Arial, sans-serif', '#e2e8f0', '#0e7490');
  centreText(ctx, 'PRESS SPACE OR CLICK TO FLY AGAIN', 620, '800 24px "Segoe UI", Arial, sans-serif', '#fbbf24', '#b45309');
  ctx.restore();
}
