// Ash Raider AI: advance on the nearest hero (the hound hunts the
// wounded), take the best shot available, prefer hills and forest cover.
import { manhattan } from './config.js';
import { reachableTiles, effectiveRange, terrainAt } from './map.js';
import { heroesAlive, strike, moveUnit, attackPreview } from './world.js';

function bestTargetFrom(s, foe, x, y) {
  const ghost = { ...foe, x, y };
  const r = effectiveRange(s.terrain, ghost);
  let best = null;
  for (const hero of heroesAlive(s)) {
    const d = manhattan(ghost, hero);
    if (d < foe.minRange || d > r) continue;
    const p = attackPreview(s, ghost, hero);
    // Expected value: damage, kill bonus, minus counter risk.
    let score = p.dmg * (p.hit / 100) - p.counter * 0.6;
    if (p.dmg >= hero.hp) score += 30;
    score += (1 - hero.hp / hero.maxHp) * 4; // finish the wounded
    if (!best || score > best.score) best = { hero, score };
  }
  return best;
}

// Plays one foe turn synchronously (the caller paces it with timers).
export function playFoeTurn(s, foe) {
  if (!foe.alive || s.phase === 'over') return;
  const heroes = heroesAlive(s);
  if (!heroes.length) return;

  // 1) Shoot from here if a good target is already in range.
  let shot = bestTargetFrom(s, foe, foe.x, foe.y);
  if (shot && foe.range > 1) { strike(s, foe, shot.hero); foe.canAct = false; return; }

  // 2) Otherwise move: best tile = can attack from it, else closest to
  //    the prey, with a taste for cover and high ground.
  const prey = foe.id === 'fang'
    ? heroes.reduce((a, b) => (a.hp <= b.hp ? a : b))
    : heroes.reduce((a, b) => (manhattan(foe, a) <= manhattan(foe, b) ? a : b));
  let bestTile = null;
  for (const tile of reachableTiles(s.terrain, s.units, foe)) {
    const from = bestTargetFrom(s, foe, tile.x, tile.y);
    const terr = terrainAt(s.terrain, tile.x, tile.y);
    let score = -manhattan(tile, prey) * 2 - tile.cost * 0.1;
    if (from) score += 40 + from.score;
    if (terr === 'forest') score += 3;
    if (terr === 'hill' && foe.range > 1) score += 3;
    if (terr === 'bridge') score -= 1; // exposed crossing
    if (!bestTile || score > bestTile.score) bestTile = { tile, score, from };
  }
  if (bestTile && (bestTile.tile.x !== foe.x || bestTile.tile.y !== foe.y)) {
    moveUnit(s, foe, bestTile.tile);
  }
  // 3) Attack after moving if possible.
  shot = bestTargetFrom(s, foe, foe.x, foe.y);
  if (shot) strike(s, foe, shot.hero);
  foe.canMove = false;
  foe.canAct = false;
}
