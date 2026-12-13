import { FLOOR, cellKey } from './maze.js';

export const BOARD = { x: 34, y: 34, width: 790, height: 552 };
export const PANEL = { x: 850, y: 34, width: 236, height: 552 };

export function boardTransform(maze) {
  const cell = Math.min(BOARD.width / maze.cols, BOARD.height / maze.rows);
  return {
    cell,
    x: BOARD.x + (BOARD.width - cell * maze.cols) / 2,
    y: BOARD.y + (BOARD.height - cell * maze.rows) / 2,
  };
}

export function drawGame(context, state, now) {
  const { width, height } = context.canvas;
  context.clearRect(0, 0, width, height);
  drawBackdrop(context, width, height);
  drawMaze(context, state, now);
  drawPanel(context, state, now);
  if (state.mode === 'ready') drawReadyOverlay(context, state);
  if (state.mode === 'won') drawWinOverlay(context, state);
}

function drawBackdrop(context, width, height) {
  const gradient = context.createRadialGradient(420, 280, 60, 420, 280, 760);
  gradient.addColorStop(0, '#2a1d13');
  gradient.addColorStop(0.55, '#1b140f');
  gradient.addColorStop(1, '#120e0b');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

function drawMaze(context, state, now) {
  const { maze } = state;
  const view = boardTransform(maze);

  roundRect(context, BOARD.x - 8, BOARD.y - 8, BOARD.width + 16, BOARD.height + 16, 22);
  context.fillStyle = '#0f0c09';
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.24)';
  context.lineWidth = 1;
  context.stroke();

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const px = view.x + x * view.cell;
      const py = view.y + y * view.cell;
      const explored = state.explored.has(cellKey(x, y));
      if (maze.grid[y][x] === FLOOR) {
        context.fillStyle = explored
          ? (x + y) % 2 === 0
            ? '#4a3520'
            : '#42301e'
          : (x + y) % 2 === 0
            ? '#241a12'
            : '#211710';
        context.fillRect(px, py, view.cell + 0.5, view.cell + 0.5);
      } else {
        context.fillStyle = explored ? '#1d150f' : '#100c09';
        context.fillRect(px, py, view.cell + 0.5, view.cell + 0.5);
        context.fillStyle = explored
          ? 'rgba(255, 214, 160, 0.12)'
          : 'rgba(255, 214, 160, 0.035)';
        context.fillRect(px + 2, py + 2, view.cell - 4, 3);
      }
    }
  }

  drawExit(context, state, view, now);
  if (!state.hasKey) drawKey(context, state, view, now);
  drawTorchFog(context, state, view, now);
  drawPlayer(context, state, view, now);
}

function drawExit(context, state, view, now) {
  const { exit } = state.maze;
  const cx = view.x + (exit.x + 0.5) * view.cell;
  const cy = view.y + (exit.y + 0.5) * view.cell;
  const pulse = 1 + Math.sin(now / 260) * 0.08;

  context.save();
  context.translate(cx, cy);
  context.scale(pulse, pulse);
  context.shadowColor = state.hasKey ? '#55d6be' : '#ff7a36';
  context.shadowBlur = 22;
  context.strokeStyle = state.hasKey ? '#7df0d7' : '#ffb454';
  context.lineWidth = Math.max(3, view.cell * 0.12);
  context.beginPath();
  context.arc(0, 0, view.cell * 0.34, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = state.hasKey ? 'rgba(85, 214, 190, 0.2)' : 'rgba(255, 122, 54, 0.18)';
  context.fill();
  context.shadowBlur = 0;
  context.fillStyle = '#d9fff5';
  context.font = `900 ${Math.max(13, view.cell * 0.52)}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(state.hasKey ? '↗' : '🔒', 0, 1);
  context.restore();
}

function drawKey(context, state, view, now) {
  const cx = view.x + (state.key.x + 0.5) * view.cell;
  const cy = view.y + (state.key.y + 0.5) * view.cell + Math.sin(now / 240) * 2;
  const scale = view.cell / 34;

  context.save();
  context.translate(cx, cy);
  context.rotate(-0.45);
  context.scale(scale, scale);
  context.shadowColor = '#ffd166';
  context.shadowBlur = 18;
  context.strokeStyle = '#ffd166';
  context.lineWidth = 5;
  context.beginPath();
  context.arc(-8, 0, 8, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(17, 0);
  context.moveTo(11, 0);
  context.lineTo(11, 8);
  context.moveTo(17, 0);
  context.lineTo(17, 10);
  context.stroke();
  context.restore();
}

function drawTorchFog(context, state, view, now) {
  const playerX = view.x + state.body.x * view.cell;
  const playerY = view.y + state.body.y * view.cell;
  const flicker = Math.sin(now / 91) * 7 + Math.sin(now / 37) * 3;
  const radius = view.cell * 6.4 + flicker;
  const gradient = context.createRadialGradient(
    playerX,
    playerY,
    view.cell * 1.15,
    playerX,
    playerY,
    radius,
  );
  gradient.addColorStop(0, 'rgba(8, 5, 3, 0)');
  gradient.addColorStop(0.48, 'rgba(8, 5, 3, 0.08)');
  gradient.addColorStop(0.78, 'rgba(8, 5, 3, 0.52)');
  gradient.addColorStop(1, 'rgba(5, 3, 2, 0.86)');

  context.save();
  roundRect(context, BOARD.x, BOARD.y, BOARD.width, BOARD.height, 18);
  context.clip();
  context.fillStyle = gradient;
  context.fillRect(BOARD.x, BOARD.y, BOARD.width, BOARD.height);

  const glow = context.createRadialGradient(
    playerX,
    playerY,
    0,
    playerX,
    playerY,
    view.cell * 3.4,
  );
  glow.addColorStop(0, 'rgba(255, 180, 84, 0.2)');
  glow.addColorStop(1, 'rgba(255, 180, 84, 0)');
  context.fillStyle = glow;
  context.fillRect(BOARD.x, BOARD.y, BOARD.width, BOARD.height);
  context.restore();
}

function drawPlayer(context, state, view, now) {
  const bob = Math.sin(now / 180) * view.cell * 0.025;
  const cx = view.x + (state.renderX + 0.5) * view.cell;
  const cy = view.y + (state.renderY + 0.5) * view.cell + bob;

  context.save();
  context.shadowColor = '#ffb454';
  context.shadowBlur = 24;
  const body = context.createRadialGradient(
    cx - view.cell * 0.12,
    cy - view.cell * 0.16,
    2,
    cx,
    cy,
    view.cell * 0.42,
  );
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.45, '#ffb454');
  body.addColorStop(1, '#e85d26');
  context.fillStyle = body;
  context.beginPath();
  context.arc(cx, cy, view.cell * 0.34, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  context.fillStyle = '#2a160b';
  context.beginPath();
  context.arc(cx - view.cell * 0.11, cy - view.cell * 0.04, view.cell * 0.045, 0, Math.PI * 2);
  context.arc(cx + view.cell * 0.11, cy - view.cell * 0.04, view.cell * 0.045, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#2a160b';
  context.lineWidth = Math.max(2, view.cell * 0.055);
  context.beginPath();
  context.arc(cx, cy + view.cell * 0.06, view.cell * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
  context.stroke();
  context.restore();
}

function drawPanel(context, state, now) {
  roundRect(context, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 22);
  context.fillStyle = 'rgba(29, 23, 18, 0.94)';
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.24)';
  context.stroke();

  context.fillStyle = '#f6ead8';
  context.font = '800 19px system-ui, sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  context.fillText('Explored map', PANEL.x + 20, PANEL.y + 36);
  context.fillStyle = '#b9a98f';
  context.font = '600 13px system-ui, sans-serif';
  context.fillText('The map fills as you travel.', PANEL.x + 20, PANEL.y + 58);

  drawMinimap(context, state, now);
  drawLegend(context, state);
}

function drawMinimap(context, state, now) {
  const { maze, explored } = state;
  const area = { x: PANEL.x + 20, y: PANEL.y + 82, width: PANEL.width - 40, height: 286 };
  const cell = Math.min(area.width / maze.cols, area.height / maze.rows);
  const originX = area.x + (area.width - cell * maze.cols) / 2;
  const originY = area.y + (area.height - cell * maze.rows) / 2;

  roundRect(context, area.x - 6, area.y - 6, area.width + 12, area.height + 12, 16);
  context.fillStyle = '#120e0b';
  context.fill();

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (!explored.has(cellKey(x, y))) continue;
      context.fillStyle = maze.grid[y][x] === FLOOR ? '#8a6a45' : '#33261a';
      context.fillRect(originX + x * cell, originY + y * cell, cell + 0.4, cell + 0.4);
    }
  }

  const exitX = originX + (maze.exit.x + 0.5) * cell;
  const exitY = originY + (maze.exit.y + 0.5) * cell;
  context.fillStyle = '#55d6be';
  context.beginPath();
  context.arc(exitX, exitY, Math.max(3.5, cell * 0.42), 0, Math.PI * 2);
  context.fill();

  if (!state.hasKey && explored.has(cellKey(state.key.x, state.key.y))) {
    const keyX = originX + (state.key.x + 0.5) * cell;
    const keyY = originY + (state.key.y + 0.5) * cell;
    context.fillStyle = '#ffd166';
    context.beginPath();
    context.arc(keyX, keyY, Math.max(3.5, cell * 0.42), 0, Math.PI * 2);
    context.fill();
  }

  const playerX = originX + (state.renderX + 0.5) * cell;
  const playerY = originY + (state.renderY + 0.5) * cell;
  context.fillStyle = '#ffb454';
  context.strokeStyle = '#fff3c4';
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(playerX, playerY, Math.max(4, cell * 0.48), 0, Math.PI * 2);
  context.fill();
  context.stroke();

  if (Math.floor(now / 500) % 2 === 0) {
    context.strokeStyle = 'rgba(255, 180, 84, 0.45)';
    context.beginPath();
    context.arc(playerX, playerY, Math.max(7, cell * 0.78), 0, Math.PI * 2);
    context.stroke();
  }
}

function drawLegend(context, state) {
  const x = PANEL.x + 22;
  let y = PANEL.y + 420;
  const rows = [
    ['#ffb454', 'You'],
    ['#ffd166', state.hasKey ? 'Key collected' : 'Ember key'],
    ['#55d6be', state.hasKey ? 'Exit unlocked' : 'Locked exit'],
  ];
  context.font = '700 14px system-ui, sans-serif';
  for (const [color, label] of rows) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x + 7, y - 5, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8d9c2';
    context.fillText(label, x + 24, y);
    y += 31;
  }

  context.fillStyle = '#b9a98f';
  context.font = '600 13px system-ui, sans-serif';
  context.fillText(`Seed ${state.maze.seed}`, x, PANEL.y + PANEL.height - 24);
}

function drawReadyOverlay(context, state) {
  drawOverlayCard(context, 'Escape the Ember Maze', [
    `Level ${state.level} · ${state.maze.cols} × ${state.maze.rows} labyrinth`,
    'Your torch reveals the map as you travel.',
    'Find the ember key, then unlock the exit.',
  ], 'Press any movement key to begin');
}

function drawWinOverlay(context, state) {
  drawOverlayCard(context, 'You escaped!', [
    `Time ${formatTime(state.elapsedMs)} · ${state.steps} steps`,
    `Map revealed ${state.mapPercent}%`,
    'The next labyrinth is larger and twistier.',
  ], 'Press Enter for the next level');
}

function drawOverlayCard(context, title, lines, footer) {
  const width = 560;
  const height = 248;
  const x = BOARD.x + (BOARD.width - width) / 2;
  const y = BOARD.y + (BOARD.height - height) / 2;

  context.fillStyle = 'rgba(10, 7, 5, 0.46)';
  context.fillRect(BOARD.x, BOARD.y, BOARD.width, BOARD.height);
  roundRect(context, x, y, width, height, 28);
  context.fillStyle = 'rgba(29, 23, 18, 0.96)';
  context.fill();
  context.strokeStyle = 'rgba(255, 180, 84, 0.58)';
  context.lineWidth = 1.5;
  context.stroke();

  context.textAlign = 'center';
  context.fillStyle = '#ffb454';
  context.font = '900 42px system-ui, sans-serif';
  context.fillText(title, x + width / 2, y + 68);
  context.fillStyle = '#f6ead8';
  context.font = '650 19px system-ui, sans-serif';
  lines.forEach((line, index) => {
    context.fillText(line, x + width / 2, y + 112 + index * 31);
  });
  context.fillStyle = '#55d6be';
  context.font = '800 16px system-ui, sans-serif';
  context.fillText(footer, x + width / 2, y + height - 30);
}

export function formatTime(milliseconds) {
  const totalTenths = Math.floor(milliseconds / 100);
  const minutes = Math.floor(totalTenths / 600);
  const seconds = Math.floor((totalTenths % 600) / 10);
  const tenths = totalTenths % 10;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

function roundRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}
