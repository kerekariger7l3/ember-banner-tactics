// Canvas rendering: battlefield, terrain art, range overlays, unit
// tokens with class glyphs, side panel (turn order, unit card, log),
// and the start / help / victory screens.
import { VIEW_W, VIEW_H, COLS, ROWS, TILE_W, TILE_H, BOARD_X, BOARD_Y, PANEL_X, PANEL_W, COLORS, TERRAIN_INFO, tileCenter, manhattan } from './config.js';
import { activeUnit, unitAt, moveTilesFor, attackTargetsFor, attackPreview, foesAlive, heroesAlive } from './world.js';
import { tilesInRange, terrainAt } from './map.js';
import { BUTTONS } from './input.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';
function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const TILE_FILL = { plain: '#7fa653', plainAlt: '#759c4c', forest: '#4d7a3a', hill: '#a98a52', river: '#2e6ea8', bridge: '#9a6b3f', shrine: '#8a6a9e' };

function drawTerrainTile(ctx, kind, x, y, t) {
  const px = BOARD_X + x * TILE_W, py = BOARD_Y + y * TILE_H;
  ctx.fillStyle = kind === 'plain' ? ((x + y) % 2 ? TILE_FILL.plain : TILE_FILL.plainAlt) : TILE_FILL[kind];
  ctx.fillRect(px, py, TILE_W, TILE_H);
  ctx.save();
  ctx.beginPath(); ctx.rect(px, py, TILE_W, TILE_H); ctx.clip();
  if (kind === 'forest') {
    for (const [ox, oy, s] of [[18, 34, 1], [38, 26, 1.25], [56, 36, 0.9]]) {
      ctx.fillStyle = '#2f5524';
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - 18 * s); ctx.lineTo(px + ox - 10 * s, py + oy); ctx.lineTo(px + ox + 10 * s, py + oy);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3d22'; ctx.fillRect(px + ox - 2, py + oy, 4, 6);
      ctx.fillStyle = 'rgba(255,140,50,0.85)';
      ctx.beginPath(); ctx.arc(px + ox + 4 * s, py + oy - 9 * s, 2.2, 0, 7); ctx.fill();
    }
  } else if (kind === 'hill') {
    ctx.fillStyle = '#8f713d';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 46); ctx.lineTo(px + 36, py + 14); ctx.lineTo(px + 64, py + 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(px + 29, py + 23); ctx.lineTo(px + 36, py + 14); ctx.lineTo(px + 43, py + 23); ctx.lineTo(px + 36, py + 27); ctx.closePath(); ctx.fill();
  } else if (kind === 'river') {
    ctx.strokeStyle = 'rgba(190,225,255,0.75)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 13 + i * 16 + Math.sin(t * 2 + x + i) * 1.5;
      ctx.beginPath();
      for (let wx = 0; wx <= TILE_W; wx += 6) ctx.lineTo(px + wx, wy + Math.sin(wx / 9 + t * 3) * 2);
      ctx.stroke();
    }
  } else if (kind === 'bridge') {
    ctx.fillStyle = '#2e6ea8'; ctx.fillRect(px, py, TILE_W, TILE_H);
    ctx.fillStyle = '#a97a48'; ctx.fillRect(px, py + 8, TILE_W, TILE_H - 16);
    ctx.strokeStyle = '#6e4c26'; ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(px + i * 18, py + 8); ctx.lineTo(px + i * 18, py + TILE_H - 8); ctx.stroke(); }
    ctx.strokeStyle = '#54381a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(px, py + 9); ctx.lineTo(px + TILE_W, py + 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py + TILE_H - 9); ctx.lineTo(px + TILE_W, py + TILE_H - 9); ctx.stroke();
  } else if (kind === 'shrine') {
    ctx.fillStyle = '#6e5484'; ctx.beginPath(); ctx.arc(px + 36, py + 30, 19, 0, 7); ctx.fill();
    ctx.fillStyle = '#57406b'; ctx.fillRect(px + 28, py + 34, 16, 12);
    const fl = 1 + Math.sin(t * 6) * 0.15;
    ctx.fillStyle = '#ff8a2f';
    ctx.beginPath(); ctx.moveTo(px + 36, py + 30 - 17 * fl); ctx.quadraticCurveTo(px + 45, py + 30, px + 36, py + 36);
    ctx.quadraticCurveTo(px + 27, py + 30, px + 36, py + 30 - 17 * fl); ctx.fill();
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(px + 36, py + 30, 4.5, 0, 7); ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(50,80,30,0.35)'; ctx.lineWidth = 1.6;
    for (const [ox, oy] of [[14, 40], [52, 16], [34, 48]]) {
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy); ctx.lineTo(px + ox - 3, py + oy - 7);
      ctx.moveTo(px + ox + 4, py + oy); ctx.lineTo(px + ox + 6, py + oy - 8); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(28,20,14,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
}

// Class glyphs drawn as bold silhouettes inside the unit token.
function drawGlyph(ctx, glyph, cx, cy, s, color) {
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2.6 * s;
  ctx.lineCap = 'round';
  if (glyph === 'shield') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10 * s); ctx.lineTo(cx + 8 * s, cy - 6 * s); ctx.lineTo(cx + 8 * s, cy + 2 * s);
    ctx.quadraticCurveTo(cx + 8 * s, cy + 9 * s, cx, cy + 12 * s);
    ctx.quadraticCurveTo(cx - 8 * s, cy + 9 * s, cx - 8 * s, cy + 2 * s);
    ctx.lineTo(cx - 8 * s, cy - 6 * s); ctx.closePath(); ctx.fill();
  } else if (glyph === 'bow') {
    ctx.beginPath(); ctx.arc(cx - 2 * s, cy, 10 * s, -1.25, 1.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 2.5 * s, cy - 9.5 * s); ctx.lineTo(cx + 2.5 * s, cy + 9.5 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 6 * s, cy); ctx.lineTo(cx + 10 * s, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 10 * s, cy); ctx.lineTo(cx + 5 * s, cy - 3.5 * s); ctx.lineTo(cx + 5 * s, cy + 3.5 * s); ctx.closePath(); ctx.fill();
  } else if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12 * s);
    ctx.quadraticCurveTo(cx + 9 * s, cy - 1 * s, cx + 6 * s, cy + 6 * s);
    ctx.quadraticCurveTo(cx + 3 * s, cy + 12 * s, cx, cy + 12 * s);
    ctx.quadraticCurveTo(cx - 8 * s, cy + 10 * s, cx - 7 * s, cy + 1 * s);
    ctx.quadraticCurveTo(cx - 6 * s, cy - 6 * s, cx, cy - 12 * s);
    ctx.fill();
  } else if (glyph === 'sun') {
    ctx.beginPath(); ctx.arc(cx, cy, 5.5 * s, 0, 7); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 8 * s, cy + Math.sin(a) * 8 * s);
      ctx.lineTo(cx + Math.cos(a) * 12 * s, cy + Math.sin(a) * 12 * s);
      ctx.stroke();
    }
  } else if (glyph === 'axe') {
    ctx.beginPath(); ctx.moveTo(cx - 7 * s, cy + 11 * s); ctx.lineTo(cx + 6 * s, cy - 9 * s); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 1 * s, cy - 12 * s); ctx.quadraticCurveTo(cx + 13 * s, cy - 8 * s, cx + 10 * s, cy + 2 * s);
    ctx.quadraticCurveTo(cx + 4 * s, cy - 2 * s, cx + 1 * s, cy - 12 * s); ctx.fill();
  } else if (glyph === 'moon') {
    ctx.beginPath(); ctx.arc(cx, cy, 10 * s, 0.6, 5.7); ctx.quadraticCurveTo(cx - 2 * s, cy, cx + 8.2 * s, cy - 5.6 * s); ctx.fill();
  } else if (glyph === 'fang') {
    for (const ox of [-6, 6]) {
      ctx.beginPath();
      ctx.moveTo(cx + (ox - 3.5) * s, cy - 9 * s); ctx.lineTo(cx + (ox + 3.5) * s, cy - 9 * s);
      ctx.quadraticCurveTo(cx + ox * s, cy + 4 * s, cx + (ox - 1) * s, cy + 12 * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (glyph === 'crown') {
    ctx.beginPath();
    ctx.moveTo(cx - 11 * s, cy + 8 * s); ctx.lineTo(cx - 11 * s, cy - 4 * s); ctx.lineTo(cx - 5 * s, cy + 2 * s);
    ctx.lineTo(cx, cy - 10 * s); ctx.lineTo(cx + 5 * s, cy + 2 * s); ctx.lineTo(cx + 11 * s, cy - 4 * s);
    ctx.lineTo(cx + 11 * s, cy + 8 * s); ctx.closePath(); ctx.fill();
  }
}

function drawUnit(ctx, s, u, isActive) {
  const { px, py } = tileCenter(u.x, u.y);
  const shakeX = u.shake > 0 ? Math.sin(s.time * 60) * 3 * u.shake : 0;
  const cx = px + shakeX, cy = py - 3;
  // Team banner pennant behind the token.
  ctx.fillStyle = u.team === 'hero' ? COLORS.hero : COLORS.foe;
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy - 24); ctx.lineTo(cx + 15, cy - 24); ctx.lineTo(cx + 8, cy - 15); ctx.lineTo(cx - 17, cy - 15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(cx - 19, cy - 25, 3, 30);
  // Token body.
  ctx.beginPath(); ctx.arc(cx, cy + 3, 19, 0, 7);
  ctx.fillStyle = u.color; ctx.fill();
  ctx.lineWidth = isActive ? 4 : 2.5;
  ctx.strokeStyle = isActive ? '#ffe27a' : (u.team === 'hero' ? COLORS.heroDark : COLORS.foeDark);
  ctx.stroke();
  if (u.flash > 0) {
    ctx.beginPath(); ctx.arc(cx, cy + 3, 19, 0, 7);
    ctx.fillStyle = `rgba(255,255,255,${0.65 * u.flash})`; ctx.fill();
  }
  drawGlyph(ctx, u.glyph, cx, cy + 3, 1, '#fff6e0');
  if (u.stunned) text(ctx, '✦', cx + 16, cy - 12, 16, '#ffe27a', 'center');
  // Name + HP bar under the token.
  text(ctx, u.name, cx, py + 24, 11.5, '#ffffff', 'center');
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(cx - 20, py + 15, 40, 5);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.5 ? COLORS.good : frac > 0.25 ? '#f2b544' : COLORS.bad;
  ctx.fillRect(cx - 19, py + 16, 38 * frac, 3);
}

function drawOverlays(ctx, s) {
  const u = activeUnit(s);
  if (s.phase !== 'play' || !u || u.team !== 'hero' || s.busy) return;
  // Attack range wash (red) under move range (blue) so both read.
  if (u.canAct && !s.abilityMode) {
    ctx.fillStyle = 'rgba(255,64,48,0.30)';
    ctx.strokeStyle = 'rgba(255,90,70,0.65)';
    ctx.lineWidth = 1.6;
    for (const t of tilesInRange(s.terrain, u)) {
      ctx.fillRect(BOARD_X + t.x * TILE_W + 2, BOARD_Y + t.y * TILE_H + 2, TILE_W - 4, TILE_H - 4);
      ctx.strokeRect(BOARD_X + t.x * TILE_W + 2, BOARD_Y + t.y * TILE_H + 2, TILE_W - 4, TILE_H - 4);
    }
  }
  const moves = moveTilesFor(s, u);
  ctx.fillStyle = COLORS.moveBlue;
  for (const t of moves) {
    if (t.x === u.x && t.y === u.y) continue;
    roundRect(ctx, BOARD_X + t.x * TILE_W + 3, BOARD_Y + t.y * TILE_H + 3, TILE_W - 6, TILE_H - 6, 7);
    ctx.fill();
  }
  // Path preview to the hovered reachable tile.
  if (s.hover) {
    const dest = moves.find((t) => t.x === s.hover.x && t.y === s.hover.y);
    if (dest && dest.path.length > 1) {
      ctx.fillStyle = '#ffffff';
      for (const p of dest.path.slice(1)) {
        const c = tileCenter(p.x, p.y);
        ctx.beginPath(); ctx.arc(c.px, c.py, 4.5, 0, 7); ctx.fill();
      }
      text(ctx, `move ${dest.cost}`, tileCenter(dest.x, dest.y).px, BOARD_Y + dest.y * TILE_H + 11, 12, '#ffffff', 'center');
    }
  }
  // Targetable foes get a pulsing red ring.
  const pulse = 2.5 + Math.sin(s.time * 6) * 1.2;
  for (const foe of attackTargetsFor(s, u)) {
    const c = tileCenter(foe.x, foe.y);
    ctx.strokeStyle = '#ff4030'; ctx.lineWidth = pulse;
    ctx.beginPath(); ctx.arc(c.px, c.py, 25, 0, 7); ctx.stroke();
    text(ctx, '⚔', c.px + 24, c.py - 22, 15, '#ff6a55', 'center');
  }
  if (s.abilityMode) {
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    const r = u.id === 'bram' ? 1 : u.id === 'sella' ? 4 : 3;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (Math.abs(x - u.x) + Math.abs(y - u.y) <= r && !(x === u.x && y === u.y)) {
        ctx.strokeRect(BOARD_X + x * TILE_W + 4, BOARD_Y + y * TILE_H + 4, TILE_W - 8, TILE_H - 8);
      }
    }
    ctx.setLineDash([]);
  }
}

function drawPanel(ctx, s) {
  const x = PANEL_X;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, 8, PANEL_W, VIEW_H - 16, 12); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '⚑ EMBER BANNER', x + 16, 30, 24, COLORS.gold);
  text(ctx, `Round ${s.round}`, x + PANEL_W - 16, 30, 19, COLORS.text, 'right');
  const left = foesAlive(s).length;
  text(ctx, `Objective: defeat the Ash Raiders (${left} left)`, x + 16, 54, 14.5, COLORS.parchment);

  // Turn order queue.
  text(ctx, 'TURN ORDER  (initiative by speed)', x + 16, 76, 12.5, COLORS.muted);
  const order = s.phase === 'start' ? s.order : s.order;
  order.forEach((u, i) => {
    const y = 92 + i * 21;
    const isActive = s.phase !== 'start' && i === s.turnIdx && u.alive;
    if (isActive) {
      ctx.fillStyle = 'rgba(242,181,68,0.25)';
      roundRect(ctx, x + 10, y - 9, PANEL_W - 20, 19, 5); ctx.fill();
    }
    ctx.globalAlpha = u.alive ? 1 : 0.35;
    ctx.beginPath(); ctx.arc(x + 24, y, 8, 0, 7);
    ctx.fillStyle = u.color; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = u.team === 'hero' ? COLORS.hero : COLORS.foe; ctx.stroke();
    drawGlyph(ctx, u.glyph, x + 24, y, 0.5, '#fff6e0');
    text(ctx, `${isActive ? '▸ ' : ''}${u.name} · ${u.cls}`, x + 38, y, 13.5, isActive ? '#ffe27a' : COLORS.text);
    text(ctx, u.alive ? `HP ${u.hp}/${u.maxHp}  SPD ${u.spd}` : 'fallen', x + PANEL_W - 16, y, 12.5, COLORS.muted, 'right');
    ctx.globalAlpha = 1;
  });

  // Selected / active unit card.
  const u = activeUnit(s);
  const cardY = 92 + 9 * 21 + 8;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  roundRect(ctx, x + 10, cardY, PANEL_W - 20, 52, 8); ctx.fill();
  if (s.phase === 'over') {
    text(ctx, s.result === 'victory' ? '🏆 The ford is yours!' : '☠ The raiders hold the ford', x + 20, cardY + 16, 16, COLORS.gold);
    text(ctx, `${s.stats.kills}/5 raiders defeated in ${s.round} rounds`, x + 20, cardY + 37, 13.5, COLORS.text);
  } else if (u && s.phase !== 'start') {
    const rangeTxt = u.minRange > 1 ? `${u.minRange}–${u.range}` : `${u.range}`;
    text(ctx, `${u.name} the ${u.cls}${u.team === 'foe' ? '  (enemy turn)' : ''}`, x + 20, cardY + 14, 16, u.team === 'hero' ? '#9fd0ff' : '#ffab9a');
    text(ctx, `Move ${u.move}   Range ${rangeTxt}   ATK ${u.atk}   DEF ${u.def}   HP ${u.hp}/${u.maxHp}`, x + 20, cardY + 33, 13.5, COLORS.text);
    text(ctx, `★ ${u.ability.name}: ${u.ability.blurb}`, x + 20, cardY + 47, 11, COLORS.muted, 'left', 'normal');
  } else {
    text(ctx, 'Your 4 heroes vs 5 Ash Raiders across the river.', x + 20, cardY + 16, 14, COLORS.text);
    text(ctx, 'Forest = cover · Hill = +1 range · Shrine heals', x + 20, cardY + 36, 13, COLORS.muted);
  }

  // Buttons.
  for (const b of BUTTONS) {
    const active = (b.id === 'ability' && s.abilityMode);
    ctx.fillStyle = active ? '#8a5a2b' : b.id === 'end' ? '#7a3b1e' : '#453019';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = active ? '#ffe27a' : COLORS.panelEdge; ctx.lineWidth = active ? 2.5 : 1.5; ctx.stroke();
    const label = b.id === 'end' && s.phase === 'start' ? '⚔ Start Battle'
      : b.id === 'end' && s.phase === 'over' ? '↻ Play Again' : b.label;
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2, 15, COLORS.text, 'center');
  }

  // Battle log (last 2 lines fit under the buttons).
  const logLines = s.log.slice(-2);
  logLines.forEach((line, i) => {
    text(ctx, line.length > 52 ? line.slice(0, 52) + '…' : line, x + 16, 442 + i * 17, 12, COLORS.muted, 'left', 'normal');
  });
}

function drawPreview(ctx, s) {
  const u = activeUnit(s);
  if (s.phase !== 'play' || !u || u.team !== 'hero' || !s.hover || s.abilityMode) return;
  const target = unitAt(s, s.hover.x, s.hover.y);
  if (!target || target.team !== 'foe' || !attackTargetsFor(s, u).includes(target)) return;
  const p = attackPreview(s, u, target);
  const c = tileCenter(target.x, target.y);
  const w = 238, h = 64;
  const bx = Math.min(Math.max(c.px - w / 2, 10), BOARD_X + COLS * TILE_W - w - 4);
  const by = c.py > 240 ? c.py - h - 38 : c.py + 38;
  ctx.fillStyle = 'rgba(24,14,8,0.94)';
  roundRect(ctx, bx, by, w, h, 9); ctx.fill();
  ctx.strokeStyle = '#ff6a55'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `${u.name} ⚔ ${target.name}`, bx + 12, by + 15, 15, '#ffffff');
  text(ctx, `Damage ${p.dmg} · Hit ${p.hit}%${p.cover ? ' · forest cover -2' : ''}${p.hill ? ' · hill +1' : ''}`, bx + 12, by + 35, 13, '#ffd75e');
  text(ctx, p.counter ? `Counterattack: ${p.counter} damage back` : 'No counterattack (out of range)', bx + 12, by + 53, 12.5, COLORS.parchment, 'left', 'normal');
}

function drawFloaters(ctx, s) {
  for (const f of s.floaters) {
    const age = s.time - f.born;
    if (age > 1.4) continue;
    const c = tileCenter(f.x, f.y);
    ctx.globalAlpha = 1 - age / 1.4;
    text(ctx, f.text, c.px, c.py - 34 - age * 26, 17, f.color, 'center');
    ctx.globalAlpha = 1;
  }
  s.floaters = s.floaters.filter((f) => s.time - f.born <= 1.4);
}

function drawStartOverlay(ctx, s) {
  // Centered card: both forces stay visible on either side of it.
  ctx.fillStyle = 'rgba(20,12,6,0.78)';
  roundRect(ctx, 252, 78, 392, 362, 14); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '⚑ EMBER BANNER', 448, 116, 36, COLORS.gold, 'center');
  text(ctx, 'Turn-based tactics at the river ford', 448, 148, 16, COLORS.parchment, 'center', 'normal');
  const lines = [
    '4 heroes vs 5 Ash Raiders. Defeat them all!',
    '',
    '▸ Turn order is by speed — watch the queue →',
    '▸ Blue tiles = move range · red = attack range',
    '▸ Hover a foe to preview damage & counter',
    '▸ Forest gives cover, hills extend range,',
    '   the shrine heals, the bridge is the chokepoint',
    '▸ Each hero: 1 move + 1 action (or ★ ability)',
    '',
    'Click / Space: start · A: ability · M: mute · R: restart',
  ];
  lines.forEach((line, i) => text(ctx, line, 276, 182 + i * 21, 14.5, COLORS.text, 'left', i === 0 ? 'bold' : 'normal'));
  ctx.fillStyle = '#7a3b1e';
  roundRect(ctx, 338, 392, 220, 38, 9); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '⚔  START BATTLE', 448, 411, 18, '#ffffff', 'center');
}

function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(20,12,6,0.88)';
  roundRect(ctx, 190, 70, 540, 352, 14); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'HOW TO PLAY', 460, 100, 26, COLORS.gold, 'center');
  const lines = [
    'Units act in initiative order (speed), fastest first.',
    'On your hero\'s turn: click a blue tile to move,',
    'then click a red-ringed foe to attack — or attack first.',
    'Hover a foe for the damage / hit% / counter preview.',
    '',
    '★ Abilities: Bram bashes+stuns, Sella pierces a line,',
    'Odo blasts 3x3 (friendly fire!), Mira heals 10.',
    '',
    'Terrain: forest -2 damage taken & move cost 2;',
    'hill +1 range & damage; river impassable except',
    'the bridge; ember shrine heals 4 each turn.',
    '',
    'Win: defeat all 5 Ash Raiders. Lose: all heroes fall.',
    'Keys: Space end turn · A ability · H help · M mute · R new',
  ];
  lines.forEach((line, i) => text(ctx, line, 224, 134 + i * 20, 14.5, COLORS.text, 'left', 'normal'));
}

function drawEndOverlay(ctx, s) {
  const win = s.result === 'victory';
  ctx.fillStyle = 'rgba(20,12,6,0.66)';
  ctx.fillRect(BOARD_X, BOARD_Y, COLS * TILE_W, ROWS * TILE_H);
  ctx.fillStyle = 'rgba(30,18,9,0.95)';
  roundRect(ctx, 120, 116, 472, 246, 16); ctx.fill();
  ctx.strokeStyle = win ? COLORS.gold : COLORS.foe; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, win ? '🏆 VICTORY!' : '☠ DEFEAT', 356, 162, 44, win ? COLORS.gold : '#ff8a7a', 'center');
  text(ctx, win ? 'The Ash Raiders are driven from the ford.' : 'The banner falls... but embers can rekindle.',
    356, 198, 15.5, COLORS.parchment, 'center', 'normal');
  const survivors = heroesAlive(s).map((u) => `${u.name} ${u.hp}HP`).join(' · ') || 'none';
  const rows = [
    `Rounds fought: ${s.round}    Raiders defeated: ${s.stats.kills} / 5`,
    `Damage dealt: ${s.stats.dealt}   Damage taken: ${s.stats.taken}`,
    `Standing: ${survivors}`,
  ];
  rows.forEach((line, i) => text(ctx, line, 356, 234 + i * 25, i === 2 ? 14.5 : 15.5, COLORS.text, 'center'));
  ctx.fillStyle = '#7a3b1e';
  roundRect(ctx, 246, 318, 220, 38, 9); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '↻  NEW BATTLE', 356, 337, 18, '#ffffff', 'center');
}

export function render(ctx, s) {
  // Backdrop + title bar.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#241609'); grad.addColorStop(1, '#170d05');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '⚑ EMBER BANNER — turn-based tactics', 16, 26, 21, COLORS.gold);
  const u = activeUnit(s);
  const status = s.phase === 'start' ? 'Plan your crossing of the ford'
    : s.phase === 'over' ? (s.result === 'victory' ? 'Victory!' : 'Defeat')
    : u && u.team === 'hero' ? `${u.name}'s turn — move (blue), attack (red) or ★ ability`
    : u ? `${u.name} (Ash Raider) is acting…` : '';
  text(ctx, status, 16, 48, 14.5, COLORS.parchment, 'left', 'normal');
  text(ctx, `Heroes ${heroesAlive(s).length}/4  ·  Raiders ${foesAlive(s).length}/5`, BOARD_X + COLS * TILE_W, 30, 16, COLORS.text, 'right');

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, s.terrain[y][x], x, y, s.time);
  // Team territory banners at the map edges.
  text(ctx, 'EMBER BANNER', BOARD_X + 70, BOARD_Y + 12, 12, 'rgba(255,255,255,0.85)', 'center');
  text(ctx, 'ASH RAIDERS', BOARD_X + COLS * TILE_W - 70, BOARD_Y + 12, 12, 'rgba(255,220,200,0.9)', 'center');

  drawOverlays(ctx, s);
  const sorted = [...s.units].filter((x) => x.alive).sort((a, b) => a.y - b.y);
  for (const unit of sorted) drawUnit(ctx, s, unit, unit === u && s.phase === 'play');
  // Hovered tile outline + terrain tooltip name.
  if (s.hover && s.phase === 'play') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + s.hover.x * TILE_W + 1, BOARD_Y + s.hover.y * TILE_H + 1, TILE_W - 2, TILE_H - 2);
    const info = TERRAIN_INFO[terrainAt(s.terrain, s.hover.x, s.hover.y)];
    const occ = unitAt(s, s.hover.x, s.hover.y);
    if (!occ || occ.team === 'hero') {
      text(ctx, info.name, tileCenter(s.hover.x, s.hover.y).px, BOARD_Y + s.hover.y * TILE_H + 10, 11.5, 'rgba(255,255,255,0.92)', 'center');
    }
  }
  drawFloaters(ctx, s);
  drawPreview(ctx, s);
  drawPanel(ctx, s);
  if (s.phase === 'start') drawStartOverlay(ctx, s);
  if (s.helpOpen) drawHelpOverlay(ctx);
  if (s.phase === 'over') drawEndOverlay(ctx, s);
}
