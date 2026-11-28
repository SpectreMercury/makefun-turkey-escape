// The staged scenes behind ?shot=<name>, used to take the screenshots: each one builds a real
// world, puts the turkey and the farmer mid-chase at a telling spot, ticks the real rules once
// and hands the frame to the same drawing code the game uses. No randomness: the same name
// always gives the same picture.
import { STEP, TILE } from './config.js';
import { FARMER_CHASE } from './farmer.js';
import { throwCarvingKnife } from './hazards.js';
import { createEffects, floatText } from './render/effects.js';
import { createWorld, enterStage, stepWorld, PHASE_ESCAPED, PHASE_DINNER } from './world.js';

/** The farmyard: the turkey creeping past a rake toward the key while the farmer starts to notice. */
function stageFarmyardSneak() {
  const world = createWorld();
  const effects = createEffects();
  placeAt(world.turkey, 16.3, 14.5);
  placeAt(world.farmer, 21.2, 11.6);
  world.farmer.facing = Math.PI * 0.82;
  world.farmer.alert = 0.55;
  world.farmer.stride = 1.1;
  world.turkey.graceSeconds = 0;
  world.turkey.stride = 0.9;
  world.score.total = 650;
  world.stageSeconds = 31;
  takeCorn(world, 4);
  stepWorld(world, STEP, { ...IDLE_INPUT, moveX: 1 });
  world.turkey.stride = 0.9;
  floatText(effects, '+100', world.turkey.x - 70, world.turkey.y - 96, '#ffe68a');
  return { screen: 'run', world, effects, time: 2.35, best: 0 };
}

/** The kitchen: ovens roaring, a knife dropping, and the farmer mid-chase with a carving knife in the air. */
function stageKitchenChase() {
  const world = createWorld();
  const effects = createEffects();
  world.turkey.lives = 2;
  world.score.total = 4350;
  world.score.timesSpotted = 2;
  enterStage(world, 2);
  placeAt(world.turkey, 13.1, 3.5);
  placeAt(world.farmer, 16.9, 6.2);
  world.turkey.graceSeconds = 0;
  world.turkey.facing = -1;
  world.turkey.acorns = 2;
  world.farmer.state = FARMER_CHASE;
  world.farmer.alert = 1;
  world.farmer.facing = Math.atan2(world.turkey.y - world.farmer.y, world.turkey.x - world.farmer.x);
  world.farmer.stride = 2.2;
  world.farmer.throwCooldown = 9;
  world.spottedThisStage = true;
  world.stageSeconds = 22;
  takeCorn(world, 2);
  world.hazards.ovens.forEach((oven, index) => {
    oven.clock = [3.6, 2.4, 3.75, 0.5, 2.6][index % 5];
  });
  world.hazards.knifeDrops.forEach((knife, index) => {
    knife.clock = knife.cycle - [2.1, 0.75, 1.9, 0.2, 1.2, 0.4, 0.9][index % 7];
  });
  stepWorld(world, STEP, { ...IDLE_INPUT, moveX: -1, dash: true });
  throwCarvingKnife(world.hazards, world.farmer.x - 150, world.farmer.y - 150, world.farmer.facing);
  world.turkey.stride = 2.4;
  world.farmer.stride = 2.2;
  floatText(effects, 'THERE YOU ARE!', world.farmer.x, world.farmer.y - 190, '#ff6a5a', 28);
  return { screen: 'run', world, effects, time: 3.13, best: 0 };
}

function tilePoint(col, row) {
  return { x: col * TILE, y: row * TILE };
}

function placeAt(body, col, row) {
  const point = tilePoint(col, row);
  body.x = point.x;
  body.y = point.y;
}

function takeCorn(world, count) {
  for (let index = 0; index < count && index < world.pickups.corn.length; index += 1) world.pickups.corn[index].taken = true;
  world.score.corn += count;
}

function finishedWorld(phase) {
  const world = createWorld();
  enterStage(world, phase === PHASE_ESCAPED ? 2 : 1);
  world.phase = phase;
  world.caughtBy = 'farmer';
  world.score.total = phase === PHASE_ESCAPED ? 8140 : 2350;
  world.score.corn = phase === PHASE_ESCAPED ? 21 : 9;
  world.score.seconds = phase === PHASE_ESCAPED ? 241 : 118;
  world.score.timesSpotted = phase === PHASE_ESCAPED ? 3 : 4;
  return world;
}

/**
 * Build the named scene: 'title', 'farmyard', 'kitchen', 'escaped' or 'dinner' (anything else
 * is the title). Returns the screen to show, the world to draw (null for the title) and the
 * clock time to draw it at.
 */
export function stageShot(name) {
  if (name === 'farmyard') return stageFarmyardSneak();
  if (name === 'kitchen') return stageKitchenChase();
  if (name === 'escaped') return { screen: 'escaped', world: finishedWorld(PHASE_ESCAPED), effects: createEffects(), time: 1.4, best: 8140 };
  if (name === 'dinner') return { screen: 'dinner', world: finishedWorld(PHASE_DINNER), effects: createEffects(), time: 1.4, best: 2350 };
  return { screen: 'title', world: null, effects: createEffects(), time: 1.25, best: 0 };
}

const IDLE_INPUT = { moveX: 0, moveY: 0, dash: false, throwAt: null };
