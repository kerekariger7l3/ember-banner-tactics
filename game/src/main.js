// Ember Banner entry point: game loop, turn pacing (enemy turns play
// out on timers so the player can follow them), and battle lifecycle.
import { VIEW_W, VIEW_H } from './config.js';
import { newBattle, startBattle, nextTurn, activeUnit, logLine } from './world.js';
import { playFoeTurn } from './ai.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { applyShotPose } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed')) || 1;

const game = {
  state: newBattle(seed),
  begin() {
    if (this.state.phase !== 'start') return;
    startBattle(this.state);
    this.maybeRunFoe();
  },
  newBattle() {
    seed = (seed * 31 + 7) % 100000;
    this.state = newBattle(seed);
    startBattle(this.state);
    logLine(this.state, 'A new battle at the ford!');
    this.maybeRunFoe();
  },
  // Space / End Turn button: start, restart, or pass the hero's turn.
  primaryAction() {
    const s = this.state;
    if (s.phase === 'start') return this.begin();
    if (s.phase === 'over') return this.newBattle();
    const u = activeUnit(s);
    if (!s.busy && u && u.team === 'hero') {
      logLine(s, `${u.name} ends the turn.`);
      this.advance();
    }
  },
  // After a hero acts: auto-advance once move and action are both spent.
  afterHeroAction() {
    const s = this.state;
    if (s.phase === 'over') return;
    const u = activeUnit(s);
    if (u && !u.canMove && !u.canAct) this.advance();
  },
  advance() {
    nextTurn(this.state);
    this.maybeRunFoe();
  },
  // Enemy turns resolve one at a time with a readable pause.
  maybeRunFoe() {
    const s = this.state;
    const u = activeUnit(s);
    if (s.phase !== 'play' || !u || u.team !== 'foe' || shot) return;
    s.busy = true;
    setTimeout(() => {
      if (this.state !== s) return; // battle was restarted meanwhile
      playFoeTurn(s, u);
      s.busy = false;
      if (s.phase === 'play') this.advance();
    }, 750);
  },
};

attachInput(canvas, game);
if (shot) applyShotPose(game.state, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const s = game.state;
  s.time += dt;
  for (const u of s.units) {
    u.flash = Math.max(0, u.flash - dt * 3);
    u.shake = Math.max(0, u.shake - dt * 3);
  }
  render(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
