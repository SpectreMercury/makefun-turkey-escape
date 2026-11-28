// The rules of a run: one world holds the current stage, the turkey, the farmer, the hazards and
// the score, and `stepWorld` moves it all forward one tick, reporting what happened as events
// (for sound and sparkle) without drawing anything itself.
import { createTurkey, hurtTurkey, respawnTurkey, stepTurkey, throwAcornDecoy, turkeyCanBeHurt } from './turkey.js';
import { createFarmer, farmerHearsNoise, stepFarmer, FARMER_CHASE, FARMER_WINDED } from './farmer.js';
import { createHazards, hazardHitting, rakeSteppedOn, stepHazards, throwCarvingKnife } from './hazards.js';
import { parseStage, STAGES, tileAt } from './stages.js';
import { createScore, tallyLivesLeft, tallyStageClear } from './scoring.js';
import { FARMER, SCORE, TILE, TURKEY } from './config.js';

/** A fresh run, standing at the start of the first stage. */
export function createWorld() {
  const world = {
    stageIndex: 0,
    layout: null,
    turkey: null,
    farmer: null,
    hazards: null,
    pickups: null,
    acornsInFlight: [],
    score: createScore(),
    phase: PHASE_PLAY,
    phaseSeconds: 0,
    stageSeconds: 0,
    spottedThisStage: false,
    tally: [],
    caughtBy: '',
    events: [],
  };
  enterStage(world, 0);
  return world;
}

/** Lay out a stage and put the turkey and the farmer at their starts; lives and score carry over. */
export function enterStage(world, stageIndex) {
  const layout = parseStage(STAGES[stageIndex]);
  const lives = world.turkey === null ? TURKEY.startLives : world.turkey.lives;
  const acorns = world.turkey === null ? TURKEY.startAcorns : Math.max(world.turkey.acorns, TURKEY.startAcorns);
  world.stageIndex = stageIndex;
  world.layout = layout;
  world.turkey = createTurkey(layout.turkeyStart, lives);
  world.turkey.acorns = acorns;
  world.farmer = createFarmer(layout, stageIndex);
  world.hazards = createHazards(layout, stageIndex);
  world.pickups = {
    corn: layout.corn.map((spot) => ({ x: spot.x, y: spot.y, taken: false })),
    acorns: layout.acorns.map((spot) => ({ x: spot.x, y: spot.y, taken: false })),
    feathers: layout.feathers.map((spot) => ({ x: spot.x, y: spot.y, taken: false })),
    key: layout.key === null ? null : { x: layout.key.x, y: layout.key.y, taken: false },
  };
  world.acornsInFlight = [];
  world.phase = PHASE_PLAY;
  world.phaseSeconds = 0;
  world.stageSeconds = 0;
  world.spottedThisStage = false;
  world.tally = [];
  world.caughtBy = '';
}

/** Whether this stage's exit door is unlocked: the turkey holds the key. */
export function isExitOpen(world) {
  return world.turkey.hasKey;
}

/** How far through the whole escape the turkey is, 0 to 1: stages done plus progress toward this one's door. */
export function escapeProgress(world) {
  const layout = world.layout;
  const exit = layout.exits[0] ?? { x: layout.width, y: layout.height / 2 };
  const whole = Math.hypot(exit.x - layout.turkeyStart.x, exit.y - layout.turkeyStart.y) || 1;
  const left = Math.hypot(exit.x - world.turkey.x, exit.y - world.turkey.y);
  const within = Math.max(0, Math.min(1, 1 - left / whole));
  if (world.phase === PHASE_ESCAPED) return 1;
  return (world.stageIndex + within) / STAGES.length;
}

/** Advance the run one tick. Returns the events of this tick. */
export function stepWorld(world, dt, input) {
  world.events = [];
  world.phaseSeconds += dt;
  if (world.phase === PHASE_PLAY) stepPlay(world, dt, input);
  else if (world.phase === PHASE_CAUGHT && world.phaseSeconds >= CAUGHT_PAUSE_SECONDS) resumeAfterCaught(world);
  else if (world.phase === PHASE_STAGE_CLEAR && world.phaseSeconds >= STAGE_CLEAR_SECONDS) advanceAfterStageClear(world);
  return world.events;
}

function stepPlay(world, dt, input) {
  const { turkey, farmer, hazards, layout, events } = world;
  world.stageSeconds += dt;
  world.score.seconds += dt;
  const exitOpen = isExitOpen(world);
  const farmerWatching = farmer.state === FARMER_CHASE && farmer.sinceSeen < 0.35;

  stepTurkey(turkey, input, dt, layout, exitOpen, farmerWatching, events);
  if (input.throwAt !== null) launchAcorn(world, input.throwAt);
  landAcorns(world, dt);

  stepHazards(hazards, dt, layout, events);
  const rake = rakeSteppedOn(hazards, turkey.x, turkey.y, turkey.radius);
  if (rake !== null) {
    turkey.stunSeconds = TURKEY.rakeStunSeconds;
    turkey.dashSeconds = 0;
    events.push({ type: 'rake', x: rake.x, y: rake.y });
    farmerHearsNoise(farmer, rake.x, rake.y, events);
  }
  if (turkeyCanBeHurt(turkey)) {
    const hit = hazardHitting(hazards, turkey.x, turkey.y, turkey.radius);
    if (hit !== null) {
      const livesLeft = hurtTurkey(turkey, hit.x, hit.y, layout, exitOpen);
      events.push({ type: 'hurt', kind: hit.kind, x: turkey.x, y: turkey.y });
      if (livesLeft <= 0) {
        endInDinner(world, hit.kind);
        return;
      }
    }
  }

  const before = events.length;
  stepFarmer(farmer, turkey, dt, layout, events);
  for (let index = before; index < events.length; index += 1) {
    const event = events[index];
    if (event.type === 'knife-thrown') throwCarvingKnife(hazards, event.x, event.y, event.angle);
    else if (event.type === 'spotted') {
      world.spottedThisStage = true;
      world.score.timesSpotted += 1;
    }
  }

  collectPickups(world);

  const farmerDistance = Math.hypot(farmer.x - turkey.x, farmer.y - turkey.y);
  if (farmerDistance < FARMER.catchDistance && !turkey.hidden && farmer.state !== FARMER_WINDED && turkeyCanBeHurt(turkey)) {
    turkey.lives -= 1;
    world.spottedThisStage = true;
    events.push({ type: 'caught', x: turkey.x, y: turkey.y });
    if (turkey.lives <= 0) endInDinner(world, 'farmer');
    else setPhase(world, PHASE_CAUGHT);
    world.caughtBy = 'farmer';
    return;
  }

  if (tileAt(layout, Math.floor(turkey.x / TILE), Math.floor(turkey.y / TILE)) === 'E') clearStage(world);
}

function launchAcorn(world, target) {
  const acorn = throwAcornDecoy(world.turkey, target.x, target.y);
  if (acorn === null) {
    world.events.push({ type: 'no-acorns', x: world.turkey.x, y: world.turkey.y });
    return;
  }
  world.acornsInFlight.push(acorn);
  world.events.push({ type: 'throw', x: world.turkey.x, y: world.turkey.y });
}

/** Fly the thrown acorns; where one lands it clatters, and a farmer in earshot goes to look. */
function landAcorns(world, dt) {
  for (const acorn of world.acornsInFlight) {
    acorn.age += dt;
    if (acorn.age < acorn.flightSeconds) continue;
    world.events.push({ type: 'acorn-land', x: acorn.toX, y: acorn.toY });
    if (farmerHearsNoise(world.farmer, acorn.toX, acorn.toY, world.events)) {
      world.score.decoys += 1;
      addPoints(world, SCORE.acornDecoy, acorn.toX, acorn.toY, 'Decoy!');
    }
  }
  world.acornsInFlight = world.acornsInFlight.filter((acorn) => acorn.age < acorn.flightSeconds);
}

function collectPickups(world) {
  const { turkey, pickups, events } = world;
  const reach = (item) => !item.taken && Math.hypot(item.x - turkey.x, item.y - turkey.y) < PICKUP_REACH;
  for (const corn of pickups.corn) {
    if (!reach(corn)) continue;
    corn.taken = true;
    world.score.corn += 1;
    events.push({ type: 'corn', x: corn.x, y: corn.y });
    addPoints(world, SCORE.corn, corn.x, corn.y, '');
  }
  for (const acorn of pickups.acorns) {
    if (!reach(acorn)) continue;
    acorn.taken = true;
    turkey.acorns = Math.min(TURKEY.maxAcorns, turkey.acorns + 2);
    events.push({ type: 'acorn-pickup', x: acorn.x, y: acorn.y });
  }
  for (const feather of pickups.feathers) {
    if (!reach(feather)) continue;
    feather.taken = true;
    if (turkey.lives < TURKEY.maxLives) turkey.lives += 1;
    else addPoints(world, 300, feather.x, feather.y, '');
    events.push({ type: 'feather', x: feather.x, y: feather.y });
  }
  if (pickups.key !== null && reach(pickups.key)) {
    pickups.key.taken = true;
    turkey.hasKey = true;
    events.push({ type: 'key', x: pickups.key.x, y: pickups.key.y });
    addPoints(world, SCORE.key, pickups.key.x, pickups.key.y, 'Door unlocked!');
  }
}

function addPoints(world, points, x, y, label) {
  world.score.total += points;
  world.events.push({ type: 'points', x, y, points, label });
}

function setPhase(world, phase) {
  world.phase = phase;
  world.phaseSeconds = 0;
}

function endInDinner(world, caughtBy) {
  world.caughtBy = caughtBy;
  setPhase(world, PHASE_DINNER);
  world.events.push({ type: 'dinner', x: world.turkey.x, y: world.turkey.y });
}

/** After the farmer's grab: back to the stage's start with the farmer on his route again. */
function resumeAfterCaught(world) {
  respawnTurkey(world.turkey, world.layout.turkeyStart);
  world.farmer = createFarmer(world.layout, world.stageIndex);
  world.hazards.thrownKnives = [];
  world.acornsInFlight = [];
  setPhase(world, PHASE_PLAY);
  world.events.push({ type: 'respawn', x: world.turkey.x, y: world.turkey.y });
}

function clearStage(world) {
  const lines = tallyStageClear(world.stageSeconds, world.spottedThisStage);
  if (!world.spottedThisStage) world.score.stagesUnseen += 1;
  if (world.stageIndex === STAGES.length - 1) lines.push(tallyLivesLeft(world.turkey.lives));
  for (const line of lines) world.score.total += line.points;
  world.tally = lines;
  setPhase(world, PHASE_STAGE_CLEAR);
  world.events.push({ type: 'stage-clear', x: world.turkey.x, y: world.turkey.y });
}

function advanceAfterStageClear(world) {
  if (world.stageIndex === STAGES.length - 1) {
    setPhase(world, PHASE_ESCAPED);
    world.events.push({ type: 'escaped', x: world.turkey.x, y: world.turkey.y });
    return;
  }
  enterStage(world, world.stageIndex + 1);
  world.events.push({ type: 'stage-start', x: world.turkey.x, y: world.turkey.y });
}

export const PHASE_PLAY = 'play';

export const PHASE_CAUGHT = 'caught';

export const PHASE_STAGE_CLEAR = 'stage-clear';

export const PHASE_DINNER = 'dinner';

export const PHASE_ESCAPED = 'escaped';

const CAUGHT_PAUSE_SECONDS = 1.7;

const STAGE_CLEAR_SECONDS = 3.2;

const PICKUP_REACH = 34;
