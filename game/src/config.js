// Ember Banner — shared layout and balance constants.
export const VIEW_W = 1280;
export const VIEW_H = 480;
export const COLS = 12;
export const ROWS = 7;
export const TILE_W = 72;
export const TILE_H = 56;
export const BOARD_X = 14;
export const BOARD_Y = 62;
export const PANEL_X = 892;
export const PANEL_W = 374;

export const COLORS = {
  ink: '#1c140e', parchment: '#f4e3c2', panel: '#2b1d12', panelEdge: '#8a5a2b',
  gold: '#f2b544', ember: '#ff7a2f', hero: '#2f7fd0', heroDark: '#174a7d',
  foe: '#c73e2e', foeDark: '#6e1d14', moveBlue: 'rgba(64,156,255,0.42)',
  attackRed: 'rgba(255,64,48,0.45)', good: '#57c84d', bad: '#ff5347',
  text: '#f7ecd4', muted: '#c9b18c',
};

export const TERRAIN_INFO = {
  plain: { name: 'Plains', cost: 1, cover: 0, blurb: 'Open ground.' },
  forest: { name: 'Emberwood', cost: 2, cover: 2, blurb: 'Cover: -2 damage taken, harder to hit. Move cost 2.' },
  hill: { name: 'Hill', cost: 2, cover: 1, blurb: 'High ground: +1 range, +1 damage. Move cost 2.' },
  river: { name: 'River', cost: 99, cover: 0, blurb: 'Impassable. Cross at the bridge.' },
  bridge: { name: 'Bridge', cost: 1, cover: 0, blurb: 'The only river crossing. A chokepoint!' },
  shrine: { name: 'Ember Shrine', cost: 1, cover: 0, blurb: 'Heals 4 HP at the start of your turn.' },
};

export const tileCenter = (x, y) => ({
  px: BOARD_X + x * TILE_W + TILE_W / 2,
  py: BOARD_Y + y * TILE_H + TILE_H / 2,
});
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
