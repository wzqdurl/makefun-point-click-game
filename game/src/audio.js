// The Clockwork Lighthouse — sound, synthesized, no files.
// Every sound is a few oscillators through the Web Audio API, built lazily
// on the first user gesture (browsers forbid audio before one). Mute is a
// single flag; nothing is ever fetched.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let wind = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    setMuted(m) { muted = m; if (wind) wind.gain.value = m ? 0 : 0.02; },
    blip() { tone(660, 0.07, 'triangle', 0.06); },
    success() {
      tone(523, 0.12, 'triangle', 0.1);
      tone(659, 0.12, 'triangle', 0.1, 0.09);
      tone(784, 0.22, 'triangle', 0.12, 0.18);
    },
    error() { tone(180, 0.25, 'sawtooth', 0.06); tone(140, 0.3, 'sawtooth', 0.05, 0.08); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.13));
      tone(1319, 0.6, 'sine', 0.1, 0.55);
    },
    startWind() {
      const ac = ensure();
      if (!ac || wind) return;
      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
        data[i] = last * 3;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const g = ac.createGain();
      g.gain.value = muted ? 0 : 0.02;
      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start();
      wind = { gain: g.gain };
    },
  };
}
