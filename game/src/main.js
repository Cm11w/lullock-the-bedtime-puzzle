// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The session moves between four screens:
// title, play, the breathing cue, and goodnight. Nothing here is timed or
// scored: the loop only turns the dial, dims the room and breathes.
//
// ?seed=N fixes the night sky's stars. ?shot=start|settle|dim|breath (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH_DONE, EVENT_SETTLED, PHASE_BREATH } from './world.js';
import { ACTION_BEGIN, ACTION_MUTE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_BREATH, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

function runShot(name) {
  const world = createWorld(createRandom(seed));
  const renderer = createRenderer(canvas);
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const world = createWorld(createRandom(seed));
  const renderer = createRenderer(canvas);
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and each star as it settles.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    world.reset();
    world.begin();
    screen = SCREEN_PLAY;
    announce('Playing. Turn the dial to the glowing star.');
  }

  function pointInRect(point, rect) {
    return rect !== null && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.toggleMute();
      announce(audio.isMuted() ? 'Sound off.' : 'Sound on.');
    }
    const tap = input.takeTap();
    if (tap !== null) {
      audio.unlock();
      if (pointInRect(tap, renderer.hitAreas.mute)) {
        audio.toggleMute();
        announce(audio.isMuted() ? 'Sound off.' : 'Sound on.');
        return;
      }
      if (screen === SCREEN_TITLE && pointInRect(tap, renderer.hitAreas.begin)) startSession();
      else if (screen === SCREEN_GOODNIGHT && pointInRect(tap, renderer.hitAreas.again)) startSession();
      else if (screen === SCREEN_TITLE) startSession();
      return;
    }
    if (actions & ACTION_BEGIN) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_GOODNIGHT) startSession();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_GOODNIGHT) return;
    const events = world.step(STEP, input.direction(), input.dragTarget());
    audio.setDim(world.state.dim);
    if (events & EVENT_SETTLED) {
      audio.chime();
      const n = world.state.settledCount;
      announce(n === 3 ? 'The third star has settled. Breathe with the circle.' : `Star ${n} of 3 settled. The room grows darker.`);
    }
    if (events & EVENT_BREATH_DONE) {
      screen = SCREEN_GOODNIGHT;
      announce('Goodnight. The room is dark. Sleep well.');
    }
    if (world.state.phase === PHASE_BREATH && screen === SCREEN_PLAY) {
      screen = SCREEN_BREATH;
      announce('Breathe in… and out…');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
      if (screen === SCREEN_TITLE || screen === SCREEN_GOODNIGHT) {
        accumulator = 0;
        break;
      }
    }
    renderer.draw(world.state, screen, audio.isMuted());
  }

  announce('Lullock. Press Space or click Begin to start.');
  requestAnimationFrame(frame);
}

try {
  if (shot) runShot(shot);
  else runGame();
  window.__gameReady = true;
} catch (err) {
  window.__gameError = String(err && err.message ? err.message : err);
}
