// Unit roster: four heroes of the Ember Banner against five Ash Raiders.
// Each class has a silhouette glyph, a stat line and one signature ability.
const DEFS = [
  // --- Heroes (player) ---
  { id: 'bram', name: 'Bram', cls: 'Knight', team: 'hero', x: 1, y: 3, hp: 36, move: 4, range: 1, minRange: 1, atk: 10, def: 3, spd: 5, glyph: 'shield', color: '#3d8bdb',
    ability: { name: 'Shield Bash', blurb: 'Adjacent foe: 4 dmg, pushed back 1, stunned (skips next turn).' } },
  { id: 'sella', name: 'Sella', cls: 'Archer', team: 'hero', x: 0, y: 1, hp: 23, move: 4, range: 3, minRange: 2, atk: 9, def: 1, spd: 8, glyph: 'bow', color: '#4fae4a',
    ability: { name: 'Piercing Shot', blurb: 'Straight line up to 4: hits every foe in the line for 6.' } },
  { id: 'odo', name: 'Odo', cls: 'Mage', team: 'hero', x: 0, y: 5, hp: 21, move: 3, range: 3, minRange: 1, atk: 11, def: 0, spd: 6, glyph: 'flame', color: '#9b59d0',
    ability: { name: 'Ember Blast', blurb: 'Range 3: 5 fire damage to a 3x3 area. Friendly fire!' } },
  { id: 'mira', name: 'Mira', cls: 'Cleric', team: 'hero', x: 1, y: 5, hp: 25, move: 4, range: 2, minRange: 1, atk: 7, def: 1, spd: 7, glyph: 'sun', color: '#e8b93c',
    ability: { name: 'Mend', blurb: 'Heal an ally within 3 for 10 HP.' } },
  // --- Ash Raiders (enemy) ---
  { id: 'ghor', name: 'Ghor', cls: 'Brute', team: 'foe', x: 9, y: 3, hp: 30, move: 3, range: 1, minRange: 1, atk: 9, def: 2, spd: 4, glyph: 'axe', color: '#b5502f',
    ability: { name: 'Cleave', blurb: 'Hits hard up close.' } },
  { id: 'vex', name: 'Vex', cls: 'Raider Archer', team: 'foe', x: 11, y: 1, hp: 17, move: 4, range: 3, minRange: 2, atk: 6, def: 0, spd: 9, glyph: 'bow', color: '#c46a3a',
    ability: { name: 'Volley', blurb: 'Long shots from the hills.' } },
  { id: 'nyx', name: 'Nyx', cls: 'Hexer', team: 'foe', x: 11, y: 5, hp: 16, move: 3, range: 3, minRange: 1, atk: 8, def: 0, spd: 6, glyph: 'moon', color: '#7a4a8c',
    ability: { name: 'Ash Hex', blurb: 'Burning curses at range.' } },
  { id: 'fang', name: 'Fang', cls: 'War Hound', team: 'foe', x: 8, y: 5, hp: 15, move: 6, range: 1, minRange: 1, atk: 6, def: 0, spd: 10, glyph: 'fang', color: '#8c6a4a',
    ability: { name: 'Lunge', blurb: 'Very fast. Hunts the wounded.' } },
  { id: 'kael', name: 'Kael', cls: 'Ash Captain', team: 'foe', x: 10, y: 3, hp: 32, move: 4, range: 1, minRange: 1, atk: 10, def: 3, spd: 7, glyph: 'crown', color: '#8c2b1e',
    ability: { name: 'Rally', blurb: 'The captain must fall with his raiders.' } },
];

export function spawnUnits() {
  return DEFS.map((d) => ({
    ...d, maxHp: d.hp, alive: true, stunned: false,
    canMove: false, canAct: false, flash: 0, shake: 0,
  }));
}

export const unitLabel = (u) => `${u.name} the ${u.cls}`;
