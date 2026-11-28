// Tom the turkey, drawn from shapes: a striped tail fan, a round brown body, a pale blue head
// with a red snood and wattle, and big worried eyes. (x, y) is where his feet touch the ground.
import { PALETTE } from '../config.js';
import { drawGroundShadow, fillCircle, fillEllipse, strokeLine } from './drawing.js';

/**
 * Draw the turkey. `pose` says which way he faces (1 right, -1 left), how far through his stride
 * he is, and whether he is dashing, scared (the farmer is after him), stunned, or flapping in
 * triumph; `scale` sizes him for the title and end screens.
 */
export function drawTurkey(ctx, x, y, pose = {}, scale = 1) {
  const { facing = 1, stride = 0, moving = false, dashing = false, scared = false, stunned = false, cheering = false, shadow = true } = pose;
  const bob = moving ? Math.abs(Math.sin(stride)) * 4 : Math.sin(stride * 0.4) * 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (shadow) drawGroundShadow(ctx, 0, 0, 30);
  ctx.scale(facing, 1);
  if (dashing) ctx.rotate(0.2);
  ctx.translate(0, -bob);
  drawTailFan(ctx, stride, cheering);
  drawLegs(ctx, stride, moving, bob);
  drawBodyAndWing(ctx, stride, dashing || cheering);
  drawHead(ctx, stride, scared, stunned, cheering);
  ctx.restore();
}

function drawTailFan(ctx, stride, cheering) {
  const sway = Math.sin(stride * 0.5) * 0.04;
  for (let index = 0; index < FEATHER_COLOURS.length; index += 1) {
    const spread = cheering ? 0.36 : 0.3;
    const angle = -Math.PI * 0.5 - 0.95 + (index - 3) * spread + sway;
    ctx.save();
    ctx.translate(-12, -32);
    ctx.rotate(angle + Math.PI / 2);
    fillEllipse(ctx, 0, -30, 10, 26, PALETTE.ink);
    fillEllipse(ctx, 0, -30, 8, 24, FEATHER_COLOURS[index]);
    fillEllipse(ctx, 0, -46, 6.5, 7, PALETTE.cream);
    fillEllipse(ctx, 0, -37, 7.5, 3, 'rgba(43, 26, 18, 0.55)');
    ctx.restore();
  }
}

function drawLegs(ctx, stride, moving, bob) {
  const swing = moving ? Math.sin(stride) * 9 : 0;
  for (const side of [-1, 1]) {
    const footX = 2 + side * 7 + swing * side;
    strokeLine(ctx, 2 + side * 6, -14, footX, bob - 1, '#d9861f', 4);
    strokeLine(ctx, footX - 2, bob - 1, footX + 9, bob - 1, '#d9861f', 4);
  }
}

function drawBodyAndWing(ctx, stride, flapping) {
  fillEllipse(ctx, 0, -32, 29, 25, PALETTE.ink);
  fillEllipse(ctx, 0, -32, 26.5, 22.5, '#7a4a2a');
  fillEllipse(ctx, 6, -26, 17, 14, '#9a6238');
  const flap = flapping ? Math.sin(stride * 1.5) * 0.7 - 0.5 : 0;
  ctx.save();
  ctx.translate(-6, -36);
  ctx.rotate(flap);
  fillEllipse(ctx, 0, 6, 16, 12, PALETTE.ink);
  fillEllipse(ctx, 0, 6, 14, 10, '#5b3520');
  ctx.strokeStyle = '#9a6238';
  ctx.lineWidth = 2;
  for (let index = 0; index < 3; index += 1) {
    ctx.beginPath();
    ctx.arc(-6 + index * 6, 4, 6, 0.3, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHead(ctx, stride, scared, stunned, cheering) {
  // Neck
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -40);
  ctx.quadraticCurveTo(26, -50, 24, -64);
  ctx.stroke();
  ctx.strokeStyle = '#9fc4d6';
  ctx.lineWidth = 11;
  ctx.stroke();
  // Head
  fillCircle(ctx, 25, -68, 14.5, PALETTE.ink);
  fillCircle(ctx, 25, -68, 12.5, '#b5d6e4');
  // Beak
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(33, -74);
  ctx.lineTo(52, -65);
  ctx.lineTo(33, -58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2b632';
  ctx.beginPath();
  ctx.moveTo(35, -71);
  ctx.lineTo(48, -65);
  ctx.lineTo(35, -60);
  ctx.closePath();
  ctx.fill();
  // Snood over the beak, wattle under it (it swings as he runs)
  const swing = Math.sin(stride) * 3;
  fillEllipse(ctx, 40, -66, 4, 8, '#d7263d', -0.3);
  fillEllipse(ctx, 31 + swing * 0.4, -52, 6, 10, PALETTE.ink);
  fillEllipse(ctx, 31 + swing * 0.4, -52, 4.5, 8.5, '#d7263d');
  // Eyes
  const eyeRadius = scared ? 8 : 6.5;
  fillCircle(ctx, 28, -73, eyeRadius + 1.5, PALETTE.ink);
  fillCircle(ctx, 28, -73, eyeRadius, '#ffffff');
  if (stunned) {
    strokeLine(ctx, 24, -77, 32, -69, PALETTE.ink, 2.5);
    strokeLine(ctx, 32, -77, 24, -69, PALETTE.ink, 2.5);
  } else {
    fillCircle(ctx, scared ? 30 : 30.5, -73, scared ? 2.4 : 3.4, PALETTE.ink);
  }
  if (scared) {
    // A sweat drop flying off the back of his head.
    fillEllipse(ctx, 8, -82 - Math.abs(Math.sin(stride * 0.7)) * 5, 3, 5, '#bfe9ff', 0.5);
  }
  if (cheering) {
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(27, -84, 7, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
}

/** A small turkey head, for the HUD's life counter and the escape track. */
export function drawTurkeyIcon(ctx, x, y, size, alive = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 30, size / 30);
  ctx.globalAlpha = alive ? 1 : 0.28;
  for (let index = 0; index < 5; index += 1) {
    const angle = Math.PI + 0.35 + index * 0.6;
    fillEllipse(ctx, Math.cos(angle) * 11 - 2, Math.sin(angle) * 11 + 3, 5, 9, FEATHER_COLOURS[index], angle + Math.PI / 2);
  }
  fillCircle(ctx, 0, 4, 11, '#7a4a2a');
  fillCircle(ctx, 3, -5, 8, '#b5d6e4');
  ctx.fillStyle = '#f2b632';
  ctx.beginPath();
  ctx.moveTo(9, -7);
  ctx.lineTo(17, -3);
  ctx.lineTo(9, 0);
  ctx.closePath();
  ctx.fill();
  fillEllipse(ctx, 8, 3, 3, 5, '#d7263d');
  fillCircle(ctx, 5, -8, 3, '#ffffff');
  fillCircle(ctx, 6, -8, 1.5, PALETTE.ink);
  ctx.restore();
}

const FEATHER_COLOURS = [PALETTE.rust, PALETTE.mustard, PALETTE.pumpkin, PALETTE.cranberry, PALETTE.pumpkin, PALETTE.mustard, PALETTE.rust];
