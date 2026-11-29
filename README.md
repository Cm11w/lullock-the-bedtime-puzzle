[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Cm11w/lullock-the-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Cm11w/lullock-the-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — the bedtime puzzle that dims you to sleep

A complete, original bedtime puzzle for the [make.fun Lullock bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95): one slow session, one moon dial, three drowsy stars — and a room that grows darker and quieter until all that is left is your breath.

## How a session goes

1. **Turn the dial.** Drag the moon dial slowly, or use ← →. The dial turns at its own gentle pace — no matter how fast your hand moves, it only ever glides.
2. **Settle the three stars.** Rest the moon's beam on the glowing star for a moment and it settles, with a soft chime. Each settled star dims the room one step and quiets the hum one step: dusk → twilight → deep evening → night, with the night's stars coming out as the room darkens.
3. **Breathe.** When the third star settles, the dial fades and a slow circle breathes with you — in for four seconds, out for six, three breaths — then the room says goodnight.

There is no score, no timer, no fail state and no fast action. The whole point is a calm wind-down for an adult who plays to switch off.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No install, no network requests, no build step — `game/` is plain static files. `M` toggles the sound (a low synthesised hum and a soft chime, made with WebAudio; nothing is downloaded). `Space` begins, or begins again after goodnight.

## Layout

```
main.ts                 hand-in program (Node 22, stdlib only)
vendor/makefun-game.ts  kit library, unchanged
game/                   the playable game, static files only
  index.html            page shell: canvas + screen-reader status line
  src/config.js         every tuning number and colour
  src/random.js         seeded RNG (same seed, same sky)
  src/world.js          the puzzle: dial, stars, dimming, phases
  src/input.js          drag, keys and taps
  src/audio.js          the hum and the chime (WebAudio, no files)
  src/dim.js            the slow slide from dusk to night
  src/render.js         everything the player sees
  src/breath.js         the closing breathing cue
  src/shots.js          the four screenshot scenes
  src/main.js           boot and the one loop
screenshots/           1-start, 2-settle, 3-dim, 4-breath
```

## Screenshots

Taken from the game's own code with `?shot=<name>&seed=1` (see `shots.json`):

1. `1-start.jpg` — the session opens at dusk: the dial, the three waiting stars, the little moon.
2. `2-settle.jpg` — one star settled, the room already dimming.
3. `3-dim.jpg` — two stars settled, deep twilight, the night's stars coming out.
4. `4-breath.jpg` — the closing breathing cue: "Breathe out…", the circle wide, the room dark.

## How it was built

Every file of the game was written for this bounty, from the brief, in this session. The screenshots are real renders of the app's own code, staged deterministically (`?shot=start|settle|dim|breath&seed=1` plays the real rules forward from a fresh world), so the same seed always gives the same frame.
