const KEY_DIRECTIONS = new Map([
  ['arrowup', { x: 0, y: -1 }],
  ['w', { x: 0, y: -1 }],
  ['arrowdown', { x: 0, y: 1 }],
  ['s', { x: 0, y: 1 }],
  ['arrowleft', { x: -1, y: 0 }],
  ['a', { x: -1, y: 0 }],
  ['arrowright', { x: 1, y: 0 }],
  ['d', { x: 1, y: 0 }],
]);

export function attachInput({
  canvas,
  onDirectionChange,
  onCell,
  onAction,
  cellFromPoint,
}) {
  const held = new Set();

  function publishDirection() {
    let x = 0;
    let y = 0;
    for (const key of held) {
      const direction = KEY_DIRECTIONS.get(key);
      x += direction.x;
      y += direction.y;
    }
    onDirectionChange({ x, y });
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (KEY_DIRECTIONS.has(key)) {
      event.preventDefault();
      if (!held.has(key)) {
        held.add(key);
        publishDirection();
      }
      return;
    }
    if (event.repeat) return;
    if (key === 'r') onAction('restart');
    if (key === 'n') onAction('new');
    if (key === 'm') onAction('mute');
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      onAction('confirm');
    }
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (!KEY_DIRECTIONS.has(key)) return;
    event.preventDefault();
    held.delete(key);
    publishDirection();
  });

  window.addEventListener('blur', () => {
    held.clear();
    publishDirection();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    const cell = cellFromPoint(x, y);
    if (cell) onCell(cell);
  });
}
