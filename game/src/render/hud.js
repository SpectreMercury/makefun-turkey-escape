// The heads-up display over a run: lives, score, the escape track from pen to freedom, corn,
// acorns, the key, the dash meter, and a status banner that says whether the turkey is hidden,
// spotted or being searched for.
import { PALETTE, TURKEY, VIEW } from '../config.js';
import { FARMER_CHASE, FARMER_PATROL, FARMER_SEARCH, FARMER_WINDED } from '../farmer.js';
import { STAGES } from '../stages.js';
import { escapeProgress } from '../world.js';
import { drawOutlinedText, fillCircle, fillRoundRect, strokeLine, strokeRoundRect, TEXT_FONT } from './drawing.js';
import { drawAcorn } from './stageArt.js';
import { drawTurkeyIcon } from './turkeyArt.js';

export function drawHud(ctx, world, time) {
  drawHudPanel(ctx);
  drawLivesCounter(ctx, world.turkey.lives);
  drawScoreReadout(ctx, world.score.total);
  drawEscapeTrack(ctx, world, time);
  drawInventory(ctx, world, time);
  drawStatusBanner(ctx, world, time);
}

function drawHudPanel(ctx) {
  const panel = ctx.createLinearGradient(0, 0, 0, VIEW.hudHeight);
  panel.addColorStop(0, '#4a2c1a');
  panel.addColorStop(1, '#2f1b10');
  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = PALETTE.pumpkin;
  ctx.fillRect(0, VIEW.hudHeight - 4, VIEW.width, 4);
  ctx.strokeStyle = 'rgba(255, 243, 214, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(8, VIEW.hudHeight - 10);
  ctx.lineTo(VIEW.width - 8, VIEW.hudHeight - 10);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawLivesCounter(ctx, lives) {
  drawOutlinedText(ctx, 'LIVES', 20, 16, { size: 13, align: 'left', fill: PALETTE.mustard, outlineWidth: 0 });
  const shown = Math.max(TURKEY.startLives, lives);
  for (let index = 0; index < shown; index += 1) drawTurkeyIcon(ctx, 36 + index * 40, 42, 34, index < lives);
}

function drawScoreReadout(ctx, total) {
  drawOutlinedText(ctx, 'SCORE', 250, 16, { size: 13, align: 'left', fill: PALETTE.mustard, outlineWidth: 0 });
  drawOutlinedText(ctx, String(total).padStart(5, '0'), 250, 43, { size: 32, align: 'left', outlineWidth: 4 });
}

/** The escape track: pen, barn, kitchen, freedom, with the turkey's marker moving along it. */
function drawEscapeTrack(ctx, world, time) {
  const left = 430;
  const right = 850;
  const y = 44;
  drawOutlinedText(ctx, `STAGE ${world.stageIndex + 1}/${STAGES.length}  ·  ${world.layout.name.toUpperCase()}`, (left + right) / 2, 15, { size: 14, fill: PALETTE.cream, outlineWidth: 0 });
  strokeLine(ctx, left, y, right, y, PALETTE.ink, 12);
  strokeLine(ctx, left, y, right, y, '#6b4226', 8);
  const progress = escapeProgress(world);
  strokeLine(ctx, left, y, left + (right - left) * progress, y, PALETTE.pumpkin, 8);
  for (let stop = 0; stop < TRACK_STOPS.length; stop += 1) {
    const x = left + ((right - left) * stop) / (TRACK_STOPS.length - 1);
    const reached = stop <= world.stageIndex;
    fillCircle(ctx, x, y, 9, PALETTE.ink);
    fillCircle(ctx, x, y, 6.5, reached ? PALETTE.mustard : '#8a6a4a');
    drawOutlinedText(ctx, TRACK_STOPS[stop], x, y + 17, { size: 10, fill: reached ? PALETTE.cream : '#c9a880', outlineWidth: 0 });
  }
  drawTurkeyIcon(ctx, left + (right - left) * progress, y - 4 + Math.sin(time * 8) * 1.5, 26);
}

function drawInventory(ctx, world, time) {
  const { turkey, pickups } = world;
  // Corn
  const cornLeft = pickups.corn.filter((corn) => !corn.taken).length;
  const cornTotal = pickups.corn.length;
  ctx.save();
  ctx.translate(905, 38);
  ctx.rotate(-0.35);
  fillRoundRect(ctx, -7, -15, 14, 30, 7, PALETTE.ink);
  fillRoundRect(ctx, -5, -13, 10, 26, 5, '#f4c531');
  ctx.restore();
  drawOutlinedText(ctx, `${cornTotal - cornLeft}/${cornTotal}`, 922, 40, { size: 22, align: 'left', outlineWidth: 4 });
  // Acorns
  drawAcorn(ctx, 1004, 38, 1.5);
  drawOutlinedText(ctx, `x${turkey.acorns}`, 1022, 40, { size: 22, align: 'left', outlineWidth: 4, fill: turkey.acorns > 0 ? PALETTE.cream : '#c98a7a' });
  // Key
  const keyX = 1098;
  fillRoundRect(ctx, keyX - 22, 20, 44, 40, 8, 'rgba(0, 0, 0, 0.35)');
  ctx.globalAlpha = turkey.hasKey ? 1 : 0.3;
  fillCircle(ctx, keyX - 8, 40, 8, turkey.hasKey ? '#ffd23f' : '#c9a880');
  fillCircle(ctx, keyX - 8, 40, 3, PALETTE.ink);
  strokeLine(ctx, keyX, 40, keyX + 14, 40, turkey.hasKey ? '#ffd23f' : '#c9a880', 4);
  strokeLine(ctx, keyX + 12, 40, keyX + 12, 47, turkey.hasKey ? '#ffd23f' : '#c9a880', 4);
  ctx.globalAlpha = 1;
  if (!turkey.hasKey) drawOutlinedText(ctx, 'KEY?', keyX, 14, { size: 11, fill: '#ffb3a0', outlineWidth: 0 });
  else drawOutlinedText(ctx, 'GOT KEY', keyX, 14, { size: 11, fill: '#b9f08a', outlineWidth: 0 });
  // Dash meter
  const ready = turkey.dashCooldown === 0;
  const filled = 1 - turkey.dashCooldown / TURKEY.dashCooldown;
  drawOutlinedText(ctx, 'DASH', 1198, 14, { size: 11, fill: ready ? '#b9f08a' : PALETTE.mustard, outlineWidth: 0 });
  fillRoundRect(ctx, 1150, 28, 96, 22, 11, PALETTE.ink);
  fillRoundRect(ctx, 1153, 31, Math.max(10, 90 * filled), 16, 8, ready ? '#8fd14f' : PALETTE.pumpkin);
  if (ready) {
    ctx.font = `bold 11px ${TEXT_FONT}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.fillText('SPACE', 1198, 40 + Math.sin(time * 6) * 0.5);
  }
}

/** One line under the HUD saying how the hunt stands, in the colour of its danger. */
function drawStatusBanner(ctx, world, time) {
  const { turkey, farmer } = world;
  let text = '';
  let colour = '#2f6b3a';
  if (farmer.state === FARMER_CHASE) {
    text = turkey.inHide && turkey.hideSeen ? 'HE SAW YOU HIDE!  KEEP RUNNING!' : farmer.windupSeconds > 0 ? 'KNIFE INCOMING!  DODGE!' : 'SPOTTED!  RUN FOR IT!';
    colour = '#b3261e';
  } else if (farmer.state === FARMER_WINDED) {
    text = "HE'S OUT OF BREATH!  VANISH NOW!";
  } else if (turkey.stunSeconds > 0) {
    text = 'CLANG!  THE RAKE GAVE YOU AWAY';
    colour = '#b3261e';
  } else if (farmer.state === FARMER_SEARCH) {
    text = turkey.hidden ? 'HIDDEN...  BUT HE IS CHECKING THE PILES' : "HE'S SEARCHING FOR YOU";
    colour = '#b3721e';
  } else if (farmer.state !== FARMER_PATROL) {
    text = 'HE HEARD SOMETHING...';
    colour = '#b3721e';
  } else if (turkey.hidden) {
    text = 'HIDDEN';
  } else if (farmer.alert > 0.1) {
    text = "HE'S NOTICING YOU...  BREAK HIS LINE OF SIGHT";
    colour = '#b3721e';
  } else if (turkey.hasKey) {
    text = 'DOOR UNLOCKED  ➜  GET TO THE EXIT';
  } else if (world.stageSeconds < 6) {
    text = 'FIND THE KEY, THEN THE EXIT';
    colour = '#4a2c1a';
  }
  if (text === '') return;
  ctx.font = `bold 18px ${TEXT_FONT}`;
  const width = ctx.measureText(text).width + 44;
  const pulse = colour === '#b3261e' ? Math.sin(time * 12) * 2 : 0;
  const y = VIEW.hudHeight + 12;
  fillRoundRect(ctx, VIEW.width / 2 - width / 2 - pulse, y - pulse, width + pulse * 2, 34 + pulse * 2, 17, PALETTE.ink);
  fillRoundRect(ctx, VIEW.width / 2 - width / 2 + 3, y + 3, width - 6, 28, 14, colour);
  drawOutlinedText(ctx, text, VIEW.width / 2, y + 18, { size: 18, outlineWidth: 0 });
}

/** A red rim around the view while the farmer is chasing: danger felt at the edge of the eye. */
export function drawChaseVignette(ctx, world, time) {
  if (world.farmer.state !== FARMER_CHASE) return;
  const strength = 0.22 + Math.sin(time * 8) * 0.08;
  const rim = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.9);
  rim.addColorStop(0, 'rgba(200, 30, 20, 0)');
  rim.addColorStop(1, `rgba(200, 30, 20, ${strength})`);
  ctx.fillStyle = rim;
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);
}

/** A framed card in the middle of the view, for pauses and tallies. Returns the card's top. */
export function drawCard(ctx, width, height) {
  const x = (VIEW.width - width) / 2;
  const y = (VIEW.height - height) / 2 + 20;
  ctx.fillStyle = 'rgba(30, 15, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  fillRoundRect(ctx, x - 6, y - 6, width + 12, height + 12, 22, PALETTE.ink);
  fillRoundRect(ctx, x, y, width, height, 18, '#fbeccb');
  strokeRoundRect(ctx, x + 8, y + 8, width - 16, height - 16, 12, PALETTE.pumpkin, 3);
  return y;
}

const TRACK_STOPS = ['PEN', 'BARN', 'KITCHEN', 'FREE!'];
