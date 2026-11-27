// Shared constants for Turkey Run: Thanksgiving Escape.
// One screen is 1280x720 logical pixels; the canvas scales to the browser window.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 600;
export const STEP = 1 / 60;

export const BEST_KEY = 'turkey-run-best';

// The turkey's home lane: it may shuffle between these x positions.
export const LANE_MIN_X = 120;
export const LANE_MAX_X = 560;
export const TURKEY_HOME_X = 300;

// How far the turkey must run to escape out the kitchen window.
export const ESCAPE_DISTANCE_M = 1000;
// The farmyard gives way to the kitchen at this distance.
export const KITCHEN_DISTANCE_M = 400;

export const START_LIVES = 3;
export const START_GAP = 300;
export const MAX_GAP = 340;
export const CORNER_GAP = 110;
export const CAUGHT_GAP = 34;

export const TURKEY_WIDTH = 66;
export const TURKEY_HEIGHT = 74;
export const GRAVITY = 2100;
export const JUMP_SPEED = 860;
export const MOVE_SPEED = 340;
export const SLIDE_SECONDS = 0.8;
export const HIDE_SECONDS = 2.6;
export const HIDE_COOLDOWN_SECONDS = 6;
export const STUMBLE_SECONDS = 0.7;
export const INVULNERABLE_SECONDS = 1.4;

// One metre is this many scrolled pixels.
export const PX_PER_METRE = 50;

// Autumn palette: farmyard golds, kitchen creams, Thanksgiving reds.
export const PALETTE = {
  skyTop: '#f7c873',
  skyBottom: '#fbe3a7',
  sun: '#ffdf6b',
  hillFar: '#d9a441',
  hillNear: '#b97f2e',
  ground: '#a06a28',
  groundTop: '#c98f3d',
  fence: '#7a4a21',
  barn: '#a63d2a',
  barnRoof: '#7e2c1e',
  hay: '#e8b64c',
  hayDark: '#c98f2e',
  pumpkin: '#e2701d',
  pumpkinDark: '#b6530f',
  corn: '#ffd94a',
  cornHusk: '#7fae4c',
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b4420',
  turkeyWing: '#a9743a',
  turkeyTail: '#5e3a1a',
  turkeyHead: '#c97b4a',
  turkeyWattle: '#d43d2a',
  turkeyBeak: '#f2a541',
  turkeyLeg: '#e2701d',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3d5a80',
  farmerHat: '#8a5a2b',
  farmerSkin: '#e8b88a',
  farmerBeard: '#e8e0d0',
  farmerPants: '#2e4057',
  kitchenWall: '#f3e2c7',
  kitchenTile: '#e8d3ae',
  kitchenFloor: '#c9a06a',
  oven: '#5b6770',
  ovenDark: '#39424a',
  ovenFire: '#ff7a1a',
  ovenFlame: '#ffc93d',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#4a2c14',
  pot: '#7a7f85',
  danger: '#c0392b',
  cream: '#fff6e0',
  ink: '#3a2410',
};

export const ZONE_FARM = 0;
export const ZONE_KITCHEN = 1;
