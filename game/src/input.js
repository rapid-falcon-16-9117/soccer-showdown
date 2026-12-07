// input.js — keyboard and mouse, kept in one place so the game loop only ever
// asks "what is the player trying to do right now?".

import { PITCH } from './pitch.js';

const MOVE_KEYS = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export function createInput(canvas) {
  const input = {
    held: new Set(),
    sprint: false,
    shootPressed: false,
    switchPressed: false,
    restartPressed: false,
    click: null, // {x, y} in pitch coordinates, consumed once
    mouse: { x: PITCH.width / 2, y: PITCH.height / 2 },
  };

  window.addEventListener('keydown', (event) => {
    if (MOVE_KEYS[event.code]) {
      input.held.add(MOVE_KEYS[event.code]);
      event.preventDefault();
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprint = true;
    if (event.code === 'Space') {
      if (!event.repeat) input.shootPressed = true;
      event.preventDefault();
    }
    if (event.code === 'Tab') {
      if (!event.repeat) input.switchPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyR') {
      if (!event.repeat) input.restartPressed = true;
    }
  });

  window.addEventListener('keyup', (event) => {
    if (MOVE_KEYS[event.code]) input.held.delete(MOVE_KEYS[event.code]);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.sprint = false;
  });

  window.addEventListener('blur', () => {
    input.held.clear();
    input.sprint = false;
  });

  function canvasToPitch(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    // Convert the click into canvas pixels, then undo the pitch offset.
    const canvasX = ((clientX - rect.left) / rect.width) * canvas.width;
    const canvasY = ((clientY - rect.top) / rect.height) * canvas.height;
    return {
      x: canvasX - PITCH.offsetX,
      y: canvasY - PITCH.offsetY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    input.mouse = canvasToPitch(event.clientX, event.clientY);
  });

  canvas.addEventListener('mousedown', (event) => {
    const point = canvasToPitch(event.clientX, event.clientY);
    input.mouse = point;
    input.click = point;
    event.preventDefault();
  });

  return input;
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.held.has('left')) x -= 1;
  if (input.held.has('right')) x += 1;
  if (input.held.has('up')) y -= 1;
  if (input.held.has('down')) y += 1;
  const len = Math.hypot(x, y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

export function consumeShoot(input) {
  const pressed = input.shootPressed;
  input.shootPressed = false;
  return pressed;
}

export function consumeSwitch(input) {
  const pressed = input.switchPressed;
  input.switchPressed = false;
  return pressed;
}

export function consumeRestart(input) {
  const pressed = input.restartPressed;
  input.restartPressed = false;
  return pressed;
}

export function consumeClick(input) {
  const point = input.click;
  input.click = null;
  return point;
}
