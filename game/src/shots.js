// Staged scenes for screenshots: each shot sets the world to a moment that shows
// the game at its best — day gathering, a night wolf attack, cooking by the fire,
// and the dawn of victory — then paints it twice and sets window.__shotReady.
import { CYCLE } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

function placeNear(state, dx, dy) {
  return { x: state.player.x + dx, y: state.player.y + dy };
}

export function stageShot(name, world) {
  const state = world.state;
  const player = state.player;
  player.x = 1200;
  player.y = 800;
  player.hp = 100;
  player.hunger = 100;
  player.torch = false;
  state.inv = { wood: 0, stone: 0, berry: 2, cooked: 0 };
  state.buildings = [];
  state.wolves = [];
  state.toasts = [];
  state.floats = [];
  state.particles = [];
  state.gather = null;
  state.weather = 'clear';
  state.rain = 0;
  state.over = false;
  state.won = false;
  state.score = 0;
  state.kills = 0;
  state.gathered = 0;
  state.built = 0;

  if (name === 'day') {
    // Late morning: a campfire and a spike trap already built, a full pack, a
    // wolf prowling the treeline, and the player chopping a tree.
    state.time = 34;
    state.day = 1;
    player.hp = 92;
    player.hunger = 78;
    state.inv = { wood: 6, stone: 4, berry: 5, cooked: 2 };
    state.score = 64;
    state.gathered = 5;
    state.built = 2;
    state.buildings = [
      { kind: 'fire', ...placeNear(state, 150, 90), fuel: 82, flicker: 1.2 },
      { kind: 'spike', ...placeNear(state, -170, 120), fuel: 0, flicker: 0 },
    ];
    state.wolves = [{
      x: player.x + 430, y: player.y - 180, hp: 60, attackTimer: 0,
      state: 'stalk', stalkTimer: 2, walkPhase: 1, hitFlash: 0,
    }];
    state.toasts = [{ text: 'Gathered 3 wood from the old oak', life: 3.2 }];
    state.floats = [{ x: player.x + 60, y: player.y - 60, text: '+3 wood', color: '#e8b64c', life: 1.4 }];
    const tree = state.nodes.find((n) => n.kind === 'tree');
    if (tree) {
      tree.x = player.x + 60;
      tree.y = player.y - 70;
      tree.hitsLeft = 2;
    }
    return { screen: SCREEN_PLAY, best: 2 };
  }

  if (name === 'night') {
    // Deep night, rain starting: three wolves close in on the firelight, the
    // forager's torch lit, health and hunger both hurting.
    state.time = CYCLE * 0 + 104;
    state.day = 2;
    player.hp = 68;
    player.hunger = 41;
    player.torch = true;
    state.inv = { wood: 4, stone: 2, berry: 1, cooked: 3 };
    state.score = 148;
    state.kills = 1;
    state.gathered = 11;
    state.built = 3;
    state.weather = 'rain';
    state.rain = 0.7;
    state.buildings = [
      { kind: 'fire', ...placeNear(state, 130, 80), fuel: 55, flicker: 4.1 },
      { kind: 'spike', ...placeNear(state, -150, 110), fuel: 0, flicker: 0 },
      { kind: 'spike', ...placeNear(state, 190, -120), fuel: 0, flicker: 0 },
    ];
    state.wolves = [
      { x: player.x + 210, y: player.y - 60, hp: 60, attackTimer: 0, state: 'hunt', stalkTimer: 0, walkPhase: 2, hitFlash: 0 },
      { x: player.x - 240, y: player.y + 40, hp: 38, attackTimer: 0, state: 'hunt', stalkTimer: 0, walkPhase: 4, hitFlash: 0.2 },
      { x: player.x + 60, y: player.y + 250, hp: 60, attackTimer: 0, state: 'stalk', stalkTimer: 1.5, walkPhase: 0, hitFlash: 0 },
    ];
    // The HUD's own warning covers it; no toast here, so the line is not doubled.
    state.toasts = [];
    return { screen: SCREEN_PLAY, best: 2 };
  }

  if (name === 'cook') {
    // Dusk at the campfire: a berry roasting, the fire fed, a wolf held at the
    // edge of the light, and the day's harvest in the pack.
    state.time = 84;
    state.day = 2;
    player.hp = 84;
    player.hunger = 52;
    player.torch = true;
    state.inv = { wood: 5, stone: 3, berry: 4, cooked: 3 };
    state.score = 121;
    state.gathered = 9;
    state.built = 3;
    state.cookedCount = 3;
    state.buildings = [
      { kind: 'fire', ...placeNear(state, 110, 60), fuel: 90, flicker: 2.4 },
    ];
    state.wolves = [{
      x: player.x + 330, y: player.y - 140, hp: 60, attackTimer: 0,
      state: 'stalk', stalkTimer: 2, walkPhase: 3, hitFlash: 0,
    }];
    state.toasts = [{ text: 'Roast berry ready — restores 45 hunger and 6 health', life: 3.2 }];
    state.floats = [{ x: player.x + 110, y: player.y - 20, text: '+45 hunger  +6 health', color: '#e8912e', life: 1.4 }];
    state.particles = [
      { x: player.x + 110, y: player.y + 30, vx: 10, vy: -40, life: 0.8, maxLife: 0.9, color: '#ff8c2e', size: 4 },
      { x: player.x + 120, y: player.y + 34, vx: -12, vy: -50, life: 0.7, maxLife: 0.9, color: '#ffd23e', size: 3 },
      { x: player.x + 100, y: player.y + 32, vx: 6, vy: -36, life: 0.9, maxLife: 0.9, color: '#ff8c2e', size: 5 },
    ];
    return { screen: SCREEN_PLAY, best: 2 };
  }

  // 'dawn': the morning after the third night — the victory panel over a quiet,
  // sunlit vale, the fire still burning, a wolf slipping away into the trees.
  state.time = CYCLE * 3 + 1;
  state.day = 4;
  player.hp = 76;
  player.hunger = 63;
  state.inv = { wood: 8, stone: 5, berry: 6, cooked: 2 };
  state.score = 342;
  state.kills = 4;
  state.gathered = 19;
  state.built = 5;
  state.cookedCount = 6;
  state.buildings = [
    { kind: 'fire', ...placeNear(state, 150, 90), fuel: 40, flicker: 0.6 },
    { kind: 'spike', ...placeNear(state, -170, 120), fuel: 0, flicker: 0 },
  ];
  state.wolves = [{
    x: player.x + 460, y: player.y - 200, hp: 60, attackTimer: 0,
    state: 'stalk', stalkTimer: 2, walkPhase: 1, hitFlash: 0,
  }];
  state.won = true;
  return { screen: SCREEN_OVER, best: 3 };
}
