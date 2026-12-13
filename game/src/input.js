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

export function attachInput({ canvas, onDirection, onCell, onAction, cellFromPoint }) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const direction = KEY_DIRECTIONS.get(key);
    if (direction) {
      event.preventDefault();
      onDirection(direction);
      return;
    }
    if (key === 'r') onAction('restart');
    if (key === 'n') onAction('new');
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      onAction('confirm');
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    const cell = cellFromPoint(x, y);
    if (cell) onCell(cell);
  });
}
