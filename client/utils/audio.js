export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.engine = null;
    this.fire = null;
    this.enabled = false;
    window.addEventListener('pointerdown', () => this._init(), { once: true });
  }

  _init() {
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
    if (!this.ctx) return;
    this.enabled = true;
    // engine hum
    this.engine = this.ctx.createOscillator();
    this.engine.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engine.connect(this.engineGain).connect(this.ctx.destination);
    this.engine.start();
    this.setEngine(0);
    // fire click
    this.fire = this.ctx.createOscillator();
    this.fire.type = 'square';
    this.fireGain = this.ctx.createGain();
    this.fire.connect(this.fireGain).connect(this.ctx.destination);
    this.fire.start();
    this.fireGain.gain.value = 0;
  }

  setEngine(throttle01) {
    if (!this.enabled) return;
    const freq = 60 + throttle01 * 180;
    this.engine.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.05);
    this.engineGain.gain.setTargetAtTime(0.02 + throttle01 * 0.08, this.ctx.currentTime, 0.1);
  }

  pulseFire() {
    if (!this.enabled) return;
    const now = this.ctx.currentTime;
    this.fire.frequency.setValueAtTime(800, now);
    this.fireGain.gain.cancelScheduledValues(now);
    this.fireGain.gain.setValueAtTime(0.08, now);
    this.fireGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
  }
}
