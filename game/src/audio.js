// Chainforge sound: every effect is synthesized with WebAudio, no audio files.
// A clang for a forged word, a light clink when the chain links, a dull thud
// for a rejected word, and a rising arpeggio for a Grand Forge.
export class ForgeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // Short metallic strike: two detuned partials with a fast decay.
  clang(freq = 620, gain = 0.22, decay = 0.28) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const [f, g] of [[freq, gain], [freq * 2.76, gain * 0.4], [freq * 5.4, gain * 0.16]]) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      amp.gain.setValueAtTime(g, t);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(amp).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + decay + 0.05);
    }
    // A breath of noise for the hammer hit.
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const noiseAmp = ctx.createGain();
    noiseAmp.gain.value = gain * 0.5;
    src.connect(noiseAmp).connect(ctx.destination);
    src.start(t);
  }

  clink() {
    this.clang(1180, 0.1, 0.12);
  }

  thud() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
    amp.gain.setValueAtTime(0.25, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  fanfare() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.clang(f, 0.2, 0.5), i * 90);
    });
  }
}
