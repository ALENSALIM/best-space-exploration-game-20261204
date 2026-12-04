// audio.js — every sound is synthesized with WebAudio; no audio files.
// One job: the Reach's voice — engine hum, scan pings, chimes, alarms.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
  }

  // Browsers require a user gesture before audio starts; call from Enter/click.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    // Engine hum: a low sawtooth through a low-pass filter, always running
    // once audio starts; its gain and pitch follow thrust.
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 52;
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 320;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.engineGain) this.engineGain.gain.value = 0;
    return this.muted;
  }

  // Thrust 0..1: hum rises in pitch and volume.
  setThrust(level) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(level * 0.05, t, 0.08);
    this.engineOsc.frequency.setTargetAtTime(52 + level * 46, t, 0.08);
  }

  _tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Scan ping that rises as the ring fills (progress 0..1).
  ping(progress) {
    this._tone(420 + progress * 520, 0.14, 'sine', 0.12);
  }

  // Discovery chime: two bright notes.
  chime() {
    this._tone(660, 0.22, 'sine', 0.16);
    this._tone(990, 0.34, 'sine', 0.14, 0.09);
  }

  // Mission-complete fanfare: four rising notes.
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.4, 'triangle', 0.16, i * 0.12));
  }

  // Flare alarm: two low warning pulses.
  alarm() {
    this._tone(220, 0.3, 'square', 0.07);
    this._tone(220, 0.3, 'square', 0.07, 0.35);
  }

  // Asteroid impact thud.
  thud() {
    this._tone(90, 0.22, 'sine', 0.3, 0, 45);
  }

  // Docking clunk.
  clunk() {
    this._tone(140, 0.12, 'triangle', 0.22, 0, 70);
    this._tone(90, 0.16, 'sine', 0.18, 0.07);
  }

  // Refuel hiss: filtered noise burst.
  hiss() {
    if (!this.ctx || this.muted) return;
    const dur = 0.5;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3200;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.08;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  // Rescue-tug klaxon: three descending blasts.
  klaxon() {
    [440, 440, 330].forEach((f, i) => this._tone(f, 0.28, 'sawtooth', 0.08, i * 0.32));
  }
}
