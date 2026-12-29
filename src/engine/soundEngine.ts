/**
 * Tactile Web Audio synthesizer & subtle haptic feedback engine.
 * Designed around restrained, Apple-grade micro-acoustics:
 * zero jarring beeps — only crisp physical ticks, cushioned fabric thuds,
 * weighted lid closure, and a realistic metallic zipper glide.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private hapticsEnabled = true;
  private noiseBuffer: AudioBuffer | null = null;

  public configure(soundEnabled: boolean, hapticsEnabled: boolean) {
    this.soundEnabled = soundEnabled;
    this.hapticsEnabled = hapticsEnabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.soundEnabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 1.5);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public vibrate(pattern: number | number[]) {
    if (!this.hapticsEnabled || typeof navigator === 'undefined') return;
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore platforms without vibration support
    }
  }

  /** Subtle Taptic-like pickup click */
  public playPickup() {
    this.vibrate(6);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Delicate magnetic snap tick when entering the suitcase drop zone */
  public playDropZoneHover() {
    this.vibrate(8);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /** Soft cushioned fabric thud when an item settles inside the lining */
  public playItemPack() {
    this.vibrate(14);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Warm low-end cushion thump
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.095);

    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.11, now + 0.008);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);

    // Faint woven fabric brush
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(1.2, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.025, now + 0.012);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.1);
    }
  }

  /** Gentle elastic return swoosh when released outside */
  public playReturnBounce() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.08);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.024, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Soft weighted polycarbonate clamshell close */
  public playLidClose() {
    this.vibrate(18);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);

    // Subtle rim latch tap
    const tap = ctx.createOscillator();
    const tapGain = ctx.createGain();
    tap.type = 'triangle';
    tap.frequency.setValueAtTime(340, now + 0.008);
    tap.frequency.exponentialRampToValueAtTime(140, now + 0.045);

    tapGain.gain.setValueAtTime(0.0001, now + 0.008);
    tapGain.gain.linearRampToValueAtTime(0.045, now + 0.012);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    tap.connect(tapGain);
    tapGain.connect(ctx.destination);
    tap.start(now + 0.008);
    tap.stop(now + 0.06);
  }

  /** Single real-time metallic tooth tick triggered dynamically as the user physically drags the zipper! */
  public playZipTooth(progress: number) {
    this.vibrate(4);
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const freq = 3100 + Math.max(0, Math.min(1, progress)) * 1750;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(7.2, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.032, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    src.connect(filter);
    filter.connect(env);
    env.connect(ctx.destination);
    src.start(now, (progress * 0.73) % 1.0, 0.022);
  }

  /** Crisp brushed-metal latch lock click when the user finishes pulling the zipper into the lock */
  public playZipLatch() {
    this.vibrate([12, 30, 18]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const latch = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latch.type = 'sine';
    latch.frequency.setValueAtTime(1520, now);
    latch.frequency.exponentialRampToValueAtTime(860, now + 0.038);
    latchGain.gain.setValueAtTime(0.0001, now);
    latchGain.gain.linearRampToValueAtTime(0.055, now + 0.003);
    latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    latch.connect(latchGain);
    latchGain.connect(ctx.destination);
    latch.start(now);
    latch.stop(now + 0.055);
  }

  /** Subtle metallic zipper glide (used during automated Reopen unzip) */
  public playZipSequence(durationSec = 1.25, reverse = false) {
    this.vibrate([10, 35, 10, 35, 16]);
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const teethCount = 46;

    for (let i = 0; i < teethCount; i++) {
      const progress = i / (teethCount - 1);
      // Ease-in-out timing to match the visual slider acceleration
      const eased =
        progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const t = now + eased * durationSec;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      const baseFreq = reverse
        ? 4600 - progress * 1100
        : 3300 + progress * 1500;
      filter.frequency.setValueAtTime(baseFreq + (i % 3) * 140, t);
      filter.Q.setValueAtTime(6.5, t);

      const env = ctx.createGain();
      const peak = 0.022 * Math.sin(progress * Math.PI * 0.85 + 0.15);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.0025);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.017);

      src.connect(filter);
      filter.connect(env);
      env.connect(ctx.destination);
      src.start(t, (i * 0.017) % 1.0, 0.022);
    }

    // Crisp brushed-metal latch click at finish
    const endTime = now + durationSec + 0.03;
    const latch = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latch.type = 'sine';
    latch.frequency.setValueAtTime(reverse ? 980 : 1480, endTime);
    latch.frequency.exponentialRampToValueAtTime(reverse ? 520 : 880, endTime + 0.032);
    latchGain.gain.setValueAtTime(0.0001, endTime);
    latchGain.gain.linearRampToValueAtTime(0.045, endTime + 0.003);
    latchGain.gain.exponentialRampToValueAtTime(0.0001, endTime + 0.045);

    latch.connect(latchGain);
    latchGain.connect(ctx.destination);
    latch.start(endTime);
    latch.stop(endTime + 0.05);
  }

  /** Refined two-tone Apple utility completion resonance */
  public playReadyChime() {
    this.vibrate([12, 50, 20]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [587.33, 880.0]; // D5 -> A5 warm open fifth
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.05, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }
}

export const soundEngine = new SoundEngine();
