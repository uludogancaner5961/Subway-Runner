// Tüm sesler WebAudio ile kod üzerinden üretilir (harici ses dosyası gerekmez).
class AudioManager {
  constructor() {
    this.ctx = null; this.muted = false; this.musicVol = 0.5; this.sfxVol = 0.8;
    this.timer = null; this.step = 0; this.nextTime = 0; this.playing = false; this.noiseBuf = null;
  }
  init() {
    if (this.ctx) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.apply();
    } catch (e) { this.ctx = null; }
  }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
  configure({ music, sfx, muted }) {
    if (music !== undefined) this.musicVol = music;
    if (sfx !== undefined) this.sfxVol = sfx;
    if (muted !== undefined) this.muted = muted;
    this.apply();
  }
  apply() {
    if (!this.ctx) return;
    this.master.gain.value = this.muted ? 0 : 1;
    this.musicGain.gain.value = this.musicVol * 0.5;
    this.sfxGain.gain.value = this.sfxVol;
  }
  tone(f, dur, type = 'square', vol = 0.2, when = 0, slideTo = null, dest = null) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + Math.max(0, when);
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, vol, freq, when = 0, dest = null) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + Math.max(0, when);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
    s.start(t); s.stop(t + dur + 0.05);
  }
  sfx(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'coin': this.tone(988, 0.08, 'square', 0.12); this.tone(1319, 0.16, 'square', 0.12, 0.07); break;
      case 'jump': this.tone(280, 0.2, 'sine', 0.25, 0, 640); break;
      case 'slide': this.noise(0.35, 0.3, 1400); break;
      case 'switch': this.tone(520, 0.07, 'triangle', 0.1, 0, 320); break;
      case 'land': this.tone(110, 0.12, 'sine', 0.3, 0, 50); break;
      case 'crash': this.noise(0.7, 0.6, 260); this.tone(140, 0.6, 'sawtooth', 0.3, 0, 40); break;
      case 'power': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.18, i * 0.06)); break;
      case 'click': this.tone(720, 0.05, 'square', 0.09); break;
      case 'buy': [659, 880, 1175].forEach((f, i) => this.tone(f, 0.14, 'square', 0.12, i * 0.08)); break;
      case 'error': this.tone(200, 0.2, 'sawtooth', 0.15, 0, 120); break;
      default: break;
    }
  }
  startMusic() {
    if (!this.ctx || this.playing) return;
    this.playing = true; this.step = 0; this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 80);
  }
  stopMusic() { this.playing = false; if (this.timer) clearInterval(this.timer); this.timer = null; }
  schedule() {
    const c = this.ctx; if (!c) return;
    const stepDur = 60 / 124 / 4;
    while (this.nextTime < c.currentTime + 0.3) {
      this.playStep(this.step, this.nextTime - c.currentTime, stepDur);
      this.nextTime += stepDur; this.step = (this.step + 1) % 64;
    }
  }
  playStep(s, when, d) {
    const prog = [110, 87.31, 130.81, 98];
    const root = prog[Math.floor(s / 16) % 4]; const st = s % 16; const m = this.musicGain;
    if (st % 4 === 0) this.tone(120, 0.12, 'sine', 0.5, when, 45, m);
    if (st % 2 === 0) this.tone(root * (st % 8 === 6 ? 1.5 : 1), d * 1.8, 'sawtooth', 0.16, when, null, m);
    if (st % 2 === 1) this.noise(0.04, 0.12, 9000, when, m);
    const arp = [1, 1.2, 1.5, 1.8];
    this.tone(root * 4 * arp[(st * 3) % 4], d * 0.9, 'triangle', 0.07, when, null, m);
  }
}
export const audio = new AudioManager();
