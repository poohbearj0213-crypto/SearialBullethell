import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Polarity } from '../types';
import { Zap, ShieldAlert, Activity, Sparkles, Terminal, Volume2, VolumeX, Play } from 'lucide-react';

interface IntroBootSequenceProps {
  onComplete: () => void;
  isMuted?: boolean;
}

export const IntroBootSequence: React.FC<IntroBootSequenceProps> = ({ onComplete, isMuted = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'BOOT' | 'POLARITY_DEMO' | 'COMBAT_DEMO' | 'BOSS_WARNING' | 'LOGO_SLAM'>('BOOT');
  const [bootLogs, setBootLogs] = useState<string[]>([]);
  const [skipPressed, setSkipPressed] = useState(false);

  // Reference for animation state
  const animFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Handle Boot Log text sequence
  useEffect(() => {
    const logs = [
      'GAM3-THR33 ARCADE SYSTEM V3.0',
      'BULLET-H3LL HARDWARE CHIP: ONLINE',
      'CHECKING MAIN ROM... [OK]',
      'CHECKING GRAPHICS VRAM... [OK]',
      'POLARITY CORE SHIFT ENGINE... [OK]',
      'LOADING SECTOR TACTICS...',
      'SYSTEM READY — STARTING ATTRACT MODE'
    ];

    let current = 0;
    const interval = setInterval(() => {
      if (current < logs.length) {
        setBootLogs((prev) => [...prev, logs[current]]);
        soundEngine.playEnemyHit();
        current++;
      } else {
        clearInterval(interval);
      }
    }, 450);

    return () => clearInterval(interval);
  }, []);

  // Phase controller timer
  useEffect(() => {
    const t1 = setTimeout(() => {
      setPhase('POLARITY_DEMO');
      soundEngine.playPowerUp();
    }, 3600);

    const t2 = setTimeout(() => {
      setPhase('COMBAT_DEMO');
      soundEngine.playLaserPulse();
    }, 7500);

    const t3 = setTimeout(() => {
      setPhase('BOSS_WARNING');
      soundEngine.playExplosion(true);
    }, 11500);

    const t4 = setTimeout(() => {
      setPhase('LOGO_SLAM');
      soundEngine.playPowerUp();
    }, 14500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, []);

  // Canvas Attract Mode Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 600;
    canvas.height = 800;

    let frame = 0;

    // Entities for simulated demo
    let shipX = 300;
    let shipY = 620;
    let shipPolarity: 'BLUE' | 'RED' = 'BLUE';
    let energyBar = 0;

    interface DemoBullet {
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: 'BLUE' | 'RED';
      radius: number;
    }

    interface DemoParticle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      life: number;
    }

    let bullets: DemoBullet[] = [];
    let particles: DemoParticle[] = [];

    const render = () => {
      frame++;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Starfield background
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      for (let i = 0; i < 40; i++) {
        const sx = (Math.sin(i * 99 + frame * 0.02) * 0.5 + 0.5) * canvas.width;
        const sy = (frame * (i % 3 + 1) + i * 20) % canvas.height;
        ctx.fillRect(sx, sy, (i % 2) + 1, (i % 2) + 1);
      }

      // Draw grid lines for arcade feel
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }

      const elapsed = (Date.now() - startTimeRef.current) / 1000;

      // ATTRACT MODE SCENARIOS
      if (elapsed >= 3.5 && elapsed < 14.5) {
        // Ship movement simulation
        shipX = 300 + Math.sin(frame * 0.05) * 120;
        shipY = 600 + Math.cos(frame * 0.03) * 30;

        // Auto polarity shift during polarity demo
        if (elapsed > 3.5 && elapsed < 7.5) {
          if (frame % 120 === 0) {
            shipPolarity = shipPolarity === 'BLUE' ? 'RED' : 'BLUE';
            soundEngine.playPolaritySwitch(Polarity.WHITE);
          }
        } else if (elapsed >= 7.5 && elapsed < 11.5) {
          shipPolarity = 'BLUE';
        }

        // Spawn bullets from top towards ship
        if (frame % 8 === 0 && elapsed < 11.5) {
          const spawnColor: 'BLUE' | 'RED' = elapsed < 7.5 ? shipPolarity : Math.random() > 0.5 ? 'BLUE' : 'RED';
          const angle = Math.atan2(shipY - 150, shipX - (200 + (frame % 200)));
          bullets.push({
            x: 100 + (frame * 17) % 400,
            y: 100,
            vx: Math.cos(angle) * 4,
            vy: Math.sin(angle) * 4 + 2,
            color: spawnColor,
            radius: 7
          });
        }

        // Update & draw bullets
        bullets.forEach((b, idx) => {
          b.x += b.vx;
          b.y += b.vy;

          // Check absorption
          const dist = Math.hypot(b.x - shipX, b.y - shipY);
          if (dist < 28) {
            if (b.color === shipPolarity) {
              // Absorb!
              energyBar = Math.min(100, energyBar + 5);
              for (let p = 0; p < 4; p++) {
                particles.push({
                  x: b.x,
                  y: b.y,
                  vx: (Math.random() - 0.5) * 4,
                  vy: (Math.random() - 0.5) * 4,
                  color: b.color === 'BLUE' ? '#38bdf8' : '#f43f5e',
                  life: 15
                });
              }
            }
            bullets.splice(idx, 1);
          } else {
            // Draw bullet
            ctx.save();
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            if (b.color === 'BLUE') {
              ctx.fillStyle = '#38bdf8';
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 10;
            } else {
              ctx.fillStyle = '#f43f5e';
              ctx.shadowColor = '#f43f5e';
              ctx.shadowBlur = 10;
            }
            ctx.fill();
            ctx.restore();
          }
        });

        // Draw Player Ship
        ctx.save();
        ctx.translate(shipX, shipY);

        // Aura
        const isBlue = shipPolarity === 'BLUE';
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fillStyle = isBlue ? 'rgba(56, 189, 248, 0.25)' : 'rgba(244, 63, 94, 0.25)';
        ctx.strokeStyle = isBlue ? '#38bdf8' : '#f43f5e';
        ctx.lineWidth = 2;
        ctx.shadowColor = isBlue ? '#38bdf8' : '#f43f5e';
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.stroke();

        // Ship Body Triangle
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(16, 16);
        ctx.lineTo(0, 10);
        ctx.lineTo(-16, 16);
        ctx.closePath();
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = isBlue ? '#7dd3fc' : '#fda4af';
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();

        // Core Hitbox Dot
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.fill();

        ctx.restore();

        // Draw Hyper Plasma Beam during Combat Demo
        if (elapsed >= 7.5 && elapsed < 11.5 && frame % 60 < 40) {
          ctx.save();
          const beamWidth = 60 + Math.sin(frame * 0.2) * 10;
          const gradient = ctx.createLinearGradient(shipX - beamWidth / 2, 0, shipX + beamWidth / 2, 0);
          gradient.addColorStop(0, 'rgba(168, 85, 247, 0.1)');
          gradient.addColorStop(0.5, 'rgba(236, 72, 153, 0.9)');
          gradient.addColorStop(1, 'rgba(168, 85, 247, 0.1)');

          ctx.fillStyle = gradient;
          ctx.fillRect(shipX - beamWidth / 2, 0, beamWidth, shipY);

          // Core bright center
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(shipX - 10, 0, 20, shipY);
          ctx.restore();
        }

        // Draw Particles
        particles.forEach((p, pIdx) => {
          p.x += p.vx;
          p.y += p.vy;
          p.life--;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
          if (p.life <= 0) particles.splice(pIdx, 1);
        });

        // Boss in Boss Warning Phase
        if (elapsed >= 11.5) {
          ctx.save();
          const bossX = 300 + Math.sin(frame * 0.08) * 60;
          const bossY = 180;

          // Boss Body
          ctx.beginPath();
          ctx.arc(bossX, bossY, 60, 0, Math.PI * 2);
          ctx.fillStyle = '#1e1b4b';
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 25;
          ctx.fill();
          ctx.stroke();

          // Flashing Boss Core
          ctx.beginPath();
          ctx.arc(bossX, bossY, 20 + Math.sin(frame * 0.3) * 5, 0, Math.PI * 2);
          ctx.fillStyle = frame % 10 < 5 ? '#f59e0b' : '#ef4444';
          ctx.fill();

          // Bullet spiral from boss
          if (frame % 4 === 0) {
            for (let a = 0; a < 8; a++) {
              const ang = frame * 0.1 + (a * Math.PI) / 4;
              bullets.push({
                x: bossX,
                y: bossY,
                vx: Math.cos(ang) * 5,
                vy: Math.sin(ang) * 5,
                color: a % 2 === 0 ? 'BLUE' : 'RED',
                radius: 6
              });
            }
          }

          ctx.restore();
        }
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white font-mono select-none overflow-hidden">
      {/* RETRO SCANLINE & CRT OVERLAY */}
      <div className="absolute inset-0 pointer-events-none z-30 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0)_50%,rgba(0,0,0,0.85)_100%)]" />
      <div className="absolute inset-0 pointer-events-none z-30 opacity-15 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px]" />

      {/* TOP CONTROLS & SKIP BUTTON */}
      <div className="absolute top-3 right-3 sm:top-5 sm:right-5 z-40 flex items-center gap-2">
        <button
          onClick={onComplete}
          className="px-3.5 py-1.5 bg-slate-900/90 hover:bg-sky-950 border border-sky-400/80 hover:border-sky-300 text-sky-300 font-extrabold text-xs tracking-widest uppercase rounded-lg shadow-lg shadow-sky-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <span>SKIP INTRO [ESC]</span>
          <Play className="w-3.5 h-3.5 text-sky-400" />
        </button>
      </div>

      {/* CANVAS ATTRACT MODE SCREEN */}
      <div className="relative w-full max-w-lg aspect-[3/4] max-h-[85vh] border-2 border-slate-800 rounded-2xl overflow-hidden bg-slate-950 shadow-[0_0_50px_rgba(2,132,199,0.25)] flex items-center justify-center">
        <canvas ref={canvasRef} className="w-full h-full object-contain" />

        {/* OVERLAY 1: BOOT HARDWARE DIAGNOSTICS */}
        {phase === 'BOOT' && (
          <div className="absolute inset-0 z-20 bg-slate-950/95 p-6 flex flex-col justify-between font-mono text-left">
            <div className="space-y-3">
              <div className="flex items-center space-x-2 border-b border-emerald-500/40 pb-2 text-emerald-400">
                <Terminal className="w-5 h-5 animate-pulse" />
                <span className="text-xs font-black tracking-widest uppercase">GAM3-THR33 ARCADE SYSTEM v3.0</span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300 font-bold">
                {bootLogs.map((log, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <span className="text-emerald-500">&gt;</span>
                    <span className={index === bootLogs.length - 1 ? 'text-sky-300 animate-pulse' : 'text-slate-300'}>
                      {log}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-lg flex items-center justify-between text-[10px] text-slate-400">
              <span>SYSTEM CHIP: BULLET-H3LL PROT-9</span>
              <span className="text-emerald-400 font-bold animate-ping">SYSTEM OK</span>
            </div>
          </div>
        )}

        {/* OVERLAY 2: POLARITY DEMO TEXT */}
        {phase === 'POLARITY_DEMO' && (
          <div className="absolute top-4 left-4 right-4 z-20 p-2.5 bg-slate-950/90 border-2 border-sky-400/80 rounded-xl text-center space-y-0.5 shadow-lg shadow-sky-500/20 animate-fade-in">
            <div className="text-[9px] text-sky-400 font-black uppercase tracking-[2px]">FEATURE HIGHLIGHT 01</div>
            <h2 className="text-sm font-black text-white tracking-widest uppercase flex items-center justify-center gap-1.5">
              <Zap className="w-4 h-4 text-sky-400 animate-pulse" />
              DUAL POLARITY ABSORPTION ENGINE
            </h2>
            <p className="text-[10px] text-slate-300">
              Absorb same-color bullets safely to charge Homing Missiles & Special Weapons!
            </p>
          </div>
        )}

        {/* OVERLAY 3: COMBAT BARRAGE TEXT */}
        {phase === 'COMBAT_DEMO' && (
          <div className="absolute top-4 left-4 right-4 z-20 p-2.5 bg-slate-950/90 border-2 border-purple-500/80 rounded-xl text-center space-y-0.5 shadow-lg shadow-purple-500/20">
            <div className="text-[9px] text-purple-400 font-black uppercase tracking-[2px]">FEATURE HIGHLIGHT 02</div>
            <h2 className="text-sm font-black text-white tracking-widest uppercase flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
              HYPER PLASMA BEAM & HOMING DISCHARGE
            </h2>
            <p className="text-[10px] text-slate-300">
              Vaporize entire bullet screens and build S-Rank combo multipliers!
            </p>
          </div>
        )}

        {/* OVERLAY 4: SECTOR BOSS WARNING */}
        {phase === 'BOSS_WARNING' && (
          <div className="absolute inset-0 z-20 bg-rose-950/40 flex flex-col items-center justify-center p-6 text-center animate-pulse">
            <div className="p-4 bg-slate-950/90 border-2 border-rose-500 rounded-2xl space-y-2 shadow-[0_0_30px_rgba(244,63,94,0.6)]">
              <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto animate-bounce" />
              <h2 className="text-lg font-black text-rose-400 tracking-[3px] uppercase">
                WARNING! SECTOR TITAN DETECTED
              </h2>
              <p className="text-xs text-slate-300">
                PREPARE FOR DUAL-POLARITY BULLET-HELL PATTERNS
              </p>
            </div>
          </div>
        )}

        {/* OVERLAY 5: LOGO SLAM REVEAL */}
        {phase === 'LOGO_SLAM' && (
          <div className="absolute inset-0 z-20 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center animate-in zoom-in-90 duration-300">
            <div className="relative mb-3 flex items-center justify-center">
              <div className="absolute w-32 h-32 bg-sky-500/30 rounded-full blur-2xl animate-pulse" />
              <Zap className="w-14 h-14 text-sky-400 drop-shadow-[0_0_20px_rgba(56,189,248,0.8)] animate-bounce" />
            </div>

            <div className="space-y-1 mb-6">
              <h1 className="text-3xl sm:text-4xl font-black tracking-[6px] text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-white to-purple-400 drop-shadow-[0_0_15px_rgba(56,189,248,0.5)] uppercase">
                BULLET-H3LL
              </h1>
              <p className="text-[10px] tracking-[3px] text-sky-400 font-extrabold uppercase">
                DUAL POLARITY BULLET-HELL SHOOTER
              </p>
            </div>

            <button
              onClick={onComplete}
              className="w-full max-w-xs py-3.5 bg-sky-400 hover:bg-white text-slate-950 font-black text-sm tracking-[3px] uppercase rounded-xl shadow-[0_0_30px_rgba(56,189,248,0.6)] transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <span>PRESS START / ENTER</span>
            </button>
          </div>
        )}
      </div>

      {/* FOOTER RETRO CAPTION */}
      <div className="mt-3 text-[10px] text-slate-500 font-mono tracking-widest uppercase flex items-center gap-2">
        <Activity className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
        <span>BULLET-H3LL INTRO ATTRACT SEQUENCE</span>
      </div>
    </div>
  );
};
