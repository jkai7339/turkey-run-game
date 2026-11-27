// All sound is synthesised with the Web Audio API: no audio files, no network.
// The context is created on the first player gesture, so browsers allow it.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let stepFlip = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (!context || muted) return;
    try {
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    } catch {
      // Sound is garnish: a failed note never stops the game.
    }
  }

  function noiseBurst(duration, volume, lowpass) {
    if (!context || muted) return;
    try {
      const now = context.currentTime;
      const length = Math.max(1, Math.floor(context.sampleRate * duration));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = context.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(now);
    } catch {
      // See tone(): sound never blocks play.
    }
  }

  /** The turkey's gobble: three quick pitch wobbles. */
  function gobble() {
    if (!ensure()) return;
    [0, 0.14, 0.28].forEach((delay, index) => {
      window.setTimeout(() => tone(index === 2 ? 260 : 320, 0.12, 'sawtooth', 0.16, 140), delay * 1000);
    });
  }

  function footstep() {
    if (!ensure()) return;
    stepFlip = !stepFlip;
    noiseBurst(0.05, stepFlip ? 0.10 : 0.07, 700);
  }

  function jump() {
    if (!ensure()) return;
    noiseBurst(0.12, 0.12, 1200);
    tone(300, 0.14, 'sine', 0.10, 620);
  }

  function pickup() {
    if (!ensure()) return;
    tone(880, 0.09, 'sine', 0.14);
    window.setTimeout(() => tone(1318, 0.12, 'sine', 0.14), 70);
  }

  /** Two-tone alarm when the farmer spots the turkey. */
  function alarm() {
    if (!ensure()) return;
    tone(660, 0.16, 'square', 0.10);
    window.setTimeout(() => tone(520, 0.2, 'square', 0.10), 160);
  }

  function hit() {
    if (!ensure()) return;
    noiseBurst(0.18, 0.22, 500);
    tone(160, 0.22, 'sawtooth', 0.16, 70);
  }

  function hideRustle() {
    if (!ensure()) return;
    noiseBurst(0.3, 0.12, 2000);
  }

  /** A bright little fanfare for the escape. */
  function fanfare() {
    if (!ensure()) return;
    [523, 659, 784, 1047].forEach((frequency, index) => {
      window.setTimeout(() => tone(frequency, 0.22, 'triangle', 0.16), index * 130);
    });
  }

  /** A low sting for being caught. */
  function sting() {
    if (!ensure()) return;
    tone(220, 0.5, 'sawtooth', 0.14, 110);
    window.setTimeout(() => tone(165, 0.6, 'sawtooth', 0.12, 82), 220);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { ensure, gobble, footstep, jump, pickup, alarm, hit, hideRustle, fanfare, sting, toggleMute, isMuted };
}
