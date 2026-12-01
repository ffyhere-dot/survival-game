// Keyboard and mouse for Emberfall Vale. The game reads this once a frame: which
// way the player walks, which key was just tapped, and where the mouse clicked in
// world space. Nothing here knows about the world or the screen.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_EAT = 8;
export const ACTION_BUILD_FIRE = 16;
export const ACTION_BUILD_SPIKE = 32;
export const ACTION_COOK = 64;
export const ACTION_REFUEL = 128;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyE: ACTION_GATHER,
  KeyQ: ACTION_EAT,
  Digit1: ACTION_BUILD_FIRE,
  Digit2: ACTION_BUILD_SPIKE,
  KeyC: ACTION_COOK,
  KeyF: ACTION_REFUEL,
};

export function createInput(canvas, toWorld) {
  const held = new Set();
  const tapped = new Set();
  const clicks = [];
  let mouseScreen = { x: 0, y: 0 };

  function onKeyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      held.add(event.code);
      if (KEY_ACTIONS[event.code]) tapped.add(KEY_ACTIONS[event.code]);
    }
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseScreen = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const screen = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    mouseScreen = screen;
    clicks.push({ screen, world: toWorld(screen), button: event.button });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  function direction() {
    let x = 0;
    let y = 0;
    if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
    if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
    if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
    if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  return {
    direction,
    mouseScreen: () => mouseScreen,
    takeActions() {
      let bits = 0;
      for (const bit of tapped) bits |= bit;
      tapped.clear();
      return bits;
    },
    takeClicks() {
      const taken = clicks.splice(0, clicks.length);
      return taken;
    },
    gatherHeld() {
      return held.has('KeyE');
    },
  };
}
