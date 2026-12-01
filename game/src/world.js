// Emberfall Vale: the rules and the state, with no drawing and no browser in it.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound. The vale is a
// 2400x1600 clearing: trees give wood, rocks give stone, berry bushes give food.
// Campfires light the night and keep wolves back, spike traps wound them, and a
// forager who lives through three nights wins.
import {
  BERRY_FOOD, COSTS, CYCLE, DAYS_TO_WIN, DAY_END, DUSK_END, FIRE_FUEL, FIRE_LIGHT,
  HUNGER_DRAIN, PLAYER, REGEN_RATE, ROAST_FOOD, ROAST_HEAL, SPIKE_DAMAGE,
  STARVE_DAMAGE, WOLF, WORLD,
} from './config.js';

export const NODE_TREE = 'tree';
export const NODE_ROCK = 'rock';
export const NODE_BUSH = 'bush';
export const BUILD_FIRE = 'fire';
export const BUILD_SPIKE = 'spike';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WON = 4;
export const EVENT_PICKUP = 8;
export const EVENT_WOLF_DOWN = 16;

const NODE_YIELD = { tree: { wood: 3 }, rock: { stone: 2 }, bush: { berry: 3 } };
const NODE_HITS = { tree: 3, rock: 3, bush: 2 };
const NODE_RADIUS = { tree: 30, rock: 28, bush: 26 };

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function nearFire(state, x, y, margin) {
  for (const build of state.buildings) {
    if (build.kind === BUILD_FIRE && distance(build, { x, y }) < FIRE_LIGHT + margin) return build;
  }
  return null;
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      time: 8, // start mid-morning of day one
      day: 1,
      weather: 'clear',
      weatherTimer: 40,
      rain: 0,
      player: {
        x: WORLD.width / 2, y: WORLD.height / 2, hp: 100, hunger: 100,
        facing: 1, moving: false, swing: 0, swingAngle: 0, invulnerable: 0,
        torch: false, walkPhase: 0,
      },
      inv: { wood: 0, stone: 0, berry: 2, cooked: 0 },
      nodes: [],
      buildings: [],
      wolves: [],
      particles: [],
      floats: [],
      toasts: [],
      gather: null, // { node, progress } while the player works a node
      score: 0,
      kills: 0,
      gathered: 0,
      built: 0,
      cookedCount: 0,
      over: false,
      won: false,
      nightSpawned: 0,
    };
  }

  function scatterNodes() {
    const placed = [];
    const kinds = [];
    for (let i = 0; i < 16; i += 1) kinds.push(NODE_TREE);
    for (let i = 0; i < 10; i += 1) kinds.push(NODE_ROCK);
    for (let i = 0; i < 12; i += 1) kinds.push(NODE_BUSH);
    for (const kind of kinds) {
      let x = 0;
      let y = 0;
      let ok = false;
      for (let tries = 0; tries < 24 && !ok; tries += 1) {
        x = random.range(120, WORLD.width - 120);
        y = random.range(120, WORLD.height - 120);
        ok = Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) > 160
          && placed.every((p) => Math.hypot(p.x - x, p.y - y) > 130);
      }
      const node = {
        kind, x, y, hitsLeft: NODE_HITS[kind], maxHits: NODE_HITS[kind],
        sway: random.range(0, Math.PI * 2), shade: random.range(0.85, 1.15),
      };
      placed.push(node);
      state.nodes.push(node);
    }
  }

  function respawnNode(kind) {
    let x = random.range(120, WORLD.width - 120);
    let y = random.range(120, WORLD.height - 120);
    for (let tries = 0; tries < 12; tries += 1) {
      const candidate = { x: random.range(120, WORLD.width - 120), y: random.range(120, WORLD.height - 120) };
      if (state.nodes.every((n) => Math.hypot(n.x - candidate.x, n.y - candidate.y) > 150)) {
        x = candidate.x;
        y = candidate.y;
        break;
      }
    }
    state.nodes.push({
      kind, x, y, hitsLeft: NODE_HITS[kind], maxHits: NODE_HITS[kind],
      sway: random.range(0, Math.PI * 2), shade: random.range(0.85, 1.15),
    });
  }

  function toast(text) {
    state.toasts.push({ text, life: 3.2 });
    if (state.toasts.length > 3) state.toasts.shift();
  }

  function floatText(x, y, text, color) {
    state.floats.push({ x, y, text, color: color || '#f5eeda', life: 1.4 });
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(30, 130);
      state.particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
        life: random.range(0.4, 0.9), maxLife: 0.9, color, size: random.range(2, 5),
      });
    }
  }

  function phaseOf(time) {
    const t = time % CYCLE;
    if (t < DAY_END) return 'day';
    if (t < DUSK_END) return 'dusk';
    return 'night';
  }

  function payCost(cost) {
    for (const [key, amount] of Object.entries(cost)) {
      if (state.inv[key] < amount) return false;
    }
    for (const [key, amount] of Object.entries(cost)) state.inv[key] -= amount;
    return true;
  }

  function tryBuild(kind, x, y) {
    const cost = COSTS[kind === BUILD_FIRE ? 'campfire' : 'spike'];
    if (!payCost(cost)) {
      toast(kind === BUILD_FIRE ? 'Need 3 wood + 2 stone for a campfire' : 'Need 2 wood for a spike trap');
      return false;
    }
    const px = clamp(x, 90, WORLD.width - 90);
    const py = clamp(y, 90, WORLD.height - 90);
    state.buildings.push({ kind, x: px, y: py, fuel: kind === BUILD_FIRE ? FIRE_FUEL : 0, flicker: random.range(0, 10) });
    state.built += 1;
    state.score += 15;
    burst(px, py, '#ffd23e', 14);
    toast(kind === BUILD_FIRE ? 'Campfire built — its light holds the wolves back' : 'Spike trap set — wolves that touch it bleed');
    return true;
  }

  function eatBerry() {
    if (state.inv.berry <= 0) {
      toast('No berries — pick a berry bush (E near one)');
      return false;
    }
    state.inv.berry -= 1;
    state.player.hunger = clamp(state.player.hunger + BERRY_FOOD, 0, 100);
    floatText(state.player.x, state.player.y - 34, `+${BERRY_FOOD} hunger`, '#e8912e');
    return true;
  }

  function cookBerry() {
    const fire = nearFire(state, state.player.x, state.player.y, 30);
    if (!fire) {
      toast('Stand by a campfire to cook (C)');
      return false;
    }
    if (state.inv.berry <= 0) {
      toast('No berries to cook');
      return false;
    }
    state.inv.berry -= 1;
    state.inv.cooked += 1;
    state.cookedCount += 1;
    state.score += 5;
    burst(fire.x, fire.y - 10, '#ff8c2e', 10);
    toast('Roast berry ready — restores 45 hunger and 6 health');
    return true;
  }

  function eatCooked() {
    if (state.inv.cooked <= 0) return eatBerry();
    state.inv.cooked -= 1;
    state.player.hunger = clamp(state.player.hunger + ROAST_FOOD, 0, 100);
    state.player.hp = clamp(state.player.hp + ROAST_HEAL, 0, 100);
    floatText(state.player.x, state.player.y - 34, `+${ROAST_FOOD} hunger  +${ROAST_HEAL} health`, '#e8912e');
    return true;
  }

  function refuelFire() {
    const fire = nearFire(state, state.player.x, state.player.y, 30);
    if (!fire) {
      toast('No campfire nearby to feed (F)');
      return false;
    }
    if (state.inv.wood <= 0) {
      toast('No wood to feed the fire');
      return false;
    }
    state.inv.wood -= 1;
    fire.fuel = Math.min(FIRE_FUEL, fire.fuel + 45);
    toast('Fed the fire — it burns bright again');
    return true;
  }

  function swingAt(point) {
    const player = state.player;
    if (player.swing > 0) return;
    player.swing = 0.32;
    player.swingAngle = Math.atan2(point.y - player.y, point.x - player.x);
    let hitAnything = false;
    for (const wolf of state.wolves) {
      if (distance(wolf, player) < PLAYER.swingRange + WOLF.radius) {
        const angle = Math.atan2(wolf.y - player.y, wolf.x - player.x);
        let diff = Math.abs(angle - player.swingAngle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 1.2) {
          wolf.hp -= PLAYER.swingDamage;
          wolf.x += Math.cos(angle) * 26;
          wolf.y += Math.sin(angle) * 26;
          burst(wolf.x, wolf.y, '#ff5a3c', 8);
          floatText(wolf.x, wolf.y - 28, `-${PLAYER.swingDamage}`, '#ff8a70');
          hitAnything = true;
        }
      }
    }
    if (!hitAnything) {
      const node = nearestNode(point, PLAYER.reach + 40);
      if (node) startGather(node);
    }
  }

  function nearestNode(point, maxDistance) {
    let best = null;
    let bestDistance = maxDistance;
    for (const node of state.nodes) {
      const d = distance(node, point);
      if (d < bestDistance + NODE_RADIUS[node.kind] && d < bestDistance) {
        best = node;
        bestDistance = d;
      }
    }
    return best;
  }

  function startGather(node) {
    if (distance(node, state.player) > PLAYER.reach + NODE_RADIUS[node.kind]) {
      toast('Move closer to gather it');
      return;
    }
    state.gather = { node, progress: 0 };
  }

  function finishGather(node) {
    const yieldMap = NODE_YIELD[node.kind];
    for (const [key, amount] of Object.entries(yieldMap)) state.inv[key] += amount;
    state.gathered += 1;
    state.score += 4;
    burst(node.x, node.y - 10, '#e8b64c', 10);
    const label = node.kind === NODE_TREE ? `+${yieldMap.wood} wood`
      : node.kind === NODE_ROCK ? `+${yieldMap.stone} stone` : `+${yieldMap.berry} berries`;
    floatText(node.x, node.y - 40, label, '#e8b64c');
    node.hitsLeft -= 1;
    if (node.hitsLeft <= 0) {
      state.nodes.splice(state.nodes.indexOf(node), 1);
      respawnNode(node.kind);
      toast(node.kind === NODE_BUSH ? 'Bush picked clean — a new one grows elsewhere' : 'Node cleared — a new one grows elsewhere');
    }
  }

  function spawnWolf() {
    const angle = random.range(0, Math.PI * 2);
    const radius = random.range(520, 700);
    const x = clamp(state.player.x + Math.cos(angle) * radius, 80, WORLD.width - 80);
    const y = clamp(state.player.y + Math.sin(angle) * radius, 80, WORLD.height - 80);
    state.wolves.push({
      x, y, hp: WOLF.hp, attackTimer: 0, state: 'stalk', stalkTimer: random.range(1, 2.5),
      walkPhase: random.range(0, 6), hitFlash: 0,
    });
    state.nightSpawned += 1;
    toast('A wolf howls in the dark…');
  }

  function stepWolves(dt) {
    const player = state.player;
    const phase = phaseOf(state.time);
    const want = phase === 'night' ? Math.min(2 + state.day, 5) : (phase === 'dusk' ? 1 : 0);
    if (state.wolves.length < want && phase !== 'day') {
      if (state.nightSpawned < want * 2 || Math.random() < dt * 0.25) spawnWolf();
    }
    for (let i = state.wolves.length - 1; i >= 0; i -= 1) {
      const wolf = state.wolves[i];
      wolf.hitFlash = Math.max(0, wolf.hitFlash - dt);
      wolf.attackTimer = Math.max(0, wolf.attackTimer - dt);
      wolf.walkPhase += dt * 8;
      if (wolf.hp <= 0) {
        state.wolves.splice(i, 1);
        state.kills += 1;
        state.score += 25;
        burst(wolf.x, wolf.y, '#b9b9c4', 16);
        floatText(wolf.x, wolf.y - 30, 'Wolf driven off! +25', '#f5eeda');
        continue;
      }
      // A wolf will not step into a campfire's light.
      const fire = nearFire(state, wolf.x, wolf.y, 0);
      const toPlayer = distance(wolf, player);
      let speed = phase === 'night' ? WOLF.nightSpeed : WOLF.speed;
      if (state.rain > 0.4) speed *= 0.9;
      if (wolf.state === 'stalk') {
        wolf.stalkTimer -= dt;
        if (wolf.stalkTimer <= 0) wolf.state = 'hunt';
        const angle = Math.atan2(player.y - wolf.y, player.x - wolf.x);
        wolf.x += Math.cos(angle) * speed * 0.35 * dt;
        wolf.y += Math.sin(angle) * speed * 0.35 * dt;
      } else {
        const angle = Math.atan2(player.y - wolf.y, player.x - wolf.x);
        let nx = wolf.x + Math.cos(angle) * speed * dt;
        let ny = wolf.y + Math.sin(angle) * speed * dt;
        if (fire && distance({ x: nx, y: ny }, fire) < FIRE_LIGHT) {
          // Circle the firelight instead of crossing it.
          const around = Math.atan2(wolf.y - fire.y, wolf.x - fire.x) + dt * 0.9;
          nx = fire.x + Math.cos(around) * (FIRE_LIGHT + 12);
          ny = fire.y + Math.sin(around) * (FIRE_LIGHT + 12);
        }
        wolf.x = clamp(nx, 60, WORLD.width - 60);
        wolf.y = clamp(ny, 60, WORLD.height - 60);
        if (toPlayer < WOLF.radius + PLAYER.radius + 8) {
          if (wolf.attackTimer <= 0 && player.invulnerable <= 0) {
            wolf.attackTimer = WOLF.attackCooldown;
            player.hp -= WOLF.damage;
            player.invulnerable = 0.9;
            burst(player.x, player.y, '#ff5a3c', 10);
            floatText(player.x, player.y - 36, `-${WOLF.damage} HP`, '#ff8a70');
            if (player.hp <= 0) {
              player.hp = 0;
              state.over = true;
            }
          }
        }
      }
      // Spike traps wound wolves that step on them.
      for (const build of state.buildings) {
        if (build.kind === BUILD_SPIKE && distance(wolf, build) < 34) {
          wolf.hp -= SPIKE_DAMAGE * dt * 2;
          wolf.hitFlash = 0.2;
          if (wolf.hp <= 0) break;
        }
      }
    }
    if (phase === 'day') {
      // Daylight sends the pack back into the trees.
      for (const wolf of state.wolves) {
        const angle = Math.atan2(wolf.y - player.y, wolf.x - player.x);
        wolf.x += Math.cos(angle) * WOLF.speed * 0.7 * dt;
        wolf.y += Math.sin(angle) * WOLF.speed * 0.7 * dt;
      }
      state.wolves = state.wolves.filter((w) => distance(w, player) < 900);
      state.nightSpawned = 0;
    }
  }

  function step(dt, move, gatherHeld, paused) {
    if (state.over || state.won) return 0;
    let events = 0;
    const player = state.player;
    const beforeDay = state.day;

    state.time += dt;
    state.day = Math.floor(state.time / CYCLE) + 1;
    if (state.day > beforeDay) {
      state.score += 50;
      if (state.day > DAYS_TO_WIN) {
        state.won = true;
        return EVENT_WON;
      }
      toast(`Dawn of day ${state.day} — you survived the night! +50`);
      burst(player.x, player.y - 20, '#ffd23e', 18);
    }

    // Weather drifts: rain comes and goes in slow spells.
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weatherTimer = random.range(25, 60);
      state.weather = state.weather === 'clear' && random.next() < 0.4 ? 'rain' : 'clear';
      if (state.weather === 'rain') toast('Rain moves in — the fire burns lower');
    }
    state.rain += ((state.weather === 'rain' ? 1 : 0) - state.rain) * Math.min(1, dt * 0.5);

    // Hunger, starvation and recovery.
    player.hunger = Math.max(0, player.hunger - HUNGER_DRAIN * dt);
    if (player.hunger <= 0) {
      player.hp -= STARVE_DAMAGE * dt;
      if (player.hp <= 0) {
        player.hp = 0;
        state.over = true;
        return EVENT_OVER;
      }
    } else if (player.hunger > 55 && player.hp < 100) {
      player.hp = Math.min(100, player.hp + REGEN_RATE * dt);
    }

    // Movement.
    player.moving = move.x !== 0 || move.y !== 0;
    if (player.moving) {
      player.x = clamp(player.x + move.x * PLAYER.speed * dt, 60, WORLD.width - 60);
      player.y = clamp(player.y + move.y * PLAYER.speed * dt, 60, WORLD.height - 60);
      if (move.x !== 0) player.facing = move.x > 0 ? 1 : -1;
      player.walkPhase += dt * 10;
      if (state.gather) state.gather = null; // walking away breaks off gathering
    }
    player.swing = Math.max(0, player.swing - dt);
    player.invulnerable = Math.max(0, player.invulnerable - dt);

    // Gathering: hold E beside a node, or click one to start.
    if (gatherHeld && !state.gather) {
      const node = nearestNode(player, PLAYER.reach);
      if (node) state.gather = { node, progress: 0 };
    }
    if (state.gather) {
      const { node } = state.gather;
      if (distance(node, player) > PLAYER.reach + NODE_RADIUS[node.kind] + 20) {
        state.gather = null;
      } else {
        state.gather.progress += dt;
        if (Math.random() < dt * 6) {
          burst(node.x, node.y - 8, '#d8c690', 1);
        }
        if (state.gather.progress >= 0.9) {
          finishGather(node);
          state.gather = null;
          events |= EVENT_PICKUP;
        }
      }
    }

    // Campfires burn down; rain hurries them.
    for (let i = state.buildings.length - 1; i >= 0; i -= 1) {
      const build = state.buildings[i];
      if (build.kind === BUILD_FIRE) {
        build.fuel -= dt * (1 + state.rain * 0.8);
        build.flicker += dt * 9;
        if (build.fuel <= 0) {
          state.buildings.splice(i, 1);
          toast('A campfire burned out — build another before dark');
        }
      }
    }

    stepWolves(dt);

    // Particles and floating text fade.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.life -= dt;
      f.y -= 26 * dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
    for (let i = state.toasts.length - 1; i >= 0; i -= 1) {
      state.toasts[i].life -= dt;
      if (state.toasts[i].life <= 0) state.toasts.splice(i, 1);
    }

    if (state.over) events |= EVENT_OVER;
    if (state.won) events |= EVENT_WON;
    return events;
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    scatterNodes();
  }

  scatterNodes();

  return {
    state,
    step,
    reset,
    phaseOf,
    tryBuild,
    eatBerry,
    eatCooked,
    cookBerry,
    refuelFire,
    swingAt,
    startGather,
    nearestNode,
    toast,
  };
}
