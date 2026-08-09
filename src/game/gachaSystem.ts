import {
  GachaItemDefinition,
  GachaState,
  GachaBanner,
  GachaPullResult,
  PartStats,
  BannerId,
  ItemRarity,
  SynergyTag,
  SynergyProtocol,
} from '../types';

// ==========================================
// COMPLETE GACHA CATALOG DATABASE
// ==========================================

export const GACHA_ITEMS: Record<string, GachaItemDefinition> = {
  // ------------------------------------------
  // MYTHIC (5-STAR) ITEMS
  // ------------------------------------------
  pilot_saria_vane: {
    id: 'pilot_saria_vane',
    name: 'High Archon Saria Vane',
    title: 'Supreme Aetheria Fleet Vanguard',
    category: 'PILOT',
    rarity: 'MYTHIC',
    starRating: 5,
    description:
      'Legendary Archon pilot capable of bending tachyon flux fields. Increases damage output and laser pulse recharge speeds exponentially.',
    lore: 'Commander Saria single-handedly repelled the Dark Swarm at the Orion Abyss. Her psionic sync rate with quantum starfighters is unmatched in galaxy history.',
    artworkColor: '#f43f5e',
    glowColor: '#fb7185',
    stats: {
      attackBonus: 28,
      speedBonus: 15,
      laserChargeBonus: 35,
      critChance: 12,
      critDamage: 30,
    },
    perkName: 'Aetheria Archon Field',
    perkDescription:
      '+28% Attack Damage, +35% Hyper Laser charge rate, and laser pulses clear enemy projectiles.',
    synergyTag: 'PLASMA',
  },

  hull_valkyrie_sovereign: {
    id: 'hull_valkyrie_sovereign',
    name: 'Aegis Valkyrie Sovereign',
    title: 'Celestial Vector Flagship',
    category: 'HULL',
    rarity: 'MYTHIC',
    starRating: 5,
    description:
      'Fortified with nano-laminate iridium armor and quantum wings. Reduces core hitbox radius while amplifying shield durability.',
    lore: 'Forged in the heart of a collapsing neutron star, the Sovereign chassis represents the pinnacle of defense and vector mobility.',
    artworkColor: '#e11d48',
    glowColor: '#f43f5e',
    stats: {
      shieldBonus: 2,
      speedBonus: 18,
      hitboxScale: 0.8,
      attackBonus: 15,
    },
    perkName: 'Valkyrie Warp Shielding',
    perkDescription:
      'Grants +2 Starting Shield Stacks, -20% Core Hitbox size, and +18% Flight Movement Speed.',
    synergyTag: 'KINETIC',
  },

  hull_aetheria_chrono: {
    id: 'hull_aetheria_chrono',
    name: 'Aetheria Chrono-Wing Frame',
    title: 'Temporal Flux Hull',
    category: 'HULL',
    rarity: 'MYTHIC',
    starRating: 5,
    description:
      'Quantum-threaded starfighter frame that manipulates localized time fields during bullet grazes.',
    lore: 'Crafted from chronos-stabilized obsidian glass capable of bending probability vectors.',
    artworkColor: '#38bdf8',
    glowColor: '#7dd3fc',
    stats: {
      shieldBonus: 1,
      speedBonus: 22,
      hitboxScale: 0.75,
      laserChargeBonus: 25,
    },
    perkName: 'Temporal Dilation Wave',
    perkDescription: 'Bullet grazes slow down surrounding projectiles by 40% and boost movement agility.',
    synergyTag: 'QUANTUM',
  },

  hull_hyperion_solbuster: {
    id: 'hull_hyperion_solbuster',
    name: 'Hyperion Sol-Buster Chassis',
    title: 'Coronal Nuclear Behemoth',
    category: 'HULL',
    rarity: 'MYTHIC',
    starRating: 5,
    description:
      'Nuclear solar ignition hull with radiating plasma vents. Converts reactor heat into scorching aura bursts.',
    lore: 'Deployed in the solar core skirmishes to incinerate enemy armadas with solar flares.',
    artworkColor: '#f59e0b',
    glowColor: '#fbbf24',
    stats: {
      attackBonus: 30,
      shieldBonus: 1,
      critChance: 15,
    },
    perkName: 'Solar Coronal Ignition',
    perkDescription: 'Primary shot deals +30% damage and releases solar prominence fireballs on critical hits.',
    synergyTag: 'SOLAR',
  },

  weapon_singularity_ray: {
    id: 'weapon_singularity_ray',
    name: 'Singularity Ray Emitter',
    title: 'Event-Horizon Void Beam',
    category: 'WEAPON',
    rarity: 'MYTHIC',
    starRating: 5,
    description:
      'Fires high-density dark matter beams that pierce through enemy ranks and disintegrate bullet salvos.',
    lore: 'Weaponized gravimetric singularity tech extracted from supermassive black holes.',
    artworkColor: '#9333ea',
    glowColor: '#c084fc',
    stats: {
      attackBonus: 35,
      critChance: 15,
      critDamage: 40,
      laserChargeBonus: 25,
    },
    perkName: 'Graviton Disintegration',
    perkDescription:
      '+35% Cannon Damage, +15% Critical Strike Chance, and shots pierce through small targets.',
    synergyTag: 'VOID',
  },

  wing_quantum_pincers: {
    id: 'wing_quantum_pincers',
    name: 'Quantum Aegis Wing-Pods',
    title: 'Quad Autonomous Drone Core',
    category: 'WING',
    rarity: 'MYTHIC',
    starRating: 5,
    description:
      'Autonomous wingman pods equipped with real-time target tracking and localized barrier fields.',
    lore: 'Controlled by a quantum-linked neural lattice, these drones react faster than human thought.',
    artworkColor: '#0284c7',
    glowColor: '#38bdf8',
    stats: {
      attackBonus: 22,
      shieldBonus: 1,
      absorbEnergyBonus: 3,
    },
    perkName: 'Quad Drone Array',
    perkDescription:
      'Deploys 4 autonomous wingman drones and increases homing missile energy absorption.',
    synergyTag: 'QUANTUM',
  },

  engine_warp_singularity: {
    id: 'engine_warp_singularity',
    name: 'Warp Singularity Core',
    title: 'Sub-Light Hyper Drive',
    category: 'ENGINE',
    rarity: 'MYTHIC',
    starRating: 5,
    description:
      'Infinite-thrust engine core that grants instant acceleration and extends combo decay grace timers.',
    lore: 'Utilizes zero-point vacuum energy to warp local spacetime around the hull.',
    artworkColor: '#059669',
    glowColor: '#34d399',
    stats: {
      speedBonus: 25,
      laserChargeBonus: 30,
      chainDurationBonus: 2.5,
    },
    perkName: 'Zero-Point Hyper Warp',
    perkDescription:
      '+25% Speed, +30% Laser Charge Rate, and +2.5s Combo Chain Decay Timer grace period.',
    synergyTag: 'VOID',
  },

  // ------------------------------------------
  // LEGENDARY (4-STAR) ITEMS
  // ------------------------------------------
  pilot_kaelen_ace: {
    id: 'pilot_kaelen_ace',
    name: 'Kaelen Vance',
    title: 'Phoenix Wing Leader',
    category: 'PILOT',
    rarity: 'LEGENDARY',
    starRating: 4,
    description: 'Veteran flight commander specializing in high-speed dogfighting maneuvers.',
    lore: 'Survives on pure instinct and lightning reflexes forged in three intergalactic wars.',
    artworkColor: '#f59e0b',
    glowColor: '#fbbf24',
    stats: {
      attackBonus: 18,
      speedBonus: 12,
      critChance: 8,
    },
    perkName: 'Overclocked Reflexes',
    perkDescription: '+18% Attack Damage and +12% Flight Speed.',
  },

  pilot_lyra_solari: {
    id: 'pilot_lyra_solari',
    name: 'Lyra Solari',
    title: 'Photon Energy Templar',
    category: 'PILOT',
    rarity: 'LEGENDARY',
    starRating: 4,
    description: 'Photon weapon engineer who optimizes bullet absorption converters.',
    lore: 'Devoted her life to harnessing solar energy matrices for starfighter power grids.',
    artworkColor: '#f59e0b',
    glowColor: '#fde047',
    stats: {
      laserChargeBonus: 25,
      absorbEnergyBonus: 2,
    },
    perkName: 'Solar Conversion',
    perkDescription: '+25% Faster Laser Pulse charging on bullet absorption.',
  },

  pilot_nyx_shadow: {
    id: 'pilot_nyx_shadow',
    name: 'Agent Nyx',
    title: 'Spectre Covert Assassin',
    category: 'PILOT',
    rarity: 'LEGENDARY',
    starRating: 4,
    description: 'Covert reconnaissance operative with lethal tactical precision.',
    lore: 'Operates in the shadows of nebula clouds, striking target flagships undetected.',
    artworkColor: '#a855f7',
    glowColor: '#c084fc',
    stats: {
      critChance: 18,
      critDamage: 35,
      speedBonus: 10,
    },
    perkName: 'Shadow Precision',
    perkDescription: '+18% Critical Strike Chance and +35% Critical Hit Damage.',
  },

  hull_solaris_mirage: {
    id: 'hull_solaris_mirage',
    name: 'Solaris Mirage Hull',
    title: 'Crystalline Energy Phantom',
    category: 'HULL',
    rarity: 'LEGENDARY',
    starRating: 4,
    description: 'Constructed with solar sails that convert incoming absorption into energy.',
    lore: 'Aerodynamic frame engineered for maximum energy weapon output.',
    artworkColor: '#f59e0b',
    glowColor: '#fbbf24',
    stats: {
      laserChargeBonus: 20,
      speedBonus: 12,
      attackBonus: 10,
    },
    perkName: 'Solar Array',
    perkDescription: '+20% Laser Charge Rate and +12% Speed.',
  },

  hull_titan_citadel: {
    id: 'hull_titan_citadel',
    name: 'Titan Citadel Heavy Hull',
    title: 'Armored Dreadnought Frame',
    category: 'HULL',
    rarity: 'LEGENDARY',
    starRating: 4,
    description: 'Heavy composite alloy hull designed to absorb heavy combat punishment.',
    lore: 'Built to withstand asteroid collisions and orbital bombardment.',
    artworkColor: '#3b82f6',
    glowColor: '#60a5fa',
    stats: {
      shieldBonus: 2,
      attackBonus: 8,
      hitboxScale: 1.0,
    },
    perkName: 'Bulwark Armor',
    perkDescription: 'Grants +2 Starting Shield Barriers.',
  },

  weapon_tachyon_vulcan: {
    id: 'weapon_tachyon_vulcan',
    name: 'Tachyon Vulcan Cannon',
    title: 'Rapid-Fire Plasma Array',
    category: 'WEAPON',
    rarity: 'LEGENDARY',
    starRating: 4,
    description: 'Unleashes a torrent of high-velocity plasma bolts.',
    lore: 'Overclocked hydraulic dampers allow extreme fire rates without barrel overheating.',
    artworkColor: '#ef4444',
    glowColor: '#f87171',
    stats: {
      attackBonus: 22,
      critChance: 10,
    },
    perkName: 'Tachyon Barrage',
    perkDescription: '+22% Cannon Fire Power and +10% Critical Strike Chance.',
  },

  wing_scythe_rotors: {
    id: 'wing_scythe_rotors',
    name: 'Scythe Blade Wings',
    title: 'Tri-Blade Kinetic Rotors',
    category: 'WING',
    rarity: 'LEGENDARY',
    starRating: 4,
    description: 'High-speed spinning rotor blades with edge beam emitters.',
    lore: 'Slices through dense bullet curtains like a plasma saw.',
    artworkColor: '#10b981',
    glowColor: '#34d399',
    stats: {
      attackBonus: 15,
      speedBonus: 10,
    },
    perkName: 'Razor Rotors',
    perkDescription: '+15% Attack Power and +10% Flight Movement Speed.',
  },

  engine_photon_reactor: {
    id: 'engine_photon_reactor',
    name: 'Photon Flux Reactor',
    title: 'High-Output Ion Engine',
    category: 'ENGINE',
    rarity: 'LEGENDARY',
    starRating: 4,
    description: 'High-output engine core with integrated energy recyclers.',
    lore: 'Efficient photon combustion engine favored by long-range interceptors.',
    artworkColor: '#8b5cf6',
    glowColor: '#a78bfa',
    stats: {
      speedBonus: 18,
      laserChargeBonus: 20,
    },
    perkName: 'Photon Thrust',
    perkDescription: '+18% Speed and +20% Laser Charge Accumulation.',
  },

  // ------------------------------------------
  // EPIC (3-STAR) ITEMS
  // ------------------------------------------
  pilot_marcus_kane: {
    id: 'pilot_marcus_kane',
    name: 'Marcus Kane',
    title: 'Ironhide Commander',
    category: 'PILOT',
    rarity: 'EPIC',
    starRating: 3,
    description: 'Dreadnought veteran focused on defensive barrier grid management.',
    lore: 'Commanded planetary defense garrisons against alien insurgencies.',
    artworkColor: '#3b82f6',
    glowColor: '#60a5fa',
    stats: { shieldBonus: 1, attackBonus: 10 },
    perkName: 'Ironhide Defense',
    perkDescription: '+1 Starting Shield Stack and +10% Attack Damage.',
  },

  pilot_dr_aris: {
    id: 'pilot_dr_aris',
    name: 'Dr. Aris Thorne',
    title: 'Quantum Physicist',
    category: 'PILOT',
    rarity: 'EPIC',
    starRating: 3,
    description: 'Specializes in homing missile tracking logic and payload enhancement.',
    lore: 'Designed the guided missile target-seeking guidance algorithms.',
    artworkColor: '#06b6d4',
    glowColor: '#22d3ee',
    stats: { absorbEnergyBonus: 2, chainDurationBonus: 1.0 },
    perkName: 'Guided Resonance',
    perkDescription: 'Increases Homing Energy absorption yield.',
  },

  hull_obsidian_spectre: {
    id: 'hull_obsidian_spectre',
    name: 'Obsidian Spectre Frame',
    title: 'Carbon Stealth Interceptor',
    category: 'HULL',
    rarity: 'EPIC',
    starRating: 3,
    description: 'Stealth geometry frame engineered for agility.',
    lore: 'Carbon weave composites absorb radar detection waves.',
    artworkColor: '#64748b',
    glowColor: '#94a3b8',
    stats: { speedBonus: 15, hitboxScale: 0.88 },
    perkName: 'Stealth Weave',
    perkDescription: '+15% Speed and reduced core collision hitbox.',
  },

  weapon_heavy_artillery: {
    id: 'weapon_heavy_artillery',
    name: 'Heavy Twin Cannon',
    title: 'Dual Kinetic Blaster',
    category: 'WEAPON',
    rarity: 'EPIC',
    starRating: 3,
    description: 'Fires heavy dual plasma slugs.',
    lore: 'Reliable military ordnance tested in planetary sieges.',
    artworkColor: '#f97316',
    glowColor: '#fb923c',
    stats: { attackBonus: 16 },
    perkName: 'Twin Kinetic Pulse',
    perkDescription: '+16% Primary Cannon Damage.',
  },

  wing_aegis_spheres: {
    id: 'wing_aegis_spheres',
    name: 'Aegis Orbital Pods',
    title: 'Shielding Orbital Nodes',
    category: 'WING',
    rarity: 'EPIC',
    starRating: 3,
    description: 'Rotating armored rings with defense lasers.',
    lore: 'Protects the ship flank during intense firefights.',
    artworkColor: '#38bdf8',
    glowColor: '#7dd3fc',
    stats: { shieldBonus: 1, attackBonus: 8 },
    perkName: 'Aegis Orbit',
    perkDescription: '+1 Shield Barrier and +8% Attack Power.',
  },

  engine_ion_thrusters: {
    id: 'engine_ion_thrusters',
    name: 'Ion Thruster Array',
    title: 'Vector Jet System',
    category: 'ENGINE',
    rarity: 'EPIC',
    starRating: 3,
    description: 'Quad vector nozzles for rapid positioning.',
    lore: 'Standard upgrade for interceptor squadrons.',
    artworkColor: '#a855f7',
    glowColor: '#c084fc',
    stats: { speedBonus: 14, laserChargeBonus: 10 },
    perkName: 'Vector Surge',
    perkDescription: '+14% Movement Speed and +10% Laser Charge Rate.',
  },

  // ------------------------------------------
  // RARE (2-STAR) ITEMS
  // ------------------------------------------
  pilot_ren_kai: {
    id: 'pilot_ren_kai',
    name: 'Ren Kai',
    title: 'Nebula Scout',
    category: 'PILOT',
    rarity: 'RARE',
    starRating: 2,
    description: 'Nimble scout pilot with keen sector navigation skills.',
    lore: 'Patrols asteroid fields for pirate activity.',
    artworkColor: '#38bdf8',
    glowColor: '#7dd3fc',
    stats: { speedBonus: 8, attackBonus: 6 },
    perkName: 'Scout Agility',
    perkDescription: '+8% Speed and +6% Damage.',
  },

  hull_nebula_wing: {
    id: 'hull_nebula_wing',
    name: 'Nebula Aero Frame',
    title: 'Lightweight Interceptor Chassis',
    category: 'HULL',
    rarity: 'RARE',
    starRating: 2,
    description: 'Lightweight alloy chassis for patrol missions.',
    lore: 'Mass-produced fleet fighter hull.',
    artworkColor: '#38bdf8',
    glowColor: '#7dd3fc',
    stats: { speedBonus: 10 },
    perkName: 'Light Aero Frame',
    perkDescription: '+10% Flight Movement Speed.',
  },

  weapon_dual_laser: {
    id: 'weapon_dual_laser',
    name: 'Dual Pulse Blaster',
    title: 'Standard Energy Cannon',
    category: 'WEAPON',
    rarity: 'RARE',
    starRating: 2,
    description: 'Twin plasma bolt emitters.',
    lore: 'Standard sidearm weapon system.',
    artworkColor: '#ef4444',
    glowColor: '#f87171',
    stats: { attackBonus: 10 },
    perkName: 'Dual Pulse',
    perkDescription: '+10% Primary Cannon Damage.',
  },

  wing_scout_pods: {
    id: 'wing_scout_pods',
    name: 'Scout Drone Pods',
    title: 'Auxiliary Firing Drones',
    category: 'WING',
    rarity: 'RARE',
    starRating: 2,
    description: 'Twin automated support drones.',
    lore: 'Provides cover fire in asteroid belts.',
    artworkColor: '#10b981',
    glowColor: '#34d399',
    stats: { attackBonus: 8 },
    perkName: 'Covering Fire',
    perkDescription: '+8% Drone Attack Power.',
  },

  engine_turbo_drive: {
    id: 'engine_turbo_drive',
    name: 'Turbo Combustion Engine',
    title: 'Standard Thruster Module',
    category: 'ENGINE',
    rarity: 'RARE',
    starRating: 2,
    description: 'Reliable thermal combustion engine.',
    lore: 'Found in standard civilian and defense craft.',
    artworkColor: '#f59e0b',
    glowColor: '#fbbf24',
    stats: { speedBonus: 10 },
    perkName: 'Thermal Thrust',
    perkDescription: '+10% Movement Speed.',
  },

  // ------------------------------------------
  // COMMON (1-STAR) ITEMS
  // ------------------------------------------
  pilot_cadet_leo: {
    id: 'pilot_cadet_leo',
    name: 'Cadet Leo',
    title: 'Academy Trainee',
    category: 'PILOT',
    rarity: 'COMMON',
    starRating: 1,
    description: 'Rookie pilot freshly graduated from the flight academy.',
    lore: 'Eager to prove his worth in battle.',
    artworkColor: '#94a3b8',
    glowColor: '#cbd5e1',
    stats: { attackBonus: 4, speedBonus: 4 },
    perkName: 'Rookie Spirit',
    perkDescription: '+4% Attack Damage and +4% Speed.',
  },

  hull_spartan_scout: {
    id: 'hull_spartan_scout',
    name: 'Spartan Scout Hull',
    title: 'Standard Cadet Chassis',
    category: 'HULL',
    rarity: 'COMMON',
    starRating: 1,
    description: 'Basic trainer ship chassis.',
    lore: 'Used in starfighter academies.',
    artworkColor: '#94a3b8',
    glowColor: '#cbd5e1',
    stats: { speedBonus: 5 },
    perkName: 'Basic Frame',
    perkDescription: '+5% Speed.',
  },

  weapon_standard_ion: {
    id: 'weapon_standard_ion',
    name: 'Standard Ion Blaster',
    title: 'Cadet Sidearm Cannon',
    category: 'WEAPON',
    rarity: 'COMMON',
    starRating: 1,
    description: 'Standard issue ion laser.',
    lore: 'Baseline military blaster.',
    artworkColor: '#94a3b8',
    glowColor: '#cbd5e1',
    stats: { attackBonus: 5 },
    perkName: 'Ion Shot',
    perkDescription: '+5% Cannon Damage.',
  },

  wing_basic_pincers: {
    id: 'wing_basic_pincers',
    name: 'Basic Aero Pincers',
    title: 'Standard Wing Drone',
    category: 'WING',
    rarity: 'COMMON',
    starRating: 1,
    description: 'Simple wingman drones.',
    lore: 'Basic training drones.',
    artworkColor: '#94a3b8',
    glowColor: '#cbd5e1',
    stats: { attackBonus: 4 },
    perkName: 'Basic Wing',
    perkDescription: '+4% Drone Power.',
  },

  engine_stock_core: {
    id: 'engine_stock_core',
    name: 'Stock Thermal Core',
    title: 'Factory Standard Engine',
    category: 'ENGINE',
    rarity: 'COMMON',
    starRating: 1,
    description: 'Standard engine core.',
    lore: 'Factory default propulsion unit.',
    artworkColor: '#94a3b8',
    glowColor: '#cbd5e1',
    stats: { speedBonus: 5 },
    perkName: 'Standard Impulse',
    perkDescription: '+5% Speed.',
  },
};

// ==========================================
// GACHA BANNERS CONFIGURATION
// ==========================================

export const GACHA_BANNERS: Record<BannerId, GachaBanner> = {
  singularity_rateup: {
    id: 'singularity_rateup',
    name: 'LIMITED WARP: ARCHON SINGULARITY',
    subtitle: 'RATE-UP EVENT // MYTHIC PILOT & WEAPON',
    featuredItemId: 'pilot_saria_vane',
    featuredItemName: 'High Archon Saria Vane (5★)',
    featuredItemCategory: 'PILOT',
    description:
      'Increased probability to summon Mythic Archon Pilot Saria Vane & Mythic Singularity Ray Cannon!',
    bannerColor: '#f43f5e',
    bgGradient: 'from-rose-950 via-slate-900 to-slate-950',
    costCrystals1x: 160,
    costCrystals10x: 1600,
  },
  aetheria_standard: {
    id: 'aetheria_standard',
    name: 'AETHERIA HORIZON WARP',
    subtitle: 'STANDARD FLEET BANNER // ALL PARTS & PILOTS',
    featuredItemId: 'hull_valkyrie_sovereign',
    featuredItemName: 'Aegis Valkyrie Sovereign (5★)',
    featuredItemCategory: 'HULL',
    description: 'Standard fleet recruitment portal containing all chassis, pilots, cannons, and engines.',
    bannerColor: '#38bdf8',
    bgGradient: 'from-sky-950 via-slate-900 to-slate-950',
    costCrystals1x: 160,
    costCrystals10x: 1600,
  },
  ordnance_forge: {
    id: 'ordnance_forge',
    name: 'ORDNANCE FORGE: WEAPONS & WINGS',
    subtitle: 'EQUIPMENT FOCUS BANNER // HYPER WEAPONRY',
    featuredItemId: 'weapon_singularity_ray',
    featuredItemName: 'Singularity Ray Emitter (5★)',
    featuredItemCategory: 'WEAPON',
    description: 'Specialized weapon forge banner with boosted rates for 4★ and 5★ weapons and drone wing pods.',
    bannerColor: '#c084fc',
    bgGradient: 'from-purple-950 via-slate-900 to-slate-950',
    costCrystals1x: 160,
    costCrystals10x: 1600,
  },
};

// Scrap Shop Items for Direct Exchange
export const SCRAP_SHOP_ITEMS = [
  { itemId: 'pilot_saria_vane', scrapCost: 5000 },
  { itemId: 'weapon_singularity_ray', scrapCost: 5000 },
  { itemId: 'hull_valkyrie_sovereign', scrapCost: 5000 },
  { itemId: 'wing_quantum_pincers', scrapCost: 5000 },
  { itemId: 'engine_warp_singularity', scrapCost: 5000 },
  { itemId: 'pilot_kaelen_ace', scrapCost: 1800 },
  { itemId: 'hull_solaris_mirage', scrapCost: 1800 },
  { itemId: 'weapon_tachyon_vulcan', scrapCost: 1800 },
];

// ==========================================
// GACHA MANAGER CLASS (CORE GAME ENGINE LOGIC)
// ==========================================

export class GachaManager {
  public state: GachaState;

  constructor() {
    this.state = this.getInitialState();
    this.loadState();
  }

  private getInitialState(): GachaState {
    return {
      starCrystals: 5000, // Starter gift crystals
      warpBeacons: 10, // 10 Starter warp tickets
      alloyScrap: 350, // Starter scrap
      pityCount4Star: 0,
      pityCount5Star: 0,
      totalPulls: 0,
      inventory: {
        // Default unlocked starter items
        pilot_cadet_leo: { id: 'pilot_cadet_leo', starLevel: 1, duplicatesCount: 0, dateAcquired: new Date().toISOString() },
        hull_spartan_scout: { id: 'hull_spartan_scout', starLevel: 1, duplicatesCount: 0, dateAcquired: new Date().toISOString() },
        weapon_standard_ion: { id: 'weapon_standard_ion', starLevel: 1, duplicatesCount: 0, dateAcquired: new Date().toISOString() },
        wing_basic_pincers: { id: 'wing_basic_pincers', starLevel: 1, duplicatesCount: 0, dateAcquired: new Date().toISOString() },
        engine_stock_core: { id: 'engine_stock_core', starLevel: 1, duplicatesCount: 0, dateAcquired: new Date().toISOString() },
      },
      equipped: {
        pilotId: 'pilot_cadet_leo',
        hullId: 'hull_spartan_scout',
        weaponId: 'weapon_standard_ion',
        wingId: 'wing_basic_pincers',
        engineId: 'engine_stock_core',
      },
    };
  }

  public loadState() {
    try {
      const saved = localStorage.getItem('bulleth3ll_gacha_state') || localStorage.getItem('ikaruga_gacha_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.state = {
          ...this.getInitialState(),
          ...parsed,
          inventory: { ...this.getInitialState().inventory, ...(parsed.inventory || {}) },
          equipped: { ...this.getInitialState().equipped, ...(parsed.equipped || {}) },
        };
      }
    } catch (e) {
      console.warn('Failed to load gacha state:', e);
    }
  }

  public saveState() {
    try {
      localStorage.setItem('bulleth3ll_gacha_state', JSON.stringify(this.state));
    } catch (e) {
      console.warn('Failed to save gacha state:', e);
    }
  }

  // Add Crystals earned during gameplay
  public addStarCrystals(amount: number) {
    if (amount <= 0) return;
    this.state.starCrystals += Math.floor(amount);
    this.saveState();
  }

  // Calculate combined loadout stats from equipped parts
  public getEquippedStats(): PartStats {
    const combined: PartStats = {
      attackBonus: 0,
      speedBonus: 0,
      shieldBonus: 0,
      laserChargeBonus: 0,
      critChance: 0,
      critDamage: 0,
      hitboxScale: 1.0,
      absorbEnergyBonus: 0,
      chainDurationBonus: 0,
    };

    const categories: Array<keyof typeof this.state.equipped> = [
      'pilotId',
      'hullId',
      'weaponId',
      'wingId',
      'engineId',
    ];

    categories.forEach((catKey) => {
      const itemId = this.state.equipped[catKey];
      if (itemId && GACHA_ITEMS[itemId]) {
        const def = GACHA_ITEMS[itemId];
        const inv = this.state.inventory[itemId];
        const starMult = inv ? 1 + (inv.starLevel - 1) * 0.15 : 1.0; // +15% stat per star rank ascension

        if (def.stats.attackBonus) combined.attackBonus! += def.stats.attackBonus * starMult;
        if (def.stats.speedBonus) combined.speedBonus! += def.stats.speedBonus * starMult;
        if (def.stats.shieldBonus) combined.shieldBonus! += def.stats.shieldBonus;
        if (def.stats.laserChargeBonus) combined.laserChargeBonus! += def.stats.laserChargeBonus * starMult;
        if (def.stats.critChance) combined.critChance! += def.stats.critChance * starMult;
        if (def.stats.critDamage) combined.critDamage! += def.stats.critDamage * starMult;
        if (def.stats.hitboxScale) combined.hitboxScale! *= def.stats.hitboxScale;
        if (def.stats.absorbEnergyBonus) combined.absorbEnergyBonus! += def.stats.absorbEnergyBonus;
        if (def.stats.chainDurationBonus) combined.chainDurationBonus! += def.stats.chainDurationBonus;
      }
    });

    return combined;
  }

  // Calculate active Synergy Protocols based on equipped loadout
  public getEquippedSynergies(): SynergyProtocol[] {
    const counts: Record<SynergyTag, number> = {
      PLASMA: 0,
      QUANTUM: 0,
      KINETIC: 0,
      VOID: 0,
      SOLAR: 0,
    };

    const categories: Array<keyof typeof this.state.equipped> = [
      'pilotId',
      'hullId',
      'weaponId',
      'wingId',
      'engineId',
    ];

    categories.forEach((catKey) => {
      const itemId = this.state.equipped[catKey];
      if (itemId && GACHA_ITEMS[itemId]) {
        const tag = GACHA_ITEMS[itemId].synergyTag || 'PLASMA';
        counts[tag] = (counts[tag] || 0) + 1;
      }
    });

    const protocols: SynergyProtocol[] = [
      {
        id: 'plasma_cascade',
        name: 'Dual-Plasma Core Cascade',
        tag: 'PLASMA',
        countRequired: 2,
        description: 'Hyper Laser charge rate +30%. Laser pulses trigger superheated plasma splash explosions.',
        active: counts.PLASMA >= 2,
        statBonusText: '+30% Laser Charge & Explosive Laser Discharge',
        iconColor: '#00d1ff',
      },
      {
        id: 'quantum_shift',
        name: 'Quantum Reality Phase Shift',
        tag: 'QUANTUM',
        countRequired: 2,
        description: 'Toggling polarity grants 0.5s phased invulnerability and unleashes a localized time-dilation wave.',
        active: counts.QUANTUM >= 2,
        statBonusText: 'Phased Invulnerability & Time Slow Wave',
        iconColor: '#38bdf8',
      },
      {
        id: 'kinetic_aegis',
        name: 'Titan Kinetic Aegis Protocol',
        tag: 'KINETIC',
        countRequired: 2,
        description: 'Starting Shield +1. When shield barrier breaks, triggers a kinetic EMP blast clearing surrounding bullets.',
        active: counts.KINETIC >= 2,
        statBonusText: '+1 Shield Cap & Defensive Kinetic EMP Wave',
        iconColor: '#facc15',
      },
      {
        id: 'void_singularity',
        name: 'Void Graviton Singularity Well',
        tag: 'VOID',
        countRequired: 2,
        description: 'Bullet absorption creates micro gravity wells pulling nearby crystals and dealing damage over time.',
        active: counts.VOID >= 2,
        statBonusText: 'Gravity Crystal Vacuum & Singularity Aura',
        iconColor: '#a855f7',
      },
      {
        id: 'solar_supernova',
        name: 'Coronal Solar Supernova',
        tag: 'SOLAR',
        countRequired: 2,
        description: 'Homing discharge launches scorching solar prominence rings that ignite targets with burning damage.',
        active: counts.SOLAR >= 2,
        statBonusText: 'Scorching Prominence Rings & Flame Burn',
        iconColor: '#f59e0b',
      },
    ];

    return protocols;
  }

  // Equip an item into active loadout
  public equipItem(itemId: string) {
    const item = GACHA_ITEMS[itemId];
    if (!item) return;

    if (item.category === 'PILOT') this.state.equipped.pilotId = itemId;
    else if (item.category === 'HULL') this.state.equipped.hullId = itemId;
    else if (item.category === 'WEAPON') this.state.equipped.weaponId = itemId;
    else if (item.category === 'WING') this.state.equipped.wingId = itemId;
    else if (item.category === 'ENGINE') this.state.equipped.engineId = itemId;

    this.saveState();
  }

  // Ascend item star level using duplicates or scrap
  public ascendItem(itemId: string): boolean {
    const inv = this.state.inventory[itemId];
    if (!inv || inv.starLevel >= 5) return false;

    const costScrap = inv.starLevel * 300;
    if (this.state.alloyScrap >= costScrap) {
      this.state.alloyScrap -= costScrap;
      inv.starLevel += 1;
      this.saveState();
      return true;
    }
    return false;
  }

  // Buy item directly from Scrap Exchange Shop
  public buyFromShop(itemId: string, scrapCost: number): boolean {
    if (this.state.alloyScrap < scrapCost) return false;

    const item = GACHA_ITEMS[itemId];
    if (!item) return false;

    this.state.alloyScrap -= scrapCost;

    if (this.state.inventory[itemId]) {
      this.state.inventory[itemId].duplicatesCount += 1;
    } else {
      this.state.inventory[itemId] = {
        id: itemId,
        starLevel: 1,
        duplicatesCount: 0,
        dateAcquired: new Date().toISOString(),
      };
    }

    this.saveState();
    return true;
  }

  // Execute single pull using INDUSTRY-STANDARD GACHA FORMULAS & PITY COUNTERS
  public pullSingle(bannerId: BannerId): GachaPullResult | null {
    const banner = GACHA_BANNERS[bannerId];
    if (!banner) return null;

    // Check currency/beacons
    if (this.state.warpBeacons > 0) {
      this.state.warpBeacons -= 1;
    } else if (this.state.starCrystals >= banner.costCrystals1x) {
      this.state.starCrystals -= banner.costCrystals1x;
    } else {
      return null; // Not enough currency
    }

    this.state.pityCount4Star += 1;
    this.state.pityCount5Star += 1;
    this.state.totalPulls += 1;

    // Calculate Rarity Odds with Soft & Hard Pity Formulas
    // Base 5-Star: 4.0%
    // Soft pity starts at 50 pulls: +5% per pull up to 100% at pull 70!
    let rate5Star = 0.04;
    if (this.state.pityCount5Star >= 50) {
      rate5Star += (this.state.pityCount5Star - 50) * 0.05;
    }

    // 4-Star Base: 15% (or 100% at 10-pull hard pity)
    let rate4Star = 0.15;
    if (this.state.pityCount4Star >= 10) {
      rate4Star = 1.0;
    }

    const roll = Math.random();
    let selectedRarity: ItemRarity = 'COMMON';

    if (roll < rate5Star || this.state.pityCount5Star >= 70) {
      selectedRarity = 'MYTHIC'; // 5-Star
      this.state.pityCount5Star = 0;
      this.state.pityCount4Star = 0;
    } else if (roll < rate5Star + rate4Star || this.state.pityCount4Star >= 10) {
      selectedRarity = roll < rate5Star + 0.05 ? 'LEGENDARY' : 'EPIC'; // 4-Star
      this.state.pityCount4Star = 0;
    } else if (roll < 0.55) {
      selectedRarity = 'RARE'; // 2-Star / 3-Star
    } else {
      selectedRarity = 'COMMON';
    }

    // Filter candidate items matching rarity
    let candidates = Object.values(GACHA_ITEMS).filter((i) => i.rarity === selectedRarity);

    // If Banner rate-up matches rarity, 50% chance to select featured banner item
    if (banner.featuredItemId && GACHA_ITEMS[banner.featuredItemId]) {
      const feat = GACHA_ITEMS[banner.featuredItemId];
      if (feat.rarity === selectedRarity && Math.random() < 0.5) {
        candidates = [feat];
      }
    }

    if (candidates.length === 0) {
      candidates = Object.values(GACHA_ITEMS);
    }

    const item = candidates[Math.floor(Math.random() * candidates.length)];

    // Process Acquisition or Duplicate Scrap Conversion
    const isNew = !this.state.inventory[item.id];
    let scrapEarned = 0;

    if (isNew) {
      this.state.inventory[item.id] = {
        id: item.id,
        starLevel: 1,
        duplicatesCount: 0,
        dateAcquired: new Date().toISOString(),
      };
    } else {
      this.state.inventory[item.id].duplicatesCount += 1;
      // Duplicate conversion formula
      const scrapValues: Record<ItemRarity, number> = {
        COMMON: 50,
        RARE: 120,
        EPIC: 300,
        LEGENDARY: 1000,
        MYTHIC: 3000,
      };
      scrapEarned = scrapValues[item.rarity] || 50;
      this.state.alloyScrap += scrapEarned;
    }

    this.saveState();

    return {
      item,
      isNew,
      duplicateScrapEarned: scrapEarned,
      newStarLevel: this.state.inventory[item.id].starLevel,
    };
  }

  // Execute 10x Pull Batch
  public pullTen(bannerId: BannerId): GachaPullResult[] | null {
    const banner = GACHA_BANNERS[bannerId];
    if (!banner) return null;

    // Check cost for 10x
    const requiredCrystals = banner.costCrystals10x;
    if (this.state.warpBeacons >= 10) {
      // Use 10 tickets
    } else if (this.state.starCrystals >= requiredCrystals) {
      // Use crystals
    } else {
      return null; // Not enough currency
    }

    const results: GachaPullResult[] = [];
    for (let i = 0; i < 10; i++) {
      const res = this.pullSingle(bannerId);
      if (res) results.push(res);
    }

    return results;
  }
}

// Global Singleton Instance
export const gachaEngine = new GachaManager();
