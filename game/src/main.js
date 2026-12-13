import { attachInput } from './input.js';
import { cellKey, findPath, floorCount, generateMaze, isFloor } from './maze.js';
import { randomSeed } from './random.js';
import { boardTransform, drawGame, formatTime } from './render.js';

const canvas = document.querySelector('#gameCanvas');
const context = canvas.getContext('2d');
const levelStat = document.querySelector('#levelStat');
const timeStat = document.querySelector('#timeStat');
const stepStat = document.querySelector('#stepStat');
const mapStat = document.querySelector('#mapStat');
const message = document.querySelector('#message');

const params = new URLSearchParams(window.location.search);
const initialSeed = Number(params.get('seed')) || randomSeed();
const shot = params.get('shot');

const state = {
  level: 1,
  seed: initialSeed,
  maze: null,
  player: { x: 1, y: 1 },
  renderX: 1,
  renderY: 1,
  from: { x: 1, y: 1 },
  to: { x: 1, y: 1 },
  moveStartedAt: 0,
  moving: false,
  queuedPath: [],
  explored: new Set(),
  steps: 0,
  elapsedMs: 0,
  startedAt: null,
  finishedAt: null,
  mode: 'ready',
  mapPercent: 0,
};

function mazeSizeForLevel(level) {
  return {
    cols: Math.min(31, 21 + Math.floor((level - 1) / 2) * 2),
    rows: Math.min(21, 15 + Math.floor((level - 1) / 2) * 2),
  };
}

function startLevel(level, seed) {
  const size = mazeSizeForLevel(level);
  state.level = level;
  state.seed = seed;
  state.maze = generateMaze({ ...size, seed });
  state.player = { ...state.maze.start };
  state.renderX = state.player.x;
  state.renderY = state.player.y;
  state.from = { ...state.player };
  state.to = { ...state.player };
  state.moving = false;
  state.queuedPath = [];
  state.explored = new Set();
  state.steps = 0;
  state.elapsedMs = 0;
  state.startedAt = null;
  state.finishedAt = null;
  state.mode = 'ready';
  revealAround(state.player, 2);
  updateStats();
  setMessage('Reach the teal exit portal.');
}

function revealAround(center, radius) {
  for (let y = center.y - radius; y <= center.y + radius; y += 1) {
    for (let x = center.x - radius; x <= center.x + radius; x += 1) {
      if (x < 0 || y < 0 || x >= state.maze.cols || y >= state.maze.rows) continue;
      if (Math.abs(x - center.x) + Math.abs(y - center.y) <= radius + 1) {
        state.explored.add(cellKey(x, y));
      }
    }
  }
  const exploredFloors = [...state.explored].filter((key) => {
    const [x, y] = key.split(',').map(Number);
    return isFloor(state.maze, x, y);
  }).length;
  state.mapPercent = Math.round((exploredFloors / floorCount(state.maze)) * 100);
}

function beginRun(now) {
  if (state.mode === 'ready') {
    state.mode = 'playing';
    state.startedAt = now;
    setMessage('');
  }
}

function requestDirection(direction) {
  if (state.mode === 'won') return;
  state.queuedPath = [];
  const target = {
    x: state.player.x + direction.x,
    y: state.player.y + direction.y,
  };
  if (isFloor(state.maze, target.x, target.y)) queueCells([target]);
  else setMessage('That way is blocked by stone.');
}

function requestCell(cell) {
  if (state.mode === 'won') return;
  const path = findPath(state.maze, state.player, cell);
  if (path.length === 0) {
    setMessage('Click a corridor you can reach.');
    return;
  }
  queueCells(path);
}

function queueCells(cells) {
  state.queuedPath = cells;
  startNextStep(performance.now());
}

function startNextStep(now) {
  if (state.moving || state.queuedPath.length === 0 || state.mode === 'won') return;
  const next = state.queuedPath.shift();
  if (!isFloor(state.maze, next.x, next.y)) return;
  beginRun(now);
  state.from = { ...state.player };
  state.to = next;
  state.moveStartedAt = now;
  state.moving = true;
}

function updateMovement(now) {
  if (!state.moving) return;
  const duration = 112;
  const progress = Math.min(1, (now - state.moveStartedAt) / duration);
  const eased = 1 - (1 - progress) ** 2;
  state.renderX = state.from.x + (state.to.x - state.from.x) * eased;
  state.renderY = state.from.y + (state.to.y - state.from.y) * eased;

  if (progress < 1) return;
  state.player = { ...state.to };
  state.renderX = state.player.x;
  state.renderY = state.player.y;
  state.moving = false;
  state.steps += 1;
  revealAround(state.player, 2);
  updateStats();

  if (state.player.x === state.maze.exit.x && state.player.y === state.maze.exit.y) {
    finishRun(now);
    return;
  }
  startNextStep(now);
}

function finishRun(now) {
  state.mode = 'won';
  state.finishedAt = now;
  state.elapsedMs = state.startedAt ? now - state.startedAt : 0;
  state.queuedPath = [];
  setMessage(`Escaped in ${formatTime(state.elapsedMs)} with ${state.steps} steps.`);
  updateStats();
}

function updateClock(now) {
  if (state.mode === 'playing' && state.startedAt) {
    state.elapsedMs = now - state.startedAt;
    timeStat.textContent = formatTime(state.elapsedMs);
  }
}

function updateStats() {
  levelStat.textContent = String(state.level);
  timeStat.textContent = formatTime(state.elapsedMs);
  stepStat.textContent = String(state.steps);
  mapStat.textContent = `${state.mapPercent}%`;
}

function setMessage(text) {
  message.textContent = text;
}

function handleAction(action) {
  if (action === 'restart') startLevel(state.level, state.seed);
  if (action === 'new') startLevel(state.level, randomSeed());
  if (action === 'confirm' && state.mode === 'won') {
    startLevel(state.level + 1, state.seed + 97_531);
  }
}

function cellFromPoint(x, y) {
  const view = boardTransform(state.maze);
  const cell = {
    x: Math.floor((x - view.x) / view.cell),
    y: Math.floor((y - view.y) / view.cell),
  };
  return isFloor(state.maze, cell.x, cell.y) ? cell : null;
}

function applyShotState() {
  if (!shot || shot === 'start') return;
  const path = findPath(state.maze, state.maze.start, state.maze.exit);
  const targetIndex =
    shot === 'win' ? path.length - 1 : Math.max(0, Math.floor(path.length * 0.46));
  const travelled = path.slice(0, targetIndex + 1);
  for (const cell of travelled) revealAround(cell, 2);
  state.player = travelled[travelled.length - 1] ?? { ...state.maze.start };
  state.renderX = state.player.x;
  state.renderY = state.player.y;
  state.from = { ...state.player };
  state.to = { ...state.player };
  state.steps = travelled.length;
  state.elapsedMs = shot === 'win' ? 48_600 : 21_400;
  state.mode = shot === 'win' ? 'won' : 'playing';
  state.startedAt = performance.now() - state.elapsedMs;
  if (shot === 'win') state.finishedAt = performance.now();
  setMessage(
    shot === 'win'
      ? `Escaped in ${formatTime(state.elapsedMs)} with ${state.steps} steps.`
      : 'The explored map fills as you travel.',
  );
  updateStats();
}

document.querySelector('#restartButton').addEventListener('click', () => {
  handleAction('restart');
});
document.querySelector('#newButton').addEventListener('click', () => {
  handleAction('new');
});

attachInput({
  canvas,
  onDirection: requestDirection,
  onCell: requestCell,
  onAction: handleAction,
  cellFromPoint,
});

startLevel(1, initialSeed);
applyShotState();

function frame(now) {
  updateMovement(now);
  updateClock(now);
  drawGame(context, state, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
