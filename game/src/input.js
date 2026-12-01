// Sunny Acres — mouse clicks on plots and keyboard shortcuts.
// The canvas is 960x600 internally and may be CSS-scaled; clicks are mapped
// back into canvas coordinates before hit-testing the beds.

import { LAYOUT, plotRect, TUNING } from './config.js';

// A small watering-can SVG used as the cursor while the water tool is active.
const CAN_CURSOR =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cpath d='M4 14h14a4 4 0 0 1 4 4v6H8v-6a4 4 0 0 1-4-4z' fill='%234a7fa5'/%3E%3Cpath d='M22 16l7-5-1 3-5 4z' fill='%234a7fa5'/%3E%3Cpath d='M8 14V9a3 3 0 0 1 6 0' fill='none' stroke='%233a6a8c' stroke-width='2'/%3E%3C/svg%3E\") 4 4, pointer";

export function setWaterCursor(canvas, on) {
  canvas.style.cursor = on ? CAN_CURSOR : 'pointer';
}

export function plotAtPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * LAYOUT.width;
  const y = ((clientY - rect.top) / rect.height) * LAYOUT.height;
  for (let row = 0; row < TUNING.rows; row++) {
    for (let col = 0; col < TUNING.cols; col++) {
      const r = plotRect(col, row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return { index: row * TUNING.cols + col, col, row, x, y, centerX: r.x + r.w / 2, centerY: r.y + r.h / 2 };
      }
    }
  }
  return null;
}

// Wire the canvas click and the keyboard. `handlers` supplies the actions:
// onPlot(index, point), onEndDay(), onMute(), onSelectCrop(id), onTool(tool).
export function bindInput(canvas, handlers) {
  canvas.addEventListener('click', (event) => {
    const hit = plotAtPoint(canvas, event.clientX, event.clientY);
    if (hit) handlers.onPlot(hit.index, hit);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const crops = ['radish', 'lettuce', 'sunflower', 'tomato', 'pumpkin'];
    if (key >= '1' && key <= '5') {
      handlers.onSelectCrop(crops[Number(key) - 1]);
      return;
    }
    if (key === 'w') handlers.onTool('water');
    else if (key === 'h') handlers.onTool('harvest');
    else if (key === 'x') handlers.onTool('shovel');
    else if (key === 's') handlers.onTool('seeds');
    else if (key === 'm') handlers.onMute();
    else if (key === ' ') {
      event.preventDefault();
      handlers.onEndDay();
    }
  });
}
