// The closing breathing cue: three slow breaths, in for four seconds and out
// for six, then goodnight. One function, one job: given how long the cue has
// been running, say which word to show and how full the breath circle is.

import { BREATH } from './config.js';

/** Total seconds the whole cue lasts. */
export function breathTotalSeconds() {
  return BREATH.breaths * (BREATH.inhale + BREATH.exhale);
}

/**
 * The cue's state at `elapsed` seconds: the word to show, the breath circle's
 * fullness from 0 (empty) to 1 (full), which breath this is (1-based), and
 * whether the cue is done.
 */
export function breathAt(elapsed) {
  const cycle = BREATH.inhale + BREATH.exhale;
  const total = breathTotalSeconds();
  if (elapsed >= total) {
    return { word: 'Goodnight.', fullness: 0, breath: BREATH.breaths, done: true };
  }
  const breath = Math.floor(elapsed / cycle) + 1;
  const inCycle = elapsed - (breath - 1) * cycle;
  if (inCycle < BREATH.inhale) {
    // Breathing in: the circle grows, slowly, over four seconds.
    const t = inCycle / BREATH.inhale;
    const eased = t * t * (3 - 2 * t);
    return { word: 'Breathe in…', fullness: 0.35 + 0.65 * eased, breath, done: false };
  }
  // Breathing out: the circle shrinks, even more slowly, over six seconds.
  const t = (inCycle - BREATH.inhale) / BREATH.exhale;
  const eased = t * t * (3 - 2 * t);
  return { word: 'Breathe out…', fullness: 1 - 0.65 * eased, breath, done: false };
}
