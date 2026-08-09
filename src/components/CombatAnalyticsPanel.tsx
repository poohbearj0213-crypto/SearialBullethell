import React from 'react';
import { gameEngine } from '../game/gameEngine';
import { TacticalRadar } from './TacticalRadar';
import { soundEngine } from '../audio/soundEngine';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Flame,
  Award,
  Target,
  Shield,
  Zap,
  Activity,
  Cpu,
} from 'lucide-react';

interface CombatAnalyticsPanelProps {
  chain: number;
  maxChain: number;
  isMuted: boolean;
  onToggleMute: () => void;
  className?: string;
}

export const CombatAnalyticsPanel: React.FC<CombatAnalyticsPanelProps> = ({
  chain,
  maxChain,
  isMuted,
  onToggleMute,
  className = '',
}) => {
  const currentStage = gameEngine.stats.stage;
  const comboCount = gameEngine.player.comboCount || 0;
  const maxCombo = gameEngine.player.maxCombo || 0;
  const comboMult = gameEngine.player.comboMultiplier || 1.0;
  const comboTimer = gameEngine.player.comboTimer || 0;
  const comboMaxTimer = gameEngine.player.comboMaxTimer || 180;
  const acquiredUpgrades = gameEngine.acquiredUpgrades || [];

  const sectorInfo = gameEngine.getSectorProgressInfo();

  return (
    <aside className={`flex flex-col justify-between p-2.5 xl:p-3 bg-slate-950/95 border-l border-slate-800 text-white font-mono select-none z-10 h-full min-h-0 overflow-hidden ${className}`}>
      <div className="flex flex-col justify-between flex-1 min-h-0 space-y-1.5 xl:space-y-2">
        {/* CHAIN MULTIPLIER HEADER */}
        <div className="p-2 xl:p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg shrink-0">
          <div className="text-[8px] text-slate-500 uppercase tracking-widest mb-0.5">
            CHAIN MULTIPLIER
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl xl:text-3xl font-black text-white tracking-tight">
              x{chain}
            </span>
            <span className="text-[9px] font-bold text-sky-400 tracking-wider uppercase">
              {chain >= 10 ? 'S-RANK FLOW' : chain >= 5 ? 'A-RANK FLOW' : 'CHAIN LINK'}
            </span>
          </div>
        </div>

        {/* FUNCTIONAL TACTICAL RADAR */}
        <TacticalRadar className="shrink-0" />

        {/* BARRAGE COMBO METRICS CARD */}
        <div className="p-2 xl:p-2.5 bg-gradient-to-br from-indigo-950/80 via-slate-900 to-slate-950 border border-indigo-500/40 rounded-lg space-y-1 shadow-[0_0_12px_rgba(99,102,241,0.15)] shrink-0">
          <div className="flex items-center justify-between text-[8px] font-extrabold uppercase tracking-widest text-indigo-300">
            <span className="flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${comboCount >= 10 ? 'bg-rose-500 animate-ping' : 'bg-indigo-400'}`} />
              <span>BARRAGE COMBO</span>
            </span>
            <span className="text-amber-400">MAX {maxCombo}x</span>
          </div>

          <div className="flex items-baseline justify-between">
            <div className="text-xl xl:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-rose-400 to-indigo-300">
              {comboCount} <span className="text-[8px] text-slate-400 font-normal">KILLS</span>
            </div>
            <div className="text-right">
              <div className="text-[10px] xl:text-xs font-black text-amber-300">{comboMult.toFixed(1)}x MULT</div>
              <div className="text-[8px] text-emerald-400 font-bold">
                +{Math.round(((gameEngine.player.comboDamageMult || 1.0) - 1) * 100)}% ATK
              </div>
            </div>
          </div>

          {/* COMBO DECAY TIMER BAR */}
          <div className="h-1 w-full bg-slate-950 rounded border border-slate-800 overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-rose-500 to-amber-400 transition-all duration-75 rounded-xs"
              style={{
                width: `${Math.max(0, Math.min(100, (comboTimer / comboMaxTimer) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* COMBAT STATS GRID */}
        <div className="grid grid-cols-2 gap-1.5 text-center text-[9px] shrink-0">
          <div className="p-1.5 xl:p-2 bg-slate-900/80 border border-slate-800 rounded-lg">
            <div className="text-[7px] xl:text-[8px] text-slate-500 uppercase tracking-widest mb-0.5">ABSORBED</div>
            <div className="text-sm xl:text-base font-extrabold text-sky-400">{gameEngine.stats.bulletsAbsorbed}</div>
          </div>
          <div className="p-1.5 xl:p-2 bg-slate-900/80 border border-slate-800 rounded-lg">
            <div className="text-[7px] xl:text-[8px] text-slate-500 uppercase tracking-widest mb-0.5">GRAZE</div>
            <div className="text-sm xl:text-base font-extrabold text-amber-400">{gameEngine.stats.grazeCount}</div>
          </div>
        </div>

        {/* IMPROVED SECTOR TRACKING TELEMETRY */}
        <div className="p-2 xl:p-2.5 bg-slate-900/90 border border-sky-500/30 rounded-lg space-y-1.5 shrink-0 shadow-[0_0_15px_rgba(2,132,199,0.15)]">
          {/* SECTOR & THREAT LEVEL HEADER */}
          <div className="flex items-center justify-between text-[8px] uppercase tracking-widest border-b border-slate-800 pb-1">
            <span className="text-sky-300 font-extrabold">
              SECTOR 0{sectorInfo.sectorNumber} / 09
            </span>
            <span
              className="px-1.5 py-0.5 rounded bg-slate-950 font-bold text-[7px] border border-slate-800"
              style={{ color: sectorInfo.threatLevelColor }}
            >
              {sectorInfo.threatLevelLabel}
            </span>
          </div>

          {/* SECTOR ENVIRONMENT NAME */}
          <div className="flex items-center justify-between">
            <span className="text-xs xl:text-sm font-black text-white tracking-wider">
              {sectorInfo.sectorName}
            </span>
            <span className="text-[8px] font-bold text-slate-400">
              {sectorInfo.enemiesCount} CONTACTS
            </span>
          </div>

          {/* CURRENT WAVE & COUNTDOWN STATUS */}
          <div className="flex items-center justify-between text-[8px] text-slate-300 font-semibold">
            <span className="text-amber-400 font-bold">{sectorInfo.currentWaveText}</span>
            <span className="text-sky-400 font-mono font-bold">{sectorInfo.countdownText}</span>
          </div>

          {/* DYNAMIC SECTOR PROGRESS BAR */}
          <div className="space-y-0.5">
            <div className="flex justify-between items-center text-[7px] text-slate-400 uppercase">
              <span>SECTOR COMPLETION</span>
              <span className="text-sky-400 font-bold">{sectorInfo.progressPercent}%</span>
            </div>
            <div className="h-2 w-full bg-slate-950 rounded border border-slate-800 overflow-hidden p-0.5 relative">
              <div
                className="h-full bg-gradient-to-r from-sky-500 via-indigo-400 to-emerald-400 rounded-xs transition-all duration-300 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
                style={{ width: `${sectorInfo.progressPercent}%` }}
              />
            </div>
          </div>

          {/* SECTOR ENVIRONMENT MODIFIER */}
          <div className="text-[7.5px] text-slate-400 flex items-center justify-between pt-0.5 border-t border-slate-800/80">
            <span className="text-slate-500 uppercase">MODIFIER:</span>
            <span className="text-sky-300 font-bold truncate max-w-[130px]">{sectorInfo.sectorModifier}</span>
          </div>
        </div>

        {/* ACTIVE RPG UPGRADES INVENTORY */}
        <div className="p-2 xl:p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg space-y-1 shrink-0">
          <div className="flex items-center justify-between text-[8px] text-slate-400 uppercase tracking-widest">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              <span>ACTIVE PERKS</span>
            </span>
            <span className="text-emerald-400 font-bold">{acquiredUpgrades.length}</span>
          </div>

          {acquiredUpgrades.length === 0 ? (
            <div className="text-[8px] text-slate-600 italic py-0.5">
              CLEAR SECTORS FOR PERKS
            </div>
          ) : (
            <div className="flex flex-wrap gap-1 max-h-16 overflow-hidden">
              {acquiredUpgrades.map((u, idx) => (
                <div
                  key={idx}
                  className="px-1.5 py-0.5 bg-slate-950 border border-slate-700/80 rounded text-[8px] text-sky-300 font-mono flex items-center space-x-1"
                >
                  <Cpu className="w-2.5 h-2.5 text-sky-400 shrink-0" />
                  <span className="truncate max-w-[100px]">{u.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AUDIO CONTROL BUTTON */}
      <div className="pt-2 mt-1 border-t border-slate-800/80 shrink-0">
        <button
          onClick={onToggleMute}
          className="w-full py-1.5 xl:py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-sky-500/60 rounded-lg text-[10px] font-mono text-slate-300 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
        >
          {isMuted ? (
            <VolumeX className="w-3.5 h-3.5 text-rose-400" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-sky-400" />
          )}
          <span>{isMuted ? 'AUDIO MUTED' : 'AUDIO ACTIVE'}</span>
        </button>
      </div>
    </aside>
  );
};
