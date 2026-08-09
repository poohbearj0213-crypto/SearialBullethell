/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Volume2,
  VolumeX,
  Sliders,
  Monitor,
  Gamepad2,
  Activity,
  Shield,
  Zap,
  Play,
  RotateCcw,
  X,
  Flame,
  Target,
  Eye,
  Layers,
  Crosshair,
  Award,
  Sparkles,
  SlidersHorizontal,
  Vibrate,
  Home,
} from 'lucide-react';
import { gameEngine } from '../game/gameEngine';
import { soundEngine } from '../audio/soundEngine';
import { gamepadEngine } from '../game/gamepadEngine';
import { GameState } from '../types';

interface PauseModalProps {
  onResume: () => void;
  onOpenHangar: () => void;
  onRestartRun: () => void;
  onQuitToTitle: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onOpenHangar,
  onRestartRun,
  onQuitToTitle,
  isMuted,
  onToggleMute,
}) => {
  const [activeTab, setActiveTab] = useState<'diagnostics' | 'audio' | 'graphics' | 'controls'>('diagnostics');

  // Audio State
  const [masterVol, setMasterVol] = useState(Math.round(soundEngine.getMasterVolume() * 100));
  const [musicVol, setMusicVol] = useState(Math.round(soundEngine.getMusicVolume() * 100));
  const [sfxVol, setSfxVol] = useState(Math.round(soundEngine.getSfxVolume() * 100));

  // Visual/Graphics State (persisted in localStorage or engine)
  const [scanlines, setScanlines] = useState<boolean>(() => {
    return localStorage.getItem('bulleth3ll_scanlines') !== 'false';
  });
  const [particleDensity, setParticleDensity] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA'>(() => {
    return (localStorage.getItem('bulleth3ll_particles') as any) || 'HIGH';
  });
  const [screenShakeIntensity, setScreenShakeIntensity] = useState<number>(() => {
    const val = localStorage.getItem('bulleth3ll_screenshake');
    return val !== null ? parseInt(val, 10) : 100;
  });
  const [hitboxRing, setHitboxRing] = useState<boolean>(() => {
    return localStorage.getItem('bulleth3ll_hitboxring') !== 'false';
  });

  // Controls State
  const [rumbleEnabled, setRumbleEnabled] = useState<boolean>(() => {
    return localStorage.getItem('bulleth3ll_rumble') !== 'false';
  });

  // Telemetry Snapshot
  const sectorInfo = gameEngine.getSectorProgressInfo();
  const player = gameEngine.player;
  const stats = gameEngine.stats;
  const customization = gameEngine.customization;

  const handleMasterChange = (val: number) => {
    setMasterVol(val);
    soundEngine.setMasterVolume(val / 100);
  };

  const handleMusicChange = (val: number) => {
    setMusicVol(val);
    soundEngine.setMusicVolume(val / 100);
  };

  const handleSfxChange = (val: number) => {
    setSfxVol(val);
    soundEngine.setSfxVolume(val / 100);
    soundEngine.playShot(player.polarity);
  };

  const toggleScanlines = () => {
    const next = !scanlines;
    setScanlines(next);
    localStorage.setItem('bulleth3ll_scanlines', String(next));
  };

  const toggleHitboxRing = () => {
    const next = !hitboxRing;
    setHitboxRing(next);
    localStorage.setItem('bulleth3ll_hitboxring', String(next));
  };

  const cycleParticleDensity = () => {
    const modes: ('LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA')[] = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'];
    const currIdx = modes.indexOf(particleDensity);
    const next = modes[(currIdx + 1) % modes.length];
    setParticleDensity(next);
    localStorage.setItem('bulleth3ll_particles', next);
  };

  const cycleShakeIntensity = () => {
    const options = [0, 50, 100, 150];
    const currIdx = options.indexOf(screenShakeIntensity);
    const next = options[(currIdx + 1) % options.length];
    setScreenShakeIntensity(next);
    localStorage.setItem('bulleth3ll_screenshake', String(next));
  };

  const toggleRumble = () => {
    const next = !rumbleEnabled;
    setRumbleEnabled(next);
    localStorage.setItem('bulleth3ll_rumble', String(next));
    if (next) {
      gamepadEngine.playRumble('powerup');
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-2 sm:p-4 text-white select-none font-mono min-h-0 overflow-hidden">
      {/* TERMINAL CONTAINER BOX */}
      <div className="relative w-full max-w-xl bg-slate-950/95 border-2 border-sky-500/50 rounded-2xl p-3 sm:p-5 flex flex-col justify-between gap-3 shadow-[0_0_40px_rgba(2,132,199,0.3)] max-h-[95vh] overflow-hidden min-h-0">
        
        {/* TOP CORNER DECORATIVE ACCENTS */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-sky-400 rounded-tl-xl pointer-events-none" />
        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-sky-400 rounded-tr-xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-sky-400 rounded-bl-xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-sky-400 rounded-br-xl pointer-events-none" />

        {/* TERMINAL HEADER & STATUS BAR */}
        <div className="flex items-center justify-between border-b border-sky-500/30 pb-2.5 shrink-0">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-sky-950/80 border border-sky-400/80 flex items-center justify-center shadow-[0_0_10px_rgba(56,189,248,0.4)]">
              <Terminal className="w-4 h-4 text-sky-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs sm:text-sm font-black text-sky-300 tracking-[2px] uppercase">
                  &gt; SYSTEM_STATUS: PAUSED
                </span>
                <span className="inline-block w-2 h-3 bg-emerald-400 animate-ping" />
              </div>
              <span className="text-[9px] text-slate-400 font-sans block">
                SECTOR 0{sectorInfo.sectorNumber} • {sectorInfo.sectorName} • {sectorInfo.threatLevelLabel}
              </span>
            </div>
          </div>

          <button
            onClick={onResume}
            className="p-1.5 bg-slate-900 border border-slate-700 hover:border-sky-400 text-slate-300 hover:text-white rounded-lg transition cursor-pointer"
            title="Resume Game (ESC / P)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* TERMINAL NAVIGATION TABS */}
        <div className="grid grid-cols-4 gap-1 sm:gap-2 p-1 bg-slate-900/90 border border-slate-800 rounded-xl shrink-0 text-[9px] sm:text-[10px] uppercase font-bold">
          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`py-1.5 rounded-lg flex items-center justify-center space-x-1 transition cursor-pointer ${
              activeTab === 'diagnostics'
                ? 'bg-sky-500 text-slate-950 font-black shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Activity className="w-3 h-3" />
            <span className="hidden xs:inline">DIAGNOSTICS</span>
            <span className="xs:hidden">DIAG</span>
          </button>

          <button
            onClick={() => setActiveTab('audio')}
            className={`py-1.5 rounded-lg flex items-center justify-center space-x-1 transition cursor-pointer ${
              activeTab === 'audio'
                ? 'bg-sky-500 text-slate-950 font-black shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Volume2 className="w-3 h-3" />
            <span>AUDIO</span>
          </button>

          <button
            onClick={() => setActiveTab('graphics')}
            className={`py-1.5 rounded-lg flex items-center justify-center space-x-1 transition cursor-pointer ${
              activeTab === 'graphics'
                ? 'bg-sky-500 text-slate-950 font-black shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Monitor className="w-3 h-3" />
            <span className="hidden xs:inline">VISUALS</span>
            <span className="xs:hidden">GFX</span>
          </button>

          <button
            onClick={() => setActiveTab('controls')}
            className={`py-1.5 rounded-lg flex items-center justify-center space-x-1 transition cursor-pointer ${
              activeTab === 'controls'
                ? 'bg-sky-500 text-slate-950 font-black shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Gamepad2 className="w-3 h-3" />
            <span>INPUTS</span>
          </button>
        </div>

        {/* TAB 1: LIVE DIAGNOSTICS & TELEMETRY STATS */}
        {activeTab === 'diagnostics' && (
          <div className="space-y-2 flex-1 min-h-0 overflow-y-auto pr-1">
            {/* SHIP & PILOT PROFILE BRIEF */}
            <div className="p-2 sm:p-2.5 bg-slate-900/80 border border-slate-800 rounded-xl flex items-center justify-between text-[10px] sm:text-xs">
              <div className="flex items-center space-x-2.5">
                <div className="w-7 h-7 rounded-lg bg-sky-950 border border-sky-400/60 flex items-center justify-center text-sky-400 font-bold shrink-0">
                  ⚡
                </div>
                <div>
                  <span className="font-extrabold text-sky-300 block uppercase">
                    PILOT: {customization.pilot.callsign}
                  </span>
                  <span className="text-[9px] text-slate-400 font-sans block">
                    CHASSIS: {customization.ship.chassisId.toUpperCase()} • DRONES: {customization.ship.droneDesign.toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded font-bold text-emerald-400 text-[9px]">
                  POLARITY: {player.polarity}
                </span>
              </div>
            </div>

            {/* TELEMETRY GRID */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {/* HULL RESERVES */}
              <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1">
                <div className="text-[8px] text-slate-400 uppercase tracking-wider flex justify-between">
                  <span>HULL RESERVES</span>
                  <span className="text-emerald-400 font-bold">{player.lives}/5</span>
                </div>
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className={`flex-1 h-1.5 rounded-xs border ${
                        i < player.lives
                          ? 'bg-emerald-400 border-emerald-300 shadow-[0_0_6px_#34d399]'
                          : 'bg-slate-950 border-slate-800 opacity-20'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* AEGIS SHIELDS */}
              <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1">
                <div className="text-[8px] text-slate-400 uppercase tracking-wider flex justify-between">
                  <span>AEGIS SHIELD</span>
                  <span className="text-sky-400 font-bold">{player.shield} PTS</span>
                </div>
                <div className="h-1.5 w-full bg-slate-950 rounded border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 rounded-xs transition-all duration-300 shadow-[0_0_6px_#38bdf8]"
                    style={{ width: `${Math.min(100, (player.shield / 3) * 100)}%` }}
                  />
                </div>
              </div>

              {/* REACTOR THERMAL LOAD */}
              <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1 col-span-2 sm:col-span-1">
                <div className="text-[8px] text-slate-400 uppercase tracking-wider flex justify-between">
                  <span>REACTOR THERMAL</span>
                  <span className="text-amber-400 font-bold">{player.thermalLoad}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-950 rounded border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-xs transition-all duration-300 shadow-[0_0_6px_#f59e0b]"
                    style={{ width: `${player.thermalLoad}%` }}
                  />
                </div>
              </div>

              {/* SCORE & HIGH SCORE */}
              <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-xl space-y-0.5">
                <span className="text-[8px] text-slate-500 uppercase block">SCORE</span>
                <span className="text-xs font-black text-amber-300">{stats.score.toLocaleString()}</span>
                <span className="text-[8px] text-slate-500 block">BEST: {stats.highScore.toLocaleString()}</span>
              </div>

              {/* CHAIN MULTIPLIER */}
              <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-xl space-y-0.5">
                <span className="text-[8px] text-slate-500 uppercase block">CHAIN MULTIPLIER</span>
                <span className="text-xs font-black text-rose-400">{stats.chain}x</span>
                <span className="text-[8px] text-slate-500 block">MAX: {stats.maxChain}x</span>
              </div>

              {/* SECTOR PROGRESS */}
              <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-xl space-y-0.5">
                <span className="text-[8px] text-slate-500 uppercase block">SECTOR PROGRESS</span>
                <span className="text-xs font-black text-sky-400">{sectorInfo.progressPercent}%</span>
                <span className="text-[8px] text-slate-400 block truncate">{sectorInfo.currentWaveText}</span>
              </div>

              {/* HYPER LASER CANNON ENERGY */}
              <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1">
                <div className="text-[8px] text-slate-400 uppercase tracking-wider flex justify-between">
                  <span>PLASMA BEAM</span>
                  <span className="text-purple-400 font-bold">{Math.floor(player.laserEnergy)}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-950 rounded border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-purple-400 rounded-xs transition-all duration-300"
                    style={{ width: `${Math.min(100, player.laserEnergy)}%` }}
                  />
                </div>
              </div>

              {/* HOMING MISSILE BATTERY */}
              <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1 col-span-2 sm:col-span-2">
                <div className="text-[8px] text-slate-400 uppercase tracking-wider flex justify-between">
                  <span>HOMING MISSILES</span>
                  <span className="text-amber-400 font-bold">{player.homingEnergy}/12 PIPS</span>
                </div>
                <div className="h-1.5 w-full bg-slate-950 rounded border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-xs transition-all duration-300 shadow-[0_0_6px_#f59e0b]"
                    style={{ width: `${(player.homingEnergy / 12) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* COMBAT TELEMETRY FOOTER */}
            <div className="p-2 bg-slate-900/80 border border-slate-800 rounded-xl flex items-center justify-between text-[9px] text-slate-400">
              <span>BULLETS ABSORBED: <strong className="text-emerald-400">{stats.bulletsAbsorbed}</strong></span>
              <span>GRAZE COUNT: <strong className="text-sky-400">{stats.grazeCount}</strong></span>
              <span>HOSTILES DOWN: <strong className="text-rose-400">{stats.enemiesDestroyed}</strong></span>
            </div>
          </div>
        )}

        {/* TAB 2: AUDIO SETTINGS */}
        {activeTab === 'audio' && (
          <div className="space-y-3 flex-1 min-h-0 overflow-y-auto pr-1">
            {/* MUTE TOGGLE */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                <span className="font-extrabold uppercase">MASTER AUDIO MUTE</span>
              </div>
              <button
                onClick={onToggleMute}
                className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition cursor-pointer ${
                  isMuted
                    ? 'bg-rose-500 text-white shadow-[0_0_10px_rgba(244,63,94,0.5)]'
                    : 'bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
                }`}
              >
                {isMuted ? 'MUTED' : 'ACTIVE'}
              </button>
            </div>

            {/* MASTER VOLUME SLIDER */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between font-bold">
                <span className="text-slate-300 uppercase">MASTER VOLUME</span>
                <span className="text-sky-400">{masterVol}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={masterVol}
                onChange={(e) => handleMasterChange(Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer h-1.5 bg-slate-950 rounded-lg"
              />
            </div>

            {/* MUSIC BGM VOLUME SLIDER */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between font-bold">
                <span className="text-slate-300 uppercase">SYNTH-WAVE MUSIC BGM</span>
                <span className="text-amber-400">{musicVol}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={musicVol}
                onChange={(e) => handleMusicChange(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-950 rounded-lg"
              />
            </div>

            {/* SFX VOLUME SLIDER */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between font-bold">
                <span className="text-slate-300 uppercase">COMBAT SOUND EFFECTS (SFX)</span>
                <span className="text-purple-400">{sfxVol}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={sfxVol}
                onChange={(e) => handleSfxChange(Number(e.target.value))}
                className="w-full accent-purple-400 cursor-pointer h-1.5 bg-slate-950 rounded-lg"
              />
            </div>

            {/* SFX TEST BUTTON */}
            <button
              onClick={() => soundEngine.playShot(player.polarity)}
              className="w-full py-2 bg-slate-900 border border-purple-500/50 hover:bg-purple-950 text-purple-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition cursor-pointer flex items-center justify-center space-x-2"
            >
              <Zap className="w-3.5 h-3.5 text-purple-400" />
              <span>TEST SFX CANNON FIRE</span>
            </button>
          </div>
        )}

        {/* TAB 3: VISUALS & GRAPHICS SETTINGS */}
        {activeTab === 'graphics' && (
          <div className="space-y-2.5 flex-1 min-h-0 overflow-y-auto pr-1">
            {/* CRT SCANLINE FILTER TOGGLE */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-extrabold uppercase text-slate-200 block">CRT SCANLINE OVERLAY</span>
                <span className="text-[9px] text-slate-400 block font-sans">Retro cathode-ray arcade raster lines</span>
              </div>
              <button
                onClick={toggleScanlines}
                className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition cursor-pointer ${
                  scanlines
                    ? 'bg-sky-500 text-slate-950 shadow-[0_0_10px_rgba(56,189,248,0.5)]'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {scanlines ? 'ENABLED' : 'DISABLED'}
              </button>
            </div>

            {/* HITBOX CORE PRECISION RING */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-extrabold uppercase text-slate-200 block">HITBOX PRECISION CORE RING</span>
                <span className="text-[9px] text-slate-400 block font-sans">Highlight 3.5px center graze core</span>
              </div>
              <button
                onClick={toggleHitboxRing}
                className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition cursor-pointer ${
                  hitboxRing
                    ? 'bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {hitboxRing ? 'ENABLED' : 'DISABLED'}
              </button>
            </div>

            {/* PARTICLE FX DENSITY */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-extrabold uppercase text-slate-200 block">PARTICLE FX DENSITY</span>
                <span className="text-[9px] text-slate-400 block font-sans">Spark trails, explosions & nebula dust</span>
              </div>
              <button
                onClick={cycleParticleDensity}
                className="px-3 py-1 bg-purple-950 border border-purple-500/60 text-purple-300 hover:text-white rounded-lg text-[10px] font-black uppercase transition cursor-pointer"
              >
                {particleDensity}
              </button>
            </div>

            {/* SCREEN SHAKE INTENSITY */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-extrabold uppercase text-slate-200 block">SCREEN SHAKE INTENSITY</span>
                <span className="text-[9px] text-slate-400 block font-sans">Tactical camera impact feedback</span>
              </div>
              <button
                onClick={cycleShakeIntensity}
                className="px-3 py-1 bg-amber-950 border border-amber-500/60 text-amber-300 hover:text-white rounded-lg text-[10px] font-black uppercase transition cursor-pointer"
              >
                {screenShakeIntensity === 0 ? 'OFF' : `${screenShakeIntensity}%`}
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: CONTROLS & GAMEPAD INPUTS */}
        {activeTab === 'controls' && (
          <div className="space-y-2.5 flex-1 min-h-0 overflow-y-auto pr-1">
            {/* GAMEPAD RUMBLE TOGGLE */}
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-extrabold uppercase text-slate-200 block flex items-center gap-1.5">
                  <Vibrate className="w-3.5 h-3.5 text-emerald-400" />
                  GAMEPAD HAPTIC RUMBLE
                </span>
                <span className="text-[9px] text-slate-400 block font-sans">Vibration feedback on hit & powerup</span>
              </div>
              <button
                onClick={toggleRumble}
                className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition cursor-pointer ${
                  rumbleEnabled
                    ? 'bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {rumbleEnabled ? 'ENABLED' : 'DISABLED'}
              </button>
            </div>

            {/* KEYBOARD SHORTCUTS SHEET */}
            <div className="p-2.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-1.5 text-[10px]">
              <span className="font-bold text-sky-400 uppercase block border-b border-slate-800 pb-1">
                KEYBOARD & GAMEPAD MAPPING
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-slate-300 font-sans text-[9.5px]">
                <div>• Move: <strong className="text-sky-300 font-mono">[WASD / ARROWS]</strong></div>
                <div>• Fire Cannon: <strong className="text-amber-300 font-mono">[SPACE / J]</strong></div>
                <div>• Polarity Switch: <strong className="text-rose-300 font-mono">[K / X / SHIFT]</strong></div>
                <div>• Hyper Plasma Beam: <strong className="text-purple-300 font-mono">[E / F]</strong></div>
                <div>• Homing Missiles: <strong className="text-emerald-300 font-mono">[L / N]</strong></div>
                <div>• Pause Terminal: <strong className="text-sky-300 font-mono">[P / ESC]</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* TERMINAL FOOTER ACTIONS */}
        <div className="space-y-2 border-t border-sky-500/30 pt-2.5 shrink-0">
          {/* PRIMARY RESUME BUTTON */}
          <button
            onClick={onResume}
            className="w-full py-2.5 sm:py-3 bg-gradient-to-r from-emerald-500 via-sky-400 to-emerald-400 text-slate-950 font-black text-xs sm:text-sm tracking-[3px] uppercase hover:brightness-110 rounded-xl transition-all shadow-[0_0_20px_rgba(52,211,153,0.5)] flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Play className="w-4 h-4 text-slate-950 fill-slate-950" />
            <span>RESUME MISSION [P / ESC]</span>
          </button>

          {/* SECONDARY NAVIGATION BUTTONS */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => {
                onResume();
                onOpenHangar();
              }}
              className="py-2 bg-slate-900 border border-sky-500/60 text-sky-300 hover:bg-sky-950 hover:text-white rounded-lg text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase transition cursor-pointer flex items-center justify-center space-x-1"
            >
              <SlidersHorizontal className="w-3 h-3 text-sky-400" />
              <span>HANGAR</span>
            </button>

            <button
              onClick={() => {
                onRestartRun();
              }}
              className="py-2 bg-slate-900 border border-amber-500/60 text-amber-300 hover:bg-amber-950 hover:text-white rounded-lg text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase transition cursor-pointer flex items-center justify-center space-x-1"
            >
              <RotateCcw className="w-3 h-3 text-amber-400" />
              <span>RESTART [R]</span>
            </button>

            <button
              onClick={() => {
                onQuitToTitle();
              }}
              className="py-2 bg-slate-900 border border-rose-500/60 text-rose-300 hover:bg-rose-950 hover:text-white rounded-lg text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase transition cursor-pointer flex items-center justify-center space-x-1"
            >
              <Home className="w-3 h-3 text-rose-400" />
              <span>TITLE</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
