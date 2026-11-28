// Keyboard and mouse. Held keys steer; presses (dash, throw, confirm, pause, mute) are edges that
// are handed out once and then cleared, so one key press is one action however long a frame takes.
import { VIEW } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const input = {
    pointerX: VIEW.width / 2,
    pointerY: VIEW.height / 2,
    pointerSeen: false,
    dashPressed: false,
    clicked: false,
    confirmPressed: false,
    pausePressed: false,
    mutePressed: false,
    anyPressed: false,
  };

  window.addEventListener('keydown', (event) => {
    if (event.code in MOVE_KEYS || DASH_KEYS.includes(event.code) || CONFIRM_KEYS.includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    input.anyPressed = true;
    if (DASH_KEYS.includes(event.code)) input.dashPressed = true;
    if (CONFIRM_KEYS.includes(event.code)) input.confirmPressed = true;
    if (PAUSE_KEYS.includes(event.code)) input.pausePressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  const trackPointer = (event) => {
    const box = canvas.getBoundingClientRect();
    input.pointerX = ((event.clientX - box.left) / box.width) * VIEW.width;
    input.pointerY = ((event.clientY - box.top) / box.height) * VIEW.height;
    input.pointerSeen = true;
  };
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerdown', (event) => {
    trackPointer(event);
    if (event.button === 0) {
      input.clicked = true;
      input.anyPressed = true;
    }
    event.preventDefault();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /** Which way the held keys point, each axis -1, 0 or 1. */
  input.heldDirection = () => {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const move = MOVE_KEYS[code];
      if (move === undefined) continue;
      x += move[0];
      y += move[1];
    }
    return { x: Math.sign(x), y: Math.sign(y) };
  };

  /** Forget this frame's presses once they have been acted on. */
  input.clearPresses = () => {
    input.dashPressed = false;
    input.clicked = false;
    input.confirmPressed = false;
    input.pausePressed = false;
    input.mutePressed = false;
    input.anyPressed = false;
  };

  return input;
}

const MOVE_KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};

const DASH_KEYS = ['Space', 'ShiftLeft', 'ShiftRight'];

const CONFIRM_KEYS = ['Enter', 'NumpadEnter'];

const PAUSE_KEYS = ['KeyP', 'Escape'];
