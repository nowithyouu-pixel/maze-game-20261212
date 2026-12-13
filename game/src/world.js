// The maze rules, with no drawing and no browser in it: maze generation (recursive
// backtracker, seeded), movement, the exit gate, star shards, the explored map, the timer
// and the score. step() advances one fixed step and returns what happened as bit flags.
import { CELL, LEVELS, STEP } from './config.js';

export const EVENT_STAR = 1;
export const EVENT_LEVEL = 2;
export const EVENT_WIN = 4;

const N = 1, E = 2, S = 4, W = 8;
const DIRS = [
  { dx: 0, dy: -1, wall: N, opposite: S },
  { dx: 1, dy: 0, wall: E, opposite: W },
  { dx: 0, dy: 1, wall: S, opposite: N },
  { dx: -1, dy: 0, wall: W, opposite: E },
];
const SPEED = 7.5; // cells per second, smooth pixel movement between cells

function idx(cols, x, y) { return y * cols + x; }

function generateMaze(cols, rows, random) {
  const walls = new Uint8Array(cols * rows).fill(N | E | S | W);
  const seen = new Uint8Array(cols * rows);
  const stack = [[0, 0]];
  seen[0] = 1;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = [];
    for (const d of DIRS) {
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[idx(cols, nx, ny)]) options.push(d);
    }
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(random() * options.length)];
    const nx = cx + d.dx, ny = cy + d.dy;
    walls[idx(cols, cx, cy)] &= ~d.wall;
    walls[idx(cols, nx, ny)] &= ~d.opposite;
    seen[idx(cols, nx, ny)] = 1;
    stack.push([nx, ny]);
  }
  return walls;
}

/** Shortest path (BFS) from (sx,sy) to (tx,ty) as a list of {dx,dy} steps. */
export function findPath(walls, cols, rows, sx, sy, tx, ty) {
  const prev = new Int32Array(cols * rows).fill(-1);
  const queue = [idx(cols, sx, sy)];
  prev[idx(cols, sx, sy)] = idx(cols, sx, sy);
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    const cx = cur % cols, cy = Math.floor(cur / cols);
    if (cx === tx && cy === ty) break;
    for (const d of DIRS) {
      if (walls[cur] & d.wall) continue;
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = idx(cols, nx, ny);
      if (prev[ni] !== -1) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  const target = idx(cols, tx, ty);
  if (prev[target] === -1) return [];
  const path = [];
  let cur = target;
  while (cur !== idx(cols, sx, sy)) {
    const p = prev[cur];
    path.push({ dx: (cur % cols) - (p % cols), dy: Math.floor(cur / cols) - Math.floor(p / cols) });
    cur = p;
  }
  return path.reverse();
}

/** Distance map (BFS steps) from one cell, for placing the exit and the stars. */
function distances(walls, cols, rows, sx, sy) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = [idx(cols, sx, sy)];
  dist[idx(cols, sx, sy)] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    const cx = cur % cols, cy = Math.floor(cur / cols);
    for (const d of DIRS) {
      if (walls[cur] & d.wall) continue;
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const ni = idx(cols, nx, ny);
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

export function createWorld(random) {
  const state = {
    level: 1, cols: 0, rows: 0, walls: null, visited: null,
    player: { cx: 0, cy: 0, px: 0, py: 0, tx: 0, ty: 0, moving: false },
    path: [], exit: { x: 0, y: 0 }, stars: [],
    time: 0, moves: 0, score: 0, starsGot: 0, starsTotal: 0,
    levelDone: false, won: false, muted: false,
  };

  function cellCenter(cx, cy) {
    return { x: (cx + 0.5) * CELL, y: (cy + 0.5) * CELL };
  }

  function buildLevel(level) {
    const def = LEVELS[level - 1];
    const { cols, rows } = def;
    const walls = generateMaze(cols, rows, random);
    const dist = distances(walls, cols, rows, 0, 0);
    let exit = { x: cols - 1, y: rows - 1 };
    let best = -1;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        if (dist[idx(cols, x, y)] > best) { best = dist[idx(cols, x, y)]; exit = { x, y }; }
      }
    }
    // Stars on far, quiet cells: the dead ends and long branches, never the start or exit.
    const candidates = [];
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        if ((x === 0 && y === 0) || (x === exit.x && y === exit.y)) continue;
        if (dist[idx(cols, x, y)] > 6) candidates.push({ x, y, d: dist[idx(cols, x, y)] });
      }
    }
    candidates.sort((a, b) => b.d - a.d);
    const stars = [];
    for (let i = 0; i < def.stars && candidates.length; i += 1) {
      const pick = candidates.splice(Math.floor(random() * Math.min(6, candidates.length)), 1)[0];
      stars.push({ x: pick.x, y: pick.y, got: false });
    }
    state.cols = cols; state.rows = rows; state.walls = walls;
    state.visited = new Uint8Array(cols * rows);
    state.visited[0] = 1;
    state.exit = exit; state.stars = stars;
    state.starsTotal += def.stars;
    const c = cellCenter(0, 0);
    state.player = { cx: 0, cy: 0, px: c.x, py: c.y, tx: 0, ty: 0, moving: false };
    state.path = [];
    state.levelDone = false;
  }

  function reset() {
    state.level = 1;
    state.time = 0; state.moves = 0; state.score = 0;
    state.starsGot = 0; state.starsTotal = 0; state.won = false;
    buildLevel(1);
  }

  function canGo(cx, cy, dx, dy) {
    if (dx === 0 && dy === -1) return !(state.walls[idx(state.cols, cx, cy)] & N);
    if (dx === 1 && dy === 0) return !(state.walls[idx(state.cols, cx, cy)] & E);
    if (dx === 0 && dy === 1) return !(state.walls[idx(state.cols, cx, cy)] & S);
    if (dx === -1 && dy === 0) return !(state.walls[idx(state.cols, cx, cy)] & W);
    return false;
  }

  function beginStep(dx, dy) {
    const p = state.player;
    const nx = p.cx + dx, ny = p.cy + dy;
    if (nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows) return false;
    if (!canGo(p.cx, p.cy, dx, dy)) return false;
    p.tx = nx; p.ty = ny; p.moving = true;
    state.moves += 1;
    return true;
  }

  function arrive() {
    const p = state.player;
    p.cx = p.tx; p.cy = p.ty; p.moving = false;
    const c = cellCenter(p.cx, p.cy);
    p.px = c.x; p.py = c.y;
    state.visited[idx(state.cols, p.cx, p.cy)] = 1;
    let events = 0;
    for (const star of state.stars) {
      if (!star.got && star.x === p.cx && star.y === p.cy) {
        star.got = true;
        state.starsGot += 1;
        state.score += 50;
        events |= EVENT_STAR;
      }
    }
    if (p.cx === state.exit.x && p.cy === state.exit.y) {
      const par = LEVELS[state.level - 1].par;
      const bonus = Math.max(0, Math.round((par - state.time) * 5));
      state.score += 100 + bonus;
      if (state.level >= LEVELS.length) {
        state.won = true;
        events |= EVENT_WIN;
      } else {
        state.level += 1;
        state.levelDone = true;
        events |= EVENT_LEVEL;
      }
    }
    return events;
  }

  /** Queue a click-to-walk destination: the fox follows the shortest path there. */
  function setDestination(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= state.cols || cy >= state.rows) return;
    if (state.player.moving) return;
    state.path = findPath(state.walls, state.cols, state.rows, state.player.cx, state.player.cy, cx, cy);
  }

  function step(dt, dir, demo) {
    if (state.won || state.levelDone) return 0;
    state.time += dt;
    const p = state.player;
    if (!p.moving) {
      let next = null;
      if (dir) next = dir;
      else if (state.path.length) next = state.path.shift();
      if (next) beginStep(next.dx, next.dy);
    } else {
      const c = cellCenter(p.tx, p.ty);
      const vx = c.x - p.px, vy = c.y - p.py;
      const dist = Math.hypot(vx, vy);
      const move = SPEED * CELL * dt;
      if (dist <= move) return arrive();
      p.px += (vx / dist) * move;
      p.py += (vy / dist) * move;
    }
    if (demo) return 0;
    return 0;
  }

  /** Advance one level after the level-complete screen; the run timer keeps going. */
  function nextLevel() {
    buildLevel(state.level);
  }

  reset();
  return { state, reset, step, setDestination, nextLevel, findPath, cellCenter };
}
