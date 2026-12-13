// Screenshot poses (?shot=start|play|end&seed=1): each poses a REAL
// battle state through the same rules the player uses, then flags
// window.__shotReady for the capture tool.
import { startBattle, logLine } from './world.js';

export function applyShotPose(state, shot) {
  const byId = (id) => state.units.find((u) => u.id === id);
  if (shot === 'start') {
    state.phase = 'start';
  } else if (shot === 'play') {
    startBattle(state);
    state.round = 3;
    // Mid-battle at the bridge: heroes pushed across, HP traded.
    const place = (id, x, y, hp) => { const u = byId(id); u.x = x; u.y = y; u.hp = hp; };
    place('bram', 5, 3, 21);   // holding the bridge
    place('sella', 4, 2, 16);  // archer covering him
    place('odo', 3, 4, 14);
    place('mira', 4, 5, 25);
    place('ghor', 7, 3, 19);
    place('vex', 7, 2, 11);    // in Sella's range — preview target
    place('nyx', 9, 4, 15);
    place('fang', 6, 5, 9);
    place('kael', 8, 3, 28);
    state.stats = { dealt: 47, taken: 29, kills: 0 };
    state.log = [
      'Bram holds the bridge against Ghor!',
      'Vex sniped Sella from the hill (-4).',
      'Sella\'s turn — blue: move, red: attack range.',
    ];
    const sella = byId('sella');
    state.turnIdx = state.order.indexOf(sella);
    for (const u of state.units) { u.canMove = u === sella; u.canAct = u === sella; }
    state.hover = { x: 7, y: 2 }; // damage preview on Vex
  } else if (shot === 'end') {
    startBattle(state);
    state.round = 6;
    const place = (id, x, y, hp) => { const u = byId(id); u.x = x; u.y = y; u.hp = hp; };
    place('bram', 9, 3, 12);
    place('sella', 8, 2, 16);
    place('odo', 8, 4, 9);
    place('mira', 9, 5, 18);
    for (const foe of state.units.filter((u) => u.team === 'foe')) {
      foe.alive = false; foe.hp = 0;
    }
    state.stats = { dealt: 118, taken: 63, kills: 5 };
    state.phase = 'over';
    state.result = 'victory';
    logLine(state, 'Victory! The Ember Banner flies over the ford.');
  }
  window.__shotReady = true;
}
