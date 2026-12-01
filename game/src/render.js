// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 view follows the player across the vale, the light fades from noon sun
// to night dark, and campfires and the torch punch warm holes in the dark. The
// HUD is drawn in the same hand-painted style as the world.
import {
  BERRY_FOOD, CYCLE, COSTS, DAYS_TO_WIN, DAY_END, DUSK_END, FIRE_LIGHT, FONT,
  PALETTE, PLAYER, TITLE_FONT, TORCH_LIGHT, VIEW, WOLF, WORLD,
} from './config.js';
import { BUILD_FIRE, BUILD_SPIKE, NODE_BUSH, NODE_ROCK, NODE_TREE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const camera = { x: 0, y: 0 };
  const fonts = new Map();
  const flowers = [];
  const tufts = [];
  const stars = [];
  // Decorative scatter, fixed for the life of the page.
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 90; i += 1) {
    flowers.push({ x: rand() * WORLD.width, y: rand() * WORLD.height, c: rand() < 0.6 ? '#e8b64c' : '#e87ab0' });
  }
  for (let i = 0; i < 220; i += 1) {
    tufts.push({ x: rand() * WORLD.width, y: rand() * WORLD.height, s: 0.7 + rand() * 0.7 });
  }
  for (let i = 0; i < 120; i += 1) {
    stars.push({ x: rand() * VIEW.width, y: rand() * VIEW.height * 0.6, r: 0.6 + rand() * 1.4, tw: rand() * 6 });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
  }

  function text(value, x, y, size, color, align, font) {
    const key = `${size}:${font || FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function bar(x, y, width, height, fraction, fill, back) {
    context.fillStyle = back;
    context.fillRect(x, y, width, height);
    context.fillStyle = fill;
    context.fillRect(x + 2, y + 2, Math.max(0, (width - 4) * clamp(fraction, 0, 1)), height - 4);
    context.strokeStyle = 'rgba(0,0,0,0.45)';
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function drawGround(state, time) {
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 0, WORLD.width, WORLD.height);
    // Mown patches and dirt clearings break up the green.
    context.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 26; i += 1) {
      const x = ((i * 613) % WORLD.width) + 40;
      const y = ((i * 911) % WORLD.height) + 30;
      context.beginPath();
      context.ellipse(x, y, 120 + (i % 5) * 22, 70 + (i % 3) * 18, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.dirt;
    context.beginPath();
    context.ellipse(WORLD.width / 2, WORLD.height / 2, 150, 105, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.dirtDark;
    context.beginPath();
    context.ellipse(WORLD.width / 2, WORLD.height / 2, 110, 72, 0, 0, Math.PI * 2);
    context.fill();
    // A pond in the north-west corner.
    context.fillStyle = PALETTE.water;
    context.beginPath();
    context.ellipse(330, 260, 150, 95, 0.3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.18)';
    context.beginPath();
    context.ellipse(310, 245, 90, 40, 0.3, 0, Math.PI * 2);
    context.fill();
    // Grass tufts and wildflowers, only where the camera can see them.
    const view = {
      x0: camera.x - 60, y0: camera.y - 60,
      x1: camera.x + VIEW.width + 60, y1: camera.y + VIEW.height + 60,
    };
    context.strokeStyle = PALETTE.grassLight;
    context.lineWidth = 2;
    for (const tuft of tufts) {
      if (tuft.x < view.x0 || tuft.x > view.x1 || tuft.y < view.y0 || tuft.y > view.y1) continue;
      context.beginPath();
      context.moveTo(tuft.x - 5 * tuft.s, tuft.y);
      context.lineTo(tuft.x - 7 * tuft.s, tuft.y - 10 * tuft.s);
      context.moveTo(tuft.x, tuft.y);
      context.lineTo(tuft.x, tuft.y - 12 * tuft.s);
      context.moveTo(tuft.x + 5 * tuft.s, tuft.y);
      context.lineTo(tuft.x + 7 * tuft.s, tuft.y - 10 * tuft.s);
      context.stroke();
    }
    for (const flower of flowers) {
      if (flower.x < view.x0 || flower.x > view.x1 || flower.y < view.y0 || flower.y > view.y1) continue;
      circle(flower.x, flower.y, 3.5, flower.c);
      circle(flower.x, flower.y, 1.5, '#fff7d6');
    }
    // The vale's edge: dark trees ring the world.
    context.fillStyle = PALETTE.treeLeafDark;
    for (let x = 0; x < WORLD.width; x += 90) {
      circle(x + 30, 34, 46, PALETTE.treeLeafDark);
      circle(x + 30, WORLD.height - 34, 46, PALETTE.treeLeafDark);
    }
    for (let y = 0; y < WORLD.height; y += 90) {
      circle(34, y + 30, 46, PALETTE.treeLeafDark);
      circle(WORLD.width - 34, y + 30, 46, PALETTE.treeLeafDark);
    }
    void time;
  }

  function drawNode(node, time) {
    const sway = Math.sin(time * 0.7 + node.sway) * 2;
    if (node.kind === NODE_TREE) {
      context.fillStyle = PALETTE.treeTrunk;
      context.fillRect(node.x - 7, node.y - 26, 14, 34);
      context.fillStyle = node.shade > 1 ? PALETTE.treeLeafLight : PALETTE.treeLeaf;
      circle(node.x + sway, node.y - 52, 34, context.fillStyle);
      circle(node.x - 20 + sway, node.y - 34, 24, PALETTE.treeLeaf);
      circle(node.x + 20 + sway, node.y - 34, 24, PALETTE.treeLeafDark);
      // Hits left show as pale chop marks on the trunk.
      context.fillStyle = '#e8d8b0';
      for (let i = 0; i < node.maxHits - node.hitsLeft; i += 1) {
        context.fillRect(node.x - 5 + i * 4, node.y - 20, 3, 8);
      }
    } else if (node.kind === NODE_ROCK) {
      context.fillStyle = PALETTE.rockDark;
      context.beginPath();
      context.moveTo(node.x - 30, node.y + 8);
      context.lineTo(node.x - 18, node.y - 22);
      context.lineTo(node.x + 8, node.y - 28);
      context.lineTo(node.x + 30, node.y + 2);
      context.lineTo(node.x + 20, node.y + 10);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.rock;
      context.beginPath();
      context.moveTo(node.x - 24, node.y + 4);
      context.lineTo(node.x - 14, node.y - 18);
      context.lineTo(node.x + 6, node.y - 22);
      context.lineTo(node.x + 22, node.y + 0);
      context.closePath();
      context.fill();
      context.fillStyle = '#cfcfd6';
      context.fillRect(node.x - 12, node.y - 16, 8, 4);
    } else {
      context.fillStyle = PALETTE.berryBush;
      circle(node.x - 14, node.y - 6, 18, PALETTE.berryBush);
      circle(node.x + 14, node.y - 6, 18, PALETTE.berryBush);
      circle(node.x, node.y - 18, 20, PALETTE.berryBush);
      const berries = node.hitsLeft * 2;
      for (let i = 0; i < berries; i += 1) {
        const angle = (i / Math.max(1, berries)) * Math.PI * 2;
        circle(node.x + Math.cos(angle) * 16, node.y - 10 + Math.sin(angle) * 10, 4, PALETTE.berry);
      }
    }
  }

  function drawFire(build, time) {
    const flicker = Math.sin(build.flicker) * 4;
    context.fillStyle = PALETTE.rockDark;
    circle(build.x - 16, build.y + 6, 9, PALETTE.rockDark);
    circle(build.x + 16, build.y + 6, 9, PALETTE.rockDark);
    circle(build.x, build.y + 12, 9, PALETTE.rockDark);
    context.fillStyle = '#7a5c38';
    context.fillRect(build.x - 20, build.y + 2, 40, 5);
    const flame = 26 + flicker + Math.sin(time * 11) * 3;
    context.fillStyle = PALETTE.fireEdge;
    context.beginPath();
    context.moveTo(build.x - 14, build.y + 4);
    context.quadraticCurveTo(build.x - 10, build.y - flame, build.x, build.y - flame - 8);
    context.quadraticCurveTo(build.x + 10, build.y - flame, build.x + 14, build.y + 4);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.fireMid;
    context.beginPath();
    context.moveTo(build.x - 9, build.y + 4);
    context.quadraticCurveTo(build.x - 6, build.y - flame * 0.65, build.x, build.y - flame * 0.75);
    context.quadraticCurveTo(build.x + 6, build.y - flame * 0.65, build.x + 9, build.y + 4);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.fireCore;
    circle(build.x, build.y - 4, 6 + flicker * 0.3, PALETTE.fireCore);
  }

  function drawSpike(build) {
    context.fillStyle = PALETTE.spike;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.moveTo(build.x + i * 14 - 6, build.y + 10);
      context.lineTo(build.x + i * 14, build.y - 16);
      context.lineTo(build.x + i * 14 + 6, build.y + 10);
      context.closePath();
      context.fill();
    }
    context.fillStyle = '#6b4f30';
    context.fillRect(build.x - 22, build.y + 8, 44, 5);
  }

  function drawWolf(wolf, time) {
    const bob = Math.sin(wolf.walkPhase) * 2;
    const facing = wolf.x < 0 ? 1 : 1;
    void facing;
    const flash = wolf.hitFlash > 0;
    const body = flash ? '#c9c9d4' : PALETTE.wolf;
    const dark = flash ? '#e8e8f0' : PALETTE.wolfDark;
    // Tail, body, head, ears, legs — a grey shape the eye reads as a wolf at once.
    context.fillStyle = dark;
    context.beginPath();
    context.moveTo(wolf.x - 26, wolf.y - 4 + bob);
    context.quadraticCurveTo(wolf.x - 44, wolf.y - 16 + bob, wolf.x - 40, wolf.y - 2 + bob);
    context.closePath();
    context.fill();
    context.fillStyle = body;
    context.beginPath();
    context.ellipse(wolf.x, wolf.y, 26, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = body;
    circle(wolf.x + 24, wolf.y - 8 + bob, 13, body);
    context.fillStyle = dark;
    context.beginPath();
    context.moveTo(wolf.x + 16, wolf.y - 18 + bob);
    context.lineTo(wolf.x + 20, wolf.y - 30 + bob);
    context.lineTo(wolf.x + 26, wolf.y - 18 + bob);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(wolf.x + 28, wolf.y - 18 + bob);
    context.lineTo(wolf.x + 32, wolf.y - 30 + bob);
    context.lineTo(wolf.x + 36, wolf.y - 18 + bob);
    context.closePath();
    context.fill();
    // Snout and glowing eyes.
    context.fillStyle = dark;
    context.beginPath();
    context.moveTo(wolf.x + 32, wolf.y - 12 + bob);
    context.lineTo(wolf.x + 44, wolf.y - 6 + bob);
    context.lineTo(wolf.x + 32, wolf.y - 2 + bob);
    context.closePath();
    context.fill();
    circle(wolf.x + 28, wolf.y - 12 + bob, 2.6, PALETTE.wolfEye);
    circle(wolf.x + 34, wolf.y - 11 + bob, 2.2, PALETTE.wolfEye);
    // Legs, mid-stride.
    context.strokeStyle = dark;
    context.lineWidth = 4;
    const step = Math.sin(wolf.walkPhase) * 6;
    context.beginPath();
    context.moveTo(wolf.x - 16, wolf.y + 10);
    context.lineTo(wolf.x - 16 + step, wolf.y + 20);
    context.moveTo(wolf.x - 4, wolf.y + 12);
    context.lineTo(wolf.x - 4 - step, wolf.y + 20);
    context.moveTo(wolf.x + 10, wolf.y + 12);
    context.lineTo(wolf.x + 10 + step, wolf.y + 20);
    context.moveTo(wolf.x + 20, wolf.y + 10);
    context.lineTo(wolf.x + 20 - step, wolf.y + 20);
    context.stroke();
    // Health pips over a hurt wolf.
    if (wolf.hp < WOLF.hp) {
      bar(wolf.x - 22, wolf.y - 42, 44, 6, wolf.hp / WOLF.hp, '#d93a3a', 'rgba(0,0,0,0.5)');
    }
    void time;
  }

  function drawPlayer(player, time) {
    const blink = player.invulnerable > 0 && Math.floor(time * 10) % 2 === 0;
    if (blink) context.globalAlpha = 0.35;
    const bob = player.moving ? Math.sin(player.walkPhase) * 3 : Math.sin(time * 2) * 1.2;
    const x = player.x;
    const y = player.y + bob * 0.3;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.3)';
    context.beginPath();
    context.ellipse(x, player.y + 20, 18, 6, 0, 0, Math.PI * 2);
    context.fill();
    // Cloak, hood, face, satchel — Wren the forager.
    context.fillStyle = PALETTE.playerCloak;
    context.beginPath();
    context.moveTo(x - 16, y + 18);
    context.quadraticCurveTo(x - 18, y - 6, x, y - 12);
    context.quadraticCurveTo(x + 18, y - 6, x + 16, y + 18);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.playerCloakDark;
    context.fillRect(x - 16, y + 12, 32, 6);
    context.fillStyle = PALETTE.playerHood;
    circle(x, y - 16, 12, PALETTE.playerHood);
    context.fillStyle = PALETTE.playerSkin;
    circle(x + player.facing * 3, y - 14, 7, PALETTE.playerSkin);
    context.fillStyle = '#3a2a1a';
    circle(x + player.facing * 5, y - 16, 1.6, '#3a2a1a');
    // Satchel and hatchet.
    context.fillStyle = '#6b4f30';
    context.fillRect(x - player.facing * 16, y - 2, 9, 12);
    if (player.swing > 0) {
      const angle = player.swingAngle;
      const hx = x + Math.cos(angle) * 30;
      const hy = y + Math.sin(angle) * 30;
      context.strokeStyle = '#8d8d94';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(x + Math.cos(angle) * 14, y + Math.sin(angle) * 14);
      context.lineTo(hx, hy);
      context.stroke();
      context.fillStyle = '#cfcfd6';
      context.beginPath();
      context.arc(hx, hy, 7, angle - 1.1, angle + 1.1);
      context.lineTo(hx, hy);
      context.fill();
    }
    // Torch flame when lit.
    if (player.torch) {
      circle(x - player.facing * 14, y - 18, 6, PALETTE.fireMid);
      circle(x - player.facing * 14, y - 18, 3, PALETTE.fireCore);
    }
    context.globalAlpha = 1;
    // Gathering progress ring over the player.
    if (player.gatheringProgress !== undefined && player.gatheringProgress > 0) {
      context.strokeStyle = '#e8b64c';
      context.lineWidth = 4;
      context.beginPath();
      context.arc(x, y - 34, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.gatheringProgress);
      context.stroke();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      context.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      circle(p.x, p.y, p.size, p.color);
    }
    context.globalAlpha = 1;
    for (const f of state.floats) {
      context.globalAlpha = clamp(f.life / 1.4, 0, 1);
      text(f.text, f.x, f.y, 17, f.color, 'center');
    }
    context.globalAlpha = 1;
  }

  function daylight(time) {
    const t = time % CYCLE;
    if (t < DAY_END - 10) return 1;
    if (t < DAY_END) return 1 - (t - (DAY_END - 10)) / 10 * 0.55;
    if (t < DUSK_END) return 0.45 - (t - DAY_END) / (DUSK_END - DAY_END) * 0.3;
    return 0.15;
  }

  function phaseName(time) {
    const t = time % CYCLE;
    if (t < DAY_END) return 'Day';
    if (t < DUSK_END) return 'Dusk';
    return 'Night';
  }

  function drawNightOverlay(state, time) {
    const light = daylight(time);
    const dark = 1 - light;
    if (dark <= 0.02) return;
    context.save();
    context.fillStyle = `rgba(8, 14, 42, ${0.62 * dark})`;
    context.fillRect(camera.x, camera.y, VIEW.width, VIEW.height);
    // Warm pools of light, punched through the dark with 'lighter'.
    context.globalCompositeOperation = 'lighter';
    const lights = [];
    for (const build of state.buildings) {
      if (build.kind === BUILD_FIRE) lights.push({ x: build.x, y: build.y - 8, r: FIRE_LIGHT * (0.9 + Math.sin(build.flicker) * 0.06) });
    }
    lights.push({ x: state.player.x, y: state.player.y, r: state.player.torch ? TORCH_LIGHT : 70 });
    for (const l of lights) {
      const gradient = context.createRadialGradient(l.x, l.y, 8, l.x, l.y, l.r);
      gradient.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
      gradient.addColorStop(0.6, 'rgba(255, 140, 50, 0.18)');
      gradient.addColorStop(1, 'rgba(255, 120, 40, 0)');
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
    // Stars and fireflies only show after dark, in screen space.
    if (dark > 0.4) {
      context.save();
      context.setTransform(1, 0, 0, 1, 0, 0);
      for (const star of stars) {
        const alpha = 0.3 + 0.7 * Math.abs(Math.sin(time * 0.8 + star.tw));
        context.globalAlpha = alpha * dark;
        circle(star.x, star.y, star.r, '#fff7d6');
      }
      context.globalAlpha = 1;
      context.restore();
    }
  }

  function drawRain(state) {
    if (state.rain < 0.05) return;
    context.save();
    context.strokeStyle = PALETTE.rain;
    context.globalAlpha = state.rain * 0.7;
    context.lineWidth = 1.5;
    for (let i = 0; i < 70; i += 1) {
      const x = camera.x + ((i * 173 + state.time * 420) % (VIEW.width + 40)) - 20;
      const y = camera.y + ((i * 97 + state.time * 640) % (VIEW.height + 40)) - 20;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x - 6, y + 16);
      context.stroke();
    }
    context.restore();
  }

  function drawHud(state, screen) {
    const player = state.player;
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    // Top-left: health and hunger with numbers.
    context.fillStyle = PALETTE.panel;
    context.fillRect(16, 14, 268, 74);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.strokeRect(16.5, 14.5, 268, 74);
    text('♥ HEALTH', 28, 38, 15, '#ff8a70', 'left');
    bar(110, 24, 158, 16, player.hp / 100, PALETTE.hpBar, PALETTE.hpBarBack);
    text(`${Math.ceil(player.hp)}`, 196, 38, 14, '#ffffff', 'center');
    text('HUNGER', 28, 66, 15, '#e8912e', 'left');
    bar(110, 52, 158, 16, player.hunger / 100, PALETTE.hungerBar, PALETTE.hungerBarBack);
    text(`${Math.ceil(player.hunger)}`, 196, 66, 14, '#ffffff', 'center');
    // Top-center: day dial and phase.
    const phase = phaseName(state.time);
    context.fillStyle = PALETTE.panel;
    context.fillRect(VIEW.width / 2 - 130, 14, 260, 44);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(VIEW.width / 2 - 129.5, 14.5, 260, 44);
    const icon = phase === 'Night' ? '☾' : phase === 'Dusk' ? '◐' : '☀';
    const shownDay = Math.min(state.day, DAYS_TO_WIN);
    text(`${icon}  Day ${shownDay} / ${DAYS_TO_WIN}  ·  ${phase}`, VIEW.width / 2, 43, 19, PALETTE.text, 'center');
    // Top-right: score and weather.
    context.fillStyle = PALETTE.panel;
    context.fillRect(VIEW.width - 224, 14, 208, 74);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(VIEW.width - 223.5, 14.5, 208, 74);
    text(`Score ${state.score}`, VIEW.width - 32, 40, 18, PALETTE.text, 'right');
    text(state.weather === 'rain' ? '🌧 Rain' : '☁ Clear', VIEW.width - 32, 66, 15, PALETTE.muted, 'right');
    // Bottom: the small inventory bar — wood, stone, berries, roast berries, torch.
    const slots = [
      { key: 'wood', label: '🪵 Wood', count: state.inv.wood, hotkey: '' },
      { key: 'stone', label: '🪶 Stone', count: state.inv.stone, hotkey: '' },
      { key: 'berry', label: '🫐 Berries', count: state.inv.berry, hotkey: 'Q eat' },
      { key: 'cooked', label: '🍖 Roast', count: state.inv.cooked, hotkey: 'Q eat' },
      { key: 'torch', label: '🔥 Torch', count: player.torch ? 1 : 0, hotkey: '' },
    ];
    const slotWidth = 118;
    const barWidth = slots.length * slotWidth + 16;
    const barX = (VIEW.width - barWidth) / 2;
    const barY = VIEW.height - 72;
    context.fillStyle = PALETTE.slot;
    context.fillRect(barX, barY, barWidth, 50);
    context.strokeStyle = PALETTE.slotEdge;
    context.strokeRect(barX + 0.5, barY + 0.5, barWidth - 1, 50);
    slots.forEach((slot, i) => {
      const x = barX + 8 + i * slotWidth;
      text(slot.label, x + 6, barY + 22, 15, PALETTE.text, 'left');
      text(`× ${slot.count}`, x + slotWidth - 12, barY + 22, 17, '#ffffff', 'right');
      if (slot.hotkey) text(slot.hotkey, x + 6, barY + 42, 11, PALETTE.muted, 'left');
      if (i < slots.length - 1) {
        context.strokeStyle = 'rgba(138,122,85,0.5)';
        context.beginPath();
        context.moveTo(x + slotWidth - 2, barY + 8);
        context.lineTo(x + slotWidth - 2, barY + 42);
        context.stroke();
      }
    });
    // Build hints, bottom-left.
    text('1 Campfire (3🪵+2🪶)   2 Spike trap (2🪵)   C Cook by fire   F Feed fire   E Gather   Click: chop / fight', 16, VIEW.height - 8, 14, PALETTE.muted, 'left');
    // Toasts, top-center under the day dial.
    state.toasts.forEach((toast, i) => {
      context.globalAlpha = clamp(toast.life, 0, 1);
      context.fillStyle = 'rgba(20, 26, 18, 0.85)';
      const width = context.measureText(toast.text).width + 28;
      void width;
      text(toast.text, VIEW.width / 2, 92 + i * 26, 16, '#ffe9a8', 'center');
    });
    context.globalAlpha = 1;
    // Wolf warning when the pack is close.
    const nearWolf = state.wolves.some((w) => Math.hypot(w.x - player.x, w.y - player.y) < 320);
    if (nearWolf && screen === SCREEN_PLAY) {
      text('⚠ WOLVES NEARBY — stay by the fire!', VIEW.width / 2, 128, 18, '#ff8a70', 'center');
    }
    context.restore();
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 32;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, width - 2, height - 2);
    text(title, VIEW.width / 2, y + 66, 44, PALETTE.text, 'center', TITLE_FONT);
    lines.forEach((line, i) => {
      text(line, VIEW.width / 2, y + 112 + i * 32, 19, PALETTE.muted, 'center');
    });
    text(prompt, VIEW.width / 2, y + height - 28, 20, '#e8b64c', 'center');
  }

  /** Paint one frame: the vale, then the HUD, then a panel for the screen. */
  function draw(state, screen, best) {
    const time = state.time;
    camera.x = clamp(state.player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
    camera.y = clamp(state.player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height);
    const ratio = window.devicePixelRatio || 1;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    context.save();
    context.translate(-camera.x, -camera.y);
    drawGround(state, time);
    const drawables = [];
    for (const node of state.nodes) drawables.push({ y: node.y, fn: () => drawNode(node, time) });
    for (const build of state.buildings) {
      drawables.push({ y: build.y, fn: () => (build.kind === BUILD_FIRE ? drawFire(build, time) : drawSpike(build)) });
    }
    for (const wolf of state.wolves) drawables.push({ y: wolf.y, fn: () => drawWolf(wolf, time) });
    drawables.push({ y: state.player.y, fn: () => drawPlayer({ ...state.player, gatheringProgress: state.gather ? state.gather.progress / 0.9 : 0 }, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    drawParticles(state);
    drawNightOverlay(state, time);
    drawRain(state);
    context.restore();
    // Dawn warms the whole view for a moment.
    const t = time % CYCLE;
    if (t < 4) {
      context.fillStyle = `rgba(255, 150, 60, ${0.10 * (1 - t / 4)})`;
      context.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('Emberfall Vale', [
        'A forager, a clearing, three nights to live through.',
        'Gather wood, stone and berries. Build a campfire before dark.',
        'Wolves hunt at night — firelight holds them back, spikes wound them.',
        `Best so far: ${best} dawn${best === 1 ? '' : 's'} survived.`,
        '',
        'Move: WASD / arrows · Gather: E or click · Fight: click a wolf',
        'Build: 1 campfire · 2 spike trap · Cook: C · Eat: Q · Pause: P',
      ], 'Press Space or click to begin', '#e8b64c');
      return;
    }
    drawHud(state, screen);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The vale waits for you.', 'The wolves, less patiently.'], 'Press P to keep surviving');
    } else if (screen === SCREEN_OVER) {
      if (state.won) {
        drawPanel('Dawn Breaks — You Lived', [
          `Three nights in Emberfall Vale, and you saw every dawn.`,
          `Score ${state.score} · ${state.kills} wolves driven off · ${state.gathered} harvests · ${state.built} things built.`,
          'The vale keeps its berries for those who return.',
        ], 'Press Space to play again');
      } else {
        drawPanel('The Vale Claims You', [
          `You fell on day ${state.day}, ${phaseName(state.time).toLowerCase()} closing in.`,
          `Score ${state.score} · ${state.kills} wolves driven off · ${state.gathered} harvests · ${state.built} things built.`,
          'Gather more, build sooner, and keep the fire fed.',
        ], 'Press Space to try again', '#d93a3a');
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
