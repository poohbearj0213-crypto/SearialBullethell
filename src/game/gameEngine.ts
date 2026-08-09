/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Player,
  Wingman,
  Polarity,
  GameState,
  Enemy,
  Star,
  GameStats,
  HighScoreRecord,
  Vector2D,
  PowerUpType,
  CustomizationState,
} from '../types';
import { ObjectPool } from './objectPool';
import { PatternGenerator } from './patterns';
import { PatternRegistry, PatternRunner, updatePatternBullets } from './patternSystem';
import { soundEngine } from '../audio/soundEngine';
import {
  RpgStats,
  DEFAULT_RPG_STATS,
  RpgUpgrade,
  generateRandomStageUpgrades,
} from './rpgUpgrades';
import { gachaEngine } from './gachaSystem';
import { gamepadEngine } from './gamepadEngine';
import { triggerHaptic } from './haptics';

export class GameEngine {
  public width = 600;
  public height = 800;

  public state: GameState = GameState.TITLE;
  public pool: ObjectPool = new ObjectPool();

  // RPG Upgrade Mechanics
  public rpgStats: RpgStats = { ...DEFAULT_RPG_STATS };
  public acquiredUpgrades: RpgUpgrade[] = [];
  public offeredUpgrades: RpgUpgrade[] = [];
  public selectedUpgradeId: string | null = null;

  public player: Player = {
    x: 300,
    y: 700,
    vx: 0,
    vy: 0,
    radius: 18,
    hitboxRadius: 3.5,
    grazeRadius: 26,
    polarity: Polarity.WHITE,
    speed: 6.5,
    focusSpeed: 2.8,
    isFocused: false,
    lives: 3,
    invulnerableTimer: 0,
    fireCooldown: 0,
    homingEnergy: 0,
    laserEnergy: 0,
    maxLaserEnergy: 100,
    laserPulseTimer: 0,
    laserBeamWidth: 56,
    flipPulseTimer: 0,
    powerLevel: 1,
    fireSpeedLevel: 1,
    weaponType: 'STANDARD',
    shield: 0,
    comboCount: 0,
    maxCombo: 0,
    comboTimer: 0,
    comboMaxTimer: 180,
    comboMultiplier: 1.0,
    comboDamageMult: 1.0,
    hullIntegrity: 100,
    thermalLoad: 20,
    reactorCoreAngle: 0,
    activeSynergies: [],
  };

  public stats: GameStats = {
    score: 0,
    highScore: 0,
    chain: 0,
    maxChain: 0,
    bulletsAbsorbed: 0,
    grazeCount: 0,
    enemiesDestroyed: 0,
    stage: 1,
    combo: 0,
    maxCombo: 0,
  };

  public enemies: Enemy[] = [];
  public wingmen: Wingman[] = [];
  public stars: Star[] = [];
  public keys: { [key: string]: boolean } = {};
  public isFiringOverride = false;

  private enemyIdCounter = 0;
  public gameTime = 0;
  private stageTimer = 0;
  private screenShake = 0;
  private chainGroupPolarity: Polarity | null = null;
  private chainGroupCount = 0;
  private absorbCounter = 0; // 10 absorbs = 1 homing energy pip
  private prevLaserEnergy = 0;

  public customization: CustomizationState = {
    pilot: {
      pilotName: 'Vance',
      callsign: 'PHOENIX-1',
      avatarId: 'cyber_ace',
      traitId: 'overclock',
    },
    ship: {
      chassisId: 'valkyrie',
      primaryColor: '#0f172a',
      secondaryColor: '#38bdf8',
      glowColor: '#38bdf8',
      decalPattern: 'apex_stripe',
      droneDesign: 'pincers',
      engineTailType: 'twin_plasma',
    },
  };

  public activeBoss: Enemy | null = null;
  public bossPhase = 1;
  public bossMaxHp = 1000;
  private stageClearDelayTimer = 0;
  private lastBossPosition: Vector2D | null = null;

  // Touch / Virtual Joystick support
  public touchMoveTarget: Vector2D | null = null;

  constructor() {
    this.initStars();
    this.initWingmen();
    this.loadHighScore();
    this.loadCustomization();
  }

  public loadCustomization() {
    try {
      const saved = localStorage.getItem('bulleth3ll_customization') || localStorage.getItem('ikaruga_customization');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.pilot && parsed.ship) {
          this.customization = {
            pilot: { ...this.customization.pilot, ...parsed.pilot },
            ship: { ...this.customization.ship, ...parsed.ship },
          };
        }
      }
    } catch (e) {
      console.warn('Failed to load customization:', e);
    }
  }

  public saveCustomization() {
    try {
      localStorage.setItem('bulleth3ll_customization', JSON.stringify(this.customization));
    } catch (e) {
      console.warn('Failed to save customization:', e);
    }
  }

  public addWingmanDrone() {
    const currentCount = this.wingmen.length;
    if (currentCount >= 4) return;

    const configs: Array<{ id: 'left' | 'right' | 'left_outer' | 'right_outer'; xOff: number; yOff: number }> = [
      { id: 'left', xOff: -36, yOff: -4 },
      { id: 'right', xOff: 36, yOff: -4 },
      { id: 'left_outer', xOff: -64, yOff: 12 },
      { id: 'right_outer', xOff: 64, yOff: 12 },
    ];

    const cfg = configs[currentCount];
    const px = this.player ? this.player.x : this.width / 2;
    const py = this.player ? this.player.y : this.height - 100;

    this.wingmen.push({
      id: cfg.id,
      x: px + cfg.xOff,
      y: py + cfg.yOff,
      vx: 0,
      vy: 0,
      homeOffsetX: cfg.xOff,
      homeOffsetY: cfg.yOff,
      targetX: px + cfg.xOff,
      targetY: py + cfg.yOff,
      aimAngle: -Math.PI / 2,
      targetEnemyId: null,
      fireCooldown: 0,
      bobTimer: (currentCount * Math.PI) / 2,
      firingFlash: 0,
    });
  }

  private initWingmen() {
    this.wingmen = [];
    const configs: Array<{ id: 'left' | 'right' | 'left_outer' | 'right_outer'; xOff: number; yOff: number }> = [
      { id: 'left', xOff: -36, yOff: -4 },
      { id: 'right', xOff: 36, yOff: -4 },
      { id: 'left_outer', xOff: -64, yOff: 12 },
      { id: 'right_outer', xOff: 64, yOff: 12 },
    ];

    const droneAddCount = this.acquiredUpgrades
      ? this.acquiredUpgrades.filter((u) => u.id === 'drone_squadron_add').length
      : 0;
    const totalCount = Math.min(4, 2 + droneAddCount);

    const px = this.player ? this.player.x : this.width / 2;
    const py = this.player ? this.player.y : this.height - 100;

    for (let i = 0; i < totalCount; i++) {
      const cfg = configs[i];
      this.wingmen.push({
        id: cfg.id,
        x: px + cfg.xOff,
        y: py + cfg.yOff,
        vx: 0,
        vy: 0,
        homeOffsetX: cfg.xOff,
        homeOffsetY: cfg.yOff,
        targetX: px + cfg.xOff,
        targetY: py + cfg.yOff,
        aimAngle: -Math.PI / 2,
        targetEnemyId: null,
        fireCooldown: 0,
        bobTimer: (i * Math.PI) / 2,
        firingFlash: 0,
      });
    }
  }

  private initStars() {
    this.stars = [];
    const colorsLayer1 = ['#94a3b8', '#64748b', '#a5b4fc', '#bae6fd'];
    const colorsLayer2 = ['#ffffff', '#38bdf8', '#c084fc', '#fef08a'];
    const colorsLayer3 = ['#e0f2fe', '#a855f7', '#38bdf8', '#f43f5e'];

    // Layer 1: Distant Stars (Z=1)
    for (let i = 0; i < 70; i++) {
      const baseAlpha = Math.random() * 0.5 + 0.2;
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        z: 1,
        size: Math.random() * 1.2 + 0.6,
        speed: Math.random() * 0.8 + 0.4,
        alpha: baseAlpha,
        baseAlpha: baseAlpha,
        color: colorsLayer1[Math.floor(Math.random() * colorsLayer1.length)],
        twinklePhase: Math.random() * Math.PI * 2,
        hasFlare: false,
      });
    }

    // Layer 2: Midground Stars & Binary Flares (Z=2)
    for (let i = 0; i < 45; i++) {
      const baseAlpha = Math.random() * 0.4 + 0.6;
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        z: 2,
        size: Math.random() * 2.0 + 1.5,
        speed: Math.random() * 1.8 + 1.2,
        alpha: baseAlpha,
        baseAlpha: baseAlpha,
        color: colorsLayer2[Math.floor(Math.random() * colorsLayer2.length)],
        twinklePhase: Math.random() * Math.PI * 2,
        hasFlare: Math.random() < 0.25,
      });
    }

    // Layer 3: Foreground Fast Cosmic Stardust Streaks (Z=3)
    for (let i = 0; i < 25; i++) {
      const baseAlpha = Math.random() * 0.4 + 0.5;
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        z: 3,
        size: Math.random() * 2.5 + 2.0,
        speed: Math.random() * 3.5 + 3.0,
        alpha: baseAlpha,
        baseAlpha: baseAlpha,
        color: colorsLayer3[Math.floor(Math.random() * colorsLayer3.length)],
        twinklePhase: Math.random() * Math.PI * 2,
        hasFlare: Math.random() < 0.4,
      });
    }
  }

  public loadHighScore() {
    try {
      const saved = localStorage.getItem('bulleth3ll_high_score') || localStorage.getItem('ikaruga_high_score');
      if (saved) {
        this.stats.highScore = parseInt(saved, 10) || 0;
      }
    } catch (e) {
      console.warn('localStorage read error:', e);
    }
  }

  public saveHighScore() {
    if (this.stats.score > this.stats.highScore) {
      this.stats.highScore = this.stats.score;
      try {
        localStorage.setItem('bulleth3ll_high_score', this.stats.highScore.toString());
      } catch (e) {
        console.warn('localStorage write error:', e);
      }
    }
  }

  public startNewGame() {
    this.state = GameState.PLAYING;
    this.rpgStats = { ...DEFAULT_RPG_STATS };
    this.acquiredUpgrades = [];
    this.offeredUpgrades = [];
    this.selectedUpgradeId = null;

    this.stats = {
      score: 0,
      highScore: this.stats.highScore,
      chain: 0,
      maxChain: 0,
      bulletsAbsorbed: 0,
      grazeCount: 0,
      enemiesDestroyed: 0,
      stage: 1,
      combo: 0,
      maxCombo: 0,
    };

    const chassis = this.customization.ship.chassisId;
    const trait = this.customization.pilot.traitId;

    let baseSpeed = 6.5;
    let focusSpeed = 2.8;
    let hitboxRadius = 3.5;
    let initialShield = 0;

    if (chassis === 'valkyrie') {
      baseSpeed = 6.8;
      focusSpeed = 2.9;
      hitboxRadius = 3.3;
    } else if (chassis === 'solaris') {
      baseSpeed = 6.6;
      focusSpeed = 2.8;
      hitboxRadius = 3.4;
    } else if (chassis === 'titan') {
      baseSpeed = 5.9;
      focusSpeed = 2.4;
      hitboxRadius = 4.0;
      initialShield = 1;
    } else if (chassis === 'obsidian') {
      baseSpeed = 7.4;
      focusSpeed = 3.2;
      hitboxRadius = 2.8;
    } else if (chassis === 'aetheria') {
      baseSpeed = 7.2;
      focusSpeed = 3.1;
      hitboxRadius = 2.9;
      initialShield = 1;
    } else if (chassis === 'hyperion') {
      baseSpeed = 6.4;
      focusSpeed = 2.7;
      hitboxRadius = 3.6;
    }

    if (trait === 'overclock') baseSpeed += 0.6;
    if (trait === 'shield_spec') initialShield = Math.min(2, initialShield + 1);
    if (trait === 'precision_focus') hitboxRadius = Math.max(2.0, hitboxRadius - 0.5);

    // Apply Gacha System Equipped Loadout Stats
    const gachaStats = gachaEngine.getEquippedStats();
    if (gachaStats.speedBonus) {
      baseSpeed *= 1 + gachaStats.speedBonus / 100;
      focusSpeed *= 1 + gachaStats.speedBonus / 100;
    }
    if (gachaStats.shieldBonus) initialShield += gachaStats.shieldBonus;
    if (gachaStats.hitboxScale) hitboxRadius *= gachaStats.hitboxScale;

    this.player = {
      x: this.width / 2,
      y: this.height - 100,
      vx: 0,
      vy: 0,
      radius: 18,
      hitboxRadius,
      grazeRadius: 26,
      polarity: Polarity.WHITE,
      speed: baseSpeed,
      focusSpeed,
      isFocused: false,
      lives: 5,
      invulnerableTimer: 90,
      fireCooldown: 0,
      homingEnergy: 0,
      laserEnergy: 0,
      maxLaserEnergy: 100,
      laserPulseTimer: 0,
      laserBeamWidth: 56,
      flipPulseTimer: 0,
      powerLevel: 1,
      fireSpeedLevel: 1,
      weaponType: 'STANDARD',
      shield: initialShield,
      comboCount: 0,
      maxCombo: 0,
      comboTimer: 0,
      comboMaxTimer: 180,
      comboMultiplier: 1.0,
      comboDamageMult: 1.0,
      hullIntegrity: 100,
      thermalLoad: 20,
      reactorCoreAngle: 0,
      activeSynergies: gachaEngine.getEquippedSynergies(),
    };

    this.initWingmen();
    this.pool.resetAll();
    this.enemies = [];
    this.gameTime = 0;
    this.stageTimer = 0;
    this.stageClearDelayTimer = 0;
    this.lastBossPosition = null;
    this.activeBoss = null;
    this.chainGroupPolarity = null;
    this.chainGroupCount = 0;
    this.absorbCounter = 0;

    soundEngine.startMusic(false);
  }

  // Laser Cannon Pulse Action
  public triggerLaserPulse() {
    if (this.state !== GameState.PLAYING) return;
    if (this.player.laserPulseTimer > 0) return; // already active

    if (this.player.laserEnergy < 25) {
      this.pool.spawnFloatingText(
        this.player.x,
        this.player.y - 25,
        'LASER CHARGING...',
        '#ef4444',
        0.9
      );
      return;
    }

    const energyUsed = this.player.laserEnergy;
    this.player.laserEnergy = 0;

    const duration = Math.floor(energyUsed * 1.1) + 20;
    this.player.laserPulseTimer = duration;

    this.screenShake = 18;
    soundEngine.playLaserPulse();
    gamepadEngine.playRumble('laser');

    this.pool.spawnFloatingText(
      this.player.x,
      this.player.y - 35,
      `LASER PULSE CANNON!`,
      this.player.polarity === Polarity.WHITE ? '#38bdf8' : '#fb7185',
      1.4
    );

    const beamColor = this.player.polarity === Polarity.WHITE ? '#38bdf8' : '#f43f5e';
    for (let i = 0; i < 30; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      this.pool.spawnParticle(
        this.player.x,
        this.player.y - 12,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        4,
        beamColor,
        0.06,
        true
      );
    }
  }

  // Polarity Swap Action
  public togglePolarity() {
    if (this.state !== GameState.PLAYING) return;
    this.player.polarity =
      this.player.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE;
    this.player.flipPulseTimer = 15;
    soundEngine.playPolaritySwitch(this.player.polarity);
    gamepadEngine.playRumble('polarity');
    triggerHaptic('polarity');

    // Shockwave particle burst
    const pulseColor = this.player.polarity === Polarity.WHITE ? '#38bdf8' : '#e11d48';
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      this.pool.spawnParticle(
        this.player.x,
        this.player.y,
        Math.cos(angle) * 5,
        Math.sin(angle) * 5,
        3,
        pulseColor,
        0.05,
        true
      );
    }
  }

  // Fire Homing Lasers Discharge
  public triggerHomingDischarge() {
    if (this.state !== GameState.PLAYING || this.player.homingEnergy <= 0) return;

    const count = this.player.homingEnergy;
    this.player.homingEnergy = 0;
    soundEngine.playHomingLaunch();
    gamepadEngine.playRumble('homing');

    // Find active targets
    const activeTargets = this.enemies.filter((e) => e.active);

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + ((i - (count - 1) / 2) * 0.3);
      const speed = 8;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;

      const target = activeTargets.length > 0 ? activeTargets[i % activeTargets.length] : null;
      this.pool.spawnHomingLaser(
        this.player.x,
        this.player.y - 10,
        vx,
        vy,
        this.player.polarity,
        target ? target.id : null,
        35
      );
    }

    this.pool.spawnFloatingText(
      this.player.x,
      this.player.y - 25,
      `HOMING x${count}!`,
      '#f59e0b',
      1.2
    );
  }

  // Phase-Shift Pulse Tech Upgrade Ability
  public triggerPhaseShiftPulse() {
    if (this.state !== GameState.PLAYING) return;
    if ((this.player.phaseShiftCooldown || 0) > 0) return;

    this.player.phaseShiftPulseTimer = 120; // 2 seconds active window
    this.player.phaseShiftCooldown = 300; // 5 seconds cooldown
    this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer, 120);

    soundEngine.playAbsorb(12);
    gamepadEngine.playRumble('absorb');

    this.pool.spawnFloatingText(
      this.player.x,
      this.player.y - 30,
      'PHASE-SHIFT PULSE ACTIVE!',
      '#38bdf8',
      1.4
    );

    // Expanding spatial distortion ring particles
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      this.pool.spawnParticle(
        this.player.x,
        this.player.y,
        Math.cos(angle) * 8,
        Math.sin(angle) * 8,
        4,
        '#38bdf8',
        0.05,
        true
      );
    }
  }

  // Gravity Well Deployable Singularity Tech Upgrade
  public triggerGravityWell() {
    if (this.state !== GameState.PLAYING) return;
    if ((this.player.gravityWellCooldown || 0) > 0) return;

    this.player.gravityWellActive = true;
    this.player.gravityWellTimer = 240; // 4 seconds active vortex
    this.player.gravityWellCooldown = 480; // 8 seconds cooldown
    this.player.gravityWellX = this.player.x;
    this.player.gravityWellY = Math.max(80, this.player.y - 140);

    soundEngine.playBossWarning();
    gamepadEngine.playRumble('boss_kill');

    this.pool.spawnFloatingText(
      this.player.gravityWellX,
      this.player.gravityWellY,
      'GRAVITY WELL SINGULARITY DEPLOYED!',
      '#a855f7',
      1.5
    );

    // Singularity vortex inward particle burst
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * 80 + 20;
      this.pool.spawnParticle(
        this.player.gravityWellX + Math.cos(angle) * dist,
        this.player.gravityWellY + Math.sin(angle) * dist,
        -Math.cos(angle) * 3,
        -Math.sin(angle) * 3,
        3.5,
        '#c084fc',
        0.05,
        true
      );
    }
  }

  public update(dt: number) {
    gamepadEngine.poll();

    // Always decay screen shake every frame regardless of game state
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - 1);
    }

    // Always update visual effects so particles, text, and stars fade out smoothly
    this.updateStars();
    this.updateParticles();
    this.updateFloatingTexts();

    // Menu start & pause controls via Gamepad
    if (
      this.state === GameState.TITLE ||
      this.state === GameState.GAME_OVER ||
      this.state === GameState.VICTORY
    ) {
      if (gamepadEngine.isPressedOnce('confirm') || gamepadEngine.isPressedOnce('fire')) {
        this.startNewGame();
        return;
      }
    }

    if (gamepadEngine.isPressedOnce('pause')) {
      if (this.state === GameState.PLAYING) {
        this.state = GameState.PAUSED;
      } else if (this.state === GameState.PAUSED) {
        this.state = GameState.PLAYING;
      }
    }

    if (this.state !== GameState.PLAYING) return;

    // Single-press action triggers during gameplay via Gamepad
    if (gamepadEngine.isPressedOnce('polarity')) {
      this.togglePolarity();
    }
    if (gamepadEngine.isPressedOnce('laser')) {
      this.triggerLaserPulse();
    }
    if (gamepadEngine.isPressedOnce('homing')) {
      this.triggerHomingDischarge();
    }

    this.gameTime++;
    this.stageTimer++;

    this.updatePlayer();
    this.updateWingmen();
    this.updatePlayerFire();
    this.updateLaserPulse();
    this.updateEnemies();
    this.updateBullets();
    this.updatePowerUps();
    this.updateHomingLasers();
    this.checkCollisions();
    this.manageStageTimeline();
  }

  private updateWingmen() {
    const activeEnemies = this.enemies.filter((e) => e.active);

    for (const w of this.wingmen) {
      w.bobTimer += 0.08;
      if (w.firingFlash > 0) w.firingFlash--;

      // 1. Calculate Base Home Position (tighter formation when focused)
      const currentHomeOffsetX = this.player.isFocused
        ? w.id === 'left'
          ? -22
          : 22
        : w.homeOffsetX;
      const currentHomeOffsetY = this.player.isFocused ? 2 : w.homeOffsetY;

      const homeX = this.player.x + currentHomeOffsetX;
      const homeY = this.player.y + currentHomeOffsetY + Math.sin(w.bobTimer) * 3;

      // 2. Enemy Locking & Selection
      let bestEnemy: Enemy | null = null;
      let bestDist = 480;

      for (const enemy of activeEnemies) {
        if (enemy.y > this.height - 40 || enemy.y < -50) continue;

        // Strict side preference check
        if (w.id === 'left' && enemy.x > this.player.x + 100) continue;
        if (w.id === 'right' && enemy.x < this.player.x - 100) continue;

        const dist = Math.hypot(enemy.x - w.x, enemy.y - w.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestEnemy = enemy;
        }
      }

      if (bestEnemy) {
        w.targetEnemyId = bestEnemy.id;

        // Calculate aiming angle
        const dx = bestEnemy.x - w.x;
        const dy = bestEnemy.y - w.y;
        const desiredAngle = Math.atan2(dy, dx);

        // Smooth aim angle transition
        let angleDiff = desiredAngle - w.aimAngle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        w.aimAngle += angleDiff * 0.22;

        // Local autonomous movement within side-restricted tether zone
        const desiredOffsetX = Math.max(-45, Math.min(45, (bestEnemy.x - this.player.x) * 0.35));
        const desiredOffsetY = Math.max(-28, Math.min(22, (bestEnemy.y - this.player.y) * 0.25));

        let autoTargetX = homeX + desiredOffsetX;
        let autoTargetY = homeY + desiredOffsetY;

        // STRICT SIDE CONSTRAINT:
        // Left wingman MUST remain strictly on the left side of the main ship
        if (w.id === 'left') {
          autoTargetX = Math.min(autoTargetX, this.player.x - 12);
          autoTargetX = Math.max(autoTargetX, this.player.x - 80);
        } else {
          // Right wingman MUST remain strictly on the right side of the main ship
          autoTargetX = Math.max(autoTargetX, this.player.x + 12);
          autoTargetX = Math.min(autoTargetX, this.player.x + 80);
        }

        // Vertical bounds
        autoTargetY = Math.max(this.player.y - 60, Math.min(this.height - 30, autoTargetY));

        w.targetX = autoTargetX;
        w.targetY = autoTargetY;
      } else {
        w.targetEnemyId = null;
        w.targetX = homeX;
        w.targetY = homeY;

        // Smoothly return aim angle to straight up (-Math.PI / 2)
        let angleDiff = -Math.PI / 2 - w.aimAngle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        w.aimAngle += angleDiff * 0.15;
      }

      // 3. Smooth Physical Movement
      w.x += (w.targetX - w.x) * 0.18;
      w.y += (w.targetY - w.y) * 0.18;

      // Screen boundary clamp
      w.x = Math.max(12, Math.min(this.width - 12, w.x));
      w.y = Math.max(12, Math.min(this.height - 12, w.y));

      // 4. Firing Logic
      if (w.fireCooldown > 0) {
        w.fireCooldown--;
      } else {
        const isPlayerFiring =
          this.keys['Space'] ||
          this.touchMoveTarget !== null ||
          this.keys['ArrowUp'] ||
          this.keys['KeyW'] ||
          this.keys['ArrowLeft'] ||
          this.keys['KeyA'] ||
          this.keys['ArrowRight'] ||
          this.keys['KeyD'] ||
          this.keys['ArrowDown'] ||
          this.keys['KeyS'];

        if (isPlayerFiring || w.targetEnemyId !== null) {
          const droneRateMult = this.rpgStats ? this.rpgStats.droneFireRateMult || 1.0 : 1.0;
          const baseCd = this.player.isFocused ? 5 : 7;
          w.fireCooldown = Math.max(2, Math.round(baseCd / droneRateMult));
          w.firingFlash = 4;

          const bulletSpeed = 17;
          const bVx = Math.cos(w.aimAngle) * bulletSpeed;
          const bVy = Math.sin(w.aimAngle) * bulletSpeed;

          const isWhite = this.player.polarity === Polarity.WHITE;
          const shotColor = isWhite ? '#38bdf8' : '#fb7185';
          const droneDmgMult = this.rpgStats ? this.rpgStats.droneDamageMult || 1.0 : 1.0;
          const droneDmg = 7 * droneDmgMult;

          // Dual fire check
          if (this.rpgStats && this.rpgStats.droneDualFire) {
            const perpX = -Math.sin(w.aimAngle) * 4;
            const perpY = Math.cos(w.aimAngle) * 4;
            this.pool.spawnBullet(
              w.x + perpX,
              w.y + perpY,
              bVx,
              bVy,
              3.0,
              this.player.polarity,
              true,
              droneDmg * 0.85,
              'needle',
              shotColor
            );
            this.pool.spawnBullet(
              w.x - perpX,
              w.y - perpY,
              bVx,
              bVy,
              3.0,
              this.player.polarity,
              true,
              droneDmg * 0.85,
              'needle',
              shotColor
            );
          } else {
            // Single Wingman plasma bullet
            this.pool.spawnBullet(
              w.x,
              w.y,
              bVx,
              bVy,
              3.0,
              this.player.polarity,
              true,
              droneDmg,
              'needle',
              shotColor
            );
          }

          // Micro Homing Rocket Salvo upgrade
          if (this.rpgStats && this.rpgStats.droneMissiles && this.gameTime % 180 === 0) {
            const mb = this.pool.spawnBullet(
              w.x,
              w.y - 6,
              (Math.random() - 0.5) * 4,
              -10,
              4.5,
              this.player.polarity,
              true,
              droneDmg * 2.2,
              'missile',
              '#ef4444'
            );
            if (mb) {
              mb.isHomingMissile = true;
            }
          }

          // Muzzle sparkle particle
          this.pool.spawnParticle(
            w.x + Math.cos(w.aimAngle) * 8,
            w.y + Math.sin(w.aimAngle) * 8,
            Math.cos(w.aimAngle) * 2 + (Math.random() - 0.5),
            Math.sin(w.aimAngle) * 2 + (Math.random() - 0.5),
            3,
            shotColor,
            0.15,
            true
          );
        }
      }

      // 5. Engine Thruster Particles
      if (this.gameTime % 3 === 0) {
        const trailColor = this.player.polarity === Polarity.WHITE ? '#38bdf8' : '#f43f5e';
        this.pool.spawnParticle(
          w.x + (Math.random() * 4 - 2),
          w.y + 8,
          Math.random() * 0.8 - 0.4,
          Math.random() * 1.5 + 1.5,
          Math.random() * 2 + 1,
          trailColor,
          0.1,
          true
        );
      }

      // 6. EMP Shockwave Drone Pulse
      if (this.rpgStats && this.rpgStats.empShockwaveDrones && this.gameTime % 240 === 0 && this.gameTime > 0) {
        soundEngine.playAbsorb(8);
        this.pool.spawnFloatingText(w.x, w.y - 18, 'EMP SHOCKWAVE!', '#38bdf8', 1.0);
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          this.pool.spawnParticle(w.x, w.y, Math.cos(a) * 6, Math.sin(a) * 6, 3.5, '#38bdf8', 0.08, true);
        }
        for (const e of this.enemies) {
          if (e.active) {
            const edx = e.x - w.x;
            const edy = e.y - w.y;
            if (edx * edx + edy * edy < 140 * 140) {
              e.hp -= 18;
              e.vx *= 0.3;
              e.vy *= 0.3;
              if (e.hp <= 0) {
                e.active = false;
                this.destroyEnemy(e, this.player.polarity);
              }
            }
          }
        }
      }
    }
  }

  private updateStars() {
    const playerDriftX = this.player ? -this.player.vx * 0.2 : 0;

    for (const star of this.stars) {
      const speedMult = this.activeBoss ? 0.4 : 1.0;
      star.y += star.speed * speedMult;

      // Parallax horizontal drift based on z layer
      star.x += playerDriftX * (star.z * 0.35);

      // Twinkle pulsation
      star.twinklePhase += 0.04 * star.z;
      star.alpha = Math.max(0.1, star.baseAlpha + Math.sin(star.twinklePhase) * 0.25);

      // Screen wrapping
      if (star.y > this.height) {
        star.y = 0;
        star.x = Math.random() * this.width;
      }
      if (star.x < -20) {
        star.x = this.width + 20;
      } else if (star.x > this.width + 20) {
        star.x = -20;
      }
    }
  }

  private updatePlayer() {
    if (this.player.invulnerableTimer > 0) this.player.invulnerableTimer--;
    if (this.player.flipPulseTimer > 0) this.player.flipPulseTimer--;

    // TECH UPGRADE ABILITY TIMERS DECAY
    if (this.player.phaseShiftPulseTimer && this.player.phaseShiftPulseTimer > 0) {
      this.player.phaseShiftPulseTimer--;
    }
    if (this.player.phaseShiftCooldown && this.player.phaseShiftCooldown > 0) {
      this.player.phaseShiftCooldown--;
    }
    if (this.player.gravityWellTimer && this.player.gravityWellTimer > 0) {
      this.player.gravityWellTimer--;
      if (this.player.gravityWellTimer <= 0) {
        this.player.gravityWellActive = false;
      } else if (this.gameTime % 2 === 0 && this.player.gravityWellX !== undefined && this.player.gravityWellY !== undefined) {
        // Swirling Singularity Particles
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 90 + 30;
        this.pool.spawnParticle(
          this.player.gravityWellX + Math.cos(angle) * dist,
          this.player.gravityWellY + Math.sin(angle) * dist,
          -Math.cos(angle) * 4,
          -Math.sin(angle) * 4,
          Math.random() * 3 + 2,
          '#c084fc',
          0.08,
          true
        );
      }
    }
    if (this.player.gravityWellCooldown && this.player.gravityWellCooldown > 0) {
      this.player.gravityWellCooldown--;
    }
    if (this.player.overchargeTimer && this.player.overchargeTimer > 0) {
      this.player.overchargeTimer--;
    }

    // ADVANCED TECH PASSIVE EXECUTION LOOPS
    if (this.rpgStats) {
      // 1. Nanite Repair Self-Regeneration Matrix
      if (this.rpgStats.naniteSelfRepair && this.gameTime % 2400 === 0 && this.gameTime > 0) {
        if (this.player.shield < this.rpgStats.maxShields) {
          this.player.shield++;
          soundEngine.playPowerUp();
          this.pool.spawnFloatingText(
            this.player.x,
            this.player.y - 30,
            'NANITE REPAIR +1 SHIELD',
            '#10b981',
            1.3
          );
        }
      }

      // 2. Singularity Afterburner Trail Plume
      if (this.rpgStats.afterburnerTrail && Math.hypot(this.player.vx, this.player.vy) > 0.8) {
        if (this.gameTime % 2 === 0) {
          this.pool.spawnParticle(
            this.player.x - this.player.vx * 3,
            this.player.y - this.player.vy * 3 + 12,
            -this.player.vx * 0.4 + (Math.random() - 0.5) * 2,
            -this.player.vy * 0.4 + (Math.random() - 0.5) * 2,
            Math.random() * 4 + 3,
            '#f97316',
            0.08,
            true
          );
          const abX = this.player.x - this.player.vx * 6;
          const abY = this.player.y - this.player.vy * 6;
          for (const e of this.enemies) {
            if (e.active) {
              const edx = e.x - abX;
              const edy = e.y - abY;
              if (edx * edx + edy * edy < 45 * 45) {
                e.hp -= 2.5;
                if (e.hp <= 0) {
                  e.active = false;
                  this.destroyEnemy(e, this.player.polarity);
                }
              }
            }
          }
        }
      }

      // 3. Plasma Aegis Wings Contact Energy Arc
      if (this.rpgStats.plasmaAegisWings) {
        for (const e of this.enemies) {
          if (e.active) {
            const edx = e.x - this.player.x;
            const edy = e.y - this.player.y;
            if (edx * edx + edy * edy < 55 * 55) {
              e.hp -= 2.0;
              if (this.gameTime % 4 === 0) {
                this.pool.spawnParticle(
                  e.x,
                  e.y,
                  (Math.random() - 0.5) * 4,
                  (Math.random() - 0.5) * 4,
                  3,
                  '#c084fc',
                  0.1,
                  true
                );
              }
              if (e.hp <= 0) {
                e.active = false;
                this.destroyEnemy(e, this.player.polarity);
              }
            }
          }
        }
      }
    }

    // COMBO DECAY & STAT GROWTH ENGINE
    if (this.player.comboCount > 0) {
      if (this.player.comboTimer > 0) {
        this.player.comboTimer--;
      } else {
        // Combo timeout drop
        if (this.player.comboCount >= 5) {
          this.pool.spawnFloatingText(
            this.player.x,
            this.player.y - 30,
            `COMBO RESET (${this.player.comboCount}x)`,
            '#94a3b8',
            1.1
          );
        }
        this.player.comboCount = 0;
        this.player.comboTimer = 0;
        this.player.comboMultiplier = 1.0;
        this.player.comboDamageMult = 1.0;
        this.stats.combo = 0;
      }
    }

    // Passive laser energy recharge boosted by current Combo Multiplier
    const comboRechargeBonus = (this.player.comboMultiplier || 1.0) * 0.1;
    if (this.player.laserEnergy < this.player.maxLaserEnergy) {
      this.player.laserEnergy = Math.min(
        this.player.maxLaserEnergy,
        this.player.laserEnergy + 0.22 + comboRechargeBonus
      );
    }

    // High Combo Visual Aura
    if (this.gameTime % 3 === 0 && this.player.comboCount >= 10) {
      const auraColor = this.player.comboCount >= 30 ? '#ef4444' : this.player.comboCount >= 20 ? '#a855f7' : '#38bdf8';
      const angle = Math.random() * Math.PI * 2;
      const r = this.player.radius * (1.2 + Math.random() * 0.3);
      this.pool.spawnParticle(
        this.player.x + Math.cos(angle) * r,
        this.player.y + Math.sin(angle) * r,
        -Math.cos(angle) * 1.5,
        -Math.sin(angle) * 1.5,
        Math.random() * 3 + 2,
        auraColor,
        0.08,
        true
      );
    }

    // Focus mode check
    this.player.isFocused = !!(
      this.keys['ShiftLeft'] ||
      this.keys['ShiftRight'] ||
      this.keys['KeyF'] ||
      gamepadEngine.isFocusHeld
    );

    // Combo Agility & Speed Boost
    const comboSpeedBoost = 1.0 + Math.min(0.25, (this.player.comboCount || 0) * 0.006);
    const baseSpeed = this.player.isFocused ? this.player.focusSpeed : this.player.speed;
    const currentSpeed = baseSpeed * comboSpeedBoost;

    let dx = 0;
    let dy = 0;

    if (this.keys['ArrowLeft'] || this.keys['KeyA']) dx -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) dy -= 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) dy += 1;

    dx += gamepadEngine.moveX;
    dy += gamepadEngine.moveY;

    const inputLen = Math.hypot(dx, dy);
    if (inputLen > 1.0) {
      dx /= inputLen;
      dy /= inputLen;
    }

    // Touch movement override
    if (this.touchMoveTarget) {
      const tdx = this.touchMoveTarget.x - this.player.x;
      const tdy = this.touchMoveTarget.y - this.player.y;
      const dist = Math.hypot(tdx, tdy);
      if (dist > 5) {
        dx = tdx / dist;
        dy = tdy / dist;
      }
    }

    this.player.vx = dx * currentSpeed;
    this.player.vy = dy * currentSpeed;

    this.player.x += this.player.vx;
    this.player.y += this.player.vy;

    // Bounds clamping
    const margin = this.player.radius;
    this.player.x = Math.max(margin, Math.min(this.width - margin, this.player.x));
    this.player.y = Math.max(margin, Math.min(this.height - margin, this.player.y));

    // Thruster trail particles
    if (this.gameTime % 2 === 0) {
      const color = this.player.polarity === Polarity.WHITE ? '#38bdf8' : '#f43f5e';
      this.pool.spawnParticle(
        this.player.x + (Math.random() * 6 - 3),
        this.player.y + 16,
        Math.random() * 1 - 0.5,
        Math.random() * 2 + 2,
        Math.random() * 3 + 1,
        color,
        0.08,
        true
      );
    }

    // Laser Energy Charge Synthesis Feedback
    if (this.player.laserEnergy > this.prevLaserEnergy) {
      if (this.gameTime % 6 === 0) {
        soundEngine.playLaserChargePulse(this.player.laserEnergy / this.player.maxLaserEnergy);
      }
    }
    if (this.player.laserEnergy >= 100 && this.prevLaserEnergy < 100) {
      soundEngine.playLaserReadyChime();
      this.pool.spawnFloatingText(
        this.player.x,
        this.player.y - 32,
        'HYPER LASER 100% READY! [SPACE]',
        '#10b981',
        1.5
      );
      for (let i = 0; i < 30; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = Math.random() * 6 + 2;
        this.pool.spawnParticle(
          this.player.x,
          this.player.y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          4,
          '#10b981',
          0.05,
          true
        );
      }
    }
    this.prevLaserEnergy = this.player.laserEnergy;
  }

  private updatePlayerFire() {
    if (this.player.fireCooldown > 0) {
      this.player.fireCooldown--;
      return;
    }

    // MANUAL FIRE CHECK: Requires button press or hold for basic attack!
    const isFiringPressed =
      !!this.keys['Space'] ||
      !!this.keys['KeyJ'] ||
      !!this.keys['KeyZ'] ||
      !!this.keys['KeyC'] ||
      !!this.keys['Numpad0'] ||
      !!this.isFiringOverride ||
      gamepadEngine.isFireHeld;

    if (!isFiringPressed) {
      return; // Do NOT auto-fire! Requires manual press/hold!
    }

    // Cooldown based on fireSpeedLevel & RPG fire rate multiplier
    const cooldownTable = [8, 6, 4, 3, 2];
    const speedLvl = Math.max(1, Math.min(5, this.player.fireSpeedLevel || 1));
    const baseCooldown = cooldownTable[speedLvl - 1];
    const rawCd = this.player.isFocused ? Math.max(2, baseCooldown - 1) : baseCooldown;
    const rateMult = this.rpgStats ? this.rpgStats.fireRateMult || 1.0 : 1.0;
    this.player.fireCooldown = Math.max(1, Math.round(rawCd / rateMult));

    soundEngine.playShot(this.player.polarity);

    const isWhite = this.player.polarity === Polarity.WHITE;
    const shotColor = isWhite ? '#38bdf8' : '#fb7185';
    const comboDmgBoost = this.player.comboDamageMult || 1.0;
    const rpgDmgMult = this.rpgStats ? this.rpgStats.damageMult || 1.0 : 1.0;
    const dmg = 14 * comboDmgBoost * rpgDmgMult;

    const wType = this.player.weaponType || 'STANDARD';
    const pLvl = Math.max(1, Math.min(5, this.player.powerLevel || 1));

    // WEAPON FIRE PATTERNS:
    if (wType === 'STANDARD') {
      // EQUALIZED SINGLE BULLET DEFAULT (at powerLevel = 1) FOR BOTH RED & BLUE SHIPS!
      if (pLvl === 1) {
        // Single bullet straight up! Equalized baseline for both polarities!
        this.pool.spawnBullet(
          this.player.x,
          this.player.y - 14,
          0,
          -16,
          4,
          this.player.polarity,
          true,
          dmg,
          'needle',
          shotColor
        );
      } else if (pLvl === 2) {
        // Dual Parallel Bullets
        const spreadOffset = this.player.isFocused ? 5 : 9;
        this.pool.spawnBullet(
          this.player.x - spreadOffset,
          this.player.y - 12,
          0,
          -16,
          4,
          this.player.polarity,
          true,
          dmg,
          'needle',
          shotColor
        );
        this.pool.spawnBullet(
          this.player.x + spreadOffset,
          this.player.y - 12,
          0,
          -16,
          4,
          this.player.polarity,
          true,
          dmg,
          'needle',
          shotColor
        );
      } else if (pLvl === 3) {
        // 3-Way Forward Fan
        const spreadVx = this.player.isFocused ? 1.5 : 3.2;
        this.pool.spawnBullet(this.player.x, this.player.y - 14, 0, -16, 4, this.player.polarity, true, dmg, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x - 7, this.player.y - 10, -spreadVx, -15.5, 3.5, this.player.polarity, true, dmg * 0.9, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x + 7, this.player.y - 10, spreadVx, -15.5, 3.5, this.player.polarity, true, dmg * 0.9, 'needle', shotColor);
      } else if (pLvl === 4) {
        // 4-Stream Spread
        const spreadVx = this.player.isFocused ? 1.2 : 2.8;
        this.pool.spawnBullet(this.player.x - 12, this.player.y - 10, -spreadVx * 2, -15, 3.5, this.player.polarity, true, dmg * 0.85, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x - 4, this.player.y - 12, -spreadVx * 0.7, -16, 4, this.player.polarity, true, dmg, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x + 4, this.player.y - 12, spreadVx * 0.7, -16, 4, this.player.polarity, true, dmg, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x + 12, this.player.y - 10, spreadVx * 2, -15, 3.5, this.player.polarity, true, dmg * 0.85, 'needle', shotColor);
      } else {
        // 5-Way Overdrive Barrage
        const spreadVx = this.player.isFocused ? 1.6 : 4.0;
        this.pool.spawnBullet(this.player.x, this.player.y - 14, 0, -16.5, 4.5, this.player.polarity, true, dmg * 1.1, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x - 8, this.player.y - 12, -spreadVx * 0.8, -16, 4, this.player.polarity, true, dmg, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x + 8, this.player.y - 12, spreadVx * 0.8, -16, 4, this.player.polarity, true, dmg, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x - 16, this.player.y - 8, -spreadVx * 1.8, -14.8, 3.5, this.player.polarity, true, dmg * 0.85, 'needle', shotColor);
        this.pool.spawnBullet(this.player.x + 16, this.player.y - 8, spreadVx * 1.8, -14.8, 3.5, this.player.polarity, true, dmg * 0.85, 'needle', shotColor);
      }

    } else if (wType === 'LASER') {
      // Hyper Beam Laser Streams (High velocity piercing laser needles)
      const laserColor = isWhite ? '#10b981' : '#f43f5e';
      const beamCount = pLvl >= 4 ? 3 : pLvl >= 2 ? 2 : 1;
      const beamOffsets = beamCount === 1 ? [0] : beamCount === 2 ? [-6, 6] : [-10, 0, 10];

      for (const off of beamOffsets) {
        const b = this.pool.spawnBullet(
          this.player.x + off,
          this.player.y - 16,
          0,
          -22,
          5.5,
          this.player.polarity,
          true,
          dmg * 1.4,
          'laser',
          laserColor
        );
        if (b) {
          b.piercing = true;
          b.pierceCount = 3;
        }
      }

    } else if (wType === 'MISSILE') {
      // Seeking Plasma Rockets
      const missileColor = isWhite ? '#38bdf8' : '#fb7185';
      const count = pLvl >= 3 ? 3 : pLvl >= 2 ? 2 : 1;
      const angles = count === 1 ? [0] : count === 2 ? [-0.3, 0.3] : [-0.5, 0, 0.5];

      for (const ang of angles) {
        const vx = Math.sin(ang) * 6;
        const vy = -Math.cos(ang) * 12;
        const b = this.pool.spawnBullet(
          this.player.x,
          this.player.y - 10,
          vx,
          vy,
          5,
          this.player.polarity,
          true,
          dmg * 1.6,
          'missile',
          missileColor
        );
        if (b) {
          b.isHomingMissile = true;
        }
      }

    } else if (wType === 'WAVE') {
      // Cosmic Wave Arc Pulses
      const waveColor = isWhite ? '#a855f7' : '#ec4899';
      const count = pLvl >= 4 ? 4 : pLvl >= 3 ? 3 : pLvl >= 2 ? 2 : 1;

      for (let i = 0; i < count; i++) {
        const ang = (i - (count - 1) / 2) * 0.25;
        const vx = Math.sin(ang) * 7;
        const vy = -Math.cos(ang) * 14;
        const b = this.pool.spawnBullet(
          this.player.x,
          this.player.y - 12,
          vx,
          vy,
          8,
          this.player.polarity,
          true,
          dmg * 1.25,
          'wave',
          waveColor
        );
        if (b) {
          b.piercing = true;
          b.pierceCount = 2;
        }
      }
    }

    // QUANTUM OVERCHARGE CAPACITORS: Trigger 5-way hyper-piercing plasma burst at MAX special energy
    if (this.rpgStats && this.rpgStats.overchargeCapacitors && this.player.laserEnergy >= 100) {
      for (let i = -2; i <= 2; i++) {
        const ang = i * 0.22;
        const ob = this.pool.spawnBullet(
          this.player.x + i * 5,
          this.player.y - 14,
          Math.sin(ang) * 9,
          -Math.cos(ang) * 18,
          6,
          this.player.polarity,
          true,
          dmg * 1.8,
          'wave',
          '#f59e0b'
        );
        if (ob) {
          ob.piercing = true;
          ob.pierceCount = 5;
        }
      }
    }
  }

  private updateLaserPulse() {
    if (this.player.laserPulseTimer <= 0) return;

    this.player.laserPulseTimer--;
    if (this.gameTime % 2 === 0) {
      this.screenShake = Math.max(this.screenShake, 5);
    }

    const beamWidth = this.player.laserBeamWidth;
    const left = this.player.x - beamWidth / 2;
    const right = this.player.x + beamWidth / 2;
    const top = 0;
    const bottom = this.player.y - 12;

    const beamColor = this.player.polarity === Polarity.WHITE ? '#38bdf8' : '#fb7185';

    // 1. Vaporize incoming enemy bullets touching the beam column
    for (const b of this.pool.bullets) {
      if (!b.active || b.isPlayer) continue;
      if (b.x >= left - 8 && b.x <= right + 8 && b.y <= bottom && b.y >= top) {
        b.active = false;
        this.stats.score += 25;
        this.pool.spawnParticle(
          b.x,
          b.y,
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5,
          3,
          beamColor,
          0.12,
          true
        );
      }
    }

    // 2. Melt all enemies inside the beam column
    for (const e of this.enemies) {
      if (!e.active) continue;
      if (e.x + e.radius >= left && e.x - e.radius <= right && e.y <= bottom) {
        e.hitFlashTimer = 3;

        let damageMult = 1.0;
        if (e.polarity === Polarity.PURPLE) {
          damageMult = 1.5;
        } else if (e.polarity !== this.player.polarity) {
          damageMult = 2.0;
        }

        const tickDamage = 6.5 * damageMult;
        this.damageEnemy(e, tickDamage, this.player.polarity);

        // Laser beam impact sparks
        if (this.gameTime % 2 === 0) {
          for (let k = 0; k < 3; k++) {
            this.pool.spawnParticle(
              e.x + (Math.random() * e.radius * 2 - e.radius),
              e.y + (Math.random() * e.radius - e.radius / 2),
              (Math.random() - 0.5) * 8,
              (Math.random() - 0.5) * 8,
              3.5,
              beamColor,
              0.1,
              true
            );
          }
        }
      }
    }

    // 3. Spawn beam column ambient rising energy particles
    for (let i = 0; i < 3; i++) {
      const px = this.player.x + (Math.random() * beamWidth - beamWidth / 2);
      const py = Math.random() * bottom;
      this.pool.spawnParticle(
        px,
        py,
        (Math.random() - 0.5) * 1.5,
        -Math.random() * 8 - 4,
        Math.random() * 3 + 2,
        beamColor,
        0.1,
        true
      );
    }
  }

  private spawnEnemy(
    x: number,
    y: number,
    vx: number,
    vy: number,
    polarity: Polarity,
    type: 'drone' | 'scout' | 'cruiser' | 'heavy' | 'phantom' | 'interceptor' | 'bomber' | 'dreadnought' | 'spectre' | 'midboss' | 'boss' | 'weaver' | 'warp_orb' | 'sentinel' | 'quantum_strider' | 'astral_drake' | 'hyper_beamer',
    hp: number,
    scoreValue: number,
    shootCooldown = 60
  ): Enemy {
    let width = 28;
    let height = 28;
    let radius = 14;

    if (type === 'scout') {
      width = 36;
      height = 36;
      radius = 18;
    } else if (type === 'interceptor') {
      width = 32;
      height = 32;
      radius = 16;
    } else if (type === 'cruiser') {
      width = 54;
      height = 50;
      radius = 26;
    } else if (type === 'heavy') {
      width = 72;
      height = 68;
      radius = 36;
    } else if (type === 'phantom') {
      width = 44;
      height = 44;
      radius = 22;
    } else if (type === 'bomber') {
      width = 64;
      height = 56;
      radius = 30;
    } else if (type === 'dreadnought') {
      width = 92;
      height = 80;
      radius = 42;
    } else if (type === 'spectre') {
      width = 48;
      height = 48;
      radius = 24;
    } else if (type === 'weaver') {
      width = 42;
      height = 42;
      radius = 21;
    } else if (type === 'warp_orb') {
      width = 52;
      height = 52;
      radius = 26;
    } else if (type === 'sentinel') {
      width = 68;
      height = 64;
      radius = 33;
    } else if (type === 'quantum_strider') {
      width = 46;
      height = 46;
      radius = 23;
    } else if (type === 'astral_drake') {
      width = 64;
      height = 58;
      radius = 31;
    } else if (type === 'hyper_beamer') {
      width = 72;
      height = 68;
      radius = 35;
    } else if (type === 'midboss') {
      width = 110;
      height = 100;
      radius = 52;
    } else if (type === 'boss') {
      width = 150;
      height = 130;
      radius = 68;
    }

    let patternId = 'aimed_dense_stream';
    if (type === 'drone') patternId = 'aimed_dense_stream';
    else if (type === 'scout') patternId = 'laser_crossfire_grid';
    else if (type === 'interceptor') patternId = 'interceptor_sweep';
    else if (type === 'cruiser') patternId = 'mixed_polarity_curtain';
    else if (type === 'heavy') patternId = 'orbital_shield_dance';
    else if (type === 'phantom') patternId = 'blooming_lotus';
    else if (type === 'bomber') patternId = 'bomber_cluster_drop';
    else if (type === 'dreadnought') patternId = 'dreadnought_crossfire';
    else if (type === 'spectre') patternId = 'spectre_blade_dance';
    else if (type === 'weaver') patternId = 'weaver_stream';
    else if (type === 'warp_orb') patternId = 'warp_orb_spiral';
    else if (type === 'sentinel') patternId = 'sentinel_wave';
    else if (type === 'quantum_strider') patternId = 'quantum_strider_blink';
    else if (type === 'astral_drake') patternId = 'astral_drake_wave';
    else if (type === 'hyper_beamer') patternId = 'hyper_beamer_laser';
    else if (type === 'midboss') {
      if (this.stats.stage === 1) patternId = 'hydra_quad_spiral';
      else if (this.stats.stage === 2) patternId = 'shadowblade_stasis';
      else if (this.stats.stage === 3) patternId = 'zerocarrier_vortex';
      else if (this.stats.stage === 4) patternId = 'sol_hyperion_flare';
      else if (this.stats.stage === 5) patternId = 'neural_matrix_storm';
      else if (this.stats.stage === 6) patternId = 'eclipse_event_horizon';
      else if (this.stats.stage === 7) patternId = 'chrono_strider_warp';
      else if (this.stats.stage === 8) patternId = 'astral_drake_omega_fire';
      else patternId = 'singularity_archon_pulse';
    } else if (type === 'boss') {
      if (this.stats.stage === 1) patternId = 'boss_phase1_galaxy';
      else if (this.stats.stage === 2) patternId = 'boss_phase2_yin_yang';
      else if (this.stats.stage === 3) patternId = 'celestial_nova_superphase';
      else if (this.stats.stage === 4) patternId = 'promethean_solar_colossus';
      else if (this.stats.stage === 5) patternId = 'omniscient_singularity_prime';
      else if (this.stats.stage === 6) patternId = 'void_god_ragnarok_ultimate';
      else if (this.stats.stage === 7) patternId = 'chrono_tempest_timelord';
      else if (this.stats.stage === 8) patternId = 'celestial_cosmos_dragon';
      else patternId = 'omega_god_prime_genesis';
    }

    const pDef = PatternRegistry.get(patternId);
    const patternRunner = pDef ? new PatternRunner(pDef) : null;

    let bossName: string | undefined;
    let bossTitle: string | undefined;

    if (type === 'midboss') {
      if (this.stats.stage === 1) {
        bossName = 'AEGIS VANGUARD HYDRA';
        bossTitle = 'ELITE CORVETTE SIEGE DRONE';
      } else if (this.stats.stage === 2) {
        bossName = 'SPECTRE ARCHON SHADOW-BLADE';
        bossTitle = 'ELITE PHANTOM ASSASSIN CRUISER';
      } else if (this.stats.stage === 3) {
        bossName = 'VOID TITAN ZERO-CARRIER';
        bossTitle = 'ELITE CARRIER DREADNOUGHT';
      } else if (this.stats.stage === 4) {
        bossName = 'SOL-IGNITER HYPERION';
        bossTitle = 'ELITE SOLAR PLASMA CRUISER';
      } else if (this.stats.stage === 5) {
        bossName = 'NEURAL-CORE OVERLORD';
        bossTitle = 'CYBERNETIC MATRIX ASSASSIN';
      } else if (this.stats.stage === 6) {
        bossName = 'ECLIPSE NEMESIS HARBINGER';
        bossTitle = 'DARK EVENT HORIZON TITAN';
      } else if (this.stats.stage === 7) {
        bossName = 'CHRONOS-VOID STRIDER';
        bossTitle = 'QUANTUM TIME-WARP CRUISER';
      } else if (this.stats.stage === 8) {
        bossName = 'ASTRAL DRAKE OMEGA';
        bossTitle = 'STAR-FORGED COSMIC DRAGON';
      } else {
        bossName = 'SINGULARITY ARCHON ARCH-GOD';
        bossTitle = 'REALITY-WARPING VOID TITAN';
      }
    }

    const isBossOrMid = type === 'midboss' || type === 'boss';
    if (isBossOrMid) {
      this.screenShake = 22;
      soundEngine.playBossEntranceCinematic();
    }

    const enemy: Enemy = {
      id: ++this.enemyIdCounter,
      active: true,
      x,
      y: isBossOrMid ? -140 : y,
      vx,
      vy,
      radius,
      hp,
      maxHp: hp,
      polarity,
      type,
      shootTimer: Math.floor(Math.random() * 30),
      shootCooldown,
      patternIndex: 0,
      patternId,
      patternRunner,
      phase: 1,
      bossName,
      bossTitle,
      isEntering: isBossOrMid,
      entranceTimer: isBossOrMid ? 180 : undefined,
      entranceMaxTimer: isBossOrMid ? 180 : undefined,
      scoreValue,
      hitFlashTimer: 0,
      width,
      height,
    };

    this.enemies.push(enemy);
    return enemy;
  }

  private updateEnemies() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.active) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.hitFlashTimer > 0) e.hitFlashTimer--;

      // Cinematic Boss Entrance Animation State
      if (e.isEntering) {
        e.entranceTimer = (e.entranceTimer ?? 180) - 1;
        const total = e.entranceMaxTimer || 180;
        const progress = 1 - Math.max(0, e.entranceTimer) / total;
        const targetY = e.type === 'boss' ? 140 : 160;

        // Smooth Eased Entrance Descent
        e.y = -140 + (targetY - (-140)) * Math.sin(progress * Math.PI / 2);

        // Particle Swirl & Energy Arc Trailing
        for (let p = 0; p < 4; p++) {
          const angle = Math.random() * Math.PI * 2;
          const radius = 35 + Math.random() * 55;
          this.pool.spawnParticle(
            e.x + Math.cos(angle) * radius,
            e.y + Math.sin(angle) * radius,
            -Math.cos(angle) * 2.8,
            -Math.sin(angle) * 2.8,
            Math.random() * 4 + 2,
            e.polarity === Polarity.WHITE ? '#38bdf8' : e.polarity === Polarity.BLACK ? '#e11d48' : '#a855f7',
            0.05,
            true
          );
        }

        this.screenShake = Math.max(this.screenShake, 7);
        if (e.entranceTimer % 45 === 0) {
          soundEngine.playBossWarning();
        }

        if (e.entranceTimer <= 0) {
          e.isEntering = false;
          this.screenShake = 30;
          soundEngine.playExplosion(true);
          this.pool.spawnFloatingText(e.x, e.y + 40, 'COMBAT ENGAGED!', '#f43f5e', 1.8);
          for (let k = 0; k < 50; k++) {
            const a = (k / 50) * Math.PI * 2;
            const spd = Math.random() * 9 + 3;
            this.pool.spawnParticle(e.x, e.y, Math.cos(a) * spd, Math.sin(a) * spd, 5, '#f59e0b', 0.03, true);
          }
        }
      } else if (e.type === 'drone') {
        // Sweeping sine-wave dive
        e.x += Math.sin(this.gameTime * 0.08 + e.id) * 2.2;
        e.y += e.vy;
      } else if (e.type === 'scout') {
        // Fast diagonal strafing & zig-zag
        e.x += e.vx;
        e.y += e.vy;
        if (e.x < 40) e.vx = Math.abs(e.vx);
        else if (e.x > this.width - 40) e.vx = -Math.abs(e.vx);
      } else if (e.type === 'interceptor') {
        // High speed sweeping fighter
        e.x += Math.sin(this.gameTime * 0.12 + e.id) * 3.5;
        e.y += e.vy * 1.2;
      } else if (e.type === 'cruiser') {
        // Tactical hold & horizontal sway
        e.y += e.vy;
        if (e.y > 130) {
          e.vy = 0;
          e.vx = Math.sin(this.gameTime * 0.03 + e.id) * 1.8;
        }
        e.x += e.vx;
      } else if (e.type === 'heavy') {
        // Heavy fortress slow descent & hover
        e.y += e.vy;
        if (e.y > 150) {
          e.vy = 0;
          e.vx = Math.cos(this.gameTime * 0.02) * 1.2;
        }
        e.x += e.vx;
      } else if (e.type === 'phantom') {
        // Stealth Phase Teleportation
        e.shootTimer++;
        if (e.shootTimer % 110 === 0) {
          // Phase out particle burst
          for (let p = 0; p < 12; p++) {
            const angle = Math.random() * Math.PI * 2;
            this.pool.spawnParticle(
              e.x, e.y,
              Math.cos(angle) * 4, Math.sin(angle) * 4,
              3, '#a855f7', 0.08, true
            );
          }
          // Teleport
          e.x = 60 + Math.random() * (this.width - 120);
          e.y = 80 + Math.random() * 140;
        }
      } else if (e.type === 'bomber') {
        // Heavy bomber wide arc sweep
        e.y += e.vy;
        e.x += Math.cos(this.gameTime * 0.025 + e.id) * 2.0;
      } else if (e.type === 'dreadnought') {
        // Imposing armored siege dreadnought
        e.y += e.vy;
        if (e.y > 140) {
          e.vy = 0;
          e.vx = Math.sin(this.gameTime * 0.015) * 1.5;
        }
        e.x += e.vx;
      } else if (e.type === 'spectre') {
        // Lightning assassin dash
        e.x += Math.sin(this.gameTime * 0.09) * 4.2;
        e.y += e.vy * 1.4;
      } else if (e.type === 'weaver') {
        // High-velocity plasma weaver S-curve dive
        e.x += Math.sin(this.gameTime * 0.1 + e.id) * 3.8;
        e.y += e.vy * 1.3;
      } else if (e.type === 'warp_orb') {
        // Heavy rotating vortex orb slow hovering pulse
        e.y += e.vy * 0.85;
        e.x += Math.cos(this.gameTime * 0.035 + e.id) * 1.6;
      } else if (e.type === 'sentinel') {
        // Heavy pulse sentinel fortress hold
        e.y += e.vy * 0.7;
        if (e.y > 130) {
          e.vy = 0;
          e.vx = Math.sin(this.gameTime * 0.025) * 1.5;
        }
        e.x += e.vx;
      } else if (e.type === 'quantum_strider') {
        // High-speed tachyon blinker
        e.x += Math.sin(this.gameTime * 0.12 + e.id) * 4.8;
        e.y += e.vy * 1.5;
      } else if (e.type === 'astral_drake') {
        // Star-forged heavy drake sweeping glide
        e.x += Math.sin(this.gameTime * 0.04 + e.id) * 3.2;
        e.y += e.vy * 0.95;
      } else if (e.type === 'hyper_beamer') {
        // Heavy dread-tier beam ship lock hover
        e.y += e.vy * 0.75;
        e.x += Math.cos(this.gameTime * 0.025 + e.id) * 1.8;
      } else if (e.type === 'midboss' || e.type === 'boss') {
        if (e.y < 160) e.vy = 1.5;
        else {
          e.vy = 0;
          e.vx = Math.sin(this.gameTime * 0.02) * 2;
        }
        e.x += e.vx;
        e.y += e.vy;
      } else {
        e.x += e.vx;
        e.y += e.vy;
      }

      // Boss phase transition processing & movement
      if (e.type === 'boss') {
        if (e.phaseTransitioning) {
          e.phaseTimer = (e.phaseTimer || 0) - 1;
          if (this.gameTime % 2 === 0) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 8 + 2;
            this.pool.spawnParticle(
              e.x + (Math.random() - 0.5) * e.width,
              e.y + (Math.random() - 0.5) * e.height,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed,
              Math.random() * 4 + 2,
              e.polarity === Polarity.WHITE ? '#38bdf8' : '#fb7185',
              0.05,
              true
            );
          }
          if ((e.phaseTimer || 0) <= 0) {
            e.phaseTransitioning = false;
          }
          continue; // Invulnerable during phase transition pause
        }
      }

      // Pattern Execution
      if (e.patternRunner) {
        e.patternRunner.update(e, this.pool, this.player.x, this.player.y, this.enemies);
      } else {
        e.shootTimer++;
        if (e.shootTimer >= e.shootCooldown) {
          e.shootTimer = 0;
          this.executeEnemyFire(e);
        }
      }

      // Out of bounds cleanup
      if (e.type !== 'boss' && e.type !== 'midboss' && (e.y > this.height + 100 || e.x < -100 || e.x > this.width + 100)) {
        e.active = false;
      }
    }
  }

  private executeEnemyFire(e: Enemy) {
    if (e.type === 'drone') {
      PatternGenerator.fireAimedCone(this.pool, e.x, e.y + 10, this.player.x, this.player.y, 1, 0, 3.8, e.polarity);
    } else if (e.type === 'scout') {
      PatternGenerator.fireAimedCone(this.pool, e.x, e.y + 12, this.player.x, this.player.y, 3, 0.35, 4.0, e.polarity);
    } else if (e.type === 'interceptor') {
      PatternGenerator.fireAimedCone(this.pool, e.x, e.y + 12, this.player.x, this.player.y, 4, 0.4, 4.8, e.polarity);
    } else if (e.type === 'cruiser') {
      PatternGenerator.fireRing(this.pool, e.x, e.y, 10, 3.5, e.polarity, this.gameTime * 0.1);
    } else if (e.type === 'heavy') {
      PatternGenerator.fireDualRing(this.pool, e.x, e.y, 12, 3.2, this.gameTime * 0.05);
    } else if (e.type === 'bomber') {
      PatternGenerator.fireAimedCone(this.pool, e.x, e.y + 15, this.player.x, this.player.y, 5, 0.6, 3.5, e.polarity);
    } else if (e.type === 'dreadnought') {
      PatternGenerator.fireDualRing(this.pool, e.x, e.y, 16, 3.4, this.gameTime * 0.04);
    } else if (e.type === 'spectre') {
      PatternGenerator.fireSpiral(this.pool, e.x, e.y, 3, 4.2, this.gameTime * 0.1, e.polarity);
    } else if (e.type === 'weaver') {
      PatternGenerator.fireAimedCone(this.pool, e.x, e.y + 12, this.player.x, this.player.y, 3, 0.28, 4.6, e.polarity);
    } else if (e.type === 'warp_orb') {
      PatternGenerator.fireRing(this.pool, e.x, e.y, 12, 3.4, e.polarity, this.gameTime * 0.08, 5, 'orb');
    } else if (e.type === 'sentinel') {
      PatternGenerator.fireDualRing(this.pool, e.x, e.y, 14, 3.8, this.gameTime * 0.06);
    } else if (e.type === 'quantum_strider') {
      PatternGenerator.fireAimedCone(this.pool, e.x, e.y + 10, this.player.x, this.player.y, 4, 0.35, 5.0, e.polarity);
    } else if (e.type === 'astral_drake') {
      PatternGenerator.fireFlower(this.pool, e.x, e.y, 8, 2, 3.8, this.gameTime * 0.05, e.polarity);
    } else if (e.type === 'hyper_beamer') {
      PatternGenerator.fireRing(this.pool, e.x, e.y, 16, 4.2, e.polarity, this.gameTime * 0.07, 6, 'star');
    } else if (e.type === 'midboss') {
      PatternGenerator.fireSpiral(this.pool, e.x, e.y, 5, 3.8, this.gameTime * 0.08, e.polarity, 5, 'needle');
    } else if (e.type === 'boss') {
      this.executeBossPatterns(e);
    }
  }

  private executeBossPatterns(b: Enemy) {
    if (b.phaseTransitioning) return;

    const phase = b.phase || 1;

    if (this.stats.stage === 1) {
      // Stage 1 Boss: AEGIS TITAN-CORE
      if (phase === 1) {
        // Phase 1: Dual Spiral Stream + Aimed Plasma Cones
        PatternGenerator.fireSpiral(
          this.pool,
          b.x - 35,
          b.y + 20,
          3,
          3.5,
          this.gameTime * 0.05,
          b.polarity
        );
        PatternGenerator.fireSpiral(
          this.pool,
          b.x + 35,
          b.y + 20,
          3,
          3.5,
          -this.gameTime * 0.05,
          b.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE
        );
        if (this.gameTime % 45 === 0) {
          PatternGenerator.fireAimedCone(
            this.pool,
            b.x,
            b.y + 35,
            this.player.x,
            this.player.y,
            3,
            0.3,
            4.2,
            b.polarity
          );
        }
      } else if (phase === 2) {
        // Phase 2: Quad Flower Burst + Needle Crossfire Volleys
        PatternGenerator.fireFlower(
          this.pool,
          b.x,
          b.y,
          6,
          2,
          3.0,
          this.gameTime * 0.04,
          b.polarity
        );
        PatternGenerator.fireSpiral(
          this.pool,
          b.x,
          b.y + 10,
          4,
          3.8,
          -this.gameTime * 0.07,
          b.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE,
          5,
          'needle'
        );
        if (this.gameTime % 30 === 0) {
          PatternGenerator.fireAimedCone(
            this.pool,
            b.x,
            b.y + 30,
            this.player.x,
            this.player.y,
            5,
            0.5,
            5.0,
            b.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE
          );
        }
      } else {
        // Phase 3: Triple Galaxy Vortex + Solar Reactor Overdrive
        PatternGenerator.fireSpiral(
          this.pool,
          b.x,
          b.y,
          6,
          4.0,
          this.gameTime * 0.08,
          Polarity.WHITE,
          5,
          'orb'
        );
        PatternGenerator.fireSpiral(
          this.pool,
          b.x,
          b.y,
          6,
          4.0,
          -this.gameTime * 0.08,
          Polarity.BLACK,
          5,
          'orb'
        );
        if (this.gameTime % 25 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 16, 3.6, this.gameTime * 0.05, 5);
        }
      }
    } else if (this.stats.stage === 2) {
      // Stage 2 Boss: VOIR-ARCHON VORTEX MONARCH
      if (phase === 1) {
        // Phase 1: Orb Ring Array + Aimed Triple Cones
        PatternGenerator.fireRing(
          this.pool,
          b.x,
          b.y,
          16,
          3.6,
          b.polarity,
          this.gameTime * 0.06,
          5,
          'orb'
        );
        if (this.gameTime % 35 === 0) {
          PatternGenerator.fireAimedCone(
            this.pool,
            b.x,
            b.y + 20,
            this.player.x,
            this.player.y,
            5,
            0.4,
            4.5,
            b.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE
          );
        }
      } else if (phase === 2) {
        // Phase 2: Scythe Mantis Array + Dual Ring Wave + Needle Bursts
        PatternGenerator.fireDualRing(this.pool, b.x, b.y, 20, 3.8, this.gameTime * 0.05, 5);
        PatternGenerator.fireFlower(
          this.pool,
          b.x,
          b.y,
          8,
          2,
          3.2,
          -this.gameTime * 0.04,
          b.polarity
        );
      } else {
        // Phase 3: Void Singularity Chaos Matrix
        PatternGenerator.fireSpiral(
          this.pool,
          b.x - 40,
          b.y,
          5,
          4.2,
          this.gameTime * 0.09,
          Polarity.WHITE,
          5,
          'needle'
        );
        PatternGenerator.fireSpiral(
          this.pool,
          b.x + 40,
          b.y,
          5,
          4.2,
          -this.gameTime * 0.09,
          Polarity.BLACK,
          5,
          'needle'
        );
        if (this.gameTime % 20 === 0) {
          PatternGenerator.fireRing(
            this.pool,
            b.x,
            b.y,
            18,
            4.0,
            b.polarity,
            this.gameTime * 0.1,
            5,
            'star'
          );
        }
      }
    } else if (this.stats.stage === 3) {
      // Stage 3 Boss: CHRONO OMEGA GOD-ENGINE
      if (phase === 1) {
        // Phase 1: Concentric Matrix Rings + Targeted Laser Grid
        PatternGenerator.fireRing(this.pool, b.x, b.y, 20, 4.0, b.polarity, this.gameTime * 0.07);
        if (this.gameTime % 30 === 0) {
          PatternGenerator.fireAimedCone(
            this.pool,
            b.x,
            b.y + 40,
            this.player.x,
            this.player.y,
            7,
            0.6,
            4.8,
            b.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE
          );
        }
      } else if (phase === 2) {
        // Phase 2: Solar Halo Array + Hyper Dual-Ring Pattern
        PatternGenerator.fireDualRing(this.pool, b.x, b.y, 24, 4.2, this.gameTime * 0.06);
        PatternGenerator.fireFlower(
          this.pool,
          b.x,
          b.y,
          8,
          3,
          3.0,
          this.gameTime * 0.05,
          b.polarity
        );
      } else {
        // Phase 3: Armageddon Reality Collapse
        PatternGenerator.fireFlower(
          this.pool,
          b.x,
          b.y,
          10,
          3,
          2.8,
          this.gameTime * 0.06,
          Polarity.WHITE
        );
        PatternGenerator.fireFlower(
          this.pool,
          b.x,
          b.y,
          10,
          3,
          2.8,
          -this.gameTime * 0.06,
          Polarity.BLACK
        );
        if (this.gameTime % 18 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 22, 4.5, this.gameTime * 0.08);
        }
      }
    } else if (this.stats.stage === 4) {
      // Stage 4 Boss: PROMETHEAN SUN-COLOSSUS
      if (phase === 1) {
        // Phase 1: Solar Coronal Spiral + Plasma Aimed Cones
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 5, 4.2, this.gameTime * 0.08, b.polarity, 5, 'orb');
        if (this.gameTime % 25 === 0) {
          PatternGenerator.fireAimedCone(this.pool, b.x, b.y + 35, this.player.x, this.player.y, 6, 0.45, 5.0, b.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE);
        }
      } else if (phase === 2) {
        // Phase 2: Promethean Dual Ring + Needle Volleys
        PatternGenerator.fireDualRing(this.pool, b.x, b.y, 22, 4.4, this.gameTime * 0.07);
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 4, 4.8, -this.gameTime * 0.09, Polarity.WHITE, 4, 'needle');
      } else {
        // Phase 3: Supernova Core Overdrive
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 12, 3, 3.2, this.gameTime * 0.07, Polarity.WHITE);
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 12, 3, 3.2, -this.gameTime * 0.07, Polarity.BLACK);
        if (this.gameTime % 16 === 0) {
          PatternGenerator.fireRing(this.pool, b.x, b.y, 24, 4.8, b.polarity, this.gameTime * 0.1, 6, 'star');
        }
      }
    } else if (this.stats.stage === 5) {
      // Stage 5 Boss: OMNISCIENT SINGULARITY PRIME
      if (phase === 1) {
        // Phase 1: Cyber Lattice Crossfire + Matrix Wave Rings
        PatternGenerator.fireRing(this.pool, b.x, b.y, 22, 4.2, b.polarity, this.gameTime * 0.08, 5, 'needle');
        if (this.gameTime % 24 === 0) {
          PatternGenerator.fireAimedCone(this.pool, b.x, b.y + 40, this.player.x, this.player.y, 8, 0.55, 5.2, b.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE);
        }
      } else if (phase === 2) {
        // Phase 2: Dual Counter-Rotating Cyber Flower Matrix
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 10, 3, 3.6, this.gameTime * 0.06, Polarity.WHITE);
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 10, 3, 3.6, -this.gameTime * 0.06, Polarity.BLACK);
      } else {
        // Phase 3: Overmind Singularity Hyper-Lattice
        PatternGenerator.fireSpiral(this.pool, b.x - 50, b.y, 6, 4.8, this.gameTime * 0.1, Polarity.WHITE, 5, 'star');
        PatternGenerator.fireSpiral(this.pool, b.x + 50, b.y, 6, 4.8, -this.gameTime * 0.1, Polarity.BLACK, 5, 'star');
        if (this.gameTime % 15 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 26, 4.6, this.gameTime * 0.09);
        }
      }
    } else if (this.stats.stage === 6) {
      // Stage 6 Boss: VOID-GOD RAGNAROK ULTIMATE
      if (phase === 1) {
        // Phase 1: Cosmic Reality Collapse Spirals
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 8, 4.5, this.gameTime * 0.09, b.polarity, 6, 'star');
        if (this.gameTime % 20 === 0) {
          PatternGenerator.fireAimedCone(this.pool, b.x, b.y + 45, this.player.x, this.player.y, 9, 0.6, 5.5, Polarity.PURPLE);
        }
      } else if (phase === 2) {
        // Phase 2: Event Horizon Dual Flower & Multi-Polarity Cascades
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 12, 4, 3.8, this.gameTime * 0.08, Polarity.WHITE);
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 12, 4, 3.8, -this.gameTime * 0.08, Polarity.BLACK);
        if (this.gameTime % 15 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 28, 4.8, this.gameTime * 0.1);
        }
      } else {
        // Phase 3: Armageddon Existence Annihilation
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 10, 5.0, this.gameTime * 0.12, Polarity.WHITE, 6, 'star');
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 10, 5.0, -this.gameTime * 0.12, Polarity.BLACK, 6, 'star');
        if (this.gameTime % 12 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 32, 5.2, this.gameTime * 0.12);
        }
      }
    } else if (this.stats.stage === 7) {
      // Stage 7 Boss: CHRONO-TEMPEST TIME-LORD
      if (phase === 1) {
        // Phase 1: Dual Counter-Rotating Temporal Tachyon Rings
        PatternGenerator.fireDualRing(this.pool, b.x, b.y, 24, 4.6, this.gameTime * 0.08);
        if (this.gameTime % 18 === 0) {
          PatternGenerator.fireAimedCone(this.pool, b.x, b.y + 40, this.player.x, this.player.y, 7, 0.4, 5.2, b.polarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE);
        }
      } else if (phase === 2) {
        // Phase 2: Quantum Time-Warp Flower & Spiral Crossfire
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 12, 4, 4.0, this.gameTime * 0.07, Polarity.WHITE);
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 6, 5.0, -this.gameTime * 0.1, Polarity.BLACK, 5, 'needle');
      } else {
        // Phase 3: Chrono Cataclysm Overdrive
        PatternGenerator.fireDualRing(this.pool, b.x, b.y, 30, 5.0, this.gameTime * 0.1);
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 8, 5.4, this.gameTime * 0.12, Polarity.WHITE, 6, 'star');
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 8, 5.4, -this.gameTime * 0.12, Polarity.BLACK, 6, 'star');
      }
    } else if (this.stats.stage === 8) {
      // Stage 8 Boss: CELESTIAL COSMOS-DRAGON ARCHON
      if (phase === 1) {
        // Phase 1: Stellar Dragonfire Flowers & Aimed Cosmic Cones
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 10, 3, 4.2, this.gameTime * 0.08, Polarity.BLACK);
        if (this.gameTime % 22 === 0) {
          PatternGenerator.fireAimedCone(this.pool, b.x, b.y + 45, this.player.x, this.player.y, 8, 0.5, 5.4, Polarity.PURPLE);
        }
      } else if (phase === 2) {
        // Phase 2: Dual Counter-Rotating Solar Flare Rings
        PatternGenerator.fireDualRing(this.pool, b.x, b.y, 28, 4.8, this.gameTime * 0.09);
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 12, 3, 4.4, -this.gameTime * 0.08, Polarity.WHITE);
      } else {
        // Phase 3: Supernova Dragon Breath Annihilation
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 12, 5.2, this.gameTime * 0.14, Polarity.WHITE, 6, 'star');
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 12, 5.2, -this.gameTime * 0.14, Polarity.BLACK, 6, 'star');
        if (this.gameTime % 10 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 34, 5.5, this.gameTime * 0.14);
        }
      }
    } else {
      // Stage 9+ Boss: OMEGA GOD PRIME - CREATION & VOID
      if (phase === 1) {
        // Phase 1: Genesis Star Matrix & Dual Counter Spiral
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 10, 5.0, this.gameTime * 0.11, Polarity.WHITE, 6, 'star');
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 10, 5.0, -this.gameTime * 0.11, Polarity.BLACK, 6, 'star');
        if (this.gameTime % 15 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 32, 5.2, this.gameTime * 0.1);
        }
      } else if (phase === 2) {
        // Phase 2: Multi-Polarity Reality Annihilation Waves
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 14, 4, 4.5, this.gameTime * 0.09, Polarity.WHITE);
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 14, 4, 4.5, -this.gameTime * 0.09, Polarity.BLACK);
        if (this.gameTime % 12 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 36, 5.5, this.gameTime * 0.12);
        }
      } else {
        // Phase 3: Total Cosmic Rebirth Overlord Stream
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 14, 5.6, this.gameTime * 0.15, Polarity.WHITE, 6, 'star');
        PatternGenerator.fireSpiral(this.pool, b.x, b.y, 14, 5.6, -this.gameTime * 0.15, Polarity.BLACK, 6, 'star');
        PatternGenerator.fireFlower(this.pool, b.x, b.y, 16, 4, 4.8, this.gameTime * 0.1, Polarity.PURPLE);
        if (this.gameTime % 8 === 0) {
          PatternGenerator.fireDualRing(this.pool, b.x, b.y, 40, 5.8, this.gameTime * 0.15);
        }
      }
    }
  }

  private updateBullets() {
    for (const b of this.pool.bullets) {
      if (!b.active) continue;

      // Homing missile logic for player seeking rockets
      if (b.isHomingMissile && b.isPlayer) {
        if (!b.targetEnemyId) {
          let nearestDist = 99999;
          for (const e of this.enemies) {
            if (e.active) {
              const d = Math.hypot(e.x - b.x, e.y - b.y);
              if (d < nearestDist) {
                nearestDist = d;
                b.targetEnemyId = e.id;
              }
            }
          }
        }
        if (b.targetEnemyId) {
          const target = this.enemies.find((e) => e.id === b.targetEnemyId && e.active);
          if (target) {
            const angle = Math.atan2(target.y - b.y, target.x - b.x);
            const currAngle = Math.atan2(b.vy, b.vx);
            let diff = angle - currAngle;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;

            const newAngle = currAngle + Math.sign(diff) * Math.min(Math.abs(diff), 0.22);
            const speed = Math.hypot(b.vx, b.vy);
            b.vx = Math.cos(newAngle) * speed;
            b.vy = Math.sin(newAngle) * speed;
          } else {
            b.targetEnemyId = null;
          }
        }
      }

      if (!b.isPlayer) {
        // Phase-Shift Pulse Spatial Absorption Field
        if (this.player.phaseShiftPulseTimer && this.player.phaseShiftPulseTimer > 0) {
          const dx = this.player.x - b.x;
          const dy = this.player.y - b.y;
          if (dx * dx + dy * dy < 75 * 75) {
            b.active = false;
            this.stats.score += 100;
            this.player.laserEnergy = Math.min(100, this.player.laserEnergy + 2.0);
            this.pool.spawnParticle(b.x, b.y, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 3, '#38bdf8', 0.08, true);
            continue;
          }
        }

        // Gravity Well Singularity Gravitational Attraction
        if (
          this.player.gravityWellActive &&
          (this.player.gravityWellTimer || 0) > 0 &&
          this.player.gravityWellX !== undefined &&
          this.player.gravityWellY !== undefined
        ) {
          const dx = this.player.gravityWellX - b.x;
          const dy = this.player.gravityWellY - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 240 * 240 && distSq > 9) {
            const dist = Math.sqrt(distSq);
            b.vx += (dx / dist) * 1.5;
            b.vy += (dy / dist) * 1.5;
          }
        }
      }

      b.x += b.vx;
      b.y += b.vy;

      // Out of bounds
      if (b.x < -20 || b.x > this.width + 20 || b.y < -20 || b.y > this.height + 20) {
        b.active = false;
      }
    }

    // Update dynamic pattern behaviors (acceleration curves, angular velocity, orbital movement, sub-emitters)
    updatePatternBullets(this.pool, this.enemies);
  }

  private updatePowerUps() {
    for (const p of this.pool.powerUps) {
      if (!p.active) continue;

      p.rotation += 0.05;
      p.floatPhase += 0.08;

      // Downward floating with gentle sine wave drift
      p.x += Math.sin(p.floatPhase) * 0.8 + p.vx;
      p.y += p.vy;
      p.vx *= 0.96;

      let itemColor = '#f59e0b';
      if (p.type === 'POWER') itemColor = '#f59e0b';
      else if (p.type === 'SPEED') itemColor = '#38bdf8';
      else if (p.type === 'LASER') itemColor = '#10b981';
      else if (p.type === 'MISSILE') itemColor = '#ef4444';
      else if (p.type === 'WAVE') itemColor = '#a855f7';
      else if (p.type === 'DRONE') itemColor = '#e2e8f0';
      else if (p.type === 'SHIELD') itemColor = '#facc15';
      else if (p.type === 'ENERGY') itemColor = '#ec4899';

      // Emit distinct glowing particle trail
      if (this.gameTime % 2 === 0) {
        this.pool.spawnParticle(
          p.x + (Math.random() - 0.5) * 8,
          p.y + (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 0.8,
          -Math.random() * 1.5 - 0.5,
          Math.random() * 3.5 + 2,
          itemColor,
          0.05,
          true
        );
      }

      // Magnet Vacuum pull toward player ship
      const dx = this.player.x - p.x;
      const dy = this.player.y - p.y;
      const distSq = dx * dx + dy * dy;

      const hasGlobalMagnet = this.rpgStats && this.rpgStats.globalMagnet;
      const magnetRange = hasGlobalMagnet ? 9999 : this.player.isFocused ? 260 : 160;
      if (distSq < magnetRange * magnetRange && distSq > 1) {
        const dist = Math.sqrt(distSq);
        const pull = hasGlobalMagnet ? 12.0 : (1 - dist / magnetRange) * 7.5;
        p.x += (dx / dist) * pull;
        p.y += (dy / dist) * pull;
      }

      // Pickup Collision with Player
      const pickupDist = this.player.radius + p.radius + 6;
      if (distSq < pickupDist * pickupDist) {
        p.active = false;
        soundEngine.playPowerUp();
        gamepadEngine.playRumble('powerup');

        // Massive Particle explosion burst
        for (let i = 0; i < 32; i++) {
          const angle = Math.random() * Math.PI * 2;
          const spd = Math.random() * 7 + 2;
          this.pool.spawnParticle(
            p.x,
            p.y,
            Math.cos(angle) * spd,
            Math.sin(angle) * spd,
            4,
            itemColor,
            0.04,
            true
          );
        }

        // Apply PowerUp Upgrade
        if (p.type === 'POWER') {
          this.player.powerLevel = Math.min(5, (this.player.powerLevel || 1) + 1);
          this.pool.spawnFloatingText(this.player.x, this.player.y - 25, `MULTISHOT LVL ${this.player.powerLevel}!`, '#f59e0b', 1.2);
        } else if (p.type === 'SPEED') {
          this.player.fireSpeedLevel = Math.min(5, (this.player.fireSpeedLevel || 1) + 1);
          this.pool.spawnFloatingText(this.player.x, this.player.y - 25, `RAPID FIRE LVL ${this.player.fireSpeedLevel}!`, '#38bdf8', 1.2);
        } else if (p.type === 'LASER') {
          this.player.weaponType = 'LASER';
          this.pool.spawnFloatingText(this.player.x, this.player.y - 25, 'HYPER BEAM LASER!', '#10b981', 1.3);
        } else if (p.type === 'MISSILE') {
          this.player.weaponType = 'MISSILE';
          this.pool.spawnFloatingText(this.player.x, this.player.y - 25, 'HOMING MISSILES!', '#ef4444', 1.3);
        } else if (p.type === 'WAVE') {
          this.player.weaponType = 'WAVE';
          this.pool.spawnFloatingText(this.player.x, this.player.y - 25, 'COSMIC WAVE PULSE!', '#a855f7', 1.3);
        } else if (p.type === 'DRONE') {
          if (this.wingmen.length < 2) {
            this.initWingmen();
          }
          this.pool.spawnFloatingText(this.player.x, this.player.y - 25, 'SUPPORT DRONES ONLINE!', '#e2e8f0', 1.2);
        } else if (p.type === 'SHIELD') {
          this.player.shield = Math.min(2, (this.player.shield || 0) + 1);
          this.pool.spawnFloatingText(this.player.x, this.player.y - 25, `SHIELD BARRIER +${this.player.shield}!`, '#facc15', 1.2);
        } else if (p.type === 'ENERGY') {
          this.player.homingEnergy = 12;
          this.player.laserEnergy = 100;
          this.stats.score += 5000;
          this.pool.spawnFloatingText(this.player.x, this.player.y - 25, '+5000 SCORE & MAX ENERGY!', '#ec4899', 1.2);
        }
      }

      // Out of bounds
      if (p.y > this.height + 40) {
        p.active = false;
      }
    }
  }

  private updateHomingLasers() {
    for (const hl of this.pool.homingLasers) {
      if (!hl.active) continue;

      hl.life--;
      if (hl.life <= 0) {
        hl.active = false;
        continue;
      }

      // Trail record
      hl.trail.unshift({ x: hl.x, y: hl.y });
      if (hl.trail.length > 8) hl.trail.pop();

      // Find or acquire target
      let target: Enemy | undefined;
      if (hl.targetId !== null) {
        target = this.enemies.find((e) => e.id === hl.targetId && e.active);
      }
      if (!target && this.enemies.length > 0) {
        target = this.enemies.find((e) => e.active);
        if (target) hl.targetId = target.id;
      }

      if (target) {
        const dx = target.x - hl.x;
        const dy = target.y - hl.y;
        const angle = Math.atan2(dy, dx);
        const turnSpeed = 0.25;
        const currentAngle = Math.atan2(hl.vy, hl.vx);

        let diff = angle - currentAngle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;

        const newAngle = currentAngle + Math.sign(diff) * Math.min(Math.abs(diff), turnSpeed);
        const speed = 11;
        hl.vx = Math.cos(newAngle) * speed;
        hl.vy = Math.sin(newAngle) * speed;
      }

      hl.x += hl.vx;
      hl.y += hl.vy;

      // Collision vs Enemy
      if (target) {
        const dx = target.x - hl.x;
        const dy = target.y - hl.y;
        const rSum = target.radius + 8;
        if (dx * dx + dy * dy < rSum * rSum) {
          this.damageEnemy(target, hl.damage, hl.polarity);
          hl.active = false;

          // Explosion burst
          const color = hl.polarity === Polarity.WHITE ? '#38bdf8' : '#f43f5e';
          for (let k = 0; k < 12; k++) {
            this.pool.spawnParticle(
              hl.x,
              hl.y,
              (Math.random() - 0.5) * 6,
              (Math.random() - 0.5) * 6,
              4,
              color,
              0.05
            );
          }
        }
      }
    }
  }

  private updateParticles() {
    for (const p of this.pool.particles) {
      if (!p.active) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      if (p.alpha <= 0) p.active = false;
    }
  }

  private updateFloatingTexts() {
    for (const ft of this.pool.floatingTexts) {
      if (!ft.active) continue;
      ft.y += ft.vy;
      ft.alpha -= 0.02;
      if (ft.alpha <= 0) ft.active = false;
    }
  }

  private checkCollisions() {
    // 1. Player Bullets vs Enemies
    for (const b of this.pool.bullets) {
      if (!b.active || !b.isPlayer) continue;

      for (const e of this.enemies) {
        if (!e.active) continue;

        const dx = e.x - b.x;
        const dy = e.y - b.y;
        const radiusSum = e.radius + b.radius;
        if (dx * dx + dy * dy < radiusSum * radiusSum) {
          b.active = false;
          e.hitFlashTimer = 3;

          // Polarity Multiplier: Opposite Polarity = 2X DAMAGE! Purple = 1.5X from both!
          let damageMult = 1.0;
          if (e.polarity === Polarity.PURPLE) {
            damageMult = 1.5;
          } else if (e.polarity !== b.polarity) {
            damageMult = 2.0;
          }
          const damage = b.damage * damageMult;

          this.damageEnemy(e, damage, b.polarity);

          // Small spark
          const sparkColor = b.polarity === Polarity.WHITE ? '#38bdf8' : '#fb7185';
          this.pool.spawnParticle(
            b.x,
            b.y,
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 4,
            2.5,
            sparkColor,
            0.1
          );
          break;
        }
      }
    }

    // 2. Enemy Bullets vs Player Core & Graze Radius
    const px = this.player.x;
    const py = this.player.y;
    const invuln = this.player.invulnerableTimer > 0;

    for (const b of this.pool.bullets) {
      if (!b.active || b.isPlayer) continue;

      const dx = px - b.x;
      const dy = py - b.y;
      const distSq = dx * dx + dy * dy;

      const hitSum = this.player.hitboxRadius + b.radius;

      // Core Collision
      if (distSq < hitSum * hitSum) {
        if (b.polarity === this.player.polarity) {
          // ABSORB SAME POLARITY!
          b.active = false;
          this.absorbBullet(b);
        } else {
          // OPPOSITE POLARITY HIT PLAYER!
          if (!invuln) {
            b.active = false;
            this.handlePlayerDeath();
          }
        }
      } else if (!b.grazed && b.polarity !== this.player.polarity) {
        const grazeSum = this.player.grazeRadius + b.radius;
        if (distSq < grazeSum * grazeSum) {
          // Check for active Boss / Mini-boss Vulnerability Window
          let hasVulnWindow = false;
          for (const e of this.enemies) {
            if (e.active && (e.type === 'boss' || e.type === 'midboss')) {
              if ((e.vulnerabilityTimer || 0) > 0 || e.isVulnerableWindow || e.phase >= 2) {
                hasVulnWindow = true;
                break;
              }
            }
          }

          const vulnMult = hasVulnWindow ? 3.0 : 1.0;

          // GRAZE OPPOSITE POLARITY BULLET!
          b.grazed = true;
          this.stats.grazeCount++;
          this.player.laserEnergy = Math.min(
            this.player.maxLaserEnergy,
            this.player.laserEnergy + 1.2 * vulnMult
          );
          const multiplier = Math.max(1, this.stats.chain);
          const scoreGain = Math.round(50 * multiplier * vulnMult);
          this.stats.score += scoreGain;
          soundEngine.playGraze();
          triggerHaptic('graze');

          if (this.rpgStats && this.rpgStats.gravitonDeflector && Math.random() < 0.20) {
            const cb = this.pool.spawnBullet(
              px,
              py - 10,
              (Math.random() - 0.5) * 6,
              -10,
              5,
              this.player.polarity,
              true,
              25,
              'missile',
              '#c084fc'
            );
            if (cb) {
              cb.isHomingMissile = true;
            }
          }

          this.pool.spawnFloatingText(
            px + (Math.random() * 20 - 10),
            py - 15,
            hasVulnWindow ? `GRAZE 3x VULN +${scoreGain}` : `GRAZE +${scoreGain}`,
            hasVulnWindow ? '#facc15' : '#38bdf8',
            hasVulnWindow ? 1.1 : 0.8
          );
        }
      }
    }

    // 3. Player Ship vs Enemies Collision
    if (!invuln) {
      for (const e of this.enemies) {
        if (!e.active) continue;
        const dx = px - e.x;
        const dy = py - e.y;
        const rSum = this.player.radius + e.radius * 0.7;
        if (dx * dx + dy * dy < rSum * rSum) {
          this.handlePlayerDeath();
          break;
        }
      }
    }
  }

  private absorbBullet(b: { x: number; y: number; polarity: Polarity }) {
    this.stats.bulletsAbsorbed++;
    gachaEngine.addStarCrystals(2);
    const yieldMult = this.rpgStats ? this.rpgStats.absorbYieldMult || 1.0 : 1.0;
    this.player.laserEnergy = Math.min(
      this.player.maxLaserEnergy,
      this.player.laserEnergy + 2.5 * yieldMult
    );
    const multiplier = Math.max(1, this.stats.chain);
    this.stats.score += Math.round(100 * multiplier * yieldMult);

    const threshold = Math.max(4, Math.round(8 / yieldMult));
    this.absorbCounter++;
    if (this.absorbCounter >= threshold) {
      this.absorbCounter = 0;
      if (this.player.homingEnergy < 12) {
        this.player.homingEnergy++;
        this.pool.spawnFloatingText(this.player.x, this.player.y - 20, `ENERGY +1`, '#38bdf8', 0.9);
      }
    }

    soundEngine.playAbsorb(this.player.homingEnergy);
    gamepadEngine.playRumble('absorb');

    // Absorb visual effect
    const color = b.polarity === Polarity.WHITE ? '#38bdf8' : '#e11d48';
    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      this.pool.spawnParticle(
        b.x,
        b.y,
        Math.cos(angle) * 3,
        Math.sin(angle) * 3,
        3,
        color,
        0.08,
        true
      );
    }
  }

  private damageEnemy(e: Enemy, damage: number, shotPolarity: Polarity) {
    if (e.phaseTransitioning) return;

    if (e.type === 'boss' && e.phaseHp !== undefined && e.phaseMaxHp) {
      e.phaseHp -= damage;
      e.hp -= damage;
      soundEngine.playEnemyHit();

      if (e.phaseHp <= 0) {
        if (e.phase < (e.maxPhases || 3)) {
          // Advance to next phase
          e.phase++;
          e.phaseHp = e.phaseMaxHp[e.phase - 1];
          e.phaseTransitioning = true;
          e.phaseTimer = 100; // ~1.6s transition duration

          // Clear all enemy bullets on screen for fair phase switch
          for (const b of this.pool.bullets) {
            if (!b.isPlayer && b.active) {
              b.active = false;
              this.stats.score += 50;
              this.pool.spawnParticle(b.x, b.y, 0, -2, 3, '#38bdf8', 0.08, true);
            }
          }

          // Screen shake & sfx
          this.screenShake = 25;
          soundEngine.playBossWarning();

          const phaseMsg =
            e.phase === 2
              ? 'PHASE 2: MECHA OVERDRIVE ENGAGED!'
              : 'FINAL PHASE: TOTAL MATRIX COLLAPSE!';

          this.pool.spawnFloatingText(
            this.width / 2,
            180,
            phaseMsg,
            e.phase === 3 ? '#ef4444' : '#f59e0b',
            1.6
          );

          // Explosive particle burst across boss body
          for (let i = 0; i < 60; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 9 + 2;
            this.pool.spawnParticle(
              e.x + (Math.random() - 0.5) * e.width,
              e.y + (Math.random() - 0.5) * e.height,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed,
              Math.random() * 5 + 2,
              e.phase === 3 ? '#f43f5e' : '#a855f7',
              0.04,
              true
            );
          }
          return;
        } else {
          // Final phase depleted!
          e.active = false;
          this.destroyEnemy(e, shotPolarity);
        }
      }
      return;
    }

    e.hp -= damage;
    soundEngine.playEnemyHit();

    if (e.hp <= 0) {
      e.active = false;
      this.destroyEnemy(e, shotPolarity);
    }
  }

  private destroyEnemy(e: Enemy, shotPolarity: Polarity) {
    this.stats.enemiesDestroyed++;
    this.player.laserEnergy = Math.min(
      this.player.maxLaserEnergy,
      this.player.laserEnergy + 6.0
    );
    soundEngine.playExplosion(e.type === 'boss' || e.type === 'midboss');

    // Score Calculation & Opposite Polarity Bonus
    const isOpposite = e.polarity !== shotPolarity;
    const baseScore = e.scoreValue;
    const polarityBonus = isOpposite ? 2.0 : 1.0;

    // Vampiric Shield Siphon RPG Mechanic
    if (isOpposite && this.rpgStats && this.rpgStats.vampiricShield) {
      this.rpgStats.vampiricKillCount = (this.rpgStats.vampiricKillCount || 0) + 1;
      if (this.rpgStats.vampiricKillCount >= 20) {
        this.rpgStats.vampiricKillCount = 0;
        this.player.shield = Math.min(this.rpgStats.maxShields || 3, (this.player.shield || 0) + 1);
        this.pool.spawnFloatingText(
          this.player.x,
          this.player.y - 25,
          'VOID SIPHON: SHIELD RECHARGED!',
          '#38bdf8',
          1.3
        );
      }
    }

    // COMBO ENGINE TRACKING
    this.player.comboCount = (this.player.comboCount || 0) + 1;
    if (this.player.comboCount > (this.player.maxCombo || 0)) {
      this.player.maxCombo = this.player.comboCount;
    }
    this.stats.combo = this.player.comboCount;
    if (this.player.comboCount > (this.stats.maxCombo || 0)) {
      this.stats.maxCombo = this.player.comboCount;
    }

    // Reset Combo Decay Timer (180 ticks = ~3 seconds at 60fps)
    this.player.comboTimer = this.player.comboMaxTimer || 180;

    // Dynamic Score Multiplier Tier
    let comboMult = 1.0;
    if (this.player.comboCount >= 50) {
      comboMult = 5.0 + (this.player.comboCount - 50) * 0.1;
    } else if (this.player.comboCount >= 35) {
      comboMult = 4.0;
    } else if (this.player.comboCount >= 20) {
      comboMult = 3.0;
    } else if (this.player.comboCount >= 10) {
      comboMult = 2.0;
    } else if (this.player.comboCount >= 5) {
      comboMult = 1.5;
    }
    this.player.comboMultiplier = comboMult;

    // Player Stat Growth (Damage Boost: up to +200% / 3.0x ATK)
    this.player.comboDamageMult = 1.0 + Math.min(2.0, this.player.comboCount * 0.03);

    // Milestone Floating Feedback & Voice-Over Announcer
    if (this.player.comboCount % 5 === 0) {
      const milestoneText = `BARRAGE COMBO x${this.player.comboCount}! (${comboMult.toFixed(1)}x SCORE | +${Math.round((this.player.comboDamageMult - 1) * 100)}% ATK)`;
      this.pool.spawnFloatingText(e.x, e.y - 32, milestoneText, '#f43f5e', 1.35);
      soundEngine.playComboAnnouncer(this.player.comboCount);
    }

    // Chain Engine (Bullet-H3ll 3-Group Rule)
    if (this.chainGroupPolarity === null || this.chainGroupPolarity !== e.polarity) {
      if (this.chainGroupPolarity !== null) {
        // Switch polarity reset group count
        this.chainGroupPolarity = e.polarity;
        this.chainGroupCount = 1;
      } else {
        this.chainGroupPolarity = e.polarity;
        this.chainGroupCount = 1;
      }
    } else {
      this.chainGroupCount++;
      if (this.chainGroupCount === 3) {
        this.chainGroupCount = 0;
        this.stats.chain++;
        if (this.stats.chain > this.stats.maxChain) {
          this.stats.maxChain = this.stats.chain;
        }

        this.pool.spawnFloatingText(
          e.x,
          e.y - 20,
          `CHAIN ${this.stats.chain}x!`,
          '#f59e0b',
          1.3
        );
      }
    }

    const chainMult = Math.max(1, Math.min(16, Math.pow(2, Math.floor(this.stats.chain / 2))));
    const finalScore = Math.floor(baseScore * polarityBonus * chainMult * comboMult);
    this.stats.score += finalScore;

    // Award Gacha Star Crystals
    const crystalsEarned = Math.max(10, Math.floor(baseScore / 20));
    gachaEngine.addStarCrystals(crystalsEarned);

    this.pool.spawnFloatingText(
      e.x,
      e.y,
      `+${finalScore} (${comboMult.toFixed(1)}x)`,
      isOpposite ? '#fbbf24' : '#ffffff',
      1.0
    );

    // Screen Shake & Debris Particle Explosion
    this.screenShake = e.type === 'boss' ? 25 : e.type === 'midboss' ? 15 : 6;
    const particleCount = e.type === 'boss' ? 80 : e.type === 'midboss' ? 40 : 18;
    const particleColor =
      e.polarity === Polarity.WHITE
        ? '#38bdf8'
        : e.polarity === Polarity.BLACK
        ? '#e11d48'
        : '#a855f7';

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * (e.type === 'boss' ? 10 : 5) + 1;
      this.pool.spawnParticle(
        e.x,
        e.y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        Math.random() * 4 + 2,
        particleColor,
        0.03,
        true
      );
    }

    // Clear bullets on Boss death
    if (e.type === 'boss' || e.type === 'midboss') {
      gamepadEngine.playRumble('boss_kill');
    }
    if (e.type === 'boss') {
      this.lastBossPosition = { x: e.x, y: e.y };
      this.screenShake = 30;
      this.stageClearDelayTimer = 110;
      if (this.player) {
        this.player.invulnerableTimer = 180;
      }

      for (const b of this.pool.bullets) {
        if (!b.isPlayer && b.active) {
          b.active = false;
          this.stats.score += 50;
          this.pool.spawnParticle(b.x, b.y, 0, -2, 3, '#f59e0b', 0.05, true);
        }
      }

      this.pool.spawnFloatingText(
        this.width / 2,
        this.height / 2 - 40,
        e.bossName ? `${e.bossName} NEUTRALIZED!` : 'BOSS DESTROYED!',
        '#34d399',
        1.8
      );
    }

    // RANDOM POWERUP DROP MECHANIC
    let dropChance = 0;
    if (e.type === 'drone') dropChance = 0.25;
    else if (e.type === 'scout') dropChance = 0.38;
    else if (e.type === 'cruiser') dropChance = 0.65;
    else if (e.type === 'heavy' || e.type === 'phantom') dropChance = 1.0;
    else if (e.type === 'midboss' || e.type === 'boss') dropChance = 1.0;

    if (Math.random() < dropChance) {
      const types: PowerUpType[] = ['POWER', 'POWER', 'SPEED', 'SPEED', 'LASER', 'MISSILE', 'WAVE', 'DRONE', 'SHIELD', 'ENERGY'];
      const chosenType = types[Math.floor(Math.random() * types.length)];

      if (e.type === 'midboss' || e.type === 'boss') {
        this.pool.spawnPowerUp(e.x - 18, e.y, 'POWER', -2, -1);
        this.pool.spawnPowerUp(e.x + 18, e.y, 'SPEED', 2, -1);
        this.pool.spawnPowerUp(e.x, e.y - 12, chosenType, 0, -2);
      } else {
        this.pool.spawnPowerUp(e.x, e.y, chosenType);
      }

      // Distinct Drop Burst Effect
      const dropColors: Record<PowerUpType, string> = {
        POWER: '#f59e0b',
        SPEED: '#38bdf8',
        LASER: '#10b981',
        MISSILE: '#ef4444',
        WAVE: '#a855f7',
        DRONE: '#e2e8f0',
        SHIELD: '#facc15',
        ENERGY: '#ec4899',
      };
      const dropColor = dropColors[chosenType] || '#f59e0b';
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const spd = Math.random() * 5 + 2;
        this.pool.spawnParticle(e.x, e.y, Math.cos(a) * spd, Math.sin(a) * spd, 4, dropColor, 0.04, true);
      }
      this.pool.spawnFloatingText(e.x, e.y - 18, `SUPPLY DROP: ${chosenType}`, dropColor, 1.1);
    }
  }

  private handlePlayerDeath() {
    if (this.player.shield > 0) {
      this.player.shield--;
      this.player.invulnerableTimer = 60;
      this.screenShake = 15;
      soundEngine.playAbsorb(12);
      this.pool.spawnFloatingText(this.player.x, this.player.y - 20, 'SHIELD BARRIER ABSORBED HIT!', '#facc15', 1.3);
      for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 6 + 2;
        this.pool.spawnParticle(this.player.x, this.player.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 4, '#facc15', 0.05, true);
      }
      return;
    }

    this.player.lives--;
    this.player.powerLevel = Math.max(1, (this.player.powerLevel || 1) - 1);
    this.player.fireSpeedLevel = Math.max(1, (this.player.fireSpeedLevel || 1) - 1);
    this.player.comboCount = 0;
    this.player.comboTimer = 0;
    this.player.comboMultiplier = 1.0;
    this.player.comboDamageMult = 1.0;
    this.stats.combo = 0;
    this.stats.chain = 0; // Chain reset on death
    this.chainGroupCount = 0;
    this.chainGroupPolarity = null;
    this.screenShake = 20;

    soundEngine.playPlayerDeath();
    gamepadEngine.playRumble('hit');

    // Death explosion particles
    for (let i = 0; i < 50; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      this.pool.spawnParticle(
        this.player.x,
        this.player.y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        4,
        '#f43f5e',
        0.03,
        true
      );
    }

    if (this.player.lives <= 0) {
      this.state = GameState.GAME_OVER;
      this.saveHighScore();
      soundEngine.stopMusic();
    } else {
      // Respawn with invulnerability
      this.player.x = this.width / 2;
      this.player.y = this.height - 100;
      this.player.invulnerableTimer = 120;
    }
  }

  private manageStageTimeline() {
    // Stage clear celebratory delay handling
    if (this.stageClearDelayTimer > 0) {
      this.stageClearDelayTimer--;
      if (this.stageClearDelayTimer % 6 === 0 && this.lastBossPosition) {
        const bx = this.lastBossPosition.x + (Math.random() - 0.5) * 140;
        const by = this.lastBossPosition.y + (Math.random() - 0.5) * 140;
        soundEngine.playEnemyHit();
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = Math.random() * 9 + 2;
          this.pool.spawnParticle(
            bx,
            by,
            Math.cos(a) * spd,
            Math.sin(a) * spd,
            Math.random() * 5 + 2,
            Math.random() > 0.5 ? '#f43f5e' : '#f59e0b',
            0.04,
            true
          );
        }
      }
      if (this.stageClearDelayTimer === 0) {
        this.stageClear();
      }
      return;
    }

    // Stage wave spawner
    if (this.activeBoss && this.activeBoss.active) return;

    const stage = this.stats.stage;

    if (this.stageTimer === 60) {
      // Wave 1: Vanguard Interceptor, Drone, Plasma Weaver & Quantum Strider Squadrons
      for (let i = 0; i < 6; i++) {
        setTimeout(() => {
          const type = stage >= 7 && i % 2 === 1 ? 'quantum_strider' : stage >= 4 && i % 2 === 1 ? 'weaver' : i % 3 === 0 ? 'interceptor' : 'drone';
          this.spawnEnemy(
            80 + i * 85,
            -30,
            0,
            2.2,
            i % 2 === 0 ? Polarity.WHITE : Polarity.BLACK,
            type,
            45 + stage * 15,
            250
          );
        }, i * 200);
      }
    } else if (this.stageTimer === 300) {
      // Wave 2: Scout Dart, Stealth Bomber, Vortex Warp Orb & Astral Drake Wing
      for (let i = 0; i < 6; i++) {
        const pol = i % 3 === 0 ? Polarity.WHITE : i % 3 === 1 ? Polarity.BLACK : Polarity.PURPLE;
        const sType = stage >= 8 && i % 3 === 2 ? 'astral_drake' : stage >= 5 && i % 3 === 2 ? 'warp_orb' : i % 2 === 0 ? 'scout' : 'bomber';
        this.spawnEnemy(60 + i * 80, -40, i % 2 === 0 ? 1.5 : -1.5, 1.8, pol, sType, 80 + stage * 25, 600, 35);
      }
    } else if (this.stageTimer === 600) {
      // Wave 3: Stealth Phantoms, Spectres, Pulse Sentinels & Hyper Beamers
      this.spawnEnemy(120, -50, 0, 1.5, Polarity.PURPLE, stage >= 9 ? 'hyper_beamer' : 'phantom', 180 + stage * 30, 1200, 30);
      this.spawnEnemy(this.width - 120, -50, 0, 1.5, Polarity.PURPLE, 'spectre', 200 + stage * 30, 1400, 25);
      if (stage >= 4) {
        this.spawnEnemy(this.width / 2, -60, 0, 1.2, Polarity.WHITE, 'sentinel', 300 + stage * 40, 1600, 28);
      } else if (stage >= 2) {
        this.spawnEnemy(this.width / 2, -60, 0, 1.2, Polarity.WHITE, 'interceptor', 120, 800, 30);
      }
    } else if (this.stageTimer === 1000) {
      // =========================================================
      // MID-BOSS MIDWAY THROUGH EVERY LEVEL (ELITE NEW DESIGNS)
      // =========================================================
      soundEngine.playBossWarning();

      let midName = 'AEGIS VANGUARD HYDRA';
      let midTitle = 'ELITE CORVETTE SIEGE DRONE';
      let midPolarity = Polarity.WHITE;
      let midHp = 950;

      if (stage === 2) {
        midName = 'SPECTRE ARCHON SHADOW-BLADE';
        midTitle = 'ELITE PHANTOM ASSASSIN CRUISER';
        midPolarity = Polarity.BLACK;
        midHp = 1350;
      } else if (stage === 3) {
        midName = 'VOID TITAN ZERO-CARRIER';
        midTitle = 'ELITE CARRIER DREADNOUGHT';
        midPolarity = Polarity.PURPLE;
        midHp = 1850;
      } else if (stage === 4) {
        midName = 'SOL-IGNITER HYPERION';
        midTitle = 'ELITE SOLAR PLASMA CRUISER';
        midPolarity = Polarity.WHITE;
        midHp = 2400;
      } else if (stage === 5) {
        midName = 'NEURAL-CORE OVERLORD';
        midTitle = 'CYBERNETIC MATRIX ASSASSIN';
        midPolarity = Polarity.BLACK;
        midHp = 3100;
      } else if (stage === 6) {
        midName = 'ECLIPSE NEMESIS HARBINGER';
        midTitle = 'DARK EVENT HORIZON TITAN';
        midPolarity = Polarity.PURPLE;
        midHp = 3900;
      } else if (stage === 7) {
        midName = 'CHRONOS-VOID STRIDER';
        midTitle = 'QUANTUM TIME-WARP CRUISER';
        midPolarity = Polarity.WHITE;
        midHp = 4800;
      } else if (stage === 8) {
        midName = 'ASTRAL DRAKE OMEGA';
        midTitle = 'STAR-FORGED COSMIC DRAGON';
        midPolarity = Polarity.BLACK;
        midHp = 5800;
      } else {
        midName = 'SINGULARITY ARCHON ARCH-GOD';
        midTitle = 'REALITY-WARPING VOID TITAN';
        midPolarity = Polarity.PURPLE;
        midHp = 7000;
      }

      this.pool.spawnFloatingText(
        this.width / 2,
        180,
        `MID-BOSS WARNING: ${midName}`,
        '#f59e0b',
        1.5
      );

      this.spawnEnemy(this.width / 2, -90, 0, 1.2, midPolarity, 'midboss', midHp, 12000, 22);
    } else if (this.stageTimer === 1450) {
      // Wave 5: Armored Siege Fleet (Cruisers, Heavy Fortresses, Dreadnoughts & Elite Units)
      this.spawnEnemy(140, -60, 0, 1.2, Polarity.WHITE, stage >= 7 ? 'quantum_strider' : stage >= 4 ? 'weaver' : 'cruiser', 380 + stage * 40, 2200, 30);
      this.spawnEnemy(this.width - 140, -60, 0, 1.2, Polarity.BLACK, stage >= 8 ? 'astral_drake' : stage >= 5 ? 'warp_orb' : 'cruiser', 380 + stage * 40, 2200, 30);
      this.spawnEnemy(this.width / 2, -80, 0, 1.0, Polarity.PURPLE, stage >= 9 ? 'hyper_beamer' : stage >= 6 ? 'sentinel' : 'dreadnought', 650 + stage * 50, 4500, 25);
    } else if (this.stageTimer === 1900 && !this.activeBoss) {
      // Main Boss Spawn
      soundEngine.playBossWarning();
      soundEngine.setBossMusic(true);

      let bossName = 'AEGIS TITAN-CORE';
      let bossTitle = 'HEAVY ARMORED MECHA SIEGE DREADNOUGHT';
      let bossPolarity = Polarity.WHITE;
      let phaseMaxHps = [900, 1100, 1400];

      if (this.stats.stage === 2) {
        bossName = 'VOIR-ARCHON VORTEX MONARCH';
        bossTitle = 'BIOMECHANICAL SCOURGE LEVIATHAN';
        bossPolarity = Polarity.BLACK;
        phaseMaxHps = [1200, 1500, 1800];
      } else if (this.stats.stage === 3) {
        bossName = 'CHRONO OMEGA GOD-ENGINE';
        bossTitle = 'QUANTUM VOID REALITY MATRIX';
        bossPolarity = Polarity.PURPLE;
        phaseMaxHps = [1600, 2000, 2600];
      } else if (this.stats.stage === 4) {
        bossName = 'PROMETHEAN SUN-COLOSSUS';
        bossTitle = 'CORONAL SUPERNOVA BEHEMOTH';
        bossPolarity = Polarity.WHITE;
        phaseMaxHps = [2000, 2600, 3200];
      } else if (this.stats.stage === 5) {
        bossName = 'OMNISCIENT SINGULARITY PRIME';
        bossTitle = 'SUPREME CYBERNETIC OVERMIND';
        bossPolarity = Polarity.BLACK;
        phaseMaxHps = [2500, 3200, 4000];
      } else if (this.stats.stage === 6) {
        bossName = 'VOID-GOD RAGNAROK ULTIMATE';
        bossTitle = 'FINAL COSMIC EXISTENCE DESTROYER';
        bossPolarity = Polarity.PURPLE;
        phaseMaxHps = [3200, 4000, 5000];
      } else if (this.stats.stage === 7) {
        bossName = 'CHRONO-TEMPEST TIME-LORD';
        bossTitle = 'TEMPORAL MATRIX ARCH-RULER';
        bossPolarity = Polarity.WHITE;
        phaseMaxHps = [3800, 4800, 6000];
      } else if (this.stats.stage === 8) {
        bossName = 'CELESTIAL COSMOS-DRAGON ARCHON';
        bossTitle = 'STELLAR NEBULA DEITY';
        bossPolarity = Polarity.BLACK;
        phaseMaxHps = [4600, 5800, 7200];
      } else {
        bossName = 'OMEGA GOD PRIME - CREATION & VOID';
        bossTitle = 'THE ULTIMATE COSMIC OVERLORD';
        bossPolarity = Polarity.PURPLE;
        phaseMaxHps = [5500, 7000, 9000];
      }

      const totalHp = phaseMaxHps.reduce((a, b) => a + b, 0);
      this.bossMaxHp = totalHp;

      this.activeBoss = this.spawnEnemy(
        this.width / 2,
        -130,
        0,
        1.5,
        bossPolarity,
        'boss',
        totalHp,
        35000,
        20
      );

      this.activeBoss.maxPhases = 3;
      this.activeBoss.phase = 1;
      this.activeBoss.phaseMaxHp = phaseMaxHps;
      this.activeBoss.phaseHp = phaseMaxHps[0];
      this.activeBoss.bossName = bossName;
      this.activeBoss.bossTitle = bossTitle;

      this.pool.spawnFloatingText(
        this.width / 2,
        200,
        `WARNING: ${bossName}`,
        '#f43f5e',
        1.6
      );
    }
  }

  private stageClear() {
    this.activeBoss = null;
    this.stageClearDelayTimer = 0;
    this.lastBossPosition = null;
    soundEngine.setBossMusic(false);

    // AUTO-RESET HULL RESERVES & SHIELDS TO MAXIMUM CAPACITY UPON CLEARING SECTOR BOSS
    const equippedStats = gachaEngine.getEquippedStats();
    const maxShields = (this.rpgStats ? this.rpgStats.maxShields || 3 : 3) + (equippedStats.shieldBonus || 0);

    if (this.player) {
      this.player.lives = 5; // Reset Hull Reserves to max capacity (5 lives)
      this.player.hullIntegrity = 100; // Reset Hull Integrity to 100%
      this.player.thermalLoad = 0; // Reset reactor thermal stress
      this.player.shield = Math.max(3, maxShields); // Fully restore Aegis Shields
    }

    // Stage Clear Gacha Rewards
    gachaEngine.addStarCrystals(2000);
    gachaEngine.state.warpBeacons += 2;
    gachaEngine.saveState();

    if (this.stats.stage >= 9) {
      this.state = GameState.VICTORY;
      this.saveHighScore();
      soundEngine.playPowerUp();
    } else {
      // Generate 3 random RPG upgrades offered to player
      this.offeredUpgrades = generateRandomStageUpgrades(this.acquiredUpgrades.map((u) => u.id));
      this.selectedUpgradeId = null;
      this.state = GameState.STAGE_CLEAR;
      soundEngine.playPowerUp();
    }
  }

  public applyUpgrade(upgradeId: string) {
    const upgrade = this.offeredUpgrades.find((u) => u.id === upgradeId);
    if (!upgrade) return;

    this.selectedUpgradeId = upgradeId;
    upgrade.applyEffect(this);
    this.acquiredUpgrades.push(upgrade);
    soundEngine.playPowerUp();

    // Visual & Particle feedback
    if (this.player) {
      this.pool.spawnFloatingText(
        this.player.x,
        this.player.y - 30,
        `UPGRADE APPLIED: ${upgrade.title.toUpperCase()}`,
        '#38bdf8',
        1.5
      );
      for (let i = 0; i < 35; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = Math.random() * 7 + 2;
        this.pool.spawnParticle(
          this.player.x,
          this.player.y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          4,
          '#38bdf8',
          0.04,
          true
        );
      }
    }
  }

  public nextStage() {
    this.stats.stage++;
    this.stageTimer = 0;
    this.stageClearDelayTimer = 0;
    this.lastBossPosition = null;
    this.activeBoss = null;
    this.pool.resetAll();
    this.enemies = [];
    this.state = GameState.PLAYING;

    // REPAIR HULL RESERVES & SHIELDS TO MAX AT THE BEGINNING OF EACH SECTOR
    const equippedStats = gachaEngine.getEquippedStats();
    const maxShields = (this.rpgStats ? this.rpgStats.maxShields || 3 : 3) + (equippedStats.shieldBonus || 0);

    if (this.player) {
      this.player.lives = 5; // Restore Hull Reserves to max capacity (5 lives)
      this.player.hullIntegrity = 100; // Restore Hull Integrity to 100%
      this.player.thermalLoad = 0; // Reset reactor thermal stress
      this.player.shield = Math.max(3, maxShields); // Fully restore Aegis Shields
      this.player.invulnerableTimer = 120; // Sector entry grace invulnerability (2 seconds)

      soundEngine.playPowerUp();
      gamepadEngine.playRumble('powerup');

      // Floating announcement of hull repair
      this.pool.spawnFloatingText(
        this.player.x,
        this.player.y - 35,
        `SECTOR 0${this.stats.stage} ENTRY: HULL RESERVES & SHIELDS MAX REPAIRED!`,
        '#34d399',
        1.6
      );

      // Glowing repair particle ring burst
      for (let i = 0; i < 40; i++) {
        const angle = (i / 40) * Math.PI * 2;
        const speed = Math.random() * 6 + 2;
        this.pool.spawnParticle(
          this.player.x,
          this.player.y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          4,
          '#34d399',
          0.04,
          true
        );
      }
    }
  }

  public getSectorProgressInfo() {
    const stage = this.stats.stage;

    // Sector Names
    const sectorNames: Record<number, string> = {
      1: 'NEBULA PRIME',
      2: 'ASTEROID CRADLE',
      3: 'HYPERSPACE VECTOR',
      4: 'SOLAR CORE SUPERNOVA',
      5: 'CYBER MATRIX OVERMIND',
      6: 'EVENT HORIZON VOID',
      7: 'CHRONO TEMPEST RIFT',
      8: 'ASTRAL COSMOS DRAKE',
      9: 'OMEGA GENESIS REBIRTH',
    };

    // Threat Levels
    const threatLevels: Record<number, { label: string; color: string }> = {
      1: { label: 'LOW DANGER', color: '#34d399' },
      2: { label: 'MODERATE', color: '#38bdf8' },
      3: { label: 'ELEVATED', color: '#facc15' },
      4: { label: 'HIGH THREAT', color: '#f59e0b' },
      5: { label: 'CRITICAL', color: '#fb7185' },
      6: { label: 'SEVERE VOID', color: '#f43f5e' },
      7: { label: 'CHRONO HAZARD', color: '#a855f7' },
      8: { label: 'COSMIC EXTREME', color: '#e11d48' },
      9: { label: 'OMEGA ANNIHILATION', color: '#f43f5e' },
    };

    // Sector Modifiers
    const sectorModifiers: Record<number, string> = {
      1: 'IONIC POLARITY MATRIX',
      2: 'KINETIC DEBRIS FIELD',
      3: 'ZERO-G WARP DRIFT',
      4: 'CORONAL THERMAL RADIANCE',
      5: 'NEURAL SIGNAL NOISE',
      6: 'GRAVITON SINGULARITY PULL',
      7: 'CHRONO TACHYON FLUX',
      8: 'STELLAR DRAGON ATMOSPHERE',
      9: 'COSMIC REBIRTH FIELD',
    };

    const sName = sectorNames[stage] || `SECTOR ${stage}`;
    const tInfo = threatLevels[stage] || { label: 'UNKNOWN DANGER', color: '#38bdf8' };
    const sMod = sectorModifiers[stage] || 'STANDARD POLARITY';

    let progressPercent = 0;
    let waveText = 'WAVE 1: VANGUARD';
    let countdownText = '';

    if (this.activeBoss && this.activeBoss.active) {
      // Boss Phase Progress
      const bossHp = Math.max(0, this.activeBoss.hp);
      const bossMax = this.bossMaxHp || this.activeBoss.maxHp || 1000;
      const bossHealthRatio = Math.max(0, Math.min(1, bossHp / bossMax));
      progressPercent = Math.min(100, Math.floor(75 + (1 - bossHealthRatio) * 25));

      const isMid = this.activeBoss.type === 'midboss';
      waveText = isMid ? 'MID-BOSS ENGAGED' : 'SECTOR BOSS ENGAGED';
      countdownText = `${Math.floor(bossHealthRatio * 100)}% BOSS HP`;
    } else {
      // Stage timer based progress (0 to 1900)
      progressPercent = Math.min(75, Math.floor((this.stageTimer / 1900) * 75));

      if (this.stageTimer < 300) {
        waveText = 'WAVE 1: VANGUARD';
        const secLeft = Math.ceil((1000 - this.stageTimer) / 60);
        countdownText = `MID-BOSS IN ${secLeft}s`;
      } else if (this.stageTimer < 600) {
        waveText = 'WAVE 2: INTERCEPTORS';
        const secLeft = Math.ceil((1000 - this.stageTimer) / 60);
        countdownText = `MID-BOSS IN ${secLeft}s`;
      } else if (this.stageTimer < 1000) {
        waveText = 'WAVE 3: PHANTOM FLEET';
        const secLeft = Math.ceil((1000 - this.stageTimer) / 60);
        countdownText = `MID-BOSS IN ${secLeft}s`;
      } else if (this.stageTimer < 1450) {
        waveText = 'WAVE 4: HEAVY ARMADA';
        const secLeft = Math.ceil((1900 - this.stageTimer) / 60);
        countdownText = `MAIN BOSS IN ${secLeft}s`;
      } else {
        waveText = 'WAVE 5: SIEGE FLEET';
        const secLeft = Math.ceil((1900 - this.stageTimer) / 60);
        countdownText = `BOSS IMMINENT (${secLeft}s)`;
      }
    }

    return {
      sectorNumber: stage,
      sectorName: sName,
      threatLevelLabel: tInfo.label,
      threatLevelColor: tInfo.color,
      sectorModifier: sMod,
      progressPercent,
      currentWaveText: waveText,
      countdownText,
      enemiesCount: this.enemies.filter((e) => e.active).length,
    };
  }

  public getScreenShakeOffset(): Vector2D {
    if (this.screenShake <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.screenShake,
      y: (Math.random() - 0.5) * this.screenShake,
    };
  }
}

export const gameEngine = new GameEngine();
