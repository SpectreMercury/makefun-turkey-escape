// The dangers, drawn: the oven and its lane of fire, the carving knife (dropping, stuck or
// thrown), snap traps and rakes.
import { PALETTE, TILE } from '../config.js';
import { KNIFE_STUCK, KNIFE_UP, OVEN_BLASTING, OVEN_IDLE, knifeWarningProgress } from '../hazards.js';
import { fillCircle, fillEllipse, fillRoundRect, strokeLine, strokeRoundRect } from './drawing.js';

/** A carving knife with its handle at (x, y), blade pointing along `angle`. */
export function drawCarvingKnife(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  // Blade
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(8, -9);
  ctx.lineTo(58, -7);
  ctx.quadraticCurveTo(70, -3, 74, 6);
  ctx.lineTo(8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.moveTo(10, -6.5);
  ctx.lineTo(57, -4.5);
  ctx.quadraticCurveTo(66, -1.5, 69.5, 4);
  ctx.lineTo(10, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(14, -4, 36, 2.5);
  ctx.fillStyle = '#aab6bd';
  ctx.fillRect(10, 2.5, 56, 2.5);
  // Handle
  fillRoundRect(ctx, -22, -7.5, 32, 15, 5, PALETTE.ink);
  fillRoundRect(ctx, -20, -5.5, 28, 11, 4, '#7b4a2b');
  fillCircle(ctx, -12, 0, 2, PALETTE.mustard);
  fillCircle(ctx, -2, 0, 2, PALETTE.mustard);
  ctx.restore();
}

/**
 * An oven, its front facing the viewer, centred on (x, y) and one tile wide at scale 1.
 * `heat` runs from 0 (cold) to 1 (door open, roaring).
 */
export function drawOven(ctx, x, y, heat, time, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const half = TILE / 2;
  fillRoundRect(ctx, -half + 1, -half - 8, TILE - 2, TILE + 8, 6, PALETTE.ink);
  fillRoundRect(ctx, -half + 4, -half - 5, TILE - 8, TILE + 2, 4, '#e9e2d0');
  // Hob with two rings, and the knob row
  fillRoundRect(ctx, -half + 4, -half - 5, TILE - 8, 12, 4, '#3b3b44');
  fillEllipse(ctx, -13, -half + 1, 9, 3, heat > 0.2 ? '#ff7b2e' : '#77777f');
  fillEllipse(ctx, 13, -half + 1, 9, 3, heat > 0.6 ? '#ff7b2e' : '#77777f');
  for (let knob = -18; knob <= 18; knob += 12) fillCircle(ctx, knob, -half + 14, 3.2, heat > 0 ? PALETTE.cranberry : '#6d6d75');
  // Door with its window: the glow rises with the heat
  fillRoundRect(ctx, -half + 9, -half + 21, TILE - 18, TILE - 28, 4, PALETTE.ink);
  const flicker = 0.75 + Math.sin(time * 22) * 0.25;
  const glow = ctx.createLinearGradient(0, -half + 23, 0, half - 9);
  glow.addColorStop(0, heat > 0 ? `rgba(255, 214, 92, ${0.35 + heat * 0.65 * flicker})` : '#3a2f33');
  glow.addColorStop(1, heat > 0 ? `rgba(240, 84, 22, ${0.55 + heat * 0.45})` : '#231c20');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.roundRect(-half + 12, -half + 24, TILE - 24, TILE - 34, 3);
  ctx.fill();
  if (heat > 0.3) {
    ctx.fillStyle = `rgba(255, 245, 190, ${heat * flicker})`;
    for (const flame of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.moveTo(flame - 6, half - 11);
      ctx.quadraticCurveTo(flame + Math.sin(time * 18 + flame) * 3, -half + 20 + (1 - heat) * 14, flame + 6, half - 11);
      ctx.fill();
    }
  }
  strokeLine(ctx, -half + 14, -half + 21, half - 14, -half + 21, '#c9ccd2', 3.5);
  ctx.restore();
}

/** The lane below an oven: striped amber while it warns, a column of flame while it blasts. */
export function drawOvenBlastLane(ctx, oven, time) {
  if (oven.phase === OVEN_IDLE || oven.laneTiles === 0) return;
  const top = oven.y + TILE / 2;
  const length = oven.laneTiles * TILE;
  const left = oven.x - TILE / 2;
  if (oven.phase !== OVEN_BLASTING) {
    const pulse = 0.2 + Math.abs(Math.sin(time * 9)) * 0.22;
    ctx.fillStyle = `rgba(255, 150, 30, ${pulse})`;
    ctx.fillRect(left + 4, top, TILE - 8, length);
    ctx.strokeStyle = `rgba(255, 90, 20, ${pulse + 0.3})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(left + 4, top + 2, TILE - 8, length - 4);
    ctx.setLineDash([]);
    return;
  }
  const fire = ctx.createLinearGradient(0, top, 0, top + length);
  fire.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
  fire.addColorStop(0.35, 'rgba(255, 170, 40, 0.9)');
  fire.addColorStop(1, 'rgba(230, 60, 20, 0.15)');
  ctx.fillStyle = fire;
  ctx.beginPath();
  ctx.moveTo(left + 8, top);
  for (let step = 0; step <= 8; step += 1) {
    const y = top + (length * step) / 8;
    ctx.lineTo(left + TILE - 6 + Math.sin(time * 26 + step * 1.7) * 7, y);
  }
  for (let step = 8; step >= 0; step -= 1) {
    const y = top + (length * step) / 8;
    ctx.lineTo(left + 6 + Math.sin(time * 23 + step * 2.3) * 7, y);
  }
  ctx.closePath();
  ctx.fill();
  for (let ember = 0; ember < 7; ember += 1) {
    const drift = (time * 1.7 + ember * 0.31) % 1;
    fillCircle(ctx, oven.x + Math.sin(ember * 12.9 + time * 5) * 22, top + drift * length, 5 - drift * 3.5, 'rgba(255, 240, 170, 0.9)');
  }
}

/** A knife drop zone: a cracked mark on the floor, a growing shadow as the knife comes, then the knife itself stuck in the boards. */
export function drawKnifeDrop(ctx, knife) {
  strokeLine(ctx, knife.x - 12, knife.y - 3, knife.x + 12, knife.y + 3, 'rgba(43, 26, 18, 0.5)', 2.5);
  strokeLine(ctx, knife.x - 3, knife.y - 8, knife.x + 4, knife.y + 8, 'rgba(43, 26, 18, 0.5)', 2.5);
  if (knife.phase === KNIFE_UP) return;
  const progress = knifeWarningProgress(knife);
  fillEllipse(ctx, knife.x, knife.y, 8 + progress * 18, 4 + progress * 7, `rgba(120, 10, 10, ${0.2 + progress * 0.35})`);
  if (knife.phase === KNIFE_STUCK) {
    drawCarvingKnife(ctx, knife.x - 4, knife.y - 78, Math.PI / 2 - 0.12, 1);
    return;
  }
  ctx.strokeStyle = `rgba(200, 30, 30, ${0.5 + progress * 0.5})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(knife.x, knife.y, 30 - progress * 6, 13 - progress * 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (progress > 0.8) {
    const fall = (progress - 0.8) / 0.2;
    drawCarvingKnife(ctx, knife.x - 4, knife.y - 78 - (1 - fall) * 420, Math.PI / 2 - 0.12, 1);
  }
}

/** A knife the farmer threw, spinning through the air or quivering in a wall. */
export function drawThrownKnife(ctx, knife, time) {
  const spin = knife.stuckSeconds > 0 ? knife.angle : knife.angle + time * 20;
  fillEllipse(ctx, knife.x, knife.y + 26, 16, 5, 'rgba(30, 15, 5, 0.25)');
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(spin);
  drawCarvingKnife(ctx, -26, 0, 0, 0.8);
  ctx.restore();
}

/** A snap trap baited with a corn kernel; sprung, its bar lies shut. */
export function drawSnapTrap(ctx, trap) {
  fillRoundRect(ctx, trap.x - 20, trap.y - 13, 40, 26, 4, PALETTE.ink);
  fillRoundRect(ctx, trap.x - 18, trap.y - 11, 36, 22, 3, '#c79a5b');
  const sprung = trap.sprungSeconds > 0;
  strokeRoundRect(ctx, trap.x - 14, sprung ? trap.y - 2 : trap.y - 9, 28, sprung ? 9 : 14, 3, '#9aa3ab', 3);
  for (let tooth = -10; tooth <= 10; tooth += 5) strokeLine(ctx, trap.x + tooth, trap.y - 9, trap.x + tooth, trap.y - 5, '#9aa3ab', 2);
  if (!sprung) fillEllipse(ctx, trap.x, trap.y + 2, 5, 4, PALETTE.mustard);
}

/** A rake lying tines-up in wait; stepped on, its handle stands straight up for a moment. */
export function drawRake(ctx, rake) {
  if (rake.sprungSeconds > 0) {
    strokeLine(ctx, rake.x, rake.y + 4, rake.x + 4, rake.y - 74, PALETTE.ink, 8);
    strokeLine(ctx, rake.x, rake.y + 4, rake.x + 4, rake.y - 74, '#b98b52', 5);
    strokeLine(ctx, rake.x - 16, rake.y + 6, rake.x + 16, rake.y + 6, '#8f979e', 6);
    return;
  }
  strokeLine(ctx, rake.x - 26, rake.y + 12, rake.x + 16, rake.y - 10, PALETTE.ink, 8);
  strokeLine(ctx, rake.x - 26, rake.y + 12, rake.x + 16, rake.y - 10, '#b98b52', 5);
  strokeLine(ctx, rake.x + 8, rake.y - 22, rake.x + 26, rake.y - 2, PALETTE.ink, 8);
  strokeLine(ctx, rake.x + 8, rake.y - 22, rake.x + 26, rake.y - 2, '#8f979e', 5);
  for (let tine = 0; tine < 4; tine += 1) {
    const baseX = rake.x + 9 + tine * 5.5;
    const baseY = rake.y - 21 + tine * 6;
    strokeLine(ctx, baseX, baseY, baseX + 6, baseY - 6, '#8f979e', 2.5);
  }
}
