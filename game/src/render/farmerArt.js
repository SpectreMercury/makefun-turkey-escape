// Farmer Hobbs: straw hat, bushy white moustache, plaid shirt and blue overalls. In the yard and
// the barn he swings a net; in the kitchen he wears an apron and waves a carving knife.
// (x, y) is where his boots touch the ground.
import { PALETTE } from '../config.js';
import { drawGroundShadow, drawOutlinedText, fillCircle, fillEllipse, fillRoundRect, strokeLine, TITLE_FONT } from './drawing.js';
import { drawCarvingKnife } from './hazardArt.js';

/**
 * Draw the farmer. `pose` gives the way he faces (1 right, -1 left), his stride, whether he is
 * walking, his mood ('calm', 'suspicious', 'angry' or 'happy'), what he holds ('net' or 'knife')
 * and whether he is winding up a throw.
 */
export function drawFarmer(ctx, x, y, pose = {}, scale = 1) {
  const { facing = 1, stride = 0, moving = false, mood = 'calm', holding = 'net', windup = 0, apron = false, shadow = true } = pose;
  const bob = moving ? Math.abs(Math.sin(stride)) * 4 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (shadow) drawGroundShadow(ctx, 0, 0, 34);
  ctx.scale(facing, 1);
  drawBootsAndLegs(ctx, stride, moving);
  ctx.translate(0, -bob);
  drawBackArm(ctx, stride, moving);
  drawOveralls(ctx, apron, facing);
  drawToolArm(ctx, stride, moving, mood, holding, windup);
  drawFace(ctx, mood);
  drawStrawHat(ctx);
  ctx.restore();
}

function drawBootsAndLegs(ctx, stride, moving) {
  const swing = moving ? Math.sin(stride) * 11 : 0;
  for (const side of [-1, 1]) {
    const footX = side * 10 + swing * side;
    strokeLine(ctx, side * 9, -34, footX, -8, PALETTE.ink, 17);
    strokeLine(ctx, side * 9, -34, footX, -8, '#3c5f8f', 13);
    fillRoundRect(ctx, footX - 9, -12, 24, 13, 6, PALETTE.ink);
    fillRoundRect(ctx, footX - 7, -10, 20, 9, 4, '#5a3a22');
  }
}

function drawBackArm(ctx, stride, moving) {
  const swing = moving ? Math.sin(stride) * 8 : 0;
  strokeLine(ctx, -18, -74, -27 - swing, -48, PALETTE.ink, 15);
  strokeLine(ctx, -18, -74, -27 - swing, -48, '#b8372e', 11);
  fillCircle(ctx, -27 - swing, -46, 7, '#f0b98d');
}

function drawOveralls(ctx, apron, facing) {
  // Plaid shirt
  fillRoundRect(ctx, -26, -88, 52, 52, 16, PALETTE.ink);
  fillRoundRect(ctx, -23.5, -85.5, 47, 47, 14, '#b8372e');
  ctx.strokeStyle = 'rgba(60, 10, 10, 0.5)';
  ctx.lineWidth = 2;
  for (let line = -16; line <= 16; line += 10) {
    ctx.beginPath();
    ctx.moveTo(line, -84);
    ctx.lineTo(line, -62);
    ctx.stroke();
  }
  // Overalls: bib and straps
  fillRoundRect(ctx, -24, -62, 48, 34, 10, PALETTE.ink);
  fillRoundRect(ctx, -21.5, -62, 43, 31.5, 8, '#4a76b0');
  fillRoundRect(ctx, -14, -76, 28, 20, 4, '#4a76b0');
  strokeLine(ctx, -12, -76, -17, -87, '#4a76b0', 6);
  strokeLine(ctx, 12, -76, 17, -87, '#4a76b0', 6);
  fillCircle(ctx, -11, -72, 3, PALETTE.mustard);
  fillCircle(ctx, 11, -72, 3, PALETTE.mustard);
  if (apron) {
    fillRoundRect(ctx, -17, -74, 34, 44, 6, '#f6ecd8');
    strokeLine(ctx, -10, -56, 10, -56, '#d9c9a8', 2);
    // Lettering must not mirror when he faces left: flip it back.
    ctx.save();
    ctx.scale(facing, 1);
    drawOutlinedText(ctx, 'CHEF', 0, -64, { size: 9, fill: PALETTE.cranberry, outlineWidth: 0 });
    ctx.restore();
  }
}

function drawToolArm(ctx, stride, moving, mood, holding, windup) {
  const raised = mood === 'angry' || mood === 'happy';
  const swing = moving ? Math.sin(stride) * 5 : 0;
  const lift = windup > 0 ? -34 : raised ? -18 + swing : swing;
  const handX = windup > 0 ? 8 : 36;
  const handY = -58 + lift;
  strokeLine(ctx, 18, -74, handX, handY, PALETTE.ink, 15);
  strokeLine(ctx, 18, -74, handX, handY, '#b8372e', 11);
  if (holding === 'knife') {
    drawCarvingKnife(ctx, handX + 2, handY - 2, windup > 0 ? -2.2 : -0.9 + swing * 0.02, 0.85);
  } else if (holding === 'net') {
    strokeLine(ctx, handX - 6, handY + 10, handX + 26, handY - 34, PALETTE.ink, 7);
    strokeLine(ctx, handX - 6, handY + 10, handX + 26, handY - 34, '#b98b52', 4);
    ctx.save();
    ctx.translate(handX + 34, handY - 46);
    ctx.rotate(0.6);
    ctx.fillStyle = 'rgba(255, 243, 214, 0.35)';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(43, 26, 18, 0.45)';
    ctx.lineWidth = 1.2;
    for (let line = -14; line <= 14; line += 7) {
      ctx.beginPath();
      ctx.moveTo(line, -13);
      ctx.lineTo(line, 13);
      ctx.moveTo(-18, line * 0.8);
      ctx.lineTo(18, line * 0.8);
      ctx.stroke();
    }
    ctx.restore();
  } else if (holding === 'fork') {
    strokeLine(ctx, handX, handY + 10, handX + 4, handY - 40, '#cfd6dc', 4);
    for (const prong of [-5, 0, 5]) strokeLine(ctx, handX + 4 + prong, handY - 40, handX + 4 + prong, handY - 54, '#cfd6dc', 2.5);
  }
  fillCircle(ctx, handX, handY, 8, PALETTE.ink);
  fillCircle(ctx, handX, handY, 6.5, '#f0b98d');
}

function drawFace(ctx, mood) {
  fillCircle(ctx, 2, -104, 21, PALETTE.ink);
  fillCircle(ctx, 2, -104, 19, '#f0b98d');
  // Ear and sideburn
  fillCircle(ctx, -15, -103, 5, '#e3a676');
  // Eyes and brows
  const angry = mood === 'angry';
  fillCircle(ctx, 7, -109, 4.5, '#ffffff');
  fillCircle(ctx, 17, -109, 4.5, '#ffffff');
  fillCircle(ctx, 8.5, -108.5, 2.2, PALETTE.ink);
  fillCircle(ctx, 18.5, -108.5, 2.2, PALETTE.ink);
  if (angry) {
    strokeLine(ctx, 1, -118, 11, -113, PALETTE.ink, 3.5);
    strokeLine(ctx, 23, -118, 14, -113, PALETTE.ink, 3.5);
  } else if (mood === 'suspicious') {
    strokeLine(ctx, 2, -116, 11, -116, PALETTE.ink, 3);
    strokeLine(ctx, 14, -119, 23, -117, PALETTE.ink, 3);
  } else {
    strokeLine(ctx, 2, -116, 11, -117, '#8a6a4a', 2.5);
    strokeLine(ctx, 14, -117, 23, -116, '#8a6a4a', 2.5);
  }
  // Nose and the big moustache
  fillCircle(ctx, 14, -101, 6, '#e58f73');
  fillEllipse(ctx, 6, -94, 11, 6.5, PALETTE.ink, 0.25);
  fillEllipse(ctx, 21, -94, 9, 6, PALETTE.ink, -0.25);
  fillEllipse(ctx, 6, -94, 9.5, 5, '#f4f0e6', 0.25);
  fillEllipse(ctx, 21, -94, 7.5, 4.5, '#f4f0e6', -0.25);
  if (mood === 'happy') {
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(13, -89, 6, 0, Math.PI);
    ctx.fill();
  } else if (mood === 'winded') {
    // Puffing: mouth wide open, sweat flying.
    fillEllipse(ctx, 13, -85, 6, 5, PALETTE.ink);
    fillEllipse(ctx, -12, -122, 3, 5, '#bfe9ff', 0.4);
    fillEllipse(ctx, 30, -112, 3, 5, '#bfe9ff', -0.4);
  } else if (angry) {
    fillEllipse(ctx, 13, -86, 5, 3.5, PALETTE.ink);
  }
}

function drawStrawHat(ctx) {
  fillEllipse(ctx, 2, -119, 35, 9.5, PALETTE.ink);
  fillEllipse(ctx, 2, -119, 33, 7.5, '#e3bb55');
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.ellipse(1, -121, 20, 19, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#edc968';
  ctx.beginPath();
  ctx.ellipse(1, -121, 17.5, 16.5, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = PALETTE.cranberry;
  ctx.fillRect(-16.5, -127, 35, 5);
  ctx.strokeStyle = 'rgba(120, 80, 20, 0.5)';
  ctx.lineWidth = 1.5;
  for (let line = -24; line <= 26; line += 8) {
    ctx.beginPath();
    ctx.moveTo(line, -123);
    ctx.lineTo(line + 3, -114);
    ctx.stroke();
  }
}

/** The mark over the farmer's hat that says what he is thinking: "?" when wary, "!" when he has seen the turkey. */
export function drawFarmerThought(ctx, x, y, mark, pulse) {
  const colour = mark === '!' ? '#e02b2b' : PALETTE.mustard;
  const size = 44 + Math.sin(pulse * 10) * 4;
  fillCircle(ctx, x, y, 22, 'rgba(43, 26, 18, 0.85)');
  fillCircle(ctx, x, y, 19, PALETTE.cream);
  drawOutlinedText(ctx, mark, x, y + 2, { size: size * 0.75, font: TITLE_FONT, fill: colour, outlineWidth: 0 });
}
