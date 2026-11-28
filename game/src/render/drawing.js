// Small canvas helpers the art modules share: rounded boxes, outlined lettering, ellipses and a
// steady pseudo-random number per tile, so scenery scatters the same way every frame.
import { PALETTE } from '../config.js';

export function fillEllipse(ctx, x, y, radiusX, radiusY, colour, rotation = 0) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, Math.PI * 2);
  ctx.fill();
}

export function fillCircle(ctx, x, y, radius, colour) {
  fillEllipse(ctx, x, y, radius, radius, colour);
}

export function fillRoundRect(ctx, x, y, width, height, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

export function strokeRoundRect(ctx, x, y, width, height, radius, colour, lineWidth) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.stroke();
}

export function strokeLine(ctx, fromX, fromY, toX, toY, colour, lineWidth) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
}

/** Lettering with a dark outline, so it reads over any scenery. */
export function drawOutlinedText(ctx, text, x, y, { size = 24, font = TEXT_FONT, fill = PALETTE.cream, outline = PALETTE.ink, outlineWidth = 5, align = 'center', weight = 'bold' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (outlineWidth > 0) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** A steady number from 0 to 1 for a pair of whole numbers (a tile's column and row, say) and a salt. */
export function steadyRandom(a, b, salt = 0) {
  let hash = (a * 374761393 + b * 668265263 + salt * 2147483647) | 0;
  hash = (hash ^ (hash >>> 13)) * 1274126177;
  hash ^= hash >>> 16;
  return ((hash >>> 0) % 10000) / 10000;
}

/** A soft ground shadow under a character or a prop. */
export function drawGroundShadow(ctx, x, y, radiusX, radiusY = radiusX * 0.35) {
  fillEllipse(ctx, x, y, radiusX, radiusY, 'rgba(30, 15, 5, 0.28)');
}

/** A fallen autumn leaf: a pointed oval with a midrib, at an angle. */
export function drawLeaf(ctx, x, y, size, rotation, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.quadraticCurveTo(0, -size * 0.7, size, 0);
  ctx.quadraticCurveTo(0, size * 0.7, -size, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 25, 10, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();
  ctx.restore();
}

export const LEAF_COLOURS = [PALETTE.pumpkin, PALETTE.rust, PALETTE.mustard, PALETTE.cranberry, '#d99a2b'];

export const TITLE_FONT = 'Georgia, "Times New Roman", serif';

export const TEXT_FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
