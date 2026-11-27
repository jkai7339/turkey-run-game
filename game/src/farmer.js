// The farmer: he patrols behind the turkey, spots it when it stumbles, chases it
// down, searches the haystacks when it vanishes, and corners it when the gap
// gets short. The gap (pixels behind the turkey) is the real danger meter:
// clean running widens it, every hit and every spotted chase closes it.
import { CORNER_GAP, MAX_GAP, START_GAP, TURKEY_HOME_X } from './config.js';

export const FARMER_PATROL = 'patrol';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_CORNER = 'corner';
export const FARMER_LUNGE = 'lunge';

const CHASE_SECONDS = 2.6;
const SEARCH_SECONDS = 2.4;
const SPOT_BANNER_SECONDS = 1.4;

export function createFarmer() {
  return {
    gap: START_GAP,
    state: FARMER_PATROL,
    stateTime: 0,
    walkPhase: 0,
    searchDirection: 1,
    spotBanner: 0,
    searchBanner: 0,
  };
}

export function farmerX(farmer, turkeyX) {
  return turkeyX - farmer.gap;
}

export function farmerSpot(farmer) {
  if (farmer.state === FARMER_LUNGE) return;
  farmer.state = FARMER_CHASE;
  farmer.stateTime = CHASE_SECONDS;
  farmer.spotBanner = SPOT_BANNER_SECONDS;
}

export function farmerLoseTrail(farmer) {
  farmer.state = FARMER_SEARCH;
  farmer.stateTime = SEARCH_SECONDS;
  farmer.searchBanner = SEARCH_SECONDS;
  farmer.searchDirection = farmer.searchDirection === 1 ? -1 : 1;
}

export function farmerCorner(farmer) {
  if (farmer.state === FARMER_LUNGE) return;
  farmer.state = FARMER_CORNER;
  farmer.stateTime = 0;
}

export function farmerLunge(farmer) {
  farmer.state = FARMER_LUNGE;
  farmer.stateTime = 0.45;
}

/** Advance the farmer one step. Returns true when his lunge reaches the turkey. */
export function updateFarmer(farmer, dt, turkeyHidden, turkeyStumbling) {
  farmer.walkPhase += dt * 9;
  if (farmer.spotBanner > 0) farmer.spotBanner = Math.max(0, farmer.spotBanner - dt);
  if (farmer.searchBanner > 0) farmer.searchBanner = Math.max(0, farmer.searchBanner - dt);

  if (farmer.state === FARMER_LUNGE) {
    farmer.stateTime -= dt;
    farmer.gap -= 260 * dt;
    return farmer.gap <= 6;
  }

  if (farmer.state === FARMER_CHASE) {
    farmer.stateTime -= dt;
    farmer.gap -= 46 * dt;
    if (farmer.stateTime <= 0) farmer.state = FARMER_PATROL;
  } else if (farmer.state === FARMER_SEARCH) {
    farmer.stateTime -= dt;
    // He paces back and forth, peering into the hay, while the turkey slips away.
    farmer.gap += 26 * dt;
    if (farmer.stateTime <= 0) {
      farmer.state = FARMER_PATROL;
      farmer.gap = Math.min(MAX_GAP, farmer.gap + 90);
    }
  } else if (farmer.state === FARMER_CORNER) {
    // Cornered prey: he closes in, but a quick turkey can still slip away.
    farmer.gap -= 34 * dt;
    if (farmer.gap > CORNER_GAP + 60) farmer.state = FARMER_PATROL;
  } else {
    // Patrol: clean running slowly opens the gap again.
    farmer.gap = Math.min(MAX_GAP, farmer.gap + 13 * dt);
  }

  if (turkeyHidden && farmer.state !== FARMER_SEARCH) farmerLoseTrail(farmer);
  if (!turkeyHidden && farmer.state === FARMER_PATROL && farmer.gap < CORNER_GAP && !turkeyStumbling) {
    farmerCorner(farmer);
  }
  if (farmer.gap < 40 && farmer.state !== FARMER_SEARCH) farmerLunge(farmer);
  if (farmer.gap > MAX_GAP) farmer.gap = MAX_GAP;
  if (farmer.gap < 0) farmer.gap = 0;
  return false;
}

export function farmerHomeX() {
  return TURKEY_HOME_X;
}
