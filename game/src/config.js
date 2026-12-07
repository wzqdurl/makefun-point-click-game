// The Clockwork Lighthouse — tuning and palette.
// A point-and-click adventure in a single 1280x720 canvas: Pip the tinkerer
// rows to Gullrock Island, where the lighthouse lamp is dark and a supply ship
// is twelve minutes from the rocks. Everything here is a number the game
// reads; nothing in this file draws or decides anything.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The storm clock: the ship reaches the rocks when this hits zero.
export const STORM_SECONDS = 720;
export const STORM_WARNING_SECONDS = 120;
export const RAIN_START_SECONDS = 300;

// The keeper's trunk code, clued by the diary.
export const TRUNK_CODE = [3, 1, 4];

// Inventory bar geometry (screen space, logical pixels).
export const INV_Y = 612;
export const INV_H = 96;
export const INV_SLOT = 84;
export const INV_GAP = 10;
export const INV_X0 = 24;

// Top bar geometry.
export const TOP_H = 46;

// How long a line of dialogue stays up before it fades on its own.
export const DIALOGUE_MS = 6500;

export const PALETTE = {
  // Shore sky, dusk closing in.
  skyTop: '#2e3a5c',
  skyMid: '#7a6a8a',
  skyLow: '#e8a56b',
  sea: '#274b63',
  seaDark: '#1c3648',
  rock: '#5c564e',
  rockDark: '#453f38',
  sand: '#b49b72',
  sandDark: '#97805c',
  // The lighthouse itself.
  tower: '#e8e0cc',
  towerStripe: '#a33b32',
  towerTop: '#2c2f38',
  lampGlow: '#ffd97a',
  // Cottage wood.
  wood: '#6b4a2f',
  woodDark: '#4e3320',
  woodLight: '#8a6742',
  plaster: '#cbb693',
  // Lamp room brass.
  brass: '#c9a227',
  brassDark: '#8f6f14',
  iron: '#3a3f46',
  glass: '#bfe3ea',
  // UI.
  ink: '#1d1a16',
  parchment: '#f2e7c9',
  parchmentDark: '#d9c89a',
  uiBar: 'rgba(20, 16, 12, 0.88)',
  uiLine: '#8a7a5c',
  accent: '#ffb347',
  danger: '#e05244',
  ok: '#7fc97f',
};
