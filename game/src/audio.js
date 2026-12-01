// All sound is synthesised with WebAudio oscillators — no audio files, no
// network. The mixer is created lazily on the first user gesture, so the
// page never tries to play before the browser allows it.

export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** One short tone: frequency slides from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, type, volume, when = 0) {
    if (muted || !ensure()) return;
    if (context.state === 'suspended') void context.resume();
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  /** A burst of filtered noise, for the hit thud and the dash swoosh. */
  function noise(seconds, volume, lowpass) {
    if (muted || !ensure()) return;
    if (context.state === 'suspended') void context.resume();
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 45;
      tone(base, base * 1.5, 0.12, 'sine', 0.5);
      tone(base * 2, base * 2.4, 0.1, 'triangle', 0.25, 0.05);
    },
    nearMiss() {
      tone(1400, 500, 0.14, 'sawtooth', 0.12);
    },
    hit() {
      noise(0.25, 0.6, 900);
      tone(160, 55, 0.3, 'square', 0.4);
    },
    dash() {
      noise(0.16, 0.25, 2400);
    },
    shield() {
      tone(330, 660, 0.18, 'triangle', 0.35);
      tone(660, 990, 0.18, 'triangle', 0.25, 0.09);
    },
    waveClear() {
      tone(523, 523, 0.12, 'triangle', 0.4);
      tone(659, 659, 0.12, 'triangle', 0.4, 0.12);
      tone(784, 784, 0.22, 'triangle', 0.45, 0.24);
    },
    gameOver() {
      tone(392, 392, 0.18, 'triangle', 0.4);
      tone(311, 311, 0.18, 'triangle', 0.4, 0.18);
      tone(233, 180, 0.4, 'triangle', 0.45, 0.36);
    },
  };
}
