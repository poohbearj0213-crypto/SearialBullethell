/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ObjectPool } from './objectPool';
import { Polarity } from '../types';

export class PatternGenerator {
  // Fire a ring of bullets around (cx, cy)
  public static fireRing(
    pool: ObjectPool,
    cx: number,
    cy: number,
    count: number,
    speed: number,
    polarity: Polarity,
    startAngle = 0,
    radius = 5,
    shape: 'circle' | 'needle' | 'orb' | 'star' = 'circle'
  ) {
    const angleStep = (Math.PI * 2) / count;
    for (let i = 0; i < count; i++) {
      const angle = startAngle + i * angleStep;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      pool.spawnBullet(cx, cy, vx, vy, radius, polarity, false, 1, shape);
    }
  }

  // Fire alternating dual-polarity ring
  public static fireDualRing(
    pool: ObjectPool,
    cx: number,
    cy: number,
    count: number,
    speed: number,
    startAngle = 0,
    radius = 5
  ) {
    const angleStep = (Math.PI * 2) / count;
    for (let i = 0; i < count; i++) {
      const angle = startAngle + i * angleStep;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const polarity = i % 2 === 0 ? Polarity.WHITE : Polarity.BLACK;
      pool.spawnBullet(cx, cy, vx, vy, radius, polarity, false, 1, 'orb');
    }
  }

  // Spiral Pattern over time
  public static fireSpiral(
    pool: ObjectPool,
    cx: number,
    cy: number,
    arms: number,
    speed: number,
    angle: number,
    polarity: Polarity,
    radius = 5,
    shape: 'circle' | 'needle' | 'orb' | 'star' = 'needle'
  ) {
    for (let a = 0; a < arms; a++) {
      const armAngle = angle + (a * Math.PI * 2) / arms;
      const vx = Math.cos(armAngle) * speed;
      const vy = Math.sin(armAngle) * speed;
      pool.spawnBullet(cx, cy, vx, vy, radius, polarity, false, 1, shape);
    }
  }

  // Aimed Fan / Cone towards target (px, py)
  public static fireAimedCone(
    pool: ObjectPool,
    cx: number,
    cy: number,
    tx: number,
    ty: number,
    count: number,
    spreadAngle: number,
    speed: number,
    polarity: Polarity,
    radius = 5
  ) {
    const baseAngle = Math.atan2(ty - cy, tx - cx);
    const startAngle = baseAngle - spreadAngle / 2;
    const step = count > 1 ? spreadAngle / (count - 1) : 0;

    for (let i = 0; i < count; i++) {
      const angle = startAngle + i * step;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      pool.spawnBullet(cx, cy, vx, vy, radius, polarity, false, 1, 'circle');
    }
  }

  // Multi-layer Flower pattern
  public static fireFlower(
    pool: ObjectPool,
    cx: number,
    cy: number,
    petals: number,
    bulletsPerPetal: number,
    baseSpeed: number,
    angle: number,
    polarity: Polarity
  ) {
    for (let p = 0; p < petals; p++) {
      const petalAngle = angle + (p * Math.PI * 2) / petals;
      for (let b = 0; b < bulletsPerPetal; b++) {
        const speed = baseSpeed + b * 0.4;
        const vx = Math.cos(petalAngle) * speed;
        const vy = Math.sin(petalAngle) * speed;
        pool.spawnBullet(cx, cy, vx, vy, 4.5, polarity, false, 1, 'orb');
      }
    }
  }

  // Curtain Wall of mixed polarity
  public static fireCurtainWave(
    pool: ObjectPool,
    width: number,
    cy: number,
    count: number,
    speed: number,
    mainPolarity: Polarity
  ) {
    const spacing = width / (count + 1);
    for (let i = 1; i <= count; i++) {
      const x = i * spacing;
      const polarity = i % 3 === 0 ? (mainPolarity === Polarity.WHITE ? Polarity.BLACK : Polarity.WHITE) : mainPolarity;
      pool.spawnBullet(x, cy, 0, speed, 5, polarity, false, 1, 'circle');
    }
  }
}
