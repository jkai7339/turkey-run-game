// The world: two stages of the escape (farmyard, then kitchen), the obstacles,
// the corn, the falling carving knives and the haystacks to hide in. It scrolls
// left under the turkey, spawns what is ahead, and reports what happened.
import {
  CAUGHT_GAP,
  ESCAPE_DISTANCE_M,
  GROUND_Y,
  KITCHEN_DISTANCE_M,
  MAX_GAP,
  PX_PER_METRE,
  START_LIVES,
  TURKEY_HEIGHT,
} from './config.js';
import { farmerLunge, farmerSpot, updateFarmer } from './farmer.js';
import { turkeyHide, turkeyIsLow, turkeyJump, turkeySlide, turkeyStumble, updateTurkey } from './turkey.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_SPOTTED = 8;
export const EVENT_PICKUP = 16;
export const EVENT_HIDDEN = 32;
export const EVENT_JUMPED = 64;

export const KIND_FENCE = 'fence';
export const KIND_HAYBALE = 'haybale';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_KNIFE_RACK = 'kniferack';
export const KIND_OVEN = 'oven';
export const KIND_POT = 'pot';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_HIDEOUT = 'hideout';
export const KIND_FALLING_KNIFE = 'fallingknife';

const BASE_SPEED = 265;
const TOP_SPEED = 540;

export function createWorld(random) {
  return {
    random,
    distanceM: 0,
    score: 0,
    lives: START_LIVES,
    corn: 0,
    feathers: 0,
    zone: 0,
    speed: BASE_SPEED,
    scrollX: 0,
    time: 0,
    over: false,
    escaped: false,
    caught: false,
    cause: '',
    obstacles: [],
    pickups: [],
    hideouts: [],
    falling: [],
    particles: [],
    spawnIn: 900,
    nextKnifeAt: 9,
    hideoutIn: 1500,
    banner: '',
    bannerTime: 0,
  };
}

export function worldReset(world, turkey, farmer) {
  const fresh = createWorld(world.random);
  Object.assign(world, fresh);
  turkey.x = 300;
  turkey.y = GROUND_Y - TURKEY_HEIGHT;
  turkey.vy = 0;
  turkey.grounded = true;
  turkey.sliding = 0;
  turkey.hiding = 0;
  turkey.hideCooldown = 0;
  turkey.stumble = 0;
  turkey.invulnerable = 0;
  turkey.hidden = false;
  farmer.gap = 300;
  farmer.state = 'patrol';
  farmer.stateTime = 0;
  farmer.spotBanner = 0;
  farmer.searchBanner = 0;
}

function zoneAt(distanceM) {
  return distanceM >= KITCHEN_DISTANCE_M ? 1 : 0;
}

function worldSpeed(world) {
  const ramp = Math.min(1, world.distanceM / ESCAPE_DISTANCE_M);
  return Math.min(TOP_SPEED, BASE_SPEED + ramp * 220 + (world.zone === 1 ? 30 : 0));
}

function spawnAhead(world) {
  const random = world.random;
  // Spawn just off the right edge: x is a screen coordinate, and the obstacle
  // then scrolls left at the world's speed until it reaches the turkey.
  const x = 1300 + random.range(0, 120);
  const zone = world.zone;
  const roll = random.next();
  if (zone === 0) {
    if (roll < 0.3) world.obstacles.push({ kind: KIND_FENCE, x, y: GROUND_Y - 58, width: 34, height: 58, low: true, passed: false });
    else if (roll < 0.55) world.obstacles.push({ kind: KIND_HAYBALE, x, y: GROUND_Y - 52, width: 74, height: 52, low: true, passed: false });
    else if (roll < 0.75) world.obstacles.push({ kind: KIND_PUMPKIN, x, y: GROUND_Y - 40, width: 58, height: 40, low: true, passed: false });
    else world.obstacles.push({ kind: KIND_KNIFE_RACK, x, y: GROUND_Y - 150, width: 60, height: 98, low: false, passed: false });
  } else {
    if (roll < 0.28) world.obstacles.push({ kind: KIND_OVEN, x, y: GROUND_Y - 84, width: 100, height: 84, low: true, flames: 0, flameTimer: random.range(0.4, 1.4), passed: false });
    else if (roll < 0.55) world.obstacles.push({ kind: KIND_KNIFE_RACK, x, y: GROUND_Y - 150, width: 60, height: 98, low: false, passed: false });
    else if (roll < 0.8) world.obstacles.push({ kind: KIND_POT, x, y: GROUND_Y - 46, width: 66, height: 46, low: true, passed: false });
    else world.obstacles.push({ kind: KIND_HAYBALE, x, y: GROUND_Y - 52, width: 74, height: 52, low: true, passed: false });
  }
  // Corn trails: a line of cobs to run through, sometimes arcing over a jump.
  const cornCount = 3 + Math.floor(random.next() * 3);
  const cornY = random.chance(0.45) ? GROUND_Y - 130 : GROUND_Y - 44;
  for (let i = 0; i < cornCount; i += 1) {
    world.pickups.push({ kind: KIND_CORN, x: x + 130 + i * 44, y: cornY, width: 30, height: 30, taken: false, bob: random.next() * 6 });
  }
  if (random.chance(0.16)) {
    world.pickups.push({ kind: KIND_FEATHER, x: x + 260, y: GROUND_Y - 170, width: 34, height: 34, taken: false, bob: 0 });
  }
  const gap = Math.max(380, 560 - world.distanceM * 0.18 - (zone === 1 ? 60 : 0));
  world.spawnIn = gap + random.range(0, 130);
}

function spawnHideout(world) {
  world.hideouts.push({ kind: KIND_HIDEOUT, x: 1350, y: GROUND_Y - 96, width: 96, height: 96, used: false });
  world.hideoutIn = 2400 + world.random.range(0, 900);
}

function spawnFallingKnife(world) {
  const x = 500 + world.random.next() * 620;
  world.falling.push({ kind: KIND_FALLING_KNIFE, x, y: -40, vy: 0, width: 22, height: 64, stuck: 0, warned: 0 });
  world.nextKnifeAt = world.time + 5 + world.random.next() * 4;
}

function burstFeathers(world, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x, y,
      vx: world.random.range(-160, 60),
      vy: world.random.range(-260, -40),
      life: world.random.range(0.5, 1.1),
      size: world.random.range(4, 9),
      color: world.random.pick(['#8a5a2b', '#a9743a', '#e8b64c', '#fff6e0']),
    });
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function turkeyBox(turkey) {
  if (turkey.sliding > 0) return { x: turkey.x + 4, y: turkey.y + 30, width: turkey.width - 8, height: turkey.height - 30 };
  return { x: turkey.x + 8, y: turkey.y + 4, width: turkey.width - 16, height: turkey.height - 4 };
}

/**
 * Advance the world one fixed step. `actions` is the input bitmask (see input.js);
 * `attract` runs the world as a demo behind the title screen, with no danger.
 * Returns an event bitmask (EVENT_*).
 */
export function worldStep(world, turkey, farmer, dt, actions, attract) {
  let events = EVENT_NONE;
  world.time += dt;
  const speed = worldSpeed(world);
  world.speed = speed;

  if (attract) {
    world.scrollX += speed * 0.6 * dt;
    return events;
  }

  // Player actions.
  if (actions & 1) {
    if (turkeyJump(turkey)) events |= EVENT_JUMPED;
  }
  if (actions & 2) turkeySlide(turkey);
  if (actions & 4) {
    const near = world.hideouts.find((h) => Math.abs(h.x + h.width / 2 - (turkey.x + turkey.width / 2)) < 130 && !h.used);
    if (near && turkeyHide(turkey)) {
      near.used = true;
      world.score += 25;
      events |= EVENT_HIDDEN;
      world.banner = 'HIDDEN! The farmer searches the hay...';
      world.bannerTime = 2.2;
    }
  }

  const hiding = turkey.hiding > 0;
  const scroll = hiding ? 0 : speed;
  world.scrollX += scroll * dt;
  world.distanceM += (scroll * dt) / PX_PER_METRE;
  world.score += (scroll * dt) / PX_PER_METRE;

  const nextZone = zoneAt(world.distanceM);
  if (nextZone !== world.zone) {
    world.zone = nextZone;
    world.banner = nextZone === 1 ? 'THE KITCHEN! Mind the oven and the knives!' : 'Back to the farmyard!';
    world.bannerTime = 2.6;
  }

  // Spawning: every gap of scrolled pixels brings the next obstacle in from the
  // right edge, so the density on screen is the density the player actually meets.
  const dx = scroll * dt;
  world.spawnIn -= dx;
  while (world.spawnIn <= 0) spawnAhead(world);
  world.hideoutIn -= dx;
  while (world.hideoutIn <= 0) spawnHideout(world);
  if (world.zone === 1 && world.time >= world.nextKnifeAt) spawnFallingKnife(world);

  for (const list of [world.obstacles, world.pickups, world.hideouts, world.falling]) {
    for (const item of list) item.x -= dx;
  }
  world.obstacles = world.obstacles.filter((o) => o.x + o.width > -80);
  world.pickups = world.pickups.filter((p) => p.x + p.width > -80 && !p.taken);
  world.hideouts = world.hideouts.filter((h) => h.x + h.width > -80);
  world.falling = world.falling.filter((f) => f.x + f.width > -80 && f.stuck < 1.2);

  // Oven flames cycle: hot, then safe to jump.
  for (const obstacle of world.obstacles) {
    if (obstacle.kind !== KIND_OVEN) continue;
    obstacle.flameTimer -= dt;
    if (obstacle.flameTimer <= 0) {
      obstacle.flames = obstacle.flames > 0 ? 0 : 1;
      obstacle.flameTimer = obstacle.flames > 0 ? 0.6 : 1.5;
    }
  }

  // Falling carving knives: they warn, drop, and stick in the floor.
  for (const knife of world.falling) {
    if (knife.stuck > 0) {
      knife.stuck += dt;
      continue;
    }
    if (knife.y < -30) {
      knife.warned += dt;
    } else {
      knife.vy += 2600 * dt;
      knife.y += knife.vy * dt;
      if (knife.y + knife.height >= GROUND_Y) {
        knife.y = GROUND_Y - knife.height;
        knife.stuck = 0.001;
      }
    }
  }

  // updateTurkey is driven by worldMove (called once per step by the loop), so
  // this function only moves the world and resolves what the turkey meets.
  if (world.bannerTime > 0) world.bannerTime = Math.max(0, world.bannerTime - dt);

  const box = turkeyBox(turkey);

  // Pickups.
  for (const pickup of world.pickups) {
    if (pickup.taken) continue;
    if (overlaps(box, pickup)) {
      pickup.taken = true;
      if (pickup.kind === KIND_CORN) {
        world.corn += 1;
        world.score += 10;
        farmer.gap = Math.min(MAX_GAP, farmer.gap + 6);
      } else {
        world.feathers += 1;
        world.score += 50;
        farmer.gap = Math.min(MAX_GAP, farmer.gap + 20);
      }
      events |= EVENT_PICKUP;
    }
  }

  // Obstacle hits.
  if (turkey.invulnerable <= 0 && !hiding) {
    for (const obstacle of world.obstacles) {
      if (obstacle.passed) continue;
      let hitBox = obstacle;
      if (obstacle.kind === KIND_OVEN && obstacle.flames > 0) {
        hitBox = { x: obstacle.x - 6, y: obstacle.y - 46, width: obstacle.width + 12, height: obstacle.height + 46 };
      }
      if (obstacle.low && !turkeyIsLow(turkey) && overlaps(box, hitBox)) {
        obstacle.passed = true;
        if (turkeyStumble(turkey)) {
          world.lives -= 1;
          farmer.gap = Math.max(0, farmer.gap - 70);
          farmerSpot(farmer);
          burstFeathers(world, turkey.x + 30, turkey.y + 20, 14);
          events |= EVENT_HIT | EVENT_SPOTTED;
          world.banner = 'SPOTTED! Run!';
          world.bannerTime = 1.4;
          if (world.lives <= 0) {
            world.over = true;
            world.caught = true;
            world.cause = 'caught';
            events |= EVENT_CAUGHT;
          }
        }
        break;
      }
      if (!obstacle.low && turkeyIsLow(turkey) === false && overlaps(box, hitBox)) {
        // A knife rack hangs low: only a slide gets under it.
        obstacle.passed = true;
        if (turkeyStumble(turkey)) {
          world.lives -= 1;
          farmer.gap = Math.max(0, farmer.gap - 70);
          farmerSpot(farmer);
          burstFeathers(world, turkey.x + 30, turkey.y + 20, 14);
          events |= EVENT_HIT | EVENT_SPOTTED;
          world.banner = 'SPOTTED! Run!';
          world.bannerTime = 1.4;
          if (world.lives <= 0) {
            world.over = true;
            world.caught = true;
            world.cause = 'caught';
            events |= EVENT_CAUGHT;
          }
        }
        break;
      }
      if (obstacle.x + obstacle.width < turkey.x && !obstacle.passed) obstacle.passed = true;
    }
    for (const knife of world.falling) {
      if (knife.stuck > 0 && overlaps(box, knife)) {
        if (turkeyStumble(turkey)) {
          world.lives -= 1;
          farmer.gap = Math.max(0, farmer.gap - 70);
          farmerSpot(farmer);
          burstFeathers(world, turkey.x + 30, turkey.y + 20, 14);
          events |= EVENT_HIT | EVENT_SPOTTED;
          if (world.lives <= 0) {
            world.over = true;
            world.caught = true;
            world.cause = 'caught';
            events |= EVENT_CAUGHT;
          }
        }
        knife.stuck = 1.2;
        break;
      }
    }
  }

  // The farmer closes in.
  if (!world.over) {
    const caughtByLunge = updateFarmer(farmer, dt, hiding, turkey.stumble > 0);
    if (caughtByLunge || farmer.gap <= CAUGHT_GAP) {
      world.over = true;
      world.caught = true;
      world.cause = 'caught';
      events |= EVENT_CAUGHT;
      farmerLunge(farmer);
    }
  }

  // Particles.
  for (const particle of world.particles) {
    particle.x += particle.vx * dt - scroll * dt;
    particle.y += particle.vy * dt;
    particle.vy += 900 * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  // Escape!
  if (!world.over && world.distanceM >= ESCAPE_DISTANCE_M) {
    world.over = true;
    world.escaped = true;
    world.cause = 'escaped';
    world.score += 500;
    events |= EVENT_ESCAPED;
  }

  return events;
}

/** Apply the player's sideways shuffle and the turkey's physics for this step. */
export function worldMove(world, turkey, dt, direction) {
  updateTurkey(turkey, dt, turkey.hiding > 0 ? 0 : direction, turkey.hiding <= 0);
}

export function worldZoneName(world) {
  return world.zone === 1 ? 'THE KITCHEN' : 'THE FARMYARD';
}
