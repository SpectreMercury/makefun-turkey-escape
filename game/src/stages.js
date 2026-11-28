// The three stages of the escape, drawn as tile maps: the farmyard, the barn and the kitchen.
// Each map is 32 by 18 tiles. Legend:
//   # wall        X solid prop (hay bales, barrels, counters)   O oven (kitchen: blasts heat downward)
//   H hiding spot . floor     c corn      K key     E exit door (opens with the key)
//   T turkey start            F farmer start        1-6 the farmer's patrol route, in order
//   r rake (stuns, and its clang calls the farmer)  t snap trap (hurts)  k carving knife drop zone
//   a acorn (ammo for decoy throws)                 + golden feather (extra life)
import { TILE } from './config.js';

const FARMYARD_MAP = [
  '################################',
  '#....#......c.....X.......H...c#',
  '#.T..#..H.........X...2........#',
  '#....#.....XX.........r...XX...#',
  '#.........cXX...H.........XX...#',
  '###.###..............X.........#',
  '#..c.....H....1......X....c....E',
  '#.............F..........H.....E',
  '#...XXX...r........XX..........#',
  '#...XXX............XX...r......#',
  '#.H......c...H...........3.XX..#',
  '#..........XX......c.......XX..#',
  '#....a.....XX..r........H......#',
  '#XX....H.........4..XXX......c.#',
  '#XX...........c.....XXX..H.....#',
  '#....c...XX.......K.......a..+.#',
  '#.H......XX..H.................#',
  '################################',
];

const BARN_MAP = [
  '################################',
  '#T...#....c....#......t....#..c#',
  '#....#.H.......#..H........#...#',
  '#....#....XX...#.....XX....#.H.#',
  '#..r......XX......2..XX........#',
  '#....#.........#...........#...#',
  '###.###..##########..####.######',
  '#.....c..#..a...H..#...........#',
  '#.H......#.........#..XX..r....#',
  '#....1.F.....XX.......XX.....3.#',
  '#........#...XX....#...........#',
  '#..XX....#....t....#.H.......c.#',
  '#..XX..t.####..#####......t....#',
  '#.........#..c....#....XX......E',
  '#.H....r..#..+..H.....4XX......E',
  '#.....c...#.......#..........H.#',
  '#...H.......K..t..#..c.........#',
  '################################',
];

const KITCHEN_MAP = [
  '################################',
  '#####O####O####O#####O####O#####',
  '#T.......c........#.........c..#',
  '#..H..............#..H.........#',
  '#.......XXXX..k...#.....XXXX...#',
  '#....c..XXXX........2...XXXX.c.#',
  '#..............................#',
  '#XXX..k...H...1.F...XXX...k..XX#',
  '#..............................#',
  '#....XXXXXX..K....k....XXXXX.c.#',
  '#.a..XXXXXX............XXXXX.a.#',
  '#.........4....H.........3.....#',
  '#..H...........................#',
  '#XXXXX..k..XXXOXXX...k...XXXXXX#',
  '#.....c........................#',
  '#..+......H..........c....H....E',
  '#..............k...............E',
  '################################',
];

export const STAGES = [
  {
    id: 'farmyard',
    name: 'The Farmyard',
    blurb: 'Slip out of the pen. Grab the gate key and reach the barn.',
    map: FARMYARD_MAP,
  },
  {
    id: 'barn',
    name: 'The Barn',
    blurb: 'Mind the rakes and snap traps. The farmhouse is through here.',
    map: BARN_MAP,
  },
  {
    id: 'kitchen',
    name: 'The Kitchen',
    blurb: 'Ovens are preheating and the knives are out. The back door is freedom!',
    map: KITCHEN_MAP,
  },
];

/** The centre, in world pixels, of the tile at a column and row. */
export function tileCentre(col, row) {
  return { x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 };
}

/**
 * Read a stage's map into what the world needs: the grid of solid tiles, and where everything
 * marked on the map sits (starts, patrol route, pickups, hazards, hiding spots and the exit).
 */
export function parseStage(stage) {
  const layout = {
    id: stage.id,
    name: stage.name,
    blurb: stage.blurb,
    cols: STAGE_COLS,
    rows: STAGE_ROWS,
    width: STAGE_COLS * TILE,
    height: STAGE_ROWS * TILE,
    tiles: [],
    turkeyStart: tileCentre(1, 1),
    farmerStart: tileCentre(2, 2),
    patrol: [],
    hides: [],
    corn: [],
    acorns: [],
    feathers: [],
    rakes: [],
    snapTraps: [],
    knifeDrops: [],
    ovens: [],
    exits: [],
    key: null,
  };
  const route = [];
  for (let row = 0; row < STAGE_ROWS; row += 1) {
    const line = stage.map[row];
    const tiles = [];
    for (let col = 0; col < STAGE_COLS; col += 1) {
      const mark = line[col] ?? '#';
      const at = tileCentre(col, row);
      const spot = { col, row, x: at.x, y: at.y };
      let tile = '.';
      if (SOLID_TILES.includes(mark)) tile = mark;
      else if (mark === 'H') tile = 'H';
      else if (mark === 'E') tile = 'E';
      if (mark === 'O') layout.ovens.push(spot);
      else if (mark === 'H') layout.hides.push(spot);
      else if (mark === 'E') layout.exits.push(spot);
      else if (mark === 'T') layout.turkeyStart = at;
      else if (mark === 'F') layout.farmerStart = at;
      else if (mark === 'c') layout.corn.push(spot);
      else if (mark === 'a') layout.acorns.push(spot);
      else if (mark === '+') layout.feathers.push(spot);
      else if (mark === 'r') layout.rakes.push(spot);
      else if (mark === 't') layout.snapTraps.push(spot);
      else if (mark === 'k') layout.knifeDrops.push(spot);
      else if (mark === 'K') layout.key = spot;
      else if (mark >= '1' && mark <= '6') route.push({ order: Number(mark), x: at.x, y: at.y });
      tiles.push(tile);
    }
    layout.tiles.push(tiles);
  }
  route.sort((a, b) => a.order - b.order);
  layout.patrol = route.map((point) => ({ x: point.x, y: point.y }));
  return layout;
}

/** The tile mark at a column and row; anything off the map is wall. */
export function tileAt(layout, col, row) {
  if (col < 0 || row < 0 || col >= layout.cols || row >= layout.rows) return '#';
  return layout.tiles[row][col];
}

/** Whether a tile stops movement. The exit door is solid until it is unlocked. */
export function isSolidTile(layout, col, row, exitOpen) {
  const tile = tileAt(layout, col, row);
  if (tile === 'E') return !exitOpen;
  return tile === '#' || tile === 'X' || tile === 'O';
}

/** Whether the point lies inside a hiding spot's tile. */
export function isHideAt(layout, x, y) {
  return tileAt(layout, Math.floor(x / TILE), Math.floor(y / TILE)) === 'H';
}

export const STAGE_COLS = 32;

export const STAGE_ROWS = 18;

const SOLID_TILES = '#XO';
