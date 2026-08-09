import React from 'react';
import { gameEngine } from '../game/gameEngine';
import { Polarity } from '../types';
import { soundEngine } from '../audio/soundEngine';
import {
  Zap,
  Shield,
  Sliders,
  Flame,
  Activity,
  Award,
  Sparkles,
  Radio,
  Keyboard,
  BatteryCharging,
} from 'lucide-react';

interface ShipDiagnosticsPanelProps {
  score: number;
  highScore: number;
  polarity: Polarity;
  lives: number;
  homingEnergy: number;
  laserEnergy: number;
  onOpenHangar: () => void;
  className?: string;
}

export const ShipDiagnosticsPanel: React.FC<ShipDiagnosticsPanelProps> = ({
  score,
  highScore,
  polarity,
  lives,
  homingEnergy,
  laserEnergy,
  onOpenHangar,
  className = '',
}) => {
  const isBlue = polarity === Polarity.BLUE;
  const pLvl = gameEngine.player.powerLevel || 1;
  const fLvl = gameEngine.player.fireSpeedLevel || 1;
  const shieldBarriers = gameEngine.player.shield || 0;
  const wType = gameEngine.player.weaponType || 'STANDARD';

  return (
    <aside className={`flex flex-col justify-between p-2.5 xl:p-3 bg-slate-950/95 border-r border-slate-800 text-white font-mono select-none z-10 h-full min-h-0 overflow-hidden ${className}`}>
      <div className="flex flex-col justify-between flex-1 min-h-0 space-y-1.5 xl:space-y-2">
        {/* BRANDING HEADER */}
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-800 shrink-0">
          <div>
            <div className="text-[8px] xl:text-[9px] text-slate-500 uppercase tracking-[2px]">BULLET-H3LL SYSTEM</div>
            <h1 className="text-sm xl:text-base font-black tracking-[2px] text-sky-400">BULLET-H3LL OS</h1>
          </div>
          <div className="w-6 h-6 xl:w-7 xl:h-7 rounded-lg bg-sky-950 border border-sky-500/50 flex items-center justify-center">
            <Activity className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
          </div>
        </div>

        {/* SCORES CARD */}
        <div className="p-2 xl:p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg space-y-1 shrink-0">
          <div>
            <div className="text-[8px] text-slate-500 uppercase tracking-widest">RECORD HIGH SCORE</div>
            <div className="text-sm xl:text-base font-black text-sky-400 tracking-wider">
              {highScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[8px] text-slate-500 uppercase tracking-widest">CURRENT SCORE</div>
            <div className="text-base xl:text-lg font-black text-white tracking-wider">
              {score.toLocaleString()}
            </div>
          </div>
        </div>

        {/* ACTIVE POLARITY MODULE */}
        <div className="space-y-1 shrink-0">
          <div className="flex items-center justify-between text-[8px] text-slate-400 uppercase tracking-widest">
            <span>ACTIVE POLARITY</span>
            <span className="text-slate-500">[K / SHIFT]</span>
          </div>

          <button
            onClick={() => gameEngine.togglePolarity()}
            className={`w-full py-1.5 xl:py-2 px-2.5 rounded-lg border-2 flex items-center justify-between transition-all duration-200 cursor-pointer ${
              isBlue
                ? 'bg-sky-950/90 text-sky-300 border-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.4)]'
                : 'bg-rose-950/90 text-rose-300 border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.4)]'
            }`}
          >
            <div className="flex items-center space-x-1.5">
              <Zap className={`w-4 h-4 ${isBlue ? 'text-sky-400 animate-pulse' : 'text-rose-400 animate-pulse'}`} />
              <span className="font-extrabold text-xs xl:text-sm tracking-[1px]">{isBlue ? 'BLUE' : 'RED'} POLARITY</span>
            </div>
            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-black/40 uppercase tracking-wider">
              {isBlue ? 'ABSORB BLUE' : 'ABSORB RED'}
            </span>
          </button>
        </div>

        {/* SPECIAL WEAPONS ENERGY GAUGES */}
        <div className="p-2 xl:p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg space-y-1.5 shrink-0">
          {/* HOMING MISSILE CHARGE */}
          <div>
            <div className="flex items-center justify-between text-[8px] text-slate-400 uppercase tracking-widest mb-0.5">
              <span className="flex items-center gap-1">
                <Radio className="w-3 h-3 text-sky-400" />
                <span>HOMING DISCHARGE</span>
              </span>
              <span className="text-sky-400 font-bold">{homingEnergy} / 12</span>
            </div>
            <div className="grid grid-cols-12 gap-0.5 h-1.5 bg-slate-950 p-0.5 rounded border border-slate-800">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-full rounded-xs transition-all ${
                    i < homingEnergy
                      ? 'bg-sky-400 shadow-[0_0_4px_#38bdf8]'
                      : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* HYPER LASER CANNON PULSE */}
          <div>
            <div className="flex items-center justify-between text-[8px] text-slate-400 uppercase tracking-widest mb-0.5">
              <span className="flex items-center gap-1">
                <BatteryCharging className="w-3 h-3 text-purple-400" />
                <span>HYPER LASER CANNON</span>
              </span>
              <span className={laserEnergy >= 25 ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                {laserEnergy >= 100 ? 'MAX READY' : laserEnergy >= 25 ? 'READY' : `${Math.floor(laserEnergy)}%`}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-950 p-0.5 rounded border border-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-xs transition-all duration-150 ${
                  laserEnergy >= 25
                    ? 'bg-gradient-to-r from-sky-400 via-purple-500 to-amber-400 shadow-[0_0_8px_rgba(168,85,247,0.8)]'
                    : 'bg-sky-500/40'
                }`}
                style={{ width: `${laserEnergy}%` }}
              />
            </div>
          </div>
        </div>

        {/* WEAPON SYSTEM DIAGNOSTICS */}
        <div className="p-2 xl:p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg space-y-1 text-[9px] shrink-0">
          <div className="text-[8px] text-amber-400 font-extrabold uppercase tracking-widest flex items-center justify-between border-b border-slate-800 pb-0.5">
            <span>WEAPON HARDWARE</span>
            <span className="text-slate-500">{wType}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">MULTISHOT</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-xs border ${
                    i < pLvl
                      ? 'bg-amber-400 border-amber-300 shadow-[0_0_4px_rgba(251,191,36,0.6)]'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">FIRE SPEED</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-xs border ${
                    i < fLvl
                      ? 'bg-emerald-400 border-emerald-300 shadow-[0_0_4px_rgba(52,211,153,0.6)]'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">AEGIS SHIELD</span>
            <span className={shieldBarriers > 0 ? 'text-amber-300 font-bold' : 'text-slate-600'}>
              {shieldBarriers > 0 ? `${shieldBarriers} BARRIER(S)` : 'DISCHARGED'}
            </span>
          </div>
        </div>

        {/* HULL INTEGRITY (LIVES) */}
        <div className="p-2 xl:p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg space-y-1 shrink-0">
          <div className="flex items-center justify-between text-[8px] text-slate-400 uppercase tracking-widest">
            <span>HULL RESERVES ({lives}/5)</span>
            <span className={lives >= 5 ? 'text-emerald-400 font-extrabold flex items-center gap-1' : 'text-sky-400 font-bold'}>
              {lives >= 5 ? 'MAX REPAIRED' : `${Math.round((lives / 5) * 100)}%`}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-xs border transition-all ${
                  i < lives
                    ? lives >= 5
                      ? 'bg-emerald-400 border-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                      : 'bg-sky-400 border-sky-300 shadow-[0_0_6px_rgba(56,189,248,0.6)]'
                    : 'bg-slate-950 border-slate-800 opacity-25'
                }`}
              />
            ))}
          </div>
        </div>

        {/* SHIP & PILOT CUSTOMIZER BUTTON */}
        <button
          onClick={onOpenHangar}
          className="w-full py-1.5 xl:py-2 bg-sky-950/80 hover:bg-sky-900 border border-sky-500/60 text-sky-300 hover:text-white rounded-lg font-mono text-[9px] xl:text-[10px] font-bold tracking-wider uppercase transition-all flex items-center justify-center space-x-1.5 shadow-md shrink-0 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5 text-sky-400" />
          <span>HANGAR & CUSTOMIZER</span>
        </button>
      </div>

      {/* CONTROLS CHEATSHEET FOOTER */}
      <div className="pt-2 mt-1.5 border-t border-slate-800/80 text-[8px] text-slate-500 space-y-0.5 shrink-0">
        <div className="flex items-center justify-between text-slate-400 mb-0.5">
          <div className="flex items-center gap-1">
            <Keyboard className="w-3 h-3 text-sky-400" />
            <span className="font-bold uppercase tracking-wider">CONTROLS</span>
          </div>
          <span className="text-emerald-400 font-bold">🎮 XINPUT READY</span>
        </div>
        <div>[WASD / STICK] MANEUVER</div>
        <div>[SPACE / A] CANNON FIRE</div>
        <div>[K / B] SHIFT POLARITY</div>
        <div>[Q / LB] PHASE-SHIFT PULSE</div>
        <div>[E / RB] GRAVITY WELL SINGULARITY</div>
        <div>[F / X] HYPER LASER BEAM</div>
        <div>[L / Y] HOMING MISSILES</div>
      </div>
    </aside>
  );
};
