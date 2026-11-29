// The puzzle's state: one slow moon dial, three drowsy stars, and the dimming
// that follows each star as it settles. There is no score, no timer and no
// fail state anywhere here — only a phase, a dial angle and a dim amount.
//
// Phases: 'title' (before the player begins), 'play' (turning the dial),
// 'breath' (the closing breathing cue), 'goodnight' (the session's end).

import { BREATH, DIAL, DIM, SETTLE_DWELL, SKY_STARS, STARS } from './config.js';
import { easeDim } from './dim.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_GOODNIGHT = 'goodnight';

export const EVENT_SETTLED = 1;
export const EVENT_BREATH_DONE = 2;

/** Smallest signed angle from `from` to `to`, in (-PI, PI]. */
export function angleDifference(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

export function createWorld(random) {
  // The night sky's stars are placed once, from the seed, and never move.
  const skyStars = [];
  for (let i = 0; i < SKY_STARS; i += 1) {
    skyStars.push({
      x: random() * 1280,
      y: random() * 430,
      radius: 0.6 + random() * 1.5,
      twinkle: random() * Math.PI * 2,
      twinkleSpeed: 0.4 + random() * 0.8,
    });
  }

  const state = {
    phase: PHASE_TITLE,
    dialAngle: DIAL.startAngle,
    dialVelocity: 0,
    stars: STARS.map((s) => ({ angle: s.angle, name: s.name, settled: false, glow: 0 })),
    settledCount: 0,
    dwell: 0,
    dim: 0,
    dimTarget: 0,
    breathTime: 0,
    time: 0,
    skyStars,
  };

  /** The next star still waiting, or null when all three have settled. */
  function nextStar() {
    for (let i = 0; i < state.stars.length; i += 1) {
      if (!state.stars[i].settled) return state.stars[i];
    }
    return null;
  }

  function reset() {
    state.phase = PHASE_TITLE;
    state.dialAngle = DIAL.startAngle;
    state.dialVelocity = 0;
    for (const star of state.stars) {
      star.settled = false;
      star.glow = 0;
    }
    state.settledCount = 0;
    state.dwell = 0;
    state.dim = 0;
    state.dimTarget = 0;
    state.breathTime = 0;
    state.time = 0;
  }

  /**
   * One fixed step. `turn` is what the player asks of the dial: -1, 0 or 1
   * from the keys, or a target angle from a drag (null when not dragging).
   * Returns EVENT_* flags for the loop to announce and chime on.
   */
  function step(dt, turn, dragAngle) {
    state.time += dt;
    let events = 0;

    if (state.phase === PHASE_BREATH) {
      state.breathTime += dt;
      state.dim = easeDim(state.dim, state.dimTarget, dt);
      if (state.breathTime >= BREATH.breaths * (BREATH.inhale + BREATH.exhale)) {
        state.phase = PHASE_GOODNIGHT;
        events |= EVENT_BREATH_DONE;
      }
      return events;
    }
    if (state.phase !== PHASE_PLAY) return events;

    // The dial glides toward what the player asks, never faster than its
    // gentle cap: dragging hard only makes it follow slowly behind.
    let wanted = 0;
    if (dragAngle !== null && dragAngle !== undefined) {
      const diff = angleDifference(state.dialAngle, dragAngle);
      wanted = Math.max(-DIAL.maxTurnRate, Math.min(DIAL.maxTurnRate, diff * 2.5));
    } else if (turn !== 0) {
      wanted = turn * DIAL.maxTurnRate;
    }
    const rate = DIAL.ease;
    state.dialVelocity += (wanted - state.dialVelocity) * Math.min(1, rate * dt);
    state.dialAngle += state.dialVelocity * dt;

    // The glowing star settles when the beam rests on it a little while.
    const target = nextStar();
    if (target !== null) {
      const gap = Math.abs(angleDifference(state.dialAngle, target.angle));
      if (gap < DIAL.beamHalfWidth) {
        state.dwell += dt;
        if (state.dwell >= SETTLE_DWELL) {
          target.settled = true;
          target.glow = 1;
          state.settledCount += 1;
          state.dwell = 0;
          state.dimTarget = Math.min(1, state.settledCount * DIM.perStar);
          events |= EVENT_SETTLED;
          if (state.settledCount === state.stars.length) {
            state.phase = PHASE_BREATH;
            state.breathTime = 0;
          }
        }
      } else {
        state.dwell = 0;
      }
    }

    // A settled star's glow fades to a soft ember; the next star wakes slowly.
    for (const star of state.stars) {
      if (star.settled && star.glow > 0.25) star.glow = Math.max(0.25, star.glow - dt * 0.08);
    }

    state.dim = easeDim(state.dim, state.dimTarget, dt);
    return events;
  }

  return {
    state,
    reset,
    step,
    nextStar,
    /** Begin the session from the title screen. */
    begin() {
      if (state.phase === PHASE_TITLE) state.phase = PHASE_PLAY;
    },
    /** Put the dial's beam exactly on the next star (used by the screenshot scenes). */
    aimAtNextStar() {
      const target = nextStar();
      if (target !== null) {
        state.dialAngle = target.angle;
        state.dialVelocity = 0;
      }
    },
  };
}
