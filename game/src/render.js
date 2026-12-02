// render.js — canvas drawing: dusk sky, lanterns, kites, the paper dart,
// HUD and screens. Bold flat vector shapes, high contrast, the dart big
// (~98px) and always readable. No neon, no purple-pink gradients.
import { W, H, PALETTE, TUNE } from './config.js';

function sky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Low amber sun.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1020, 560, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(1020, 560, 92, 0, Math.PI * 2);
  ctx.fill();
}

function rooftops(ctx, time) {
  ctx.fillStyle = PALETTE.roof;
  const off = (time * 30) % 160;
  ctx.beginPath();
  ctx.moveTo(0, H);
  let x = -off;
  while (x < W + 160) {
    ctx.lineTo(x, H - 96);
    ctx.lineTo(x + 40, H - 150);
    ctx.lineTo(x + 80, H - 96);
    ctx.lineTo(x + 160, H - 96);
    x += 160;
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  // Lit windows.
  ctx.fillStyle = PALETTE.roofLit;
  for (let i = 0; i < 14; i++) {
    const wx = ((i * 173 + 40 - off) % (W + 40) + W + 40) % (W + 40) - 20;
    const wy = H - 78 - (i % 3) * 22;
    ctx.fillRect(wx, wy, 10, 12);
  }
}

function drawCloud(ctx, c) {
  ctx.fillStyle = PALETTE.cloud;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, 70 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
  ctx.ellipse(c.x - 44 * c.s, c.y + 8 * c.s, 44 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
  ctx.ellipse(c.x + 46 * c.s, c.y + 8 * c.s, 46 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLantern(ctx, x, y, r, phase, time) {
  const sway = Math.sin(time * 1.4 + phase) * 4;
  const lx = x + sway;
  // Glow.
  ctx.fillStyle = 'rgba(242, 165, 65, 0.22)';
  ctx.beginPath();
  ctx.arc(lx, y, r + 16, 0, Math.PI * 2);
  ctx.fill();
  // Round body.
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.ellipse(lx, y, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ribs.
  ctx.strokeStyle = PALETTE.lanternRib;
  ctx.lineWidth = 2;
  for (const k of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(lx, y, r * 0.82 * Math.abs(k) + 3, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Caps + tassel.
  ctx.fillStyle = PALETTE.lanternRib;
  ctx.fillRect(lx - 8, y - r - 5, 16, 6);
  ctx.fillRect(lx - 8, y + r - 1, 16, 6);
  ctx.fillStyle = PALETTE.spark;
  ctx.fillRect(lx - 2, y + r + 5, 4, 14);
}

function drawKite(ctx, o, time) {
  const flap = Math.sin(time * 3 + o.phase) * 0.08;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(flap);
  ctx.fillStyle = PALETTE.kite;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(26, 0);
  ctx.lineTo(0, 34);
  ctx.lineTo(-26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.kiteTail;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-26, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.quadraticCurveTo(14, 58, 2, 78);
  ctx.stroke();
  ctx.fillStyle = PALETTE.kiteTail;
  ctx.beginPath();
  ctx.arc(2, 78, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGust(ctx, o, time) {
  ctx.save();
  ctx.strokeStyle = PALETTE.gust;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const yy = o.y - o.h / 2 + 24 + i * ((o.h - 48) / 4);
    const slide = ((time * 260 + i * 53) % (o.w + 40)) - 20;
    const x0 = o.x - o.w / 2 + slide;
    ctx.beginPath();
    ctx.moveTo(x0, yy);
    ctx.lineTo(x0 + 46, yy + (o.dir > 0 ? 10 : -10));
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpark(ctx, s, time) {
  const pulse = 1 + Math.sin(time * 5 + s.phase) * 0.15;
  ctx.fillStyle = PALETTE.sparkGlow;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r * pulse + 6, 0, Math.PI * 2);
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.spark;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Four-point star glint.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - 7);
  ctx.lineTo(s.x + 2, s.y - 2);
  ctx.lineTo(s.x + 7, s.y);
  ctx.lineTo(s.x + 2, s.y + 2);
  ctx.lineTo(s.x, s.y + 7);
  ctx.lineTo(s.x - 2, s.y + 2);
  ctx.lineTo(s.x - 7, s.y);
  ctx.lineTo(s.x - 2, s.y - 2);
  ctx.closePath();
  ctx.fill();
}

function drawDart(ctx, d, slow, invuln) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.tilt);
  // Sprite drawn 1.4x so the dart reads at a glance; hitbox in world.js
  // (dartRadius) is untouched — this is visual only.
  ctx.scale(1.4, 1.4);
  // Flicker while the post-hit mercy window is running.
  if (invuln > 0 && Math.floor(invuln * 12) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  if (slow) {
    ctx.fillStyle = 'rgba(63, 184, 166, 0.30)';
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cream paper dart, ~98px long (drawn 1.4x), folded wings visible.
  ctx.fillStyle = PALETTE.dart;
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.lineTo(-30, -26);
  ctx.lineTo(-18, 0);
  ctx.lineTo(-30, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.dartShade;
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.lineTo(-18, 0);
  ctx.lineTo(-30, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.dartFold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.lineTo(-18, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -8);
  ctx.lineTo(-22, -20);
  ctx.stroke();
  // Nose dot.
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(30, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDartIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.dart;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---- HUD --------------------------------------------------------------------

function drawHud(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // Score, huge, top centre.
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 6;
  ctx.fillText(String(world.score), W / 2, 12);
  ctx.shadowBlur = 0;
  // Best, small, under the score.
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, W / 2, 72);
  // Multiplier badge next to the score.
  if (world.mult > 1) {
    ctx.fillStyle = PALETTE.spark;
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillText(`x2  ${Math.ceil(world.multTime)}s`, W / 2 + 150, 26);
  }
  // Wave, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, 24, 16);
  // Lives as big dart icons on a dark pill, top right — a countable
  // LIVES counter that stays legible at contact-sheet scale.
  const iconScale = 2.9;                        // ~2.5x the old 1.15 icons
  const iconW = 28 * iconScale, iconGap = 12;   // icon cell width + gap
  ctx.font = '900 24px system-ui, sans-serif';
  const labelW = ctx.measureText('LIVES').width;
  const pillPad = 16;
  const pillW = pillPad + labelW + 20 + TUNE.lives * iconW
    + (TUNE.lives - 1) * iconGap + pillPad;
  const pillH = 80, pillX = W - 24 - pillW, pillY = 12;
  ctx.fillStyle = 'rgba(20, 10, 30, 0.72)';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 18);
  ctx.fill();
  ctx.fillStyle = PALETTE.hud;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVES', pillX + pillPad, pillY + pillH / 2 + 1);
  const iconsX0 = pillX + pillPad + labelW + 20;
  for (let i = 0; i < TUNE.lives; i++) {
    const x = iconsX0 + iconW / 2 + i * (iconW + iconGap);
    if (i >= world.lives) ctx.globalAlpha = 0.3;  // lost life stays dim
    drawDartIcon(ctx, x, pillY + pillH / 2, iconScale);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // Still-air meter bar under the score.
  const bw = 260, bh = 14, bx = W / 2 - bw / 2, by = 104;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
  ctx.fillStyle = world.slow ? PALETTE.spark : PALETTE.hudDim;
  ctx.fillRect(bx, by, bw * (world.meter / 100), bh);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STILL AIR', bx, by + 20);
  ctx.textAlign = 'right';
  ctx.fillText(world.slow ? 'SLOW!' : 'hold SPACE', bx + bw, by + 20);
  ctx.textAlign = 'center';
  // Floating bonus toast.
  if (world.toastTime > 0) {
    ctx.globalAlpha = Math.min(1, world.toastTime);
    ctx.fillStyle = PALETTE.sparkGlow;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(world.toast, W / 2, 150);
    ctx.globalAlpha = 1;
  }
}

// ---- screens ----------------------------------------------------------------

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(24, 14, 34, ${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function drawTitle(ctx, world, best) {
  dim(ctx, 0.45);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.fillText('PAPER DART', W / 2, 130);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText('An original arcade game — steer, slow time, thread the gaps.', W / 2, 250);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Mouse or arrows to steer — hold SPACE for still air', W / 2, 320);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('P pause  ·  R restart  ·  M mute', W / 2, 360);
  if (best > 0) {
    ctx.fillStyle = PALETTE.sparkGlow;
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillText(`BEST ${best}`, W / 2, 410);
  }
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to play', W / 2, 480);
}

function drawGameOver(ctx, world, best) {
  dim(ctx, 0.55);
  ctx.textAlign = 'center';
  // Pin the baseline: drawHud leaves it 'top' during play, but this screen
  // is laid out for the default alphabetic baseline (as the shots stage it).
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.fillText('GAME OVER', W / 2, 120);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', W / 2, 175);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '900 110px system-ui, sans-serif';
  ctx.fillText(String(world.score), W / 2, 270);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(world.deathReason || 'The sky got you', W / 2, 360);
  ctx.fillStyle = PALETTE.sparkGlow;
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.fillText(`BEST ${best}   ·   WAVE ${world.wave}   ·   ${Math.floor(world.time)}s flown`, W / 2, 410);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', W / 2, 480);
}

function drawPaused(ctx) {
  dim(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('PAUSED', W / 2, 280);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Press P to keep flying', W / 2, 380);
}

// ---- main draw --------------------------------------------------------------

export function draw(ctx, world, screen, best) {
  sky(ctx);
  for (const c of world.clouds) drawCloud(ctx, c);
  rooftops(ctx, world.time);
  for (const s of world.sparks) drawSpark(ctx, s, world.time);
  for (const o of world.obstacles) {
    if (o.kind === 'lantern') drawLantern(ctx, o.x, o.y, o.r, o.phase, world.time);
    else if (o.kind === 'string') {
      for (const l of o.lanterns) drawLantern(ctx, o.x, l.y, l.r, l.phase, world.time);
      // Faint string line joining the chain.
      ctx.strokeStyle = 'rgba(245, 234, 214, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x, 40);
      ctx.lineTo(o.x, H - 40);
      ctx.stroke();
    } else if (o.kind === 'kite') drawKite(ctx, o, world.time);
    else if (o.kind === 'gust') drawGust(ctx, o, world.time);
  }
  drawDart(ctx, world.dart, world.slow, world.invuln);
  if (screen === 'playing' || screen === 'paused') drawHud(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 50, ${world.flash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (screen === 'title') drawTitle(ctx, world, best);
  else if (screen === 'over') drawGameOver(ctx, world, best);
  else if (screen === 'paused') drawPaused(ctx);
}
