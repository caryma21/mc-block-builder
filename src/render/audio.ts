import type { BlockSoundGroup, MobSoundType } from '../core/types';

export type SoundKind =
  | 'place_wood'
  | 'place_stone'
  | 'place_glass'
  | 'place_grass'
  | 'place_water'
  | 'break'
  | 'door'
  | 'xp_ding'
  | 'victory'
  | 'gentle_fail'
  | 'firework'
  | 'kirby_inhale'
  | 'kirby_transform'
  | 'kirby_spit'
  | 'ui_click'
  | `mob_${MobSoundType}`;

export function soundForBlockPlace(group: BlockSoundGroup): SoundKind {
  switch (group) {
    case 'wood':
      return 'place_wood';
    case 'stone':
      return 'place_stone';
    case 'glass':
      return 'place_glass';
    case 'water':
      return 'place_water';
    default:
      return 'place_grass';
  }
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  constructor(injectedCtx?: AudioContext) {
    if (injectedCtx) {
      this.ctx = injectedCtx;
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private ensureReady(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      this.unlock();
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.16,
    delaySec = 0,
  ): void {
    const ctx = this.ensureReady();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private noise(durationSec: number, gainPeak = 0.1, delaySec = 0): void {
    const ctx = this.ensureReady();
    if (!ctx) return;

    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  play(kind: SoundKind): void {
    if (!this.enabled) return;
    switch (kind) {
      case 'place_wood':
        this.tone(240, 140, 0.08, 'square', 0.11);
        break;
      case 'place_stone':
        this.tone(180, 95, 0.09, 'triangle', 0.16);
        break;
      case 'place_glass':
        this.tone(1100, 1500, 0.1, 'sine', 0.11);
        break;
      case 'place_grass':
        this.tone(210, 160, 0.07, 'sine', 0.12);
        this.noise(0.05, 0.05);
        break;
      case 'place_water':
        this.tone(360, 620, 0.14, 'sine', 0.12);
        break;
      case 'break':
        this.tone(260, 110, 0.08, 'sawtooth', 0.09);
        this.noise(0.07, 0.08);
        break;
      case 'door':
        this.tone(220, 310, 0.08, 'square', 0.09);
        break;
      case 'ui_click':
        this.tone(540, 660, 0.05, 'sine', 0.08);
        break;
      case 'xp_ding':
        this.tone(880, 1320, 0.12, 'sine', 0.12);
        break;
      case 'victory':
        this.tone(523.25, 523.25, 0.14, 'triangle', 0.16, 0);
        this.tone(659.25, 659.25, 0.14, 'triangle', 0.16, 0.12);
        this.tone(783.99, 783.99, 0.14, 'triangle', 0.16, 0.24);
        this.tone(1046.5, 1046.5, 0.35, 'triangle', 0.18, 0.36);
        break;
      case 'gentle_fail':
        this.tone(392, 330, 0.18, 'sine', 0.12, 0);
        this.tone(330, 293, 0.22, 'sine', 0.12, 0.16);
        break;
      case 'firework':
        this.tone(420, 1100, 0.2, 'sine', 0.09, 0);
        this.noise(0.28, 0.12, 0.18);
        this.tone(920, 1380, 0.18, 'triangle', 0.1, 0.22);
        break;
      case 'kirby_inhale':
        this.noise(0.42, 0.14, 0);
        this.tone(240, 880, 0.42, 'sine', 0.14, 0);
        this.tone(360, 1120, 0.35, 'triangle', 0.09, 0.06);
        break;
      case 'kirby_transform':
        this.tone(523.25, 523.25, 0.09, 'triangle', 0.16, 0);
        this.tone(659.25, 659.25, 0.09, 'triangle', 0.16, 0.08);
        this.tone(783.99, 783.99, 0.09, 'triangle', 0.16, 0.16);
        this.tone(1046.5, 1318.5, 0.28, 'sine', 0.18, 0.24);
        break;
      case 'kirby_spit':
        this.tone(620, 260, 0.14, 'sine', 0.15, 0);
        this.tone(440, 740, 0.14, 'triangle', 0.12, 0.09);
        break;
      case 'mob_creeper':
        this.noise(0.32, 0.12);
        this.tone(680, 920, 0.12, 'sine', 0.1, 0.32);
        break;
      case 'mob_enderman':
        this.tone(760, 220, 0.18, 'sawtooth', 0.1, 0);
        this.tone(240, 960, 0.18, 'sine', 0.1, 0.14);
        break;
      case 'mob_cat':
        this.tone(620, 880, 0.14, 'sine', 0.13, 0);
        this.tone(880, 540, 0.16, 'sine', 0.11, 0.12);
        break;
      case 'mob_dog':
        this.tone(320, 440, 0.09, 'square', 0.1, 0);
        this.tone(350, 460, 0.09, 'square', 0.1, 0.13);
        break;
      case 'mob_sheep':
        this.tone(410, 370, 0.22, 'sawtooth', 0.07);
        break;
      case 'mob_pig':
        this.tone(260, 320, 0.08, 'sawtooth', 0.09, 0);
        this.tone(280, 240, 0.09, 'sawtooth', 0.09, 0.1);
        break;
      case 'mob_cow':
        this.tone(160, 130, 0.28, 'sawtooth', 0.09);
        break;
      case 'mob_chicken':
        this.tone(760, 940, 0.07, 'triangle', 0.11, 0);
        this.tone(720, 880, 0.07, 'triangle', 0.11, 0.09);
        break;
      case 'mob_dragon':
        this.tone(180, 95, 0.38, 'sawtooth', 0.14);
        this.tone(520, 840, 0.24, 'sine', 0.1, 0.2);
        break;
      case 'mob_slime':
        this.tone(210, 460, 0.16, 'sine', 0.14);
        break;
      default:
        this.tone(520, 740, 0.14, 'triangle', 0.12);
        break;
    }
  }
}
