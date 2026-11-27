// The turkey: run, jump, slide under the knife racks, shuffle left and right,
// and dive into a haystack (or a pantry crate) to hide. All movement is the
// turkey's own physics; the world only asks it to move and tells it when it is hit.
import {
  GRAVITY,
  GROUND_Y,
  HIDE_SECONDS,
  INVULNERABLE_SECONDS,
  JUMP_SPEED,
  LANE_MAX_X,
  LANE_MIN_X,
  MOVE_SPEED,
  SLIDE_SECONDS,
  STUMBLE_SECONDS,
  TURKEY_HEIGHT,
  TURKEY_WIDTH,
} from './config.js';

export function createTurkey() {
  return {
    x: 300,
    y: GROUND_Y - TURKEY_HEIGHT,
    width: TURKEY_WIDTH,
    height: TURKEY_HEIGHT,
    vy: 0,
    grounded: true,
    sliding: 0,
    hiding: 0,
    hideCooldown: 0,
    stumble: 0,
    invulnerable: 0,
    runPhase: 0,
    facing: 1,
    hidden: false,
  };
}

export function turkeyJump(turkey) {
  if (!turkey.grounded || turkey.sliding > 0 || turkey.hiding > 0) return false;
  turkey.vy = -JUMP_SPEED;
  turkey.grounded = false;
  return true;
}

export function turkeySlide(turkey) {
  if (!turkey.grounded || turkey.hiding > 0) return false;
  turkey.sliding = SLIDE_SECONDS;
  return true;
}

export function turkeyHide(turkey) {
  if (!turkey.grounded || turkey.hideCooldown > 0 || turkey.hiding > 0) return false;
  turkey.hiding = HIDE_SECONDS;
  turkey.hidden = true;
  return true;
}

export function turkeyStumble(turkey) {
  if (turkey.invulnerable > 0) return false;
  turkey.stumble = STUMBLE_SECONDS;
  turkey.invulnerable = INVULNERABLE_SECONDS;
  turkey.sliding = 0;
  return true;
}

export function turkeyIsLow(turkey) {
  return turkey.sliding > 0 || turkey.hiding > 0;
}

export function updateTurkey(turkey, dt, direction, scrolling) {
  // Shuffle sideways inside the lane; the farmer's knives fall where you were.
  const speed = MOVE_SPEED * (turkey.stumble > 0 ? 0.45 : 1);
  turkey.x += direction * speed * dt;
  if (turkey.x < LANE_MIN_X) turkey.x = LANE_MIN_X;
  if (turkey.x > LANE_MAX_X) turkey.x = LANE_MAX_X;
  if (direction !== 0) turkey.facing = direction;

  if (!turkey.grounded) {
    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - turkey.height) {
      turkey.y = GROUND_Y - turkey.height;
      turkey.vy = 0;
      turkey.grounded = true;
    }
  }

  if (turkey.sliding > 0) turkey.sliding = Math.max(0, turkey.sliding - dt);
  if (turkey.stumble > 0) turkey.stumble = Math.max(0, turkey.stumble - dt);
  if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
  if (turkey.hideCooldown > 0) turkey.hideCooldown = Math.max(0, turkey.hideCooldown - dt);
  if (turkey.hiding > 0) {
    turkey.hiding = Math.max(0, turkey.hiding - dt);
    if (turkey.hiding === 0) turkey.hidden = false;
  }

  if (scrolling && turkey.grounded && turkey.sliding <= 0 && turkey.hiding <= 0) {
    turkey.runPhase += dt * 11;
  }
}

export function turkeyFeetY(turkey) {
  return turkey.y + turkey.height;
}
