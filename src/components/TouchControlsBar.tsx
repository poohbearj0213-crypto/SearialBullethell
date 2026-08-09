import React from 'react';
import { gameEngine } from '../game/gameEngine';
import { Polarity } from '../types';
import { triggerHaptic } from '../game/haptics';
import { Zap, Radio, Sliders, BatteryCharging, Crosshair, Shield, Sparkles } from 'lucide-react';

interface TouchControlsBarProps {
  polarity: Polarity;
  laserEnergy: number;
  homingEnergy: number;
  onOpenHangar: () => void;
  className?: string;
}

export const TouchControlsBar: React.FC<TouchControlsBarProps> = ({
  polarity,
  laserEnergy,
  homingEnergy,
  onOpenHangar,
  className = '',
}) => {
  const isBlue = polarity === Polarity.BLUE;

  return (
    <div className={`flex lg:hidden items-center justify-between w-full p-1 sm:p-1.5 bg-slate-950 border-t border-slate-800 gap-1 overflow-x-auto select-none shrink-0 ${className}`}>
      {/* SHOOT BUTTON */}
      <button
        onTouchStart={() => {
          triggerHaptic('touch');
          gameEngine.isFiringOverride = true;
        }}
        onTouchEnd={() => {
          gameEngine.isFiringOverride = false;
        }}
        onMouseDown={() => {
          gameEngine.isFiringOverride = true;
        }}
        onMouseUp={() => {
          gameEngine.isFiringOverride = false;
        }}
        className="py-1.5 px-2 bg-sky-500/20 border border-sky-400 text-sky-300 rounded-lg font-bold text-[9px] sm:text-xs tracking-wider uppercase active:scale-95 flex items-center justify-center space-x-1 cursor-pointer shrink-0"
      >
        <Crosshair className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span>SHOOT</span>
      </button>

      {/* POLARITY SHIFT BUTTON */}
      <button
        onTouchStart={() => {
          triggerHaptic('polarity');
          gameEngine.togglePolarity();
        }}
        onClick={() => {
          triggerHaptic('polarity');
          gameEngine.togglePolarity();
        }}
        className={`py-1.5 px-2 rounded-lg border font-bold text-[9px] sm:text-xs tracking-wider uppercase transition-all flex items-center justify-center space-x-1 cursor-pointer shrink-0 ${
          isBlue
            ? 'bg-sky-950 text-sky-300 border-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]'
            : 'bg-rose-950 text-rose-300 border-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]'
        }`}
      >
        <Zap className="w-3.5 h-3.5 shrink-0" />
        <span>{isBlue ? 'BLUE' : 'RED'}</span>
      </button>

      {/* PHASE-SHIFT PULSE BUTTON */}
      <button
        onTouchStart={() => {
          triggerHaptic('touch');
          gameEngine.triggerPhaseShiftPulse();
        }}
        onClick={() => {
          triggerHaptic('touch');
          gameEngine.triggerPhaseShiftPulse();
        }}
        className="py-1.5 px-2 bg-sky-950/80 border border-sky-400 text-sky-300 rounded-lg font-bold text-[9px] sm:text-xs tracking-wider uppercase flex items-center justify-center space-x-1 cursor-pointer shrink-0"
      >
        <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span>PHASE [Q]</span>
      </button>

      {/* GRAVITY WELL BUTTON */}
      <button
        onTouchStart={() => {
          triggerHaptic('touch');
          gameEngine.triggerGravityWell();
        }}
        onClick={() => {
          triggerHaptic('touch');
          gameEngine.triggerGravityWell();
        }}
        className="py-1.5 px-2 bg-purple-950/80 border border-purple-400 text-purple-300 rounded-lg font-bold text-[9px] sm:text-xs tracking-wider uppercase flex items-center justify-center space-x-1 cursor-pointer shrink-0"
      >
        <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
        <span>WELL [E]</span>
      </button>

      {/* LASER CANNON BUTTON */}
      <button
        onTouchStart={() => {
          triggerHaptic('laser');
          gameEngine.triggerLaserPulse();
        }}
        onClick={() => {
          triggerHaptic('laser');
          gameEngine.triggerLaserPulse();
        }}
        className={`py-1.5 px-2 rounded-lg border font-bold text-[9px] sm:text-xs tracking-wider uppercase transition-all flex items-center justify-center space-x-1 cursor-pointer shrink-0 ${
          laserEnergy >= 25
            ? 'bg-gradient-to-r from-purple-600 to-rose-500 text-white border-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.6)]'
            : 'bg-slate-900 border-slate-800 text-slate-500'
        }`}
      >
        <BatteryCharging className="w-3.5 h-3.5 shrink-0" />
        <span>LASER ({Math.floor(laserEnergy)}%)</span>
      </button>

      {/* HOMING MISSILE BUTTON */}
      <button
        onTouchStart={() => {
          triggerHaptic('homing');
          gameEngine.triggerHomingDischarge();
        }}
        onClick={() => {
          triggerHaptic('homing');
          gameEngine.triggerHomingDischarge();
        }}
        className="py-1.5 px-2 bg-slate-900 border border-sky-500/60 text-sky-300 rounded-lg font-bold text-[9px] sm:text-xs tracking-wider uppercase flex items-center justify-center space-x-1 cursor-pointer shrink-0"
      >
        <Radio className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span>MISSILES ({homingEnergy})</span>
      </button>

      {/* HANGAR BUTTON */}
      <button
        onClick={() => {
          triggerHaptic('ui');
          onOpenHangar();
        }}
        className="py-1.5 px-2 bg-slate-900 border border-slate-700 text-slate-300 rounded-lg font-bold text-[9px] sm:text-xs tracking-wider uppercase flex items-center justify-center space-x-1 cursor-pointer shrink-0"
      >
        <Sliders className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span>HANGAR</span>
      </button>
    </div>
  );
};
