// The turkey the player steers: walking, the feather-burst dash, diving into hiding spots,
// throwing acorn decoys, and taking a hit.
import { TURKEY } from './config.js';
import { moveBodyWithCollisions } from './navigation.js';
import { isHideAt } from './stages.js';

export function createTurkey(start, lives) {
  return {
    x: start.x,
    y: start.y,
    radius: TURKEY.radius,
    velocityX: 0,
    velocityY: 0,
    facing: 1,
    lives,
    acorns: TURKEY.startAcorns,
    hasKey: false,
    dashSeconds: 0,
    dashCooldown: 0,
    dashX: 1,
    dashY: 0,
    graceSeconds: 1.2,
    stunSeconds: 0,
    inHide: false,
    hidden: false,
    hideSeen: false,
    flushedSeconds: 0,
    stride: 0,
    moving: false,
  };
}

/** Put the turkey back at the stage's start after it is caught, with a moment of grace. */
export function respawnTurkey(turkey, start) {
  turkey.x = start.x;
  turkey.y = start.y;
  turkey.velocityX = 0;
  turkey.velocityY = 0;
  turkey.dashSeconds = 0;
  turkey.dashCooldown = 0;
  turkey.stunSeconds = 0;
  turkey.graceSeconds = 2;
  turkey.inHide = false;
  turkey.hidden = false;
  turkey.hideSeen = false;
  turkey.flushedSeconds = 0;
}

/**
 * One step of the turkey: steer by the input, dash on its edge, and work out whether it is
 * hidden. `farmerWatching` is whether the farmer is chasing with eyes on the turkey right now:
 * diving into a hiding spot in plain sight does not hide it.
 */
export function stepTurkey(turkey, input, dt, layout, exitOpen, farmerWatching, events) {
  turkey.graceSeconds = Math.max(0, turkey.graceSeconds - dt);
  turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
  turkey.flushedSeconds = Math.max(0, turkey.flushedSeconds - dt);

  let moveX = input.moveX;
  let moveY = input.moveY;
  const length = Math.hypot(moveX, moveY);
  if (length > 1) {
    moveX /= length;
    moveY /= length;
  }
  if (turkey.stunSeconds > 0) {
    turkey.stunSeconds = Math.max(0, turkey.stunSeconds - dt);
    moveX = 0;
    moveY = 0;
  }

  if (input.dash && turkey.dashCooldown === 0 && turkey.stunSeconds === 0) {
    startFeatherDash(turkey, moveX, moveY, events);
  }

  let speedX = moveX * TURKEY.walkSpeed;
  let speedY = moveY * TURKEY.walkSpeed;
  if (turkey.dashSeconds > 0) {
    turkey.dashSeconds = Math.max(0, turkey.dashSeconds - dt);
    speedX = turkey.dashX * TURKEY.dashSpeed;
    speedY = turkey.dashY * TURKEY.dashSpeed;
  }
  turkey.velocityX = speedX;
  turkey.velocityY = speedY;
  turkey.moving = Math.hypot(speedX, speedY) > 1;
  if (speedX > 1) turkey.facing = 1;
  else if (speedX < -1) turkey.facing = -1;
  if (turkey.moving) turkey.stride += dt * (turkey.dashSeconds > 0 ? 26 : 14);
  moveBodyWithCollisions(layout, exitOpen, turkey, speedX * dt, speedY * dt);

  diveIntoHidingSpot(turkey, layout, farmerWatching, events);
}

function startFeatherDash(turkey, moveX, moveY, events) {
  const aimed = Math.hypot(moveX, moveY) > 0.1;
  turkey.dashX = aimed ? moveX : turkey.facing;
  turkey.dashY = aimed ? moveY : 0;
  turkey.dashSeconds = TURKEY.dashSeconds;
  turkey.dashCooldown = TURKEY.dashCooldown;
  events.push({ type: 'dash', x: turkey.x, y: turkey.y });
}

function diveIntoHidingSpot(turkey, layout, farmerWatching, events) {
  const inHide = isHideAt(layout, turkey.x, turkey.y);
  if (inHide && !turkey.inHide) {
    turkey.hideSeen = farmerWatching;
    events.push({ type: turkey.hideSeen ? 'hide-seen' : 'hide', x: turkey.x, y: turkey.y });
  }
  if (!inHide) turkey.hideSeen = false;
  turkey.inHide = inHide;
  turkey.hidden = inHide && !turkey.hideSeen && turkey.flushedSeconds === 0;
}

/** Whether a hazard can hurt the turkey this instant (not while it blinks after a hit). */
export function turkeyCanBeHurt(turkey) {
  return turkey.graceSeconds === 0;
}

/** Take one life for a hazard's hit and knock the turkey away from it. Returns lives left. */
export function hurtTurkey(turkey, fromX, fromY, layout, exitOpen) {
  turkey.lives -= 1;
  turkey.graceSeconds = TURKEY.hurtGraceSeconds;
  turkey.dashSeconds = 0;
  const awayX = turkey.x - fromX;
  const awayY = turkey.y - fromY;
  const distance = Math.hypot(awayX, awayY) || 1;
  moveBodyWithCollisions(layout, exitOpen, turkey, (awayX / distance) * 42, (awayY / distance) * 42);
  return turkey.lives;
}

/** Throw an acorn toward a point, no farther than the turkey can throw. Returns it, or null. */
export function throwAcornDecoy(turkey, targetX, targetY) {
  if (turkey.acorns <= 0 || turkey.stunSeconds > 0) return null;
  turkey.acorns -= 1;
  let offX = targetX - turkey.x;
  let offY = targetY - turkey.y;
  const distance = Math.hypot(offX, offY) || 1;
  if (distance > TURKEY.throwRange) {
    offX = (offX / distance) * TURKEY.throwRange;
    offY = (offY / distance) * TURKEY.throwRange;
  }
  if (Math.abs(offX) > 4) turkey.facing = offX > 0 ? 1 : -1;
  return {
    fromX: turkey.x,
    fromY: turkey.y,
    toX: turkey.x + offX,
    toY: turkey.y + offY,
    flightSeconds: 0.5,
    age: 0,
  };
}
