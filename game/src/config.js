// Ember Fox Labyrinth: a maze game in plain canvas 2D. The maze is always visible, the
// exit gate is marked with a beacon, the minimap fills in as you explore, and every run is
// timed and counted. Original art, names and sounds; no assets, no network.
export const STEP = 1 / 60;
export const BEST_KEY = 'ember-fox-labyrinth-best';
export const VIEW = { width: 960, height: 640 };
export const CELL = 34;
export const LEVELS = [
  { cols: 15, rows: 13, par: 75, stars: 3 },
  { cols: 19, rows: 15, par: 120, stars: 4 },
  { cols: 23, rows: 17, par: 180, stars: 5 },
];
export const PALETTE = {
  bg: '#14101f',
  floor: '#1d1830',
  floorAlt: '#1a1529',
  wall: '#f59e0b',
  wallDim: '#7c4a12',
  fog: 'rgba(10, 7, 18, 0.72)',
  fox: '#ff8c2e',
  foxDark: '#c85e10',
  gate: '#34d399',
  gateGlow: 'rgba(52, 211, 153, 0.35)',
  star: '#fbbf24',
  text: '#f3e9d2',
  muted: '#9a8fb5',
  accent: '#f59e0b',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
