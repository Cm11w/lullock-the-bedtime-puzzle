// The renderer: everything the player sees, painted on one canvas from the
// world's state. The palette blends from dusk to night with the world's dim
// amount, so the same frame drawn a minute later is simply darker and
// quieter. It also reports the buttons' rectangles, so the loop can hit-test
// taps against them.

import { BREATH, DIAL, FIELD, FONT_BODY, FONT_TITLE, PALETTE } from './config.js';
import { blend, blendAlpha } from './dim.js';
import { breathAt } from './breath.js';
import { PHASE_BREATH, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = PHASE_TITLE;
export const SCREEN_PLAY = PHASE_PLAY;
export const SCREEN_BREATH = PHASE_BREATH;
export const SCREEN_GOODNIGHT = PHASE_GOODNIGHT;

const TWO_PI = Math.PI * 2;

/** Draw a four-point star (a sparkle) centred at (x, y). */
function drawStarShape(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.quadraticCurveTo(x, y, x, y + radius);
  ctx.quadraticCurveTo(x, y, x - radius, y);
  ctx.quadraticCurveTo(x, y, x, y - radius);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const hitAreas = { begin: null, again: null, mute: null };

  function drawSky(state) {
    const dim = state.dim;
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, blend(PALETTE.skyTop, dim));
    gradient.addColorStop(0.62, blend(PALETTE.skyBottom, dim));
    gradient.addColorStop(1, blend(PALETTE.hill, dim));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // A low horizon glow that fades as night comes on.
    const glow = ctx.createRadialGradient(640, 470, 20, 640, 470, 520);
    glow.addColorStop(0, blendAlpha(PALETTE.horizonGlow, dim, 0.5 * (1 - dim * 0.7)));
    glow.addColorStop(1, blendAlpha(PALETTE.horizonGlow, dim, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // The night's stars, coming out as the room darkens.
    for (const star of state.skyStars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * star.twinkleSpeed + star.twinkle);
      ctx.globalAlpha = dim * twinkle;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHillAndHouse(state) {
    const dim = state.dim;
    // The hill the dial sits above.
    ctx.fillStyle = blend(PALETTE.hill, dim);
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.quadraticCurveTo(360, 580, 640, 612);
    ctx.quadraticCurveTo(920, 644, 1280, 596);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    // A small house with one lit window; its light fades as the night deepens.
    const houseX = 168;
    const houseY = 566;
    ctx.fillStyle = blend(PALETTE.house, dim);
    ctx.fillRect(houseX, houseY, 92, 66);
    ctx.beginPath();
    ctx.moveTo(houseX - 10, houseY);
    ctx.lineTo(houseX + 46, houseY - 34);
    ctx.lineTo(houseX + 102, houseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(houseX + 66, houseY - 52, 10, 26);
    const windowAlpha = 0.9 * (1 - dim * 0.8);
    ctx.fillStyle = blendAlpha(PALETTE.windowLit, dim, windowAlpha);
    ctx.fillRect(houseX + 20, houseY + 22, 22, 26);
    // Chimney smoke: three slow puffs rising and fading.
    for (let i = 0; i < 3; i += 1) {
      const cycle = ((state.time * 0.06 + i / 3) % 1);
      const px = houseX + 71 + cycle * 26;
      const py = houseY - 56 - cycle * 46;
      ctx.globalAlpha = 0.16 * (1 - cycle) * (1 - dim * 0.5);
      ctx.fillStyle = '#cfc8de';
      ctx.beginPath();
      ctx.arc(px, py, 7 + cycle * 9, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawDial(state) {
    const dim = state.dim;
    const cx = DIAL.centreX;
    const cy = DIAL.centreY;

    // The moon's glow, dimming with the scene.
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 170);
    glow.addColorStop(0, blendAlpha(PALETTE.moonGlow, dim, 0.5 * (1 - dim * 0.45)));
    glow.addColorStop(1, blendAlpha(PALETTE.moonGlow, dim, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 180, cy - 180, 360, 360);

    // The beam: a soft wedge turning with the dial, pointing at the stars.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.dialAngle);
    ctx.fillStyle = blendAlpha(PALETTE.beam, dim, 0.15);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, DIAL.starRadius + 34, -DIAL.beamHalfWidth, DIAL.beamHalfWidth);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // The dial ring and its eight slow slats.
    ctx.strokeStyle = blend(PALETTE.dialRing, dim);
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, cy, DIAL.ringRadius, 0, TWO_PI);
    ctx.stroke();
    for (let i = 0; i < DIAL.slats; i += 1) {
      const angle = state.dialAngle + (i / DIAL.slats) * TWO_PI;
      const x = cx + Math.cos(angle) * DIAL.ringRadius;
      const y = cy + Math.sin(angle) * DIAL.ringRadius;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = blend(PALETTE.slat, dim);
      roundRect(ctx, -11, -24, 22, 48, 10);
      ctx.fill();
      ctx.restore();
    }

    // The little moon at the centre, with three sleepy craters.
    ctx.fillStyle = blend(PALETTE.moon, dim);
    ctx.beginPath();
    ctx.arc(cx, cy, DIAL.moonRadius, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = blendAlpha(PALETTE.moonGlow, dim, 0.35);
    for (const [ox, oy, r] of [[-20, -12, 11], [16, 14, 14], [4, -26, 8]]) {
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, r, 0, TWO_PI);
      ctx.fill();
    }

    // The three drowsy stars around the dial.
    for (let i = 0; i < state.stars.length; i += 1) {
      const star = state.stars[i];
      const x = cx + Math.cos(star.angle) * DIAL.starRadius;
      const y = cy + Math.sin(star.angle) * DIAL.starRadius;
      const isNext = !star.settled && state.stars.findIndex((s) => !s.settled) === i;
      const pulse = isNext ? 0.55 + 0.35 * Math.sin(state.time * 1.4) : 0;
      if (star.settled) {
        const ember = ctx.createRadialGradient(x, y, 2, x, y, 64);
        ember.addColorStop(0, blendAlpha(PALETTE.starLit, dim, 0.55 * star.glow));
        ember.addColorStop(1, blendAlpha(PALETTE.starLit, dim, 0));
        ctx.fillStyle = ember;
        ctx.fillRect(x - 70, y - 70, 140, 140);
        ctx.fillStyle = blendAlpha(PALETTE.starLit, dim, 0.95);
        drawStarShape(ctx, x, y, 26);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.35 + pulse * 0.55;
        ctx.fillStyle = blend(PALETTE.starLit, dim);
        drawStarShape(ctx, x, y, isNext ? 24 : 19);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = blend(PALETTE.starDim, dim);
        ctx.lineWidth = 1.5;
        drawStarShape(ctx, x, y, isNext ? 24 : 19);
        ctx.stroke();
      }
    }
  }

  function drawSettledDots(state) {
    for (let i = 0; i < 3; i += 1) {
      const x = 608 + i * 32;
      const y = 46;
      if (i < state.settledCount) {
        ctx.fillStyle = blendAlpha(PALETTE.starLit, state.dim, 0.95);
        drawStarShape(ctx, x, y, 9);
        ctx.fill();
      } else {
        ctx.strokeStyle = blendAlpha(PALETTE.starDim, state.dim, 0.8);
        ctx.lineWidth = 1.5;
        drawStarShape(ctx, x, y, 8);
        ctx.stroke();
      }
    }
  }

  function drawVignette(state) {
    const dim = state.dim;
    const vignette = ctx.createRadialGradient(640, 360, 260, 640, 360, 720);
    vignette.addColorStop(0, 'rgba(4,6,16,0)');
    vignette.addColorStop(1, `rgba(4,6,16,${0.3 + dim * 0.4})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawText(text, x, y, font, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
  }

  function drawButton(label, x, y, w, h, dim) {
    ctx.fillStyle = blendAlpha(PALETTE.slat, dim, 0.16);
    roundRect(ctx, x, y, w, h, 27);
    ctx.fill();
    ctx.strokeStyle = blendAlpha(PALETTE.text, dim, 0.55);
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, h, 27);
    ctx.stroke();
    drawText(label, x + w / 2, y + h / 2 + 1, `22px ${FONT_BODY}`, blend(PALETTE.text, dim), 0.95);
    return { x, y, w, h };
  }

  function drawMute(state, muted) {
    const label = muted ? '♪ off' : '♪ on';
    drawText(label, 1224, 30, `15px ${FONT_BODY}`, blend(PALETTE.mutedText, state.dim), 0.85);
    hitAreas.mute = { x: 1188, y: 12, w: 72, h: 36 };
  }

  function drawTitle(state, muted) {
    const dim = state.dim;
    drawText('Lullock', 640, 118, `64px ${FONT_TITLE}`, blend(PALETTE.text, dim));
    drawText('the bedtime puzzle that dims you to sleep', 640, 162, `20px ${FONT_BODY}`, blend(PALETTE.mutedText, dim), 0.95);
    drawText('Turn the dial. Settle the three stars. Drift to sleep.', 640, 560, `18px ${FONT_BODY}`, blend(PALETTE.text, dim), 0.9);
    hitAreas.begin = drawButton('Begin', 540, 596, 200, 54, dim);
    drawText('or press Space', 640, 668, `14px ${FONT_BODY}`, blend(PALETTE.mutedText, dim), 0.8);
    drawMute(state, muted);
  }

  function drawPlayHint(state) {
    const dim = state.dim;
    const lines = [
      'Turn the dial to the glowing star — rest the beam there a moment.',
      'One star settled. The room is dimming.',
      'Two stars settled. Almost night.',
    ];
    const hint = lines[Math.min(state.settledCount, 2)];
    drawText(hint, 640, 664, `17px ${FONT_BODY}`, blend(PALETTE.text, dim), 0.9);
    drawText('drag slowly, or use ← →', 640, 692, `14px ${FONT_BODY}`, blend(PALETTE.mutedText, dim), 0.75);
  }

  function drawBreath(state) {
    const dim = state.dim;
    const cue = breathAt(state.breathTime);
    const radius = 62 + cue.fullness * 108;
    // The breath circle, swelling and shrinking with the words, centred on the
    // moon itself: the moon is the heart of the breath now.
    const halo = ctx.createRadialGradient(640, 348, 10, 640, 348, radius + 60);
    halo.addColorStop(0, blendAlpha(PALETTE.beam, dim, 0.22));
    halo.addColorStop(1, blendAlpha(PALETTE.beam, dim, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(640 - radius - 70, 348 - radius - 70, (radius + 70) * 2, (radius + 70) * 2);
    ctx.strokeStyle = blendAlpha(PALETTE.starLit, dim, 0.85);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, 348, radius, 0, TWO_PI);
    ctx.stroke();
    drawText(cue.word, 640, 348, `38px ${FONT_TITLE}`, blend(PALETTE.text, dim));
    drawText(`breath ${cue.breath} of ${BREATH.breaths}`, 640, 540, `16px ${FONT_BODY}`, blend(PALETTE.mutedText, dim), 0.85);
    for (let i = 0; i < BREATH.breaths; i += 1) {
      const x = 608 + i * 32;
      if (i < cue.breath) {
        ctx.fillStyle = blendAlpha(PALETTE.starLit, dim, 0.9);
        ctx.beginPath();
        ctx.arc(x, 576, 5, 0, TWO_PI);
        ctx.fill();
      } else {
        ctx.strokeStyle = blendAlpha(PALETTE.starDim, dim, 0.8);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, 576, 5, 0, TWO_PI);
        ctx.stroke();
      }
    }
  }

  function drawGoodnight(state, muted) {
    const dim = state.dim;
    drawText('Goodnight.', 640, 250, `52px ${FONT_TITLE}`, blend(PALETTE.text, dim));
    drawText('The room is dark. Sleep well.', 640, 306, `19px ${FONT_BODY}`, blend(PALETTE.mutedText, dim), 0.95);
    hitAreas.again = drawButton('Begin again', 530, 380, 220, 54, dim);
    drawText('or press Space', 640, 462, `14px ${FONT_BODY}`, blend(PALETTE.mutedText, dim), 0.8);
    drawMute(state, muted);
  }

  return {
    hitAreas,
    draw(state, screen, muted) {
      hitAreas.begin = null;
      hitAreas.again = null;
      hitAreas.mute = null;
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawSky(state);
      drawHillAndHouse(state);
      if (screen === PHASE_TITLE) {
        drawDial(state);
        drawVignette(state);
        drawTitle(state, muted);
        return;
      }
      if (screen === PHASE_BREATH) {
        // The dial fades to a whisper behind the breath circle, so the words
        // stay readable over the dark sky instead of the bright moon.
        ctx.save();
        ctx.globalAlpha = 0.32;
        drawDial(state);
        ctx.restore();
      } else {
        drawDial(state);
      }
      drawVignette(state);
      if (screen === PHASE_PLAY) {
        drawSettledDots(state);
        drawPlayHint(state);
        drawMute(state, muted);
      } else if (screen === PHASE_BREATH) {
        drawBreath(state);
        drawMute(state, muted);
      } else if (screen === PHASE_GOODNIGHT) {
        drawGoodnight(state, muted);
      }
    },
  };
}
