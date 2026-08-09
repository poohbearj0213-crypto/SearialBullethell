/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Polarity {
  BLUE = 'BLUE',
  RED = 'RED',
  PURPLE = 'PURPLE',
  WHITE = 'BLUE',
  BLACK = 'RED',
}

export type ShipChassisId = 'valkyrie' | 'solaris' | 'titan' | 'obsidian' | 'aetheria' | 'hyperion';
export type DroneDesignId = 'pincers' | 'spheres' | 'scythes' | 'turrets' | 'chrono_spheres' | 'singularity_relays';
export type PilotAvatarId = 'cyber_ace' | 'astral_vanguard' | 'titan_sentinel' | 'nova_phantom';
export type PilotTraitId = 'overclock' | 'shield_spec' | 'flux_core' | 'precision_focus';
export type DecalPatternId = 'apex_stripe' | 'hex_mesh' | 'cyber_matrix' | 'racing_stripes';
export type EngineTailId = 'twin_plasma' | 'hyper_tri' | 'photon_ring' | 'singularity';

export type SynergyTag = 'PLASMA' | 'QUANTUM' | 'KINETIC' | 'VOID' | 'SOLAR';

export interface SynergyProtocol {
  id: string;
  name: string;
  tag: SynergyTag;
  countRequired: number;
  description: string;
  active: boolean;
  statBonusText: string;
  iconColor: string;
}

export interface PilotProfile {
  pilotName: string;
  callsign: string;
  avatarId: PilotAvatarId;
  traitId: PilotTraitId;
}

export interface ShipCustomization {
  chassisId: ShipChassisId;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  decalPattern: DecalPatternId;
  droneDesign: DroneDesignId;
  engineTailType: EngineTailId;
}

export interface CustomizationState {
  pilot: PilotProfile;
  ship: ShipCustomization;
}

export enum GameState {
  TITLE = 'TITLE',
  TUTORIAL = 'TUTORIAL',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  STAGE_CLEAR = 'STAGE_CLEAR',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY',
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface Wingman {
  id: 'left' | 'right' | 'left_outer' | 'right_outer';
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeOffsetX: number;
  homeOffsetY: number;
  targetX: number;
  targetY: number;
  aimAngle: number;
  targetEnemyId: number | null;
  fireCooldown: number;
  bobTimer: number;
  firingFlash: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number; // Visual size
  hitboxRadius: number; // Tiny collision core (e.g. 3px)
  grazeRadius: number; // Graze radius (e.g. 24px)
  polarity: Polarity;
  speed: number;
  focusSpeed: number;
  isFocused: boolean;
  lives: number;
  invulnerableTimer: number;
  fireCooldown: number;
  homingEnergy: number; // 0 to 12
  laserEnergy: number; // 0 to 100
  maxLaserEnergy: number; // 100
  laserPulseTimer: number; // 0 when inactive, > 0 when laser pulse active
  laserBeamWidth: number; // width of pulse laser beam in px
  flipPulseTimer: number; // Visual ripple effect on switch
  powerLevel: number; // 1 to 5 (Bullet count/spread)
  fireSpeedLevel: number; // 1 to 5 (Rapid fire speed)
  weaponType: 'STANDARD' | 'LASER' | 'MISSILE' | 'WAVE';
  shield: number; // Shield barrier stacks (0-2)
  comboCount: number; // Consecutive kills without timeout
  maxCombo: number; // Highest combo achieved in run
  comboTimer: number; // Countdown ticks before combo decay (0-180)
  comboMaxTimer: number; // Max timer value (180 = ~3sec)
  comboMultiplier: number; // Score multiplier derived from combo (e.g. 1.0x to 10.0x)
  comboDamageMult: number; // Damage stat boost derived from combo (e.g. 1.0x to 3.0x)
  
  // VECTOR REACTOR & DAMAGE PHYSICAL STATE
  hullIntegrity: number; // 0 to 100%
  thermalLoad: number; // 0 to 100% reactor heat dissipation
  reactorCoreAngle: number; // spinning vector reactor ring angle
  activeSynergies: SynergyProtocol[];

  // TECH UPGRADES & SIGNATURE ABILITIES
  phaseShiftPulseTimer?: number; // active invincibility & bullet absorption timer
  phaseShiftCooldown?: number; // cooldown ticks
  gravityWellActive?: boolean; // deployable graviton vortex
  gravityWellX?: number;
  gravityWellY?: number;
  gravityWellTimer?: number;
  gravityWellCooldown?: number;
  overchargeTimer?: number; // hyper-piercing projectile obliteration state
  techUpgrades?: string[]; // persistent unlocked tech upgrade IDs
}

export type PowerUpType = 'POWER' | 'SPEED' | 'LASER' | 'MISSILE' | 'WAVE' | 'DRONE' | 'SHIELD' | 'ENERGY';

export interface PowerUpItem {
  id: number;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: PowerUpType;
  polarity?: Polarity;
  radius: number;
  rotation: number;
  floatPhase: number;
}

export interface Bullet {
  id: number;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  polarity: Polarity;
  isPlayer: boolean;
  damage: number;
  color?: string;
  shape?: 'circle' | 'needle' | 'orb' | 'star' | 'laser' | 'missile' | 'wave';
  angle?: number;
  speed?: number;
  accel?: number;
  accelCurve?: 'linear' | 'easeIn' | 'easeOut' | 'sine' | 'decelThenAccel' | 'exponential';
  minSpeed?: number;
  maxSpeed?: number;
  angularVel?: number;
  orbitalRadius?: number;
  orbitalAngle?: number;
  orbitalSpeed?: number;
  orbitalCenterX?: number;
  orbitalCenterY?: number;
  orbitalParentEnemyId?: number;
  subEmitterTimer?: number;
  subEmitterInterval?: number;
  subEmitterTriggerTime?: number;
  subEmitterConfig?: any;
  lifeTimer?: number;
  grazed?: boolean;
  piercing?: boolean;
  pierceCount?: number;
  isHomingMissile?: boolean;
  targetEnemyId?: number | null;
}

export type CurveType = 'linear' | 'easeIn' | 'easeOut' | 'sine' | 'decelThenAccel' | 'exponential';
export type PolarityOption = Polarity | 'WHITE' | 'BLACK' | 'ALTERNATE' | 'OPPOSITE' | 'SAME' | 'RANDOM';

export interface BulletConfig {
  shape?: 'circle' | 'needle' | 'orb' | 'star' | 'laser' | 'missile' | 'wave';
  radius?: number;
  speed?: number;
  accel?: number;
  accelCurve?: CurveType;
  minSpeed?: number;
  maxSpeed?: number;
  angularVel?: number;
  polarity?: PolarityOption;
  damage?: number;
  color?: string;
  orbitalRadius?: number;
  orbitalSpeed?: number;
  orbitalAngle?: number;
  subEmitter?: {
    triggerTime?: number;
    interval?: number;
    count?: number;
    speed?: number;
    polarity?: PolarityOption;
    shape?: 'circle' | 'needle' | 'orb' | 'star';
    radius?: number;
  };
}

export interface EmitterConfig {
  id?: string;
  type?: 'point' | 'ring' | 'spiral' | 'flower' | 'cone' | 'line' | 'orbital';
  offsetX?: number;
  offsetY?: number;
  orbitalRadius?: number;
  orbitalSpeed?: number;
  orbitalAngle?: number;
  count?: number;
  speed?: number;
  spreadAngle?: number;
  startAngle?: number;
  angleStep?: number;
  angularVel?: number;
  interval?: number;
  delay?: number;
  duration?: number;
  aimedAtPlayer?: boolean;
  bullet?: BulletConfig;
  children?: EmitterConfig[];
}

export interface TimedAction {
  tick: number;
  action: 'fire_emitter' | 'change_polarity' | 'set_speed' | 'spawn_nested' | 'set_angular_vel';
  emitterId?: string;
  emitterConfig?: EmitterConfig;
  polarity?: PolarityOption;
  params?: Record<string, any>;
}

export interface PatternDefinition {
  id: string;
  name: string;
  description?: string;
  loopFrames?: number;
  repeat?: boolean;
  emitters: EmitterConfig[];
  actions?: TimedAction[];
}

export interface HomingLaser {
  id: number;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetId: number | null;
  polarity: Polarity;
  damage: number;
  life: number;
  trail: Vector2D[];
}

export interface Particle {
  id: number;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  polarity?: Polarity;
  additive?: boolean;
}

export interface FloatingText {
  id: number;
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  scale: number;
}

export interface Enemy {
  id: number;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  polarity: Polarity;
  type: 'drone' | 'scout' | 'cruiser' | 'heavy' | 'phantom' | 'interceptor' | 'bomber' | 'dreadnought' | 'spectre' | 'midboss' | 'boss' | 'weaver' | 'warp_orb' | 'sentinel' | 'quantum_strider' | 'astral_drake' | 'hyper_beamer';
  shootTimer: number;
  shootCooldown: number;
  patternIndex: number;
  patternId?: string;
  patternRunner?: any;
  phase: number;
  maxPhases?: number;
  phaseHp?: number;
  phaseMaxHp?: number[];
  phaseTransitioning?: boolean;
  phaseTimer?: number;
  bossName?: string;
  bossTitle?: string;
  isEntering?: boolean;
  entranceTimer?: number;
  entranceMaxTimer?: number;
  scoreValue: number;
  hitFlashTimer: number;
  width: number;
  height: number;
  customData?: any;
  vulnerabilityTimer?: number;
  isVulnerableWindow?: boolean;
}

export interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  speed: number;
  alpha: number;
  baseAlpha: number;
  color: string;
  twinklePhase: number;
  hasFlare?: boolean;
}

export interface StageConfig {
  id: number;
  name: string;
  subtitle: string;
  duration: number; // total time or score trigger
  bossName: string;
  bgGradient: [string, string];
}

export interface GameStats {
  score: number;
  highScore: number;
  chain: number;
  maxChain: number;
  bulletsAbsorbed: number;
  grazeCount: number;
  enemiesDestroyed: number;
  stage: number;
  combo: number;
  maxCombo: number;
}

export interface HighScoreRecord {
  score: number;
  maxChain: number;
  stageReached: number;
  date: string;
  rank: 'S' | 'A' | 'B' | 'C';
}

// ==========================================
// GACHA & FLEET EQUIPMENT TYPES
// ==========================================

export type ItemRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
export type PartCategory = 'PILOT' | 'HULL' | 'WEAPON' | 'WING' | 'ENGINE';

export interface PartStats {
  attackBonus?: number; // % bonus attack damage
  speedBonus?: number; // % movement speed
  shieldBonus?: number; // + shielding stacks
  laserChargeBonus?: number; // % faster laser bar build
  critChance?: number; // % critical hit chance
  critDamage?: number; // % bonus critical damage
  hitboxScale?: number; // multiplier e.g. 0.85 = smaller core
  absorbEnergyBonus?: number; // bonus homing energy on bullet absorb
  chainDurationBonus?: number; // + seconds before combo decays
  synergyTag?: SynergyTag;
}

export interface GachaItemDefinition {
  id: string;
  name: string;
  title: string;
  category: PartCategory;
  rarity: ItemRarity;
  starRating: number; // 1 to 5
  description: string;
  lore: string;
  artworkColor: string;
  glowColor: string;
  stats: PartStats;
  perkName: string;
  perkDescription: string;
  synergyTag?: SynergyTag;
}

export interface EquippedLoadout {
  pilotId: string | null;
  hullId: string | null;
  weaponId: string | null;
  wingId: string | null;
  engineId: string | null;
}

export interface ItemInventoryRecord {
  id: string;
  starLevel: number; // 1 to 5 (ascension level)
  duplicatesCount: number; // number of duplicate copies drawn
  dateAcquired: string;
}

export interface GachaState {
  starCrystals: number; // In-game currency earned from playing
  warpBeacons: number; // Gacha tickets
  alloyScrap: number; // Scrap obtained from duplicate items or salvaging
  pityCount4Star: number; // Counter for guaranteed 4-Star (Epic) or higher
  pityCount5Star: number; // Counter for guaranteed 5-Star (Legendary/Mythic)
  totalPulls: number; // Lifetime pulls
  inventory: Record<string, ItemInventoryRecord>; // itemId -> inventory record
  equipped: EquippedLoadout;
}

export type BannerId = 'aetheria_standard' | 'singularity_rateup' | 'ordnance_forge';

export interface GachaBanner {
  id: BannerId;
  name: string;
  subtitle: string;
  featuredItemId: string; // Rate-up item
  featuredItemName: string;
  featuredItemCategory: PartCategory;
  description: string;
  bannerColor: string;
  bgGradient: string;
  costCrystals1x: number;
  costCrystals10x: number;
}

export interface GachaPullResult {
  item: GachaItemDefinition;
  isNew: boolean;
  duplicateScrapEarned: number;
  newStarLevel: number;
}

