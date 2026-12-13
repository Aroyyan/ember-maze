// Procedural Web Audio sound effects. No audio files are loaded, so the game
// remains fully offline and every sound is synthesized at the moment it plays.

export function createAudioEngine() {
  let context = null;
  let master = null;
  let muted = false;
  let stepSide = 0;

  function ensureContext() {
    if (context) return context;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.72;
    master.connect(context.destination);
    return context;
  }

  function unlock() {
    const audio = ensureContext();
    if (audio?.state === 'suspended') void audio.resume();
  }

  function tone({
    frequency,
    endFrequency = frequency,
    type = 'sine',
    duration = 0.16,
    volume = 0.16,
    delay = 0,
  }) {
    if (muted) return;
    const audio = ensureContext();
    if (!audio || !master) return;
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFrequency),
      start + duration,
    );
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function noise({ duration = 0.08, volume = 0.08, delay = 0, frequency = 900 }) {
    if (muted) return;
    const audio = ensureContext();
    if (!audio || !master) return;
    const start = audio.currentTime + delay;
    const buffer = audio.createBuffer(1, audio.sampleRate * duration, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length);
    }
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master && context) {
        master.gain.setTargetAtTime(muted ? 0 : 0.72, context.currentTime, 0.015);
      }
      return muted;
    },
    step() {
      stepSide = 1 - stepSide;
      noise({
        duration: 0.055,
        volume: 0.045,
        frequency: stepSide ? 720 : 590,
      });
      tone({
        frequency: stepSide ? 132 : 118,
        endFrequency: 82,
        type: 'triangle',
        duration: 0.07,
        volume: 0.035,
      });
    },
    bump() {
      tone({
        frequency: 96,
        endFrequency: 58,
        type: 'triangle',
        duration: 0.11,
        volume: 0.09,
      });
      noise({ duration: 0.05, volume: 0.035, frequency: 360 });
    },
    key() {
      [659.25, 880, 1318.51].forEach((frequency, index) => {
        tone({
          frequency,
          type: 'sine',
          duration: 0.22,
          volume: 0.13,
          delay: index * 0.075,
        });
      });
    },
    locked() {
      tone({
        frequency: 164.81,
        endFrequency: 130.81,
        type: 'square',
        duration: 0.16,
        volume: 0.055,
      });
      tone({
        frequency: 155.56,
        endFrequency: 116.54,
        type: 'square',
        duration: 0.18,
        volume: 0.045,
        delay: 0.09,
      });
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        tone({
          frequency,
          type: 'triangle',
          duration: 0.42,
          volume: 0.14,
          delay: index * 0.11,
        });
        tone({
          frequency: frequency * 2,
          type: 'sine',
          duration: 0.3,
          volume: 0.045,
          delay: index * 0.11,
        });
      });
      noise({ duration: 0.35, volume: 0.025, frequency: 5200, delay: 0.08 });
    },
    click() {
      tone({ frequency: 440, endFrequency: 660, duration: 0.07, volume: 0.06 });
    },
  };
}
