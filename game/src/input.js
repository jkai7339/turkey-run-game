// Keyboard and mouse input. Every frame the game reads a direction (-1, 0, 1) and
// takes the actions pressed since the last frame, so a quick tap is never lost.
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_HIDE = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_RESTART = 32;
export const ACTION_MUTE = 64;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const HIDE_KEYS = new Set(['KeyH', 'KeyE']);
const CONFIRM_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'KeyW']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const RESTART_KEYS = new Set(['KeyR']);
const MUTE_KEYS = new Set(['KeyM']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let clicked = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    if (JUMP_KEYS.has(code)) {
      press(ACTION_JUMP);
      if (code === 'Space') event.preventDefault();
    }
    if (SLIDE_KEYS.has(code)) press(ACTION_SLIDE);
    if (HIDE_KEYS.has(code)) press(ACTION_HIDE);
    if (CONFIRM_KEYS.has(code)) press(ACTION_CONFIRM);
    if (PAUSE_KEYS.has(code)) press(ACTION_PAUSE);
    if (RESTART_KEYS.has(code)) press(ACTION_RESTART);
    if (MUTE_KEYS.has(code)) press(ACTION_MUTE);
    if (code === 'ArrowDown' || code === 'ArrowUp' || code === 'Space') event.preventDefault();
    held.add(code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    clicked = true;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    // Clicking the left third shuffles left, the right third right, the middle jumps.
    if (x < 0.33) held.add('__clickLeft');
    else if (x > 0.66) held.add('__clickRight');
    else press(ACTION_JUMP);
    event.preventDefault();
  }

  function onPointerUp() {
    held.delete('__clickLeft');
    held.delete('__clickRight');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  function direction() {
    let left = held.has('__clickLeft');
    let right = held.has('__clickRight');
    for (const code of held) {
      if (LEFT_KEYS.has(code)) left = true;
      if (RIGHT_KEYS.has(code)) right = true;
    }
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  function takeActions() {
    const actions = queued | (clicked ? ACTION_CONFIRM : 0);
    queued = 0;
    clicked = false;
    return actions;
  }

  return { direction, takeActions };
}
