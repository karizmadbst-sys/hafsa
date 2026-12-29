/**
 * Zero-dependency Web Audio API romantic music-box & soft piano synthesizer.
 * Never auto-plays before user interaction.
 */

class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private intervalId: number | null = null;
  private isPlaying = false;
  private volume = 0.28;
  private stepIndex = 0;
  private musicMood: "default" | "italian" = "default";

  // Warm romantic Italian 3/4 mandolin-style waltz progression (A minor / D minor / E7 / C / G)
  private readonly italianMelody: Array<{ note: number; bass?: number; chord?: number[]; dur: number }> = [
    // Am
    { note: 659.25, bass: 110.0, chord: [220.0, 261.63, 329.63], dur: 1.05 },
    { note: 523.25, dur: 0.65 },
    { note: 587.33, dur: 0.65 },
    { note: 659.25, dur: 1.15 },
    // Dm
    { note: 698.46, bass: 146.83, chord: [293.66, 349.23, 440.0], dur: 1.05 },
    { note: 659.25, dur: 0.65 },
    { note: 587.33, dur: 0.65 },
    { note: 523.25, dur: 1.15 },
    // E7 -> Am
    { note: 493.88, bass: 164.81, chord: [246.94, 329.63, 415.3], dur: 1.05 },
    { note: 587.33, dur: 0.65 },
    { note: 659.25, dur: 0.65 },
    { note: 830.61, dur: 1.05 },
    { note: 880.0, bass: 110.0, chord: [220.0, 261.63, 329.63], dur: 1.5 },
    // G -> C
    { note: 783.99, bass: 196.0, chord: [246.94, 293.66, 392.0], dur: 1.05 },
    { note: 698.46, dur: 0.65 },
    { note: 659.25, dur: 0.65 },
    { note: 523.25, bass: 130.81, chord: [261.63, 329.63, 392.0], dur: 1.4 },
    // Dm -> E7
    { note: 587.33, bass: 146.83, chord: [293.66, 349.23, 440.0], dur: 1.05 },
    { note: 523.25, dur: 0.65 },
    { note: 493.88, dur: 0.65 },
    { note: 659.25, bass: 164.81, chord: [246.94, 329.63, 415.3], dur: 1.5 },
  ];

  // Gentle waltz/music-box progression in F major / D minor (frequencies in Hz)
  private readonly melody: Array<{ note: number; bass?: number; chord?: number[]; dur: number }> = [
    // Phrase 1 (Fmaj7)
    { note: 523.25, bass: 174.61, chord: [261.63, 329.63, 440.0], dur: 1.6 },
    { note: 659.25, dur: 0.8 },
    { note: 587.33, dur: 0.8 },
    { note: 523.25, dur: 1.6 },
    // Phrase 2 (Dm9)
    { note: 440.0, bass: 146.83, chord: [220.0, 261.63, 329.63], dur: 1.6 },
    { note: 523.25, dur: 0.8 },
    { note: 587.33, dur: 0.8 },
    { note: 659.25, dur: 1.6 },
    // Phrase 3 (Bbmaj7)
    { note: 698.46, bass: 116.54, chord: [233.08, 293.66, 349.23, 440.0], dur: 1.6 },
    { note: 659.25, dur: 0.8 },
    { note: 587.33, dur: 0.8 },
    { note: 440.0, dur: 1.6 },
    // Phrase 4 (C9sus4 -> C7)
    { note: 523.25, bass: 130.81, chord: [261.63, 293.66, 349.23], dur: 1.6 },
    { note: 440.0, dur: 0.8 },
    { note: 392.0, dur: 0.8 },
    { note: 523.25, dur: 1.8 },
    // Phrase 5 (Fmaj7 high lift)
    { note: 783.99, bass: 174.61, chord: [261.63, 329.63, 440.0], dur: 1.6 },
    { note: 698.46, dur: 0.8 },
    { note: 659.25, dur: 0.8 },
    { note: 587.33, dur: 1.6 },
    // Phrase 6 (Am7)
    { note: 659.25, bass: 110.0, chord: [220.0, 261.63, 329.63], dur: 1.6 },
    { note: 523.25, dur: 0.8 },
    { note: 440.0, dur: 0.8 },
    { note: 587.33, dur: 1.6 },
    // Phrase 7 (Gm7 -> C)
    { note: 587.33, bass: 196.0, chord: [233.08, 293.66, 349.23], dur: 1.6 },
    { note: 523.25, dur: 0.8 },
    { note: 440.0, dur: 0.8 },
    { note: 349.23, bass: 130.81, chord: [261.63, 329.63, 392.0], dur: 2.2 },
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private playTone(freq: number, startTime: number, duration: number, gainAmt: number, type: OscillatorType) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(freq * 4, 3400), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 400), startTime + duration);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainAmt, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.08);
    osc2.stop(startTime + duration + 0.08);
  }

  public start(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (this.isPlaying) return true;
    this.isPlaying = true;
    this.scheduleStep();
    this.intervalId = window.setInterval(() => {
      if (this.isPlaying) this.scheduleStep();
    }, 820);
    return true;
  }

  private scheduleStep() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const isIt = this.musicMood === "italian";
    const list = isIt ? this.italianMelody : this.melody;
    const item = list[this.stepIndex % list.length];
    this.stepIndex += 1;

    const now = ctx.currentTime + 0.02;
    this.playTone(item.note, now, item.dur * (isIt ? 1.0 : 1.35), isIt ? 0.2 : 0.22, "triangle");
    if (isIt) {
      // Gentle mandolin double-pluck shimmer
      this.playTone(item.note, now + 0.11, item.dur * 0.6, 0.11, "sine");
    }

    if (item.bass) {
      this.playTone(item.bass, now, isIt ? 2.1 : 2.9, 0.14, "sine");
    }
    if (item.chord) {
      item.chord.forEach((f, idx) => {
        this.playTone(f, now + idx * (isIt ? 0.08 : 0.055), isIt ? 1.7 : 2.5, 0.06, "sine");
      });
    }
  }

  public setMusicMood(mood: "default" | "italian") {
    if (this.musicMood === mood) return;
    this.musicMood = mood;
    this.stepIndex = 0;
  }

  public stop() {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  public setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  /** Soft filtered noise rain bed for the One Umbrella 3D scene */
  public setRainAmbience(enabled: boolean) {
    if (!enabled) {
      if (this.rainSource) {
        try {
          this.rainSource.stop();
        } catch {
          // ignore
        }
        this.rainSource.disconnect();
        this.rainSource = null;
      }
      if (this.rainGain) {
        this.rainGain.disconnect();
        this.rainGain = null;
      }
      return;
    }
    const ctx = this.ensureContext();
    const master = this.masterGain;
    if (!ctx || !master) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (this.rainSource) return;

    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Gentle pink-ish noise
      data[i] = (lastOut + 0.08 * white) / 1.08;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    filter.Q.setValueAtTime(0.6, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();

    this.rainSource = src;
    this.rainGain = gain;
  }

  /** Soft firework burst shimmer + warm low pop */
  public playFireworkPop() {
    const ctx = this.ensureContext();
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== "running") return;
    const now = ctx.currentTime;

    // Soft low bloom thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.28);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.36);

    // Filtered crackle shimmer
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(2200, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.09, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    noise.start(now);
  }

  /** Delicate harp/lantern twinkle SFX for lantern release, petals, or dance cue */
  public playSceneEffect(effect: "petal" | "lantern" | "sparkle" | "umbrella") {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + 0.01;
    const freqs =
      effect === "lantern"
        ? [523.25, 659.25, 783.99, 1046.5]
        : effect === "petal"
          ? [698.46, 880.0, 1046.5]
          : effect === "umbrella"
            ? [392.0, 523.25, 659.25]
            : [587.33, 739.99, 880.0, 1174.66];
    freqs.forEach((f, idx) => {
      this.playTone(f, now + idx * 0.075, 1.1, 0.11, "sine");
    });
  }

  /** Soft celebratory chime for rose acceptance, candle wish, or envelope open */
  public playChime(type: "rose" | "wish" | "envelope" = "rose") {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + 0.02;
    const notes =
      type === "wish"
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : type === "envelope"
          ? [392.0, 493.88, 587.33, 783.99]
          : [440.0, 554.37, 659.25, 880.0];
    notes.forEach((freq, i) => {
      this.playTone(freq, now + i * 0.09, 1.4, 0.16, "triangle");
    });
  }
}

export const romanticAudio = new RomanticAudioEngine();
