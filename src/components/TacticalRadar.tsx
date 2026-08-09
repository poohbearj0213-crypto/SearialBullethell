import React, { useEffect, useRef } from 'react';
import { gameEngine } from '../game/gameEngine';
import { Polarity } from '../types';

interface TacticalRadarProps {
  className?: string;
}

export const TacticalRadar: React.FC<TacticalRadarProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let sweepAngle = 0;

    const drawRadar = () => {
      const w = canvas.width;
      const h = canvas.height;
      const centerX = w / 2;
      const centerY = h / 2;
      const radius = Math.min(w, h) / 2 - 8;

      // Clear dark HUD background
      ctx.fillStyle = '#050a14';
      ctx.fillRect(0, 0, w, h);

      // Radar Outer Ring & Grid
      ctx.save();

      // Background Grid lines
      ctx.strokeStyle = 'rgba(0, 209, 255, 0.12)';
      ctx.lineWidth = 1;

      // Vertical & Horizontal Crosshairs
      ctx.beginPath();
      ctx.moveTo(centerX, 8);
      ctx.lineTo(centerX, h - 8);
      ctx.moveTo(8, centerY);
      ctx.lineTo(w - 8, centerY);
      ctx.stroke();

      // Diagonal Range Lines
      ctx.beginPath();
      ctx.setLineDash([2, 4]);
      ctx.moveTo(centerX - radius * 0.707, centerY - radius * 0.707);
      ctx.lineTo(centerX + radius * 0.707, centerY + radius * 0.707);
      ctx.moveTo(centerX + radius * 0.707, centerY - radius * 0.707);
      ctx.lineTo(centerX - radius * 0.707, centerY + radius * 0.707);
      ctx.stroke();
      ctx.setLineDash([]);

      // Concentric Range Rings
      [0.33, 0.66, 1.0].forEach((rRatio) => {
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * rRatio, 0, Math.PI * 2);
        ctx.strokeStyle = rRatio === 1.0 ? 'rgba(0, 209, 255, 0.4)' : 'rgba(0, 209, 255, 0.15)';
        ctx.stroke();
      });

      // Rotating Radar Sweep Cone
      sweepAngle += 0.04;
      const sweepGradient = ctx.createConicGradient(sweepAngle, centerX, centerY);
      sweepGradient.addColorStop(0, 'rgba(0, 209, 255, 0.35)');
      sweepGradient.addColorStop(0.15, 'rgba(0, 209, 255, 0.08)');
      sweepGradient.addColorStop(0.3, 'rgba(0, 209, 255, 0.0)');
      sweepGradient.addColorStop(1, 'rgba(0, 209, 255, 0.0)');

      ctx.fillStyle = sweepGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Sweep Line Edge
      const lx = centerX + Math.cos(sweepAngle) * radius;
      const ly = centerY + Math.sin(sweepAngle) * radius;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(lx, ly);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Helper to convert Game World (0..600, 0..800) -> Radar Canvas (x, y)
      const worldToRadar = (gx: number, gy: number) => {
        // Map X: 0..600 -> -1..+1
        const nx = (gx / gameEngine.width) * 2 - 1;
        // Map Y: 0..800 -> -1..+1
        const ny = (gy / gameEngine.height) * 2 - 1;

        const rx = centerX + nx * (radius * 0.85);
        const ry = centerY + ny * (radius * 0.85);
        return { x: rx, y: ry };
      };

      // 1. DRAW POWERUP ITEMS BLIPS (Green/Yellow pulse)
      const activePowerups = (gameEngine.pool?.powerUps || []).filter((p) => p.active);
      if (activePowerups.length > 0) {
        ctx.fillStyle = '#facc15';
        activePowerups.forEach((p) => {
          const rPos = worldToRadar(p.x, p.y);
          ctx.beginPath();
          ctx.arc(rPos.x, rPos.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 2. DRAW ENEMY TARGET BLIPS
      if (gameEngine.enemies && gameEngine.enemies.length > 0) {
        gameEngine.enemies.forEach((e) => {
          const rPos = worldToRadar(e.x, e.y);

          if (e.type === 'boss' || e.type === 'midboss') {
            // Pulsing Boss Icon
            ctx.save();
            ctx.fillStyle = '#f59e0b';
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.5;

            ctx.beginPath();
            ctx.arc(rPos.x, rPos.y, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Boss Target Reticle
            ctx.beginPath();
            ctx.arc(rPos.x, rPos.y, 10, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
            ctx.setLineDash([2, 2]);
            ctx.stroke();
            ctx.restore();
          } else {
            // Standard / Heavy Enemy Blips
            const isWhite = e.polarity === Polarity.WHITE;
            ctx.fillStyle = isWhite ? '#38bdf8' : '#f43f5e';

            const size = e.maxHp > 300 ? 4 : 2.5;
            ctx.beginPath();
            ctx.arc(rPos.x, rPos.y, size, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // 3. DRAW WINGMAN DRONE BLIPS
      if (gameEngine.wingmen && gameEngine.wingmen.length > 0) {
        ctx.fillStyle = '#818cf8';
        gameEngine.wingmen.forEach((w) => {
          const rPos = worldToRadar(w.x, w.y);
          ctx.beginPath();
          ctx.arc(rPos.x, rPos.y, 2, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 4. DRAW PLAYER SHIP DOT
      if (gameEngine.player) {
        const pPos = worldToRadar(gameEngine.player.x, gameEngine.player.y);
        const isBlue = gameEngine.player.polarity === Polarity.BLUE;
        const pColor = isBlue ? '#38bdf8' : '#f43f5e';

        ctx.save();
        ctx.shadowColor = pColor;
        ctx.shadowBlur = 8;
        ctx.fillStyle = pColor;

        // Player Triangle Indicator
        ctx.beginPath();
        ctx.moveTo(pPos.x, pPos.y - 4);
        ctx.lineTo(pPos.x - 3.5, pPos.y + 3.5);
        ctx.lineTo(pPos.x + 3.5, pPos.y + 3.5);
        ctx.closePath();
        ctx.fill();

        // Player Pulse Ring
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pPos.x, pPos.y, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Outer Frame Bezel
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Outer Sector Completion Arc Indicator
      const secInfo = gameEngine.getSectorProgressInfo();
      const progressAngle = (secInfo.progressPercent / 100) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 2.5, -Math.PI / 2, -Math.PI / 2 + progressAngle);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.restore();

      animId = requestAnimationFrame(drawRadar);
    };

    animId = requestAnimationFrame(drawRadar);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className={`relative flex flex-col items-center justify-center p-2 bg-slate-950/90 border border-sky-500/30 rounded-lg overflow-hidden ${className}`}>
      <div className="w-full flex items-center justify-between text-[9px] font-mono text-sky-400 uppercase tracking-widest mb-1.5 px-1">
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>TACTICAL RADAR</span>
        </span>
        <span className="text-slate-500">{gameEngine.enemies.length} TARGETS</span>
      </div>

      <canvas
        ref={canvasRef}
        width={180}
        height={180}
        className="w-full max-w-[180px] aspect-square rounded-md shadow-[inset_0_0_15px_rgba(0,0,0,0.8)] border border-sky-900/60"
      />

      <div className="w-full flex items-center justify-between text-[8px] font-mono text-slate-500 mt-1.5 px-1">
        <span className="text-sky-300 font-bold">GRID: 600x800</span>
        <span className="text-rose-400 font-bold">
          {gameEngine.enemies.some((e) => e.type === 'boss' || e.type === 'midboss')
            ? 'WARNING: BOSS LOCATED'
            : 'SECTOR SCAN ACTIVE'}
        </span>
      </div>
    </div>
  );
};
