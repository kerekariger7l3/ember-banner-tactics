// Battle state and rules: initiative turn order, movement, attacks with
// terrain cover and counterattacks, signature abilities, win/lose.
import { manhattan } from './config.js';
import { buildTerrain, reachableTiles, effectiveRange, terrainAt, coverAt } from './map.js';
import { spawnUnits, unitLabel } from './units.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export function newBattle(seed = 1) {
  const units = spawnUnits();
  const state = {
    seed, rng: makeRng(seed * 7919 + 13),
    terrain: buildTerrain(), units,
    phase: 'start', // start | play | over
    round: 1, order: [], turnIdx: 0,
    hover: null, abilityMode: false, busy: false,
    log: ['The Ash Raiders hold the far bank. Drive them off!'],
    floaters: [], stats: { dealt: 0, taken: 0, kills: 0 },
    result: null, time: 0, helpOpen: false,
  };
  state.order = initiativeOrder(units);
  return state;
}

// Fastest first; ties broken by roster order. Dead units drop out.
export function initiativeOrder(units) {
  return units.filter((u) => u.alive)
    .map((u, i) => ({ u, i }))
    .sort((a, b) => b.u.spd - a.u.spd || a.i - b.i)
    .map((e) => e.u);
}

export const activeUnit = (s) => s.order[s.turnIdx] || null;
export const heroesAlive = (s) => s.units.filter((u) => u.team === 'hero' && u.alive);
export const foesAlive = (s) => s.units.filter((u) => u.team === 'foe' && u.alive);
export const unitAt = (s, x, y) => s.units.find((u) => u.alive && u.x === x && u.y === y) || null;

export function logLine(s, text) {
  s.log.push(text);
  if (s.log.length > 30) s.log.shift();
}
export function floater(s, x, y, text, color) {
  s.floaters.push({ x, y, text, color, born: s.time });
}

// What an attack would do, before dice: shown in the damage preview.
export function attackPreview(s, attacker, defender) {
  const cover = coverAt(s.terrain, defender.x, defender.y);
  const hill = terrainAt(s.terrain, attacker.x, attacker.y) === 'hill' ? 1 : 0;
  const dmg = Math.max(1, attacker.atk + hill - defender.def - cover);
  const hit = terrainAt(s.terrain, defender.x, defender.y) === 'forest' ? 70 : 92;
  const dist = manhattan(attacker, defender);
  const canCounter = dist >= defender.minRange && dist <= effectiveRange(s.terrain, defender);
  const counter = canCounter
    ? Math.max(1, defender.atk - attacker.def - coverAt(s.terrain, attacker.x, attacker.y)) : 0;
  return { dmg, hit, cover, hill, counter };
}

function applyDamage(s, target, amount, source) {
  target.hp -= amount;
  target.flash = 1; target.shake = 1;
  if (source && source.team === 'hero') s.stats.dealt += amount;
  if (target.team === 'hero') s.stats.taken += amount;
  floater(s, target.x, target.y, `-${amount}`, target.team === 'hero' ? '#ff8a7a' : '#ffd75e');
  if (target.hp <= 0 && target.alive) {
    target.hp = 0; target.alive = false;
    if (target.team === 'foe') s.stats.kills++;
    floater(s, target.x, target.y, 'FALLEN', '#ffffff');
    logLine(s, `${unitLabel(target)} has fallen!`);
    sfx.death();
  }
  checkEnd(s);
}

export function checkEnd(s) {
  if (s.phase === 'over') return;
  if (foesAlive(s).length === 0) {
    s.phase = 'over'; s.result = 'victory'; sfx.victory();
    logLine(s, 'Victory! The Ember Banner flies over the ford.');
  } else if (heroesAlive(s).length === 0) {
    s.phase = 'over'; s.result = 'defeat'; sfx.defeat();
    logLine(s, 'Defeat... the banner falls.');
  }
}

// One strike, with hit roll and a counterattack if the defender survives
// and the attacker stands inside the defender's range.
export function strike(s, attacker, defender, { counter = true } = {}) {
  const p = attackPreview(s, attacker, defender);
  if (attacker.glyph === 'bow') sfx.bow();
  else if (attacker.cls === 'Mage' || attacker.cls === 'Hexer') sfx.magic();
  else sfx.sword();
  if (s.rng.range(1, 100) > p.hit) {
    floater(s, defender.x, defender.y, 'MISS', '#cfd8e3');
    logLine(s, `${attacker.name} attacks ${defender.name} — missed${p.cover ? ' (forest cover)' : ''}!`);
    sfx.miss();
  } else {
    const dmg = Math.max(1, p.dmg + s.rng.range(-1, 1));
    logLine(s, `${attacker.name} hits ${defender.name} for ${dmg}${p.cover ? ' (cover soaked some)' : ''}.`);
    applyDamage(s, defender, dmg, attacker);
    sfx.hurt();
  }
  if (counter && defender.alive && attacker.alive && s.phase !== 'over' && p.counter > 0) {
    const back = Math.max(1, p.counter + s.rng.range(-1, 1));
    logLine(s, `${defender.name} counters for ${back}.`);
    applyDamage(s, attacker, back, defender);
  }
}

export function moveUnit(s, unit, tile) {
  unit.x = tile.x; unit.y = tile.y;
  unit.canMove = false;
  sfx.step();
  logLine(s, `${unit.name} moves to ${terrainName(s, tile)}.`);
}
const terrainName = (s, t) => ({ plain: 'the plains', forest: 'the emberwood', hill: 'a hill', bridge: 'the bridge', shrine: 'the shrine', river: 'the river' }[terrainAt(s.terrain, t.x, t.y)]);

// Signature abilities. Returns true when the ability was spent.
export function useAbility(s, unit, target) {
  const dist = manhattan(unit, target);
  if (unit.id === 'bram') { // Shield Bash: damage, push, stun
    if (target.team !== 'foe' || dist !== 1) return false;
    sfx.stun();
    logLine(s, `Bram shield-bashes ${target.name} — stunned!`);
    applyDamage(s, target, 4, unit);
    const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
    const nx = target.x + dx, ny = target.y + dy;
    if (target.alive && !unitAt(s, nx, ny) && terrainAt(s.terrain, nx, ny) !== 'river'
        && nx >= 0 && ny >= 0 && nx < 12 && ny < 7) { target.x = nx; target.y = ny; }
    if (target.alive) target.stunned = true;
    return true;
  }
  if (unit.id === 'sella') { // Piercing Shot: whole straight line
    if (target.team !== 'foe' || (target.x !== unit.x && target.y !== unit.y) || dist > 4 || dist < 1) return false;
    sfx.bow();
    const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
    let hit = 0;
    for (let i = 1; i <= 4; i++) {
      const u = unitAt(s, unit.x + dx * i, unit.y + dy * i);
      if (u && u.team === 'foe') { applyDamage(s, u, 6, unit); hit++; }
    }
    logLine(s, `Sella's piercing shot spears ${hit} raider${hit === 1 ? '' : 's'}!`);
    return hit > 0;
  }
  if (unit.id === 'odo') { // Ember Blast: 3x3, friendly fire
    if (dist > 3) return false;
    sfx.blast();
    floater(s, target.x, target.y, 'EMBER BLAST', '#ffb347');
    for (const u of [...s.units]) {
      if (u.alive && Math.abs(u.x - target.x) <= 1 && Math.abs(u.y - target.y) <= 1) {
        applyDamage(s, u, 5, unit);
      }
    }
    logLine(s, 'Odo calls down an ember blast!');
    return true;
  }
  if (unit.id === 'mira') { // Mend
    if (target.team !== 'hero' || dist > 3 || target.hp >= target.maxHp) return false;
    sfx.heal();
    const healed = Math.min(10, target.maxHp - target.hp);
    target.hp += healed;
    floater(s, target.x, target.y, `+${healed}`, '#7be382');
    logLine(s, `Mira mends ${target.name} for ${healed} HP.`);
    return true;
  }
  return false;
}

// Advance to the next living unit in initiative order; wrap = new round.
export function nextTurn(s) {
  if (s.phase === 'over') return null;
  s.abilityMode = false;
  for (let guard = 0; guard < 40; guard++) {
    s.turnIdx++;
    if (s.turnIdx >= s.order.length) {
      s.round++;
      s.order = initiativeOrder(s.units);
      s.turnIdx = 0;
      logLine(s, `— Round ${s.round} —`);
    }
    const u = activeUnit(s);
    if (!u || !u.alive) continue;
    if (u.stunned) {
      u.stunned = false;
      floater(s, u.x, u.y, 'STUNNED', '#ffe27a');
      logLine(s, `${u.name} is stunned and loses the turn.`);
      continue;
    }
    beginTurn(s, u);
    return u;
  }
  return null;
}

export function beginTurn(s, u) {
  u.canMove = true;
  u.canAct = true;
  if (terrainAt(s.terrain, u.x, u.y) === 'shrine' && u.hp < u.maxHp) {
    const healed = Math.min(4, u.maxHp - u.hp);
    u.hp += healed;
    floater(s, u.x, u.y, `+${healed} shrine`, '#7be382');
    logLine(s, `The ember shrine restores ${u.name} (+${healed}).`);
  }
  if (u.team === 'hero') sfx.turn();
}

export function startBattle(s) {
  s.phase = 'play';
  s.order = initiativeOrder(s.units);
  s.turnIdx = 0;
  const first = activeUnit(s);
  if (first) beginTurn(s, first);
  logLine(s, `Round 1 — ${first ? first.name : ''} acts first (initiative by speed).`);
  return first;
}

export const moveTilesFor = (s, u) => (u && u.canMove ? reachableTiles(s.terrain, s.units, u) : []);
export function attackTargetsFor(s, u) {
  if (!u || !u.canAct) return [];
  const r = effectiveRange(s.terrain, u);
  return foesAlive(s).concat(heroesAlive(s)).filter((t) => {
    if (t.team === u.team) return false;
    const d = manhattan(u, t);
    return d >= u.minRange && d <= r;
  });
}
