'use strict';
// The short synth score and effects run entirely in Web Audio.
class Sound {
  constructor() {
    this.step = 0;
    this.next = 0;
  }
  unlock() {
    const Engine = window.AudioContext || window.webkitAudioContext;
    if (!Engine) return;
    if (!this.ctx) {
      try {
        this.ctx = new Engine();
      } catch {
        // Some embedded browsers disallow audio. Leave the game playable.
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.48;
      this.master.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.7, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  tone(f, end, len, vol, wave = 'sine', delay = 0) {
    const c = this.ctx,
      t = c.currentTime + delay;
    let source, output;
    if (wave === 'noise') {
      source = c.createBufferSource();
      source.buffer = this.noise;
      output = c.createBiquadFilter();
      output.type = 'lowpass';
      source.connect(output);
    } else {
      source = output = c.createOscillator();
      source.type = wave;
    }
    output.frequency.setValueAtTime(f, t);
    output.frequency.exponentialRampToValueAtTime(end, t + len);
    const amp = c.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
    source.start(t);
    source.stop(t + len + 0.01);
    output.connect(amp);
    amp.connect(this.master);
  }
  play(name) {
    if (!this.ctx || this.muted) return;
    const note = (...args) => this.tone(...args);
    switch (name) {
      case 'jump':
        note(194, 550, 0.18, 0.14, 'triangle');
        break;
      case 'whoosh':
        note(1350, 230, 0.135, 0.27, 'noise');
        break;
      case 'swing':
        note(3200, 340, 0.23, 0.35, 'noise');
        break;
      case 'smash':
      case 'boom':
      case 'hurt':
      case 'hit':
        note(200, 34, name === 'hit' ? 0.18 : 0.35, 0.84);
        note(name === 'hurt' ? 900 : 3400, 118, 0.25, 0.69, 'noise');
        if (name === 'smash' || name === 'boom') note(92, 30, 0.35, 0.38, 'triangle', 0.047);
        break;
      case 'fury':
        note(82, 740, 0.35, 0.25, 'sawtooth');
        note(3800, 130, 0.58, 0.5, 'noise', 0.12);
        break;
      case 'warning':
        note(280, 138, 0.32, 0.2, 'square');
        break;
      case 'select':
        note(625, 882, 0.09, 0.21, 'triangle');
        break;
      case 'lost':
        [330, 294, 261, 164].forEach((n, i) => note(n, n * 0.9, 0.5, 0.22, 'triangle', i * 0.18));
        break;
      case 'start':
      case 'wave':
        this.next = 0;
        this.step = 0;
        note(122, 36, 0.48, 0.6);
        break;
      case 'clear':
      case 'charged':
      case 'pickup':
        (name === 'clear'
          ? [330, 494, 659, 830, 988]
          : name === 'charged'
            ? [494, 659, 988]
            : [660, 990]
        ).forEach((n, i) => note(n, n, 0.24, 0.22, 'triangle', i * 0.09));
        break;
    }
  }
  beat(stage) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.next < now - 0.05) this.next = now;
    const interval = 15 / (108 + stage * 8);
    while (this.next < now + 0.09) {
      const i = this.step % 16,
        bar = (this.step >> 4) % 8,
        d = Math.max(0, this.next - now);
      const root = [55, 55, 65.41, 49, 55, 55, 73.42, 49][bar];
      if ([0, 3, 6, 10, 12, 15].includes(i)) this.tone(147, 35, 0.26, 0.51, 'sine', d);
      if (i === 4 || i === 12) this.tone(3800, 580, 0.185, 0.29, 'noise', d);
      if (i % 2 === 0 || i === 15) this.tone(9800, 6500, 0.055, 0.07, 'noise', d);
      if ([0, 2, 3, 6, 8, 11, 14].includes(i)) {
        const bass = root * (i % 3 === 2 ? 2 : 1);
        this.tone(bass, bass, 0.21, 0.21, 'triangle', d);
        this.tone(bass * 2, bass * 2, 0.1, 0.055, 'sawtooth', d);
      }
      if (bar % 2 && [1, 3, 7, 10, 14].includes(i)) {
        const pitch =
          220 * Math.pow(2, [7, 0, 12, 10, 7, 0, 0, 3, 0, 0, 5, 0, 0, 0, bar === 7 ? -2 : 0][i] / 12);
        this.tone(pitch, pitch, 0.27, 0.054, 'square', d);
      }
      this.step++;
      this.next += interval;
    }
  }
  mute(value) {
    this.muted = value;
    if (this.master) this.master.gain.setTargetAtTime(value ? 0 : 0.48, this.ctx.currentTime, 0.01);
  }
}
