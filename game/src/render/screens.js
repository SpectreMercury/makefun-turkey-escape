// The screens around a run: the title, each stage's intro card, the pause card, the "gotcha"
// banner, the stage-clear tally, and the two endings: dinner is served, or the turkey got away.
import { PALETTE, VIEW } from '../config.js';
import { formatSeconds, gradeEscape } from '../scoring.js';
import { STAGES } from '../stages.js';
import { drawLeaf, drawOutlinedText, fillCircle, fillEllipse, fillRoundRect, LEAF_COLOURS, steadyRandom, strokeLine, strokeRoundRect, TEXT_FONT, TITLE_FONT } from './drawing.js';
import { drawFarmer } from './farmerArt.js';
import { drawCarvingKnife, drawOven } from './hazardArt.js';
import { drawCard } from './hud.js';
import { drawPumpkin } from './stageArt.js';
import { drawTurkey } from './turkeyArt.js';

/** The title screen: the turkey fleeing the farmer and his knife, the oven roaring behind them. */
export function drawTitleScreen(ctx, time, best) {
  drawDuskSky(ctx, 430);
  drawFarmHills(ctx, 430);
  // The kitchen's oven, door open and roaring, waits at the left.
  fillRoundRect(ctx, 30, 380, 250, 270, 10, 'rgba(43, 26, 18, 0.35)');
  drawOven(ctx, 155, 520, 1, time, 3.4);
  drawFlameTongues(ctx, 155, 610, time);
  drawOutlinedText(ctx, 'PREHEATED!', 155, 372, { size: 22, fill: '#ffb347' });

  const stride = time * 13;
  // A thrown carving knife whistles after the turkey.
  drawCarvingKnife(ctx, 660, 520 + Math.sin(time * 5) * 6, 0.12 + Math.sin(time * 3) * 0.08, 1.7);
  for (let streak = 0; streak < 3; streak += 1) strokeLine(ctx, 540 - streak * 18, 508 + streak * 14, 610 - streak * 18, 508 + streak * 14, 'rgba(255, 243, 214, 0.75)', 4);
  drawFarmer(ctx, 470, 668, { facing: 1, stride, moving: true, mood: 'angry', holding: 'knife', apron: true }, 2.1);
  drawTurkey(ctx, 900, 668, { facing: 1, stride, moving: true, dashing: true, scared: true }, 2.5);
  for (let feather = 0; feather < 5; feather += 1) {
    const drift = (time * 0.6 + feather * 0.2) % 1;
    fillEllipse(ctx, 790 - drift * 190, 560 + Math.sin(feather * 3 + time * 3) * 50, 6, 15, [PALETTE.rust, PALETTE.mustard, PALETTE.cream][feather % 3], drift * 5 + feather);
  }
  drawPumpkin(ctx, 1160, 650, 2.6);
  drawPumpkin(ctx, 1228, 672, 1.7);
  drawFallingLeaves(ctx, time, 26);

  drawGameTitle(ctx, 'GOBBLE GETAWAY', 112, 118);
  drawRibbon(ctx, 'The Great Thanksgiving Escape', 205, 560);
  const pulse = 1 + Math.sin(time * 5) * 0.04;
  ctx.save();
  ctx.translate(VIEW.width / 2, 286);
  ctx.scale(pulse, pulse);
  fillRoundRect(ctx, -250, -27, 500, 54, 27, PALETTE.ink);
  fillRoundRect(ctx, -245, -22, 490, 44, 22, PALETTE.pumpkin);
  drawOutlinedText(ctx, 'PRESS ENTER OR CLICK TO RUN!', 0, 1, { size: 26, outlineWidth: 4 });
  ctx.restore();

  fillRoundRect(ctx, 250, 680, 780, 34, 17, 'rgba(43, 26, 18, 0.82)');
  drawOutlinedText(ctx, 'WASD / ARROWS move   ·   SPACE dash   ·   CLICK throw acorn decoy   ·   hide in leaf piles   ·   P pause   ·   M mute', VIEW.width / 2, 697, { size: 13, outlineWidth: 0 });
  if (best > 0) drawOutlinedText(ctx, `BEST  ${best}`, 1260, 26, { size: 20, align: 'right', fill: PALETTE.mustard });
}

/** The caught ending: the turkey on the platter, the farmer with knife and grin. */
export function drawDinnerScreen(ctx, world, best, time) {
  // Dining room: cranberry wallpaper, a long table under a white cloth.
  ctx.fillStyle = '#5a1420';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let stripe = 0; stripe < 22; stripe += 1) {
    ctx.fillStyle = stripe % 2 === 0 ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 200, 120, 0.05)';
    ctx.fillRect(stripe * 60, 0, 60, VIEW.height);
  }
  fillCircle(ctx, 640, 420, 330, 'rgba(255, 210, 120, 0.16)');
  fillRoundRect(ctx, -20, 560, VIEW.width + 40, 200, 0, PALETTE.ink);
  fillRoundRect(ctx, -20, 566, VIEW.width + 40, 200, 0, '#f6ecd8');
  ctx.fillStyle = 'rgba(200, 50, 50, 0.3)';
  for (let check = 0; check < 34; check += 1) if (check % 2 === 0) ctx.fillRect(check * 40, 566, 40, 22);

  // The oven that waited, glowing behind the farmer.
  drawOven(ctx, 1172, 452, 1, time, 2.4);
  // Platter, turkey on it, cloche lifted above.
  const platterX = 600;
  fillEllipse(ctx, platterX, 575, 250, 44, PALETTE.ink);
  fillEllipse(ctx, platterX, 572, 242, 38, '#cfd6dc');
  fillEllipse(ctx, platterX, 568, 190, 26, '#eef2f4');
  drawTurkey(ctx, platterX, 566, { facing: 1, stride: time * 3, scared: true, shadow: false }, 2.2);
  drawPumpkin(ctx, platterX - 160, 560, 1.2);
  fillCircle(ctx, platterX + 160, 558, 14, PALETTE.cranberry);
  fillCircle(ctx, platterX + 182, 564, 12, '#b5283a');
  const lift = Math.sin(time * 2) * 8;
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.ellipse(platterX, 330 + lift, 180, 140, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(207, 214, 220, 0.92)';
  ctx.beginPath();
  ctx.ellipse(platterX, 330 + lift, 172, 132, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.ellipse(platterX - 60, 280 + lift, 28, 54, 0.5, 0, Math.PI * 2);
  ctx.fill();
  fillCircle(ctx, platterX, 192 + lift, 16, PALETTE.ink);
  fillCircle(ctx, platterX, 192 + lift, 12, '#cfd6dc');
  drawFarmer(ctx, 990, 640, { facing: -1, stride: time * 4, mood: 'happy', holding: 'knife', apron: true, shadow: false }, 2.5);

  drawGameTitle(ctx, 'DINNER IS SERVED', 72, 84);
  const where = `${CAUGHT_BY[world.caughtBy] ?? 'Caught'} in ${world.layout.name}`;
  drawRibbon(ctx, where, 142, 520);
  drawRunReport(ctx, [
    { label: 'SCORE', value: String(world.score.total) },
    { label: 'CORN', value: String(world.score.corn) },
    { label: 'TIME', value: formatSeconds(world.score.seconds) },
    { label: 'BEST', value: String(best) },
  ], 150, 200);
  drawRestartPrompt(ctx, 'PRESS ENTER TO TRY AGAIN', 662, time);
}

/** The escaped ending: the turkey on a sunrise hill, the farmer shaking his fist far behind. */
export function drawEscapedScreen(ctx, world, best, time) {
  const horizon = 400;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#f08a3c');
  sky.addColorStop(0.6, '#ffc861');
  sky.addColorStop(1, '#fff0b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, horizon + 40);
  for (let ray = 0; ray < 12; ray += 1) {
    const angle = Math.PI + (ray / 11) * Math.PI + Math.sin(time * 0.5) * 0.03;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(900, horizon);
    ctx.lineTo(900 + Math.cos(angle - 0.06) * 900, horizon + Math.sin(angle - 0.06) * 900);
    ctx.lineTo(900 + Math.cos(angle + 0.06) * 900, horizon + Math.sin(angle + 0.06) * 900);
    ctx.fill();
  }
  fillCircle(ctx, 900, horizon, 120, '#fff6c9');
  drawFarmHills(ctx, horizon);
  // The farmer, small and far away at the fence, still waving his knife.
  drawFarmer(ctx, 210, 500, { facing: 1, stride: time * 16, moving: true, mood: 'angry', holding: 'knife', apron: true }, 1.0);
  drawOutlinedText(ctx, 'COME BACK!', 250, 352 + Math.sin(time * 9) * 3, { size: 20, fill: '#ffb3a0' });
  // The hero on the hill, wings up.
  fillEllipse(ctx, 930, 735, 420, 150, '#6f8f30');
  fillEllipse(ctx, 930, 742, 400, 140, '#86a63b');
  drawSignpost(ctx, 1130, 606);
  drawTurkey(ctx, 900, 612 - Math.abs(Math.sin(time * 6)) * 22, { facing: -1, stride: time * 10, cheering: true }, 2.4);
  drawFallingLeaves(ctx, time, 22);

  drawGameTitle(ctx, 'YOU ESCAPED!', 88, 104);
  const result = gradeEscape(world.score.total, true);
  drawRibbon(ctx, `${result.title}  ·  No turkey on the table this year`, 168, 760);
  // Grade badge
  fillCircle(ctx, 130, 268, 64, PALETTE.ink);
  fillCircle(ctx, 130, 268, 58, PALETTE.cranberry);
  fillCircle(ctx, 130, 268, 48, '#fbeccb');
  drawOutlinedText(ctx, result.grade, 130, 272, { size: 74, font: TITLE_FONT, fill: PALETTE.pumpkin, outlineWidth: 8 });
  drawOutlinedText(ctx, 'GRADE', 130, 346, { size: 16, fill: PALETTE.cream });
  drawStatBoxes(ctx, [
    { label: 'SCORE', value: String(world.score.total) },
    { label: 'CORN', value: String(world.score.corn) },
    { label: 'TIME', value: formatSeconds(world.score.seconds) },
    { label: 'TIMES SPOTTED', value: String(world.score.timesSpotted) },
    { label: 'BEST', value: String(best) },
  ], 720, 268);
  drawRestartPrompt(ctx, 'PRESS ENTER TO RUN AGAIN', 662, time);
}

/** The card that opens a stage: its number, name and what to do there. */
export function drawStageIntro(ctx, stageIndex, seconds) {
  const stage = STAGES[stageIndex];
  const slide = Math.min(1, seconds * 3);
  ctx.save();
  ctx.globalAlpha = slide;
  const top = drawCard(ctx, 760, 250);
  drawOutlinedText(ctx, `STAGE ${stageIndex + 1} OF ${STAGES.length}`, VIEW.width / 2, top + 48, { size: 22, fill: PALETTE.cranberry, outlineWidth: 0 });
  drawOutlinedText(ctx, stage.name, VIEW.width / 2, top + 108, { size: 62, font: TITLE_FONT, fill: PALETTE.pumpkin, outlineWidth: 8 });
  drawOutlinedText(ctx, stage.blurb, VIEW.width / 2, top + 172, { size: 21, fill: PALETTE.ink, outlineWidth: 0 });
  drawOutlinedText(ctx, 'Hide in piles  ·  Break his line of sight  ·  Click to throw an acorn decoy', VIEW.width / 2, top + 212, { size: 15, fill: PALETTE.bark, outlineWidth: 0 });
  ctx.restore();
}

export function drawPauseCard(ctx) {
  const top = drawCard(ctx, 560, 290);
  drawOutlinedText(ctx, 'PAUSED', VIEW.width / 2, top + 62, { size: 54, font: TITLE_FONT, fill: PALETTE.pumpkin, outlineWidth: 8 });
  const lines = ['WASD / Arrows: move      SPACE: feather dash', 'Click: throw an acorn to lure the farmer', 'Leaf piles, hay and tables hide you (unless he sees you dive in)', 'P or ESC: resume      M: mute      ENTER: back to title'];
  lines.forEach((line, index) => drawOutlinedText(ctx, line, VIEW.width / 2, top + 126 + index * 36, { size: 17, fill: PALETTE.ink, outlineWidth: 0 }));
}

/** The moment the farmer's net comes down: a red banner while the world holds still. */
export function drawGotchaBanner(ctx, livesLeft, seconds) {
  const drop = Math.min(1, seconds * 5);
  ctx.fillStyle = `rgba(150, 20, 20, ${0.35 * drop})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.translate(VIEW.width / 2, 330);
  ctx.rotate(-0.05);
  ctx.scale(0.6 + drop * 0.4, 0.6 + drop * 0.4);
  fillRoundRect(ctx, -330, -70, 660, 140, 20, PALETTE.ink);
  fillRoundRect(ctx, -322, -62, 644, 124, 16, PALETTE.cranberry);
  drawOutlinedText(ctx, 'GOTCHA!', 0, -14, { size: 78, font: TITLE_FONT, outlineWidth: 10 });
  drawOutlinedText(ctx, livesLeft === 1 ? 'Last life! Back to the start of the stage...' : `${livesLeft} lives left. Back to the start of the stage...`, 0, 40, { size: 20, outlineWidth: 0 });
  ctx.restore();
}

/** The tally after a stage's door: each bonus line, then the running score. */
export function drawStageClearTally(ctx, world) {
  const lines = world.tally;
  const top = drawCard(ctx, 640, 190 + lines.length * 40);
  const last = world.stageIndex === STAGES.length - 1;
  drawOutlinedText(ctx, last ? 'OUT THE BACK DOOR!' : `${world.layout.name.toUpperCase()} CLEARED!`, VIEW.width / 2, top + 54, { size: 40, font: TITLE_FONT, fill: PALETTE.pumpkin, outlineWidth: 7 });
  lines.forEach((line, index) => {
    if (world.phaseSeconds < 0.4 + index * 0.35) return;
    const y = top + 112 + index * 40;
    drawOutlinedText(ctx, line.label, VIEW.width / 2 - 270, y, { size: 21, align: 'left', fill: PALETTE.ink, outlineWidth: 0 });
    drawOutlinedText(ctx, `+${line.points}`, VIEW.width / 2 + 270, y, { size: 23, align: 'right', fill: PALETTE.cranberry, outlineWidth: 0 });
  });
  drawOutlinedText(ctx, `SCORE  ${world.score.total}`, VIEW.width / 2, top + 132 + lines.length * 40, { size: 28, fill: PALETTE.ink, outlineWidth: 0 });
}

/** A hint shown in a corner when the game is muted. */
export function drawMutedMark(ctx) {
  ctx.font = `bold 13px ${TEXT_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.8)';
  ctx.fillText('MUTED (M)', VIEW.width - 14, VIEW.height - 12);
  strokeRoundRect(ctx, VIEW.width - 100, VIEW.height - 28, 92, 22, 8, 'rgba(255, 243, 214, 0.4)', 1.5);
}

function drawGameTitle(ctx, text, y, size) {
  ctx.save();
  ctx.font = `bold ${size}px ${TITLE_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 26;
  ctx.strokeText(text, VIEW.width / 2, y + 8);
  ctx.strokeStyle = PALETTE.cranberry;
  ctx.lineWidth = 14;
  ctx.strokeText(text, VIEW.width / 2, y);
  const fill = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  fill.addColorStop(0, '#fff6dc');
  fill.addColorStop(0.55, '#ffd76a');
  fill.addColorStop(1, PALETTE.pumpkin);
  ctx.fillStyle = fill;
  ctx.fillText(text, VIEW.width / 2, y);
  ctx.restore();
}

function drawRibbon(ctx, text, y, width) {
  const x = VIEW.width / 2;
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(x - width / 2 - 26, y - 22);
  ctx.lineTo(x + width / 2 + 26, y - 22);
  ctx.lineTo(x + width / 2 + 8, y);
  ctx.lineTo(x + width / 2 + 26, y + 22);
  ctx.lineTo(x - width / 2 - 26, y + 22);
  ctx.lineTo(x - width / 2 - 8, y);
  ctx.closePath();
  ctx.fill();
  fillRoundRect(ctx, x - width / 2, y - 18, width, 36, 4, PALETTE.cranberry);
  drawOutlinedText(ctx, text, x, y + 1, { size: 24, font: TITLE_FONT, outlineWidth: 0, weight: 'italic bold' });
}

function drawDuskSky(ctx, horizon) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, PALETTE.dusk);
  sky.addColorStop(0.55, '#b84a3a');
  sky.addColorStop(1, '#f6b44a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, horizon);
  fillCircle(ctx, 1010, horizon - 10, 150, 'rgba(255, 228, 150, 0.25)');
  fillCircle(ctx, 1010, horizon - 10, 112, '#ffe08a');
}

/** Rolling autumn fields with the farmhouse on its hill, below a horizon line. */
function drawFarmHills(ctx, horizon) {
  fillEllipse(ctx, 300, horizon + 70, 620, 130, '#6b3d2a');
  fillEllipse(ctx, 1050, horizon + 80, 560, 120, '#7a4a2a');
  // Farmhouse silhouette with a lit kitchen window and a smoking chimney.
  ctx.fillStyle = '#3a2218';
  ctx.fillRect(330, horizon - 92, 110, 70);
  ctx.beginPath();
  ctx.moveTo(318, horizon - 90);
  ctx.lineTo(385, horizon - 140);
  ctx.lineTo(452, horizon - 90);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(412, horizon - 150, 16, 40);
  fillRoundRect(ctx, 350, horizon - 72, 26, 26, 3, '#ffcf5a');
  fillRoundRect(ctx, 394, horizon - 72, 26, 26, 3, '#ff9a3a');
  const ground = ctx.createLinearGradient(0, horizon + 20, 0, VIEW.height);
  ground.addColorStop(0, '#a8742f');
  ground.addColorStop(1, '#5d3a1c');
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 60);
  ctx.quadraticCurveTo(VIEW.width / 2, horizon - 10, VIEW.width, horizon + 60);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 30, 10, 0.3)';
  ctx.lineWidth = 3;
  for (let furrow = 0; furrow < 9; furrow += 1) {
    ctx.beginPath();
    ctx.moveTo(-200 + furrow * 210, VIEW.height);
    ctx.quadraticCurveTo(VIEW.width / 2 + (furrow - 4) * 60, horizon + 120, VIEW.width / 2 + (furrow - 4) * 30, horizon + 40);
    ctx.stroke();
  }
  // A fence along the ridge.
  for (let post = 0; post < 22; post += 1) {
    const x = 20 + post * 60;
    const y = horizon + 58 - Math.sin((x / VIEW.width) * Math.PI) * 34;
    strokeLine(ctx, x, y, x, y - 30, '#3a2218', 6);
    if (post < 21) {
      const nextY = horizon + 58 - Math.sin(((x + 60) / VIEW.width) * Math.PI) * 34;
      strokeLine(ctx, x, y - 22, x + 60, nextY - 22, '#3a2218', 4);
      strokeLine(ctx, x, y - 10, x + 60, nextY - 10, '#3a2218', 4);
    }
  }
}

function drawFlameTongues(ctx, x, y, time) {
  for (let tongue = 0; tongue < 5; tongue += 1) {
    const sway = Math.sin(time * 9 + tongue * 1.9) * 10;
    const height = 60 + Math.sin(time * 13 + tongue) * 18;
    ctx.fillStyle = tongue % 2 === 0 ? 'rgba(255, 140, 30, 0.85)' : 'rgba(255, 225, 120, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x - 60 + tongue * 30 - 16, y);
    ctx.quadraticCurveTo(x - 60 + tongue * 30 + sway, y - height, x - 60 + tongue * 30 + 16, y);
    ctx.fill();
  }
}

/** Leaves drifting down across the whole view, each on its own steady path. */
function drawFallingLeaves(ctx, time, count) {
  for (let leaf = 0; leaf < count; leaf += 1) {
    const speed = 40 + steadyRandom(leaf, 1) * 60;
    const x = (steadyRandom(leaf, 2) * VIEW.width + Math.sin(time * 1.3 + leaf) * 40 + time * 18) % VIEW.width;
    const y = (steadyRandom(leaf, 3) * VIEW.height + time * speed) % VIEW.height;
    drawLeaf(ctx, x, y, 9 + steadyRandom(leaf, 4) * 6, time * 2 + leaf, LEAF_COLOURS[leaf % LEAF_COLOURS.length]);
  }
}

/** Three framed numbers side by side: the run's score, corn and time, or whatever is asked for. */
function drawStatBoxes(ctx, stats, centreX, y) {
  const width = 170;
  const startX = centreX - ((stats.length - 1) * (width + 14)) / 2;
  stats.forEach((stat, index) => {
    const x = startX + index * (width + 14);
    fillRoundRect(ctx, x - width / 2, y - 40, width, 80, 12, PALETTE.ink);
    fillRoundRect(ctx, x - width / 2 + 4, y - 36, width - 8, 72, 9, '#fbeccb');
    drawOutlinedText(ctx, stat.label, x, y - 18, { size: 14, fill: PALETTE.cranberry, outlineWidth: 0 });
    drawOutlinedText(ctx, stat.value, x, y + 12, { size: 30, fill: PALETTE.ink, outlineWidth: 0 });
  });
}

function drawRestartPrompt(ctx, text, y, time) {
  const pulse = 1 + Math.sin(time * 5) * 0.04;
  ctx.save();
  ctx.translate(VIEW.width / 2, y);
  ctx.scale(pulse, pulse);
  fillRoundRect(ctx, -330, -36, 660, 72, 36, PALETTE.ink);
  fillRoundRect(ctx, -324, -30, 648, 60, 30, PALETTE.pumpkin);
  drawOutlinedText(ctx, `↻  ${text}`, 0, 2, { size: 34, outlineWidth: 5 });
  ctx.restore();
}

/** The run's numbers on a tall card, one under another. */
function drawRunReport(ctx, stats, centreX, top) {
  const height = 62 + stats.length * 66;
  ctx.save();
  ctx.translate(centreX, top);
  ctx.rotate(-0.04);
  fillRoundRect(ctx, -112, 0, 224, height, 14, PALETTE.ink);
  fillRoundRect(ctx, -107, 5, 214, height - 10, 10, '#fbeccb');
  drawOutlinedText(ctx, 'RUN REPORT', 0, 32, { size: 20, font: TITLE_FONT, fill: PALETTE.cranberry, outlineWidth: 0 });
  strokeLine(ctx, -86, 52, 86, 52, PALETTE.pumpkin, 3);
  stats.forEach((stat, index) => {
    const y = 84 + index * 66;
    drawOutlinedText(ctx, stat.label, 0, y - 12, { size: 13, fill: PALETTE.bark, outlineWidth: 0 });
    drawOutlinedText(ctx, stat.value, 0, y + 16, { size: 32, fill: PALETTE.ink, outlineWidth: 0 });
  });
  ctx.restore();
}

function drawSignpost(ctx, x, y) {
  strokeLine(ctx, x, y, x, y - 110, PALETTE.ink, 12);
  strokeLine(ctx, x, y, x, y - 110, '#8d5a30', 8);
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(x - 70, y - 122);
  ctx.lineTo(x + 62, y - 122);
  ctx.lineTo(x + 86, y - 100);
  ctx.lineTo(x + 62, y - 78);
  ctx.lineTo(x - 70, y - 78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e9c98a';
  ctx.beginPath();
  ctx.moveTo(x - 65, y - 117);
  ctx.lineTo(x + 60, y - 117);
  ctx.lineTo(x + 79, y - 100);
  ctx.lineTo(x + 60, y - 83);
  ctx.lineTo(x - 65, y - 83);
  ctx.closePath();
  ctx.fill();
  drawOutlinedText(ctx, 'FREEDOM', x, y - 99, { size: 20, fill: PALETTE.ink, outlineWidth: 0 });
}

const CAUGHT_BY = {
  farmer: 'Netted by Farmer Hobbs',
  oven: 'Roasted by the oven',
  knife: 'Carved by the carving knife',
  trap: 'Snapped by a trap',
};
