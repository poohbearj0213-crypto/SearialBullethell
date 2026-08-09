/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Bullet, Particle, FloatingText, HomingLaser, PowerUpItem, PowerUpType, Polarity } from '../types';

export class ObjectPool {
  public bullets: Bullet[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public homingLasers: HomingLaser[] = [];
  public powerUps: PowerUpItem[] = [];

  private bulletIdCounter = 0;
  private particleIdCounter = 0;
  private floatingTextIdCounter = 0;
  private homingLaserIdCounter = 0;
  private powerUpIdCounter = 0;

  constructor(
    maxBullets = 1600,
    maxParticles = 1200,
    maxFloatingTexts = 120,
    maxHomingLasers = 120,
    maxPowerUps = 60
  ) {
    for (let i = 0; i < maxPowerUps; i++) {
      this.powerUps.push({
        id: i,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        type: 'POWER',
        radius: 14,
        rotation: 0,
        floatPhase: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < maxBullets; i++) {
      this.bullets.push({
        id: i,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 4,
        polarity: Polarity.WHITE,
        isPlayer: false,
        damage: 1,
        grazed: false,
      });
    }

    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({
        id: i,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        color: '#ffffff',
        alpha: 1,
        decay: 0.02,
      });
    }

    for (let i = 0; i < maxFloatingTexts; i++) {
      this.floatingTexts.push({
        id: i,
        active: false,
        x: 0,
        y: 0,
        vy: -1,
        text: '',
        color: '#ffffff',
        alpha: 1,
        scale: 1,
      });
    }

    for (let i = 0; i < maxHomingLasers; i++) {
      this.homingLasers.push({
        id: i,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        targetId: null,
        polarity: Polarity.WHITE,
        damage: 15,
        life: 180,
        trail: [],
      });
    }
  }

  public spawnBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    polarity: Polarity,
    isPlayer: boolean,
    damage = 1,
    shape: 'circle' | 'needle' | 'orb' | 'star' | 'laser' | 'missile' | 'wave' = 'circle',
    color?: string,
    extra?: {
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
      subEmitterConfig?: any;
    }
  ): Bullet | null {
    for (const b of this.bullets) {
      if (!b.active) {
        b.id = ++this.bulletIdCounter;
        b.active = true;
        b.x = x;
        b.y = y;
        b.vx = vx;
        b.vy = vy;
        b.radius = radius;
        b.polarity = polarity;
        b.isPlayer = isPlayer;
        b.damage = damage;
        b.shape = shape;
        b.color = color;
        b.grazed = false;

        // Pattern dynamics
        b.angle = extra?.angle ?? Math.atan2(vy, vx);
        b.speed = extra?.speed ?? Math.hypot(vx, vy);
        b.accel = extra?.accel ?? 0;
        b.accelCurve = extra?.accelCurve ?? 'linear';
        b.minSpeed = extra?.minSpeed;
        b.maxSpeed = extra?.maxSpeed;
        b.angularVel = extra?.angularVel ?? 0;

        b.orbitalRadius = extra?.orbitalRadius;
        b.orbitalAngle = extra?.orbitalAngle;
        b.orbitalSpeed = extra?.orbitalSpeed;
        b.orbitalCenterX = extra?.orbitalCenterX;
        b.orbitalCenterY = extra?.orbitalCenterY;
        b.orbitalParentEnemyId = extra?.orbitalParentEnemyId;

        b.subEmitterTimer = 0;
        b.subEmitterConfig = extra?.subEmitterConfig;
        b.lifeTimer = 0;

        return b;
      }
    }
    return null;
  }

  public spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    decay = 0.03,
    additive = true,
    polarity?: Polarity
  ): Particle | null {
    for (const p of this.particles) {
      if (!p.active) {
        p.id = ++this.particleIdCounter;
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.size = size;
        p.color = color;
        p.alpha = 1;
        p.decay = decay;
        p.additive = additive;
        p.polarity = polarity;
        return p;
      }
    }
    return null;
  }

  public spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color = '#ffffff',
    scale = 1
  ): FloatingText | null {
    for (const ft of this.floatingTexts) {
      if (!ft.active) {
        ft.id = ++this.floatingTextIdCounter;
        ft.active = true;
        ft.x = x;
        ft.y = y;
        ft.vy = -1.2;
        ft.text = text;
        ft.color = color;
        ft.alpha = 1;
        ft.scale = scale;
        return ft;
      }
    }
    return null;
  }

  public spawnHomingLaser(
    x: number,
    y: number,
    vx: number,
    vy: number,
    polarity: Polarity,
    targetId: number | null = null,
    damage = 25
  ): HomingLaser | null {
    for (const hl of this.homingLasers) {
      if (!hl.active) {
        hl.id = ++this.homingLaserIdCounter;
        hl.active = true;
        hl.x = x;
        hl.y = y;
        hl.vx = vx;
        hl.vy = vy;
        hl.targetId = targetId;
        hl.polarity = polarity;
        hl.damage = damage;
        hl.life = 200;
        hl.trail = [{ x, y }];
        return hl;
      }
    }
    return null;
  }

  public spawnPowerUp(
    x: number,
    y: number,
    type: PowerUpType,
    vx = (Math.random() - 0.5) * 1.5,
    vy = Math.random() * 0.8 + 1.2
  ): PowerUpItem | null {
    for (const p of this.powerUps) {
      if (!p.active) {
        p.id = ++this.powerUpIdCounter;
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.type = type;
        p.radius = 14;
        p.rotation = Math.random() * Math.PI * 2;
        p.floatPhase = Math.random() * Math.PI * 2;
        return p;
      }
    }
    return null;
  }

  public resetAll() {
    this.bullets.forEach((b) => (b.active = false));
    this.particles.forEach((p) => (p.active = false));
    this.floatingTexts.forEach((ft) => (ft.active = false));
    this.homingLasers.forEach((hl) => (hl.active = false));
    this.powerUps.forEach((p) => (p.active = false));
  }
}
