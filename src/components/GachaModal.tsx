import React, { useState, useEffect, useRef } from 'react';
import { gachaEngine, GACHA_ITEMS, GACHA_BANNERS, SCRAP_SHOP_ITEMS } from '../game/gachaSystem';
import { gameEngine } from '../game/gameEngine';
import { soundEngine } from '../audio/soundEngine';
import {
  GachaBanner,
  GachaPullResult,
  GachaItemDefinition,
  PartCategory,
  ItemRarity,
  BannerId,
} from '../types';
import {
  X,
  Sparkles,
  Zap,
  Shield,
  Crosshair,
  Sliders,
  RotateCw,
  ShoppingBag,
  Award,
  ChevronRight,
  Info,
  CheckCircle2,
  Lock,
  ArrowUpRight,
  Cpu,
  Flame,
} from 'lucide-react';

interface GachaModalProps {
  onClose: () => void;
}

export const GachaModal: React.FC<GachaModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'banner' | 'inventory' | 'shop' | 'rates'>('banner');
  const [selectedBannerId, setSelectedBannerId] = useState<BannerId>('singularity_rateup');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | PartCategory>('ALL');
  const [selectedItemId, setSelectedItemId] = useState<string>('pilot_saria_vane');

  // Gacha Animation & Reveal State
  const [isWarping, setIsWarping] = useState(false);
  const [pullResults, setPullResults] = useState<GachaPullResult[] | null>(null);
  const [revealedIndex, setRevealedIndex] = useState(0);

  // Currency & Local UI Sync State
  const [crystals, setCrystals] = useState(gachaEngine.state.starCrystals);
  const [beacons, setBeacons] = useState(gachaEngine.state.warpBeacons);
  const [scrap, setScrap] = useState(gachaEngine.state.alloyScrap);

  const portalCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const refreshCurrency = () => {
    setCrystals(gachaEngine.state.starCrystals);
    setBeacons(gachaEngine.state.warpBeacons);
    setScrap(gachaEngine.state.alloyScrap);
  };

  // Warp Portal Particle Animation Loop
  useEffect(() => {
    const canvas = portalCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let time = 0;

    const renderPortal = () => {
      time += 0.02;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // Dark background gradient
      const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 180);
      bgGrad.addColorStop(0, '#020617');
      bgGrad.addColorStop(0.7, '#0f172a');
      bgGrad.addColorStop(1, '#020617');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Rotating Quantum Vortex Rings
      const banner = GACHA_BANNERS[selectedBannerId];
      const glowColor = banner ? banner.bannerColor : '#38bdf8';

      for (let r = 0; r < 4; r++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(time * (r % 2 === 0 ? 0.8 : -0.8) + r);
        ctx.strokeStyle = glowColor;
        ctx.globalAlpha = 0.25 - r * 0.04;
        ctx.lineWidth = 2 + r;
        ctx.beginPath();
        const rx = 40 + r * 28;
        const ry = 25 + r * 18;
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Swirling Starfield Particles
      ctx.fillStyle = '#ffffff';
      for (let p = 0; p < 35; p++) {
        const angle = time * 1.5 + p * 0.2;
        const dist = 20 + ((p * 7 + time * 30) % 110);
        const px = cx + Math.cos(angle) * dist;
        const py = cy + Math.sin(angle) * dist;
        const size = Math.random() * 2 + 1;
        ctx.globalAlpha = 1.0 - dist / 110;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Core Singularity Flare
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 25;
      ctx.fillStyle = glowColor;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 + Math.sin(time * 3) * 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(renderPortal);
    };

    animId = requestAnimationFrame(renderPortal);
    return () => cancelAnimationFrame(animId);
  }, [selectedBannerId]);

  // Execute 1x Warp Pull
  const handlePullSingle = () => {
    soundEngine.playPowerUp();
    setIsWarping(true);
    setPullResults(null);
    setRevealedIndex(0);

    setTimeout(() => {
      const result = gachaEngine.pullSingle(selectedBannerId);
      setIsWarping(false);
      if (result) {
        setPullResults([result]);
        refreshCurrency();
      }
    }, 1200);
  };

  // Execute 10x Warp Pull
  const handlePullTen = () => {
    soundEngine.playPowerUp();
    setIsWarping(true);
    setPullResults(null);
    setRevealedIndex(0);

    setTimeout(() => {
      const results = gachaEngine.pullTen(selectedBannerId);
      setIsWarping(false);
      if (results) {
        setPullResults(results);
        refreshCurrency();
      }
    }, 1500);
  };

  const getRarityBadgeStyle = (rarity: ItemRarity) => {
    switch (rarity) {
      case 'MYTHIC':
        return 'bg-gradient-to-r from-rose-600 via-purple-600 to-amber-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.6)] border-rose-400';
      case 'LEGENDARY':
        return 'bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.5)] border-amber-300 font-black';
      case 'EPIC':
        return 'bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)] border-purple-400';
      case 'RARE':
        return 'bg-sky-600 text-white border-sky-400';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  const currentBanner = GACHA_BANNERS[selectedBannerId];
  const equippedStats = gachaEngine.getEquippedStats();

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-3 md:p-6 select-none font-mono">
      <div className="w-full max-w-6xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* TOP HEADER BAR & CURRENCY DISPLAY */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-rose-500 to-sky-500 rounded-xl shadow-lg shadow-rose-500/20">
              <Sparkles className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-black text-white tracking-wider flex items-center gap-2">
                FLEET RECRUITMENT & ORDNANCE WARP
              </h1>
              <p className="text-[10px] text-slate-400">
                AETHERIA QUANTUM GATEWAY // GACHA SYSTEM & PARTS ARMORY
              </p>
            </div>
          </div>

          {/* CURRENCY DISPLAY HUD */}
          <div className="flex items-center space-x-3 md:space-x-5">
            {/* STAR CRYSTALS */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 border border-amber-500/40 rounded-xl">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-black text-amber-300">{crystals.toLocaleString()}</span>
              <span className="text-[9px] text-slate-400 hidden sm:inline">CRYSTALS</span>
            </div>

            {/* WARP BEACONS (TICKETS) */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 border border-sky-500/40 rounded-xl">
              <Zap className="w-4 h-4 text-sky-400" />
              <span className="text-xs font-black text-sky-300">{beacons}</span>
              <span className="text-[9px] text-slate-400 hidden sm:inline">BEACONS</span>
            </div>

            {/* ALLOY SCRAP */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 border border-emerald-500/40 rounded-xl">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-black text-emerald-300">{scrap.toLocaleString()}</span>
              <span className="text-[9px] text-slate-400 hidden sm:inline">SCRAP</span>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="px-6 py-2.5 bg-slate-950/80 border-b border-slate-800 flex space-x-2 overflow-x-auto shrink-0">
          <button
            onClick={() => {
              setActiveTab('banner');
              setPullResults(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeTab === 'banner'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>WARP BANNERS</span>
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeTab === 'inventory'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>ARMORY & LOADOUT</span>
          </button>

          <button
            onClick={() => setActiveTab('shop')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeTab === 'shop'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>SCRAP EXCHANGE SHOP</span>
          </button>

          <button
            onClick={() => setActiveTab('rates')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeTab === 'rates'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Info className="w-4 h-4" />
            <span>RATES & PITY DETAILS</span>
          </button>
        </div>

        {/* TAB 1: WARP BANNER PORTAL & REVEAL */}
        {activeTab === 'banner' && (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col justify-between space-y-6">
            {/* PULL RESULTS OVERLAY / ANIMATION SCREEN */}
            {isWarping ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-6 py-12">
                <div className="w-24 h-24 rounded-full border-4 border-sky-400 border-t-rose-500 animate-spin flex items-center justify-center shadow-[0_0_50px_rgba(56,189,248,0.5)]">
                  <Zap className="w-10 h-10 text-sky-400 animate-pulse" />
                </div>
                <div className="text-center space-y-1">
                  <h3 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-rose-400 to-amber-300 tracking-widest uppercase animate-pulse">
                    OPENING QUANTUM WARP RIFT...
                  </h3>
                  <p className="text-xs text-slate-400">CALIBRATING TACHYON FREQUENCY & MATRIX REVEAL</p>
                </div>
              </div>
            ) : pullResults ? (
              <div className="flex-1 flex flex-col justify-between space-y-6 animate-fadeIn">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <Award className="w-5 h-5 text-amber-400" />
                    <h2 className="text-base font-black text-white tracking-wider">
                      WARP RECRUITMENT REVEAL ({pullResults.length} ITEMS)
                    </h2>
                  </div>
                  <button
                    onClick={() => setPullResults(null)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold transition cursor-pointer"
                  >
                    CLOSE REVEAL
                  </button>
                </div>

                {/* REVEALED ITEMS CARDS GRID */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 max-h-[55vh] overflow-y-auto pr-1">
                  {pullResults.map((res, idx) => {
                    const item = res.item;
                    return (
                      <div
                        key={idx}
                        className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 relative overflow-hidden transition-all duration-300 ${
                          item.rarity === 'MYTHIC'
                            ? 'bg-gradient-to-b from-rose-950/80 via-purple-950/60 to-slate-950 border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.4)]'
                            : item.rarity === 'LEGENDARY'
                            ? 'bg-gradient-to-b from-amber-950/80 via-slate-900 to-slate-950 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                            : item.rarity === 'EPIC'
                            ? 'bg-gradient-to-b from-purple-950/60 via-slate-900 to-slate-950 border-purple-500'
                            : 'bg-slate-950 border-slate-800'
                        }`}
                      >
                        {/* STAR RATING & NEW TAG */}
                        <div className="flex items-center justify-between">
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border ${getRarityBadgeStyle(
                              item.rarity
                            )}`}
                          >
                            {item.starRating}★ {item.rarity}
                          </span>
                          {res.isNew && (
                            <span className="px-1.5 py-0.5 bg-emerald-500 text-slate-950 font-black rounded text-[8px] animate-pulse">
                              NEW!
                            </span>
                          )}
                        </div>

                        {/* ICON & ITEM TITLE */}
                        <div className="text-center my-2 space-y-1">
                          <div
                            className="w-12 h-12 mx-auto rounded-xl border flex items-center justify-center shadow-md mb-2"
                            style={{
                              borderColor: item.glowColor,
                              backgroundColor: `${item.artworkColor}20`,
                            }}
                          >
                            <Cpu className="w-6 h-6" style={{ color: item.glowColor }} />
                          </div>
                          <h4 className="text-xs font-black text-white leading-tight">{item.name}</h4>
                          <p className="text-[9px] text-sky-400 font-bold">{item.category}</p>
                        </div>

                        {/* STAT PERK PREVIEW */}
                        <div className="p-2 bg-slate-900/90 rounded-lg border border-slate-800/80 text-[9px] text-emerald-400 font-bold leading-snug">
                          ⚡ {item.perkName}
                        </div>

                        {/* DUPLICATE SCRAP CONVERSION NOTICE */}
                        {!res.isNew && (
                          <div className="text-[9px] text-slate-400 text-center font-bold">
                            Duplicate converted: <span className="text-amber-400">+{res.duplicateScrapEarned} Scrap</span>
                          </div>
                        )}

                        {/* EQUIP ACTION BUTTON */}
                        <button
                          onClick={() => {
                            gachaEngine.equipItem(item.id);
                            gameEngine.saveCustomization();
                          }}
                          className="w-full py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black rounded-lg text-[10px] uppercase transition cursor-pointer"
                        >
                          EQUIP NOW
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* BOTTOM SUMMARY ACTIONS */}
                <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
                  <div className="text-xs text-slate-400">
                    Total lifetime warps executed: <span className="text-sky-400 font-bold">{gachaEngine.state.totalPulls}</span>
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={handlePullSingle}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition cursor-pointer"
                    >
                      AGAIN x1 ({currentBanner.costCrystals1x} Crystals)
                    </button>
                    <button
                      onClick={handlePullTen}
                      className="px-5 py-2 bg-gradient-to-r from-sky-500 to-rose-500 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-sky-500/20 cursor-pointer"
                    >
                      AGAIN x10 ({currentBanner.costCrystals10x} Crystals)
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* STANDARD BANNER SELECTION VIEW */
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 flex-1">
                {/* LEFT: BANNER SELECTOR CAROUSEL (4 COLS) */}
                <div className="md:col-span-4 space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    SELECT WARP PROTOCOL
                  </h3>

                  {(Object.keys(GACHA_BANNERS) as BannerId[]).map((bid) => {
                    const b = GACHA_BANNERS[bid];
                    const isSelected = selectedBannerId === bid;
                    return (
                      <div
                        key={bid}
                        onClick={() => setSelectedBannerId(bid)}
                        className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                          isSelected
                            ? 'bg-slate-900 border-sky-400 shadow-xl shadow-sky-500/10'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <span
                            className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border inline-block mb-1"
                            style={{
                              borderColor: b.bannerColor,
                              color: b.bannerColor,
                              backgroundColor: `${b.bannerColor}15`,
                            }}
                          >
                            {b.subtitle}
                          </span>
                          <h4 className="text-sm font-black text-white">{b.name}</h4>
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{b.description}</p>
                        </div>

                        <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                          <span className="text-slate-400">FEATURED RATE-UP:</span>
                          <span className="font-bold text-sky-300">{b.featuredItemName}</span>
                        </div>
                      </div>
                    );
                  })}

                  {/* PITY TRACKER CARD */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between font-bold text-slate-300">
                      <span>PITY COUNTERS</span>
                      <span className="text-amber-400">GUARANTEED SYSTEM</span>
                    </div>

                    <div className="space-y-1.5">
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                          <span>5★ MYTHIC PITY</span>
                          <span className="text-rose-400 font-bold">{gachaEngine.state.pityCount5Star} / 70</span>
                        </div>
                        <div className="h-1.5 bg-slate-900 rounded border border-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-rose-500 transition-all duration-300"
                            style={{ width: `${(gachaEngine.state.pityCount5Star / 70) * 100}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                          <span>4★ EPIC PITY</span>
                          <span className="text-purple-400 font-bold">{gachaEngine.state.pityCount4Star} / 10</span>
                        </div>
                        <div className="h-1.5 bg-slate-900 rounded border border-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-purple-500 transition-all duration-300"
                            style={{ width: `${(gachaEngine.state.pityCount4Star / 10) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT: FEATURED BANNER DISPLAY & WARP BUTTONS (8 COLS) */}
                <div className="md:col-span-8 flex flex-col justify-between bg-slate-950 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
                  <div>
                    {/* BANNER HEADER */}
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span
                          className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border"
                          style={{
                            borderColor: currentBanner.bannerColor,
                            color: currentBanner.bannerColor,
                            backgroundColor: `${currentBanner.bannerColor}20`,
                          }}
                        >
                          {currentBanner.subtitle}
                        </span>
                        <h2 className="text-2xl font-black text-white mt-2">{currentBanner.name}</h2>
                      </div>
                    </div>

                    {/* FEATURED ITEM HIGHLIGHT DISPLAY */}
                    {GACHA_ITEMS[currentBanner.featuredItemId] && (
                      <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col md:flex-row items-center gap-4 my-4">
                        <div
                          className="w-20 h-20 rounded-2xl border-2 flex items-center justify-center shrink-0 shadow-lg"
                          style={{
                            borderColor: GACHA_ITEMS[currentBanner.featuredItemId].glowColor,
                            backgroundColor: `${GACHA_ITEMS[currentBanner.featuredItemId].artworkColor}25`,
                          }}
                        >
                          <Cpu
                            className="w-10 h-10"
                            style={{ color: GACHA_ITEMS[currentBanner.featuredItemId].glowColor }}
                          />
                        </div>

                        <div className="space-y-1 text-center md:text-left flex-1">
                          <div className="flex items-center justify-center md:justify-start gap-2">
                            <span className="text-sm font-black text-white">
                              {GACHA_ITEMS[currentBanner.featuredItemId].name}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-black ${getRarityBadgeStyle(
                                GACHA_ITEMS[currentBanner.featuredItemId].rarity
                              )}`}
                            >
                              5★ {GACHA_ITEMS[currentBanner.featuredItemId].rarity}
                            </span>
                          </div>
                          <p className="text-xs text-sky-400 font-bold">
                            {GACHA_ITEMS[currentBanner.featuredItemId].title}
                          </p>
                          <p className="text-[11px] text-slate-400 line-clamp-2">
                            {GACHA_ITEMS[currentBanner.featuredItemId].description}
                          </p>
                          <p className="text-[10px] text-emerald-400 font-bold pt-1">
                            ⚡ Perk: {GACHA_ITEMS[currentBanner.featuredItemId].perkDescription}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* ANIMATED PORTAL CANVAS */}
                    <div className="flex items-center justify-center my-2">
                      <canvas
                        ref={portalCanvasRef}
                        width={300}
                        height={180}
                        className="rounded-xl border border-slate-800 shadow-xl"
                      />
                    </div>
                  </div>

                  {/* SUMMON EXECUTION BUTTONS */}
                  <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="text-xs text-slate-400">
                      Rate-Up Active: <span className="text-amber-400 font-bold">50% Chance on 5★ Pull</span>
                    </div>

                    <div className="flex items-center space-x-3 w-full sm:w-auto">
                      <button
                        onClick={handlePullSingle}
                        className="flex-1 sm:flex-initial px-5 py-3 bg-slate-800 hover:bg-slate-700 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition shadow-md cursor-pointer flex items-center justify-center space-x-2"
                      >
                        <Zap className="w-4 h-4 text-sky-400" />
                        <span>WARP x1 ({currentBanner.costCrystals1x})</span>
                      </button>

                      <button
                        onClick={handlePullTen}
                        className="flex-1 sm:flex-initial px-6 py-3 bg-gradient-to-r from-sky-500 via-rose-500 to-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider hover:brightness-110 transition shadow-lg shadow-sky-500/20 cursor-pointer flex items-center justify-center space-x-2"
                      >
                        <Sparkles className="w-4 h-4 text-slate-950" />
                        <span>WARP x10 ({currentBanner.costCrystals10x})</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ARMORY & FLEET COLLECTION */}
        {activeTab === 'inventory' && (
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* LEFT: CATEGORY FILTER & ITEM LIST (7 COLS) */}
            <div className="md:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  FLEET ARMORY & CATALOG
                </h3>
                <span className="text-xs font-bold text-sky-400">
                  {Object.keys(gachaEngine.state.inventory).length} / {Object.keys(GACHA_ITEMS).length} UNLOCKED
                </span>
              </div>

              {/* CATEGORY FILTER BUTTONS */}
              <div className="flex space-x-1.5 overflow-x-auto pb-1">
                {(['ALL', 'PILOT', 'HULL', 'WEAPON', 'WING', 'ENGINE'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                        : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* ITEMS GRID */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[52vh] overflow-y-auto pr-1">
                {Object.values(GACHA_ITEMS)
                  .filter((item) => categoryFilter === 'ALL' || item.category === categoryFilter)
                  .map((item) => {
                    const isUnlocked = !!gachaEngine.state.inventory[item.id];
                    const invRecord = gachaEngine.state.inventory[item.id];
                    const isEquipped = Object.values(gachaEngine.state.equipped).includes(item.id);
                    const isSelected = selectedItemId === item.id;

                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedItemId(item.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition flex flex-col justify-between relative ${
                          isSelected
                            ? 'bg-slate-900 border-sky-400 shadow-lg shadow-sky-500/10'
                            : isUnlocked
                            ? 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                            : 'bg-slate-950/30 border-slate-800/40 opacity-50'
                        }`}
                      >
                        {/* ITEM TOP BADGE */}
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[8px] font-black ${getRarityBadgeStyle(
                              item.rarity
                            )}`}
                          >
                            {item.starRating}★
                          </span>
                          {isEquipped ? (
                            <span className="px-1.5 py-0.5 bg-emerald-500 text-slate-950 font-black rounded text-[8px]">
                              EQUIPPED
                            </span>
                          ) : !isUnlocked ? (
                            <Lock className="w-3 h-3 text-slate-600" />
                          ) : null}
                        </div>

                        {/* ITEM DETAILS */}
                        <div className="space-y-1 my-1">
                          <h4 className="text-xs font-black text-white truncate">{item.name}</h4>
                          <span className="text-[9px] text-sky-400 font-bold block">{item.category}</span>
                        </div>

                        {/* STAR LEVEL ASCENSION */}
                        {isUnlocked && invRecord && (
                          <div className="text-[9px] text-amber-400 font-bold mt-1">
                            RANK {invRecord.starLevel}★ (x{invRecord.duplicatesCount} Dupes)
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* RIGHT: SELECTED ITEM INSPECTION & EQUIP PANEL (5 COLS) */}
            <div className="md:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
              {GACHA_ITEMS[selectedItemId] ? (
                (() => {
                  const item = GACHA_ITEMS[selectedItemId];
                  const isUnlocked = !!gachaEngine.state.inventory[item.id];
                  const invRecord = gachaEngine.state.inventory[item.id];
                  const isEquipped = Object.values(gachaEngine.state.equipped).includes(item.id);

                  return (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                        <span
                          className={`px-2.5 py-1 rounded text-[10px] font-black ${getRarityBadgeStyle(
                            item.rarity
                          )}`}
                        >
                          {item.starRating}★ {item.rarity} {item.category}
                        </span>
                        {isEquipped && (
                          <span className="text-xs font-black text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" /> ACTIVE LOADOUT
                          </span>
                        )}
                      </div>

                      {/* ITEM TITLE & LORE */}
                      <div>
                        <h2 className="text-lg font-black text-white">{item.name}</h2>
                        <span className="text-xs font-bold text-sky-400 block mb-2">{item.title}</span>
                        <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>
                        <p className="text-[10px] text-slate-500 italic mt-2 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                          "{item.lore}"
                        </p>
                      </div>

                      {/* STATS & PERKS BREAKDOWN */}
                      <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                        <div className="text-xs font-extrabold text-amber-300 uppercase">
                          PERK: {item.perkName}
                        </div>
                        <p className="text-xs text-emerald-400 font-medium">{item.perkDescription}</p>

                        <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[11px] font-mono">
                          {item.stats.attackBonus && (
                            <div className="flex justify-between">
                              <span className="text-slate-400">Attack Bonus:</span>
                              <span className="text-sky-400 font-bold">+{item.stats.attackBonus}%</span>
                            </div>
                          )}
                          {item.stats.speedBonus && (
                            <div className="flex justify-between">
                              <span className="text-slate-400">Flight Speed:</span>
                              <span className="text-sky-400 font-bold">+{item.stats.speedBonus}%</span>
                            </div>
                          )}
                          {item.stats.shieldBonus && (
                            <div className="flex justify-between">
                              <span className="text-slate-400">Shield Barrier:</span>
                              <span className="text-amber-400 font-bold">+{item.stats.shieldBonus} Stacks</span>
                            </div>
                          )}
                          {item.stats.laserChargeBonus && (
                            <div className="flex justify-between">
                              <span className="text-slate-400">Laser Charge Speed:</span>
                              <span className="text-emerald-400 font-bold">+{item.stats.laserChargeBonus}%</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* EQUIP & ASCEND BUTTONS */}
                      <div className="pt-4 border-t border-slate-800 space-y-2">
                        {isUnlocked ? (
                          <>
                            <button
                              onClick={() => {
                                gachaEngine.equipItem(item.id);
                                gameEngine.saveCustomization();
                                refreshCurrency();
                              }}
                              className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider transition cursor-pointer ${
                                isEquipped
                                  ? 'bg-slate-800 text-slate-400 border border-slate-700'
                                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg shadow-sky-500/20'
                              }`}
                            >
                              {isEquipped ? 'CURRENTLY EQUIPPED' : 'EQUIP TO ACTIVE LOADOUT'}
                            </button>

                            {invRecord && invRecord.starLevel < 5 && (
                              <button
                                onClick={() => {
                                  if (gachaEngine.ascendItem(item.id)) {
                                    soundEngine.playPowerUp();
                                    refreshCurrency();
                                  }
                                }}
                                className="w-full py-2.5 bg-slate-900 border border-amber-500/60 hover:border-amber-400 text-amber-300 font-bold rounded-xl text-xs uppercase transition cursor-pointer flex items-center justify-center space-x-1.5"
                              >
                                <ArrowUpRight className="w-4 h-4 text-amber-400" />
                                <span>
                                  ASCEND TO RANK {invRecord.starLevel + 1}★ ({invRecord.starLevel * 300} SCRAP)
                                </span>
                              </button>
                            )}
                          </>
                        ) : (
                          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-center text-xs text-slate-500 italic">
                            ITEM NOT UNLOCKED YET — DRAW FROM WARP BANNERS OR BUY IN SCRAP SHOP
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="text-center py-12 text-slate-500 text-xs">
                  SELECT AN ITEM FROM THE ARMORY TO INSPECT STATS & EQUIP
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SCRAP EXCHANGE SHOP */}
        {activeTab === 'shop' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-black text-white tracking-wider">
                  ALLOY SCRAP RECYCLING EXCHANGE SHOP
                </h3>
                <p className="text-xs text-slate-400">
                  RECYCLE DUPLICATE SCRAP TO DIRECTLY ACQUIRE LEGENDARY & MYTHIC ITEMS
                </p>
              </div>

              <div className="px-4 py-2 bg-slate-950 border border-emerald-500/40 rounded-xl text-xs font-black text-emerald-400">
                YOUR ALLOY SCRAP: {scrap.toLocaleString()}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {SCRAP_SHOP_ITEMS.map((shopItem) => {
                const item = GACHA_ITEMS[shopItem.itemId];
                if (!item) return null;
                const canAfford = scrap >= shopItem.scrapCost;

                return (
                  <div
                    key={shopItem.itemId}
                    className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[8px] font-black ${getRarityBadgeStyle(
                            item.rarity
                          )}`}
                        >
                          {item.starRating}★ {item.rarity}
                        </span>
                        <span className="text-[10px] text-sky-400 font-bold">{item.category}</span>
                      </div>

                      <h4 className="text-sm font-black text-white mb-1">{item.name}</h4>
                      <p className="text-[11px] text-slate-400 line-clamp-2">{item.description}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-400">COST:</span>
                        <span className="text-emerald-400">{shopItem.scrapCost} SCRAP</span>
                      </div>

                      <button
                        onClick={() => {
                          if (gachaEngine.buyFromShop(shopItem.itemId, shopItem.scrapCost)) {
                            soundEngine.playPowerUp();
                            refreshCurrency();
                          }
                        }}
                        disabled={!canAfford}
                        className={`w-full py-2 rounded-xl font-black text-xs uppercase transition cursor-pointer ${
                          canAfford
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                            : 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? 'PURCHASE ITEM' : 'INSUFFICIENT SCRAP'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: RATES & PITY DETAILS */}
        {activeTab === 'rates' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-slate-300 leading-relaxed">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <h3 className="text-sm font-black text-sky-400 uppercase tracking-wider">
                1. INDUSTRY STANDARD PROBABILITY RATES
              </h3>
              <ul className="list-disc list-inside space-y-1 text-slate-400">
                <li>
                  <strong className="text-rose-400">5★ MYTHIC / LEGENDARY:</strong> 4.00% Base Rate
                </li>
                <li>
                  <strong className="text-purple-400">4★ EPIC / LEGENDARY:</strong> 15.00% Base Rate
                </li>
                <li>
                  <strong className="text-sky-400">2★ / 3★ RARE:</strong> 35.00% Base Rate
                </li>
                <li>
                  <strong className="text-slate-300">1★ COMMON:</strong> 46.00% Base Rate
                </li>
              </ul>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <h3 className="text-sm font-black text-amber-400 uppercase tracking-wider">
                2. SOFT & HARD PITY GUARANTEES
              </h3>
              <p>
                Every pull increases your pity counter. If you execute 10 pulls without a 4★ or higher item,
                the 10th pull is <strong>100% guaranteed to be 4★ Epic or higher</strong>.
              </p>
              <p>
                At pull 50 without a 5★ Mythic item, <strong>Soft Pity activates</strong>, increasing 5★ odds by
                +5.0% per pull until pull 70, where a 5★ Mythic item is <strong>100% guaranteed</strong>!
              </p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <h3 className="text-sm font-black text-emerald-400 uppercase tracking-wider">
                3. DUPLICATE CONVERSION & SCRAP SHOP
              </h3>
              <p>
                When drawing an item you already own, it converts automatically into duplicate ascension
                tokens (+1 Star Rank ascension up to 5★) and awards Alloy Scrap!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
