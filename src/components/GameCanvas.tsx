/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { gameEngine } from '../game/gameEngine';
import { GameState, Polarity } from '../types';
import { soundEngine } from '../audio/soundEngine';
import { triggerHaptic } from '../game/haptics';
import { HangarModal } from './HangarModal';
import { GachaModal } from './GachaModal';
import { ArpgVaultModal } from './ArpgVaultModal';
import { StageUpgradeModal } from './StageUpgradeModal';
import { PauseModal } from './PauseModal';
import { ShipDiagnosticsPanel } from './ShipDiagnosticsPanel';
import { CombatAnalyticsPanel } from './CombatAnalyticsPanel';
import { TouchControlsBar } from './TouchControlsBar';
import { GamepadStatusOverlay } from './GamepadStatusOverlay';
import { IntroBootSequence } from './IntroBootSequence';
import {
  Volume2,
  VolumeX,
  Pause,
  Play,
  RotateCcw,
  Zap,
  ShieldAlert,
  Flame,
  Award,
  HelpCircle,
  X,
  Sparkles,
  Trophy,
  User,
  Sliders,
  Anvil,
} from 'lucide-react';

export const GameCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [gameState, setGameState] = useState<GameState>(GameState.TITLE);
  const [showHangar, setShowHangar] = useState(false);
  const [showGacha, setShowGacha] = useState(false);
  const [showArpgVault, setShowArpgVault] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [chain, setChain] = useState(0);
  const [maxChain, setMaxChain] = useState(0);
  const [lives, setLives] = useState(3);
  const [homingEnergy, setHomingEnergy] = useState(0);
  const [laserEnergy, setLaserEnergy] = useState(0);
  const [polarity, setPolarity] = useState<Polarity>(Polarity.WHITE);
  const [isMuted, setIsMuted] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showGamepadHelp, setShowGamepadHelp] = useState(false);
  const [showBootSequence, setShowBootSequence] = useState(true);

  // Keyboard controls binding
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      gameEngine.keys[e.code] = true;

      // Start game on Non-Playing screens
      if (
        gameEngine.state === GameState.TITLE ||
        gameEngine.state === GameState.GAME_OVER ||
        gameEngine.state === GameState.VICTORY
      ) {
        if (['Space', 'Enter', 'KeyZ', 'KeyJ', 'KeyC'].includes(e.code)) {
          gameEngine.startNewGame();
          setGameState(GameState.PLAYING);
          return;
        }
      }

      // Single-press Actions during Play
      if (gameEngine.state === GameState.PLAYING) {
        // Polarity Switch: K, X, Shift, V
        if (['KeyK', 'KeyX', 'ShiftLeft', 'ShiftRight', 'KeyV'].includes(e.code)) {
          gameEngine.togglePolarity();
          setPolarity(gameEngine.player.polarity);
        }

        // Phase-Shift Pulse Tech Upgrade: Q
        if (['KeyQ'].includes(e.code)) {
          gameEngine.triggerPhaseShiftPulse();
        }

        // Gravity Well Tech Upgrade: E, G
        if (['KeyE', 'KeyG'].includes(e.code)) {
          gameEngine.triggerGravityWell();
        }

        // Laser Cannon Pulse Attack: F, B
        if (['KeyF', 'KeyB'].includes(e.code)) {
          gameEngine.triggerLaserPulse();
        }

        // Homing Missiles: L, N
        if (['KeyL', 'KeyN'].includes(e.code)) {
          gameEngine.triggerHomingDischarge();
        }
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameEngine.state === GameState.PLAYING) {
          gameEngine.state = GameState.PAUSED;
          setGameState(GameState.PAUSED);
        } else if (gameEngine.state === GameState.PAUSED) {
          gameEngine.state = GameState.PLAYING;
          setGameState(GameState.PLAYING);
        }
      }

      if (e.code === 'KeyM') {
        const muted = soundEngine.toggleMute();
        setIsMuted(muted);
      }

      if (e.code === 'KeyR') {
        if (gameEngine.state === GameState.PLAYING || gameEngine.state === GameState.PAUSED) {
          gameEngine.startNewGame();
          setGameState(GameState.PLAYING);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      gameEngine.keys[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Main Render & Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let lastTime = performance.now();
    let frameCount = 0;

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      frameCount++;

      // Update Engine
      gameEngine.update(dt);

      // React UI state sync (throttled to ~10 FPS, only setting changed state to avoid React re-renders)
      if (frameCount % 6 === 0) {
        setScore((prev) => (prev !== gameEngine.stats.score ? gameEngine.stats.score : prev));
        setHighScore((prev) => (prev !== gameEngine.stats.highScore ? gameEngine.stats.highScore : prev));
        setChain((prev) => (prev !== gameEngine.stats.chain ? gameEngine.stats.chain : prev));
        setMaxChain((prev) => (prev !== gameEngine.stats.maxChain ? gameEngine.stats.maxChain : prev));
        setLives((prev) => (prev !== gameEngine.player.lives ? gameEngine.player.lives : prev));
        setHomingEnergy((prev) => (prev !== gameEngine.player.homingEnergy ? gameEngine.player.homingEnergy : prev));
        setLaserEnergy((prev) => (prev !== gameEngine.player.laserEnergy ? gameEngine.player.laserEnergy : prev));
        setPolarity((prev) => (prev !== gameEngine.player.polarity ? gameEngine.player.polarity : prev));
        setGameState((prev) => (prev !== gameEngine.state ? gameEngine.state : prev));
      }

      // Draw Everything
      drawCanvas(ctx);

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // Canvas Drawing Function
  const drawCanvas = (ctx: CanvasRenderingContext2D) => {
    const shake = gameEngine.getScreenShakeOffset();

    ctx.save();
    ctx.translate(shake.x, shake.y);

    // 1. Space Canvas Background & Deep Void Gradient
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, gameEngine.width, gameEngine.height);

    const time = gameEngine.gameTime;
    const stage = gameEngine.stats.stage;
    const pX = gameEngine.player ? gameEngine.player.x : gameEngine.width / 2;

    // --- PROCEDURAL ANIMATED NEBULAE CLOUDS ---
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Nebula Node 1 (Top / Upper Left)
    const n1X = (gameEngine.width * 0.3) + Math.sin(time * 0.01) * 40 - (pX - gameEngine.width / 2) * 0.1;
    const n1Y = ((time * 0.3) % (gameEngine.height + 400)) - 200;
    const n1Grad = ctx.createRadialGradient(n1X, n1Y, 10, n1X, n1Y, 260);

    if (stage === 1) {
      n1Grad.addColorStop(0, 'rgba(14, 165, 233, 0.22)');
      n1Grad.addColorStop(0.5, 'rgba(99, 102, 241, 0.12)');
      n1Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (stage === 2) {
      n1Grad.addColorStop(0, 'rgba(168, 85, 247, 0.24)');
      n1Grad.addColorStop(0.5, 'rgba(225, 29, 72, 0.14)');
      n1Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      n1Grad.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
      n1Grad.addColorStop(0.5, 'rgba(239, 68, 68, 0.15)');
      n1Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }

    ctx.fillStyle = n1Grad;
    ctx.beginPath();
    ctx.arc(n1X, n1Y, 260, 0, Math.PI * 2);
    ctx.fill();

    // Nebula Node 2 (Center Right)
    const n2X = (gameEngine.width * 0.75) + Math.cos(time * 0.012) * 50 - (pX - gameEngine.width / 2) * 0.15;
    const n2Y = ((time * 0.22 + 300) % (gameEngine.height + 500)) - 250;
    const n2Grad = ctx.createRadialGradient(n2X, n2Y, 20, n2X, n2Y, 290);

    if (stage === 1) {
      n2Grad.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
      n2Grad.addColorStop(0.5, 'rgba(168, 85, 247, 0.10)');
      n2Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (stage === 2) {
      n2Grad.addColorStop(0, 'rgba(244, 63, 94, 0.22)');
      n2Grad.addColorStop(0.5, 'rgba(88, 28, 135, 0.15)');
      n2Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      n2Grad.addColorStop(0, 'rgba(16, 185, 129, 0.18)');
      n2Grad.addColorStop(0.5, 'rgba(168, 85, 247, 0.14)');
      n2Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }

    ctx.fillStyle = n2Grad;
    ctx.beginPath();
    ctx.arc(n2X, n2Y, 290, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // --- CELESTIAL BACKGROUND BODIES (PLANETS & GALAXIES) ---
    ctx.save();
    if (stage === 1) {
      // Stage 1: Ringed Gas Giant Planet (Top-Right Parallax)
      const planetX = gameEngine.width * 0.78 - (pX - gameEngine.width / 2) * 0.05;
      const planetY = ((time * 0.15) % (gameEngine.height + 300)) - 100;
      const planetRadius = 42;

      // Atmosphere Glow
      const planetGrad = ctx.createRadialGradient(planetX - 10, planetY - 10, 5, planetX, planetY, planetRadius);
      planetGrad.addColorStop(0, '#7dd3fc');
      planetGrad.addColorStop(0.4, '#0284c7');
      planetGrad.addColorStop(0.8, '#0f172a');
      planetGrad.addColorStop(1, 'rgba(2, 6, 23, 0.9)');

      ctx.fillStyle = planetGrad;
      ctx.beginPath();
      ctx.arc(planetX, planetY, planetRadius, 0, Math.PI * 2);
      ctx.fill();

      // Planet Rings
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(planetX, planetY, planetRadius * 1.8, planetRadius * 0.45, -0.25, 0, Math.PI * 2);
      ctx.stroke();

    } else if (stage === 2) {
      // Stage 2: Shattered Moon & Asteroid Belt
      const moonX = gameEngine.width * 0.22 - (pX - gameEngine.width / 2) * 0.05;
      const moonY = ((time * 0.12) % (gameEngine.height + 300)) - 100;
      const moonRadius = 38;

      const moonGrad = ctx.createRadialGradient(moonX - 8, moonY - 8, 4, moonX, moonY, moonRadius);
      moonGrad.addColorStop(0, '#f472b6');
      moonGrad.addColorStop(0.5, '#881337');
      moonGrad.addColorStop(1, '#020617');

      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonRadius, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting Asteroid Chunks
      ctx.fillStyle = '#fda4af';
      for (let a = 0; a < 5; a++) {
        const ang = (time * 0.02) + (a * Math.PI * 2) / 5;
        const ax = moonX + Math.cos(ang) * (moonRadius * 1.5);
        const ay = moonY + Math.sin(ang) * (moonRadius * 0.6);
        ctx.fillRect(ax - 2, ay - 2, 4, 4);
      }

    } else if (stage === 3) {
      // Stage 3: Supernova Void Spiral Galaxy
      const galX = gameEngine.width * 0.5 - (pX - gameEngine.width / 2) * 0.03;
      const galY = ((time * 0.1) % (gameEngine.height + 400)) - 150;

      ctx.save();
      ctx.translate(galX, galY);
      ctx.rotate(time * 0.005);

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 75, 30, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 110, 45, Math.PI / 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

    } else if (stage === 4) {
      // Stage 4: Solar Flare Coronal Sun
      const sunX = gameEngine.width * 0.5 - (pX - gameEngine.width / 2) * 0.02;
      const sunY = ((time * 0.1) % (gameEngine.height + 400)) - 100;
      const sunRadius = 65;

      const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, sunRadius * 1.8);
      sunGrad.addColorStop(0, '#ffffff');
      sunGrad.addColorStop(0.25, '#fbbf24');
      sunGrad.addColorStop(0.6, '#f97316');
      sunGrad.addColorStop(0.85, '#dc2626');
      sunGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');

      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Solar Prominence Arc Loops
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
      ctx.lineWidth = 3;
      for (let p = 0; p < 4; p++) {
        const pang = (time * 0.01) + (p * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius * (1.1 + p * 0.15), pang, pang + 0.8);
        ctx.stroke();
      }

    } else if (stage === 5) {
      // Stage 5: Cyber Grid Matrix Holographic Stream
      const gridY = ((time * 0.8) % 40);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= gameEngine.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, gameEngine.height);
        ctx.stroke();
      }
      for (let y = gridY - 40; y <= gameEngine.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(gameEngine.width, y);
        ctx.stroke();
      }

    } else if (stage === 6) {
      // Stage 6: Celestial Event Horizon Black Hole
      const bhX = gameEngine.width * 0.5;
      const bhY = ((time * 0.08) % (gameEngine.height + 400)) - 120;
      const bhRadius = 50;

      // Accretion Ring
      ctx.save();
      ctx.translate(bhX, bhY);
      ctx.rotate(time * 0.01);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.6)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.ellipse(0, 0, bhRadius * 2.2, bhRadius * 0.7, Math.PI / 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Event Horizon Dark Hole
      const bhGrad = ctx.createRadialGradient(bhX, bhY, 5, bhX, bhY, bhRadius);
      bhGrad.addColorStop(0, '#000000');
      bhGrad.addColorStop(0.7, '#020617');
      bhGrad.addColorStop(1, '#68217a');

      ctx.fillStyle = bhGrad;
      ctx.beginPath();
      ctx.arc(bhX, bhY, bhRadius, 0, Math.PI * 2);
      ctx.fill();

    } else if (stage === 7) {
      // Stage 7: Chrono Quantum Time-Warp Rift
      const timeX = gameEngine.width * 0.5;
      const timeY = ((time * 0.12) % (gameEngine.height + 400)) - 100;

      ctx.save();
      ctx.translate(timeX, timeY);
      ctx.rotate(time * 0.02);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 75, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
      ctx.beginPath();
      ctx.arc(0, 0, 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

    } else if (stage === 8) {
      // Stage 8: Astral Stellar Nebula Nursery
      const nebX = gameEngine.width * 0.5;
      const nebY = ((time * 0.06) % (gameEngine.height + 400)) - 120;

      const nebGrad = ctx.createRadialGradient(nebX, nebY, 20, nebX, nebY, 180);
      nebGrad.addColorStop(0, 'rgba(16, 185, 129, 0.35)');
      nebGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
      nebGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = nebGrad;
      ctx.beginPath();
      ctx.arc(nebX, nebY, 180, 0, Math.PI * 2);
      ctx.fill();

    } else {
      // Stage 9+: Omega Genesis Void Horizon
      const genX = gameEngine.width * 0.5;
      const genY = ((time * 0.1) % (gameEngine.height + 400)) - 100;

      const genGrad = ctx.createRadialGradient(genX, genY, 10, genX, genY, 200);
      genGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      genGrad.addColorStop(0.3, 'rgba(236, 72, 153, 0.5)');
      genGrad.addColorStop(0.7, 'rgba(99, 102, 241, 0.3)');
      genGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = genGrad;
      ctx.beginPath();
      ctx.arc(genX, genY, 200, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // --- PARALLAX STARFIELD RENDERING ---
    for (const star of gameEngine.stars) {
      ctx.fillStyle = star.color;
      ctx.globalAlpha = star.alpha;

      if (star.z === 1) {
        // Distant Star Points
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();

      } else if (star.z === 2) {
        // Midground Stars with Lens Flare
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();

        if (star.hasFlare && star.alpha > 0.5) {
          ctx.strokeStyle = star.color;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(star.x - star.size * 2.5, star.y);
          ctx.lineTo(star.x + star.size * 2.5, star.y);
          ctx.moveTo(star.x, star.y - star.size * 2.5);
          ctx.lineTo(star.x, star.y + star.size * 2.5);
          ctx.stroke();
        }

      } else {
        // Foreground Fast Cosmic Warp Streaks
        const streakLen = star.speed * 2.4;
        const vxDrift = gameEngine.player ? -gameEngine.player.vx * 0.4 : 0;

        ctx.strokeStyle = star.color;
        ctx.lineWidth = star.size * 0.8;
        ctx.beginPath();
        ctx.moveTo(star.x, star.y);
        ctx.lineTo(star.x + vxDrift, star.y - streakLen);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1.0;

    // 2. Additive Particles & Lasers Layer
    ctx.globalCompositeOperation = 'lighter';

    // Particle Drawing
    for (const p of gameEngine.pool.particles) {
      if (!p.active || p.alpha <= 0.02) continue;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Homing Lasers Drawing
    for (const hl of gameEngine.pool.homingLasers) {
      if (!hl.active || hl.trail.length < 2) continue;
      const isWhite = hl.polarity === Polarity.WHITE;
      ctx.strokeStyle = isWhite ? '#38bdf8' : '#f43f5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hl.trail[0].x, hl.trail[0].y);
      for (let i = 1; i < hl.trail.length; i++) {
        ctx.lineTo(hl.trail[i].x, hl.trail[i].y);
      }
      ctx.stroke();

      // Glowing Head
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hl.x, hl.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bullets Drawing (Optimized - Additive blending under lighter composite mode provides high glow without expensive shadowBlur per bullet)
    ctx.shadowBlur = 0;
    for (const b of gameEngine.pool.bullets) {
      if (!b.active) continue;

      const isWhite = b.polarity === Polarity.WHITE;
      const coreColor = b.isPlayer
        ? isWhite
          ? '#e0f2fe'
          : '#ffe4e6'
        : isWhite
        ? '#ffffff'
        : '#ff0055';

      ctx.fillStyle = coreColor;

      if (b.shape === 'needle') {
        ctx.save();
        ctx.translate(b.x, b.y);
        const angle = Math.atan2(b.vy, b.vx);
        ctx.rotate(angle);
        ctx.fillRect(-b.radius * 2, -b.radius * 0.75, b.radius * 4, b.radius * 1.5);
        ctx.restore();
      } else if (b.shape === 'laser') {
        ctx.save();
        ctx.translate(b.x, b.y);
        const angle = Math.atan2(b.vy, b.vx);
        ctx.rotate(angle);
        ctx.fillStyle = b.color || '#10b981';
        ctx.fillRect(-b.radius * 2.5, -2.5, b.radius * 5, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-b.radius * 1.8, -1, b.radius * 3.6, 2);
        ctx.restore();
      } else if (b.shape === 'missile') {
        ctx.save();
        ctx.translate(b.x, b.y);
        const angle = Math.atan2(b.vy, b.vx);
        ctx.rotate(angle);
        ctx.fillStyle = b.color || '#ef4444';
        ctx.fillRect(-7, -3.5, 14, 7);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(6, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (b.shape === 'wave') {
        ctx.save();
        ctx.translate(b.x, b.y);
        const angle = Math.atan2(b.vy, b.vx);
        ctx.rotate(angle);
        ctx.strokeStyle = b.color || '#a855f7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.restore();
      } else if (b.shape === 'orb' || b.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();

        // High contrast outline for dark bullets
        if (!isWhite && !b.isPlayer) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';

    // 3. Enemies Drawing
    for (const e of gameEngine.enemies) {
      if (!e.active) continue;

      ctx.save();
      ctx.translate(e.x, e.y);

      const isWhite = e.polarity === Polarity.WHITE;
      let strokeColor = '#38bdf8';
      let fillColor = '#0284c7';
      let glowColor = '#00d1ff';
      let coreColor = '#e0f2fe';

      if (e.polarity === Polarity.BLACK) {
        strokeColor = '#f43f5e';
        fillColor = '#9f1239';
        glowColor = '#ff3b3b';
        coreColor = '#ffe4e6';
      } else if (e.polarity === Polarity.PURPLE) {
        strokeColor = '#c084fc';
        fillColor = '#6b21a8';
        glowColor = '#a855f7';
        coreColor = '#f3e8ff';
      }

      if (e.hitFlashTimer > 0) {
        fillColor = '#ffffff';
      }

      ctx.fillStyle = fillColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.5;

      if (e.type === 'drone') {
        // --- DRONE: Swept Delta Interceptor ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 8;

        // Twin Thruster Flames behind wingtips
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.moveTo(-e.width * 0.3, -e.height * 0.4);
        ctx.lineTo(-e.width * 0.3, -e.height * 0.7);
        ctx.lineTo(-e.width * 0.2, -e.height * 0.4);
        ctx.moveTo(e.width * 0.2, -e.height * 0.4);
        ctx.lineTo(e.width * 0.3, -e.height * 0.7);
        ctx.lineTo(e.width * 0.3, -e.height * 0.4);
        ctx.fill();

        // Hull Geometry
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.5);
        ctx.lineTo(-e.width * 0.5, -e.height * 0.4);
        ctx.lineTo(-e.width * 0.15, -e.height * 0.2);
        ctx.lineTo(0, -e.height * 0.4);
        ctx.lineTo(e.width * 0.15, -e.height * 0.2);
        ctx.lineTo(e.width * 0.5, -e.height * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Polarity Core Eye
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'scout') {
        // --- SCOUT: Dart Frigate ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 10;

        // Diamond Main Hull
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.55);
        ctx.lineTo(-e.width * 0.3, 0);
        ctx.lineTo(0, -e.height * 0.55);
        ctx.lineTo(e.width * 0.3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Outrigger Side Plasma Wings
        ctx.beginPath();
        ctx.moveTo(-e.width * 0.3, e.height * 0.1);
        ctx.lineTo(-e.width * 0.55, -e.height * 0.2);
        ctx.lineTo(-e.width * 0.25, -e.height * 0.2);
        ctx.moveTo(e.width * 0.3, e.height * 0.1);
        ctx.lineTo(e.width * 0.55, -e.height * 0.2);
        ctx.lineTo(e.width * 0.25, -e.height * 0.2);
        ctx.stroke();

        // Core Crystal Lens
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'cruiser') {
        // --- CRUISER: Vanguard Heavy Cruiser ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 12;

        // Broad Heavy Wing Armor
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.5);
        ctx.lineTo(-e.width * 0.35, e.height * 0.2);
        ctx.lineTo(-e.width * 0.5, -e.height * 0.2);
        ctx.lineTo(-e.width * 0.25, -e.height * 0.45);
        ctx.lineTo(e.width * 0.25, -e.height * 0.45);
        ctx.lineTo(e.width * 0.5, -e.height * 0.2);
        ctx.lineTo(e.width * 0.35, e.height * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Forward Dual Cannon Barrels
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-e.width * 0.2, e.height * 0.2);
        ctx.lineTo(-e.width * 0.2, e.height * 0.55);
        ctx.moveTo(e.width * 0.2, e.height * 0.2);
        ctx.lineTo(e.width * 0.2, e.height * 0.55);
        ctx.stroke();

        // Pulsing Reactor Iris
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, -e.height * 0.05, e.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'heavy') {
        // --- HEAVY: Fortress Carrier ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 15;

        // Hexagonal Fortress Hull
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 - Math.PI / 6;
          const px = Math.cos(a) * e.radius;
          const py = Math.sin(a) * e.radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Spinning Inner Ring Array
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 2;
        ctx.save();
        ctx.rotate(gameEngine.gameTime * 0.04);
        ctx.strokeRect(-e.radius * 0.5, -e.radius * 0.5, e.radius, e.radius);
        ctx.restore();

        // Central Polarity Core
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'phantom') {
        // --- PHANTOM: Stealth Phase Phantom ---
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 18;

        // Translucent Outer Phase Shield Aura
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Razor X-Wing Stealth Geometry
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.5);
        ctx.lineTo(-e.width * 0.45, -e.height * 0.1);
        ctx.lineTo(-e.width * 0.25, -e.height * 0.45);
        ctx.lineTo(0, -e.height * 0.2);
        ctx.lineTo(e.width * 0.25, -e.height * 0.45);
        ctx.lineTo(e.width * 0.45, -e.height * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Void Core Lens
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'interceptor') {
        // --- INTERCEPTOR: Arrowhead Stealth Interceptor ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 12;

        // Arrowhead Swept Hull
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.55);
        ctx.lineTo(-e.width * 0.45, -e.height * 0.4);
        ctx.lineTo(-e.width * 0.2, -e.height * 0.15);
        ctx.lineTo(0, -e.height * 0.35);
        ctx.lineTo(e.width * 0.2, -e.height * 0.15);
        ctx.lineTo(e.width * 0.45, -e.height * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Afterburner Flames
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.moveTo(-e.width * 0.2, -e.height * 0.4);
        ctx.lineTo(-e.width * 0.2, -e.height * 0.7);
        ctx.lineTo(-e.width * 0.1, -e.height * 0.4);
        ctx.moveTo(e.width * 0.1, -e.height * 0.4);
        ctx.lineTo(e.width * 0.2, -e.height * 0.7);
        ctx.lineTo(e.width * 0.2, -e.height * 0.4);
        ctx.fill();

        // Core Prism Lens
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'bomber') {
        // --- BOMBER: Heavy Stealth Bomber ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 14;

        // Wide Trapezoidal Heavy Wings
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.45);
        ctx.lineTo(-e.width * 0.35, e.height * 0.25);
        ctx.lineTo(-e.width * 0.55, -e.height * 0.3);
        ctx.lineTo(-e.width * 0.2, -e.height * 0.5);
        ctx.lineTo(e.width * 0.2, -e.height * 0.5);
        ctx.lineTo(e.width * 0.55, -e.height * 0.3);
        ctx.lineTo(e.width * 0.35, e.height * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bomb Bay Vent Conduits
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(-e.width * 0.25, -e.height * 0.1, e.width * 0.5, e.height * 0.25);

        // Core Reactor Iris
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'dreadnought') {
        // --- DREADNOUGHT: Dual-Fuselage Capital Dreadnought ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 18;

        // Dual Outrigger Pods
        ctx.fillRect(-e.width * 0.48, -e.height * 0.45, e.width * 0.22, e.height * 0.8);
        ctx.fillRect(e.width * 0.26, -e.height * 0.45, e.width * 0.22, e.height * 0.8);
        ctx.strokeRect(-e.width * 0.48, -e.height * 0.45, e.width * 0.22, e.height * 0.8);
        ctx.strokeRect(e.width * 0.26, -e.height * 0.45, e.width * 0.22, e.height * 0.8);

        // Main Center Bridge & Heavy Wing Bridge
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.5);
        ctx.lineTo(-e.width * 0.3, e.height * 0.1);
        ctx.lineTo(-e.width * 0.25, -e.height * 0.5);
        ctx.lineTo(e.width * 0.25, -e.height * 0.5);
        ctx.lineTo(e.width * 0.3, e.height * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dual Reactor Cores
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(-e.width * 0.37, 0, e.radius * 0.22, 0, Math.PI * 2);
        ctx.arc(e.width * 0.37, 0, e.radius * 0.22, 0, Math.PI * 2);
        ctx.arc(0, 0, e.radius * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'spectre') {
        // --- SPECTRE: Dual-Blade Assassin Fighter ---
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 16;

        // Curved Scythe Razor Blades
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.6);
        ctx.quadraticCurveTo(-e.width * 0.5, e.height * 0.1, -e.width * 0.45, -e.height * 0.5);
        ctx.lineTo(-e.width * 0.2, -e.height * 0.2);
        ctx.lineTo(0, -e.height * 0.3);
        ctx.lineTo(e.width * 0.2, -e.height * 0.2);
        ctx.lineTo(e.width * 0.45, -e.height * 0.5);
        ctx.quadraticCurveTo(e.width * 0.5, e.height * 0.1, 0, e.height * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Visor Lens Eye
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, e.radius * 0.45, e.radius * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'weaver') {
        // --- WEAVER: High-Velocity Plasma Weaver ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 14;

        // Sleek Needle Wings & Twin Plasma Fin Geometry
        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.6);
        ctx.lineTo(-e.width * 0.45, -e.height * 0.2);
        ctx.lineTo(-e.width * 0.2, -e.height * 0.5);
        ctx.lineTo(0, -e.height * 0.35);
        ctx.lineTo(e.width * 0.2, -e.height * 0.5);
        ctx.lineTo(e.width * 0.45, -e.height * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dual Plasma Needles
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-e.width * 0.25, e.height * 0.2);
        ctx.lineTo(-e.width * 0.25, e.height * 0.65);
        ctx.moveTo(e.width * 0.25, e.height * 0.2);
        ctx.lineTo(e.width * 0.25, e.height * 0.65);
        ctx.stroke();

        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'warp_orb') {
        // --- WARP ORB: Heavy Rotating Vortex Orb ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 18;

        // Rotating Satellite Pylons
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 2;
        ctx.save();
        ctx.rotate(gameEngine.gameTime * 0.08);
        ctx.strokeRect(-e.radius * 0.65, -e.radius * 0.65, e.radius * 1.3, e.radius * 1.3);
        ctx.restore();

        // Pulsing Spherical Orb Hull
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Central Vortex Core
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'sentinel') {
        // --- SENTINEL: Octagonal Heavy Shielded Fortress ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 20;

        // Octagonal Heavy Shield Outer Wall
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const px = Math.cos(a) * e.radius;
          const py = Math.sin(a) * e.radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner Shield Grid Lines
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-e.radius * 0.7, 0); ctx.lineTo(e.radius * 0.7, 0);
        ctx.moveTo(0, -e.radius * 0.7); ctx.lineTo(0, e.radius * 0.7);
        ctx.stroke();

        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'quantum_strider') {
        // --- QUANTUM STRIDER: Tachyon Blink Vessel ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 18;

        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.55);
        ctx.lineTo(-e.width * 0.5, 0);
        ctx.lineTo(-e.width * 0.25, -e.height * 0.5);
        ctx.lineTo(0, -e.height * 0.3);
        ctx.lineTo(e.width * 0.25, -e.height * 0.5);
        ctx.lineTo(e.width * 0.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-e.width * 0.35, 0); ctx.lineTo(e.width * 0.35, 0);
        ctx.stroke();

        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'astral_drake') {
        // --- ASTRAL DRAKE: Star-Forged Cosmic Dragon Fighter ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 20;

        ctx.beginPath();
        ctx.moveTo(0, e.height * 0.6);
        ctx.lineTo(-e.width * 0.3, e.height * 0.3);
        ctx.lineTo(-e.width * 0.55, -e.height * 0.1);
        ctx.lineTo(-e.width * 0.35, -e.height * 0.45);
        ctx.lineTo(0, -e.height * 0.25);
        ctx.lineTo(e.width * 0.35, -e.height * 0.45);
        ctx.lineTo(e.width * 0.55, -e.height * 0.1);
        ctx.lineTo(e.width * 0.3, e.height * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(0, e.height * 0.1, e.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (e.type === 'hyper_beamer') {
        // --- HYPER BEAMER: Dread Cannon Beam Cruiser ---
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 22;

        ctx.beginPath();
        ctx.moveTo(-e.width * 0.2, e.height * 0.65);
        ctx.lineTo(-e.width * 0.5, e.height * 0.1);
        ctx.lineTo(-e.width * 0.4, -e.height * 0.5);
        ctx.lineTo(-e.width * 0.15, -e.height * 0.6);
        ctx.lineTo(0, -e.height * 0.4);
        ctx.lineTo(e.width * 0.15, -e.height * 0.6);
        ctx.lineTo(e.width * 0.4, -e.height * 0.5);
        ctx.lineTo(e.width * 0.5, e.height * 0.1);
        ctx.lineTo(e.width * 0.2, e.height * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = coreColor;
        ctx.fillRect(-e.width * 0.1, -e.height * 0.5, e.width * 0.2, e.height * 0.8);
        ctx.shadowBlur = 0;
      } else if (e.type === 'midboss') {
        // --- ELITE LEVEL MID-BOSS DESIGNS ---
        const stage = gameEngine.stats.stage;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 22;

        if (stage === 1) {
          // --- STAGE 1 MID-BOSS: AEGIS VANGUARD HYDRA ---
          // Quad Hydro Cannons & Shield Plates
          ctx.beginPath();
          ctx.moveTo(0, e.height * 0.5);
          ctx.lineTo(-e.width * 0.45, e.height * 0.1);
          ctx.lineTo(-e.width * 0.4, -e.height * 0.45);
          ctx.lineTo(-e.width * 0.15, -e.height * 0.5);
          ctx.lineTo(e.width * 0.15, -e.height * 0.5);
          ctx.lineTo(e.width * 0.4, -e.height * 0.45);
          ctx.lineTo(e.width * 0.45, e.height * 0.1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Quad Cannons
          ctx.strokeStyle = coreColor;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-e.width * 0.35, e.height * 0.1); ctx.lineTo(-e.width * 0.35, e.height * 0.55);
          ctx.moveTo(-e.width * 0.18, e.height * 0.2); ctx.lineTo(-e.width * 0.18, e.height * 0.55);
          ctx.moveTo(e.width * 0.18, e.height * 0.2); ctx.lineTo(e.width * 0.18, e.height * 0.55);
          ctx.moveTo(e.width * 0.35, e.height * 0.1); ctx.lineTo(e.width * 0.35, e.height * 0.55);
          ctx.stroke();

          // Central Hydro Crystal
          ctx.fillStyle = coreColor;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
          ctx.fill();
        } else if (stage === 2) {
          // --- STAGE 2 MID-BOSS: SPECTRE ARCHON SHADOW-BLADE ---
          // Scythe Wings & Dark Void Iris
          ctx.beginPath();
          ctx.moveTo(0, e.height * 0.55);
          ctx.lineTo(-e.width * 0.55, -e.height * 0.2);
          ctx.lineTo(-e.width * 0.3, -e.height * 0.5);
          ctx.lineTo(0, -e.height * 0.25);
          ctx.lineTo(e.width * 0.3, -e.height * 0.5);
          ctx.lineTo(e.width * 0.55, -e.height * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Spinning Scythe Rings
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 2;
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.05);
          ctx.strokeRect(-e.radius * 0.45, -e.radius * 0.45, e.radius * 0.9, e.radius * 0.9);
          ctx.restore();

          // Shadow Core Lens
          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (stage === 3) {
          // --- STAGE 3 MID-BOSS: VOID TITAN ZERO-CARRIER ---
          // Hexagonal Heavy Mechanical Chassis
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const px = Math.cos(a) * e.radius * 1.1;
            const py = Math.sin(a) * e.radius * 0.9;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Dual Satellite Launch Conduits
          ctx.strokeStyle = coreColor;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(-e.width * 0.4, -e.height * 0.3, e.width * 0.2, e.height * 0.6);
          ctx.strokeRect(e.width * 0.2, -e.height * 0.3, e.width * 0.2, e.height * 0.6);

          // Central Singularity Ring
          ctx.save();
          ctx.rotate(-gameEngine.gameTime * 0.04);
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = coreColor;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.25, 0, Math.PI * 2);
          ctx.fill();
        } else if (stage === 4) {
          // --- STAGE 4 MID-BOSS: SOL-IGNITER HYPERION ---
          // Solar Flare Radiating Wings
          ctx.beginPath();
          ctx.moveTo(0, e.height * 0.6);
          ctx.lineTo(-e.width * 0.5, 0);
          ctx.lineTo(-e.width * 0.3, -e.height * 0.5);
          ctx.lineTo(0, -e.height * 0.2);
          ctx.lineTo(e.width * 0.3, -e.height * 0.5);
          ctx.lineTo(e.width * 0.5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.6, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (stage === 5) {
          // --- STAGE 5 MID-BOSS: NEURAL-CORE OVERLORD ---
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.03);
          ctx.strokeRect(-e.radius * 0.8, -e.radius * 0.8, e.radius * 1.6, e.radius * 1.6);
          ctx.restore();

          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
          ctx.fill();
        } else if (stage === 6) {
          // --- STAGE 6 MID-BOSS: ECLIPSE NEMESIS HARBINGER ---
          ctx.save();
          ctx.rotate(-gameEngine.gameTime * 0.05);
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            const px = Math.cos(a) * e.radius * 1.1;
            const py = Math.sin(a) * e.radius * 1.1;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.restore();

          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.38, 0, Math.PI * 2);
          ctx.fill();

        } else if (stage === 7) {
          // --- STAGE 7 MID-BOSS: CHRONOS-VOID STRIDER ---
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.06);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.95, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.beginPath();
          ctx.moveTo(0, e.height * 0.55);
          ctx.lineTo(-e.width * 0.5, -e.height * 0.2);
          ctx.lineTo(-e.width * 0.2, -e.height * 0.5);
          ctx.lineTo(0, -e.height * 0.3);
          ctx.lineTo(e.width * 0.2, -e.height * 0.5);
          ctx.lineTo(e.width * 0.5, -e.height * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.38, 0, Math.PI * 2);
          ctx.fill();

        } else if (stage === 8) {
          // --- STAGE 8 MID-BOSS: ASTRAL DRAKE OMEGA ---
          ctx.beginPath();
          ctx.moveTo(0, e.height * 0.65);
          ctx.lineTo(-e.width * 0.35, e.height * 0.2);
          ctx.lineTo(-e.width * 0.6, -e.height * 0.15);
          ctx.lineTo(-e.width * 0.3, -e.height * 0.55);
          ctx.lineTo(0, -e.height * 0.3);
          ctx.lineTo(e.width * 0.3, -e.height * 0.55);
          ctx.lineTo(e.width * 0.6, -e.height * 0.15);
          ctx.lineTo(e.width * 0.35, e.height * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
          ctx.fill();

        } else {
          // --- STAGE 9+ MID-BOSS: SINGULARITY ARCHON ARCH-GOD ---
          ctx.save();
          ctx.rotate(-gameEngine.gameTime * 0.08);
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 4;
          ctx.strokeRect(-e.radius * 0.85, -e.radius * 0.85, e.radius * 1.7, e.radius * 1.7);
          ctx.restore();

          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.75, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      } else if (e.type === 'boss') {
        // --- GIANT UNIQUE LEVEL BOSSES ---
        const phase = e.phase || 1;
        const stage = gameEngine.stats.stage;
        const isTransitioning = e.phaseTransitioning;

        ctx.shadowColor = isTransitioning ? '#f43f5e' : glowColor;
        ctx.shadowBlur = isTransitioning ? 35 : 22;

        if (stage === 1) {
          // ==========================================
          // STAGE 1 BOSS: AEGIS TITAN-CORE (MECHA SIEGE DREADNOUGHT)
          // ==========================================
          const wingSpread = phase === 1 ? 0 : phase === 2 ? 28 : 45;
          const wingAngle = phase === 3 ? Math.sin(gameEngine.gameTime * 0.1) * 0.12 : 0;

          // 1. Heavy Mechanical Back Wings
          if (phase >= 2) {
            ctx.strokeStyle = phase === 3 ? '#f43f5e' : glowColor;
            ctx.lineWidth = 2.5;

            for (let w = 0; w < 4; w++) {
              const side = w < 2 ? -1 : 1;
              const tier = (w % 2) + 1;
              const startX = side * (e.width * 0.35 + wingSpread);
              const startY = -e.height * 0.1 + tier * 18;
              const endX = side * (e.width * 0.75 + wingSpread + tier * 15);
              const endY = -e.height * 0.45 - tier * 20;

              ctx.beginPath();
              ctx.moveTo(startX, startY);
              ctx.lineTo(endX, endY);
              ctx.stroke();

              // Laser Feather Blade
              ctx.fillStyle = phase === 3 ? '#f43f5e' : coreColor;
              ctx.beginPath();
              ctx.ellipse(endX, endY, 14, 5, side * 0.6 + wingAngle, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // 2. Heavy Hull Body
          ctx.fillStyle = isWhite ? '#1e293b' : '#27272a';
          ctx.strokeStyle = phase === 3 ? '#ef4444' : glowColor;
          ctx.lineWidth = 2.5;

          ctx.beginPath();
          ctx.moveTo(0, e.height * 0.55);
          ctx.lineTo(-e.width * 0.45 - wingSpread * 0.4, e.height * 0.2);
          ctx.lineTo(-e.width * 0.5 - wingSpread * 0.5, -e.height * 0.3);
          ctx.lineTo(-e.width * 0.2, -e.height * 0.55);
          ctx.lineTo(e.width * 0.2, -e.height * 0.55);
          ctx.lineTo(e.width * 0.5 + wingSpread * 0.5, -e.height * 0.3);
          ctx.lineTo(e.width * 0.45 + wingSpread * 0.4, e.height * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Panel Lines & Energy Conduits
          ctx.strokeStyle = phase === 3 ? '#f43f5e' : '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-e.width * 0.3, -e.height * 0.2);
          ctx.lineTo(0, e.height * 0.25);
          ctx.lineTo(e.width * 0.3, -e.height * 0.2);
          ctx.stroke();

          // 3. Phase 3 Heavy Mecha Arms & Claws
          if (phase === 3) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;

            // Left Claw Arm
            ctx.beginPath();
            ctx.moveTo(-e.width * 0.4, e.height * 0.1);
            ctx.lineTo(-e.width * 0.5, e.height * 0.5);
            ctx.lineTo(-e.width * 0.3, e.height * 0.7);
            ctx.stroke();

            // Right Claw Arm
            ctx.beginPath();
            ctx.moveTo(e.width * 0.4, e.height * 0.1);
            ctx.lineTo(e.width * 0.5, e.height * 0.5);
            ctx.lineTo(e.width * 0.3, e.height * 0.7);
            ctx.stroke();
          }

          // 4. Central Reactor Core Eye
          const coreRadius = e.radius * (phase === 3 ? 0.45 : phase === 2 ? 0.38 : 0.32);
          ctx.fillStyle = phase === 3 ? '#ffffff' : coreColor;
          ctx.shadowColor = phase === 3 ? '#ef4444' : glowColor;
          ctx.shadowBlur = phase === 3 ? 30 : 18;

          ctx.beginPath();
          ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = phase === 3 ? '#f43f5e' : '#ffffff';
          ctx.lineWidth = 2;
          ctx.save();
          ctx.rotate(gameEngine.gameTime * (phase === 3 ? 0.12 : 0.05));
          ctx.strokeRect(-coreRadius * 0.8, -coreRadius * 0.8, coreRadius * 1.6, coreRadius * 1.6);
          ctx.restore();

        } else if (stage === 2) {
          // ==========================================
          // STAGE 2 BOSS: VOIR-ARCHON VORTEX MONARCH (BIOMECHANICAL SCOURGE)
          // ==========================================
          // 1. Orbiting Bullet Satellites
          const satCount = phase === 1 ? 4 : phase === 2 ? 6 : 8;
          const satRadius = e.radius * (phase === 3 ? 1.5 : 1.3);
          const satSpeed = gameEngine.gameTime * (phase === 3 ? 0.08 : 0.05);

          ctx.fillStyle = phase === 3 ? '#a855f7' : glowColor;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;

          for (let i = 0; i < satCount; i++) {
            const a = satSpeed + (i * Math.PI * 2) / satCount;
            const sx = Math.cos(a) * satRadius;
            const sy = Math.sin(a) * (satRadius * 0.6);

            ctx.beginPath();
            ctx.arc(sx, sy, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // 2. Scythe Mantis Appendages
          if (phase >= 2) {
            ctx.strokeStyle = phase === 3 ? '#f43f5e' : '#a855f7';
            ctx.lineWidth = 3.5;

            const scytheAngle = Math.sin(gameEngine.gameTime * 0.08) * 0.2;

            ctx.beginPath();
            ctx.moveTo(-e.width * 0.35, -e.height * 0.1);
            ctx.lineTo(-e.width * 0.75, -e.height * 0.3);
            ctx.lineTo(-e.width * 0.85 + Math.sin(scytheAngle) * 10, e.height * 0.4);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(e.width * 0.35, -e.height * 0.1);
            ctx.lineTo(e.width * 0.75, -e.height * 0.3);
            ctx.lineTo(e.width * 0.85 - Math.sin(scytheAngle) * 10, e.height * 0.4);
            ctx.stroke();
          }

          // 3. Biomechanical Leviathan Hull
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = phase === 3 ? '#a855f7' : glowColor;
          ctx.lineWidth = 2.5;

          ctx.beginPath();
          ctx.moveTo(0, e.height * 0.6);
          ctx.lineTo(-e.width * 0.4, e.height * 0.3);
          ctx.lineTo(-e.width * 0.45, -e.height * 0.2);
          ctx.lineTo(-e.width * 0.25, -e.height * 0.55);
          ctx.lineTo(0, -e.height * 0.4);
          ctx.lineTo(e.width * 0.25, -e.height * 0.55);
          ctx.lineTo(e.width * 0.45, -e.height * 0.2);
          ctx.lineTo(e.width * 0.4, e.height * 0.3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Serrated Mandibles
          ctx.fillStyle = glowColor;
          ctx.beginPath();
          ctx.moveTo(-e.width * 0.2, e.height * 0.4);
          ctx.lineTo(-e.width * 0.1, e.height * 0.7);
          ctx.lineTo(0, e.height * 0.45);
          ctx.lineTo(e.width * 0.1, e.height * 0.7);
          ctx.lineTo(e.width * 0.2, e.height * 0.4);
          ctx.fill();

          // 4. Void Singularity Core
          if (phase === 3) {
            ctx.fillStyle = '#000000';
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 35;
            ctx.beginPath();
            ctx.arc(0, 0, e.radius * 0.42, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 0, e.radius * 0.55, e.radius * 0.25, gameEngine.gameTime * 0.1, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = coreColor;
            ctx.beginPath();
            ctx.arc(0, -e.height * 0.05, e.radius * 0.35, 0, Math.PI * 2);
            ctx.fill();
          }

        } else if (stage === 3) {
          // ==========================================
          // STAGE 3 BOSS: CHRONO OMEGA GOD-ENGINE (QUANTUM VOID REALITY MATRIX)
          // ==========================================
          // 1. Floating Corner Monolith Turrets
          for (let m = 0; m < 4; m++) {
            const ma = (m * Math.PI) / 2 + Math.PI / 4;
            const mdist = e.radius * (phase === 3 ? 1.6 : 1.35);
            const mx = Math.cos(ma) * mdist;
            const my = Math.sin(ma) * mdist;

            ctx.fillStyle = '#18181b';
            ctx.strokeStyle = phase === 3 ? '#f43f5e' : '#38bdf8';
            ctx.lineWidth = 1.5;

            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(ma + gameEngine.gameTime * 0.04);
            ctx.fillRect(-12, -12, 24, 24);
            ctx.strokeRect(-12, -12, 24, 24);

            ctx.fillStyle = m % 2 === 0 ? '#38bdf8' : '#f43f5e';
            ctx.beginPath();
            ctx.arc(0, 0, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // 2. Phase 2 & 3 Solar Halo Rays
          if (phase >= 2) {
            ctx.strokeStyle = phase === 3 ? 'rgba(244, 63, 94, 0.7)' : 'rgba(56, 189, 248, 0.7)';
            ctx.lineWidth = 4;

            for (let w = 0; w < 6; w++) {
              const wa = -Math.PI / 2 + (w - 2.5) * 0.45;
              const wlen = e.radius * (phase === 3 ? 2.0 : 1.7);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(wa) * wlen, Math.sin(wa) * wlen);
              ctx.stroke();
            }
          }

          // 3. Concentric Rotating Rings Array
          ctx.lineWidth = 2.5;

          ctx.strokeStyle = phase === 3 ? '#ef4444' : '#38bdf8';
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.04);
          ctx.beginPath();
          ctx.ellipse(0, 0, e.radius * 0.9, e.radius * 0.45, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = phase === 3 ? '#a855f7' : '#f59e0b';
          ctx.save();
          ctx.rotate(-gameEngine.gameTime * 0.06);
          ctx.beginPath();
          ctx.ellipse(0, 0, e.radius * 0.7, e.radius * 0.35, Math.PI / 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = '#ffffff';
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.09);
          ctx.beginPath();
          ctx.ellipse(0, 0, e.radius * 0.5, e.radius * 0.25, -Math.PI / 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // 4. Central Singularity God-Eye
          ctx.fillStyle = phase === 3 ? '#ffffff' : '#a855f7';
          ctx.shadowColor = phase === 3 ? '#ef4444' : '#a855f7';
          ctx.shadowBlur = 35;

          if (phase === 3) {
            ctx.beginPath();
            ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.ellipse(0, 0, e.radius * 0.08, e.radius * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.save();
            ctx.rotate(gameEngine.gameTime * 0.05);
            ctx.fillRect(-e.radius * 0.22, -e.radius * 0.22, e.radius * 0.44, e.radius * 0.44);
            ctx.restore();
          }

        } else if (stage === 4) {
          // ==========================================
          // STAGE 4 BOSS: PROMETHEAN SUN-COLOSSUS (CORONAL SUPERNOVA BEHEMOTH)
          // ==========================================
          // 1. Solar Flares Corona Array
          ctx.strokeStyle = phase === 3 ? '#ef4444' : '#fbbf24';
          ctx.lineWidth = 3;
          for (let f = 0; f < 8; f++) {
            const fa = (f * Math.PI) / 4 + gameEngine.gameTime * 0.03;
            const fr = e.radius * (phase === 3 ? 1.6 : 1.35);
            ctx.beginPath();
            ctx.moveTo(Math.cos(fa) * (e.radius * 0.8), Math.sin(fa) * (e.radius * 0.8));
            ctx.lineTo(Math.cos(fa) * fr, Math.sin(fa) * fr);
            ctx.stroke();
          }

          // 2. Heavy Golden Solar Hull
          ctx.fillStyle = '#451a03';
          ctx.strokeStyle = phase === 3 ? '#f43f5e' : '#f59e0b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // 3. Central Supernova Core Eye
          ctx.fillStyle = phase === 3 ? '#ffffff' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.42, 0, Math.PI * 2);
          ctx.fill();

        } else if (stage === 5) {
          // ==========================================
          // STAGE 5 BOSS: OMNISCIENT SINGULARITY PRIME (SUPREME CYBERNETIC OVERMIND)
          // ==========================================
          // 1. Cyber Network Lattice Rings
          ctx.strokeStyle = phase === 3 ? '#f43f5e' : '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.06);
          ctx.strokeRect(-e.radius * 1.1, -e.radius * 1.1, e.radius * 2.2, e.radius * 2.2);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-e.radius * 0.9, -e.radius * 0.9, e.radius * 1.8, e.radius * 1.8);
          ctx.restore();

          // 2. Overmind Hexagonal Chassis
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            const px = Math.cos(a) * e.radius * 0.85;
            const py = Math.sin(a) * e.radius * 0.85;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // 3. Prime Overmind Eye
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
          ctx.fill();

        } else if (stage === 6) {
          // ==========================================
          // STAGE 6 BOSS: VOID-GOD RAGNAROK ULTIMATE (FINAL COSMIC DESTROYER)
          // ==========================================
          // 1. Double Counter-Rotating Singularity Halos
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 4;
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.08);
          ctx.beginPath();
          ctx.ellipse(0, 0, e.radius * 1.4, e.radius * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.strokeStyle = '#f43f5e';
          ctx.save();
          ctx.rotate(-gameEngine.gameTime * 0.08);
          ctx.beginPath();
          ctx.ellipse(0, 0, e.radius * 1.4, e.radius * 0.5, Math.PI / 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // 2. Void Ragnarok Core
          ctx.fillStyle = '#000000';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // 3. Cosmic God Eye
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.ellipse(0, 0, e.radius * 0.45, e.radius * 0.25, 0, 0, Math.PI * 2);
          ctx.fill();

        } else if (stage === 7) {
          // ==========================================
          // STAGE 7 BOSS: CHRONO-TEMPEST TIME-LORD
          // ==========================================
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 4;
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.09);
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 1.35, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#020617';
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, -e.height * 0.5);
          ctx.lineTo(e.width * 0.45, e.height * 0.4);
          ctx.lineTo(-e.width * 0.45, e.height * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
          ctx.fill();

        } else if (stage === 8) {
          // ==========================================
          // STAGE 8 BOSS: CELESTIAL COSMOS-DRAGON ARCHON
          // ==========================================
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 4;
          ctx.save();
          ctx.rotate(-gameEngine.gameTime * 0.07);
          ctx.beginPath();
          ctx.ellipse(0, 0, e.radius * 1.5, e.radius * 0.6, Math.PI / 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#064e3b';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, e.height * 0.65);
          ctx.lineTo(-e.width * 0.55, -e.height * 0.1);
          ctx.lineTo(-e.width * 0.3, -e.height * 0.6);
          ctx.lineTo(0, -e.height * 0.35);
          ctx.lineTo(e.width * 0.3, -e.height * 0.6);
          ctx.lineTo(e.width * 0.55, -e.height * 0.1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
          ctx.fill();

        } else {
          // ==========================================
          // STAGE 9+ BOSS: OMEGA GOD PRIME - CREATION & VOID
          // ==========================================
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 5;
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.1);
          ctx.strokeRect(-e.radius * 1.1, -e.radius * 1.1, e.radius * 2.2, e.radius * 2.2);
          ctx.restore();

          ctx.strokeStyle = '#6366f1';
          ctx.save();
          ctx.rotate(-gameEngine.gameTime * 0.1);
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 1.3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#000000';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.shadowBlur = 0;
      }

      ctx.restore();
    }

    // 3.5. Laser Cannon Pulse Beam Drawing
    if (gameEngine.state === GameState.PLAYING && gameEngine.player.laserPulseTimer > 0) {
      const p = gameEngine.player;
      const isWhite = p.polarity === Polarity.WHITE;
      const beamWidth = p.laserBeamWidth;
      const beamColor = isWhite ? '#38bdf8' : '#fb7185';
      const glowColor = isWhite ? '#0284c7' : '#e11d48';

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Outer Energy Aura
      const beamGrad = ctx.createLinearGradient(p.x - beamWidth, 0, p.x + beamWidth, 0);
      beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
      beamGrad.addColorStop(0.2, beamColor);
      beamGrad.addColorStop(0.5, '#ffffff');
      beamGrad.addColorStop(0.8, beamColor);
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = beamGrad;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 24;

      const widthJitter = (Math.random() - 0.5) * 6;
      const drawWidth = beamWidth + widthJitter;

      ctx.fillRect(p.x - drawWidth / 2, 0, drawWidth, p.y - 10);

      // Core Laser Beam
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = beamColor;
      ctx.shadowBlur = 16;
      ctx.fillRect(p.x - drawWidth / 4, 0, drawWidth / 2, p.y - 10);

      // Energy Pulse Rings sliding rapidly up the beam
      ctx.strokeStyle = beamColor;
      ctx.lineWidth = 3;
      const ringOffset = (gameEngine.gameTime * 24) % 80;
      for (let ry = p.y - 20 - ringOffset; ry > 0; ry -= 80) {
        ctx.beginPath();
        ctx.ellipse(p.x, ry, drawWidth * 0.6, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Muzzle Flare at Ship Nose
      const muzzleRadius = drawWidth * 0.85 + Math.sin(gameEngine.gameTime * 0.5) * 6;
      const muzzleGrad = ctx.createRadialGradient(
        p.x,
        p.y - 14,
        0,
        p.x,
        p.y - 14,
        muzzleRadius
      );
      muzzleGrad.addColorStop(0, '#ffffff');
      muzzleGrad.addColorStop(0.4, beamColor);
      muzzleGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = muzzleGrad;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 14, muzzleRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // 3.7.5. GRAVITY WELL SINGULARITY VORTEX & PHASE-SHIFT PULSE RENDERING
    if (gameEngine.state === GameState.PLAYING) {
      // Gravity Well Singularity
      if (gameEngine.player.gravityWellActive && (gameEngine.player.gravityWellTimer || 0) > 0) {
        const gx = gameEngine.player.gravityWellX || gameEngine.width / 2;
        const gy = gameEngine.player.gravityWellY || 100;
        ctx.save();
        ctx.translate(gx, gy);
        const rot = gameEngine.gameTime * 0.1;

        const singGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 120);
        singGrad.addColorStop(0, '#000000');
        singGrad.addColorStop(0.35, 'rgba(168, 85, 247, 0.85)');
        singGrad.addColorStop(0.75, 'rgba(126, 34, 206, 0.35)');
        singGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = singGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 120, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(rot);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 18;

        for (let r = 24; r <= 84; r += 20) {
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r * 0.45, rot, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Phase-Shift Spatial Distortion Ring
      if ((gameEngine.player.phaseShiftPulseTimer || 0) > 0) {
        const px = gameEngine.player.x;
        const py = gameEngine.player.y;
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 22;

        const pulseRadius = 75 + Math.sin(gameEngine.gameTime * 0.3) * 8;
        ctx.beginPath();
        ctx.arc(px, py, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, pulseRadius * 0.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Vulnerability Window HUD Banner
      let activeVuln = false;
      for (const e of gameEngine.enemies) {
        if (e.active && (e.type === 'boss' || e.type === 'midboss')) {
          if ((e.vulnerabilityTimer || 0) > 0 || e.isVulnerableWindow || e.phase >= 2) {
            activeVuln = true;
            break;
          }
        }
      }

      if (activeVuln) {
        ctx.save();
        const bannerY = 42;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.fillRect(gameEngine.width / 2 - 170, bannerY - 14, 340, 26);
        ctx.strokeRect(gameEngine.width / 2 - 170, bannerY - 14, 340, 26);

        ctx.font = '900 10px monospace';
        ctx.fillStyle = '#facc15';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 8;
        ctx.fillText('⚡ VULNERABILITY WINDOW ACTIVE (3X GRAZE YIELD) ⚡', gameEngine.width / 2, bannerY);
        ctx.restore();
      }
    }

    // 3.8. PowerUp Items Rendering
    if (gameEngine.state === GameState.PLAYING) {
      for (const item of gameEngine.pool.powerUps) {
        if (!item.active) continue;

        ctx.save();
        ctx.translate(item.x, item.y);

        let itemColor = '#f59e0b';
        let label = 'P';

        if (item.type === 'POWER') { itemColor = '#f59e0b'; label = 'P'; }
        else if (item.type === 'SPEED') { itemColor = '#38bdf8'; label = 'S'; }
        else if (item.type === 'LASER') { itemColor = '#10b981'; label = 'L'; }
        else if (item.type === 'MISSILE') { itemColor = '#ef4444'; label = 'M'; }
        else if (item.type === 'WAVE') { itemColor = '#a855f7'; label = 'W'; }
        else if (item.type === 'DRONE') { itemColor = '#e2e8f0'; label = 'D'; }
        else if (item.type === 'SHIELD') { itemColor = '#facc15'; label = 'B'; }
        else if (item.type === 'ENERGY') { itemColor = '#ec4899'; label = 'E'; }

        // Outer Glow Pulse
        const pulseRadius = item.radius + Math.sin(item.floatPhase * 2) * 2;
        ctx.shadowColor = itemColor;
        ctx.shadowBlur = 16;

        // Spinning Hexagonal Hull
        ctx.save();
        ctx.rotate(item.rotation);
        ctx.strokeStyle = itemColor;
        ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';

        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * pulseRadius;
          const py = Math.sin(a) * pulseRadius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Orbiting Energy Light Beads
        for (let b = 0; b < 2; b++) {
          const ba = item.rotation * 2 + (b * Math.PI);
          const bx = Math.cos(ba) * (pulseRadius + 6);
          const by = Math.sin(ba) * (pulseRadius + 6);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bx, by, 2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Inner Core Badge
        ctx.fillStyle = itemColor;
        ctx.beginPath();
        ctx.arc(0, 0, pulseRadius * 0.58, 0, Math.PI * 2);
        ctx.fill();

        // Letter Designation
        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 1);

        ctx.restore();
      }
    }

    // 4. Player Starfighter Ship Drawing
    if (gameEngine.state === GameState.PLAYING) {
      const p = gameEngine.player;
      const cust = gameEngine.customization.ship;
      ctx.save();
      ctx.translate(p.x, p.y);

      // Reactive Flight Roll/Bank Angle
      const bankAngle = Math.max(-0.25, Math.min(0.25, p.vx * 0.04));
      ctx.rotate(bankAngle);

      // Shield Barrier Visual Outer Dome
      if (p.shield > 0) {
        ctx.save();
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;

        const barrierRadius = p.radius * 1.5 + Math.sin(gameEngine.gameTime * 0.1) * 2;
        ctx.beginPath();
        ctx.arc(0, 0, barrierRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
        ctx.fill();

        // Rotating Shield Nodes
        ctx.fillStyle = '#ffffff';
        const nodeCount = p.shield === 2 ? 4 : 2;
        for (let s = 0; s < nodeCount; s++) {
          const sa = (gameEngine.gameTime * 0.06) + (s * Math.PI * 2) / nodeCount;
          const sx = Math.cos(sa) * barrierRadius;
          const sy = Math.sin(sa) * barrierRadius;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      const isWhite = p.polarity === Polarity.WHITE;
      const hullColor = cust.primaryColor || (isWhite ? '#0f172a' : '#18181b');
      const trimColor = cust.secondaryColor || (isWhite ? '#38bdf8' : '#f43f5e');
      const wingGlow = isWhite ? '#38bdf8' : '#f43f5e';
      const coreGlow = isWhite ? '#e0f2fe' : '#ffe4e6';

      // Polarity Switch Pulse Ripple
      if (p.flipPulseTimer > 0) {
        ctx.strokeStyle = wingGlow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, (16 - p.flipPulseTimer) * 4.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Invulnerable flashing check
      if (p.invulnerableTimer === 0 || Math.floor(p.invulnerableTimer / 4) % 2 === 0) {
        // --- 1. TWIN ENGINE PLASMA THRUSTER PLUMES ---
        const thrustLen = 16 + Math.random() * 8;
        const engineGrad = ctx.createLinearGradient(0, p.radius * 0.7, 0, p.radius * 0.7 + thrustLen);
        engineGrad.addColorStop(0, '#ffffff');
        engineGrad.addColorStop(0.4, wingGlow);
        engineGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = engineGrad;
        // Left Thruster
        ctx.beginPath();
        ctx.moveTo(-6, p.radius * 0.7);
        ctx.lineTo(-3, p.radius * 0.7 + thrustLen);
        ctx.lineTo(0, p.radius * 0.7);
        ctx.fill();
        // Right Thruster
        ctx.beginPath();
        ctx.moveTo(0, p.radius * 0.7);
        ctx.lineTo(3, p.radius * 0.7 + thrustLen);
        ctx.lineTo(6, p.radius * 0.7);
        ctx.fill();

        // --- 2. VECTOR WING GEOMETRY (Interactive Focus Transformation) ---
        const wingSpread = p.isFocused ? 0.75 : 1.15;

        ctx.shadowColor = wingGlow;
        ctx.shadowBlur = p.isFocused ? 18 : 12;
        ctx.fillStyle = hullColor;
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 2.5;

        const chassis = cust.chassisId;

        if (chassis === 'valkyrie') {
          // Valkyrie Interceptor
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.35); // Sharp Nose Cone
          ctx.lineTo(-p.radius * 0.35, -p.radius * 0.4); // Inner Wing Joint Left
          ctx.lineTo(-p.radius * wingSpread, p.radius * 0.85); // Wing Tip Left
          ctx.lineTo(-p.radius * 0.6 * wingSpread, p.radius * 0.95); // Outer Intake Left
          ctx.lineTo(-p.radius * 0.25, p.radius * 0.65); // Rear Inner Left
          ctx.lineTo(0, p.radius * 0.8); // Center Engine Tail
          ctx.lineTo(p.radius * 0.25, p.radius * 0.65); // Rear Inner Right
          ctx.lineTo(p.radius * 0.6 * wingSpread, p.radius * 0.95); // Outer Intake Right
          ctx.lineTo(p.radius * wingSpread, p.radius * 0.85); // Wing Tip Right
          ctx.lineTo(p.radius * 0.35, -p.radius * 0.4); // Inner Wing Joint Right
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Wingtip Energy Blades
          ctx.fillStyle = wingGlow;
          ctx.beginPath();
          ctx.moveTo(-p.radius * wingSpread, p.radius * 0.85);
          ctx.lineTo(-p.radius * wingSpread * 1.15, p.radius * 0.2);
          ctx.lineTo(-p.radius * wingSpread * 0.85, p.radius * 0.7);
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(p.radius * wingSpread, p.radius * 0.85);
          ctx.lineTo(p.radius * wingSpread * 1.15, p.radius * 0.2);
          ctx.lineTo(p.radius * wingSpread * 0.85, p.radius * 0.7);
          ctx.fill();
        } else if (chassis === 'solaris') {
          // Solaris Mirage
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.5);
          ctx.lineTo(-p.radius * 0.5, -p.radius * 0.2);
          ctx.lineTo(-p.radius * wingSpread * 1.25, p.radius * 0.4);
          ctx.lineTo(-p.radius * 0.8, p.radius * 0.9);
          ctx.lineTo(0, p.radius * 0.6);
          ctx.lineTo(p.radius * 0.8, p.radius * 0.9);
          ctx.lineTo(p.radius * wingSpread * 1.25, p.radius * 0.4);
          ctx.lineTo(p.radius * 0.5, -p.radius * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = wingGlow;
          ctx.globalAlpha = 0.6;
          ctx.beginPath();
          ctx.moveTo(-p.radius * 0.5, -p.radius * 0.2);
          ctx.lineTo(-p.radius * wingSpread * 1.25, p.radius * 0.4);
          ctx.lineTo(-p.radius * 0.8, p.radius * 0.9);
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(p.radius * 0.5, -p.radius * 0.2);
          ctx.lineTo(p.radius * wingSpread * 1.25, p.radius * 0.4);
          ctx.lineTo(p.radius * 0.8, p.radius * 0.9);
          ctx.fill();
          ctx.globalAlpha = 1.0;
        } else if (chassis === 'titan') {
          // Titan Dreadnought
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.2);
          ctx.lineTo(-p.radius * 0.6, -p.radius * 0.7);
          ctx.lineTo(-p.radius * wingSpread * 1.1, -p.radius * 0.1);
          ctx.lineTo(-p.radius * wingSpread * 1.1, p.radius * 0.8);
          ctx.lineTo(-p.radius * 0.4, p.radius * 0.95);
          ctx.lineTo(0, p.radius * 0.75);
          ctx.lineTo(p.radius * 0.4, p.radius * 0.95);
          ctx.lineTo(p.radius * wingSpread * 1.1, p.radius * 0.8);
          ctx.lineTo(p.radius * wingSpread * 1.1, -p.radius * 0.1);
          ctx.lineTo(p.radius * 0.6, -p.radius * 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = trimColor;
          ctx.fillRect(-p.radius * wingSpread * 1.15, -p.radius * 0.3, 6, p.radius * 0.8);
          ctx.fillRect(p.radius * wingSpread * 1.15 - 6, -p.radius * 0.3, 6, p.radius * 0.8);
        } else if (chassis === 'aetheria') {
          // Aetheria Chrono-Wing
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.7);
          ctx.lineTo(-p.radius * 0.4, -p.radius * 0.5);
          ctx.lineTo(-p.radius * wingSpread * 1.4, p.radius * 0.6);
          ctx.lineTo(-p.radius * wingSpread * 0.9, p.radius * 0.9);
          ctx.lineTo(-p.radius * 0.25, p.radius * 0.6);
          ctx.lineTo(0, p.radius * 0.95);
          ctx.lineTo(p.radius * 0.25, p.radius * 0.6);
          ctx.lineTo(p.radius * wingSpread * 0.9, p.radius * 0.9);
          ctx.lineTo(p.radius * wingSpread * 1.4, p.radius * 0.6);
          ctx.lineTo(p.radius * 0.4, -p.radius * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Temporal Flux Wings
          ctx.fillStyle = '#38bdf8';
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          ctx.arc(-p.radius * wingSpread * 1.1, p.radius * 0.3, 8, 0, Math.PI * 2);
          ctx.arc(p.radius * wingSpread * 1.1, p.radius * 0.3, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1.0;
        } else if (chassis === 'hyperion') {
          // Hyperion Sol-Buster
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.4);
          ctx.lineTo(-p.radius * 0.7, -p.radius * 0.8);
          ctx.lineTo(-p.radius * wingSpread * 1.25, -p.radius * 0.3);
          ctx.lineTo(-p.radius * wingSpread * 1.25, p.radius * 0.7);
          ctx.lineTo(-p.radius * 0.5, p.radius * 1.1);
          ctx.lineTo(0, p.radius * 0.85);
          ctx.lineTo(p.radius * 0.5, p.radius * 1.1);
          ctx.lineTo(p.radius * wingSpread * 1.25, p.radius * 0.7);
          ctx.lineTo(p.radius * wingSpread * 1.25, -p.radius * 0.3);
          ctx.lineTo(p.radius * 0.7, -p.radius * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Coronal Thermal Vents
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(-p.radius * wingSpread * 0.9, -p.radius * 0.2, 4, p.radius * 0.6);
          ctx.fillRect(p.radius * wingSpread * 0.9 - 4, -p.radius * 0.2, 4, p.radius * 0.6);
        } else {
          // Obsidian Spectre
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.6);
          ctx.lineTo(-p.radius * 0.25, -p.radius * 0.8);
          ctx.lineTo(-p.radius * wingSpread * 1.3, p.radius * 0.85);
          ctx.lineTo(-p.radius * 0.3, p.radius * 0.5);
          ctx.lineTo(0, p.radius * 0.85);
          ctx.lineTo(p.radius * 0.3, p.radius * 0.5);
          ctx.lineTo(p.radius * wingSpread * 1.3, p.radius * 0.85);
          ctx.lineTo(p.radius * 0.25, -p.radius * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // --- 3. DECAL OVERLAY ---
        const decal = cust.decalPattern;
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.2;
        if (decal === 'apex_stripe') {
          ctx.beginPath();
          ctx.moveTo(0, -p.radius * 1.1);
          ctx.lineTo(0, p.radius * 0.5);
          ctx.stroke();
        } else if (decal === 'hex_mesh') {
          for (let h = -8; h <= 8; h += 6) {
            ctx.beginPath();
            ctx.arc(0, h, 4, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (decal === 'cyber_matrix') {
          ctx.strokeRect(-6, -10, 12, 18);
        } else if (decal === 'racing_stripes') {
          ctx.beginPath();
          ctx.moveTo(-3, -p.radius * 0.8); ctx.lineTo(-3, p.radius * 0.4);
          ctx.moveTo(3, -p.radius * 0.8); ctx.lineTo(3, p.radius * 0.4);
          ctx.stroke();
        }

        // --- 4. COCKPIT CANOPY GLASS ---
        const canopyGrad = ctx.createLinearGradient(0, -p.radius * 0.8, 0, 0);
        canopyGrad.addColorStop(0, '#ffffff');
        canopyGrad.addColorStop(0.6, wingGlow);
        canopyGrad.addColorStop(1, hullColor);

        ctx.fillStyle = canopyGrad;
        ctx.beginPath();
        ctx.ellipse(0, -p.radius * 0.35, 4.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // --- 4b. VECTOR REACTOR .PAINTER SYSTEM ---
        const reactorAngle = p.reactorCoreAngle || (gameEngine.gameTime * 0.08);
        const therm = p.thermalLoad || 20;
        const reactorColor = therm > 70 ? '#f43f5e' : therm > 45 ? '#f59e0b' : wingGlow;

        ctx.save();
        ctx.rotate(reactorAngle);
        ctx.strokeStyle = reactorColor;
        ctx.lineWidth = 1.8;
        ctx.shadowColor = reactorColor;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        const sides = 6;
        const rRad = p.hitboxRadius * 2.8;
        for (let s = 0; s < sides; s++) {
          const sa = (s * Math.PI * 2) / sides;
          const sx = Math.cos(sa) * rRad;
          const sy = Math.sin(sa) * rRad;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.rotate(-reactorAngle * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, p.hitboxRadius * 1.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // --- 4c. ADVANCED TECH UPGRADE VISUAL ATTACHMENTS ---
        const rpg = gameEngine.rpgStats;
        if (rpg) {
          // Plasma Aegis Wings Visual Attachment
          if (rpg.plasmaAegisWings) {
            ctx.save();
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 2.5;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.moveTo(-p.radius * wingSpread * 1.3, p.radius * 0.4);
            ctx.lineTo(-p.radius * wingSpread * 1.8, -p.radius * 0.2);
            ctx.moveTo(p.radius * wingSpread * 1.3, p.radius * 0.4);
            ctx.lineTo(p.radius * wingSpread * 1.8, -p.radius * 0.2);
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-p.radius * wingSpread * 1.8, -p.radius * 0.2, 3, 0, Math.PI * 2);
            ctx.arc(p.radius * wingSpread * 1.8, -p.radius * 0.2, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Overcharge Capacitors Visual Core Ring
          if (rpg.overchargeCapacitors || p.laserEnergy >= 100) {
            ctx.save();
            ctx.rotate(-gameEngine.gameTime * 0.12);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.8;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 18;
            ctx.strokeRect(-p.radius * 0.85, -p.radius * 0.85, p.radius * 1.7, p.radius * 1.7);
            ctx.restore();
          }

          // Chronos Shift Stance Dilation Aura
          if (rpg.chronosShiftFocus && p.isFocused) {
            ctx.save();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius * 2.2 + Math.sin(gameEngine.gameTime * 0.2) * 4, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
            ctx.beginPath();
            ctx.arc(0, 0, p.radius * 2.8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Power Level Upgraded Wing Turrets
          if (p.powerLevel >= 3) {
            ctx.fillStyle = trimColor;
            ctx.strokeStyle = wingGlow;
            ctx.lineWidth = 1.5;
            ctx.fillRect(-p.radius * wingSpread * 0.9, -p.radius * 0.6, 3, p.radius * 0.8);
            ctx.fillRect(p.radius * wingSpread * 0.9 - 3, -p.radius * 0.6, 3, p.radius * 0.8);
          }
        }

        // --- 5. VISIBLE GLOWING HITBOX CORE & PRECISION TARGET SIGHT ---
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 12;
        ctx.fillStyle = p.isFocused ? '#f59e0b' : coreGlow;
        ctx.beginPath();
        ctx.arc(0, 0, p.hitboxRadius, 0, Math.PI * 2);
        ctx.fill();

        // Interactive Target Crosshair when Focused
        if (p.isFocused) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.2;

          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.08);

          // Spinning Precision Ring
          ctx.beginPath();
          ctx.arc(0, 0, p.grazeRadius * 0.75, 0, Math.PI * 2);
          ctx.stroke();

          // Crosshair Spikes
          ctx.beginPath();
          ctx.moveTo(-p.grazeRadius, 0); ctx.lineTo(-p.grazeRadius * 0.5, 0);
          ctx.moveTo(p.grazeRadius * 0.5, 0); ctx.lineTo(p.grazeRadius, 0);
          ctx.moveTo(0, -p.grazeRadius); ctx.lineTo(0, -p.grazeRadius * 0.5);
          ctx.moveTo(0, p.grazeRadius * 0.5); ctx.lineTo(0, p.grazeRadius);
          ctx.stroke();

          ctx.restore();
        }
      }

      ctx.restore();

      // 4b. Wingmen Companion Drones Drawing
      const isWhiteWing = p.polarity === Polarity.WHITE;
      const wingmanGlow = isWhiteWing ? '#38bdf8' : '#f43f5e';
      const wingmanCore = isWhiteWing ? '#e0f2fe' : '#ffe4e6';
      const droneDesign = cust.droneDesign;

      for (const w of gameEngine.wingmen) {
        // Translucent Energy Tether
        const tetherDist = Math.hypot(w.x - p.x, w.y - p.y);
        if (tetherDist < 140) {
          ctx.save();
          ctx.strokeStyle = wingmanGlow;
          ctx.globalAlpha = Math.max(0.15, 0.5 - tetherDist / 220);
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(w.x, w.y);
          ctx.stroke();

          // Flowing Light Bead
          const beadOffset = (gameEngine.gameTime * 0.06) % 1.0;
          const bx = p.x + (w.x - p.x) * beadOffset;
          const by = p.y + (w.y - p.y) * beadOffset;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }

        // Drone Pod Drawing
        ctx.save();
        ctx.translate(w.x, w.y);

        if (w.firingFlash > 0) {
          ctx.strokeStyle = wingmanCore;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.shadowColor = wingmanGlow;
        ctx.shadowBlur = 12;
        ctx.fillStyle = cust.primaryColor || (isWhiteWing ? '#0f172a' : '#18181b');
        ctx.strokeStyle = cust.secondaryColor || wingmanGlow;
        ctx.lineWidth = 2;

        if (droneDesign === 'pincers') {
          // Pincer Claws
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.save();
          ctx.rotate(w.aimAngle);
          ctx.beginPath();
          ctx.moveTo(-2, -10); ctx.lineTo(8, -14); ctx.lineTo(10, -6);
          ctx.moveTo(-2, 10); ctx.lineTo(8, 14); ctx.lineTo(10, 6);
          ctx.stroke();
          ctx.restore();
        } else if (droneDesign === 'spheres') {
          // Defense Spheres
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.06);
          ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (droneDesign === 'chrono_spheres') {
          // Chrono Time Orbs
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.09);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(-10, -10, 20, 20);
          ctx.rotate(Math.PI / 4);
          ctx.strokeStyle = '#7dd3fc';
          ctx.strokeRect(-8, -8, 16, 16);
          ctx.restore();
          ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (droneDesign === 'singularity_relays') {
          // Singularity Graviton Relays
          ctx.save();
          ctx.rotate(-gameEngine.gameTime * 0.1);
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-12, 0); ctx.lineTo(12, 0);
          ctx.moveTo(0, -12); ctx.lineTo(0, 12);
          ctx.stroke();
          ctx.restore();
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
        } else if (droneDesign === 'scythes') {
          // Scythe Rotors
          ctx.save();
          ctx.rotate(gameEngine.gameTime * 0.12);
          for (let b = 0; b < 3; b++) {
            const ba = (b * Math.PI * 2) / 3;
            ctx.fillStyle = cust.secondaryColor || wingmanGlow;
            ctx.fillRect(Math.cos(ba) * 3, Math.sin(ba) * 3, 10, 2.5);
          }
          ctx.restore();
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
        } else {
          // Heavy Turrets
          ctx.fillRect(-7, -7, 14, 14);
          ctx.strokeRect(-7, -7, 14, 14);
          ctx.save();
          ctx.rotate(w.aimAngle);
          ctx.fillStyle = cust.secondaryColor || wingmanGlow;
          ctx.fillRect(2, -4, 10, 3);
          ctx.fillRect(2, 1, 10, 3);
          ctx.restore();
        }

        // Glowing Core Eye
        ctx.fillStyle = wingmanCore;
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // 5. Floating Text Overlay
    for (const ft of gameEngine.pool.floatingTexts) {
      if (!ft.active) continue;
      ctx.save();
      ctx.font = `bold ${Math.floor(14 * ft.scale)}px sans-serif`;
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = ft.alpha;
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 5.5. Active Combo Multiplier Canvas Widget
    if (gameEngine.state === GameState.PLAYING && gameEngine.player.comboCount > 0) {
      const p = gameEngine.player;
      const comboCount = p.comboCount;
      const mult = p.comboMultiplier || 1.0;
      const dmgBonus = p.comboDamageMult || 1.0;
      const timerRatio = Math.max(0, Math.min(1, p.comboTimer / (p.comboMaxTimer || 180)));

      ctx.save();
      const widgetX = 18;
      const widgetY = 75;
      const widgetWidth = 175;
      const widgetHeight = 54;

      const comboColor = comboCount >= 50 ? '#ec4899' : comboCount >= 35 ? '#a855f7' : comboCount >= 20 ? '#ef4444' : comboCount >= 10 ? '#f59e0b' : '#38bdf8';

      // Card Background Glass
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = comboColor;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = comboColor;
      ctx.shadowBlur = 12;

      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(widgetX, widgetY, widgetWidth, widgetHeight, 6);
      } else {
        ctx.rect(widgetX, widgetY, widgetWidth, widgetHeight);
      }
      ctx.fill();
      ctx.stroke();

      // Header Row: "COMBO x12" + Multiplier
      ctx.font = '900 13px sans-serif';
      ctx.fillStyle = comboColor;
      ctx.textAlign = 'left';
      ctx.fillText(`COMBO x${comboCount}`, widgetX + 10, widgetY + 20);

      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'right';
      ctx.fillText(`${mult.toFixed(1)}x MULT`, widgetX + widgetWidth - 10, widgetY + 20);

      // Stat Boost Row
      ctx.font = 'bold 9px sans-serif';
      ctx.fillStyle = '#34d399';
      ctx.textAlign = 'left';
      ctx.fillText(`ATK POWER: +${Math.round((dmgBonus - 1) * 100)}%`, widgetX + 10, widgetY + 34);

      // Decay Timer Gauge Bar
      const barX = widgetX + 10;
      const barY = widgetY + 41;
      const barW = widgetWidth - 20;
      const barH = 4;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.fillRect(barX, barY, barW, barH);

      ctx.fillStyle = comboColor;
      ctx.fillRect(barX, barY, barW * timerRatio, barH);

      ctx.restore();
    }

    // 6. Multi-Phase Boss Health Bar Overlay
    if (gameEngine.activeBoss && gameEngine.activeBoss.active) {
      const b = gameEngine.activeBoss;
      const stage = gameEngine.stats.stage;
      const maxPhases = b.maxPhases || 3;
      const currentPhase = b.phase || 1;
      const phaseHp = b.phaseHp !== undefined ? b.phaseHp : b.hp;
      const phaseMaxHps = b.phaseMaxHp || [b.maxHp / 3, b.maxHp / 3, b.maxHp / 3];
      const activePhaseMaxHp = phaseMaxHps[currentPhase - 1] || (b.maxHp / maxPhases);
      const activePhaseRatio = Math.max(0, Math.min(1, phaseHp / activePhaseMaxHp));

      const barWidth = gameEngine.width - 60;
      const barHeight = 16;
      const startX = 30;
      const startY = 32;

      const bossName = b.bossName || (stage === 1 ? 'AEGIS TITAN-CORE' : stage === 2 ? 'VOIR-ARCHON VORTEX MONARCH' : 'CHRONO OMEGA GOD-ENGINE');
      const bossTitle = b.bossTitle || 'HEAVY SIEGE DREADNOUGHT';

      ctx.save();

      // Title & Name Label Row
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 6;
      ctx.fillText(bossName, startX, startY - 12);

      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#a1a1aa';
      ctx.fillText(` // ${bossTitle}`, startX + ctx.measureText(bossName).width + 6, startY - 12);

      // Phase Badge on Right
      const phaseBadgeText = currentPhase === 3 ? 'FINAL PHASE [DANGER]' : `PHASE ${currentPhase} / ${maxPhases}`;
      const phaseBadgeColor = currentPhase === 3 ? '#ef4444' : currentPhase === 2 ? '#f59e0b' : '#38bdf8';

      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = phaseBadgeColor;
      ctx.textAlign = 'right';
      ctx.fillText(phaseBadgeText, startX + barWidth, startY - 12);

      // Frame Backdrop
      ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
      ctx.fillRect(startX - 2, startY - 2, barWidth + 4, barHeight + 4);

      ctx.strokeStyle = b.phaseTransitioning ? '#f43f5e' : '#3f3f46';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(startX - 2, startY - 2, barWidth + 4, barHeight + 4);

      // Multi-Segment Phase Bar
      const segmentWidth = barWidth / maxPhases;

      for (let p = 1; p <= maxPhases; p++) {
        const segX = startX + (p - 1) * segmentWidth;

        if (p < currentPhase) {
          // Completed (Destroyed) Phase Segment
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
          ctx.fillRect(segX + 1, startY, segmentWidth - 2, barHeight);

          ctx.font = 'bold 9px sans-serif';
          ctx.fillStyle = '#ef4444';
          ctx.textAlign = 'center';
          ctx.fillText(`[P${p} BROKEN]`, segX + segmentWidth / 2, startY + 12);

        } else if (p === currentPhase) {
          // Active Phase Segment
          if (b.phaseTransitioning) {
            // Flashing Phase Shift State
            const flash = (gameEngine.gameTime % 10) < 5;
            ctx.fillStyle = flash ? '#f43f5e' : 'rgba(244, 63, 94, 0.3)';
            ctx.fillRect(segX + 1, startY, segmentWidth - 2, barHeight);

            ctx.font = 'bold 10px sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.fillText('PHASE TRANSITION IN PROGRESS...', startX + barWidth / 2, startY + 12);
          } else {
            // Active Bar Fill
            const activeFillWidth = (segmentWidth - 2) * activePhaseRatio;

            let fillGrad = ctx.createLinearGradient(segX, 0, segX + activeFillWidth, 0);
            if (p === 1) {
              fillGrad.addColorStop(0, '#0284c7');
              fillGrad.addColorStop(1, '#38bdf8');
            } else if (p === 2) {
              fillGrad.addColorStop(0, '#a855f7');
              fillGrad.addColorStop(1, '#f59e0b');
            } else {
              fillGrad.addColorStop(0, '#dc2626');
              fillGrad.addColorStop(1, '#f43f5e');
            }

            ctx.fillStyle = fillGrad;
            ctx.fillRect(segX + 1, startY, activeFillWidth, barHeight);

            // Active Segment Text Overlay
            ctx.font = 'bold 9px sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            const hpText = `${Math.ceil(phaseHp).toLocaleString()} / ${activePhaseMaxHp.toLocaleString()} HP (${Math.ceil(activePhaseRatio * 100)}%)`;
            ctx.fillText(hpText, segX + segmentWidth / 2, startY + 12);
          }

        } else {
          // Locked / Upcoming Phase Segment
          ctx.fillStyle = 'rgba(24, 24, 27, 0.7)';
          ctx.fillRect(segX + 1, startY, segmentWidth - 2, barHeight);

          ctx.font = '9px sans-serif';
          ctx.fillStyle = '#71717a';
          ctx.textAlign = 'center';
          ctx.fillText(`[P${p} LOCKED]`, segX + segmentWidth / 2, startY + 12);
        }

        // Vertical Notch Separator
        if (p < maxPhases) {
          ctx.strokeStyle = '#52525b';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(segX + segmentWidth, startY - 2);
          ctx.lineTo(segX + segmentWidth, startY + barHeight + 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    // 6b. Mid-Boss Health Bar Overlay
    const activeMidboss = gameEngine.enemies.find((e) => e.active && e.type === 'midboss');
    if (activeMidboss && (!gameEngine.activeBoss || !gameEngine.activeBoss.active)) {
      const mb = activeMidboss;
      const barWidth = gameEngine.width - 80;
      const barHeight = 12;
      const startX = 40;
      const startY = 32;

      const midName = mb.bossName || 'ELITE MID-BOSS';
      const midTitle = mb.bossTitle || 'CORVETTE SIEGE UNIT';
      const hpRatio = Math.max(0, Math.min(1, mb.hp / mb.maxHp));

      ctx.save();

      // Title & Name Label Row
      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = '#f59e0b';
      ctx.textAlign = 'left';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 6;
      ctx.fillText(midName, startX, startY - 10);

      ctx.font = '9px sans-serif';
      ctx.fillStyle = '#a1a1aa';
      ctx.fillText(` // ${midTitle}`, startX + ctx.measureText(midName).width + 6, startY - 10);

      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = '#f59e0b';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.ceil(mb.hp)} / ${mb.maxHp} HP`, startX + barWidth, startY - 10);

      // Frame
      ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
      ctx.fillRect(startX - 2, startY - 2, barWidth + 4, barHeight + 4);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(startX - 2, startY - 2, barWidth + 4, barHeight + 4);

      // Fill Bar
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(startX, startY, barWidth * hpRatio, barHeight);

      ctx.restore();
    }

    // 6c. Boss Cinematic Entrance Warning Indicator Overlay
    const enteringBoss = gameEngine.enemies.find((e) => e.active && e.isEntering);
    if (enteringBoss) {
      const flash = Math.floor(gameEngine.gameTime / 6) % 2 === 0;
      ctx.save();

      // Flashing Hazard Vignette Border
      ctx.fillStyle = flash ? 'rgba(239, 68, 68, 0.22)' : 'rgba(245, 158, 11, 0.12)';
      ctx.fillRect(0, 0, gameEngine.width, 28);
      ctx.fillRect(0, gameEngine.height - 28, gameEngine.width, 28);

      // Flashing Hazard Lines
      ctx.fillStyle = flash ? '#ef4444' : '#f59e0b';
      ctx.fillRect(0, 24, gameEngine.width, 4);
      ctx.fillRect(0, gameEngine.height - 28, gameEngine.width, 4);

      // Center Cinematic Banner Box
      const bannerW = gameEngine.width - 60;
      const bannerH = 68;
      const bannerX = 30;
      const bannerY = gameEngine.height / 2 - 34;

      ctx.fillStyle = 'rgba(9, 9, 11, 0.94)';
      ctx.strokeStyle = flash ? '#ef4444' : '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = flash ? '#ef4444' : '#f59e0b';
      ctx.shadowBlur = 22;

      ctx.fillRect(bannerX, bannerY, bannerW, bannerH);
      ctx.strokeRect(bannerX, bannerY, bannerW, bannerH);

      // Warning Title & Boss Name
      ctx.font = '900 13px sans-serif';
      ctx.fillStyle = flash ? '#ef4444' : '#f59e0b';
      ctx.textAlign = 'center';
      ctx.fillText('/// DANGER: CAPITAL CLASS WARSHIP APPROACHING ///', gameEngine.width / 2, bannerY + 26);

      const bName = enteringBoss.bossName || 'MECHA SIEGE UNIT';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(bName, gameEngine.width / 2, bannerY + 52);

      // Target Lock Brackets
      if (enteringBoss.x && enteringBoss.y) {
        const bx = enteringBoss.x;
        const by = enteringBoss.y;
        const size = enteringBoss.radius + 24;

        ctx.strokeStyle = flash ? '#ef4444' : '#f59e0b';
        ctx.lineWidth = 3;

        // Top-left
        ctx.beginPath();
        ctx.moveTo(bx - size, by - size + 18); ctx.lineTo(bx - size, by - size); ctx.lineTo(bx - size + 18, by - size);
        ctx.stroke();
        // Top-right
        ctx.beginPath();
        ctx.moveTo(bx + size - 18, by - size); ctx.lineTo(bx + size, by - size); ctx.lineTo(bx + size, by - size + 18);
        ctx.stroke();
        // Bottom-left
        ctx.beginPath();
        ctx.moveTo(bx - size, by + size - 18); ctx.lineTo(bx - size, by + size); ctx.lineTo(bx - size + 18, by + size);
        ctx.stroke();
        // Bottom-right
        ctx.beginPath();
        ctx.moveTo(bx + size - 18, by + size); ctx.lineTo(bx + size, by + size); ctx.lineTo(bx + size, by + size - 18);
        ctx.stroke();
      }

      ctx.restore();
    }

    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') {
      triggerHaptic('touch');
    }
    updateTouchTarget(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons > 0 || e.pointerType === 'touch') {
      updateTouchTarget(e);
    }
  };

  const handlePointerUp = () => {
    gameEngine.touchMoveTarget = null;
  };

  const updateTouchTarget = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 600 / rect.width;
    const scaleY = 800 / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    gameEngine.touchMoveTarget = {
      x: Math.max(20, Math.min(580, x)),
      y: Math.max(20, Math.min(780, y)),
    };
  };

  return (
    <div className="relative w-full h-[100dvh] max-h-[100dvh] flex flex-col lg:grid lg:grid-cols-[220px_1fr_220px] xl:grid-cols-[260px_1fr_260px] bg-slate-950 text-white font-mono select-none overflow-hidden min-h-0">
      {/* LEFT PANEL - SHIP DIAGNOSTICS & SYSTEM STATUS */}
      <ShipDiagnosticsPanel
        score={score}
        highScore={highScore}
        polarity={polarity}
        lives={lives}
        homingEnergy={homingEnergy}
        laserEnergy={laserEnergy}
        onOpenHangar={() => setShowHangar(true)}
        className="hidden lg:flex"
      />

      {/* CENTER GAME VIEWPORT */}
      <main className="relative flex-1 h-full min-h-0 w-full flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#0b1329_0%,#020617_100%)] overflow-hidden p-1 sm:p-2">
        {/* HUD Top Bar Overlay (Visible on smaller screens / mobile) */}
        <div className="absolute top-0 left-0 right-0 z-10 flex lg:hidden items-center justify-between px-2.5 py-1.5 bg-slate-950/90 border-b border-slate-800 text-[10px] sm:text-xs shrink-0">
          <div>
            <span className="text-[8px] text-slate-500 block">SCORE</span>
            <span className="font-extrabold text-sky-400">{score.toLocaleString()}</span>
          </div>

          <div className="flex items-center gap-1">
            {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
              <div key={i} className="w-2 h-2 rounded-xs border border-sky-400 bg-sky-400/40" />
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowTutorial(true)}
              className="px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-[9px] hover:bg-slate-800 rounded"
            >
              INFO
            </button>
            <button
              onClick={() => {
                const muted = soundEngine.toggleMute();
                setIsMuted(muted);
              }}
              className="px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-[9px] hover:bg-slate-800 rounded"
            >
              {isMuted ? 'MUTED' : 'AUDIO'}
            </button>
            <button
              onClick={() => {
                if (gameEngine.state === GameState.PLAYING) {
                  gameEngine.state = GameState.PAUSED;
                  setGameState(GameState.PAUSED);
                } else if (gameEngine.state === GameState.PAUSED) {
                  gameEngine.state = GameState.PLAYING;
                  setGameState(GameState.PLAYING);
                }
              }}
              className="px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-[9px] hover:bg-slate-800 rounded"
            >
              PAUSE
            </button>
          </div>
        </div>

        {/* HTML5 Canvas Viewport */}
        <div
          ref={containerRef}
          className="relative h-full w-auto aspect-[3/4] max-h-full max-w-full flex items-center justify-center border-x border-slate-800/80 shadow-[0_0_60px_rgba(2,132,199,0.15)] bg-slate-950/40 min-h-0 overflow-hidden"
        >
          <canvas
            ref={canvasRef}
            width={600}
            height={800}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full object-contain cursor-crosshair touch-none"
          />

          {/* OVERLAYS */}

          {/* Title Screen Overlay */}
          {gameState === GameState.TITLE && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-between bg-slate-950/95 p-3 sm:p-5 text-center text-white overflow-hidden min-h-0">
              <div className="flex flex-col items-center justify-center my-auto w-full space-y-1.5 sm:space-y-2">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl border-2 border-sky-400 bg-sky-950/50 flex items-center justify-center mb-1 shadow-[0_0_20px_rgba(56,189,248,0.4)]">
                  <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-sky-400 animate-pulse" />
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-[4px] sm:tracking-[6px] text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-white to-purple-400">
                  BULLET-H3LL
                </h1>
                <p className="text-[9px] sm:text-[10px] tracking-[2px] text-slate-400 uppercase font-bold">
                  DUAL POLARITY BULLET-HELL SHOOTER
                </p>

                <div className="p-2 sm:p-3 bg-slate-900/90 border border-slate-800 rounded-xl w-full max-w-xs text-[10px] sm:text-xs my-2 space-y-1 text-left">
                  <div className="flex justify-between text-slate-400">
                    <span>HIGH SCORE</span>
                    <span className="text-sky-400 font-bold">{highScore.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>SYSTEM STATUS</span>
                    <span className="text-emerald-400 font-bold">ALL SYSTEMS ONLINE</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowBootSequence(true)}
                  className="w-full max-w-xs py-2 sm:py-2.5 bg-slate-900 hover:bg-sky-950 border border-sky-500/80 text-sky-300 font-extrabold text-[10px] sm:text-xs tracking-[2px] uppercase rounded-lg transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-sky-400" />
                  <span>🎬 WATCH BOOT INTRO DEMO</span>
                </button>

                <button
                  onClick={() => setShowGacha(true)}
                  className="w-full max-w-xs py-2 sm:py-2.5 bg-gradient-to-r from-rose-950 via-slate-900 to-sky-950 border border-rose-500/80 text-amber-300 font-extrabold text-[10px] sm:text-xs tracking-[2px] uppercase hover:brightness-125 rounded-lg transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  <span>WARP RECRUITMENT & GACHA</span>
                </button>

                <button
                  onClick={() => setShowArpgVault(true)}
                  className="w-full max-w-xs py-2 sm:py-2.5 bg-gradient-to-r from-amber-950 via-slate-900 to-rose-950 border border-amber-500/80 text-amber-300 font-extrabold text-[10px] sm:text-xs tracking-[2px] uppercase hover:brightness-125 rounded-lg transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Anvil className="w-3.5 h-3.5 text-amber-400" />
                  <span>ARPG LOOT VAULT & FORGE</span>
                </button>

                <button
                  onClick={() => setShowHangar(true)}
                  className="w-full max-w-xs py-2 sm:py-2.5 bg-slate-900 border border-sky-500/80 text-sky-300 font-bold text-[10px] sm:text-xs tracking-[2px] uppercase hover:bg-sky-950 hover:text-white rounded-lg transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                  <span>SHIP & PILOT HANGAR</span>
                </button>

                <button
                  onClick={() => {
                    gameEngine.startNewGame();
                    setGameState(GameState.PLAYING);
                  }}
                  className="w-full max-w-xs py-2.5 sm:py-3.5 bg-sky-400 text-slate-950 font-black text-xs sm:text-sm tracking-[3px] uppercase hover:bg-white rounded-lg transition-all shadow-[0_0_20px_rgba(56,189,248,0.5)] active:scale-95 cursor-pointer"
                >
                  [ PRESS START / A ]
                </button>
              </div>

              <div className="flex items-center space-x-3 mt-1 shrink-0">
                <button
                  onClick={() => setShowTutorial(true)}
                  className="text-[10px] sm:text-[11px] text-slate-400 hover:text-sky-400 underline tracking-wider cursor-pointer"
                >
                  TACTICAL MANUAL
                </button>
                <span className="text-slate-600">|</span>
                <button
                  onClick={() => setShowGamepadHelp(true)}
                  className="text-[10px] sm:text-[11px] text-emerald-400 hover:text-emerald-300 underline font-bold tracking-wider cursor-pointer"
                >
                  🎮 XINPUT CONTROLS
                </button>
              </div>
            </div>
          )}

          {/* Pause Overlay */}
          {gameState === GameState.PAUSED && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 p-4 sm:p-6 text-center text-white overflow-hidden min-h-0">
              <h2 className="text-xl sm:text-2xl font-black tracking-[4px] text-sky-400 mb-4 sm:mb-6">SYSTEM PAUSED</h2>

              <div className="flex flex-col gap-2.5 w-full max-w-xs">
                <button
                  onClick={() => {
                    gameEngine.state = GameState.PLAYING;
                    setGameState(GameState.PLAYING);
                  }}
                  className="w-full py-2.5 sm:py-3 bg-sky-400 text-slate-950 font-extrabold tracking-wider hover:bg-white rounded-lg transition-all cursor-pointer text-xs sm:text-sm"
                >
                  RESUME MISSION
                </button>
                <button
                  onClick={() => setShowHangar(true)}
                  className="w-full py-2.5 sm:py-3 bg-slate-900 border border-sky-500/80 text-sky-300 font-bold tracking-wider hover:bg-sky-950 hover:text-white rounded-lg transition-all flex items-center justify-center space-x-2 cursor-pointer text-xs sm:text-sm"
                >
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  <span>SHIP & PILOT HANGAR</span>
                </button>
                <button
                  onClick={() => {
                    gameEngine.startNewGame();
                    setGameState(GameState.PLAYING);
                  }}
                  className="w-full py-2.5 sm:py-3 bg-slate-900 border border-slate-800 text-white hover:bg-slate-800 rounded-lg transition-all cursor-pointer text-xs sm:text-sm"
                >
                  RESTART SECTOR
                </button>
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === GameState.GAME_OVER && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 p-4 sm:p-6 text-center text-white overflow-hidden min-h-0">
              <ShieldAlert className="w-10 h-10 sm:w-12 sm:h-12 text-rose-500 mb-2 sm:mb-4 animate-pulse shrink-0" />
              <h2 className="text-xl sm:text-2xl font-black tracking-[4px] text-rose-500 mb-1">MISSION FAILED</h2>
              <p className="text-[9px] sm:text-[10px] text-slate-400 tracking-[2px] mb-4 sm:mb-6">CORE DESTRUCT PROTOCOL</p>

              <div className="p-3 sm:p-4 bg-slate-900 border border-slate-800 rounded-xl w-full max-w-xs text-[10px] sm:text-xs mb-4 sm:mb-6 space-y-1.5 text-left">
                <div className="flex justify-between text-slate-400">
                  <span>FINAL SCORE</span>
                  <span className="text-sky-400 font-bold">{score.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>MAX CHAIN</span>
                  <span className="text-white font-bold">{maxChain}x</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>ABSORBED</span>
                  <span className="text-slate-300 font-bold">{gameEngine.stats.bulletsAbsorbed}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  gameEngine.startNewGame();
                  setGameState(GameState.PLAYING);
                }}
                className="w-full max-w-xs py-2.5 sm:py-3.5 bg-rose-600 text-white font-extrabold text-xs tracking-[2px] uppercase hover:bg-rose-500 rounded-lg transition-all shadow-[0_0_20px_rgba(244,63,94,0.4)] cursor-pointer"
              >
                REDEPLOY [SPACE]
              </button>
            </div>
          )}

          {/* Victory Overlay */}
          {gameState === GameState.VICTORY && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-between bg-slate-950/95 p-3 sm:p-5 text-center text-white overflow-hidden min-h-0">
              <div className="my-auto w-full max-w-sm flex flex-col items-center">
                <div className="relative mb-2 flex items-center justify-center shrink-0">
                  <div className="absolute w-16 h-16 sm:w-20 sm:h-20 bg-amber-500/20 rounded-full blur-xl animate-pulse" />
                  <Trophy className="w-10 h-10 sm:w-14 sm:h-14 text-amber-400 drop-shadow-[0_0_15px_rgba(245,158,11,0.6)] animate-bounce" />
                </div>

                <h2 className="text-xl sm:text-2xl font-black tracking-[3px] text-amber-400 mb-0.5 uppercase">
                  SECTOR VICTORY!
                </h2>
                <p className="text-[9px] sm:text-[10px] text-emerald-400 font-bold tracking-[1px] uppercase mb-3 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> GALAXY LIBERATED — ALL TITANS NEUTRALIZED! <Sparkles className="w-3 h-3" />
                </p>

                {/* Campaign Performance Box */}
                <div className="p-3 sm:p-4 bg-slate-900/90 border border-amber-500/30 rounded-xl w-full text-[10px] sm:text-xs mb-3 space-y-1.5 text-left shadow-lg shadow-amber-500/10">
                  <div className="flex justify-between items-center text-slate-300 border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400 font-semibold">CAMPAIGN SCORE</span>
                    <span className="text-amber-300 font-extrabold">{score.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400 font-semibold">ALL-TIME HIGH</span>
                    <span className="text-sky-400 font-bold">{highScore.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400 font-semibold">MAX CHAIN</span>
                    <span className="text-rose-400 font-bold">{maxChain}x</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-slate-800 pb-1.5">
                    <span className="text-slate-400 font-semibold">ABSORBED</span>
                    <span className="text-emerald-400 font-bold">{gameEngine.stats.bulletsAbsorbed}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 pt-0.5">
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> REWARDS
                    </span>
                    <span className="text-amber-300 font-mono font-bold">+2000 Crystals</span>
                  </div>
                </div>

                <div className="w-full space-y-2">
                  <button
                    onClick={() => {
                      gameEngine.nextStage();
                      setGameState(GameState.PLAYING);
                    }}
                    className="w-full py-2.5 sm:py-3 bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 font-black text-[10px] sm:text-xs tracking-[2px] uppercase hover:brightness-110 rounded-lg transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    CONTINUE RUN (ENDLESS SECTOR {gameEngine.stats.stage + 1})
                  </button>

                  <button
                    onClick={() => {
                      setShowHangar(true);
                    }}
                    className="w-full py-2 sm:py-2.5 bg-slate-900 border border-sky-500/80 text-sky-300 font-bold text-[10px] sm:text-xs tracking-[2px] uppercase hover:bg-sky-950 hover:text-white rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    OPEN HANGAR & GACHA
                  </button>

                  <button
                    onClick={() => {
                      gameEngine.startNewGame();
                      setGameState(GameState.PLAYING);
                    }}
                    className="w-full py-2 sm:py-2.5 bg-slate-900 border border-slate-800 text-slate-300 font-bold text-[10px] sm:text-xs tracking-[2px] uppercase hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                  >
                    NEW CAMPAIGN RUN
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* RPG Stage Upgrade Modal & Sector Clear Handler */}
          {gameState === GameState.STAGE_CLEAR && (
            <StageUpgradeModal
              onComplete={() => {
                gameEngine.nextStage();
                setGameState(GameState.PLAYING);
              }}
              onOpenHangar={() => setShowHangar(true)}
              onOpenVault={() => setShowArpgVault(true)}
              onOpenGacha={() => setShowGacha(true)}
            />
          )}

          {/* Terminal-Style Pause Modal Overlay */}
          {gameState === GameState.PAUSED && (
            <PauseModal
              onResume={() => {
                gameEngine.state = GameState.PLAYING;
                setGameState(GameState.PLAYING);
              }}
              onOpenHangar={() => setShowHangar(true)}
              onRestartRun={() => {
                gameEngine.startNewGame();
                setGameState(GameState.PLAYING);
              }}
              onQuitToTitle={() => {
                gameEngine.state = GameState.TITLE;
                setGameState(GameState.TITLE);
              }}
              isMuted={isMuted}
              onToggleMute={() => {
                const muted = soundEngine.toggleMute();
                setIsMuted(muted);
              }}
            />
          )}

          {/* Tutorial Modal */}
          {showTutorial && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/95 p-3 sm:p-4 text-white overflow-hidden min-h-0">
              <div className="relative w-full max-w-sm p-4 sm:p-5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between gap-2.5 text-xs leading-relaxed shadow-2xl max-h-[92vh] overflow-hidden min-h-0">
                <button
                  onClick={() => setShowTutorial(false)}
                  className="absolute top-3 right-3 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <h3 className="text-sm sm:text-base font-extrabold text-sky-400 flex items-center gap-1.5 tracking-wider shrink-0">
                  <HelpCircle className="w-4 h-4" /> TACTICAL MANUAL
                </h3>

                <div className="space-y-2 flex-1 min-h-0 overflow-hidden">
                  <div className="p-2 sm:p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-[10px] sm:text-xs">
                    <strong className="text-sky-400 block mb-0.5">1. DUAL POLARITY SYSTEM</strong>
                    Switch between <span className="text-sky-400 font-bold">BLUE</span> and{' '}
                    <span className="text-rose-400 font-bold">RED</span> polarities using [K / SHIFT].
                  </div>

                  <div className="p-2 sm:p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-[10px] sm:text-xs">
                    <strong className="text-amber-400 block mb-0.5">2. PRIMARY CANNON CONTROL</strong>
                    Hold [SPACE / J] to fire primary cannon. Manual firing grants tactical precision!
                  </div>

                  <div className="p-2 sm:p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-[10px] sm:text-xs">
                    <strong className="text-purple-400 block mb-0.5">3. HYPER LASER BEAM</strong>
                    Press [E / X] to unleash a plasma beam that destroys incoming bullets!
                  </div>

                  <div className="p-2 sm:p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-[10px] sm:text-xs">
                    <strong className="text-emerald-400 block mb-0.5">4. BULLET ABSORPTION</strong>
                    Absorb <strong className="text-white">SAME-COLOR</strong> bullets to charge Homing Missiles [L / Y].
                  </div>
                </div>

                <button
                  onClick={() => setShowTutorial(false)}
                  className="w-full py-2 bg-sky-400 text-slate-950 font-extrabold rounded-lg hover:bg-white transition-all text-center tracking-wider cursor-pointer text-xs shrink-0"
                >
                  DISMISS
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* RIGHT PANEL - COMBAT ANALYTICS & FUNCTIONAL RADAR */}
      <CombatAnalyticsPanel
        chain={chain}
        maxChain={maxChain}
        isMuted={isMuted}
        onToggleMute={() => {
          const muted = soundEngine.toggleMute();
          setIsMuted(muted);
        }}
        className="hidden lg:flex"
      />

      {/* MOBILE / TABLET TOUCH CONTROLS BAR */}
      <TouchControlsBar
        polarity={polarity}
        laserEnergy={laserEnergy}
        homingEnergy={homingEnergy}
        onOpenHangar={() => setShowHangar(true)}
      />

      {showHangar && (
        <HangarModal
          onClose={() => setShowHangar(false)}
          onLaunch={() => {
            setShowHangar(false);
            if (gameEngine.state === GameState.STAGE_CLEAR) {
              gameEngine.nextStage();
              setGameState(GameState.PLAYING);
            } else {
              gameEngine.startNewGame();
              setGameState(GameState.PLAYING);
            }
          }}
        />
      )}

      {showGacha && <GachaModal onClose={() => setShowGacha(false)} />}
      {showArpgVault && <ArpgVaultModal onClose={() => setShowArpgVault(false)} />}

      <GamepadStatusOverlay
        showHelpModal={showGamepadHelp}
        onToggleHelpModal={setShowGamepadHelp}
      />

      {showBootSequence && (
        <IntroBootSequence
          onComplete={() => setShowBootSequence(false)}
          isMuted={isMuted}
        />
      )}
    </div>
  );

};
