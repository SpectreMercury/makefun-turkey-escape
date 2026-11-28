// Getting around a stage's tile grid: collision for a round body, line of sight between two
// points, rays for the farmer's vision cone, and the breadth-first path the farmer walks.
import { TILE } from './config.js';
import { isSolidTile } from './stages.js';

/** Move a round body by (dx, dy), sliding along any solid tile it would enter. */
export function moveBodyWithCollisions(layout, exitOpen, body, dx, dy) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
  for (let step = 0; step < steps; step += 1) {
    body.x += dx / steps;
    pushBodyOutOfTiles(layout, exitOpen, body);
    body.y += dy / steps;
    pushBodyOutOfTiles(layout, exitOpen, body);
  }
}

function pushBodyOutOfTiles(layout, exitOpen, body) {
  const radius = body.radius;
  const minCol = Math.floor((body.x - radius) / TILE);
  const maxCol = Math.floor((body.x + radius) / TILE);
  const minRow = Math.floor((body.y - radius) / TILE);
  const maxRow = Math.floor((body.y + radius) / TILE);
  for (let row = minRow; row <= maxRow; row += 1) {
    for (let col = minCol; col <= maxCol; col += 1) {
      if (!isSolidTile(layout, col, row, exitOpen)) continue;
      const nearestX = Math.max(col * TILE, Math.min(body.x, (col + 1) * TILE));
      const nearestY = Math.max(row * TILE, Math.min(body.y, (row + 1) * TILE));
      const offX = body.x - nearestX;
      const offY = body.y - nearestY;
      const distance = Math.hypot(offX, offY);
      if (distance >= radius) continue;
      if (distance > 0.0001) {
        body.x += (offX / distance) * (radius - distance);
        body.y += (offY / distance) * (radius - distance);
      } else {
        // The centre is inside the tile: push out through the nearest side.
        const left = body.x - col * TILE;
        const right = (col + 1) * TILE - body.x;
        const up = body.y - row * TILE;
        const down = (row + 1) * TILE - body.y;
        const least = Math.min(left, right, up, down);
        if (least === left) body.x = col * TILE - radius;
        else if (least === right) body.x = (col + 1) * TILE + radius;
        else if (least === up) body.y = row * TILE - radius;
        else body.y = (row + 1) * TILE + radius;
      }
    }
  }
}

/** Whether nothing solid stands between two points (doors count as walls for sight). */
export function hasLineOfSight(layout, ax, ay, bx, by) {
  const distance = Math.hypot(bx - ax, by - ay);
  const samples = Math.max(1, Math.ceil(distance / 14));
  for (let index = 1; index < samples; index += 1) {
    const t = index / samples;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    if (isSolidTile(layout, Math.floor(x / TILE), Math.floor(y / TILE), false)) return false;
  }
  return true;
}

/** How far a ray travels from a point at an angle before it meets a solid tile, up to `reach`. */
export function castSightRay(layout, x, y, angle, reach) {
  const stepX = Math.cos(angle) * 10;
  const stepY = Math.sin(angle) * 10;
  let travelled = 0;
  let px = x;
  let py = y;
  while (travelled < reach) {
    px += stepX;
    py += stepY;
    travelled += 10;
    if (isSolidTile(layout, Math.floor(px / TILE), Math.floor(py / TILE), false)) break;
  }
  return Math.min(travelled, reach);
}

const NEIGHBOURS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
];

/**
 * The farmer's route from one point to another: a breadth-first search over walkable tiles
 * (diagonal steps only where both sides are clear, so he never cuts a corner through a wall).
 * Returns the tile centres to walk through, ending at the target point itself; empty when
 * there is no way.
 */
export function findWalkingPath(layout, exitOpen, from, to) {
  const cols = layout.cols;
  const startCol = Math.floor(from.x / TILE);
  const startRow = Math.floor(from.y / TILE);
  const goalCol = Math.floor(to.x / TILE);
  const goalRow = Math.floor(to.y / TILE);
  if (isSolidTile(layout, goalCol, goalRow, exitOpen)) return [];
  if (startCol === goalCol && startRow === goalRow) return [{ x: to.x, y: to.y }];
  const cameFrom = new Int32Array(cols * layout.rows).fill(-1);
  const start = startRow * cols + startCol;
  const goal = goalRow * cols + goalCol;
  const queue = [start];
  cameFrom[start] = start;
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    if (current === goal) break;
    const col = current % cols;
    const row = (current - col) / cols;
    for (let index = 0; index < NEIGHBOURS.length; index += 1) {
      const nextCol = col + NEIGHBOURS[index][0];
      const nextRow = row + NEIGHBOURS[index][1];
      if (isSolidTile(layout, nextCol, nextRow, exitOpen)) continue;
      if (index >= 4 && (isSolidTile(layout, nextCol, row, exitOpen) || isSolidTile(layout, col, nextRow, exitOpen))) continue;
      const next = nextRow * cols + nextCol;
      if (cameFrom[next] !== -1) continue;
      cameFrom[next] = current;
      queue.push(next);
    }
  }
  if (cameFrom[goal] === -1) return [];
  const path = [{ x: to.x, y: to.y }];
  for (let cell = cameFrom[goal]; cell !== start; cell = cameFrom[cell]) {
    const col = cell % cols;
    path.push({ x: col * TILE + TILE / 2, y: ((cell - col) / cols) * TILE + TILE / 2 });
  }
  path.reverse();
  return path;
}

/** The signed smallest turn from one angle to another, in radians. */
export function angleDifference(from, to) {
  let difference = (to - from) % (Math.PI * 2);
  if (difference > Math.PI) difference -= Math.PI * 2;
  if (difference < -Math.PI) difference += Math.PI * 2;
  return difference;
}
