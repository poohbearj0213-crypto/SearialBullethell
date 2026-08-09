import React, { useState } from 'react';
import {
  arpgEngine,
  generateArpgItem,
  ArpgItem,
  ArpgSlot,
  ArpgRarity,
} from '../game/arpgItemSystem';
import { gameEngine } from '../game/gameEngine';
import { soundEngine } from '../audio/soundEngine';
import {
  X,
  Sparkles,
  Shield,
  Zap,
  Target,
  Cpu,
  Flame,
  Anvil,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Layers,
  Award,
  ChevronRight,
  Info,
  Sliders,
  Crosshair,
} from 'lucide-react';

interface ArpgVaultModalProps {
  onClose: () => void;
}

const SLOT_ICONS: Record<ArpgSlot, React.FC<{ className?: string }>> = {
  WEAPON: Flame,
  SHIELD: Shield,
  THRUSTER: Zap,
  CATALYST: Sparkles,
  DRONE_MOD: Cpu,
};

const SLOT_NAMES: Record<ArpgSlot, string> = {
  WEAPON: 'PRIMARY CANNON',
  SHIELD: 'DEFENSIVE SHIELD',
  THRUSTER: 'ION THRUSTERS',
  CATALYST: 'ENERGY CATALYST',
  DRONE_MOD: 'WINGMAN DRONE MOD',
};

export const ArpgVaultModal: React.FC<ArpgVaultModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'equipped' | 'inventory' | 'forge'>('equipped');
  const [selectedSlot, setSelectedSlot] = useState<ArpgSlot>('WEAPON');
  const [selectedInventoryItemId, setSelectedInventoryItemId] = useState<string | null>(null);
  const [slotFilter, setSlotFilter] = useState<'ALL' | ArpgSlot>('ALL');

  // Currency & Refresh Trigger State
  const [forgeMaterials, setForgeMaterials] = useState(arpgEngine.state.forgeMaterials);
  const [loadout, setLoadout] = useState(arpgEngine.state.equipped);
  const [inventory, setInventory] = useState(arpgEngine.state.inventory);

  const refreshState = () => {
    setForgeMaterials(arpgEngine.state.forgeMaterials);
    setLoadout({ ...arpgEngine.state.equipped });
    setInventory([...arpgEngine.state.inventory]);
  };

  const handleEquip = (item: ArpgItem) => {
    soundEngine.playPowerUp();
    arpgEngine.equipItem(item);
    refreshState();
  };

  const handleUnequip = (slot: ArpgSlot) => {
    soundEngine.playPowerUp();
    arpgEngine.unequipSlot(slot);
    refreshState();
  };

  const handleSalvage = (itemId: string) => {
    soundEngine.playPowerUp();
    arpgEngine.salvageItem(itemId);
    if (selectedInventoryItemId === itemId) setSelectedInventoryItemId(null);
    refreshState();
  };

  const handleReforge = (itemId: string) => {
    soundEngine.playPowerUp();
    arpgEngine.reforgeItem(itemId);
    refreshState();
  };

  const combined = arpgEngine.getCombinedStats();
  const totalItemPower = (Object.values(loadout) as (ArpgItem | null)[]).reduce(
    (sum, item) => sum + (item ? item.itemPower : 0),
    0
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-3 md:p-6 select-none font-mono">
      <div className="w-full max-w-6xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* HEADER BAR */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-gradient-to-br from-amber-500 via-rose-500 to-purple-600 rounded-xl shadow-lg shadow-amber-500/20">
              <Anvil className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-black text-white tracking-wider flex items-center gap-2">
                ARPG EQUIPMENT VAULT & FORGE
              </h1>
              <p className="text-[10px] text-slate-400">
                PREFIX / SUFFIX MODIFIER MATRIX // COMBAT POWER: {totalItemPower}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* FORGE MATERIALS */}
            <div className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-900 border border-amber-500/40 rounded-xl">
              <Anvil className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-black text-amber-300">
                {forgeMaterials.toLocaleString()} FORGE SCRAP
              </span>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TABS */}
        <div className="px-6 py-2.5 bg-slate-950/80 border-b border-slate-800 flex space-x-2 shrink-0">
          <button
            onClick={() => setActiveTab('equipped')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeTab === 'equipped'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>ACTIVE LOADOUT & STATS</span>
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeTab === 'inventory'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>LOOT VAULT ({inventory.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('forge')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeTab === 'forge'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Anvil className="w-4 h-4" />
            <span>BLACKSMITH REFORGING</span>
          </button>
        </div>

        {/* TAB 1: EQUIPPED LOADOUT & COMBINED STATS */}
        {activeTab === 'equipped' && (
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* LEFT: 5 SLOTS SELECTION (5 COLS) */}
            <div className="md:col-span-5 space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                EQUIPPED GEAR SLOTS
              </h3>

              {(['WEAPON', 'SHIELD', 'THRUSTER', 'CATALYST', 'DRONE_MOD'] as ArpgSlot[]).map(
                (s) => {
                  const item = loadout[s];
                  const IconComp = SLOT_ICONS[s];
                  const isSelected = selectedSlot === s;

                  return (
                    <div
                      key={s}
                      onClick={() => setSelectedSlot(s)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-slate-900 border-amber-400 shadow-lg shadow-amber-500/10 ring-1 ring-amber-400/50'
                          : item
                          ? 'bg-slate-950 border-slate-800 hover:border-slate-700'
                          : 'bg-slate-950/40 border-slate-800/50 border-dashed'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-10 h-10 rounded-lg border flex items-center justify-center shrink-0"
                          style={{
                            borderColor: item ? item.borderColor : '#475569',
                            backgroundColor: item ? `${item.glowColor}20` : '#0f172a',
                          }}
                        >
                          <IconComp
                            className="w-5 h-5"
                            style={{ color: item ? item.rarityColor : '#64748b' }}
                          />
                        </div>

                        <div>
                          <span className="text-[9px] font-bold text-slate-500 uppercase block">
                            {SLOT_NAMES[s]}
                          </span>
                          <h4
                            className="text-xs font-black truncate max-w-[180px]"
                            style={{ color: item ? item.rarityColor : '#94a3b8' }}
                          >
                            {item ? item.name : 'EMPTY SLOT'}
                          </h4>
                        </div>
                      </div>

                      {item ? (
                        <div className="text-right shrink-0">
                          <span
                            className="text-[9px] font-black uppercase px-2 py-0.5 rounded border inline-block"
                            style={{
                              borderColor: item.borderColor,
                              color: item.rarityColor,
                              backgroundColor: `${item.glowColor}15`,
                            }}
                          >
                            iLvl {item.itemLevel}
                          </span>
                          <span className="text-[10px] text-amber-400 font-bold block mt-0.5">
                            ⚡ {item.itemPower} PWR
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-600 italic">No Gear</span>
                      )}
                    </div>
                  );
                }
              )}

              {/* STATS BREAKDOWN SUMMARY CARD */}
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 mt-4 text-xs">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2">
                  CUMULATIVE ARPG MODIFIERS
                </h4>

                <div className="space-y-1.5 text-[11px] font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Primary Firepower:</span>
                    <span className="text-sky-400 font-bold">
                      +{combined.stats.baseDamage || 0}%
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Critical Strike Odds:</span>
                    <span className="text-amber-400 font-bold">
                      {5 + (combined.stats.critChance || 0)}%
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Critical Damage Mult:</span>
                    <span className="text-amber-300 font-bold">
                      +{combined.stats.critDamage || 0}%
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Max Shield Capacity:</span>
                    <span className="text-amber-400 font-bold">
                      +{combined.stats.maxShields || 0} Barriers
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Flight Thruster Speed:</span>
                    <span className="text-emerald-400 font-bold">
                      +{combined.stats.moveSpeed || 0}%
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Hyper Laser Width:</span>
                    <span className="text-purple-400 font-bold">
                      +{combined.stats.laserBeamWidth || 0}%
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Boss Armor Penetration:</span>
                    <span className="text-rose-400 font-bold">
                      +{combined.stats.bossDamage || 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: DETAILED DIABLO CARD INSPECTION (7 COLS) */}
            <div className="md:col-span-7">
              {loadout[selectedSlot] ? (
                <ArpgItemCard
                  item={loadout[selectedSlot]!}
                  actionButton={
                    <button
                      onClick={() => handleUnequip(selectedSlot)}
                      className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs uppercase transition cursor-pointer"
                    >
                      UNEQUIP ITEM
                    </button>
                  }
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 bg-slate-950 border border-slate-800/80 rounded-2xl text-center space-y-3">
                  <Anvil className="w-12 h-12 text-slate-700 animate-pulse" />
                  <h3 className="text-sm font-bold text-slate-400">EMPTY GEAR SLOT</h3>
                  <p className="text-xs text-slate-500 max-w-xs">
                    Select an item from your Loot Vault tab to equip into this slot and unlock ARPG
                    prefix/suffix bonuses!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: INVENTORY LOOT VAULT */}
        {activeTab === 'inventory' && (
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* LEFT: ITEM LIST (6 COLS) */}
            <div className="md:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  UNEQUIPPED ARPG ARTIFACTS
                </h3>

                {/* SLOT FILTER */}
                <div className="flex space-x-1">
                  {(['ALL', 'WEAPON', 'SHIELD', 'THRUSTER', 'CATALYST', 'DRONE_MOD'] as const).map(
                    (s) => (
                      <button
                        key={s}
                        onClick={() => setSlotFilter(s)}
                        className={`px-2 py-1 rounded text-[9px] font-bold uppercase transition cursor-pointer ${
                          slotFilter === s
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                        }`}
                      >
                        {s.substring(0, 3)}
                      </button>
                    )
                  )}
                </div>
              </div>

              {inventory.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs bg-slate-950 border border-slate-800 rounded-xl">
                  LOOT VAULT IS EMPTY — CLEAR SECTORS & DEFEAT BOSSES TO EARN DIABLO-STYLE LOOT!
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 max-h-[56vh] overflow-y-auto pr-1">
                  {inventory
                    .filter((item) => slotFilter === 'ALL' || item.slot === slotFilter)
                    .map((item) => {
                      const isSelected = selectedInventoryItemId === item.id;

                      return (
                        <div
                          key={item.id}
                          onClick={() => setSelectedInventoryItemId(item.id)}
                          className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                            isSelected
                              ? 'bg-slate-900 border-amber-400 shadow-lg shadow-amber-500/10 ring-1 ring-amber-400'
                              : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <span
                              className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                              style={{ backgroundColor: item.rarityColor }}
                            />
                            <div>
                              <h4
                                className="text-xs font-black truncate max-w-[220px]"
                                style={{ color: item.rarityColor }}
                              >
                                {item.name}
                              </h4>
                              <span className="text-[9px] text-slate-500 font-bold block">
                                iLvl {item.itemLevel} {item.rarity} {item.slot}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-black text-amber-400 block">
                              ⚡ {item.itemPower} PWR
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* RIGHT: INSPECT INVENTORY ITEM CARD (6 COLS) */}
            <div className="md:col-span-6">
              {inventory.find((i) => i.id === selectedInventoryItemId) ? (
                (() => {
                  const item = inventory.find((i) => i.id === selectedInventoryItemId)!;
                  return (
                    <ArpgItemCard
                      item={item}
                      actionButton={
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            onClick={() => handleEquip(item)}
                            className="py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase transition shadow-lg shadow-amber-500/20 cursor-pointer"
                          >
                            EQUIP GEAR
                          </button>

                          <button
                            onClick={() => handleSalvage(item.id)}
                            className="py-2.5 bg-rose-950/80 border border-rose-500/60 hover:bg-rose-900 text-rose-300 font-bold rounded-xl text-xs uppercase transition cursor-pointer flex items-center justify-center space-x-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            <span>SALVAGE FOR SCRAP</span>
                          </button>
                        </div>
                      }
                    />
                  );
                })()
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 bg-slate-950 border border-slate-800 rounded-2xl text-center text-slate-500 text-xs">
                  SELECT AN ITEM FROM YOUR VAULT TO INSPECT PREFIX/SUFFIX ROLLS OR EQUIP
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: BLACKSMITH FORGE & REFORGING */}
        {activeTab === 'forge' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-amber-400 uppercase tracking-wider">
                  BLACKSMITH PREFIX / SUFFIX REFORGING FORGE
                </h3>
                <p className="text-xs text-slate-400">
                  REFLEX REFORGE ANY ARPG ITEM TO REROLL ITS PREFIXES, SUFFIXES, AND STAT RANGES!
                </p>
              </div>

              <div className="px-4 py-2 bg-slate-900 border border-amber-500/40 rounded-xl text-xs font-black text-amber-300">
                COST: 150 FORGE SCRAP / ROLL
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* SELECT ITEM TO REFORGE */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  SELECT ITEM TO REFORGE
                </h4>

                <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                  {/* EQUIPPED ITEMS */}
                  {(Object.values(loadout) as (ArpgItem | null)[])
                    .filter((item): item is ArpgItem => item !== null)
                    .map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedInventoryItemId(item.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                          selectedInventoryItemId === item.id
                            ? 'bg-slate-900 border-amber-400 ring-1 ring-amber-400'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[8px] bg-emerald-500 text-slate-950 font-black px-1.5 py-0.5 rounded">
                              EQUIPPED
                            </span>
                            <h5
                              className="text-xs font-black truncate max-w-[180px]"
                              style={{ color: item.rarityColor }}
                            >
                              {item.name}
                            </h5>
                          </div>
                          <span className="text-[9px] text-slate-500 font-bold block mt-0.5">
                            iLvl {item.itemLevel} {item.rarity}
                          </span>
                        </div>

                        <span className="text-xs font-black text-amber-400">
                          ⚡ {item.itemPower} PWR
                        </span>
                      </div>
                    ))}

                  {/* INVENTORY ITEMS */}
                  {inventory.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedInventoryItemId(item.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                        selectedInventoryItemId === item.id
                          ? 'bg-slate-900 border-amber-400 ring-1 ring-amber-400'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <h5
                          className="text-xs font-black truncate max-w-[200px]"
                          style={{ color: item.rarityColor }}
                        >
                          {item.name}
                        </h5>
                        <span className="text-[9px] text-slate-500 font-bold block mt-0.5">
                          iLvl {item.itemLevel} {item.rarity}
                        </span>
                      </div>

                      <span className="text-xs font-black text-amber-400">
                        ⚡ {item.itemPower} PWR
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* FORGE ANVIL CARD REFORGE INTERFACE */}
              <div>
                {selectedInventoryItemId ? (
                  (() => {
                    const item =
                      inventory.find((i) => i.id === selectedInventoryItemId) ||
                      (Object.values(loadout) as (ArpgItem | null)[]).find((i) => i?.id === selectedInventoryItemId);

                    if (!item) return null;
                    const canAfford = forgeMaterials >= 150;

                    return (
                      <div className="space-y-4">
                        <ArpgItemCard item={item} />

                        <button
                          onClick={() => handleReforge(item.id)}
                          disabled={!canAfford}
                          className={`w-full py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-lg cursor-pointer flex items-center justify-center space-x-2 ${
                            canAfford
                              ? 'bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 text-slate-950 hover:brightness-110 shadow-amber-500/20'
                              : 'bg-slate-800 text-slate-600 border border-slate-700 cursor-not-allowed'
                          }`}
                        >
                          <RotateCcw className="w-4 h-4 text-slate-950" />
                          <span>REFORGE PREFIXES & SUFFIXES (150 SCRAP)</span>
                        </button>
                      </div>
                    );
                  })()
                ) : (
                  <div className="h-full flex flex-col items-center justify-center p-8 bg-slate-950 border border-slate-800 rounded-2xl text-center text-slate-500 text-xs">
                    SELECT AN ITEM TO PLACE ON THE BLACKSMITH ANVIL FOR REFORGING
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// DIABLO / BORDERLANDS ARPG TOOLTIP CARD COMPONENT
export const ArpgItemCard: React.FC<{ item: ArpgItem; actionButton?: React.ReactNode }> = ({
  item,
  actionButton,
}) => {
  return (
    <div
      className={`p-5 rounded-2xl border-2 bg-gradient-to-b ${item.bgGradient} relative overflow-hidden flex flex-col justify-between space-y-4 shadow-2xl`}
      style={{
        borderColor: item.borderColor,
        boxShadow: `0 0 30px ${item.glowColor}25`,
      }}
    >
      {/* HEADER BAR */}
      <div>
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 mb-3">
          <div className="flex items-center space-x-2">
            <span
              className="px-2 py-0.5 rounded text-[9px] font-black uppercase border"
              style={{
                borderColor: item.borderColor,
                color: item.rarityColor,
                backgroundColor: `${item.glowColor}20`,
              }}
            >
              {item.rarity}
            </span>
            <span className="text-[10px] text-slate-400 font-bold uppercase">{item.slot}</span>
          </div>

          <div className="text-right">
            <span className="text-xs font-black text-amber-400">⚡ {item.itemPower} POWER</span>
            <span className="text-[9px] text-slate-500 block">ITEM LEVEL {item.itemLevel}</span>
          </div>
        </div>

        {/* FULL ARPG NAME WITH COLOR-HIGHLIGHTED PREFIX & SUFFIX */}
        <h3 className="text-base md:text-lg font-black tracking-wide leading-tight mb-1">
          {item.prefixTitle && (
            <span className="text-sky-300 font-extrabold mr-1">{item.prefixTitle}</span>
          )}
          <span className="text-white">{item.baseName}</span>
          {item.suffixTitle && (
            <span className="text-purple-300 font-extrabold ml-1">{item.suffixTitle}</span>
          )}
        </h3>

        {/* IMPLICIT MODIFIER */}
        <div className="p-2 bg-slate-900/90 border border-slate-800 rounded-lg text-xs font-mono font-bold text-sky-400 my-3 flex items-center justify-between">
          <span>◆ {item.implicitStat.label}</span>
          <span className="text-white">
            +{item.implicitStat.value}
            {item.implicitStat.unit}
          </span>
        </div>

        {/* EXPLICIT STAT MODIFIERS */}
        {item.explicitStats.length > 0 && (
          <div className="space-y-1.5 my-3 pt-2 border-t border-slate-800/80 font-mono text-xs">
            <span className="text-[9px] text-slate-500 uppercase tracking-wider block font-bold mb-1">
              EXPLICIT AFFIX MODIFIERS ({item.explicitStats.length})
            </span>

            {item.explicitStats.map((st, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-[11px] p-1.5 rounded bg-slate-950/60 border border-slate-800/60"
              >
                <span className={st.isPrefix ? 'text-sky-300' : 'text-purple-300'}>
                  {st.isPrefix ? '▲ [Prefix]' : '▼ [Suffix]'} {st.label}
                </span>

                <div className="text-right">
                  <span className="font-black text-emerald-400">
                    +{st.value}
                    {st.unit}
                  </span>
                  <span className="text-[9px] text-slate-500 ml-1">
                    [{st.minValue}-{st.maxValue}]
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* LEGENDARY / ANNOINTED UNIQUE PASSIVE PERK */}
        {item.uniquePerkName && (
          <div className="p-3 bg-gradient-to-r from-amber-950/60 via-rose-950/40 to-slate-950 border border-amber-500/60 rounded-xl space-y-1 my-3">
            <span className="text-xs font-black text-amber-300 uppercase flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              SPECIAL PERK: {item.uniquePerkName}
            </span>
            <p className="text-xs text-amber-200/90 font-sans leading-relaxed">
              {item.uniquePerkDesc}
            </p>
          </div>
        )}

        {/* FLAVOR LORE QUOTE */}
        <p className="text-[10px] text-slate-400 italic font-serif leading-relaxed mt-3 pt-2 border-t border-slate-800/80">
          {item.flavorQuote}
        </p>
      </div>

      {actionButton && <div className="pt-2">{actionButton}</div>}
    </div>
  );
};
