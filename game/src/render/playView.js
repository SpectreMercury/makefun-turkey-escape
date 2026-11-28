// The run in play, drawn: a camera that follows the turkey across the stage, the scenery, the
// farmer's cone of sight, and everyone sorted by depth so whoever stands lower on screen is in front.
import { FARMER, TILE, TURKEY, VIEW } from '../config.js';
import { FARMER_CHASE, FARMER_PATROL, FARMER_WINDED } from '../farmer.js';
import { OVEN_BLASTING, OVEN_IDLE } from '../hazards.js';
import { castSightRay } from '../navigation.js';
import { isExitOpen } from '../world.js';
import { drawOutlinedText, fillCircle } from './drawing.js';
import { drawEffects, shakeOffset } from './effects.js';
import { drawFarmer, drawFarmerThought } from './farmerArt.js';
import { drawKnifeDrop, drawOven, drawOvenBlastLane, drawRake, drawSnapTrap, drawThrownKnife } from './hazardArt.js';
import { drawAcorn, drawCornCob, drawDoorKey, drawExitDoor, drawGoldenFeather, drawHidingSpot } from './stageArt.js';
import { drawTurkey } from './turkeyArt.js';

/** Draw the stage and everything in it. `pointer` is the mouse in view pixels, for the acorn's aim. */
export function drawPlayView(ctx, world, backdrop, camera, effects, time, pointer) {
  const { layout, turkey, farmer, hazards, pickups } = world;
  const shake = shakeOffset(effects);
  ctx.save();
  ctx.translate(Math.round(-camera.x + shake.x), Math.round(-camera.y + shake.y));

  ctx.drawImage(backdrop, 0, 0);
  drawExitDoor(ctx, layout.exits, isExitOpen(world), time);
  for (const oven of hazards.ovens) drawOvenBlastLane(ctx, oven, time);
  for (const knife of hazards.knifeDrops) drawKnifeDrop(ctx, knife);
  for (const trap of hazards.snapTraps) drawSnapTrap(ctx, trap);
  for (const rake of hazards.rakes) drawRake(ctx, rake);
  drawFarmerSightCone(ctx, farmer, layout);

  for (const corn of pickups.corn) if (!corn.taken) drawCornCob(ctx, corn.x, corn.y, time);
  for (const acorn of pickups.acorns) {
    if (acorn.taken) continue;
    drawAcorn(ctx, acorn.x - 9, acorn.y + 4, 1.2);
    drawAcorn(ctx, acorn.x + 9, acorn.y - 2, 1.2);
  }
  for (const feather of pickups.feathers) if (!feather.taken) drawGoldenFeather(ctx, feather.x, feather.y, time);
  if (pickups.key !== null && !pickups.key.taken) drawDoorKey(ctx, pickups.key.x, pickups.key.y, time);

  drawSortedByDepth(ctx, world, time);

  for (const acorn of world.acornsInFlight) {
    const t = acorn.age / acorn.flightSeconds;
    const x = acorn.fromX + (acorn.toX - acorn.fromX) * t;
    const y = acorn.fromY + (acorn.toY - acorn.fromY) * t - Math.sin(t * Math.PI) * 90 - 30 * (1 - t);
    drawAcorn(ctx, x, y, 1.3);
  }
  drawEffects(ctx, effects);
  drawFarmerMood(ctx, farmer, time);
  if (turkey.acorns > 0 && pointer !== null) drawAcornAim(ctx, turkey, pointer.x + camera.x, pointer.y + camera.y);
  ctx.restore();

  drawFarmerPointer(ctx, farmer, camera, time);
}

/** Everyone and everything that stands up, back to front. */
function drawSortedByDepth(ctx, world, time) {
  const { layout, turkey, farmer, hazards } = world;
  const standing = [];
  for (const oven of hazards.ovens) {
    const heat = oven.phase === OVEN_IDLE ? 0 : oven.phase === OVEN_BLASTING ? 1 : 0.55;
    standing.push({ depth: oven.y + TILE / 2 - 2, draw: () => drawOven(ctx, oven.x, oven.y, heat, time) });
  }
  for (const hide of layout.hides) {
    const occupied = turkey.inHide && Math.abs(turkey.x - hide.x) < TILE / 2 && Math.abs(turkey.y - hide.y) < TILE / 2;
    const rustle = occupied && turkey.moving ? 1 : 0;
    standing.push({ depth: hide.y + TILE / 2 + 2, draw: () => drawHidingSpot(ctx, layout.id, hide, rustle, time) });
  }
  for (const knife of hazards.thrownKnives) standing.push({ depth: knife.y + 30, draw: () => drawThrownKnife(ctx, knife, time) });

  const chased = farmer.state === FARMER_CHASE;
  const blinking = turkey.graceSeconds > 0 && Math.floor(time * 14) % 2 === 0;
  if (!blinking) {
    standing.push({
      depth: turkey.y,
      draw: () => drawTurkey(ctx, turkey.x, turkey.y + turkey.radius * 0.6, {
        facing: turkey.facing,
        stride: turkey.stride,
        moving: turkey.moving,
        dashing: turkey.dashSeconds > 0,
        scared: chased,
        stunned: turkey.stunSeconds > 0,
        shadow: !turkey.inHide,
      }),
    });
  }
  standing.push({
    depth: farmer.y,
    draw: () => drawFarmer(ctx, farmer.x, farmer.y + farmer.radius * 0.6, {
      facing: Math.cos(farmer.facing) >= 0 ? 1 : -1,
      stride: farmer.stride,
      moving: farmer.moving,
      mood: chased ? 'angry' : farmer.state === FARMER_WINDED ? 'winded' : farmer.state === FARMER_PATROL && farmer.alert < 0.2 ? 'calm' : 'suspicious',
      holding: farmer.throwsKnives ? 'knife' : 'net',
      apron: farmer.throwsKnives,
      windup: farmer.windupSeconds,
    }),
  });
  standing.sort((a, b) => a.depth - b.depth);
  for (const item of standing) item.draw();
}

/** The farmer's cone of sight on the floor, cut short by walls: pale while he patrols, amber when wary, red in a chase. */
function drawFarmerSightCone(ctx, farmer, layout) {
  if (farmer.state === FARMER_WINDED) return; // Doubled over, he sees nothing.
  const chasing = farmer.state === FARMER_CHASE;
  const reach = chasing ? FARMER.chaseSightRange : FARMER.sightRange;
  const halfAngle = chasing ? FARMER.chaseHalfAngle : FARMER.sightHalfAngle;
  const rays = 22;
  ctx.beginPath();
  ctx.moveTo(farmer.x, farmer.y);
  for (let ray = 0; ray <= rays; ray += 1) {
    const angle = farmer.facing - halfAngle + (halfAngle * 2 * ray) / rays;
    const distance = castSightRay(layout, farmer.x, farmer.y, angle, reach);
    ctx.lineTo(farmer.x + Math.cos(angle) * distance, farmer.y + Math.sin(angle) * distance);
  }
  ctx.closePath();
  const colour = chasing ? '230, 50, 40' : farmer.alert > 0.2 || farmer.state !== FARMER_PATROL ? '255, 170, 40' : '255, 244, 170';
  const glow = ctx.createRadialGradient(farmer.x, farmer.y, 20, farmer.x, farmer.y, reach);
  glow.addColorStop(0, `rgba(${colour}, ${chasing ? 0.3 : 0.42})`);
  glow.addColorStop(1, `rgba(${colour}, 0.06)`);
  ctx.fillStyle = glow;
  ctx.fill();
  if (chasing) return; // In a chase the whole wide cone is tinted; an outline would only clutter.
  ctx.strokeStyle = `rgba(${colour}, 0.55)`;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Over the farmer's hat: "!" in a chase, "?" while wary or searching, and his alert meter filling as he makes the turkey out. */
function drawFarmerMood(ctx, farmer, time) {
  const headY = farmer.y - 150;
  if (farmer.state === FARMER_CHASE) drawFarmerThought(ctx, farmer.x, headY, '!', time);
  else if (farmer.state === FARMER_WINDED) drawOutlinedText(ctx, 'PHEW...', farmer.x, headY + 10 + Math.sin(time * 6) * 3, { size: 22, fill: '#bfe9ff' });
  else if (farmer.state !== FARMER_PATROL) drawFarmerThought(ctx, farmer.x, headY, '?', time);
  else if (farmer.alert > 0.05) {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.85)';
    ctx.beginPath();
    ctx.roundRect(farmer.x - 34, headY - 8, 68, 16, 8);
    ctx.fill();
    ctx.fillStyle = farmer.alert > 0.6 ? '#e02b2b' : '#ffb347';
    ctx.beginPath();
    ctx.roundRect(farmer.x - 31, headY - 5, 62 * Math.min(1, farmer.alert), 10, 5);
    ctx.fill();
  }
}

/** A dotted arc from the turkey to where a thrown acorn would land. */
function drawAcornAim(ctx, turkey, aimX, aimY) {
  let offX = aimX - turkey.x;
  let offY = aimY - turkey.y;
  const distance = Math.hypot(offX, offY) || 1;
  if (distance > TURKEY.throwRange) {
    offX = (offX / distance) * TURKEY.throwRange;
    offY = (offY / distance) * TURKEY.throwRange;
  }
  const landX = turkey.x + offX;
  const landY = turkey.y + offY;
  ctx.strokeStyle = 'rgba(255, 243, 214, 0.7)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(turkey.x, turkey.y - 30);
  ctx.quadraticCurveTo((turkey.x + landX) / 2, (turkey.y + landY) / 2 - 110, landX, landY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.ellipse(landX, landY, 16, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** When the farmer is off screen, an arrow at the edge points to him, red if he is chasing. */
function drawFarmerPointer(ctx, farmer, camera, time) {
  const screenX = farmer.x - camera.x;
  const screenY = farmer.y - camera.y;
  const margin = 46;
  const top = VIEW.hudHeight + margin;
  if (screenX > 0 && screenX < VIEW.width && screenY > VIEW.hudHeight && screenY < VIEW.height + 60) return;
  const x = Math.max(margin, Math.min(VIEW.width - margin, screenX));
  const y = Math.max(top, Math.min(VIEW.height - margin, screenY));
  const chasing = farmer.state === FARMER_CHASE;
  const pulse = chasing ? 1 + Math.sin(time * 12) * 0.15 : 1;
  fillCircle(ctx, x, y, 26 * pulse, 'rgba(43, 26, 18, 0.85)');
  fillCircle(ctx, x, y, 22 * pulse, chasing ? '#e02b2b' : '#e3bb55');
  // A tiny straw hat marks whose arrow this is.
  ctx.fillStyle = '#2b1a12';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 8.5, 9, 0, Math.PI, 0);
  ctx.fill();
  const angle = Math.atan2(screenY - y, screenX - x);
  ctx.save();
  ctx.translate(x + Math.cos(angle) * 34, y + Math.sin(angle) * 34);
  ctx.rotate(angle);
  ctx.fillStyle = chasing ? '#e02b2b' : '#e3bb55';
  ctx.strokeStyle = '#2b1a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (chasing) drawOutlinedText(ctx, '!', x, y - 34, { size: 26, fill: '#ff5a4a' });
}

export function createCamera() {
  return { x: 0, y: -VIEW.hudHeight };
}

/** Where the camera wants to be: centred on the turkey, kept inside the stage, with the HUD's strip clear of the top row. */
function cameraTarget(world) {
  const { layout, turkey } = world;
  return {
    x: Math.max(0, Math.min(layout.width - VIEW.width, turkey.x - VIEW.width / 2)),
    y: Math.max(-VIEW.hudHeight, Math.min(layout.height - VIEW.height, turkey.y - (VIEW.height + VIEW.hudHeight) / 2)),
  };
}

/** Ease the camera toward the turkey; `snap` jumps there at once (a new stage, a respawn). */
export function followTurkeyWithCamera(camera, world, dt, snap = false) {
  const target = cameraTarget(world);
  const ease = snap ? 1 : Math.min(1, dt * 7);
  camera.x += (target.x - camera.x) * ease;
  camera.y += (target.y - camera.y) * ease;
}
