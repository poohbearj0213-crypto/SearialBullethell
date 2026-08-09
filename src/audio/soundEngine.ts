/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Polarity } from '../types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private isMuted: boolean = false;
  private musicPlaying: boolean = false;
  private musicTimer: number | null = null;
  private currentBeat: number = 0;
  private tempo: number = 138; // Energetic bullet hell tempo
  private bossMode: boolean = false;

  private masterVolumeVal: number = 0.4;
  private musicVolumeVal: number = 0.35;
  private sfxVolumeVal: number = 0.5;

  public init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.masterVolumeVal;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolumeVal;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolumeVal;
      this.sfxGain.connect(this.masterGain);
    } catch (e) {
      console.warn('Web Audio API not supported or blocked:', e);
    }
  }

  public setMasterVolume(val: number) {
    this.masterVolumeVal = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolumeVal, this.ctx.currentTime);
    }
  }

  public setMusicVolume(val: number) {
    this.musicVolumeVal = Math.max(0, Math.min(1, val));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.musicVolumeVal, this.ctx.currentTime);
    }
  }

  public setSfxVolume(val: number) {
    this.sfxVolumeVal = Math.max(0, Math.min(1, val));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolumeVal, this.ctx.currentTime);
    }
  }

  public getMasterVolume(): number {
    return this.masterVolumeVal;
  }

  public getMusicVolume(): number {
    return this.musicVolumeVal;
  }

  public getSfxVolume(): number {
    return this.sfxVolumeVal;
  }

  public resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolumeVal, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolumeVal, this.ctx.currentTime);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // SFX: Player Shot
  public playShot(polarity: Polarity) {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = polarity === Polarity.WHITE ? 'sine' : 'sawtooth';
    const startFreq = polarity === Polarity.WHITE ? 880 : 340;
    const endFreq = polarity === Polarity.WHITE ? 440 : 120;

    osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  // SFX: Polarity Switch
  public playPolaritySwitch(toPolarity: Polarity) {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    const startFreq = toPolarity === Polarity.WHITE ? 220 : 660;
    const endFreq = toPolarity === Polarity.WHITE ? 880 : 160;

    osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  // SFX: Bullet Absorb (Energy pitch rises with chain)
  public playAbsorb(energyLevel: number) {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const baseFreq = 523.25; // C5
    const pitchMultiplier = Math.pow(1.059463, Math.min(12, energyLevel));
    const freq = baseFreq * pitchMultiplier;

    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, this.ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.06);
  }

  // SFX: Graze
  public playGraze() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(2800, this.ctx.currentTime + 0.04);

    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.04);
  }

  // SFX: Homing Laser Launch
  public playHomingLaunch() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1600, this.ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.25);
  }

  // SFX: Laser Cannon Pulse Blast
  public playLaserPulse() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const t = this.ctx.currentTime;
    
    // Sub-bass thump
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(160, t);
    subOsc.frequency.exponentialRampToValueAtTime(45, t + 0.5);
    subGain.gain.setValueAtTime(0.4, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    subOsc.connect(subGain);
    subGain.connect(this.sfxGain!);
    subOsc.start(t);
    subOsc.stop(t + 0.5);

    // Laser Beam Charging & Roar
    const laserOsc = this.ctx.createOscillator();
    const laserGain = this.ctx.createGain();
    laserOsc.type = 'sawtooth';
    laserOsc.frequency.setValueAtTime(320, t);
    laserOsc.frequency.linearRampToValueAtTime(880, t + 0.15);
    laserOsc.frequency.exponentialRampToValueAtTime(220, t + 0.6);

    laserGain.gain.setValueAtTime(0.35, t);
    laserGain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);

    laserOsc.connect(laserGain);
    laserGain.connect(this.sfxGain!);
    laserOsc.start(t);
    laserOsc.stop(t + 0.6);
  }

  // SFX: PowerUp Pickup Arpeggio
  public playPowerUp() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    const t = this.ctx.currentTime;
    osc.frequency.setValueAtTime(523.25, t); // C5
    osc.frequency.setValueAtTime(659.25, t + 0.05); // E5
    osc.frequency.setValueAtTime(783.99, t + 0.10); // G5
    osc.frequency.setValueAtTime(1046.5, t + 0.15); // C6
    osc.frequency.setValueAtTime(1318.5, t + 0.20); // E6

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start(t);
    osc.stop(t + 0.28);
  }

  // SFX: Enemy Hit
  public playEnemyHit() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(180, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  // SFX: Explosions
  public playExplosion(isLarge: boolean = false) {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const duration = isLarge ? 0.6 : 0.3;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isLarge ? 300 : 800, this.ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(40, this.ctx.currentTime + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isLarge ? 0.4 : 0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);

    noise.start();
  }

  // SFX: Player Death
  public playPlayerDeath() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    this.playExplosion(true);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.8);

    gain.gain.setValueAtTime(0.35, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.8);
  }

  // SFX: Boss Siren Warning
  public playBossWarning() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    for (let i = 0; i < 3; i++) {
      const startTime = this.ctx.currentTime + i * 0.4;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(400, startTime);
      osc.frequency.linearRampToValueAtTime(900, startTime + 0.25);

      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(startTime);
      osc.stop(startTime + 0.35);
    }
  }

  // SFX: Cinematic Boss Entrance Impact
  public playBossEntranceCinematic() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const t = this.ctx.currentTime;

    // Heavy Sub-Bass Engine Rumble
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(90, t);
    subOsc.frequency.linearRampToValueAtTime(30, t + 1.2);

    subGain.gain.setValueAtTime(0.45, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain!);
    subOsc.start(t);
    subOsc.stop(t + 1.2);

    // Siren sweeps
    this.playBossWarning();
  }

  // SFX: Dynamic Web Audio Laser Charge Audio Feedback
  public playLaserChargePulse(ratio: number) {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Pitch rises dynamically from 180Hz (0%) to 1250Hz (100%)
    const baseFreq = 180 + Math.pow(ratio, 2) * 1070;
    osc.type = ratio > 0.8 ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.linearRampToValueAtTime(baseFreq + 60, t + 0.08);

    gain.gain.setValueAtTime(0.08 + ratio * 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start(t);
    osc.stop(t + 0.08);
  }

  // SFX: Laser Energy 100% Full Readiness Chime
  public playLaserReadyChime() {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]; // C Major 9 shimmer

    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.04);

      gain.gain.setValueAtTime(0.25, t + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.04 + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(t + idx * 0.04);
      osc.stop(t + idx * 0.04 + 0.35);
    });
  }

  // SFX & VOICE-OVER: Combo Announcer System
  public playComboAnnouncer(comboCount: number) {
    if (!this.ctx || this.isMuted) return;
    this.resume();

    const t = this.ctx.currentTime;

    // 1. Arcade Web Audio Fanfare Sound
    const baseFreq = 440 + Math.min(600, comboCount * 12);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2, t + 0.25);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start(t);
    osc.stop(t + 0.25);

    // 2. Voice-over Announcer via Web Speech Synthesis API
    if ('speechSynthesis' in window) {
      let calloutText = '';
      if (comboCount === 5) calloutText = 'FIVE COMBO! DOUBLE!';
      else if (comboCount === 10) calloutText = 'TEN COMBO! TRIPLE!';
      else if (comboCount === 15) calloutText = 'FIFTEEN COMBO! QUAD BARRAGE!';
      else if (comboCount === 20) calloutText = 'MEGA COMBO!';
      else if (comboCount === 30) calloutText = 'ULTRA BARRAGE!';
      else if (comboCount === 50) calloutText = 'UNSTOPPABLE GODLIKE!';
      else if (comboCount > 50 && comboCount % 25 === 0) {
        calloutText = `${comboCount} BARRAGE COMBO!`;
      }

      if (calloutText) {
        try {
          window.speechSynthesis.cancel(); // Cancel stale speech
          const utterance = new SpeechSynthesisUtterance(calloutText);
          utterance.rate = 1.3;
          utterance.pitch = 1.25;
          utterance.volume = 0.95;
          window.speechSynthesis.speak(utterance);
        } catch (e) {
          // Fallback handled gracefully
        }
      }
    }
  }

  // Dynamic Procedural Synth Soundtrack Engine
  public startMusic(bossMode: boolean = false) {
    this.bossMode = bossMode;
    if (this.musicPlaying) return;
    this.init();
    this.resume();
    this.musicPlaying = true;
    this.currentBeat = 0;

    const stepDuration = 60 / (this.tempo * 4); // 16th notes
    this.musicTimer = window.setInterval(() => {
      this.playSynthStep(this.currentBeat);
      this.currentBeat = (this.currentBeat + 1) % 32;
    }, stepDuration * 1000);
  }

  public setBossMusic(isBoss: boolean) {
    this.bossMode = isBoss;
    this.tempo = isBoss ? 150 : 138;
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicPlaying = false;
  }

  private playSynthStep(beat: number) {
    if (!this.ctx || !this.musicGain || this.isMuted) return;

    const time = this.ctx.currentTime;

    // Kick drum on beats 0, 4, 8, 12, 16, 20, 24, 28
    if (beat % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.frequency.setValueAtTime(130, time);
      osc.frequency.exponentialRampToValueAtTime(30, time + 0.08);

      gain.gain.setValueAtTime(0.35, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

      osc.connect(gain);
      gain.connect(this.musicGain);

      osc.start(time);
      osc.stop(time + 0.08);
    }

    // Hi-hat on offbeats
    if (beat % 2 === 1 || beat % 4 === 2) {
      const bufferSize = this.ctx.sampleRate * 0.03;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7000, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(beat % 4 === 2 ? 0.08 : 0.04, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      noise.start(time);
    }

    // Bassline (Driving Minor / Phrygian riffs)
    const bassNotesNormal = [65.41, 65.41, 73.42, 65.41, 58.27, 65.41, 87.31, 77.78]; // C2, D#2, A#1...
    const bassNotesBoss = [55.00, 55.00, 61.74, 55.00, 49.00, 55.00, 73.42, 65.41];   // A1 Phrygian

    if (beat % 2 === 0) {
      const noteIdx = Math.floor(beat / 4) % 8;
      const freq = this.bossMode ? bassNotesBoss[noteIdx] : bassNotesNormal[noteIdx];

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.bossMode ? 1200 : 800, time);
      filter.frequency.exponentialRampToValueAtTime(200, time + 0.12);

      gain.gain.setValueAtTime(0.2, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(time);
      osc.stop(time + 0.12);
    }

    // Arpeggiated Melody Lead
    const arpNotesNormal = [261.63, 311.13, 392.00, 523.25, 466.16, 392.00, 311.13, 261.63]; // C m7
    const arpNotesBoss = [220.00, 261.63, 329.63, 440.00, 392.00, 329.63, 261.63, 220.00];   // Am

    const arpIdx = beat % 8;
    const arpFreq = (this.bossMode ? arpNotesBoss[arpIdx] : arpNotesNormal[arpIdx]) * (beat >= 16 ? 1.5 : 1.0);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(arpFreq, time);

    gain.gain.setValueAtTime(0.06, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + 0.08);
  }
}

export const soundEngine = new SoundEngine();
