// Emberfall Vale: tuning and palette. One file, one job: every number the game
// balances on lives here, so the world, the renderer and the HUD all agree.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1600 };
export const STEP = 1 / 60; // fixed simulation step, seconds

// One full day lasts 120 seconds: 70 of daylight, 20 of dusk, 30 of night.
export const CYCLE = 120;
export const DAY_END = 70;
export const DUSK_END = 90;

export const PLAYER = { radius: 18, speed: 235, reach: 110, swingRange: 95, swingDamage: 30 };
export const WOLF = { radius: 20, speed: 175, nightSpeed: 205, damage: 9, hp: 60, attackCooldown: 1.1 };
export const FIRE_LIGHT = 190;
export const TORCH_LIGHT = 130;

// What each build costs, in inventory units.
export const COSTS = {
  campfire: { wood: 3, stone: 2 },
  spike: { wood: 2 },
};
export const FIRE_FUEL = 100; // seconds a campfire burns before it goes out
export const SPIKE_DAMAGE = 22;

export const HUNGER_DRAIN = 0.85; // hunger points lost per second
export const STARVE_DAMAGE = 2.5; // hp lost per second while hunger is empty
export const REGEN_RATE = 1.6; // hp regained per second while well fed
export const BERRY_FOOD = 22;
export const ROAST_FOOD = 45;
export const ROAST_HEAL = 6;
export const DAYS_TO_WIN = 3;

export const FONT = '"Trebuchet MS", Verdana, sans-serif';
export const TITLE_FONT = 'Georgia, "Times New Roman", serif';

export const PALETTE = {
  backdrop: '#0d1a12',
  grass: '#4a7c3a',
  grassDark: '#3d6b31',
  grassLight: '#5d9048',
  dirt: '#7a5c38',
  dirtDark: '#6b4f30',
  treeTrunk: '#5d4126',
  treeLeaf: '#2e6b2a',
  treeLeafLight: '#3f8a35',
  treeLeafDark: '#245723',
  rock: '#8d8d94',
  rockDark: '#6f6f77',
  berryBush: '#2f6b2e',
  berry: '#d93a4e',
  flower: '#e8b64c',
  water: '#3f7fa8',
  playerCloak: '#c96a2e',
  playerCloakDark: '#a85420',
  playerHood: '#8a4a1d',
  playerSkin: '#f0c8a0',
  wolf: '#7d7d88',
  wolfDark: '#5c5c66',
  wolfEye: '#ff5a3c',
  fireCore: '#ffd23e',
  fireMid: '#ff8c2e',
  fireEdge: '#e84c1e',
  spike: '#b09a7a',
  text: '#f5eeda',
  muted: '#cfc4a8',
  panel: 'rgba(20, 26, 18, 0.92)',
  panelEdge: '#e8b64c',
  hpBar: '#d93a3a',
  hpBarBack: '#3a1a1a',
  hungerBar: '#e8912e',
  hungerBarBack: '#3a2a12',
  slot: 'rgba(16, 22, 14, 0.85)',
  slotEdge: '#8a7a55',
  night: 'rgba(8, 14, 42, 0.55)',
  dawnTint: 'rgba(255, 150, 60, 0.10)',
  rain: 'rgba(180, 200, 230, 0.5)',
};
