// Sound, all synthesised with WebAudio — no sound files, no network. A low,
// slow hum that plays under the whole session and quiets as the scene dims,
// and one soft chime each time a star settles. Nothing starts until the
// player first interacts, as browsers require; before that the audio is
// simply silent.

export function createAudio() {
  let context = null;
  let humGain = null;
  let muted = false;
  let dim = 0;

  /** Build the audio graph on the player's first gesture (or do nothing twice). */
  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
    } catch {
      return false;
    }
    // The hum: two low sines, a fifth apart, through a low-pass filter, so it
    // sounds like a room breathing rather than a note being played.
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    humGain = context.createGain();
    humGain.gain.value = 0;
    filter.connect(humGain);
    humGain.connect(context.destination);
    for (const frequency of [110, 164.81]) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      osc.connect(filter);
      osc.start();
    }
    // A third voice, slower and quieter, that sways the hum almost imperceptibly.
    const lfo = context.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(humGain.gain);
    lfo.start();
    applyVolume();
    return true;
  }

  /** The hum's volume: it starts soft and falls away as the scene darkens. */
  function applyVolume() {
    if (context === null || humGain === null) return;
    const level = muted ? 0 : 0.14 * (1 - dim * 0.85);
    humGain.gain.setTargetAtTime(level, context.currentTime, 1.5);
  }

  return {
    /** Call on any player gesture; starts the hum if it can. */
    unlock() {
      ensure();
    },
    /** Tell the hum how dark the scene is (0 to 1). */
    setDim(value) {
      dim = value;
      applyVolume();
    },
    /** One soft chime: a sine and its fifth, fading over four slow seconds. */
    chime() {
      if (!ensure()) return;
      const now = context.currentTime;
      for (const [frequency, level] of [[523.25, 0.12], [783.99, 0.05]]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        const gain = context.createGain();
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(level, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 4);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start(now);
        osc.stop(now + 4.1);
      }
    },
    /** Toggle the sound; returns whether it is muted now. */
    toggleMute() {
      muted = !muted;
      applyVolume();
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
