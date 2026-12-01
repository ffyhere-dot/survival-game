// Boot and the one loop for Emberfall Vale: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over (won or lost).
// ?seed=N fixes the vale. ?shot=day|night|cook|dawn (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_WON } from './world.js';
import {
  ACTION_BUILD_FIRE, ACTION_BUILD_SPIKE, ACTION_CONFIRM, ACTION_COOK,
  ACTION_EAT, ACTION_PAUSE, ACTION_REFUEL, createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'emberfall-vale-best-days';
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

// The renderer needs screen coordinates turned into world coordinates for clicks;
// the camera is centred on the player, clamped to the vale.
function toWorld(screen) {
  const player = world.state.player;
  const { VIEW, WORLD } = { VIEW: { width: 1280, height: 720 }, WORLD: { width: 2400, height: 1600 } };
  const camX = Math.max(0, Math.min(player.x - VIEW.width / 2, WORLD.width - VIEW.width));
  const camY = Math.max(0, Math.min(player.y - VIEW.height / 2, WORLD.height - VIEW.height));
  const scaleX = window.innerWidth / VIEW.width;
  const scaleY = window.innerHeight / VIEW.height;
  return { x: camX + screen.x / scaleX, y: camY + screen.y / scaleY };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toWorld);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood, stone and berries before dark.');
  }

  function endGame(won) {
    screen = SCREEN_OVER;
    const days = world.state.day - 1;
    if (days > best) {
      best = days;
      saveBest(best);
    }
    announce(won
      ? `You lived. Three nights survived. Score ${world.state.score}.`
      : `Game over on day ${world.state.day}. Score ${world.state.score}. Best ${best} dawns.`);
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        return;
      }
      if (screen !== SCREEN_PLAY) continue;
      const node = world.nearestNode(click.world, 220);
      if (node && Math.hypot(node.x - world.state.player.x, node.y - world.state.player.y) < 260) {
        world.startGather(node);
      } else {
        world.swingAt(click.world);
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_EAT) {
      const cooked = world.state.inv.cooked > 0;
      if (cooked) world.eatCooked();
      else world.eatBerry();
    }
    if (actions & ACTION_COOK) world.cookBerry();
    if (actions & ACTION_REFUEL) world.refuelFire();
    if (actions & ACTION_BUILD_FIRE) {
      world.tryBuild('fire', world.state.player.x + 70 * world.state.player.facing, world.state.player.y + 60);
    }
    if (actions & ACTION_BUILD_SPIKE) {
      world.tryBuild('spike', world.state.player.x + 70 * world.state.player.facing, world.state.player.y + 60);
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const events = world.step(STEP, input.direction(), input.gatherHeld(), false);
    if (events & EVENT_WON) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
    else if (events & EVENT_HIT) announce('A wolf bit you!');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfall Vale. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
