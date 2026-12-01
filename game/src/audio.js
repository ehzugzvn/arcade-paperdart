// audio.js — WebAudio synthesised bleeps, no audio files. The AudioContext is
// created lazily on the first user input and every call is guarded, so a
// browser without audio never breaks the game. M toggles mute.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (err) { /* audio is cosmetic; never fail the game */ }
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    try {
      this.ensure();
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (err) { /* ignore */ }
  }

  spark() { this._tone(880, 0.12, 'sine', 0.16, 1320); }
  graze() { this._tone(2400, 0.05, 'square', 0.05); }
  thread() {
    this._tone(523, 0.14, 'triangle', 0.18);
    setTimeout(() => this._tone(659, 0.14, 'triangle', 0.18), 90);
    setTimeout(() => this._tone(784, 0.22, 'triangle', 0.2), 180);
  }
  loss() { this._tone(160, 0.4, 'sawtooth', 0.22, 55); }
  gameOver() {
    this._tone(392, 0.25, 'triangle', 0.18, 370);
    setTimeout(() => this._tone(311, 0.3, 'triangle', 0.18, 294), 220);
    setTimeout(() => this._tone(233, 0.5, 'triangle', 0.2, 220), 460);
  }
  wave() { this._tone(440, 0.1, 'triangle', 0.12, 660); }
  click() { this._tone(660, 0.06, 'sine', 0.1); }
}
