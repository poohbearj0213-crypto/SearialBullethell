import { GameEngine } from './gameEngine';

export type ArpgRarity = 'COMMON' | 'MAGIC' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'ANNOINTED';
export type ArpgSlot = 'WEAPON' | 'SHIELD' | 'THRUSTER' | 'CATALYST' | 'DRONE_MOD';

export interface StatRoll {
  key: string;
  label: string;
  value: number;
  minValue: number;
  maxValue: number;
  unit: '%' | 'pts' | 'x' | 'px';
  isPrefix?: boolean;
}

export interface ArpgItem {
  id: string;
  name: string;
  baseName: string;
  prefixTitle?: string;
  suffixTitle?: string;
  slot: ArpgSlot;
  rarity: ArpgRarity;
  itemLevel: number; // iLvl
  itemPower: number; // Overall calculated score
  
  // Stats
  implicitStat: StatRoll;
  explicitStats: StatRoll[];
  
  // Legendary / Anointed Special Perk
  uniquePerkName?: string;
  uniquePerkDesc?: string;
  
  // Visuals
  rarityColor: string;
  glowColor: string;
  bgGradient: string;
  borderColor: string;
  flavorQuote: string;
}

// Prefixes Database
export interface PrefixDef {
  title: string;
  statKey: string;
  label: string;
  unit: '%' | 'pts' | 'x' | 'px';
  minBase: number;
  maxBase: number;
}

// Suffixes Database
export interface SuffixDef {
  title: string;
  statKey: string;
  label: string;
  unit: '%' | 'pts' | 'x' | 'px';
  minBase: number;
  maxBase: number;
}

export const ARPG_PREFIXES: PrefixDef[] = [
  { title: 'Infernal', statKey: 'fireDamage', label: 'Fire & Laser Damage', unit: '%', minBase: 15, maxBase: 35 },
  { title: 'Vampiric', statKey: 'absorbSiphon', label: 'Absorb Shield Restores Energy', unit: '%', minBase: 10, maxBase: 25 },
  { title: 'Overclocked', statKey: 'fireRate', label: 'Primary Attack Speed', unit: '%', minBase: 12, maxBase: 30 },
  { title: 'Singularity', statKey: 'magnetRadius', label: 'Item Magnet Vacuum Radius', unit: '%', minBase: 25, maxBase: 75 },
  { title: 'Sub-Zero', statKey: 'focusSpeed', label: 'Precision Focus Movement Speed', unit: '%', minBase: 20, maxBase: 40 },
  { title: 'Titan\'s', statKey: 'maxShields', label: 'Max Shield Barrier Cap', unit: 'pts', minBase: 1, maxBase: 2 },
  { title: 'Thunderous', statKey: 'critChance', label: 'Critical Strike Chance', unit: '%', minBase: 8, maxBase: 22 },
  { title: 'Vicious', statKey: 'critDamage', label: 'Critical Hit Multiplier', unit: '%', minBase: 25, maxBase: 65 },
  { title: 'Void-Forged', statKey: 'bossDamage', label: 'Damage vs Heavy Boss Hulls', unit: '%', minBase: 20, maxBase: 50 },
  { title: 'Savage', statKey: 'baseDamage', label: 'Base Primary Shot Damage', unit: '%', minBase: 15, maxBase: 40 },
  { title: 'Aegis-Plated', statKey: 'hitboxShrink', label: 'Ship Hitbox Size Reduction', unit: '%', minBase: 10, maxBase: 25 },
  { title: 'Chrono', statKey: 'moveSpeed', label: 'Flight Agility & Thruster Speed', unit: '%', minBase: 15, maxBase: 35 },
];

export const ARPG_SUFFIXES: SuffixDef[] = [
  { title: 'of Sunder', statKey: 'splashRadius', label: 'Explosive Impact Radius', unit: 'px', minBase: 15, maxBase: 40 },
  { title: 'of the Eclipse', statKey: 'polarityMult', label: 'Matching Polarity Absorption Yield', unit: '%', minBase: 30, maxBase: 70 },
  { title: 'of Obliteration', statKey: 'laserBeamWidth', label: 'Hyper Laser Beam Width', unit: '%', minBase: 25, maxBase: 60 },
  { title: 'of Nova', statKey: 'focusNovaDamage', label: 'Evasive Focus Shockwave Range', unit: 'px', minBase: 30, maxBase: 80 },
  { title: 'of the Sentinel', statKey: 'droneDamage', label: 'Support Wingman Drone Damage', unit: '%', minBase: 20, maxBase: 55 },
  { title: 'of Devastation', statKey: 'comboMult', label: 'Barrage Combo Multiplier', unit: 'x', minBase: 1.2, maxBase: 2.5 },
  { title: 'of the Warp', statKey: 'grazeReward', label: 'Star Crystals Earned on Graze', unit: 'pts', minBase: 5, maxBase: 20 },
  { title: 'of Aegis', statKey: 'shieldRechargeTime', label: 'Shield Emergency Siphon Rate', unit: '%', minBase: 15, maxBase: 35 },
  { title: 'of the Phoenix', statKey: 'bossStartShield', label: 'Shield Restored Entering Boss Chamber', unit: 'pts', minBase: 1, maxBase: 2 },
  { title: 'of Storms', statKey: 'chainLightingChance', label: 'Chain Spark Trigger Odds', unit: '%', minBase: 10, maxBase: 30 },
];

export const BASE_ITEMS: Record<ArpgSlot, { name: string; implicitKey: string; implicitLabel: string; implicitUnit: '%' | 'pts'; baseVal: number }[]> = {
  WEAPON: [
    { name: 'Tachyon Vulcan', implicitKey: 'baseDamage', implicitLabel: 'Base Cannon Firepower', implicitUnit: '%', baseVal: 20 },
    { name: 'Plasma Scatter Blaster', implicitKey: 'spread', implicitLabel: 'Scatter Spread Arc', implicitUnit: '%', baseVal: 15 },
    { name: 'Hyper-Phase Railgun', implicitKey: 'critDamage', implicitLabel: 'Implicit Critical Multiplier', implicitUnit: '%', baseVal: 30 },
    { name: 'Singularity Disrupter', implicitKey: 'bossDamage', implicitLabel: 'Armor Penetration', implicitUnit: '%', baseVal: 25 },
  ],
  SHIELD: [
    { name: 'Aegis Nanite Deflector', implicitKey: 'maxShields', implicitLabel: 'Barrier Capacity', implicitUnit: 'pts', baseVal: 1 },
    { name: 'Void Displacement Shield', implicitKey: 'absorbSiphon', implicitLabel: 'Polarity Absorption Siphon', implicitUnit: '%', baseVal: 15 },
    { name: 'Graviton Matrix Ward', implicitKey: 'hitboxShrink', implicitLabel: 'Field Compression', implicitUnit: '%', baseVal: 12 },
  ],
  THRUSTER: [
    { name: 'Chrono Ion Thrusters', implicitKey: 'moveSpeed', implicitLabel: 'Base Flight Velocity', implicitUnit: '%', baseVal: 18 },
    { name: 'Vector Afterburner Core', implicitKey: 'grazeRadius', implicitLabel: 'Bullet Graze Siphon Radius', implicitUnit: '%', baseVal: 25 },
    { name: 'Quantum Warp Engine', implicitKey: 'focusSpeed', implicitLabel: 'Stance Transition Agility', implicitUnit: '%', baseVal: 20 },
  ],
  CATALYST: [
    { name: 'Hyper-Beam Condenser', implicitKey: 'laserBeamWidth', implicitLabel: 'Laser Focal Density', implicitUnit: '%', baseVal: 20 },
    { name: 'Sub-Quantum Converter', implicitKey: 'specialEnergyGain', implicitLabel: 'Overdrive Charge Yield', implicitUnit: '%', baseVal: 30 },
    { name: 'Prismatic Core Siphon', implicitKey: 'critChance', implicitLabel: 'Prismatic Energy Resonance', implicitUnit: '%', baseVal: 10 },
  ],
  DRONE_MOD: [
    { name: 'Squadron Targeting Uplink', implicitKey: 'droneLockRange', implicitLabel: 'Drone Auto-Lock Perimeter', implicitUnit: '%', baseVal: 40 },
    { name: 'Rocket Pod Assembly', implicitKey: 'droneDamage', implicitLabel: 'Drone Ordnance Payload', implicitUnit: '%', baseVal: 25 },
    { name: 'Tether Grid Node', implicitKey: 'droneFireRate', implicitLabel: 'Drone Pulse Cycle Rate', implicitUnit: '%', baseVal: 20 },
  ],
};

const LEGENDARY_PERKS = [
  { name: 'Annihilation Protocol', desc: 'Critical strikes unleash a 360-degree shockwave that destroys enemy light bullets.' },
  { name: 'Siphon Singularity', desc: 'Absorbing opposite bullets grants +100% Hyper Laser charge and 2x Score Multiplier.' },
  { name: 'Aegis Overcharge', desc: 'When shields drop to 0, triggers an instant EMP wave and grants 3 seconds of invincibility.' },
  { name: 'Wingman Vanguard', desc: 'Support drones mirror your primary fire type and launch homing rockets every 3 seconds.' },
  { name: 'Chrono Stasis Loop', desc: 'Precision Focus Stance slows down enemy bullets in a 200px radius by 40%.' },
  { name: 'Prismatic Overdrive', desc: 'Toggling polarity creates a elemental burst dealing massive damage to boss weakpoints.' },
];

const FLAVOR_QUOTES = [
  '"Engineered in the deepest star foundries of the Orion Nebula, forged to pierce starship armor."',
  '"A triumph of illegal sub-quantum weapons engineering banned across three galactic sectors."',
  '"Harnessing tachyon fields to bend bullet trajectories directly into energy absorbers."',
  '"Recovered from the wreck of an ancient Dreadnought floating near the Event Horizon."',
  '"Overclocked beyond safety parameters. Warning: High thermal radiation levels emitted during barrage."',
  '"Iterated through ten thousand battle simulations until perfection was achieved."',
];

// GENERATE PROCEDURAL ARPG LOOT ITEM
export function generateArpgItem(
  iLvl: number = 10,
  forceRarity?: ArpgRarity,
  forceSlot?: ArpgSlot
): ArpgItem {
  // Determine Slot
  const slots: ArpgSlot[] = ['WEAPON', 'SHIELD', 'THRUSTER', 'CATALYST', 'DRONE_MOD'];
  const slot = forceSlot || slots[Math.floor(Math.random() * slots.length)];

  // Determine Rarity
  let rarity: ArpgRarity = forceRarity || 'COMMON';
  if (!forceRarity) {
    const rand = Math.random() * 100;
    if (rand < 4) rarity = 'ANNOINTED';
    else if (rand < 15) rarity = 'LEGENDARY';
    else if (rand < 35) rarity = 'EPIC';
    else if (rand < 65) rarity = 'RARE';
    else if (rand < 85) rarity = 'MAGIC';
    else rarity = 'COMMON';
  }

  // Base Item
  const bases = BASE_ITEMS[slot];
  const baseObj = bases[Math.floor(Math.random() * bases.length)];

  // Calculate implicit stat
  const iLvlScale = 1 + (iLvl - 1) * 0.08;
  const implicitVal = Math.round(baseObj.baseVal * iLvlScale * (0.9 + Math.random() * 0.2));
  const implicitStat: StatRoll = {
    key: baseObj.implicitKey,
    label: baseObj.implicitLabel,
    value: implicitVal,
    minValue: Math.round(baseObj.baseVal * iLvlScale * 0.8),
    maxValue: Math.round(baseObj.baseVal * iLvlScale * 1.2),
    unit: baseObj.implicitUnit as '%' | 'pts',
  };

  // Select Prefixes & Suffixes based on Rarity
  let prefixCount = 0;
  let suffixCount = 0;

  switch (rarity) {
    case 'COMMON':
      prefixCount = 0;
      suffixCount = 0;
      break;
    case 'MAGIC':
      if (Math.random() > 0.5) prefixCount = 1;
      else suffixCount = 1;
      break;
    case 'RARE':
      prefixCount = 1;
      suffixCount = 1;
      break;
    case 'EPIC':
      prefixCount = 2;
      suffixCount = 1;
      break;
    case 'LEGENDARY':
      prefixCount = 2;
      suffixCount = 2;
      break;
    case 'ANNOINTED':
      prefixCount = 3;
      suffixCount = 2;
      break;
  }

  // Pick random unique Prefixes
  const availablePrefixes = [...ARPG_PREFIXES];
  const selectedPrefixes: PrefixDef[] = [];
  for (let i = 0; i < prefixCount && availablePrefixes.length > 0; i++) {
    const idx = Math.floor(Math.random() * availablePrefixes.length);
    selectedPrefixes.push(availablePrefixes.splice(idx, 1)[0]);
  }

  // Pick random unique Suffixes
  const availableSuffixes = [...ARPG_SUFFIXES];
  const selectedSuffixes: SuffixDef[] = [];
  for (let i = 0; i < suffixCount && availableSuffixes.length > 0; i++) {
    const idx = Math.floor(Math.random() * availableSuffixes.length);
    selectedSuffixes.push(availableSuffixes.splice(idx, 1)[0]);
  }

  // Build Name
  const prefixTitle = selectedPrefixes.map((p) => p.title).join(' ');
  const suffixTitle = selectedSuffixes.length > 0 ? selectedSuffixes[0].title : undefined;

  let fullName = baseObj.name;
  if (prefixTitle) fullName = `${prefixTitle} ${fullName}`;
  if (suffixTitle) fullName = `${fullName} ${suffixTitle}`;

  // Roll Explicit Stats
  const explicitStats: StatRoll[] = [];

  selectedPrefixes.forEach((p) => {
    const minV = Math.round(p.minBase * iLvlScale);
    const maxV = Math.round(p.maxBase * iLvlScale);
    const val = Math.round(minV + Math.random() * (maxV - minV));
    explicitStats.push({
      key: p.statKey,
      label: p.label,
      value: val,
      minValue: minV,
      maxValue: maxV,
      unit: p.unit,
      isPrefix: true,
    });
  });

  selectedSuffixes.forEach((s) => {
    const minV = Math.round(s.minBase * iLvlScale);
    const maxV = Math.round(s.maxBase * iLvlScale);
    const val = Math.round(minV + Math.random() * (maxV - minV));
    explicitStats.push({
      key: s.statKey,
      label: s.label,
      value: val,
      minValue: minV,
      maxValue: maxV,
      unit: s.unit,
      isPrefix: false,
    });
  });

  // Calculate Item Power Score
  let statSum = implicitStat.value * 2;
  explicitStats.forEach((st) => (statSum += st.value));
  const itemPower = Math.round(iLvl * 15 + statSum * 3);

  // Rarity Visual Colors & Styles
  let rarityColor = '#94a3b8';
  let glowColor = '#64748b';
  let bgGradient = 'from-slate-950 via-slate-900 to-slate-950';
  let borderColor = 'border-slate-700';

  if (rarity === 'MAGIC') {
    rarityColor = '#38bdf8';
    glowColor = '#0284c7';
    bgGradient = 'from-sky-950/90 via-slate-900 to-slate-950';
    borderColor = 'border-sky-500';
  } else if (rarity === 'RARE') {
    rarityColor = '#facc15';
    glowColor = '#eab308';
    bgGradient = 'from-amber-950/90 via-slate-900 to-slate-950';
    borderColor = 'border-amber-400';
  } else if (rarity === 'EPIC') {
    rarityColor = '#c084fc';
    glowColor = '#a855f7';
    bgGradient = 'from-purple-950/90 via-slate-900 to-slate-950';
    borderColor = 'border-purple-400';
  } else if (rarity === 'LEGENDARY') {
    rarityColor = '#f97316';
    glowColor = '#ea580c';
    bgGradient = 'from-orange-950/90 via-amber-950/70 to-slate-950';
    borderColor = 'border-orange-500';
  } else if (rarity === 'ANNOINTED') {
    rarityColor = '#f43f5e';
    glowColor = '#e11d48';
    bgGradient = 'from-rose-950/90 via-purple-950 to-slate-950';
    borderColor = 'border-rose-500';
  }

  // Legendary Perk assignment
  let uniquePerkName: string | undefined;
  let uniquePerkDesc: string | undefined;
  if (rarity === 'LEGENDARY' || rarity === 'ANNOINTED') {
    const perk = LEGENDARY_PERKS[Math.floor(Math.random() * LEGENDARY_PERKS.length)];
    uniquePerkName = perk.name;
    uniquePerkDesc = perk.desc;
  }

  const flavorQuote = FLAVOR_QUOTES[Math.floor(Math.random() * FLAVOR_QUOTES.length)];

  return {
    id: `arpg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name: fullName,
    baseName: baseObj.name,
    prefixTitle: prefixTitle || undefined,
    suffixTitle: suffixTitle || undefined,
    slot,
    rarity,
    itemLevel: iLvl,
    itemPower,
    implicitStat,
    explicitStats,
    uniquePerkName,
    uniquePerkDesc,
    rarityColor,
    glowColor,
    bgGradient,
    borderColor,
    flavorQuote,
  };
}

// ARPG Loadout Manager
export interface ArpgLoadoutState {
  equipped: Record<ArpgSlot, ArpgItem | null>;
  inventory: ArpgItem[];
  forgeMaterials: number; // Scrap / Shards for Reforging
}

class ArpgItemEngine {
  public state: ArpgLoadoutState = {
    equipped: {
      WEAPON: null,
      SHIELD: null,
      THRUSTER: null,
      CATALYST: null,
      DRONE_MOD: null,
    },
    inventory: [],
    forgeMaterials: 500,
  };

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const saved = localStorage.getItem('aetheria_arpg_loadout');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.state = parsed;
      } else {
        // Starter ARPG items
        const starterWeapon = generateArpgItem(1, 'MAGIC', 'WEAPON');
        const starterShield = generateArpgItem(1, 'MAGIC', 'SHIELD');
        this.state.equipped.WEAPON = starterWeapon;
        this.state.equipped.SHIELD = starterShield;
        this.state.inventory = [
          generateArpgItem(2, 'RARE', 'THRUSTER'),
          generateArpgItem(3, 'EPIC', 'CATALYST'),
          generateArpgItem(5, 'LEGENDARY', 'DRONE_MOD'),
        ];
        this.saveState();
      }
    } catch (e) {
      console.warn('Failed loading ARPG state', e);
    }
  }

  public saveState() {
    try {
      localStorage.setItem('aetheria_arpg_loadout', JSON.stringify(this.state));
    } catch (e) {
      console.warn('Failed saving ARPG state', e);
    }
  }

  public equipItem(item: ArpgItem) {
    const slot = item.slot;
    const currentEquipped = this.state.equipped[slot];

    // Move current equipped to inventory if exists
    if (currentEquipped) {
      this.state.inventory.push(currentEquipped);
    }

    // Remove item from inventory
    this.state.inventory = this.state.inventory.filter((i) => i.id !== item.id);
    this.state.equipped[slot] = item;
    this.saveState();
  }

  public unequipSlot(slot: ArpgSlot) {
    const currentEquipped = this.state.equipped[slot];
    if (currentEquipped) {
      this.state.inventory.push(currentEquipped);
      this.state.equipped[slot] = null;
      this.saveState();
    }
  }

  public addLootItem(item: ArpgItem) {
    this.state.inventory.unshift(item);
    this.saveState();
  }

  public salvageItem(itemId: string): number {
    const item = this.state.inventory.find((i) => i.id === itemId);
    if (!item) return 0;

    let reward = item.itemLevel * 10;
    if (item.rarity === 'MAGIC') reward *= 2;
    if (item.rarity === 'RARE') reward *= 4;
    if (item.rarity === 'EPIC') reward *= 8;
    if (item.rarity === 'LEGENDARY') reward *= 15;
    if (item.rarity === 'ANNOINTED') reward *= 30;

    this.state.inventory = this.state.inventory.filter((i) => i.id !== itemId);
    this.state.forgeMaterials += Math.round(reward);
    this.saveState();
    return Math.round(reward);
  }

  // Reforge Item Prefixes & Suffixes at Blacksmith
  public reforgeItem(itemId: string): ArpgItem | null {
    const cost = 150;
    if (this.state.forgeMaterials < cost) return null;

    let item = this.state.inventory.find((i) => i.id === itemId);
    let isEquipped = false;
    let slot: ArpgSlot | null = null;

    if (!item) {
      // Check equipped
      for (const s of Object.keys(this.state.equipped) as ArpgSlot[]) {
        if (this.state.equipped[s]?.id === itemId) {
          item = this.state.equipped[s];
          isEquipped = true;
          slot = s;
          break;
        }
      }
    }

    if (!item) return null;

    this.state.forgeMaterials -= cost;
    const newItem = generateArpgItem(item.itemLevel + 1, item.rarity, item.slot);
    newItem.id = item.id; // Keep same ID

    if (isEquipped && slot) {
      this.state.equipped[slot] = newItem;
    } else {
      const idx = this.state.inventory.findIndex((i) => i.id === itemId);
      if (idx !== -1) this.state.inventory[idx] = newItem;
    }

    this.saveState();
    return newItem;
  }

  // Calculate Cumulative Stats across all equipped items
  public getCombinedStats() {
    const stats: Record<string, number> = {
      baseDamage: 0,
      fireRate: 0,
      critChance: 0,
      critDamage: 0,
      maxShields: 0,
      moveSpeed: 0,
      absorbSiphon: 0,
      laserBeamWidth: 0,
      droneDamage: 0,
      bossDamage: 0,
      hitboxShrink: 0,
      magnetRadius: 0,
      splashRadius: 0,
      grazeRadius: 0,
    };

    const perks: string[] = [];

    Object.values(this.state.equipped).forEach((item) => {
      if (!item) return;

      // Add implicit
      const imp = item.implicitStat;
      stats[imp.key] = (stats[imp.key] || 0) + imp.value;

      // Add explicit
      item.explicitStats.forEach((st) => {
        stats[st.key] = (stats[st.key] || 0) + st.value;
      });

      if (item.uniquePerkName) {
        perks.push(item.uniquePerkName);
      }
    });

    return { stats, perks };
  }
}

export const arpgEngine = new ArpgItemEngine();
