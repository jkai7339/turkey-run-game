// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, caught and escaped.
//
// ?seed=N fixes the run. ?shot=start|play|end|chase (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createFarmer } from './farmer.js';
import {
  ACTION_CONFIRM,
  ACTION_HIDE,
  ACTION_JUMP,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  ACTION_SLIDE,
  createInput,
} from './input.js';
import { createRandom } from './random.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';
import { createTurkey } from './turkey.js';
import {
  EVENT_CAUGHT,
  EVENT_ESCAPED,
  EVENT_HIDDEN,
  EVENT_HIT,
  EVENT_JUMPED,
  EVENT_PICKUP,
  EVENT_SPOTTED,
  createWorld,
  worldMove,
  worldReset,
  worldStep,
} from './world.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
const STEP_SOUND_SECONDS = 0.34;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const turkey = createTurkey();
const farmer = createFarmer();
const renderer = createRenderer(canvas);
const audio = createAudio();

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, turkey, farmer);
  let painted = 0;
  function paint() {
    renderer.draw({ world, turkey, farmer }, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let stepSoundTimer = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    worldReset(world, turkey, farmer);
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.ensure();
    audio.gobble();
    announce('Playing. Three lives. Run 1000 metres to escape.');
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_WIN : SCREEN_OVER;
    if (Math.floor(world.score) > best) {
      best = Math.floor(world.score);
      saveBest(best);
    }
    if (escaped) audio.fanfare();
    else audio.sting();
    announce(escaped ? `Escaped! Score ${best}.` : `Caught. Score ${Math.floor(world.score)}. Best ${best}.`);
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step(actions, direction) {
    if (screen === SCREEN_TITLE) {
      worldMove(world, turkey, STEP, 0);
      worldStep(world, turkey, farmer, STEP, 0, true);
      return;
    }
    worldMove(world, turkey, STEP, direction);
    const events = worldStep(world, turkey, farmer, STEP, actions, false);
    if (events & EVENT_JUMPED) audio.jump();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_SPOTTED) audio.alarm();
    if (events & EVENT_HIDDEN) audio.hideRustle();
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_CAUGHT) endGame(false);
    else if (events & EVENT_HIT) {
      announce(world.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.lives} lives left.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    const actions = input.takeActions();
    const direction = input.direction();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let first = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        const stepActions = first ? actions & (ACTION_JUMP | ACTION_SLIDE | ACTION_HIDE) : 0;
        step(stepActions, direction);
        accumulator -= STEP;
        first = false;
      }
      if (screen === SCREEN_PLAY && turkey.grounded && turkey.sliding <= 0 && turkey.hiding <= 0) {
        stepSoundTimer += dt;
        if (stepSoundTimer >= STEP_SOUND_SECONDS) {
          stepSoundTimer = 0;
          audio.footstep();
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw({ world, turkey, farmer }, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Turkey Run: Thanksgiving Escape. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
