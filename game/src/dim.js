// Dimming: the scene's slow slide from dusk to night, and the colour blending
// that carries it. Dim is a single number from 0 (dusk, the session's start)
// to 1 (night, the session's end); it only ever eases toward its target, so
// the light can never jump.

import { DIM } from './config.js';

/** Ease `dim` toward `target` by at most DIM.easeRate per second. */
export function easeDim(dim, target, dt) {
  const step = DIM.easeRate * dt;
  if (dim < target) return Math.min(target, dim + step);
  if (dim > target) return Math.max(target, dim - step);
  return dim;
}

/** Parse '#rrggbb' into [r, g, b]. */
function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/**
 * Blend a dusk colour and a night colour by the dim amount, returning a CSS
 * rgb() string. `pair` is [duskHex, nightHex] from the palette.
 */
export function blend(pair, dim) {
  const a = hexToRgb(pair[0]);
  const b = hexToRgb(pair[1]);
  const r = Math.round(a[0] + (b[0] - a[0]) * dim);
  const g = Math.round(a[1] + (b[1] - a[1]) * dim);
  const bl = Math.round(a[2] + (b[2] - a[2]) * dim);
  return `rgb(${r},${g},${bl})`;
}

/**
 * The same blend, but with an alpha channel, so glows and veils can fade
 * independently of their colour.
 */
export function blendAlpha(pair, dim, alpha) {
  const a = hexToRgb(pair[0]);
  const b = hexToRgb(pair[1]);
  const r = Math.round(a[0] + (b[0] - a[0]) * dim);
  const g = Math.round(a[1] + (b[1] - a[1]) * dim);
  const bl = Math.round(a[2] + (b[2] - a[2]) * dim);
  return `rgba(${r},${g},${bl},${alpha})`;
}
