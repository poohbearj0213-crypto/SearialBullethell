import { GameEngine } from './gameEngine';

export type UpgradeRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export type UpgradeCategory = 'SHIP' | 'DRONES' | 'TACTICAL';

export interface RpgUpgrade {
  id: string;
  title: string;
  category: UpgradeCategory;
  rarity: UpgradeRarity;
  description: string;
  statBonusText: string;
  iconName: 'Zap' | 'Shield' | 'Target' | 'Cpu' | 'Sparkles' | 'Flame' | 'Crosshair' | 'Orbit' | 'Radio' | 'ZapOff' | 'Award';
  applyEffect: (engine: GameEngine) => void;
}

export interface RpgStats {
  fireRateMult: number;
  damageMult: number;
  speedMult: number;
  maxShields: number;
  absorbYieldMult: number;
  vampiricShield: boolean;
  vampiricKillCount: number;
  focusNova: boolean;
  laserDmgMult: number;
  globalMagnet: boolean;
  droneDamageMult: number;
  droneFireRateMult: number;
  droneDualFire: boolean;
  droneLockRangeMult: number;
  droneTetherAbsorb: boolean;
  droneMissiles: boolean;
  droneMissileTimer: number;
  comboDmgMultFactor: number;
  chainSparkBurst: boolean;
  overchargeCapacitors: boolean;
  afterburnerTrail: boolean;
  gravitonDeflector: boolean;
  empShockwaveDrones: boolean;
  chronosShiftFocus: boolean;
  plasmaAegisWings: boolean;
  naniteSelfRepair: boolean;
}

export const DEFAULT_RPG_STATS: RpgStats = {
  fireRateMult: 1.0,
  damageMult: 1.0,
  speedMult: 1.0,
  maxShields: 2,
  absorbYieldMult: 1.0,
  vampiricShield: false,
  vampiricKillCount: 0,
  focusNova: false,
  laserDmgMult: 1.0,
  globalMagnet: false,
  droneDamageMult: 1.0,
  droneFireRateMult: 1.0,
  droneDualFire: false,
  droneLockRangeMult: 1.0,
  droneTetherAbsorb: false,
  droneMissiles: false,
  droneMissileTimer: 0,
  comboDmgMultFactor: 1.0,
  chainSparkBurst: false,
  overchargeCapacitors: false,
  afterburnerTrail: false,
  gravitonDeflector: false,
  empShockwaveDrones: false,
  chronosShiftFocus: false,
  plasmaAegisWings: false,
  naniteSelfRepair: false,
};

export const ALL_RPG_UPGRADES: RpgUpgrade[] = [
  {
    id: 'ship_fire_rate',
    title: 'Overclocked Pulse Cannons',
    category: 'SHIP',
    rarity: 'COMMON',
    description: 'Solder high-frequency relays into main weapon conduits to drastically accelerate primary fire rate.',
    statBonusText: '+25% Primary Attack Speed',
    iconName: 'Zap',
    applyEffect: (engine) => {
      engine.rpgStats.fireRateMult += 0.25;
      engine.player.fireSpeedLevel = Math.min(5, (engine.player.fireSpeedLevel || 1) + 1);
    },
  },
  {
    id: 'ship_damage',
    title: 'Focused Plasma Chamber',
    category: 'SHIP',
    rarity: 'COMMON',
    description: 'Compress energy output to maximize armor destruction against heavy class enemy hulls.',
    statBonusText: '+30% Primary Shot Damage',
    iconName: 'Flame',
    applyEffect: (engine) => {
      engine.rpgStats.damageMult += 0.30;
      engine.player.powerLevel = Math.min(5, (engine.player.powerLevel || 1) + 1);
    },
  },
  {
    id: 'ship_shield_capacity',
    title: 'Nanite Shield Generator',
    category: 'SHIP',
    rarity: 'EPIC',
    description: 'Deploy autonomous repair nanites to synthesize extra protective forcefield barriers.',
    statBonusText: '+1 Shield Barrier & +1 Max Shield',
    iconName: 'Shield',
    applyEffect: (engine) => {
      engine.rpgStats.maxShields = Math.min(4, engine.rpgStats.maxShields + 1);
      engine.player.shield = Math.min(engine.rpgStats.maxShields, (engine.player.shield || 0) + 1);
    },
  },
  {
    id: 'ship_movement_speed',
    title: 'Chrono Ion Thrusters',
    category: 'SHIP',
    rarity: 'COMMON',
    description: 'Upgrade engine vector thrusters for agile evasive maneuvers and wider bullet graze radius.',
    statBonusText: '+20% Speed & +25% Graze Radius',
    iconName: 'Sparkles',
    applyEffect: (engine) => {
      engine.rpgStats.speedMult += 0.20;
      engine.player.speed *= 1.15;
      engine.player.grazeRadius *= 1.25;
    },
  },
  {
    id: 'ship_absorb_yield',
    title: 'Singularity Absorb Engine',
    category: 'SHIP',
    rarity: 'RARE',
    description: 'Absorbing matching bullets yields double Homing Missile & Hyper Laser energy.',
    statBonusText: '+50% Special Energy Gain on Absorb',
    iconName: 'Target',
    applyEffect: (engine) => {
      engine.rpgStats.absorbYieldMult += 0.50;
    },
  },
  {
    id: 'ship_vampiric_shield',
    title: 'Void Core Siphon',
    category: 'SHIP',
    rarity: 'LEGENDARY',
    description: 'Destroying opposite-polarity enemies siphons raw energy, restoring 1 Shield every 20 kills.',
    statBonusText: 'Restores 1 Shield every 20 Kills',
    iconName: 'ZapOff',
    applyEffect: (engine) => {
      engine.rpgStats.vampiricShield = true;
    },
  },
  {
    id: 'ship_focus_nova',
    title: 'Evasive Pulse Repulsor',
    category: 'SHIP',
    rarity: 'RARE',
    description: 'Toggling into Precision Focus Mode discharges a micro repulsor wave that clears nearby bullets.',
    statBonusText: 'Focus Stance Clears Nearby Bullets',
    iconName: 'Crosshair',
    applyEffect: (engine) => {
      engine.rpgStats.focusNova = true;
    },
  },
  {
    id: 'ship_laser_condenser',
    title: 'Hyper-Beam Core Condenser',
    category: 'SHIP',
    rarity: 'RARE',
    description: 'Special Hyper Laser width is expanded by +50% and deals massive melt damage to bosses.',
    statBonusText: '+50% Laser Width & +40% Laser Damage',
    iconName: 'Sparkles',
    applyEffect: (engine) => {
      engine.player.laserBeamWidth = Math.round(engine.player.laserBeamWidth * 1.5);
      engine.rpgStats.laserDmgMult += 0.40;
    },
  },
  {
    id: 'ship_magnet_vacuum',
    title: 'Sub-Quantum Magnet',
    category: 'SHIP',
    rarity: 'COMMON',
    description: 'Power-ups and floating items are pulled magnetically toward your ship from anywhere.',
    statBonusText: 'Global Item Magnet Vacuum',
    iconName: 'Radio',
    applyEffect: (engine) => {
      engine.rpgStats.globalMagnet = true;
    },
  },
  {
    id: 'ship_extra_life',
    title: 'Emergency Hull Reserve',
    category: 'SHIP',
    rarity: 'RARE',
    description: 'Fabricate a reserve starfighter hull for emergency deployment.',
    statBonusText: '+1 Reserve Life Hull',
    iconName: 'Award',
    applyEffect: (engine) => {
      engine.player.lives += 1;
    },
  },
  {
    id: 'drone_squadron_add',
    title: 'Wingman Drone Squadron',
    category: 'DRONES',
    rarity: 'EPIC',
    description: 'Construct and deploy an additional support combat drone to your starfighter wing (Up to 4 drones).',
    statBonusText: '+1 Support Combat Drone',
    iconName: 'Cpu',
    applyEffect: (engine) => {
      engine.addWingmanDrone();
    },
  },
  {
    id: 'drone_twin_cannons',
    title: 'Twin-Barrel Drone Turrets',
    category: 'DRONES',
    rarity: 'RARE',
    description: 'Support drones fire dual plasma bursts with +30% higher attack rate.',
    statBonusText: 'Dual Drone Cannons & +30% Drone Speed',
    iconName: 'Orbit',
    applyEffect: (engine) => {
      engine.rpgStats.droneFireRateMult += 0.30;
      engine.rpgStats.droneDualFire = true;
    },
  },
  {
    id: 'drone_searing_plasma',
    title: 'High-Caliber Drone Capacitors',
    category: 'DRONES',
    rarity: 'COMMON',
    description: 'Amplify the raw energy output of support drone weaponry.',
    statBonusText: '+40% Support Drone Damage',
    iconName: 'Flame',
    applyEffect: (engine) => {
      engine.rpgStats.droneDamageMult += 0.40;
    },
  },
  {
    id: 'drone_tracking_suite',
    title: 'Automated Targeting Suite',
    category: 'DRONES',
    rarity: 'COMMON',
    description: 'Support drones detect targets instantly across 2x wider perimeter.',
    statBonusText: '+100% Drone Auto-Lock Distance',
    iconName: 'Target',
    applyEffect: (engine) => {
      engine.rpgStats.droneLockRangeMult += 1.0;
    },
  },
  {
    id: 'drone_laser_tether',
    title: 'Aegis Tether Grid',
    category: 'DRONES',
    rarity: 'LEGENDARY',
    description: 'Support drones connect via high-energy plasma tethers that vaporize enemy bullets.',
    statBonusText: 'Drone Laser Tether Vaporizes Bullets',
    iconName: 'Zap',
    applyEffect: (engine) => {
      engine.rpgStats.droneTetherAbsorb = true;
    },
  },
  {
    id: 'drone_micro_missiles',
    title: 'Drone Rocket Salvo',
    category: 'DRONES',
    rarity: 'EPIC',
    description: 'Support drones periodically launch salvoes of micro-homing rockets at high-threat targets.',
    statBonusText: 'Drones Launch Micro Homing Rockets',
    iconName: 'Crosshair',
    applyEffect: (engine) => {
      engine.rpgStats.droneMissiles = true;
    },
  },
  {
    id: 'tactical_combo_catalyst',
    title: 'Barrage Combo Catalyst',
    category: 'TACTICAL',
    rarity: 'RARE',
    description: 'Increases Combo Decay Timer by +50% and doubles damage bonus per combo tier.',
    statBonusText: '+50% Combo Duration & 2x Combo Dmg',
    iconName: 'Sparkles',
    applyEffect: (engine) => {
      engine.player.comboMaxTimer = 270;
      engine.rpgStats.comboDmgMultFactor = 2.0;
    },
  },
  {
    id: 'tactical_overdrive_booster',
    title: 'Quantum Overdrive Reactor',
    category: 'TACTICAL',
    rarity: 'LEGENDARY',
    description: 'Instantly sets Power Level & Fire Speed to MAX (Lvl 5) and refills all Special Energy.',
    statBonusText: 'MAX Power & Speed + Full Energy',
    iconName: 'Zap',
    applyEffect: (engine) => {
      engine.player.powerLevel = 5;
      engine.player.fireSpeedLevel = 5;
      engine.player.homingEnergy = 12;
      engine.player.laserEnergy = 100;
    },
  },
  {
    id: 'ship_overcharge_plasma',
    title: 'Quantum Overcharge Capacitors',
    category: 'SHIP',
    rarity: 'LEGENDARY',
    description: 'Unlocks Overcharge Mode: Firing at MAX special energy discharges 5-way hyper-piercing plasma bolts.',
    statBonusText: '5-Way Overcharge Plasma Volley',
    iconName: 'Flame',
    applyEffect: (engine) => {
      engine.rpgStats.overchargeCapacitors = true;
    },
  },
  {
    id: 'ship_afterburner_trail',
    title: 'Singularity Afterburner Jets',
    category: 'SHIP',
    rarity: 'EPIC',
    description: 'Starfighter maneuvering leaves a searing plasma afterburner jet stream that incinerates enemy craft.',
    statBonusText: 'Damaging Afterburner Exhaust Trail',
    iconName: 'Flame',
    applyEffect: (engine) => {
      engine.rpgStats.afterburnerTrail = true;
    },
  },
  {
    id: 'ship_graviton_deflector',
    title: 'Graviton Deflector Array',
    category: 'SHIP',
    rarity: 'EPIC',
    description: 'Micro-graviton shield deflects 15% of grazed bullets back as automated counter-missiles.',
    statBonusText: 'Bullet Graze Reflects Counter-Missiles',
    iconName: 'Shield',
    applyEffect: (engine) => {
      engine.rpgStats.gravitonDeflector = true;
    },
  },
  {
    id: 'drone_emp_shockwave',
    title: 'EMP Shockwave Drones',
    category: 'DRONES',
    rarity: 'EPIC',
    description: 'Wingman combat drones release periodic EMP shockwaves freezing and damaging surrounding enemy formations.',
    statBonusText: 'Drones Emit Periodic EMP Shockwaves',
    iconName: 'Radio',
    applyEffect: (engine) => {
      engine.rpgStats.empShockwaveDrones = true;
    },
  },
  {
    id: 'ship_chronos_shift',
    title: 'Chronos Stasis Stance',
    category: 'SHIP',
    rarity: 'LEGENDARY',
    description: 'Precision Focus Stance projects a Chronos aura that slows enemy craft and projectile velocity by 30%.',
    statBonusText: 'Focus Stance Slows Enemies -30%',
    iconName: 'Sparkles',
    applyEffect: (engine) => {
      engine.rpgStats.chronosShiftFocus = true;
    },
  },
  {
    id: 'ship_plasma_aegis_wings',
    title: 'Plasma Aegis Wings',
    category: 'SHIP',
    rarity: 'EPIC',
    description: 'Mounts high-voltage energy wing blades to the starfighter chassis, dealing contact arc damage.',
    statBonusText: 'Energized Wing Blades & Contact Arc',
    iconName: 'Zap',
    applyEffect: (engine) => {
      engine.rpgStats.plasmaAegisWings = true;
    },
  },
  {
    id: 'ship_nanite_repair',
    title: 'Automated Nanite Matrix',
    category: 'SHIP',
    rarity: 'RARE',
    description: 'Deploy self-replicating nanite swarms to regenerate 1 Shield Barrier every 40 seconds in combat.',
    statBonusText: 'Regenerates 1 Shield every 40s',
    iconName: 'Award',
    applyEffect: (engine) => {
      engine.rpgStats.naniteSelfRepair = true;
    },
  },
];

// Helper to draw 3 random upgrades without duplicates
export function generateRandomStageUpgrades(acquiredIds: string[]): RpgUpgrade[] {
  // Filter out non-stackable upgrades that player already owns
  const nonStackableIds = [
    'ship_vampiric_shield',
    'ship_focus_nova',
    'ship_magnet_vacuum',
    'drone_laser_tether',
    'drone_micro_missiles',
    'tactical_overdrive_booster',
    'ship_overcharge_plasma',
    'ship_afterburner_trail',
    'ship_graviton_deflector',
    'drone_emp_shockwave',
    'ship_chronos_shift',
    'ship_plasma_aegis_wings',
    'ship_nanite_repair',
  ];
  
  const pool = ALL_RPG_UPGRADES.filter((item) => {
    if (nonStackableIds.includes(item.id) && acquiredIds.includes(item.id)) {
      return false;
    }
    return true;
  });

  // Weighted draw
  const selectOne = (candidates: RpgUpgrade[]): RpgUpgrade => {
    const weights = candidates.map((c) => {
      if (c.rarity === 'LEGENDARY') return 6;
      if (c.rarity === 'EPIC') return 18;
      if (c.rarity === 'RARE') return 36;
      return 60; // COMMON
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    for (let i = 0; i < candidates.length; i++) {
      if (rand < weights[i]) return candidates[i];
      rand -= weights[i];
    }
    return candidates[0];
  };

  const selected: RpgUpgrade[] = [];
  let available = [...pool];

  while (selected.length < 3 && available.length > 0) {
    const pick = selectOne(available);
    selected.push(pick);
    available = available.filter((item) => item.id !== pick.id);
  }

  return selected;
}
