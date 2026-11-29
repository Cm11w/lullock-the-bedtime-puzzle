// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. Everything here is tuned for slowness:
// the dial can never turn fast, the dimming can never jump, and a breath
// always takes its full ten seconds.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon dial: a slow ring around the little moon at the field's centre. */
export const DIAL = {
  centreX: 640,
  centreY: 348,
  moonRadius: 62,
  ringRadius: 148,
  starRadius: 268,
  slats: 8,
  /** Half-width of the moon's beam, in radians: the wedge that wakes a star. */
  beamHalfWidth: 0.24,
  /** The fastest the dial is ever allowed to turn, radians per second. */
  maxTurnRate: 0.45,
  /** How quickly the dial's speed catches up to what the player asks for. */
  ease: 3.2,
  /** Where the beam points at the session's start: at no star, so the first
   * turn is the player's own. */
  startAngle: 3.4,
};

/**
 * The three drowsy stars, by the angle where each one waits (radians).
 * They sit clear of the title and the hints: lower right, lower left, and
 * upper right, so no star ever hides behind a word.
 */
export const STARS = [
  { angle: 0.7, name: 'first' },
  { angle: 2.4, name: 'second' },
  { angle: 5.6, name: 'third' },
];

/** Seconds the beam must rest on the glowing star before it settles. */
export const SETTLE_DWELL = 0.6;

/**
 * Dimming: each settled star raises the dim target by one third, and the
 * scene eases toward that target this fast (per second), so a step takes
 * several seconds and never jumps.
 */
export const DIM = { perStar: 1 / 3, easeRate: 0.1 };

/** The closing breathing cue: three slow breaths, in for 4 s, out for 6 s. */
export const BREATH = { inhale: 4, exhale: 6, breaths: 3 };

/** Background stars that come out as the room darkens. */
export const SKY_STARS = 90;

/** Dusk colours (dim 0) and night colours (dim 1): the renderer blends them. */
export const PALETTE = {
  skyTop: ['#2e3554', '#070a18'],
  skyBottom: ['#6f5b7e', '#131a33'],
  horizonGlow: ['#8a6f92', '#1c2340'],
  hill: ['#262239', '#0a0d1c'],
  house: ['#1d1930', '#080a16'],
  windowLit: ['#f7c873', '#3a2f1c'],
  moon: ['#f6dca6', '#e8cf9e'],
  moonGlow: ['#f2c979', '#8a744a'],
  dialRing: ['#b7a6cf', '#5d5470'],
  slat: ['#cbbce0', '#6a5f80'],
  beam: ['#f7d894', '#c9a869'],
  starLit: ['#ffe9b0', '#ffe9b0'],
  starDim: ['#8d84a8', '#4c4662'],
  text: ['#f4ecdb', '#e6dfcd'],
  mutedText: ['#c9bed6', '#8f88a3'],
};

/** Serif for the title and the breathing words, system sans for the small print. */
export const FONT_TITLE = "Georgia, 'Times New Roman', serif";
export const FONT_BODY = "system-ui, -apple-system, 'Segoe UI', sans-serif";
