// The screenshot scenes behind ?shot=start|settle|dim|breath. Each one plays
// the real rules forward from a fresh world for a fixed number of steps — the
// dial is aimed at each star in turn and the game itself settles it — so the
// frame is what a real session looks like at that point, and the same seed
// always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_PLAY } from './render.js';

/** Step the world forward `seconds` with no player input. */
function idle(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, 0, null);
}

/** Aim the dial at the next star and wait for the game to settle it. */
function settleNext(world) {
  world.aimAtNextStar();
  idle(world, 1.2);
}

/**
 * Set `world` to the named scene (start, settle, dim or breath; any other
 * name is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  world.begin();
  if (name === 'settle') {
    settleNext(world);
    idle(world, 6);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    settleNext(world);
    settleNext(world);
    idle(world, 8);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    settleNext(world);
    settleNext(world);
    settleNext(world);
    // Sixteen seconds into the cue: the second breath, breathing out, the
    // circle wide and the room fully dark.
    idle(world, 16);
    return { screen: SCREEN_BREATH };
  }
  idle(world, 2);
  return { screen: SCREEN_PLAY };
}
