// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, steered by a simple autopilot that follows the shortest path: it
// collects the nearest star first, then walks part-way (play) or all the way (end) to the
// exit. The frame is what a short game really looks like, and the same seed always gives
// the same frame.
import { STEP } from './config.js';
import { EVENT_LEVEL, EVENT_WIN, findPath } from './world.js';
import { SCREEN_LEVEL, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_STEPS = 60 * 22; // about 22 seconds of walking: mid-maze, map well filled, stars collected

function nearestStar(state) {
  let best = null, bestLen = Infinity;
  for (const star of state.stars) {
    if (star.got) continue;
    const path = findPath(state.walls, state.cols, state.rows, state.player.cx, state.player.cy, star.x, star.y);
    if (path.length && path.length < bestLen) { bestLen = path.length; best = path; }
  }
  return best;
}

function autopilot(world) {
  const state = world.state;
  if (state.path.length) return;
  const starPath = nearestStar(state);
  if (starPath) { state.path = starPath; return; }
  state.path = findPath(state.walls, state.cols, state.rows, state.player.cx, state.player.cy, state.exit.x, state.exit.y);
}

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  let events = 0;
  const limit = name === 'end' ? 60 * 600 : PLAY_STEPS;
  for (let i = 0; i < limit; i += 1) {
    autopilot(world);
    events = world.step(STEP, null, false);
    if (events & EVENT_WIN) break;
    if (events & EVENT_LEVEL) {
      if (name !== 'end') break;
      world.nextLevel(); // end scene plays all three levels through to victory
    }
    // Play scene: stop just after the first star, mid-maze with the map filling in.
    if (name === 'play' && world.state.starsGot >= 1 && i > 60 * 4) break;
  }
  if (events & EVENT_WIN) return { screen: SCREEN_OVER, best: world.state.score };
  if (events & EVENT_LEVEL) return { screen: SCREEN_LEVEL, best: world.state.score };
  return { screen: SCREEN_PLAY, best: world.state.score };
}
