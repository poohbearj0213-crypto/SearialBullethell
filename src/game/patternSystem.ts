/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Polarity, Bullet, Enemy } from '../types';
import {
  PatternDefinition,
  EmitterConfig,
  BulletConfig,
  PolarityOption,
  CurveType,
} from '../types';
import { ObjectPool } from './objectPool';

// --- HELPER UTILITIES ---

export function resolvePolarity(
  option: PolarityOption | undefined,
  hostPolarity: Polarity,
  countIndex = 0
): Polarity {
  // Blue enemies ONLY ever shoot Blue (WHITE) bullets
  if (hostPolarity === Polarity.WHITE) {
    return Polarity.WHITE;
  }

  // Red enemies ONLY ever shoot Red (BLACK) bullets
  if (hostPolarity === Polarity.BLACK) {
    return Polarity.BLACK;
  }

  // Purple enemies shoot BOTH Blue and Red bullets
  if (hostPolarity === Polarity.PURPLE) {
    if (option === 'WHITE' || (option as unknown) === Polarity.WHITE) return Polarity.WHITE;
    if (option === 'BLACK' || (option as unknown) === Polarity.BLACK) return Polarity.BLACK;
    if (option === 'OPPOSITE') {
      return countIndex % 2 === 0 ? Polarity.BLACK : Polarity.WHITE;
    }
    if (option === 'ALTERNATE' || option === 'SAME' || !option) {
      return countIndex % 2 === 0 ? Polarity.WHITE : Polarity.BLACK;
    }
    if (option === 'RANDOM') {
      return Math.random() > 0.5 ? Polarity.WHITE : Polarity.BLACK;
    }
    return countIndex % 2 === 0 ? Polarity.WHITE : Polarity.BLACK;
  }

  return Polarity.WHITE;
}

export function evalCurve(ratio: number, curve: CurveType = 'linear'): number {
  const t = Math.max(0, Math.min(1, ratio));
  switch (curve) {
    case 'easeIn':
      return t * t;
    case 'easeOut':
      return t * (2 - t);
    case 'sine':
      return Math.sin(t * Math.PI * 0.5);
    case 'decelThenAccel':
      // Dips near middle then shoots up
      return t < 0.5 ? 1 - t * 1.8 : (t - 0.5) * 2;
    case 'exponential':
      return Math.pow(t, 3);
    case 'linear':
    default:
      return t;
  }
}

// --- RUNTIME PATTERN EXECUTION ENGINE ---

export class PatternRunner {
  public pattern: PatternDefinition;
  public frameCounter = 0;
  public emitterStates: Map<
    number,
    {
      lastFireTick: number;
      currentAngle: number;
      shotCount: number;
      orbitalAngle: number;
    }
  > = new Map();

  constructor(pattern: PatternDefinition) {
    this.pattern = pattern;
    this.initEmitters(this.pattern.emitters);
  }

  private initEmitters(emitters: EmitterConfig[], startIndex = 0) {
    emitters.forEach((e, idx) => {
      const id = startIndex + idx;
      this.emitterStates.set(id, {
        lastFireTick: -(e.delay || 0),
        currentAngle: e.startAngle || 0,
        shotCount: 0,
        orbitalAngle: e.orbitalAngle || 0,
      });
      if (e.children && e.children.length > 0) {
        this.initEmitters(e.children, (id + 1) * 100);
      }
    });
  }

  public update(
    host: Enemy,
    pool: ObjectPool,
    playerX: number,
    playerY: number,
    enemies: Enemy[]
  ) {
    this.frameCounter++;

    // Process Timed Actions
    if (this.pattern.actions) {
      for (const action of this.pattern.actions) {
        const actionTick = action.tick;
        const currentTick = this.pattern.loopFrames
          ? this.frameCounter % this.pattern.loopFrames
          : this.frameCounter;

        if (currentTick === actionTick) {
          if (action.action === 'change_polarity') {
            host.polarity = resolvePolarity(action.polarity, host.polarity);
          } else if (action.action === 'fire_emitter' && action.emitterConfig) {
            this.fireSingleEmitter(action.emitterConfig, host, pool, playerX, playerY, enemies, 999);
          }
        }
      }
    }

    // Process Emitters
    this.updateEmitters(this.pattern.emitters, host, pool, playerX, playerY, enemies, 0);

    // Loop check
    if (this.pattern.loopFrames && this.frameCounter >= this.pattern.loopFrames) {
      if (this.pattern.repeat !== false) {
        this.frameCounter = 0;
      }
    }
  }

  private updateEmitters(
    emitters: EmitterConfig[],
    host: Enemy,
    pool: ObjectPool,
    playerX: number,
    playerY: number,
    enemies: Enemy[],
    baseKey: number
  ) {
    emitters.forEach((emitter, idx) => {
      const emitterKey = baseKey + idx;
      const state = this.emitterStates.get(emitterKey);
      if (!state) return;

      // Update orbital angle for emitter
      if (emitter.orbitalRadius && emitter.orbitalSpeed) {
        state.orbitalAngle += emitter.orbitalSpeed;
      }

      // Check firing interval
      const interval = emitter.interval || 10;
      const delay = emitter.delay || 0;

      if (this.frameCounter >= delay) {
        const activeTicks = this.frameCounter - delay;
        if (!emitter.duration || activeTicks <= emitter.duration) {
          if (activeTicks % interval === 0) {
            this.fireSingleEmitter(emitter, host, pool, playerX, playerY, enemies, emitterKey);
          }
        }
      }

      // Process Child Emitters
      if (emitter.children) {
        this.updateEmitters(
          emitter.children,
          host,
          pool,
          playerX,
          playerY,
          enemies,
          (emitterKey + 1) * 100
        );
      }
    });
  }

  private fireSingleEmitter(
    emitter: EmitterConfig,
    host: Enemy,
    pool: ObjectPool,
    playerX: number,
    playerY: number,
    enemies: Enemy[],
    emitterKey: number
  ) {
    const state = this.emitterStates.get(emitterKey) || {
      lastFireTick: 0,
      currentAngle: emitter.startAngle || 0,
      shotCount: 0,
      orbitalAngle: emitter.orbitalAngle || 0,
    };

    // Determine Emitter Center Position
    let originX = host.x + (emitter.offsetX || 0);
    let originY = host.y + (emitter.offsetY || 0);

    if (emitter.orbitalRadius) {
      originX += Math.cos(state.orbitalAngle) * emitter.orbitalRadius;
      originY += Math.sin(state.orbitalAngle) * emitter.orbitalRadius;
    }

    const count = emitter.count || 1;
    const speed = emitter.speed || emitter.bullet?.speed || 3.5;
    const bConfig = emitter.bullet || {};

    let baseAngle = state.currentAngle;
    if (emitter.aimedAtPlayer) {
      baseAngle = Math.atan2(playerY - originY, playerX - originX);
    }

    const spreadAngle = emitter.spreadAngle || 0;
    const type = emitter.type || 'point';

    for (let i = 0; i < count; i++) {
      let angle = baseAngle;

      if (type === 'ring' || type === 'spiral') {
        const step = (Math.PI * 2) / count;
        angle = baseAngle + i * step;
      } else if (type === 'cone') {
        const step = count > 1 ? spreadAngle / (count - 1) : 0;
        angle = baseAngle - spreadAngle / 2 + i * step;
      } else if (type === 'flower') {
        const petals = count;
        angle = baseAngle + (i * Math.PI * 2) / petals;
      }

      const bulletPolarity = resolvePolarity(bConfig.polarity, host.polarity, state.shotCount + i);
      const bulletShape = bConfig.shape || 'circle';
      const bulletRadius = bConfig.radius || 4.5;
      const bulletDamage = bConfig.damage || 1;

      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;

      pool.spawnBullet(
        originX,
        originY,
        vx,
        vy,
        bulletRadius,
        bulletPolarity,
        false,
        bulletDamage,
        bulletShape,
        bConfig.color,
        {
          angle,
          speed,
          accel: bConfig.accel,
          accelCurve: bConfig.accelCurve,
          minSpeed: bConfig.minSpeed,
          maxSpeed: bConfig.maxSpeed,
          angularVel: bConfig.angularVel,
          orbitalRadius: bConfig.orbitalRadius,
          orbitalAngle: bConfig.orbitalAngle,
          orbitalSpeed: bConfig.orbitalSpeed,
          orbitalCenterX: originX,
          orbitalCenterY: originY,
          orbitalParentEnemyId: host.id,
          subEmitterConfig: bConfig.subEmitter,
        }
      );
    }

    // Step angle for next fire
    if (emitter.angleStep) {
      state.currentAngle += emitter.angleStep;
    }
    if (emitter.angularVel) {
      state.currentAngle += emitter.angularVel;
    }

    state.shotCount++;
    this.emitterStates.set(emitterKey, state);
  }
}

// --- UPDATE BULLET PATTERN DYNAMICS ---

export function updatePatternBullets(pool: ObjectPool, enemies: Enemy[]) {
  for (const b of pool.bullets) {
    if (!b.active || b.isPlayer) continue;

    b.lifeTimer = (b.lifeTimer || 0) + 1;

    // 1. Angular Velocity (Curved trajectory)
    if (b.angularVel && b.angularVel !== 0) {
      b.angle = (b.angle || Math.atan2(b.vy, b.vx)) + b.angularVel;
      const curSpeed = b.speed || Math.hypot(b.vx, b.vy);
      b.vx = Math.cos(b.angle) * curSpeed;
      b.vy = Math.sin(b.angle) * curSpeed;
    }

    // 2. Acceleration Curves
    if (b.accel && b.accel !== 0) {
      let speed = b.speed || Math.hypot(b.vx, b.vy);

      if (b.accelCurve === 'decelThenAccel') {
        // Slow down first 30 frames, then accelerate
        if (b.lifeTimer < 25) {
          speed *= 0.92;
        } else {
          speed += b.accel;
        }
      } else {
        speed += b.accel;
      }

      if (b.minSpeed !== undefined && speed < b.minSpeed) speed = b.minSpeed;
      if (b.maxSpeed !== undefined && speed > b.maxSpeed) speed = b.maxSpeed;

      b.speed = speed;
      const curAngle = b.angle || Math.atan2(b.vy, b.vx);
      b.vx = Math.cos(curAngle) * speed;
      b.vy = Math.sin(curAngle) * speed;
    }

    // 3. Orbital Parents & Center Tracking
    if (b.orbitalRadius && b.orbitalSpeed) {
      b.orbitalAngle = (b.orbitalAngle || 0) + b.orbitalSpeed;

      let cx = b.orbitalCenterX || b.x;
      let cy = b.orbitalCenterY || b.y;

      if (b.orbitalParentEnemyId) {
        const parent = enemies.find((e) => e.id === b.orbitalParentEnemyId && e.active);
        if (parent) {
          cx = parent.x;
          cy = parent.y;
        }
      }

      b.x = cx + Math.cos(b.orbitalAngle) * b.orbitalRadius;
      b.y = cy + Math.sin(b.orbitalAngle) * b.orbitalRadius;
    }

    // 4. Sub-emitter / Child Bullet Spawning
    if (b.subEmitterConfig) {
      b.subEmitterTimer = (b.subEmitterTimer || 0) + 1;
      const sub = b.subEmitterConfig;

      const triggerTime = sub.triggerTime || 30;
      const interval = sub.interval || 0;

      const shouldTrigger =
        interval > 0
          ? b.subEmitterTimer % interval === 0
          : b.subEmitterTimer === triggerTime;

      if (shouldTrigger) {
        const count = sub.count || 4;
        const subSpeed = sub.speed || 3.0;
        const subPolarity = resolvePolarity(sub.polarity, b.polarity);
        const subShape = sub.shape || 'needle';
        const subRadius = sub.radius || 3.5;

        for (let i = 0; i < count; i++) {
          const angle = (i * Math.PI * 2) / count;
          const svx = Math.cos(angle) * subSpeed;
          const svy = Math.sin(angle) * subSpeed;

          pool.spawnBullet(
            b.x,
            b.y,
            svx,
            svy,
            subRadius,
            subPolarity,
            false,
            1,
            subShape
          );
        }

        // Single trigger sub-emitters cleanup
        if (interval === 0) {
          b.subEmitterConfig = null;
        }
      }
    }
  }
}

// --- 12 HAND-AUTHORED ADVANCED PATTERNS REGISTRY ---

export const PATTERN_CATALOG: Record<string, PatternDefinition> = {
  // 1. Spiral Vortex
  spiral_vortex: {
    id: 'spiral_vortex',
    name: 'Spiral Vortex',
    description: 'Dual-arm accelerating spiral vortex with alternating polarity.',
    loopFrames: 300,
    emitters: [
      {
        id: 'arm1',
        type: 'spiral',
        count: 2,
        speed: 2.2,
        angularVel: 0.08,
        interval: 4,
        bullet: {
          shape: 'needle',
          radius: 4,
          accel: 0.04,
          polarity: 'ALTERNATE',
          color: '#00D1FF',
        },
      },
    ],
  },

  // 2. Flower Burst
  flower_burst: {
    id: 'flower_burst',
    name: 'Blooming Lotus Burst',
    description: 'Multi-tiered blooming lotus ring with child-emitting petal tips.',
    loopFrames: 200,
    emitters: [
      {
        id: 'flower_core',
        type: 'flower',
        count: 8,
        speed: 3.2,
        angleStep: 0.1,
        interval: 35,
        bullet: {
          shape: 'orb',
          radius: 5,
          polarity: 'SAME',
          subEmitter: {
            triggerTime: 30,
            count: 3,
            speed: 2.5,
            polarity: 'OPPOSITE',
            shape: 'needle',
          },
        },
      },
    ],
  },

  // 3. Aimed Dense Stream
  aimed_dense_stream: {
    id: 'aimed_dense_stream',
    name: 'Aimed Precision Stream',
    description: 'High-density alternating stream aimed directly at player.',
    loopFrames: 120,
    emitters: [
      {
        id: 'aimed_nozzle',
        type: 'cone',
        aimedAtPlayer: true,
        count: 3,
        spreadAngle: 0.2,
        speed: 4.8,
        interval: 8,
        bullet: {
          shape: 'needle',
          radius: 3.5,
          polarity: 'ALTERNATE',
          accel: 0.05,
        },
      },
    ],
  },

  // 4. Orbital Shield Dance
  orbital_shield_dance: {
    id: 'orbital_shield_dance',
    name: 'Orbital Shield Dance',
    description: '4 orbital satellite emitters revolving around host firing outwards radial rings.',
    loopFrames: 240,
    emitters: [
      {
        id: 'sat1',
        type: 'ring',
        orbitalRadius: 60,
        orbitalSpeed: 0.04,
        orbitalAngle: 0,
        count: 6,
        speed: 2.8,
        interval: 25,
        bullet: {
          shape: 'orb',
          radius: 4.5,
          polarity: 'WHITE',
        },
      },
      {
        id: 'sat2',
        type: 'ring',
        orbitalRadius: 60,
        orbitalSpeed: 0.04,
        orbitalAngle: Math.PI,
        count: 6,
        speed: 2.8,
        interval: 25,
        bullet: {
          shape: 'orb',
          radius: 4.5,
          polarity: 'BLACK',
        },
      },
    ],
  },

  // 5. Mixed Polarity Curtain
  mixed_polarity_curtain: {
    id: 'mixed_polarity_curtain',
    name: 'Dual Polarity Wave Curtain',
    description: 'Interwoven white and dark needle streams sweeping back and forth.',
    loopFrames: 180,
    emitters: [
      {
        id: 'curtain_left',
        type: 'cone',
        offsetX: -80,
        spreadAngle: 0.6,
        count: 5,
        speed: 3.0,
        angularVel: 0.03,
        interval: 12,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'WHITE',
        },
      },
      {
        id: 'curtain_right',
        type: 'cone',
        offsetX: 80,
        spreadAngle: 0.6,
        count: 5,
        speed: 3.0,
        angularVel: -0.03,
        interval: 12,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'BLACK',
        },
      },
    ],
  },

  // 6. Blooming Lotus Pause
  blooming_lotus: {
    id: 'blooming_lotus',
    name: 'Time-Stasis Lotus',
    description: 'Bullets launch, pause in mid-air, flip polarity, and accelerate towards target.',
    loopFrames: 160,
    emitters: [
      {
        id: 'stasis_ring',
        type: 'ring',
        count: 12,
        speed: 4.0,
        interval: 45,
        bullet: {
          shape: 'orb',
          radius: 5,
          accel: 0.15,
          accelCurve: 'decelThenAccel',
          polarity: 'SAME',
        },
      },
    ],
  },

  // 7. Starlight Burst
  starlight_burst: {
    id: 'starlight_burst',
    name: 'Starlight Burst',
    description: 'Decelerating starburst that spins in place before exploding into sub-needles.',
    loopFrames: 200,
    emitters: [
      {
        id: 'star_emitter',
        type: 'ring',
        count: 10,
        speed: 5.5,
        interval: 50,
        bullet: {
          shape: 'star',
          radius: 6,
          angularVel: 0.04,
          accel: -0.1,
          minSpeed: 0.4,
          polarity: 'ALTERNATE',
          subEmitter: {
            triggerTime: 35,
            count: 4,
            speed: 3.2,
            polarity: 'OPPOSITE',
            shape: 'needle',
          },
        },
      },
    ],
  },

  // 8. Laser Crossfire Grid
  laser_crossfire_grid: {
    id: 'laser_crossfire_grid',
    name: 'Laser Crossfire Grid',
    description: 'Curved high-speed needle grid weaving geometric weave patterns.',
    loopFrames: 150,
    emitters: [
      {
        id: 'grid_left',
        type: 'point',
        offsetX: -100,
        startAngle: 0.2,
        speed: 4.5,
        angularVel: 0.02,
        interval: 6,
        bullet: {
          shape: 'needle',
          radius: 3.5,
          polarity: 'WHITE',
          angularVel: -0.012,
        },
      },
      {
        id: 'grid_right',
        type: 'point',
        offsetX: 100,
        startAngle: Math.PI - 0.2,
        speed: 4.5,
        angularVel: -0.02,
        interval: 6,
        bullet: {
          shape: 'needle',
          radius: 3.5,
          polarity: 'BLACK',
          angularVel: 0.012,
        },
      },
    ],
  },

  // 9. Boss Phase 1: Galaxy
  boss_phase1_galaxy: {
    id: 'boss_phase1_galaxy',
    name: 'Boss Phase 1: Cosmic Galaxy',
    description: 'Central rotating dual-polarity galaxy spiral with crossfire satellites.',
    loopFrames: 300,
    emitters: [
      {
        id: 'galaxy_core',
        type: 'spiral',
        count: 4,
        speed: 3.2,
        angularVel: 0.06,
        interval: 6,
        bullet: {
          shape: 'orb',
          radius: 4.5,
          polarity: 'ALTERNATE',
        },
      },
      {
        id: 'galaxy_sat1',
        type: 'cone',
        orbitalRadius: 90,
        orbitalSpeed: 0.03,
        aimedAtPlayer: true,
        count: 3,
        spreadAngle: 0.3,
        speed: 4.2,
        interval: 30,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'OPPOSITE',
        },
      },
    ],
  },

  // 10. Boss Phase 2: Yin-Yang Twin
  boss_phase2_yin_yang: {
    id: 'boss_phase2_yin_yang',
    name: 'Boss Phase 2: Yin-Yang Twin Arms',
    description: 'Twin spinning arms firing counter-rotating White & Dark orb streams.',
    loopFrames: 240,
    emitters: [
      {
        id: 'yang_arm',
        type: 'spiral',
        offsetX: -40,
        count: 3,
        speed: 3.0,
        angularVel: 0.07,
        interval: 5,
        bullet: {
          shape: 'orb',
          radius: 5,
          polarity: 'WHITE',
        },
      },
      {
        id: 'yin_arm',
        type: 'spiral',
        offsetX: 40,
        count: 3,
        speed: 3.0,
        angularVel: -0.07,
        interval: 5,
        bullet: {
          shape: 'orb',
          radius: 5,
          polarity: 'BLACK',
        },
      },
    ],
  },

  // 11. Boss Phase 3: Chaos Storm
  boss_phase3_chaos_storm: {
    id: 'boss_phase3_chaos_storm',
    name: 'Boss Phase 3: Chaos Storm',
    description: 'Multi-layer storm combining aimed cone traps, wave curtains, and satellite rings.',
    loopFrames: 360,
    emitters: [
      {
        id: 'trap_cone',
        type: 'cone',
        aimedAtPlayer: true,
        count: 7,
        spreadAngle: 0.8,
        speed: 4.5,
        interval: 28,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'OPPOSITE',
        },
      },
      {
        id: 'satellite_ring',
        type: 'ring',
        orbitalRadius: 110,
        orbitalSpeed: -0.05,
        count: 8,
        speed: 2.8,
        interval: 20,
        bullet: {
          shape: 'circle',
          radius: 4.5,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },

  // 12. Celestial Nova Superphase
  celestial_nova_superphase: {
    id: 'celestial_nova_superphase',
    name: 'Celestial Nova Superphase',
    description: '3-phase epic pattern featuring sub-spawners, stasis rings, and polarity inversions.',
    loopFrames: 360,
    emitters: [
      {
        id: 'nova_core',
        type: 'flower',
        count: 12,
        speed: 3.5,
        angularVel: 0.04,
        interval: 30,
        bullet: {
          shape: 'star',
          radius: 5.5,
          polarity: 'ALTERNATE',
          subEmitter: {
            triggerTime: 30,
            count: 3,
            speed: 2.8,
            polarity: 'OPPOSITE',
            shape: 'needle',
          },
        },
      },
    ],
    actions: [
      {
        tick: 120,
        action: 'change_polarity',
        polarity: 'OPPOSITE',
      },
      {
        tick: 240,
        action: 'change_polarity',
        polarity: 'OPPOSITE',
      },
    ],
  },

  // 13. Interceptor Sweep Volley
  interceptor_sweep: {
    id: 'interceptor_sweep',
    name: 'Interceptor Sweep Volley',
    description: 'Rapid angled needle streams sweeping across the battle zone.',
    loopFrames: 120,
    emitters: [
      {
        id: 'sweep_wing',
        type: 'cone',
        aimedAtPlayer: true,
        count: 5,
        spreadAngle: 0.45,
        speed: 4.8,
        angularVel: 0.025,
        interval: 18,
        bullet: {
          shape: 'needle',
          radius: 3.8,
          polarity: 'SAME',
        },
      },
    ],
  },

  // 14. Bomber Cluster Drop
  bomber_cluster_drop: {
    id: 'bomber_cluster_drop',
    name: 'Bomber Cluster Drop',
    description: 'Heavy plasma cluster bombs that detonate in air into radial needle shrapnel.',
    loopFrames: 160,
    emitters: [
      {
        id: 'cluster_bomb',
        type: 'ring',
        count: 4,
        speed: 3.2,
        interval: 40,
        bullet: {
          shape: 'orb',
          radius: 7,
          accel: -0.06,
          minSpeed: 0.2,
          polarity: 'ALTERNATE',
          subEmitter: {
            triggerTime: 32,
            count: 6,
            speed: 3.5,
            polarity: 'OPPOSITE',
            shape: 'needle',
          },
        },
      },
    ],
  },

  // 15. Dreadnought Crossfire Fortress
  dreadnought_crossfire: {
    id: 'dreadnought_crossfire',
    name: 'Dreadnought Crossfire Fortress',
    description: 'Dual orbital cannons delivering heavy overlapping ring barriers.',
    loopFrames: 220,
    emitters: [
      {
        id: 'port_turret',
        type: 'ring',
        offsetX: -50,
        count: 10,
        speed: 3.2,
        interval: 35,
        bullet: {
          shape: 'circle',
          radius: 5,
          polarity: 'WHITE',
        },
      },
      {
        id: 'starboard_turret',
        type: 'ring',
        offsetX: 50,
        count: 10,
        speed: 3.2,
        interval: 35,
        bullet: {
          shape: 'circle',
          radius: 5,
          polarity: 'BLACK',
        },
      },
      {
        id: 'center_beam',
        type: 'cone',
        aimedAtPlayer: true,
        count: 3,
        spreadAngle: 0.25,
        speed: 5.2,
        interval: 20,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'OPPOSITE',
        },
      },
    ],
  },

  // 16. Spectre Blade Dance
  spectre_blade_dance: {
    id: 'spectre_blade_dance',
    name: 'Spectre Blade Dance',
    description: 'High velocity spiral blades woven with stealth phase bursts.',
    loopFrames: 140,
    emitters: [
      {
        id: 'blade_spiral',
        type: 'spiral',
        count: 3,
        speed: 4.5,
        angularVel: 0.08,
        interval: 8,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },

  // 17. Stage 1 Midboss: Aegis Vanguard Hydra Pattern
  hydra_quad_spiral: {
    id: 'hydra_quad_spiral',
    name: 'Aegis Vanguard Hydra Stream',
    description: 'Quad hydro-cannons spinning in synchronized opposition with aimed energy blasts.',
    loopFrames: 240,
    emitters: [
      {
        id: 'hydra_core_spiral',
        type: 'spiral',
        count: 4,
        speed: 3.6,
        angularVel: 0.06,
        interval: 8,
        bullet: {
          shape: 'orb',
          radius: 4.5,
          polarity: 'WHITE',
        },
      },
      {
        id: 'hydra_aimed_burst',
        type: 'cone',
        aimedAtPlayer: true,
        count: 5,
        spreadAngle: 0.4,
        speed: 4.6,
        interval: 30,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'BLACK',
        },
      },
    ],
  },

  // 18. Stage 2 Midboss: Spectre Archon Shadow-Blade Pattern
  shadowblade_stasis: {
    id: 'shadowblade_stasis',
    name: 'Shadow-Blade Stasis Matrix',
    description: 'Time-stasis lotus rings freezing mid-air combined with razor blade crossfire.',
    loopFrames: 220,
    emitters: [
      {
        id: 'stasis_lotus',
        type: 'ring',
        count: 14,
        speed: 4.2,
        interval: 40,
        bullet: {
          shape: 'orb',
          radius: 5,
          accel: 0.12,
          accelCurve: 'decelThenAccel',
          polarity: 'BLACK',
        },
      },
      {
        id: 'blade_stream',
        type: 'cone',
        aimedAtPlayer: true,
        count: 4,
        spreadAngle: 0.35,
        speed: 5.0,
        interval: 22,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'WHITE',
        },
      },
    ],
  },

  // 19. Stage 3 Midboss: Void Titan Zero-Carrier Pattern
  zerocarrier_vortex: {
    id: 'zerocarrier_vortex',
    name: 'Zero-Carrier Orbital Barrage',
    description: 'Orbital satellite ring cannons deploying counter-rotating wave curtains.',
    loopFrames: 260,
    emitters: [
      {
        id: 'sat_ring_left',
        type: 'ring',
        orbitalRadius: 75,
        orbitalSpeed: 0.04,
        count: 8,
        speed: 3.2,
        interval: 25,
        bullet: {
          shape: 'circle',
          radius: 4.5,
          polarity: 'WHITE',
        },
      },
      {
        id: 'sat_ring_right',
        type: 'ring',
        orbitalRadius: 75,
        orbitalSpeed: -0.04,
        count: 8,
        speed: 3.2,
        interval: 25,
        bullet: {
          shape: 'circle',
          radius: 4.5,
          polarity: 'BLACK',
        },
      },
      {
        id: 'carrier_heavy_blast',
        type: 'ring',
        count: 16,
        speed: 3.8,
        interval: 50,
        bullet: {
          shape: 'star',
          radius: 6,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },

  // 20. Plasma Weaver Pattern (New Sector 4 Basic Enemy)
  weaver_stream: {
    id: 'weaver_stream',
    name: 'Plasma Weaver Weave Stream',
    description: 'Rapid dual oscillating plasma needle streams.',
    loopFrames: 120,
    emitters: [
      {
        id: 'weaver_dual_cone',
        type: 'cone',
        aimedAtPlayer: true,
        count: 3,
        spreadAngle: 0.3,
        speed: 4.5,
        interval: 18,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'SAME',
        },
      },
    ],
  },

  // 21. Vortex Warp Orb Pattern (New Sector 5 Basic Enemy)
  warp_orb_spiral: {
    id: 'warp_orb_spiral',
    name: 'Vortex Orb Spiral Ring',
    description: 'Heavy rotating orb releasing expanding radial pulse rings.',
    loopFrames: 160,
    emitters: [
      {
        id: 'orb_radial_ring',
        type: 'ring',
        count: 12,
        speed: 3.2,
        interval: 32,
        bullet: {
          shape: 'orb',
          radius: 5.5,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },

  // 22. Pulse Sentinel Pattern (New Sector 6 Basic Enemy)
  sentinel_wave: {
    id: 'sentinel_wave',
    name: 'Pulse Sentinel Heavy Wave',
    description: 'Shielded sentinel emitting dense targeted wave cannons.',
    loopFrames: 180,
    emitters: [
      {
        id: 'sentinel_cone_burst',
        type: 'cone',
        aimedAtPlayer: true,
        count: 5,
        spreadAngle: 0.5,
        speed: 4.8,
        interval: 28,
        bullet: {
          shape: 'star',
          radius: 6,
          polarity: 'OPPOSITE',
        },
      },
    ],
  },

  // 23. Stage 4 Midboss: Sol-Igniter Hyperion Pattern
  sol_hyperion_flare: {
    id: 'sol_hyperion_flare',
    name: 'Solar Hyperion Flare Burst',
    description: 'Solar coronal prominences launching blazing spiral waves and thermal needle showers.',
    loopFrames: 240,
    emitters: [
      {
        id: 'hyperion_solar_spiral',
        type: 'spiral',
        count: 5,
        speed: 4.0,
        angularVel: 0.08,
        interval: 10,
        bullet: {
          shape: 'orb',
          radius: 5,
          polarity: 'WHITE',
        },
      },
      {
        id: 'hyperion_aimed_flare',
        type: 'cone',
        aimedAtPlayer: true,
        count: 7,
        spreadAngle: 0.45,
        speed: 5.2,
        interval: 25,
        bullet: {
          shape: 'needle',
          radius: 4.5,
          polarity: 'BLACK',
        },
      },
    ],
  },

  // 24. Stage 5 Midboss: Neural-Core Overlord Pattern
  neural_matrix_storm: {
    id: 'neural_matrix_storm',
    name: 'Neural Cyber-Matrix Storm',
    description: 'Holographic matrix grid releasing dual counter-rotating needle vortexes.',
    loopFrames: 220,
    emitters: [
      {
        id: 'neural_ring_left',
        type: 'ring',
        count: 16,
        speed: 3.8,
        angularVel: 0.05,
        interval: 30,
        bullet: {
          shape: 'needle',
          radius: 4.5,
          polarity: 'BLACK',
        },
      },
      {
        id: 'neural_ring_right',
        type: 'ring',
        count: 16,
        speed: 3.8,
        angularVel: -0.05,
        interval: 30,
        bullet: {
          shape: 'needle',
          radius: 4.5,
          polarity: 'WHITE',
        },
      },
    ],
  },

  // 25. Stage 6 Midboss: Eclipse Nemesis Harbinger Pattern
  eclipse_event_horizon: {
    id: 'eclipse_event_horizon',
    name: 'Event Horizon Eclipse Singularity',
    description: 'Dark matter singularity launching concentric dual-polarity star curtains.',
    loopFrames: 250,
    emitters: [
      {
        id: 'eclipse_flower_blast',
        type: 'flower',
        count: 8,
        speed: 3.5,
        angularVel: 0.06,
        interval: 15,
        bullet: {
          shape: 'star',
          radius: 6,
          polarity: 'ALTERNATE',
        },
      },
      {
        id: 'eclipse_aimed_stream',
        type: 'cone',
        aimedAtPlayer: true,
        count: 6,
        spreadAngle: 0.4,
        speed: 5.0,
        interval: 20,
        bullet: {
          shape: 'orb',
          radius: 5,
          polarity: 'OPPOSITE',
        },
      },
    ],
  },

  // 26. Stage 4 Boss: Promethean Sun-Colossus
  promethean_solar_colossus: {
    id: 'promethean_solar_colossus',
    name: 'Promethean Solar Core Overdrive',
    description: 'Supernova core deploying blazing orbital solar flares.',
    loopFrames: 300,
    emitters: [
      {
        id: 'promethean_spiral',
        type: 'spiral',
        count: 6,
        speed: 4.2,
        angularVel: 0.07,
        interval: 8,
        bullet: {
          shape: 'orb',
          radius: 5,
          polarity: 'BLACK',
        },
      },
    ],
  },

  // 27. Stage 5 Boss: Omniscient Singularity Prime
  omniscient_singularity_prime: {
    id: 'omniscient_singularity_prime',
    name: 'Omniscient Cybernetic Matrix Protocol',
    description: 'Supreme cybernetic overmind firing hyper-dense lattice beams.',
    loopFrames: 300,
    emitters: [
      {
        id: 'omniscient_lattice',
        type: 'flower',
        count: 10,
        speed: 4.5,
        angularVel: 0.08,
        interval: 10,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'WHITE',
        },
      },
    ],
  },

  // 28. Stage 6 Boss: Void-God Ragnarok Ultimate
  void_god_ragnarok_ultimate: {
    id: 'void_god_ragnarok_ultimate',
    name: 'Ragnarok Reality Annihilation Stream',
    description: 'Final cosmic entity unleashing catastrophic reality collapse barrage.',
    loopFrames: 300,
    emitters: [
      {
        id: 'ragnarok_collapse',
        type: 'spiral',
        count: 8,
        speed: 4.6,
        angularVel: 0.09,
        interval: 6,
        bullet: {
          shape: 'star',
          radius: 6,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },

  // 29. Quantum Strider Pattern (New Sector 7 Basic Enemy)
  quantum_strider_blink: {
    id: 'quantum_strider_blink',
    name: 'Quantum Strider Tachyon Blink',
    description: 'High-speed temporal interceptor emitting tachyon needle spirals.',
    loopFrames: 140,
    emitters: [
      {
        id: 'strider_needle_spiral',
        type: 'spiral',
        count: 4,
        speed: 5.2,
        angularVel: 0.1,
        interval: 12,
        bullet: {
          shape: 'needle',
          radius: 4,
          polarity: 'SAME',
        },
      },
    ],
  },

  // 30. Astral Drake Pattern (New Sector 8 Basic Enemy)
  astral_drake_wave: {
    id: 'astral_drake_wave',
    name: 'Astral Drake Cosmic Flame Wave',
    description: 'Heavy star-forged drake unleashing wide sweeping flame arcs.',
    loopFrames: 170,
    emitters: [
      {
        id: 'drake_sweeping_cone',
        type: 'cone',
        aimedAtPlayer: true,
        count: 7,
        spreadAngle: 0.6,
        speed: 4.8,
        interval: 22,
        bullet: {
          shape: 'orb',
          radius: 5,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },

  // 31. Hyper Beamer Pattern (New Sector 9 Basic Enemy)
  hyper_beamer_laser: {
    id: 'hyper_beamer_laser',
    name: 'Hyper Beamer Singularity Stream',
    description: 'Dread-tier beam fighter firing dense hyper-velocity star clusters.',
    loopFrames: 200,
    emitters: [
      {
        id: 'beamer_star_blast',
        type: 'ring',
        count: 14,
        speed: 4.5,
        interval: 25,
        bullet: {
          shape: 'star',
          radius: 6,
          polarity: 'OPPOSITE',
        },
      },
    ],
  },

  // 32. Stage 7 Midboss: Chronos-Void Strider
  chrono_strider_warp: {
    id: 'chrono_strider_warp',
    name: 'Chrono Strider Temporal Void Wave',
    description: 'Temporal distortion cruiser launching dual counter-rotating tachyon rings.',
    loopFrames: 220,
    emitters: [
      {
        id: 'chrono_mid_ring1',
        type: 'ring',
        count: 18,
        speed: 4.2,
        angularVel: 0.06,
        interval: 24,
        bullet: {
          shape: 'needle',
          radius: 4.5,
          polarity: 'WHITE',
        },
      },
      {
        id: 'chrono_mid_ring2',
        type: 'ring',
        count: 18,
        speed: 4.2,
        angularVel: -0.06,
        interval: 24,
        bullet: {
          shape: 'needle',
          radius: 4.5,
          polarity: 'BLACK',
        },
      },
    ],
  },

  // 33. Stage 8 Midboss: Astral Drake Omega
  astral_drake_omega_fire: {
    id: 'astral_drake_omega_fire',
    name: 'Astral Drake Omega Supernova Fire',
    description: 'Star-forged cosmic dragon unleashing multi-directional flame flowers.',
    loopFrames: 240,
    emitters: [
      {
        id: 'drake_flower',
        type: 'flower',
        count: 8,
        speed: 4.0,
        angularVel: 0.07,
        interval: 16,
        bullet: {
          shape: 'orb',
          radius: 5.5,
          polarity: 'ALTERNATE',
        },
      },
      {
        id: 'drake_aimed_burst',
        type: 'cone',
        aimedAtPlayer: true,
        count: 5,
        spreadAngle: 0.35,
        speed: 5.4,
        interval: 20,
        bullet: {
          shape: 'star',
          radius: 5,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },

  // 34. Stage 9 Midboss: Singularity Archon Arch-God
  singularity_archon_pulse: {
    id: 'singularity_archon_pulse',
    name: 'Singularity Archon Reality Distortion Pulse',
    description: 'Reality-warping void titan emitting catastrophic star cascades.',
    loopFrames: 260,
    emitters: [
      {
        id: 'archon_spiral_quad',
        type: 'spiral',
        count: 6,
        speed: 4.8,
        angularVel: 0.09,
        interval: 10,
        bullet: {
          shape: 'star',
          radius: 6,
          polarity: 'WHITE',
        },
      },
    ],
  },

  // 35. Stage 7 Boss: Chrono-Tempest Time-Lord
  chrono_tempest_timelord: {
    id: 'chrono_tempest_timelord',
    name: 'Chrono-Tempest Temporal Matrix Cascade',
    description: 'Arch-ruler of time bending reality with dual spinning needle matrixes.',
    loopFrames: 300,
    emitters: [
      {
        id: 'timelord_spiral_white',
        type: 'spiral',
        count: 8,
        speed: 4.5,
        angularVel: 0.08,
        interval: 8,
        bullet: {
          shape: 'needle',
          radius: 4.5,
          polarity: 'WHITE',
        },
      },
      {
        id: 'timelord_spiral_black',
        type: 'spiral',
        count: 8,
        speed: 4.5,
        angularVel: -0.08,
        interval: 8,
        bullet: {
          shape: 'needle',
          radius: 4.5,
          polarity: 'BLACK',
        },
      },
    ],
  },

  // 36. Stage 8 Boss: Celestial Cosmos-Dragon Archon
  celestial_cosmos_dragon: {
    id: 'celestial_cosmos_dragon',
    name: 'Celestial Cosmos-Dragon Stellar Supernova',
    description: 'Stellar nebula deity breathing continuous dragonfire supernova rings.',
    loopFrames: 300,
    emitters: [
      {
        id: 'cosmos_dragon_flower',
        type: 'flower',
        count: 12,
        speed: 4.2,
        angularVel: 0.08,
        interval: 12,
        bullet: {
          shape: 'orb',
          radius: 5.5,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },

  // 37. Stage 9 Boss: Omega God Prime - Creation & Void
  omega_god_prime_genesis: {
    id: 'omega_god_prime_genesis',
    name: 'Omega Genesis Existence Rebirth Barrage',
    description: 'The ultimate cosmic overlord firing infinite reality-destroying star patterns.',
    loopFrames: 300,
    emitters: [
      {
        id: 'omega_prime_dual_spiral',
        type: 'spiral',
        count: 10,
        speed: 5.2,
        angularVel: 0.1,
        interval: 5,
        bullet: {
          shape: 'star',
          radius: 6,
          polarity: 'ALTERNATE',
        },
      },
    ],
  },
};

// --- EXTENSIBLE PATTERN REGISTRY CLASS ---

export class PatternRegistry {
  private static registry: Map<string, PatternDefinition> = new Map();

  static {
    // Register initial hand-authored catalog
    Object.values(PATTERN_CATALOG).forEach((pattern) => {
      PatternRegistry.register(pattern);
    });
  }

  public static register(pattern: PatternDefinition) {
    PatternRegistry.registry.set(pattern.id, pattern);
  }

  public static get(id: string): PatternDefinition | undefined {
    return PatternRegistry.registry.get(id);
  }

  public static listAll(): PatternDefinition[] {
    return Array.from(PatternRegistry.registry.values());
  }
}
