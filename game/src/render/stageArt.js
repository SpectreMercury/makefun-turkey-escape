// The scenery of each stage: grass and fallen leaves in the farmyard, planks and straw in the
// barn, checkered tiles and counters in the kitchen. The still parts are painted once per stage
// onto an offscreen canvas; hiding spots, the exit door and pickups are drawn fresh each frame.
import { PALETTE, TILE } from '../config.js';
import { tileAt } from '../stages.js';
import { drawLeaf, fillCircle, fillEllipse, fillRoundRect, LEAF_COLOURS, steadyRandom, strokeLine, strokeRoundRect, drawOutlinedText } from './drawing.js';

/** Paint a stage's floor, walls and solid props once, and return the canvas they are on. */
export function paintStageBackdrop(layout) {
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  const theme = THEMES[layout.id];
  for (let row = 0; row < layout.rows; row += 1) {
    for (let col = 0; col < layout.cols; col += 1) paintFloorTile(ctx, layout, theme, col, row);
  }
  for (let row = 0; row < layout.rows; row += 1) {
    for (let col = 0; col < layout.cols; col += 1) {
      const tile = tileAt(layout, col, row);
      if (tile === '#') paintWallTile(ctx, layout, theme, col, row);
      else if (tile === 'X') paintSolidProp(ctx, layout, col, row);
    }
  }
  if (layout.id === 'kitchen') paintKitchenWallJokes(ctx);
  return canvas;
}

/** On the kitchen wall: the chalkboard menu (one dish) and the calendar with the big day circled. */
function paintKitchenWallJokes(ctx) {
  for (const boardX of [16 * TILE + 22, 28 * TILE - 26]) {
    fillRoundRect(ctx, boardX, 14, 116, 86, 5, '#8d5a30');
    fillRoundRect(ctx, boardX + 6, 20, 104, 74, 3, '#2f3b36');
    drawOutlinedText(ctx, "TODAY'S MENU", boardX + 58, 34, { size: 12, fill: '#f6ecd8', outlineWidth: 0 });
    strokeLine(ctx, boardX + 16, 44, boardX + 100, 44, 'rgba(246, 236, 216, 0.6)', 1.5);
    drawOutlinedText(ctx, 'TURKEY', boardX + 58, 62, { size: 20, fill: '#ffd76a', outlineWidth: 0 });
    drawOutlinedText(ctx, '(if we catch it)', boardX + 58, 82, { size: 10, fill: '#f6ecd8', outlineWidth: 0, weight: 'italic' });
  }
  const calendarX = 7 * TILE + 8;
  fillRoundRect(ctx, calendarX, 16, 76, 84, 4, PALETTE.ink);
  fillRoundRect(ctx, calendarX + 3, 19, 70, 78, 3, '#fffaf0');
  ctx.fillStyle = PALETTE.cranberry;
  ctx.fillRect(calendarX + 3, 19, 70, 20);
  drawOutlinedText(ctx, 'NOVEMBER', calendarX + 38, 30, { size: 11, outlineWidth: 0 });
  drawOutlinedText(ctx, '26', calendarX + 38, 62, { size: 34, fill: PALETTE.ink, outlineWidth: 0 });
  ctx.strokeStyle = PALETTE.cranberry;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(calendarX + 38, 62, 28, 20, -0.1, 0, Math.PI * 2);
  ctx.stroke();
  drawOutlinedText(ctx, 'THANKSGIVING', calendarX + 38, 88, { size: 8, fill: PALETTE.cranberry, outlineWidth: 0 });
}

function paintFloorTile(ctx, layout, theme, col, row) {
  const x = col * TILE;
  const y = row * TILE;
  if (layout.id === 'kitchen') {
    ctx.fillStyle = (col + row) % 2 === 0 ? theme.floorA : theme.floorB;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = 'rgba(90, 50, 20, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    return;
  }
  if (layout.id === 'barn') {
    ctx.fillStyle = row % 2 === 0 ? theme.floorA : theme.floorB;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = 'rgba(70, 40, 15, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 0.5);
    ctx.lineTo(x + TILE, y + 0.5);
    ctx.moveTo(x, y + TILE / 2);
    ctx.lineTo(x + TILE, y + TILE / 2);
    const seam = steadyRandom(col, row, 1) * TILE;
    ctx.moveTo(x + seam, y);
    ctx.lineTo(x + seam, y + TILE / 2);
    ctx.stroke();
    for (let straw = 0; straw < 3; straw += 1) {
      const sx = x + steadyRandom(col, row, straw + 2) * TILE;
      const sy = y + steadyRandom(col, row, straw + 7) * TILE;
      strokeLine(ctx, sx, sy, sx + 12, sy - 4 + straw * 3, 'rgba(240, 205, 110, 0.75)', 2);
    }
    return;
  }
  ctx.fillStyle = (col + row) % 2 === 0 ? theme.floorA : theme.floorB;
  ctx.fillRect(x, y, TILE, TILE);
  if (steadyRandom(col, row, 3) < 0.3) fillEllipse(ctx, x + 32, y + 34, 30, 22, 'rgba(160, 120, 70, 0.35)');
  for (let tuft = 0; tuft < 2; tuft += 1) {
    const tx = x + 8 + steadyRandom(col, row, tuft + 11) * 48;
    const ty = y + 12 + steadyRandom(col, row, tuft + 17) * 44;
    strokeLine(ctx, tx, ty, tx - 3, ty - 8, '#6f7d33', 2);
    strokeLine(ctx, tx, ty, tx + 3, ty - 9, '#6f7d33', 2);
  }
  if (steadyRandom(col, row, 5) < 0.55) {
    const lx = x + 10 + steadyRandom(col, row, 23) * 44;
    const ly = y + 10 + steadyRandom(col, row, 29) * 44;
    drawLeaf(ctx, lx, ly, 8, steadyRandom(col, row, 31) * 6, LEAF_COLOURS[Math.floor(steadyRandom(col, row, 37) * LEAF_COLOURS.length)]);
  }
}

/** A wall block seen from a little above: a lighter top and, where floor lies below it, a darker front. */
function paintWallTile(ctx, layout, theme, col, row) {
  const x = col * TILE;
  const y = row * TILE;
  const openBelow = tileAt(layout, col, row + 1) !== '#' && tileAt(layout, col, row + 1) !== 'O';
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(x, y, TILE, TILE);
  if (layout.id === 'kitchen') {
    // Wallpaper with a dot pattern over a wainscot.
    for (let dot = 0; dot < 4; dot += 1) fillCircle(ctx, x + 16 + (dot % 2) * 32, y + 12 + Math.floor(dot / 2) * 22, 3, 'rgba(200, 90, 50, 0.45)');
    if (openBelow) {
      ctx.fillStyle = theme.wallFront;
      ctx.fillRect(x, y + 40, TILE, 24);
      strokeLine(ctx, x, y + 40, x + TILE, y + 40, theme.wallLine, 3);
      strokeLine(ctx, x + 32, y + 42, x + 32, y + TILE, 'rgba(90, 60, 30, 0.4)', 2);
    }
    return;
  }
  if (openBelow) {
    ctx.fillStyle = theme.wallFront;
    ctx.fillRect(x, y + 22, TILE, TILE - 22);
  }
  ctx.strokeStyle = theme.wallLine;
  ctx.lineWidth = 2.5;
  for (let board = 0; board <= TILE; board += 16) {
    ctx.beginPath();
    ctx.moveTo(x + board, y + (openBelow ? 22 : 0));
    ctx.lineTo(x + board, y + TILE);
    ctx.stroke();
  }
  if (openBelow) {
    strokeLine(ctx, x, y + 22, x + TILE, y + 22, theme.wallLine, 3);
    if (layout.id === 'barn') strokeLine(ctx, x, y + 44, x + TILE, y + 44, '#f3e6c8', 4);
    else {
      fillCircle(ctx, x + 8, y + 32, 2, theme.wallLine);
      fillCircle(ctx, x + 40, y + 52, 2, theme.wallLine);
    }
  }
}

/** A solid prop: hay bales in the yard, barrels and crates in the barn, counters in the kitchen. */
function paintSolidProp(ctx, layout, col, row) {
  const x = col * TILE;
  const y = row * TILE;
  const pick = steadyRandom(col, row, 41);
  if (layout.id === 'kitchen') {
    fillRoundRect(ctx, x, y, TILE, TILE, 3, PALETTE.ink);
    ctx.fillStyle = '#f7efe0';
    ctx.fillRect(x + 1, y + 2, TILE - 2, 26);
    ctx.fillStyle = '#5f8a8b';
    ctx.fillRect(x + 1, y + 28, TILE - 2, TILE - 30);
    strokeRoundRect(ctx, x + 7, y + 34, TILE - 14, TILE - 42, 3, '#3f6566', 2.5);
    fillCircle(ctx, x + TILE - 14, y + 45, 3, PALETTE.mustard);
    if (pick < 0.3) drawPumpkinPie(ctx, x + 32, y + 14);
    else if (pick < 0.5) drawPumpkin(ctx, x + 32, y + 16, 0.7);
    else if (pick < 0.65) drawCookingPot(ctx, x + 32, y + 14);
    return;
  }
  if (layout.id === 'barn' && pick < 0.5) {
    fillRoundRect(ctx, x + 5, y + 2, TILE - 10, TILE - 4, 14, PALETTE.ink);
    fillRoundRect(ctx, x + 8, y + 5, TILE - 16, TILE - 10, 11, '#8d5a30');
    fillEllipse(ctx, x + 32, y + 12, 21, 8, '#a87242');
    strokeLine(ctx, x + 9, y + 26, x + TILE - 9, y + 26, '#4b4f55', 4);
    strokeLine(ctx, x + 9, y + 48, x + TILE - 9, y + 48, '#4b4f55', 4);
    return;
  }
  // A hay bale: golden block, darker front, two straps.
  fillRoundRect(ctx, x + 1, y + 1, TILE - 2, TILE - 2, 7, PALETTE.ink);
  fillRoundRect(ctx, x + 4, y + 4, TILE - 8, TILE - 8, 5, '#d9a93f');
  ctx.fillStyle = '#ecc75d';
  ctx.fillRect(x + 4, y + 4, TILE - 8, 20);
  for (let straw = 0; straw < 7; straw += 1) {
    const sx = x + 8 + steadyRandom(col, row, straw + 50) * 44;
    const sy = y + 28 + steadyRandom(col, row, straw + 60) * 26;
    strokeLine(ctx, sx, sy, sx + 8, sy + 1, 'rgba(120, 80, 20, 0.5)', 1.5);
  }
  strokeLine(ctx, x + 20, y + 4, x + 20, y + TILE - 4, PALETTE.cranberry, 3);
  strokeLine(ctx, x + 44, y + 4, x + 44, y + TILE - 4, PALETTE.cranberry, 3);
  if (layout.id === 'farmyard' && pick < 0.35) drawPumpkin(ctx, x + 32, y + 14, 0.8);
}

export function drawPumpkin(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  fillEllipse(ctx, 0, 0, 20, 15, PALETTE.ink);
  fillEllipse(ctx, -8, 0, 9, 12.5, '#e06c14');
  fillEllipse(ctx, 8, 0, 9, 12.5, '#e06c14');
  fillEllipse(ctx, 0, 0, 9, 13, PALETTE.pumpkin);
  fillRoundRect(ctx, -2.5, -19, 5, 8, 2, '#5f7a2a');
  ctx.restore();
}

function drawPumpkinPie(ctx, x, y) {
  fillEllipse(ctx, x, y, 21, 9, PALETTE.ink);
  fillEllipse(ctx, x, y, 19, 7.5, '#e0b070');
  fillEllipse(ctx, x, y, 14, 5, '#c9641c');
  fillCircle(ctx, x, y, 3, PALETTE.cream);
}

function drawCookingPot(ctx, x, y) {
  fillRoundRect(ctx, x - 16, y - 8, 32, 18, 5, PALETTE.ink);
  fillRoundRect(ctx, x - 14, y - 6, 28, 14, 4, '#7d8791');
  fillEllipse(ctx, x, y - 7, 15, 4, '#aab3bb');
  strokeLine(ctx, x - 20, y - 2, x - 16, y - 2, PALETTE.ink, 4);
  strokeLine(ctx, x + 16, y - 2, x + 20, y - 2, PALETTE.ink, 4);
}

/**
 * A hiding spot, drawn over whatever stands in it: a pile of leaves in the yard, loose hay in
 * the barn, a table under a long checked cloth in the kitchen. `rustle` (0 to 1) shakes it.
 */
export function drawHidingSpot(ctx, stageId, hide, rustle, time) {
  const shake = rustle > 0 ? Math.sin(time * 40) * 3 * rustle : 0;
  const x = hide.x + shake;
  const y = hide.y;
  if (stageId === 'kitchen') {
    fillRoundRect(ctx, x - 34, y - 30, 68, 58, 6, PALETTE.ink);
    fillRoundRect(ctx, x - 31, y - 27, 62, 52, 4, '#f6ecd8');
    ctx.fillStyle = 'rgba(200, 50, 50, 0.55)';
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        if ((row + col) % 2 === 0) ctx.fillRect(x - 31 + col * 12.4, y - 27 + row * 13, 12.4, 13);
      }
    }
    fillRoundRect(ctx, x - 37, y - 36, 74, 14, 5, PALETTE.ink);
    fillRoundRect(ctx, x - 35, y - 34, 70, 10, 4, '#a9743f');
    return;
  }
  const colours = stageId === 'barn' ? ['#e3bb55', '#d9a93f', '#f0d27a', '#c9952e'] : LEAF_COLOURS;
  fillEllipse(ctx, x, y + 14, 38, 16, 'rgba(30, 15, 5, 0.3)');
  fillEllipse(ctx, x, y + 2, 36, 26, PALETTE.ink);
  fillEllipse(ctx, x, y + 2, 33.5, 23.5, colours[1]);
  for (let piece = 0; piece < 16; piece += 1) {
    const px = x + (steadyRandom(hide.col, hide.row, piece + 70) - 0.5) * 58;
    const py = y - 14 + steadyRandom(hide.col, hide.row, piece + 90) * 32;
    const colour = colours[piece % colours.length];
    if (stageId === 'barn') strokeLine(ctx, px - 8, py + 3, px + 8, py - 3 + (piece % 3) * 3, colour, 3);
    else drawLeaf(ctx, px, py, 9, steadyRandom(hide.col, hide.row, piece + 110) * 6, colour);
  }
}

/** The stage's exit door on the right-hand wall: padlocked until the key is found, then open and glowing. */
export function drawExitDoor(ctx, exits, open, time) {
  if (exits.length === 0) return;
  const top = exits[0].y - TILE / 2;
  const left = exits[0].x - TILE / 2;
  const height = exits.length * TILE;
  fillRoundRect(ctx, left - 4, top - 6, TILE + 4, height + 12, 6, PALETTE.ink);
  if (open) {
    const glow = 0.75 + Math.sin(time * 4) * 0.2;
    ctx.fillStyle = `rgba(255, 236, 160, ${glow})`;
    ctx.fillRect(left, top, TILE, height);
    ctx.fillStyle = 'rgba(255, 236, 160, 0.25)';
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left - 150, top - 40);
    ctx.lineTo(left - 150, top + height + 40);
    ctx.lineTo(left, top + height);
    ctx.fill();
    drawOutlinedText(ctx, 'EXIT', left + TILE / 2, top - 22, { size: 20, fill: '#b9f08a' });
    const bounce = Math.sin(time * 6) * 6;
    drawOutlinedText(ctx, '➜', left - 44 + bounce, top + height / 2, { size: 40, fill: '#b9f08a' });
    return;
  }
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(left, top, TILE, height);
  for (let board = 12; board < TILE; board += 14) strokeLine(ctx, left + board, top + 2, left + board, top + height - 2, '#4b2c17', 2.5);
  strokeLine(ctx, left + 4, top + height * 0.25, left + TILE - 4, top + height * 0.25, '#3b3b44', 6);
  strokeLine(ctx, left + 4, top + height * 0.75, left + TILE - 4, top + height * 0.75, '#3b3b44', 6);
  // Padlock
  const lockX = left + 16;
  const lockY = top + height / 2;
  strokeRoundRect(ctx, lockX - 8, lockY - 20, 16, 22, 8, '#b9bec6', 4);
  fillRoundRect(ctx, lockX - 13, lockY - 8, 26, 22, 4, PALETTE.ink);
  fillRoundRect(ctx, lockX - 11, lockY - 6, 22, 18, 3, PALETTE.mustard);
  fillCircle(ctx, lockX, lockY + 2, 3, PALETTE.ink);
  drawOutlinedText(ctx, 'LOCKED', left + TILE / 2, top - 22, { size: 18, fill: '#ffb3a0' });
}

/** A cob of corn, bobbing: the points to pick up. */
export function drawCornCob(ctx, x, y, time) {
  const bob = Math.sin(time * 4 + x * 0.05) * 3;
  fillEllipse(ctx, x, y + 14, 12, 4, 'rgba(30, 15, 5, 0.25)');
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.35);
  fillEllipse(ctx, -6, 6, 7, 15, '#5f7a2a', -0.5);
  fillEllipse(ctx, 6, 6, 7, 15, '#6f8f30', 0.5);
  fillEllipse(ctx, 0, -2, 9.5, 17, PALETTE.ink);
  fillEllipse(ctx, 0, -2, 7.5, 15, '#f4c531');
  ctx.fillStyle = 'rgba(190, 120, 10, 0.55)';
  for (let row = -12; row <= 8; row += 5) {
    for (let col = -4; col <= 4; col += 4) ctx.fillRect(col - 1, row, 2, 2);
  }
  ctx.restore();
}

/** The key that unlocks the stage's door, glinting. */
export function drawDoorKey(ctx, x, y, time) {
  const bob = Math.sin(time * 3) * 4;
  const shine = 0.5 + Math.sin(time * 5) * 0.3;
  fillCircle(ctx, x, y + bob, 30, `rgba(255, 236, 140, ${shine * 0.45})`);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.5);
  strokeLine(ctx, -2, 0, 20, 0, PALETTE.ink, 9);
  strokeLine(ctx, 14, 0, 14, 9, PALETTE.ink, 8);
  strokeLine(ctx, 20, 0, 20, 8, PALETTE.ink, 8);
  fillCircle(ctx, -10, 0, 12, PALETTE.ink);
  fillCircle(ctx, -10, 0, 9.5, '#ffd23f');
  fillCircle(ctx, -10, 0, 4, PALETTE.ink);
  strokeLine(ctx, -2, 0, 20, 0, '#ffd23f', 5);
  strokeLine(ctx, 14, 0, 14, 8, '#ffd23f', 4);
  strokeLine(ctx, 20, 0, 20, 7, '#ffd23f', 4);
  ctx.restore();
  drawOutlinedText(ctx, 'KEY', x, y - 34 + bob, { size: 15, fill: '#ffe68a', outlineWidth: 4 });
}

/** An acorn: one more decoy to throw. */
export function drawAcorn(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  fillEllipse(ctx, 0, 3, 8.5, 10.5, PALETTE.ink);
  fillEllipse(ctx, 0, 3, 6.5, 8.5, '#b9773a');
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.ellipse(0, -3, 9.5, 7, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#6b4226';
  ctx.beginPath();
  ctx.ellipse(0, -3, 7.5, 5, 0, Math.PI, 0);
  ctx.fill();
  strokeLine(ctx, 0, -9, 1, -12, PALETTE.ink, 2.5);
  ctx.restore();
}

/** A golden feather: an extra life. */
export function drawGoldenFeather(ctx, x, y, time) {
  const bob = Math.sin(time * 3.5) * 4;
  fillCircle(ctx, x, y + bob, 26, 'rgba(255, 236, 140, 0.35)');
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(0.6);
  fillEllipse(ctx, 0, 0, 9, 22, PALETTE.ink);
  fillEllipse(ctx, 0, 0, 7, 20, '#ffd23f');
  strokeLine(ctx, 0, -18, 0, 26, '#fff3b8', 2);
  ctx.restore();
  drawOutlinedText(ctx, '+1', x + 20, y - 20 + bob, { size: 15, fill: '#ffe68a', outlineWidth: 4 });
}

const THEMES = {
  farmyard: { floorA: '#8c9a45', floorB: '#84923f', wallTop: '#a9743f', wallFront: '#7c5029', wallLine: '#4f3018' },
  barn: { floorA: '#b98a54', floorB: '#ad7f4b', wallTop: '#b8372e', wallFront: '#8f2620', wallLine: '#5e1512' },
  kitchen: { floorA: '#f3e3c2', floorB: '#d98f5c', wallTop: '#f0d9a8', wallFront: '#c8ad7a', wallLine: '#8a7045' },
};
