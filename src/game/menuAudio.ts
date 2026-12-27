/**
 * AAA Main Menu procedural Web Audio engine:
 * - Crisp UI hover tick (debounced) & confirm click
 * - Smooth page transition breath
 * - Original atmospheric stadium anthem theme (strings pad + warm piano arpeggio + sub pulse)
 * - Strictly honors user settings (soundEnabled, soundVolume, menuMusicEnabled);
 *   never auto-plays if muted or disabled by user.
 */
class MainMenuAudioController {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private enabled = true;
  private musicEnabled = true;
  private volume = 0.72;
  private lastHoverMs = 0;
  private musicInterval: number | null = null;
  private musicStep = 0;
  private unlockedByGesture = false;

  public configure(enabled: boolean, volume: number, musicEnabled = true): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.musicEnabled = musicEnabled;

    if (this.ctx && this.sfxGain && this.musicGain) {
      const now = this.ctx.currentTime;
      const effectiveSfx = this.enabled ? this.volume : 0;
      const effectiveMusic = this.enabled && this.musicEnabled ? this.volume * 0.34 : 0;
      this.sfxGain.gain.setTargetAtTime(effectiveSfx, now, 0.06);
      this.musicGain.gain.setTargetAtTime(effectiveMusic, now, 0.14);
    }

    if (!this.enabled || !this.musicEnabled || this.volume <= 0.005) {
      this.stopMusicLoop();
    } else if (this.unlockedByGesture && this.ctx?.state === 'running' && this.musicInterval === null) {
      this.startMusicLoop();
    }
  }

  public unlockFromGesture(): void {
    this.unlockedByGesture = true;
    if (!this.enabled || this.volume <= 0.005) return;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.enabled ? this.volume : 0;
        this.musicGain.gain.value = this.enabled && this.musicEnabled ? this.volume * 0.34 : 0;
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain.connect(this.ctx.destination);
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        if (this.enabled && this.musicEnabled && this.volume > 0.005 && this.musicInterval === null) {
          this.startMusicLoop();
        }
      });
    } else if (this.enabled && this.musicEnabled && this.volume > 0.005 && this.musicInterval === null) {
      this.startMusicLoop();
    }
  }

  public playHover(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverMs < 48) return;
    this.lastHoverMs = nowMs;
    if (!this.enabled || this.volume <= 0.005 || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, t);
    osc.frequency.exponentialRampToValueAtTime(1040, t + 0.028);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public playClick(): void {
    this.unlockFromGesture();
    if (!this.enabled || this.volume <= 0.005 || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(360, t + 0.065);
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(180, t);
    sub.frequency.exponentialRampToValueAtTime(92, t + 0.07);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    osc.connect(gain);
    sub.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    sub.start(t);
    osc.stop(t + 0.09);
    sub.stop(t + 0.09);
  }

  public playTransition(): void {
    this.unlockFromGesture();
    if (!this.enabled || this.volume <= 0.005 || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.14);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(1400, t + 0.12);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.055, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playSuccess(): void {
    this.unlockFromGesture();
    if (!this.enabled || this.volume <= 0.005 || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  public playError(): void {
    this.unlockFromGesture();
    if (!this.enabled || this.volume <= 0.005 || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.linearRampToValueAtTime(135, t + 0.16);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.065, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playCardFlip(): void {
    this.unlockFromGesture();
    if (!this.enabled || this.volume <= 0.005 || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.075);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.08, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playCounterTick(): void {
    if (!this.enabled || this.volume <= 0.005 || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') {
      return;
    }
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.025, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.03);
  }

  private startMusicLoop(): void {
    if (this.musicInterval !== null || typeof window === 'undefined') return;
    // Original 4-chord championship progression: Em -> C -> G -> D (cinematic broadcast feel)
    const chords = [
      { bass: 82.41, arp: [329.63, 392.0, 493.88, 659.25] }, // Em
      { bass: 65.41, arp: [261.63, 329.63, 392.0, 523.25] }, // C
      { bass: 98.0, arp: [293.66, 392.0, 493.88, 587.33] }, // G
      { bass: 73.42, arp: [293.66, 369.99, 440.0, 587.33] }, // D
    ];

    const triggerBar = () => {
      if (!this.ctx || !this.musicGain || !this.enabled || !this.musicEnabled || this.ctx.state !== 'running') {
        return;
      }
      const chord = chords[this.musicStep % chords.length];
      this.musicStep += 1;
      const t0 = this.ctx.currentTime + 0.03;

      // Warm stadium brass/string pad
      const padVoices = [chord.bass * 2, chord.arp[0], chord.arp[2]];
      for (const freq of padVoices) {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t0);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(640, t0);
        lp.frequency.linearRampToValueAtTime(980, t0 + 1.2);
        lp.frequency.linearRampToValueAtTime(520, t0 + 2.45);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.032, t0 + 0.45);
        g.gain.setValueAtTime(0.026, t0 + 1.75);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.55);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.musicGain);
        osc.start(t0);
        osc.stop(t0 + 2.6);
      }

      // Soft cinematic pulse on beats 1 and 3
      [0, 1.25].forEach((offset, idx) => {
        if (!this.ctx || !this.musicGain) return;
        const bt = t0 + offset;
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(idx === 0 ? chord.bass * 1.4 : chord.bass * 1.2, bt);
        sub.frequency.exponentialRampToValueAtTime(42, bt + 0.22);
        sg.gain.setValueAtTime(0.0001, bt);
        sg.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.085, bt + 0.015);
        sg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.26);
        sub.connect(sg);
        sg.connect(this.musicGain);
        sub.start(bt);
        sub.stop(bt + 0.28);
      });

      // Clean stadium piano arpeggio
      chord.arp.forEach((note, idx) => {
        if (!this.ctx || !this.musicGain) return;
        const nt = t0 + idx * 0.625;
        const p = this.ctx.createOscillator();
        const pg = this.ctx.createGain();
        p.type = 'triangle';
        p.frequency.setValueAtTime(note, nt);
        pg.gain.setValueAtTime(0.0001, nt);
        pg.gain.linearRampToValueAtTime(0.052, nt + 0.02);
        pg.gain.exponentialRampToValueAtTime(0.0001, nt + 0.58);
        p.connect(pg);
        pg.connect(this.musicGain);
        p.start(nt);
        p.stop(nt + 0.62);
      });
    };

    triggerBar();
    this.musicInterval = window.setInterval(triggerBar, 2500);
  }

  public stopMusicLoop(): void {
    if (this.musicInterval !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  public dispose(): void {
    this.stopMusicLoop();
    try {
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.unlockedByGesture = false;
  }
}

export const menuAudio = new MainMenuAudioController();
