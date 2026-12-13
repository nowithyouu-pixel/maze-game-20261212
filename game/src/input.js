// Keyboard and pointer input for a grid maze. Arrow keys / WASD steer one cell at a time
// (a held key keeps walking); a click on the maze sets a destination the fox walks to
// along the shortest path. One-shot presses (confirm, pause, mute) are queued as flags.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target, onCellClick) {
  const held = { up: false, down: false, left: false, right: false };
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
    else if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
  });
  window.addEventListener('blur', () => {
    held.up = held.down = held.left = held.right = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * target.width;
    const y = ((event.clientY - rect.top) / rect.height) * target.height;
    if (onCellClick) onCellClick(x, y);
    else actions |= ACTION_CONFIRM;
  });

  return {
    /** {dx, dy} of the held direction, or null. Up wins over down, left over right. */
    direction() {
      if (held.up) return { dx: 0, dy: -1 };
      if (held.down) return { dx: 0, dy: 1 };
      if (held.left) return { dx: -1, dy: 0 };
      if (held.right) return { dx: 1, dy: 0 };
      return null;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
