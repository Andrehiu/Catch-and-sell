/** All sound is made in code with Web Audio: no files, nothing to download. Starts on the first tap, as phones require. */
export type Sound = 'tap' | 'cast' | 'splash' | 'nibble' | 'bite' | 'click' | 'catch' | 'perfect' | 'legend' | 'lost' | 'coin' | 'buy' | 'letter' | 'goal';

const note = (semi: number) => 440 * 2 ** (semi / 12);
/** Pentatonic scales: day in C major, night in A minor, an octave down. */
const DAY = [-9, -7, -5, -2, 0, 3, 5, 7];
const NIGHT = [-24, -21, -19, -17, -14, -12, -9, -7];

export class Audio {
  private ctx: AudioContext | null = null;
  private sfx!: GainNode;
  private music!: GainNode;
  private nextNote = 0;
  private step = 3;
  private bar = 0;
  soundOn = true;
  musicOn = true;
  night = false;

  /** Call from a tap. */
  unlock(): void {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.sfx = this.ctx.createGain();
        this.sfx.gain.value = 0.5;
        this.sfx.connect(this.ctx.destination);
        this.music = this.ctx.createGain();
        this.music.gain.value = 0.16;
        const echo = this.ctx.createDelay(1), back = this.ctx.createGain();
        echo.delayTime.value = 0.42;
        back.gain.value = 0.34;
        this.music.connect(this.ctx.destination);
        this.music.connect(echo).connect(back).connect(echo);
        back.connect(this.ctx.destination);
      }
      if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume();
    } catch {
      this.ctx = null; // no audio on this device: the game is silent
    }
  }

  pause(hidden: boolean): void {
    if (!this.ctx) return;
    void (hidden ? this.ctx.suspend() : this.ctx.resume());
  }

  private tone(out: AudioNode, freq: number, at: number, len: number, vol: number, type: OscillatorType = 'sine', slideTo?: number): void {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + len);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + len + 0.02);
  }

  private noise(at: number, len: number, vol: number, from: number, to: number): void {
    const c = this.ctx!, buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf;
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(at);
  }

  play(s: Sound): void {
    if (!this.ctx || !this.soundOn || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime, out = this.sfx;
    const run = (semis: number[], gap: number, len: number, vol: number, type: OscillatorType = 'triangle') => semis.forEach((n, i) => this.tone(out, note(n), t + i * gap, len, vol, type));
    switch (s) {
      case 'tap': this.tone(out, 520, t, 0.06, 0.12, 'triangle', 380); break;
      case 'cast': this.noise(t, 0.3, 0.3, 500, 2400); break;
      case 'splash': this.noise(t, 0.35, 0.4, 1800, 350); this.tone(out, 300, t, 0.18, 0.15, 'sine', 110); break;
      case 'nibble': this.tone(out, 230, t, 0.09, 0.14, 'sine', 170); break;
      case 'bite': this.noise(t, 0.2, 0.35, 1400, 400); run([3, 10], 0.08, 0.2, 0.32); break;
      case 'click': this.tone(out, 1500, t, 0.025, 0.05, 'square'); break;
      case 'catch': run([-9, -5, -2, 3], 0.08, 0.32, 0.26); break;
      case 'perfect': run([-9, -5, -2, 3, 7, 10], 0.07, 0.4, 0.26); break;
      case 'legend': run([-21, -9, -5, -2, 3, 7, 10, 15], 0.13, 0.9, 0.28); break;
      case 'lost': run([-4, -9], 0.15, 0.35, 0.16, 'sine'); break;
      case 'coin': run([14, 19], 0.06, 0.16, 0.1); break;
      case 'buy': run([-2, 3, 7], 0.07, 0.3, 0.24); this.noise(t, 0.12, 0.15, 900, 500); break;
      case 'letter': this.noise(t, 0.18, 0.2, 2600, 1300); run([3, 7], 0.12, 0.5, 0.14, 'sine'); break;
      case 'goal': run([3, 7, 10, 15], 0.09, 0.45, 0.2); break;
    }
  }

  /** Slow, never quite repeating tune: a wandering pluck over a soft low note. Call every frame. */
  update(): void {
    const c = this.ctx;
    if (!c || !this.musicOn || c.state !== 'running') return;
    if (this.nextNote < c.currentTime) this.nextNote = c.currentTime + 0.1;
    while (this.nextNote < c.currentTime + 0.4) {
      const scale = this.night ? NIGHT : DAY, beat = this.night ? 0.62 : 0.5;
      if (this.bar % 8 === 0) {
        const root = scale[[0, 3, 2, 4][Math.floor(this.bar / 8) % 4]] - 12;
        this.tone(this.music, note(root), this.nextNote, beat * 7.5, 0.5, 'sine');
        this.tone(this.music, note(root + 7), this.nextNote, beat * 7.5, 0.22, 'sine');
      }
      if (Math.random() < (this.bar % 2 === 0 ? 0.72 : 0.34)) {
        this.step = Math.max(0, Math.min(scale.length - 1, this.step + Math.round(Math.random() * 4 - 2)));
        this.tone(this.music, note(scale[this.step]), this.nextNote, 1.3, 0.5, 'triangle');
      }
      this.bar++;
      this.nextNote += beat;
    }
  }
}
