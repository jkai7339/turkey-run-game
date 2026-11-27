// The screenshot scenes behind ?shot=start|play|end|chase. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the low obstacles, slide under the knife racks, shuffle away
// from falling knives, hide when the farmer is close), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { ACTION_HIDE, ACTION_JUMP, ACTION_SLIDE } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { worldMove, worldReset, worldStep } from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 70;
const END_LIMIT_SECONDS = 180;

/** The autopilot's answer for one step: an action bitmask and a sideways direction. */
function autopilot(world, turkey, farmer) {
  let actions = 0;
  let direction = 0;
  const turkeyRight = turkey.x + turkey.width;
  const turkeyCentre = turkey.x + turkey.width / 2;

  // Falling carving knife above: shuffle clear of its landing spot.
  for (const knife of world.falling) {
    if (knife.y > -30 && knife.stuck <= 0 && Math.abs(knife.x + 11 - turkeyCentre) < 70) {
      direction = knife.x + 11 < turkeyCentre ? 1 : -1;
    }
  }

  // Hide when the farmer is breathing down the turkey's neck and a haystack is near.
  if (farmer.gap < 175 && turkey.hideCooldown <= 0 && turkey.grounded) {
    const hideout = world.hideouts.find((h) => Math.abs(h.x + h.width / 2 - turkeyCentre) < 140 && !h.used);
    if (hideout) {
      if (hideout.x + hideout.width / 2 > turkeyCentre) direction = 1;
      else if (hideout.x + hideout.width / 2 < turkeyCentre) direction = -1;
      if (Math.abs(hideout.x + hideout.width / 2 - turkeyCentre) < 60) actions |= ACTION_HIDE;
      return { actions, direction };
    }
  }

  // Nearest obstacle ahead.
  let nearest = null;
  for (const obstacle of world.obstacles) {
    if (obstacle.passed) continue;
    const gap = obstacle.x - turkeyRight;
    if (gap < -20) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  if (nearest && turkey.grounded && turkey.sliding <= 0) {
    const gap = nearest.x - turkeyRight;
    if (nearest.kind === 'kniferack') {
      if (gap < 80) actions |= ACTION_SLIDE;
    } else if (nearest.kind === 'oven') {
      // Jump while the flames are out, or just as they are about to die.
      if (nearest.flames === 0 && gap < 80) actions |= ACTION_JUMP;
      else if (nearest.flames > 0 && nearest.flameTimer < 0.3 && gap < 160) actions |= ACTION_JUMP;
      else if (gap < 35) actions |= ACTION_JUMP;
    } else if (gap < 70) {
      actions |= ACTION_JUMP;
    }
  }
  return { actions, direction };
}

function runSteps(world, turkey, farmer, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { actions, direction } = autopilot(world, turkey, farmer);
    worldMove(world, turkey, STEP, direction);
    const events = worldStep(world, turkey, farmer, STEP, actions, false);
    if (events & 2) break;
  }
  return world.over;
}

function stageKitchen(world, turkey, farmer) {
  // Fast-forward a fresh run into the kitchen so the play frame shows the oven
  // and the carving knives, then let the autopilot populate the scene.
  worldReset(world, turkey, farmer);
  world.distanceM = 430;
  world.zone = 1;
  world.spawnIn = 500;
  world.hideoutIn = 1200;
  world.nextKnifeAt = world.time + 2;
  runSteps(world, turkey, farmer, 9);
  if (world.over) {
    // Last resort: place the kitchen scene by hand from real game state.
    worldReset(world, turkey, farmer);
    world.distanceM = 438;
    world.zone = 1;
    world.score = 512;
    world.corn = 7;
    world.obstacles.push({ kind: 'oven', x: 760, y: 600 - 84, width: 100, height: 84, low: true, flames: 0, flameTimer: 1.0, passed: false });
    world.obstacles.push({ kind: 'kniferack', x: 1010, y: 600 - 150, width: 60, height: 98, low: false, passed: false });
    world.pickups.push({ kind: 'corn', x: 830, y: 600 - 44, width: 30, height: 30, taken: false, bob: 1 });
    world.pickups.push({ kind: 'corn', x: 874, y: 600 - 44, width: 30, height: 30, taken: false, bob: 2 });
    world.hideouts.push({ kind: 'hideout', x: 1150, y: 600 - 96, width: 96, height: 96, used: false });
    farmer.gap = 210;
    farmer.state = 'chase';
    farmer.stateTime = 2.0;
    farmer.spotBanner = 1.2;
    world.banner = 'THE KITCHEN! Mind the oven and the knives!';
    world.bannerTime = 2.0;
  }
}

/**
 * Set `world` to the named scene (start, play, end or chase; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world, turkey, farmer) {
  worldReset(world, turkey, farmer);
  if (name !== 'play' && name !== 'end' && name !== 'chase') {
    // Title: the turkey runs in place through the farmyard while the menu sits over it.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      worldMove(world, turkey, STEP, 0);
      worldStep(world, turkey, farmer, STEP, 0, true);
    }
    world.obstacles.push({ kind: 'fence', x: 760, y: 600 - 58, width: 34, height: 58, low: true, passed: false });
    world.obstacles.push({ kind: 'haybale', x: 960, y: 600 - 52, width: 74, height: 52, low: true, passed: false });
    world.pickups.push({ kind: 'corn', x: 820, y: 600 - 44, width: 30, height: 30, taken: false, bob: 1 });
    world.pickups.push({ kind: 'corn', x: 864, y: 600 - 44, width: 30, height: 30, taken: false, bob: 2 });
    world.hideouts.push({ kind: 'hideout', x: 1120, y: 600 - 96, width: 96, height: 96, used: false });
    farmer.gap = 290;
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'play') {
    runSteps(world, turkey, farmer, PLAY_SECONDS);
    if (world.over || world.distanceM < KITCHEN_DISTANCE_FOR_PLAY) {
      stageKitchen(world, turkey, farmer);
    } else {
      // Hold the frame until the oven is in view, so the play shot shows the
      // kitchen's danger, and keep the farmer close enough to be seen.
      for (let i = 0; i < 720 && !world.over; i += 1) {
        const ovenInView = world.obstacles.some((o) => o.kind === 'oven' && o.x > 150 && o.x < 1050);
        if (ovenInView) break;
        const step = autopilot(world, turkey, farmer);
        worldMove(world, turkey, STEP, step.direction);
        worldStep(world, turkey, farmer, STEP, step.actions, false);
      }
      if (world.over) stageKitchen(world, turkey, farmer);
      else if (farmer.gap > 240) farmer.gap = 240;
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.score) };
  }

  if (name === 'chase') {
    runSteps(world, turkey, farmer, 12);
    if (world.over) {
      // A short clean run, staged so the chase frame still shows the farmyard.
      worldReset(world, turkey, farmer);
      runSteps(world, turkey, farmer, 6);
      if (world.over) worldReset(world, turkey, farmer);
    }
    farmer.gap = 150;
    farmer.state = 'chase';
    farmer.stateTime = 2.2;
    farmer.spotBanner = 1.4;
    world.banner = 'SPOTTED! Run!';
    world.bannerTime = 1.4;
    return { screen: SCREEN_PLAY, best: Math.floor(world.score) };
  }

  // End: a hurried run that never jumps, so the farmer catches the turkey.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    worldMove(world, turkey, STEP, 0);
    const events = worldStep(world, turkey, farmer, STEP, 0, false);
    if (events & 2) break;
  }
  if (!world.over) {
    farmer.gap = 20;
    farmer.state = 'lunge';
    world.over = true;
    world.caught = true;
    world.cause = 'caught';
  }
  return { screen: SCREEN_OVER, best: Math.floor(world.score) };
}

const KITCHEN_DISTANCE_FOR_PLAY = 400;
