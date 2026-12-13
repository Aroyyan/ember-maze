import { createAudioEngine } from './audio.js';
import { attachInput } from './input.js';
import {
  cellKey,
  chooseKeyCell,
  findPath,
  floorCount,
  generateMaze,
  isFloor,
} from './maze.js';
import { spawnBurst, spawnTrail, updateParticles } from './particles.js';
import { moveWithWallSliding, normalizeVector } from './physics.js';
import { randomSeed } from './random.js';
import { boardTransform, drawGame, formatTime } from './render.js';

const canvas = document.querySelector('#gameCanvas');
const context = canvas.getContext('2d');
const levelStat = document.querySelector('#levelStat');
const timeStat = document.querySelector('#timeStat');
const stepStat = document.querySelector('#stepStat');
const mapStat = document.querySelector('#mapStat');
const keyStat = document.querySelector('#keyStat');
const message = document.querySelector('#message');
const muteButton = document.querySelector('#muteButton');
const audio = createAudioEngine();

const params = new URLSearchParams(window.location.search);
const initialSeed = Number(params.get('seed')) || randomSeed();
const shot = params.get('shot');
const PLAYER_RADIUS = 0.31;
const PLAYER_SPEED = 5.35; // cells per second

const state = {
  level: 1,
  seed: initialSeed,
  maze: null,
  player: { x: 1, y: 1 },
  body: { x: 1.5, y: 1.5, radius: PLAYER_RADIUS },
  renderX: 1,
  renderY: 1,
  inputDirection: { x: 0, y: 0 },
  queuedPath: [],
  explored: new Set(),
  steps: 0,
  distanceTravelled: 0,
  elapsedMs: 0,
  startedAt: null,
  finishedAt: null,
  mode: 'ready',
  mapPercent: 0,
  key: { x: 1, y: 1 },
  hasKey: false,
  lockedMessageAt: 0,
  particles: [],
  shake: 0,
  facing: { x: 1, y: 0 },
  speedRatio: 0,
  lastTrailAt: 0,
  lastWallHitAt: 0,
  lastFrameAt: performance.now(),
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
  state.maze = generateMaze({
    ...size,
    seed,
    braid: Math.min(0.24, 0.15 + level * 0.012),
  });
  state.player = { ...state.maze.start };
  state.body = {
    x: state.maze.start.x + 0.5,
    y: state.maze.start.y + 0.5,
    radius: PLAYER_RADIUS,
  };
  syncRenderPosition();
  state.inputDirection = { x: 0, y: 0 };
  state.queuedPath = [];
  state.explored = new Set();
  state.steps = 0;
  state.distanceTravelled = 0;
  state.elapsedMs = 0;
  state.startedAt = null;
  state.finishedAt = null;
  state.mode = 'ready';
  state.key = chooseKeyCell(state.maze);
  state.hasKey = false;
  state.lockedMessageAt = 0;
  state.particles = [];
  state.shake = 0;
  state.facing = { x: 1, y: 0 };
  state.speedRatio = 0;
  revealAround(state.player, 2);
  updateStats();
  setMessage('Find the ember key, then unlock the teal exit.');
}

function syncRenderPosition() {
  state.renderX = state.body.x - 0.5;
  state.renderY = state.body.y - 0.5;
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

function handleDirectionChange(direction) {
  audio.unlock();
  state.inputDirection = direction;
  if (direction.x !== 0 || direction.y !== 0) {
    state.queuedPath = [];
    beginRun(performance.now());
  }
}

function requestCell(cell) {
  audio.unlock();
  if (state.mode === 'won') return;
  const path = findPath(state.maze, state.player, cell);
  if (path.length === 0) {
    setMessage('Click a corridor you can reach.');
    return;
  }
  state.queuedPath = path;
  beginRun(performance.now());
}

function desiredVelocity(deltaSeconds) {
  if (state.inputDirection.x !== 0 || state.inputDirection.y !== 0) {
    const direction = normalizeVector(state.inputDirection.x, state.inputDirection.y);
    return {
      x: direction.x * PLAYER_SPEED * deltaSeconds,
      y: direction.y * PLAYER_SPEED * deltaSeconds,
    };
  }

  while (state.queuedPath.length > 0) {
    const waypoint = state.queuedPath[0];
    const targetX = waypoint.x + 0.5;
    const targetY = waypoint.y + 0.5;
    const dx = targetX - state.body.x;
    const dy = targetY - state.body.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.045) {
      state.queuedPath.shift();
      continue;
    }
    const travel = Math.min(distance, PLAYER_SPEED * deltaSeconds);
    return { x: (dx / distance) * travel, y: (dy / distance) * travel };
  }
  return { x: 0, y: 0 };
}

function updateMovement(now) {
  const deltaSeconds = Math.min(0.05, Math.max(0, (now - state.lastFrameAt) / 1000));
  state.lastFrameAt = now;
  if (state.mode === 'won') return;

  const delta = desiredVelocity(deltaSeconds);
  if (delta.x === 0 && delta.y === 0) {
    state.speedRatio *= 0.82;
    return;
  }
  beginRun(now);

  const previousCell = { ...state.player };
  const result = moveWithWallSliding(state.maze, state.body, delta.x, delta.y);
  const travelled = Math.hypot(result.movedX, result.movedY);
  state.distanceTravelled += travelled;
  state.speedRatio = Math.min(
    1,
    travelled / Math.max(0.0001, PLAYER_SPEED * deltaSeconds),
  );
  if (travelled > 0.001) {
    state.facing = normalizeVector(result.movedX, result.movedY);
    if (now - state.lastTrailAt > 54) {
      state.lastTrailAt = now;
      spawnTrail(state.particles, state.body.x, state.body.y);
    }
  }
  if (result.hitWall && now - state.lastWallHitAt > 260) {
    state.lastWallHitAt = now;
    state.shake = Math.max(state.shake, 2.4);
    audio.bump();
  }
  state.player = {
    x: Math.floor(state.body.x),
    y: Math.floor(state.body.y),
  };
  syncRenderPosition();

  if (state.player.x !== previousCell.x || state.player.y !== previousCell.y) {
    state.steps += 1;
    audio.step();
    revealAround(state.player, 2);
    updateStats();
  }

  if (!state.hasKey) {
    const keyDistance = Math.hypot(
      state.body.x - (state.key.x + 0.5),
      state.body.y - (state.key.y + 0.5),
    );
    if (keyDistance < 0.46) {
      state.hasKey = true;
      state.shake = Math.max(state.shake, 3.2);
      spawnBurst(
        state.particles,
        state.key.x + 0.5,
        state.key.y + 0.5,
        ['#ffd166', '#ffb454', '#fff3c4'],
        42,
      );
      audio.key();
      setMessage('Ember key found — the exit is unlocked.');
      updateStats();
    }
  }

  const exitDistance = Math.hypot(
    state.body.x - (state.maze.exit.x + 0.5),
    state.body.y - (state.maze.exit.y + 0.5),
  );
  if (exitDistance < 0.42 && state.hasKey) {
    finishRun(now);
  } else if (exitDistance < 0.52 && !state.hasKey && now - state.lockedMessageAt > 1800) {
    state.lockedMessageAt = now;
    audio.locked();
    setMessage('Locked. Find the golden ember key first.');
  }
}

function finishRun(now) {
  state.mode = 'won';
  state.finishedAt = now;
  state.elapsedMs = state.startedAt ? now - state.startedAt : 0;
  state.queuedPath = [];
  state.shake = Math.max(state.shake, 5);
  audio.win();
  spawnBurst(
    state.particles,
    state.maze.exit.x + 0.5,
    state.maze.exit.y + 0.5,
    ['#55d6be', '#ffd166', '#ffb454', '#fff3c4'],
    72,
  );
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
  keyStat.textContent = state.hasKey ? 'Unlocked' : 'Find it';
}

function setMessage(text) {
  message.textContent = text;
}

function handleAction(action) {
  audio.unlock();
  if (action === 'mute') {
    const muted = audio.toggleMute();
    muteButton.textContent = muted ? 'Sound off' : 'Sound on';
    muteButton.setAttribute('aria-pressed', String(muted));
    setMessage(muted ? 'Sound muted.' : 'Sound on.');
    return;
  }
  audio.click();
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
  state.body.x = state.player.x + 0.5;
  state.body.y = state.player.y + 0.5;
  syncRenderPosition();
  state.steps = travelled.length;
  state.distanceTravelled = travelled.length;
  state.elapsedMs = shot === 'win' ? 48_600 : 21_400;
  state.hasKey = shot === 'win';
  state.mode = shot === 'win' ? 'won' : 'playing';
  state.startedAt = performance.now() - state.elapsedMs;
  if (shot === 'win') state.finishedAt = performance.now();
  if (shot === 'play') {
    for (let index = 0; index < 22; index += 1) {
      spawnTrail(state.particles, state.body.x, state.body.y);
    }
    spawnBurst(
      state.particles,
      state.key.x + 0.5,
      state.key.y + 0.5,
      ['#ffd166', '#ffb454'],
      18,
    );
  }
  if (shot === 'win') {
    spawnBurst(
      state.particles,
      state.maze.exit.x + 0.5,
      state.maze.exit.y + 0.5,
      ['#55d6be', '#ffd166', '#ffb454'],
      58,
    );
  }
  setMessage(
    shot === 'win'
      ? `Escaped in ${formatTime(state.elapsedMs)} with ${state.steps} steps.`
      : 'Torchlight reveals the route — find the ember key.',
  );
  updateStats();
}

muteButton.addEventListener('click', () => {
  handleAction('mute');
});
document.querySelector('#restartButton').addEventListener('click', () => {
  handleAction('restart');
});
document.querySelector('#newButton').addEventListener('click', () => {
  handleAction('new');
});

attachInput({
  canvas,
  onDirectionChange: handleDirectionChange,
  onCell: requestCell,
  onAction: handleAction,
  cellFromPoint,
});

startLevel(1, initialSeed);
applyShotState();

function frame(now) {
  const particleDelta = Math.min(50, Math.max(0, now - (state.lastParticleAt ?? now)));
  state.lastParticleAt = now;
  updateParticles(state.particles, particleDelta);
  state.shake *= Math.exp(-particleDelta / 95);
  if (state.shake < 0.03) state.shake = 0;
  updateMovement(now);
  updateClock(now);
  drawGame(context, state, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
