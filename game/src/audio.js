// Tiny synthesized sound effects (WebAudio, no audio files, nothing fetched).
// Every sound is a short oscillator blip so the game stays fully offline.

export function createSfx() {
  const sfx = {
    muted: false,
    ctx: null,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = AC ? new AC() : null;
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, vol, slideTo) {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
        gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur + 0.02);
      } catch {
        // Sound is garnish; a failure here must never break the game.
      }
    },
    click() { this.tone(520, 0.07, 'triangle', 0.05); },
    pickup() { this.tone(660, 0.09, 'sine', 0.07); setTimeout(() => this.tone(880, 0.12, 'sine', 0.07), 70); },
    unlock() { this.tone(392, 0.1, 'triangle', 0.07); setTimeout(() => this.tone(523, 0.14, 'triangle', 0.07), 90); },
    error() { this.tone(180, 0.16, 'sawtooth', 0.04, 120); },
    success() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'sine', 0.08), i * 110));
    },
    step() { this.tone(300, 0.05, 'triangle', 0.03); },
  };
  return sfx;
}
