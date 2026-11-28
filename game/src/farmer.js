// Farmer Hobbs, who wants the turkey for Thanksgiving dinner. He patrols his route, notices the
// turkey in his cone of sight, chases it (cutting it off rather than trailing behind), searches
// the hiding spots near where he lost it, walks over to odd noises, and in the kitchen throws
// carving knives.
import { FARMER, TILE } from './config.js';
import { angleDifference, findWalkingPath, hasLineOfSight } from './navigation.js';
import { isSolidTile } from './stages.js';

export function createFarmer(layout, stageIndex) {
  return {
    x: layout.farmerStart.x,
    y: layout.farmerStart.y,
    radius: FARMER.radius,
    facing: Math.PI / 2,
    state: FARMER_PATROL,
    alert: 0,
    seeing: false,
    sinceSeen: 99,
    lastSeen: { x: layout.farmerStart.x, y: layout.farmerStart.y },
    lostSeconds: 0,
    chaseSeconds: 0,
    windedSeconds: 0,
    lookSeconds: 0,
    goal: null,
    path: [],
    pathAge: 99,
    patrolIndex: 0,
    searchQueue: [],
    pokeSeconds: 0,
    throwsKnives: layout.id === 'kitchen',
    throwCooldown: FARMER.knifeThrowEvery * 0.6,
    windupSeconds: 0,
    chaseSpeed: FARMER.chaseSpeed + stageIndex * FARMER.chaseSpeedPerStage,
    alertFill: FARMER.alertFillPerSecond + stageIndex * FARMER.alertFillPerStage,
    stamina: FARMER.chaseStaminaSeconds + stageIndex * FARMER.chaseStaminaPerStage,
    stride: 0,
    moving: false,
  };
}

/** Whether the farmer can see the turkey: in range, inside his cone (or right beside him), unhidden, nothing in between. */
export function farmerSeesTurkey(farmer, turkey, layout) {
  if (turkey.hidden || farmer.state === FARMER_WINDED) return false;
  const offX = turkey.x - farmer.x;
  const offY = turkey.y - farmer.y;
  const distance = Math.hypot(offX, offY);
  const chasing = farmer.state === FARMER_CHASE;
  const range = chasing ? FARMER.chaseSightRange : FARMER.sightRange;
  if (distance > range) return false;
  if (distance > FARMER.senseDistance) {
    const halfAngle = chasing ? FARMER.chaseHalfAngle : FARMER.sightHalfAngle;
    if (Math.abs(angleDifference(farmer.facing, Math.atan2(offY, offX))) > halfAngle) return false;
  }
  return hasLineOfSight(layout, farmer.x, farmer.y, turkey.x, turkey.y);
}

/** One step of the farmer's mind and legs. Pushes what happened (spotted, lost, flushed, knife thrown) to `events`. */
export function stepFarmer(farmer, turkey, dt, layout, events) {
  farmer.seeing = farmerSeesTurkey(farmer, turkey, layout);
  farmer.sinceSeen = farmer.seeing ? 0 : farmer.sinceSeen + dt;
  if (farmer.seeing) farmer.lastSeen = { x: turkey.x, y: turkey.y };
  farmer.moving = false;
  farmer.pathAge += dt;

  if (farmer.state === FARMER_CHASE) farmerChasesTurkey(farmer, turkey, dt, layout, events);
  else if (farmer.state === FARMER_WINDED) farmerCatchesHisBreath(farmer, dt, layout, events);
  else {
    farmerGrowsSuspicious(farmer, turkey, dt, events);
    if (farmer.state === FARMER_PATROL) farmerPatrolsRoute(farmer, dt, layout);
    else if (farmer.state === FARMER_SUSPICIOUS) farmerInvestigatesNoise(farmer, dt, layout);
    else if (farmer.state === FARMER_SEARCH) farmerSearchesHidingSpots(farmer, turkey, dt, layout, events);
  }
  if (farmer.moving) farmer.stride += dt * (farmer.state === FARMER_CHASE ? 15 : 9);
}

/** While not chasing: seeing the turkey fills his alert meter (faster up close); a full meter starts the chase. */
function farmerGrowsSuspicious(farmer, turkey, dt, events) {
  if (farmer.seeing) {
    const distance = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
    const closeness = 1.5 - distance / FARMER.sightRange;
    const wary = farmer.state === FARMER_PATROL ? 1 : FARMER.waryFillFactor;
    farmer.alert += farmer.alertFill * closeness * wary * dt;
    turnFarmerToward(farmer, turkey.x, turkey.y, dt * 5);
    if (farmer.alert >= 1) startChase(farmer, events);
  } else {
    if (farmer.state === FARMER_PATROL && farmer.alert >= 0.5) {
      // He glimpsed something: walk over for a closer look.
      sendFarmerToLook(farmer, farmer.lastSeen.x, farmer.lastSeen.y);
      events.push({ type: 'suspicious', x: farmer.x, y: farmer.y });
    }
    farmer.alert = Math.max(0, farmer.alert - FARMER.alertDrainPerSecond * dt);
  }
}

function startChase(farmer, events) {
  farmer.state = FARMER_CHASE;
  farmer.alert = 1;
  farmer.lostSeconds = 0;
  farmer.chaseSeconds = 0;
  farmer.windupSeconds = 0;
  farmer.throwCooldown = FARMER.knifeThrowEvery * 0.6;
  farmer.path = [];
  events.push({ type: 'spotted', x: farmer.x, y: farmer.y });
}

function farmerPatrolsRoute(farmer, dt, layout) {
  if (farmer.seeing && farmer.alert > 0.2) return; // He stops and stares while he makes the turkey out.
  if (layout.patrol.length === 0) return;
  const waypoint = layout.patrol[farmer.patrolIndex % layout.patrol.length];
  if (walkFarmerToward(farmer, waypoint, FARMER.patrolSpeed, dt, layout)) {
    farmer.patrolIndex = (farmer.patrolIndex + 1) % layout.patrol.length;
  }
}

/** Walk to where a noise (or a glimpse) came from, look around, then go back to the route. */
function farmerInvestigatesNoise(farmer, dt, layout) {
  if (farmer.seeing) return;
  if (farmer.goal !== null && !walkFarmerToward(farmer, farmer.goal, FARMER.investigateSpeed, dt, layout)) return;
  farmer.goal = null;
  farmer.lookSeconds -= dt;
  farmer.facing += dt * 2.6 * Math.sin(farmer.lookSeconds * 3);
  if (farmer.lookSeconds <= 0) returnFarmerToPatrol(farmer, layout);
}

/**
 * The chase. With eyes on the turkey he runs for where it is heading, not where it is, so a
 * turkey running along a wall gets cornered; without, he runs to where he last saw it and, if
 * it is still gone, starts searching.
 */
function farmerChasesTurkey(farmer, turkey, dt, layout, events) {
  const distance = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
  farmer.chaseSeconds += dt;
  if (farmer.chaseSeconds > farmer.stamina && distance > FARMER.catchDistance * 2.5) {
    // A long chase leaves him doubled over: the turkey's chance to vanish.
    farmer.state = FARMER_WINDED;
    farmer.windedSeconds = FARMER.windedSeconds;
    farmer.windupSeconds = 0;
    events.push({ type: 'winded', x: farmer.x, y: farmer.y });
    return;
  }
  if (farmer.windupSeconds > 0) {
    farmer.windupSeconds -= dt;
    turnFarmerToward(farmer, turkey.x, turkey.y, dt * 8);
    if (farmer.windupSeconds <= 0) {
      events.push({ type: 'knife-thrown', x: farmer.x, y: farmer.y - 20, angle: Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x) });
      farmer.throwCooldown = FARMER.knifeThrowEvery;
    }
    return;
  }
  if (farmer.seeing) {
    farmer.lostSeconds = 0;
    if (farmer.throwsKnives && distance > 150) {
      farmer.throwCooldown -= dt;
      if (farmer.throwCooldown <= 0) {
        farmer.windupSeconds = FARMER.knifeWindupSeconds;
        events.push({ type: 'knife-windup', x: farmer.x, y: farmer.y });
        return;
      }
    }
    walkFarmerToward(farmer, cutOffPoint(farmer, turkey, distance, layout), farmer.chaseSpeed, dt, layout);
    return;
  }
  farmer.lostSeconds += dt;
  const arrived = walkFarmerToward(farmer, farmer.lastSeen, farmer.chaseSpeed, dt, layout);
  if (arrived || farmer.lostSeconds > FARMER.loseTrackSeconds) startSearch(farmer, layout, events);
}

/** Out of breath after a long chase, he sees nothing for a moment; then he searches from where he stopped. */
function farmerCatchesHisBreath(farmer, dt, layout, events) {
  farmer.windedSeconds -= dt;
  farmer.alert = 0.6;
  if (farmer.windedSeconds > 0) return;
  farmer.lastSeen = { x: farmer.x, y: farmer.y };
  startSearch(farmer, layout, events);
}

/** Where to run to head the turkey off: ahead of it along its heading, when that spot is open floor. */
function cutOffPoint(farmer, turkey, distance, layout) {
  const lead = Math.min(0.55, distance / farmer.chaseSpeed) * 0.75;
  const aheadX = turkey.x + turkey.velocityX * lead;
  const aheadY = turkey.y + turkey.velocityY * lead;
  if (distance < 90 || isSolidTile(layout, Math.floor(aheadX / TILE), Math.floor(aheadY / TILE), false)) return turkey;
  return { x: aheadX, y: aheadY };
}

/** Lost it: queue up the hiding spots nearest to where the turkey vanished, to poke through each. */
function startSearch(farmer, layout, events) {
  farmer.state = FARMER_SEARCH;
  farmer.alert = 0.6;
  farmer.goal = null;
  farmer.lookSeconds = 1.1;
  farmer.pokeSeconds = 0;
  const near = layout.hides
    .map((hide) => ({ hide, distance: Math.hypot(hide.x - farmer.lastSeen.x, hide.y - farmer.lastSeen.y) }))
    .filter((entry) => entry.distance < TILE * 7)
    .sort((a, b) => a.distance - b.distance);
  farmer.searchQueue = near.slice(0, 2).map((entry) => ({ x: entry.hide.x, y: entry.hide.y }));
  events.push({ type: 'lost', x: farmer.x, y: farmer.y });
}

/**
 * Look around where the turkey vanished, then walk to each queued hiding spot and poke through
 * it: a turkey still inside is flushed out, and the chase is back on.
 */
function farmerSearchesHidingSpots(farmer, turkey, dt, layout, events) {
  if (farmer.seeing) return;
  if (farmer.lookSeconds > 0) {
    farmer.lookSeconds -= dt;
    farmer.facing += dt * 3 * Math.sin(farmer.lookSeconds * 4);
    return;
  }
  if (farmer.searchQueue.length === 0) {
    returnFarmerToPatrol(farmer, layout);
    return;
  }
  const spot = farmer.searchQueue[0];
  if (Math.hypot(spot.x - farmer.x, spot.y - farmer.y) > TILE * 0.8) {
    farmer.pokeSeconds = 0;
    if (walkFarmerToward(farmer, spot, FARMER.searchSpeed, dt, layout) === false) return;
  }
  turnFarmerToward(farmer, spot.x, spot.y, dt * 6);
  farmer.pokeSeconds += dt;
  if (farmer.pokeSeconds < FARMER.pokeHideSeconds) return;
  farmer.pokeSeconds = 0;
  farmer.searchQueue.shift();
  events.push({ type: 'poke', x: spot.x, y: spot.y });
  if (turkey.inHide && Math.hypot(turkey.x - spot.x, turkey.y - spot.y) < TILE * 1.1) {
    turkey.flushedSeconds = 2.5;
    turkey.hidden = false;
    events.push({ type: 'flushed', x: turkey.x, y: turkey.y });
    startChase(farmer, events);
  }
}

/** A noise he can hear pulls him off his route (or off a cold trail) to look. Returns whether he took the bait. */
export function farmerHearsNoise(farmer, x, y, events) {
  if (farmer.state === FARMER_WINDED) return false;
  if (farmer.state === FARMER_CHASE && farmer.sinceSeen < 0.6) return false;
  if (Math.hypot(x - farmer.x, y - farmer.y) > FARMER.hearingRange) return false;
  sendFarmerToLook(farmer, x, y);
  farmer.alert = Math.max(farmer.alert, 0.3);
  events.push({ type: 'suspicious', x: farmer.x, y: farmer.y });
  return true;
}

function sendFarmerToLook(farmer, x, y) {
  farmer.state = FARMER_SUSPICIOUS;
  farmer.goal = { x, y };
  farmer.lookSeconds = FARMER.lookAroundSeconds;
  farmer.path = [];
}

function returnFarmerToPatrol(farmer, layout) {
  farmer.state = FARMER_PATROL;
  farmer.goal = null;
  farmer.path = [];
  let best = 0;
  let bestDistance = Infinity;
  for (let index = 0; index < layout.patrol.length; index += 1) {
    const distance = Math.hypot(layout.patrol[index].x - farmer.x, layout.patrol[index].y - farmer.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  }
  farmer.patrolIndex = best;
}

/** Walk along the path to a goal at a speed, replanning a few times a second. Returns true once there. */
function walkFarmerToward(farmer, goal, speed, dt, layout) {
  if (Math.hypot(goal.x - farmer.x, goal.y - farmer.y) < 10) return true;
  if (farmer.pathAge > 0.3 || farmer.path.length === 0) {
    farmer.path = findWalkingPath(layout, false, farmer, goal);
    farmer.pathAge = 0;
    if (farmer.path.length === 0) return true; // Nowhere to walk: treat the goal as reached.
  }
  let budget = speed * dt;
  while (budget > 0 && farmer.path.length > 0) {
    const next = farmer.path[0];
    const offX = next.x - farmer.x;
    const offY = next.y - farmer.y;
    const distance = Math.hypot(offX, offY);
    if (distance <= budget) {
      farmer.x = next.x;
      farmer.y = next.y;
      budget -= distance;
      farmer.path.shift();
    } else {
      farmer.x += (offX / distance) * budget;
      farmer.y += (offY / distance) * budget;
      turnFarmerToward(farmer, next.x, next.y, dt * 9);
      budget = 0;
    }
  }
  farmer.moving = true;
  return farmer.path.length === 0;
}

function turnFarmerToward(farmer, x, y, amount) {
  const wanted = Math.atan2(y - farmer.y, x - farmer.x);
  farmer.facing += angleDifference(farmer.facing, wanted) * Math.min(1, amount);
}

export const FARMER_PATROL = 'patrol';

export const FARMER_SUSPICIOUS = 'suspicious';

export const FARMER_CHASE = 'chase';

export const FARMER_SEARCH = 'search';

export const FARMER_WINDED = 'winded';
