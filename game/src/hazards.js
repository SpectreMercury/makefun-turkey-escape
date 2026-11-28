// Everything in a stage that hurts or hinders besides the farmer himself: ovens that blast a
// lane of heat, carving knives that drop from the rack or are thrown, snap traps, and rakes
// whose clang gives the turkey away.
import { CARVING_KNIFE_DROP, FARMER, OVEN, SNAP_TRAP, TILE } from './config.js';
import { isSolidTile } from './stages.js';

/** Build a stage's hazards from its layout, each on its own rhythm so no two ovens fire together. */
export function createHazards(layout, stageIndex) {
  const quicker = 1 - stageIndex * 0.04;
  return {
    ovens: layout.ovens.map((spot, index) => ({
      x: spot.x,
      y: spot.y,
      col: spot.col,
      row: spot.row,
      laneTiles: ovenLaneLength(layout, spot),
      clock: (index * 1.37) % OVEN.cycleSeconds,
      phase: OVEN_IDLE,
    })),
    knifeDrops: layout.knifeDrops.map((spot, index) => ({
      x: spot.x,
      y: spot.y,
      clock: (index * 0.83) % CARVING_KNIFE_DROP.cycleSeconds,
      cycle: CARVING_KNIFE_DROP.cycleSeconds * quicker,
      phase: KNIFE_UP,
      landed: false,
    })),
    snapTraps: layout.snapTraps.map((spot) => ({ x: spot.x, y: spot.y, sprungSeconds: 0 })),
    rakes: layout.rakes.map((spot) => ({ x: spot.x, y: spot.y, sprungSeconds: 0 })),
    thrownKnives: [],
  };
}

/** How many open tiles lie below an oven before something solid: the lane its heat fills. */
function ovenLaneLength(layout, spot) {
  let tiles = 0;
  while (tiles < OVEN.laneTiles && !isSolidTile(layout, spot.col, spot.row + 1 + tiles, false)) tiles += 1;
  return tiles;
}

/** Advance every hazard's clock; pushes the moments worth a sound or a spark to `events`. */
export function stepHazards(hazards, dt, layout, events) {
  for (const oven of hazards.ovens) ovenHeatsAndBlasts(oven, dt, events);
  for (const knife of hazards.knifeDrops) carvingKnifeDrops(knife, dt, events);
  for (const trap of hazards.snapTraps) trap.sprungSeconds = Math.max(0, trap.sprungSeconds - dt);
  for (const rake of hazards.rakes) rake.sprungSeconds = Math.max(0, rake.sprungSeconds - dt);
  flyThrownKnives(hazards, dt, layout, events);
}

function ovenHeatsAndBlasts(oven, dt, events) {
  oven.clock = (oven.clock + dt) % OVEN.cycleSeconds;
  const blastStart = OVEN.cycleSeconds - OVEN.blastSeconds;
  const warnStart = blastStart - OVEN.warnSeconds;
  const phase = oven.clock >= blastStart ? OVEN_BLASTING : oven.clock >= warnStart ? OVEN_WARNING : OVEN_IDLE;
  if (phase === OVEN_BLASTING && oven.phase !== OVEN_BLASTING) events.push({ type: 'oven-blast', x: oven.x, y: oven.y });
  oven.phase = phase;
}

function carvingKnifeDrops(knife, dt, events) {
  knife.clock = (knife.clock + dt) % knife.cycle;
  const stuckStart = knife.cycle - CARVING_KNIFE_DROP.stuckSeconds;
  const warnStart = stuckStart - CARVING_KNIFE_DROP.warnSeconds;
  const phase = knife.clock >= stuckStart ? KNIFE_STUCK : knife.clock >= warnStart ? KNIFE_WARNING : KNIFE_UP;
  knife.landed = phase === KNIFE_STUCK && knife.phase !== KNIFE_STUCK;
  if (knife.landed) events.push({ type: 'knife-drop', x: knife.x, y: knife.y });
  knife.phase = phase;
}

/** How far into its warning a dropping knife is, 0 to 1: the shadow under it grows with this. */
export function knifeWarningProgress(knife) {
  if (knife.phase !== KNIFE_WARNING) return knife.phase === KNIFE_STUCK ? 1 : 0;
  const warnStart = knife.cycle - CARVING_KNIFE_DROP.stuckSeconds - CARVING_KNIFE_DROP.warnSeconds;
  return (knife.clock - warnStart) / CARVING_KNIFE_DROP.warnSeconds;
}

/** The farmer lets a carving knife fly at an angle from a point. */
export function throwCarvingKnife(hazards, x, y, angle) {
  hazards.thrownKnives.push({
    x,
    y,
    velocityX: Math.cos(angle) * FARMER.knifeSpeed,
    velocityY: Math.sin(angle) * FARMER.knifeSpeed,
    angle,
    stuckSeconds: 0,
    spent: false,
  });
}

function flyThrownKnives(hazards, dt, layout, events) {
  for (const knife of hazards.thrownKnives) {
    if (knife.stuckSeconds > 0) {
      knife.stuckSeconds -= dt;
      if (knife.stuckSeconds <= 0) knife.spent = true;
      continue;
    }
    knife.x += knife.velocityX * dt;
    knife.y += knife.velocityY * dt;
    if (isSolidTile(layout, Math.floor(knife.x / TILE), Math.floor(knife.y / TILE), false)) {
      knife.stuckSeconds = 1.2;
      events.push({ type: 'knife-stuck', x: knife.x, y: knife.y });
    }
  }
  hazards.thrownKnives = hazards.thrownKnives.filter((knife) => !knife.spent);
}

/**
 * What, if anything, hurts a body at (x, y) this instant: an oven's blast lane, a knife landing
 * on its tile, a flying knife, or a snap trap it steps on (which springs). Returns the hazard's
 * kind and where the hit came from, or null.
 */
export function hazardHitting(hazards, x, y, radius) {
  for (const oven of hazards.ovens) {
    if (oven.phase !== OVEN_BLASTING) continue;
    const laneTop = oven.y + TILE / 2;
    if (Math.abs(x - oven.x) < TILE / 2 + radius * 0.3 && y > laneTop - radius && y < laneTop + oven.laneTiles * TILE) {
      return { kind: 'oven', x: oven.x, y: y - 30 };
    }
  }
  for (const knife of hazards.knifeDrops) {
    if (knife.phase === KNIFE_STUCK && knife.clock - (knife.cycle - CARVING_KNIFE_DROP.stuckSeconds) < 0.18 && Math.hypot(x - knife.x, y - knife.y) < radius + 22) {
      return { kind: 'knife', x: knife.x, y: knife.y };
    }
  }
  for (const knife of hazards.thrownKnives) {
    if (knife.stuckSeconds === 0 && Math.hypot(x - knife.x, y - knife.y) < radius + 12) {
      knife.spent = true;
      return { kind: 'knife', x: knife.x - knife.velocityX * 0.05, y: knife.y - knife.velocityY * 0.05 };
    }
  }
  for (const trap of hazards.snapTraps) {
    if (trap.sprungSeconds === 0 && Math.hypot(x - trap.x, y - trap.y) < radius + 14) {
      trap.sprungSeconds = SNAP_TRAP.rearmSeconds;
      return { kind: 'trap', x: trap.x, y: trap.y };
    }
  }
  return null;
}

/** The rake under a body, if it steps on one that is lying ready: it flips up with a clang. */
export function rakeSteppedOn(hazards, x, y, radius) {
  for (const rake of hazards.rakes) {
    if (rake.sprungSeconds === 0 && Math.hypot(x - rake.x, y - rake.y) < radius + 12) {
      rake.sprungSeconds = 2.4;
      return rake;
    }
  }
  return null;
}

export const OVEN_IDLE = 'idle';

export const OVEN_WARNING = 'warning';

export const OVEN_BLASTING = 'blasting';

export const KNIFE_UP = 'up';

export const KNIFE_WARNING = 'warning';

export const KNIFE_STUCK = 'stuck';
