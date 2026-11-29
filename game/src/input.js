// Keyboard and pointer input. Held keys give a steering direction; one-shot
// presses (begin, mute) are queued as bit flags and taken once by the loop, so
// a press between two frames is never lost and never counted twice. Dragging
// the dial steers it by angle: the world caps how fast it may follow, so the
// dial always turns at its own gentle pace no matter how fast the hand moves.
// A press-and-release without moving is a tap, queued for the buttons.

import { DIAL } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_MUTE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const BEGIN_KEYS = new Set(['Space', 'Enter']);
const MUTE_KEYS = new Set(['KeyM']);

/** A pointer that moves further than this from its press is a drag, not a tap. */
const TAP_SLACK = 8;

export function createInput(canvas) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let dragAngle = null;
  let downX = 0;
  let downY = 0;
  let moved = false;
  let tap = null;

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return { x: (clientX - rect.left) * (1280 / rect.width), y: (clientY - rect.top) * (720 / rect.height) };
  }

  function angleFromCentre(clientX, clientY) {
    const p = toLogical(clientX, clientY);
    return Math.atan2(p.y - DIAL.centreY, p.x - DIAL.centreX);
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (BEGIN_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BEGIN;
    } else if (MUTE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragAngle = null;
    moved = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    downX = p.x;
    downY = p.y;
    moved = false;
    tap = null;
    // A press near the dial grabs it; anywhere else is a plain tap (begin).
    const dx = p.x - DIAL.centreX;
    const dy = p.y - DIAL.centreY;
    if (Math.hypot(dx, dy) < DIAL.starRadius + 60) {
      dragging = true;
      dragAngle = angleFromCentre(event.clientX, event.clientY);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    if (Math.hypot(p.x - downX, p.y - downY) > TAP_SLACK) moved = true;
    if (dragging) dragAngle = angleFromCentre(event.clientX, event.clientY);
  });
  function endPointer() {
    if (!moved) tap = { x: downX, y: downY };
    dragging = false;
    dragAngle = null;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The angle the dragging pointer asks the dial to turn to, or null. */
    dragTarget() {
      return dragAngle;
    },
    /** True while the pointer is held down on the dial. */
    isDragging() {
      return dragging;
    },
    /** The last tap's logical position, or null when no tap is waiting. */
    takeTap() {
      const taken = tap;
      tap = null;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
