// Drawing only: the world's state and the current screen in, pixels out. The maze is drawn
// centred with a HUD bar on top and a minimap at the top right that fills in as cells are
// visited. Flat shapes and canvas text; the gate pulses, the fox has ears and a tail.
import { CELL, FONT, PALETTE, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_LEVEL = 'level';
export const SCREEN_OVER = 'over';

const HUD_H = 56;
const MAP_W = 150;

function fmtTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1, ox: 0, oy: 0 };
  let pulse = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = VIEW.width * dpr;
    canvas.height = VIEW.height * dpr;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    const s = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    scale.x = s; scale.y = s;
    scale.ox = (canvas.width - VIEW.width * s) / 2;
    scale.oy = (canvas.height - VIEW.height * s) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  /** Logical maze origin (top-left of the maze area, below the HUD). */
  function mazeOrigin(state) {
    const w = state.cols * CELL, h = state.rows * CELL;
    return { x: (VIEW.width - w) / 2, y: HUD_H + (VIEW.height - HUD_H - h) / 2 };
  }

  function drawMaze(state, origin, now) {
    const { cols, rows, walls } = state;
    ctx.save();
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const px = origin.x + x * CELL, py = origin.y + y * CELL;
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floor : PALETTE.floorAlt;
        ctx.fillRect(px, py, CELL, CELL);
      }
    }
    // Unvisited cells stay fogged on the main view too, so the map really does fill as you go.
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        if (!state.visited[y * cols + x]) {
          ctx.fillStyle = PALETTE.fog;
          ctx.fillRect(origin.x + x * CELL, origin.y + y * CELL, CELL, CELL);
        }
      }
    }
    ctx.strokeStyle = PALETTE.wall;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const w = walls[y * cols + x];
        const px = origin.x + x * CELL, py = origin.y + y * CELL;
        if (w & 1) { ctx.moveTo(px, py); ctx.lineTo(px + CELL, py); }
        if (w & 2) { ctx.moveTo(px + CELL, py); ctx.lineTo(px + CELL, py + CELL); }
        if (w & 4) { ctx.moveTo(px, py + CELL); ctx.lineTo(px + CELL, py + CELL); }
        if (w & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + CELL); }
      }
    }
    ctx.stroke();
    // Exit gate: a pulsing green portal with a beacon, always visible through the fog.
    const gx = origin.x + (state.exit.x + 0.5) * CELL;
    const gy = origin.y + (state.exit.y + 0.5) * CELL;
    const r = 11 + Math.sin(now / 280) * 2.5;
    const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, 26);
    glow.addColorStop(0, PALETTE.gateGlow);
    glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(gx, gy, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.gate;
    ctx.beginPath(); ctx.arc(gx, gy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#06281c';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', gx, gy + 0.5);
    // Stars.
    for (const star of state.stars) {
      if (star.got) continue;
      const sx = origin.x + (star.x + 0.5) * CELL;
      const sy = origin.y + (star.y + 0.5) * CELL;
      drawStar(sx, sy, 9 + Math.sin(now / 300 + star.x) * 1.5, PALETTE.star);
    }
    ctx.restore();
  }

  function drawStar(cx, cy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const x = cx + Math.cos(angle) * rad, y = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  }

  function drawFox(state, origin) {
    const p = state.player;
    const x = origin.x + p.px, y = origin.y + p.py;
    ctx.save();
    // Tail.
    ctx.fillStyle = PALETTE.foxDark;
    ctx.beginPath();
    ctx.ellipse(x - 13, y + 8, 10, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3e9d2';
    ctx.beginPath(); ctx.arc(x - 20, y + 11, 4, 0, Math.PI * 2); ctx.fill();
    // Body.
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 7); ctx.lineTo(x - 12, y - 17); ctx.lineTo(x - 3, y - 11);
    ctx.moveTo(x + 9, y - 7); ctx.lineTo(x + 12, y - 17); ctx.lineTo(x + 3, y - 11);
    ctx.fill();
    // Face.
    ctx.fillStyle = '#fff7e8';
    ctx.beginPath(); ctx.arc(x + 3, y + 3, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14101f';
    ctx.beginPath(); ctx.arc(x - 1, y - 2, 1.8, 0, Math.PI * 2); ctx.arc(x + 7, y - 2, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawMinimap(state) {
    const { cols, rows, visited } = state;
    const mw = MAP_W, mh = Math.round((MAP_W * rows) / cols);
    const mx = VIEW.width - mw - 12, my = HUD_H + 10;
    const cw = mw / cols, ch = mh / rows;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(mx - 5, my - 5, mw + 10, mh + 10);
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        if (!visited[y * cols + x]) continue;
        ctx.fillStyle = '#8b7bb8';
        ctx.fillRect(mx + x * cw, my + y * ch, Math.ceil(cw), Math.ceil(ch));
      }
    }
    ctx.fillStyle = PALETTE.gate;
    ctx.fillRect(mx + state.exit.x * cw, my + state.exit.y * ch, Math.ceil(cw), Math.ceil(ch));
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.arc(mx + (state.player.cx + 0.5) * cw, my + (state.player.cy + 0.5) * ch, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('MAP', mx, my + mh + 18);
    ctx.restore();
  }

  function drawHud(state, best) {
    ctx.save();
    ctx.fillStyle = '#0e0a18';
    ctx.fillRect(0, 0, VIEW.width, HUD_H);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('EMBER FOX LABYRINTH', 16, HUD_H / 2);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    const level = state.level;
    ctx.fillText(`Level ${level}/3`, 300, HUD_H / 2);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`TIME ${fmtTime(state.time)}`, 400, HUD_H / 2);
    ctx.fillText(`Moves ${state.moves}`, 520, HUD_H / 2);
    ctx.fillStyle = PALETTE.star;
    ctx.fillText(`★ ${state.starsGot}/${state.starsTotal}`, 630, HUD_H / 2);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Score ${state.score}`, 730, HUD_H / 2);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best ${best}`, 850, HUD_H / 2);
    ctx.restore();
  }

  function drawPanel(title, lines, prompt) {
    const w = 560;
    const h = 136 + lines.length * 32;
    const x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 7, 18, 0.82)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#241d3a';
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, VIEW.width / 2, y + 48);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 96 + i * 32));
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(prompt, VIEW.width / 2, y + h - 34);
    ctx.restore();
  }

  function draw(state, screen, best) {
    pulse = performance.now();
    ctx.setTransform(scale.x, 0, 0, scale.y, scale.ox, scale.oy);
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const origin = mazeOrigin(state);
    if (screen === SCREEN_TITLE) {
      drawMaze(state, origin, pulse);
      drawFox(state, origin);
      drawPanel('EMBER FOX LABYRINTH', [
        'Guide the ember fox through the maze to the green EXIT gate.',
        'Arrows / WASD to walk, click a cell to auto-walk there.',
        'Collect star shards ★ for points. Beat the par time for a bonus.',
        '3 levels, one run, timed and counted. M mutes the sounds.',
      ], 'Press Space or click to start');
      return;
    }
    drawHud(state, best);
    drawMaze(state, origin, pulse);
    drawFox(state, origin);
    drawMinimap(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The fox waits in the dark.'], 'Press P or Space to keep going');
    } else if (screen === SCREEN_LEVEL) {
      drawPanel(`LEVEL ${state.level - 1} CLEAR!`, [
        `Time ${fmtTime(state.time)}  ·  Moves ${state.moves}  ·  Stars ${state.starsGot}/${state.starsTotal}`,
        `Score ${state.score} — the next maze is bigger.`,
      ], 'Press Space for the next level');
    } else if (screen === SCREEN_OVER) {
      drawPanel('THE LABYRINTH IS YOURS!', [
        `All 3 levels cleared in ${fmtTime(state.time)} with ${state.moves} moves.`,
        `Stars ${state.starsGot}/${state.starsTotal}  ·  Final score ${state.score}  ·  Best ${Math.max(best, state.score)}`,
      ], 'Press Space to run it again');
    }
  }

  return { draw, mazeOrigin };
}
