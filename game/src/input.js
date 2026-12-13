// Mouse and keyboard: click blue tiles to move, red-ringed foes to
// attack (hover previews damage), panel buttons for ability / end turn.
import { BOARD_X, BOARD_Y, TILE_W, TILE_H, COLS, ROWS } from './config.js';
import { activeUnit, unitAt, moveUnit, strike, useAbility, moveTilesFor, attackTargetsFor, logLine } from './world.js';
import { sfx, toggleMute } from './audio.js';

// Panel button rectangles, shared with render.js.
export const BUTTONS = [
  { id: 'ability', x: 906, y: 356, w: 168, h: 34, label: '★ Ability' },
  { id: 'end', x: 1082, y: 356, w: 168, h: 34, label: 'End Turn ▸' },
  { id: 'help', x: 906, y: 396, w: 168, h: 30, label: '? How to play' },
  { id: 'new', x: 1082, y: 396, w: 168, h: 30, label: '↻ New Battle' },
];

export function tileFromPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE_W);
  const y = Math.floor((py - BOARD_Y) / TILE_H);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

export function attachInput(canvas, game) {
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { px: (e.clientX - r.left) * (canvas.width / r.width), py: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('mousemove', (e) => {
    const { px, py } = pos(e);
    game.state.hover = tileFromPixel(px, py);
    game.state.hoverPx = { px, py };
  });
  canvas.addEventListener('click', (e) => {
    const { px, py } = pos(e);
    handleClick(game, px, py);
  });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'm') { logLine(game.state, toggleMute() ? 'Sound off.' : 'Sound on.'); }
    else if (k === 'r') game.newBattle();
    else if (k === 'h' || k === '?') game.state.helpOpen = !game.state.helpOpen;
    else if (k === ' ' || k === 'enter') { e.preventDefault(); game.primaryAction(); }
    else if (k === 'a') toggleAbility(game);
    else if (k === 'escape') { game.state.abilityMode = false; game.state.helpOpen = false; }
  });
}

export function toggleAbility(game) {
  const s = game.state;
  const u = activeUnit(s);
  if (s.phase === 'play' && u && u.team === 'hero' && u.canAct && !s.busy) {
    s.abilityMode = !s.abilityMode;
    sfx.select();
    if (s.abilityMode) logLine(s, `${u.name}: ${u.ability.name} — pick a target.`);
  }
}

function handleClick(game, px, py) {
  const s = game.state;
  const btn = BUTTONS.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  if (btn) {
    if (btn.id === 'ability') toggleAbility(game);
    else if (btn.id === 'end') game.primaryAction();
    else if (btn.id === 'help') s.helpOpen = !s.helpOpen;
    else if (btn.id === 'new') game.newBattle();
    return;
  }
  if (s.phase === 'start') { game.begin(); return; }
  if (s.phase === 'over') { game.newBattle(); return; }
  if (s.busy || s.helpOpen) return;
  const u = activeUnit(s);
  if (!u || u.team !== 'hero') return;
  const tile = tileFromPixel(px, py);
  if (!tile) return;
  const clicked = unitAt(s, tile.x, tile.y);

  if (s.abilityMode) {
    // Ember Blast targets a tile; the others target a unit.
    const target = u.id === 'odo' ? tile : clicked;
    if (target && useAbility(s, u, target)) {
      u.canAct = false; s.abilityMode = false;
      game.afterHeroAction();
    } else {
      logLine(s, 'That target will not work for this ability.');
    }
    return;
  }
  if (clicked && clicked.team === 'foe' && attackTargetsFor(s, u).includes(clicked)) {
    strike(s, u, clicked);
    u.canAct = false;
    game.afterHeroAction();
    return;
  }
  const dest = moveTilesFor(s, u).find((t) => t.x === tile.x && t.y === tile.y);
  if (dest && (dest.x !== u.x || dest.y !== u.y)) {
    moveUnit(s, u, dest);
    if (!u.canAct) game.afterHeroAction();
    return;
  }
  if (clicked) sfx.select();
}
