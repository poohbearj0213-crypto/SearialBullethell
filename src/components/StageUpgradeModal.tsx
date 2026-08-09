import React, { useEffect, useState } from 'react';
import { RpgUpgrade, UpgradeRarity } from '../game/rpgUpgrades';
import { gameEngine } from '../game/gameEngine';
import { soundEngine } from '../audio/soundEngine';
import { gamepadEngine } from '../game/gamepadEngine';
import {
  Zap,
  Shield,
  Target,
  Cpu,
  Sparkles,
  Flame,
  Crosshair,
  Orbit,
  Radio,
  ZapOff,
  Award,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  Sliders,
  Anvil,
  Bot,
  Wrench,
  ShieldCheck,
  HeartPulse,
} from 'lucide-react';

interface StageUpgradeModalProps {
  onComplete: () => void;
  onOpenHangar?: () => void;
  onOpenVault?: () => void;
  onOpenGacha?: () => void;
}

const RARITY_STYLES: Record<
  UpgradeRarity,
  {
    border: string;
    bg: string;
    badgeBg: string;
    badgeText: string;
    glow: string;
  }
> = {
  COMMON: {
    border: 'border-slate-500/80 hover:border-slate-300',
    bg: 'bg-slate-950/90 hover:bg-slate-900',
    badgeBg: 'bg-slate-800',
    badgeText: 'text-slate-300',
    glow: 'hover:shadow-[0_0_20px_rgba(148,163,184,0.25)]',
  },
  RARE: {
    border: 'border-sky-500/80 hover:border-sky-300',
    bg: 'bg-sky-950/90 hover:bg-sky-900',
    badgeBg: 'bg-sky-900/80',
    badgeText: 'text-sky-300',
    glow: 'hover:shadow-[0_0_25px_rgba(56,189,248,0.4)]',
  },
  EPIC: {
    border: 'border-purple-500/80 hover:border-purple-300',
    bg: 'bg-purple-950/90 hover:bg-purple-900',
    badgeBg: 'bg-purple-900/80',
    badgeText: 'text-purple-300',
    glow: 'hover:shadow-[0_0_30px_rgba(168,85,247,0.45)]',
  },
  LEGENDARY: {
    border: 'border-amber-400 hover:border-amber-200',
    bg: 'bg-amber-950/90 hover:bg-amber-900',
    badgeBg: 'bg-amber-900/80',
    badgeText: 'text-amber-300 font-bold',
    glow: 'hover:shadow-[0_0_35px_rgba(251,191,36,0.55)]',
  },
};

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Zap,
  Shield,
  Target,
  Cpu,
  Sparkles,
  Flame,
  Crosshair,
  Orbit,
  Radio,
  ZapOff,
  Award,
};

export const StageUpgradeModal: React.FC<StageUpgradeModalProps> = ({
  onComplete,
  onOpenHangar,
  onOpenVault,
  onOpenGacha,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const offered = gameEngine.offeredUpgrades;
  const acquired = gameEngine.acquiredUpgrades;
  const currentStage = gameEngine.stats.stage;
  const sectorInfo = gameEngine.getSectorProgressInfo();

  // Auto-select first item by default
  useEffect(() => {
    if (offered.length > 0 && !selectedId) {
      setSelectedId(offered[0].id);
    }
  }, [offered]);

  // Gamepad Navigation Listener for Upgrade Selection
  useEffect(() => {
    const interval = setInterval(() => {
      if (!gamepadEngine.isConnected || offered.length === 0) return;

      if (gamepadEngine.isPressedOnce('left') || gamepadEngine.isPressedOnce('up')) {
        soundEngine.playGraze();
        gamepadEngine.playRumble('ui');
        setFocusedIndex((prev) => {
          const next = (prev - 1 + offered.length) % offered.length;
          setSelectedId(offered[next].id);
          return next;
        });
      }

      if (gamepadEngine.isPressedOnce('right') || gamepadEngine.isPressedOnce('down')) {
        soundEngine.playGraze();
        gamepadEngine.playRumble('ui');
        setFocusedIndex((prev) => {
          const next = (prev + 1) % offered.length;
          setSelectedId(offered[next].id);
          return next;
        });
      }

      if (gamepadEngine.isPressedOnce('confirm') || gamepadEngine.isPressedOnce('fire')) {
        const targetId = selectedId || offered[focusedIndex]?.id;
        if (targetId) {
          gamepadEngine.playRumble('powerup');
          gameEngine.applyUpgrade(targetId);
          onComplete();
        }
      }
    }, 80);

    return () => clearInterval(interval);
  }, [offered, focusedIndex, selectedId, onComplete]);

  const handleSelect = (upgrade: RpgUpgrade) => {
    soundEngine.playPowerUp();
    setSelectedId(upgrade.id);
  };

  const handleConfirm = () => {
    if (!selectedId) return;
    gameEngine.applyUpgrade(selectedId);
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/95 p-3 sm:p-5 text-white overflow-hidden select-none font-mono min-h-0">
      {/* HEADER SECTION */}
      <div className="w-full max-w-2xl text-center space-y-1 shrink-0">
        <div className="inline-flex items-center space-x-2 px-3 py-0.5 bg-emerald-950/80 border border-emerald-500/60 rounded-full text-emerald-400 text-[9px] sm:text-[10px] tracking-[2px] uppercase shadow-[0_0_15px_rgba(52,211,153,0.2)]">
          <Award className="w-3.5 h-3.5 text-emerald-400" />
          <span>SECTOR 0{currentStage} CLEARED — {sectorInfo.sectorName}</span>
        </div>

        <h2 className="text-base sm:text-xl font-black tracking-[3px] uppercase bg-gradient-to-r from-emerald-300 via-sky-200 to-amber-300 bg-clip-text text-transparent">
          SECTOR CLEAR & TACTICAL UPGRADE
        </h2>

        {/* HULL RESERVES FULLY REPAIRED NOTIFICATION BANNER */}
        <div className="mx-auto max-w-xl p-2 bg-emerald-950/80 border border-emerald-500/50 rounded-xl flex items-center justify-between text-left text-[10px] sm:text-xs shadow-[0_0_20px_rgba(52,211,153,0.15)] my-1">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-900/60 border border-emerald-400/80 flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(52,211,153,0.4)]">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <span className="font-extrabold text-emerald-300 tracking-wider uppercase block text-[10px] sm:text-xs">
                HULL RESERVES FULLY REPAIRED (5/5 CAPACITY)
              </span>
              <span className="text-[9px] sm:text-[10px] text-slate-300 font-sans block">
                Hull integrity 100% restored • Aegis shields recharged • Reactor stress reset
              </span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="px-2 py-1 bg-emerald-500 text-slate-950 font-black rounded text-[9px] uppercase tracking-wider">
              100% MAX
            </span>
          </div>
        </div>

        <p className="text-[10px] sm:text-[11px] text-slate-400 tracking-wider">
          SELECT 1 PERMANENT TACTICAL PERK FOR YOUR SHIP & DRONES
        </p>

        {/* STATS BRIEF BAR */}
        <div className="grid grid-cols-3 gap-2 p-1.5 sm:p-2 bg-slate-900/80 border border-slate-800 rounded-lg text-left text-[10px] sm:text-[11px] mt-1">
          <div>
            <span className="text-slate-500 block text-[8px] sm:text-[9px] uppercase">SECTOR SCORE</span>
            <span className="text-sky-400 font-bold">{gameEngine.stats.score.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[8px] sm:text-[9px] uppercase">MAX COMBOS</span>
            <span className="text-amber-400 font-bold">{gameEngine.stats.maxCombo || 0}x BARRAGE</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[8px] sm:text-[9px] uppercase">BULLETS ABSORBED</span>
            <span className="text-purple-400 font-bold">{gameEngine.stats.bulletsAbsorbed}</span>
          </div>
        </div>
      </div>

      {/* 3 RANDOMLY GENERATED RPG CARDS */}
      <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 my-2 flex-1 min-h-0">
        {offered.map((upgrade) => {
          const isSelected = selectedId === upgrade.id;
          const styles = RARITY_STYLES[upgrade.rarity] || RARITY_STYLES.COMMON;
          const IconComp = ICON_MAP[upgrade.iconName] || Zap;

          return (
            <button
              key={upgrade.id}
              onClick={() => handleSelect(upgrade)}
              className={`relative flex flex-col justify-between p-2.5 sm:p-3.5 rounded-xl border-2 transition-all duration-200 text-left min-h-0 ${styles.bg} ${
                isSelected
                  ? 'border-emerald-400 bg-emerald-950/40 shadow-[0_0_20px_rgba(52,211,153,0.5)] ring-2 ring-emerald-400/50'
                  : `${styles.border} ${styles.glow}`
              }`}
            >
              {/* CARD TOP BADGES */}
              <div className="flex flex-col justify-between flex-1 min-h-0">
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] uppercase tracking-wider ${styles.badgeBg} ${styles.badgeText}`}
                  >
                    {upgrade.rarity}
                  </span>

                  <span className="text-[8px] sm:text-[9px] text-slate-400 uppercase tracking-wider truncate max-w-[80px]">
                    {upgrade.category}
                  </span>
                </div>

                {/* ICON & TITLE */}
                <div className="flex items-center space-x-2 mb-1.5">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                    <IconComp className="w-4 h-4 text-sky-400" />
                  </div>

                  <h3 className="font-extrabold text-xs sm:text-sm text-white tracking-wide leading-snug line-clamp-1">
                    {upgrade.title}
                  </h3>
                </div>

                {/* DESCRIPTION */}
                <p className="text-[10px] sm:text-[11px] text-slate-300 leading-tight mb-2 font-sans line-clamp-3 flex-1">
                  {upgrade.description}
                </p>
              </div>

              {/* STAT HIGHLIGHT & SELECTION */}
              <div className="shrink-0 pt-1">
                <div className="p-1 sm:p-1.5 rounded bg-slate-900/90 border border-slate-800 text-[9px] sm:text-[10px] font-bold text-emerald-400 flex items-center space-x-1 mb-1.5">
                  <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="truncate">{upgrade.statBonusText}</span>
                </div>

                <div
                  className={`w-full py-1 sm:py-1.5 rounded text-[9px] sm:text-[10px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1 transition-colors ${
                    isSelected
                      ? 'bg-emerald-500 text-black'
                      : 'bg-slate-800 text-slate-300 group-hover:bg-slate-700'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-black" />
                      <span>SELECTED</span>
                    </>
                  ) : (
                    <span>SELECT UPGRADE</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* FOOTER ACTIONS: DEPLOY TO NEXT SECTOR & HANGAR / SHOP / VAULT ACCESS */}
      <div className="w-full max-w-2xl space-y-2 shrink-0 pb-1">
        {/* PRIMARY & SECONDARY ACTION BUTTONS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {/* CONFIRM AND DEPLOY BUTTON */}
          <button
            disabled={!selectedId}
            onClick={handleConfirm}
            className={`py-2.5 sm:py-3 px-4 rounded-xl font-black text-xs tracking-[2px] uppercase flex items-center justify-center space-x-2 transition-all duration-200 cursor-pointer ${
              selectedId
                ? 'bg-gradient-to-r from-emerald-500 to-sky-400 text-slate-950 hover:brightness-110 shadow-[0_0_20px_rgba(16,185,129,0.6)]'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
            }`}
          >
            <span>PROCEED TO SECTOR 0{currentStage + 1}</span>
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* OPEN HANGAR & MODDING BAY BUTTON */}
          {onOpenHangar && (
            <button
              onClick={() => {
                if (selectedId) {
                  gameEngine.applyUpgrade(selectedId);
                }
                onOpenHangar();
              }}
              className="py-2.5 sm:py-3 px-4 bg-slate-900 border border-sky-500/80 text-sky-300 hover:bg-sky-950 hover:text-white rounded-xl font-bold text-xs tracking-[1.5px] uppercase flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-lg shadow-sky-500/10"
            >
              <Sliders className="w-4 h-4 text-sky-400" />
              <span>RETURN TO HANGAR & MODDING BAY</span>
            </button>
          )}
        </div>

        {/* AUXILIARY VAULT & WARP GACHA SHORTCUTS */}
        {(onOpenVault || onOpenGacha) && (
          <div className="flex items-center justify-center space-x-3 pt-1">
            {onOpenGacha && (
              <button
                onClick={() => {
                  if (selectedId) gameEngine.applyUpgrade(selectedId);
                  onOpenGacha();
                }}
                className="text-[10px] text-amber-400 hover:text-amber-200 font-bold tracking-wider uppercase flex items-center space-x-1 bg-amber-950/40 border border-amber-500/30 px-3 py-1 rounded-lg transition"
              >
                <Bot className="w-3 h-3 text-amber-400" />
                <span>WARP GACHA BANNER (+2000 CRYSTALS EARNED)</span>
              </button>
            )}

            {onOpenVault && (
              <button
                onClick={() => {
                  if (selectedId) gameEngine.applyUpgrade(selectedId);
                  onOpenVault();
                }}
                className="text-[10px] text-purple-400 hover:text-purple-200 font-bold tracking-wider uppercase flex items-center space-x-1 bg-purple-950/40 border border-purple-500/30 px-3 py-1 rounded-lg transition"
              >
                <Anvil className="w-3 h-3 text-purple-400" />
                <span>FORGE GEAR IN ARPG VAULT</span>
              </button>
            )}
          </div>
        )}

        {/* ACTIVE RUN UPGRADES BADGES */}
        {acquired.length > 0 && (
          <div className="pt-1.5 border-t border-slate-800/80 text-left">
            <span className="text-[8px] sm:text-[9px] text-slate-500 uppercase tracking-widest block mb-1">
              ACTIVE PERKS ({acquired.length})
            </span>
            <div className="flex flex-wrap gap-1 max-h-12 overflow-hidden">
              {acquired.map((u, idx) => (
                <div
                  key={idx}
                  className="px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded text-[8px] sm:text-[9px] text-sky-300 flex items-center space-x-1"
                >
                  <Sparkles className="w-2.5 h-2.5 text-sky-400" />
                  <span className="truncate max-w-[110px]">{u.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

