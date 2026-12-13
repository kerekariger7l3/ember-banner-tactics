// The battlefield: terrain layout, movement ranges (Dijkstra over tile
// costs) and attack-range queries. Terrain is fixed by design so the
// river, bridge, hills and shrine shape every plan; seeds vary combat.
import { COLS, ROWS, TERRAIN_INFO, inBoard } from './config.js';

// Legend: . plains  F forest  H hill  ~ river  = bridge  S shrine
const LAYOUT = [
  '..F..~..F...',
  '.H...~...H..',
  '..F..=..F...',
  '.S...=....F.',
  '..F..~..H...',
  '.H...~...F..',
  '...F.~..F...',
];
const GLYPH = { '.': 'plain', F: 'forest', H: 'hill', '~': 'river', '=': 'bridge', S: 'shrine' };

export function buildTerrain() {
  const grid = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) row.push(GLYPH[LAYOUT[y][x]] || 'plain');
    grid.push(row);
  }
  return grid;
}

export const terrainAt = (terrain, x, y) => (inBoard(x, y) ? terrain[y][x] : 'river');
export const moveCost = (terrain, x, y) => TERRAIN_INFO[terrainAt(terrain, x, y)].cost;
export const coverAt = (terrain, x, y) => TERRAIN_INFO[terrainAt(terrain, x, y)].cover;

// Dijkstra flood from a unit: every tile it can reach this turn, with the
// cheapest path. Occupied tiles block passage for foes; allies may be
// passed through but not stopped on.
export function reachableTiles(terrain, units, unit) {
  const key = (x, y) => y * COLS + x;
  const occ = new Map();
  for (const u of units) if (u.alive && u !== unit) occ.set(key(u.x, u.y), u);
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const open = [{ x: unit.x, y: unit.y, d: 0 }];
  while (open.length) {
    open.sort((a, b) => a.d - b.d);
    const cur = open.shift();
    if (cur.d > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const blocker = occ.get(key(nx, ny));
      if (blocker && blocker.team !== unit.team) continue;
      const nd = cur.d + moveCost(terrain, nx, ny);
      if (nd > unit.move) continue;
      if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(cur.x, cur.y));
        open.push({ x: nx, y: ny, d: nd });
      }
    }
  }
  const tiles = [];
  for (const [k, d] of dist) {
    const x = k % COLS, y = Math.floor(k / COLS);
    if (occ.has(k)) continue; // cannot stop on another unit
    const path = [];
    let ck = k;
    while (ck !== undefined) { path.unshift({ x: ck % COLS, y: Math.floor(ck / COLS) }); ck = prev.get(ck); }
    tiles.push({ x, y, cost: d, path });
  }
  return tiles;
}

// Effective attack range: hills extend it by one.
export function effectiveRange(terrain, unit) {
  return unit.range + (terrainAt(terrain, unit.x, unit.y) === 'hill' && unit.range > 1 ? 1 : 0);
}

export function tilesInRange(terrain, unit) {
  const r = effectiveRange(terrain, unit);
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= unit.minRange && d <= r) out.push({ x, y });
  }
  return out;
}
