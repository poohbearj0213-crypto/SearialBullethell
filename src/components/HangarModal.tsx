/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { gameEngine } from '../game/gameEngine';
import {
  ShipChassisId,
  DroneDesignId,
  PilotAvatarId,
  PilotTraitId,
  DecalPatternId,
  EngineTailId,
  CustomizationState,
  ShipCustomization,
  PilotProfile,
  Polarity,
} from '../types';
import { soundEngine } from '../audio/soundEngine';
import {
  X,
  User,
  Shield,
  Zap,
  Crosshair,
  Sliders,
  Sparkles,
  RotateCw,
  Play,
  Check,
  Flame,
  Layers,
  Palette,
  Bot,
} from 'lucide-react';

interface HangarModalProps {
  onClose: () => void;
  onLaunch: () => void;
}

export const CHASSIS_DATA: Record<
  ShipChassisId,
  {
    name: string;
    title: string;
    description: string;
    speed: number;
    armor: number;
    energy: number;
    agility: number;
    perk: string;
  }
> = {
  valkyrie: {
    name: 'AEGIS VALKYRIE',
    title: 'Apex Vector Interceptor',
    description:
      'Standard-issue elite starfighter featuring swept forward wings, double vector thrusters, and exceptional tactical balance.',
    speed: 85,
    armor: 70,
    energy: 80,
    agility: 90,
    perk: 'Balanced flight controls & fast focus transition speed.',
  },
  solaris: {
    name: 'SOLARIS MIRAGE',
    title: 'Photon Energy Phantom',
    description:
      'Advanced energy prototype crafted with crystalline solar solar-sails that accelerate laser pulse charging.',
    speed: 80,
    armor: 60,
    energy: 100,
    agility: 85,
    perk: '+20% Hyper Laser energy charge rate on bullet absorption.',
  },
  titan: {
    name: 'TITAN CITADEL',
    title: 'Heavy Armored Dreadnought',
    description:
      'Fortified heavy fighter reinforced with composite titanium armor and dual shoulder defensive field generators.',
    speed: 65,
    armor: 100,
    energy: 70,
    agility: 60,
    perk: 'Starts mission with +1 active Energy Shield stack.',
  },
  obsidian: {
    name: 'OBSIDIAN SPECTRE',
    title: 'Stealth Shadow Interceptor',
    description:
      'Black-budget stealth fighter built with carbon stealth geometry and an ultralight core for extreme maneuverability.',
    speed: 100,
    armor: 50,
    energy: 75,
    agility: 100,
    perk: '-20% smaller core hitbox radius and ultra-fast maneuverability.',
  },
  aetheria: {
    name: 'AETHERIA CHRONO-WING',
    title: 'Temporal Quantum Flagship',
    description:
      'Archon quantum starfighter with temporal flux wings that slow down bullet time during graze maneuvers.',
    speed: 92,
    armor: 75,
    energy: 95,
    agility: 95,
    perk: 'Bullet grazes trigger localized time dilation and generate bonus energy.',
  },
  hyperion: {
    name: 'HYPERION SOL-BUSTER',
    title: 'Coronal Nuclear Behemoth',
    description:
      'Nuclear solar ignition hull with radiating plasma vents. Converts reactor thermal load into scorched prominence bursts.',
    speed: 75,
    armor: 95,
    energy: 90,
    agility: 70,
    perk: 'Critical strikes unleash scorching solar flares burning target armadas.',
  },
};

export const DRONE_DATA: Record<
  DroneDesignId,
  {
    name: string;
    title: string;
    description: string;
  }
> = {
  pincers: {
    name: 'AERO-PINCERS',
    title: 'Dual Plasma Claws',
    description: 'Aggressive forward pincers housing induction coils for focused plasma bolt fire.',
  },
  spheres: {
    name: 'AEGIS SPHERES',
    title: 'Orbital Defense Nodes',
    description: 'Concentric rotating armored rings surrounding a high-intensity optical laser eye.',
  },
  chrono_spheres: {
    name: 'CHRONO-SPHERES',
    title: 'Temporal Warp Nodes',
    description: 'Quantum-interlocked time dials that slow down hostile bullets in close proximity.',
  },
  singularity_relays: {
    name: 'SINGULARITY RELAYS',
    title: 'Graviton Void Cores',
    description: 'Supermassive dark-matter relays that pull stray crystals into the player reactor.',
  },
  scythes: {
    name: 'SCYTHE BLADES',
    title: 'Razor-Wing Rotors',
    description: 'Tri-blade high-speed kinetic rotors equipped with wingtip beam emitters.',
  },
  turrets: {
    name: 'APEX TURRETS',
    title: 'Heavy Beam Pods',
    description: 'Dual-barrel articulated heavy turrets with hydraulic recoil dampers.',
  },
};

export const AVATAR_DATA: Record<
  PilotAvatarId,
  {
    name: string;
    callsign: string;
    role: string;
  }
> = {
  cyber_ace: {
    name: 'Kaelen Vance',
    callsign: 'PHOENIX-1',
    role: 'Tactical Flight Leader',
  },
  astral_vanguard: {
    name: 'Lyra Solari',
    callsign: 'SOLARIS-ACTUAL',
    role: 'Photon Weapons Specialist',
  },
  titan_sentinel: {
    name: 'Marcus Kane',
    callsign: 'IRONHIDE-01',
    role: 'Dreadnought Commander',
  },
  nova_phantom: {
    name: 'Agent Nyx',
    callsign: 'SPECTRE-X',
    role: 'Covert Ops Recon',
  },
};

export const TRAIT_DATA: Record<
  PilotTraitId,
  {
    name: string;
    effect: string;
  }
> = {
  overclock: {
    name: 'Overclock Thrusters',
    effect: '+10% Flight Movement Speed',
  },
  shield_spec: {
    name: 'Shield Matrix Specialist',
    effect: '+1 Energy Shield Matrix on Mission Start',
  },
  flux_core: {
    name: 'Flux Energy Converter',
    effect: '+25% Faster Laser Bar Charge Accumulation',
  },
  precision_focus: {
    name: 'Precision Focus Reflexes',
    effect: '-15% Hitbox Size in Focus Stance',
  },
};

export const COLOR_PRESETS = [
  { name: 'Apex Cobalt', primary: '#0f172a', secondary: '#38bdf8', glow: '#38bdf8' },
  { name: 'Crimson Dragon', primary: '#450a0a', secondary: '#ef4444', glow: '#f43f5e' },
  { name: 'Solar Phoenix', primary: '#451a03', secondary: '#f59e0b', glow: '#fbbf24' },
  { name: 'Cyber Matrix', primary: '#022c22', secondary: '#10b981', glow: '#34d399' },
  { name: 'Void Purple', primary: '#2e1065', secondary: '#a855f7', glow: '#c084fc' },
  { name: 'Platinum Shadow', primary: '#18181b', secondary: '#e2e8f0', glow: '#38bdf8' },
];

export const HangarModal: React.FC<HangarModalProps> = ({ onClose, onLaunch }) => {
  const [activeTab, setActiveTab] = useState<'ship' | 'drones' | 'pilot' | 'livery'>('ship');
  const [cust, setCust] = useState<CustomizationState>(() => JSON.parse(JSON.stringify(gameEngine.customization)));
  const [previewRot, setPreviewRot] = useState(0);
  const [isRotating, setIsRotating] = useState(true);
  const [testFiring, setTestFiring] = useState(false);
  const [blueprintView, setBlueprintView] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync state changes with game engine & save
  const updateCustomization = (updated: { ship?: Partial<ShipCustomization>; pilot?: Partial<PilotProfile> }) => {
    const next = {
      pilot: { ...cust.pilot, ...(updated.pilot || {}) },
      ship: { ...cust.ship, ...(updated.ship || {}) },
    };
    setCust(next);
    gameEngine.customization = next;
    gameEngine.saveCustomization();
  };

  // Preview Canvas Render Loop
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let localRot = previewRot;

    const renderPreview = () => {
      if (isRotating) {
        localRot += 0.015;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2 + 10;
      const shipRadius = 42;

      ctx.save();

      // 1. Hangar Grid Ground & Volumetric Lighting
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid Pattern
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      const step = 24;
      for (let x = 0; x < canvas.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Hangar Spotlight
      const spotGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 180);
      spotGrad.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
      spotGrad.addColorStop(0.6, 'rgba(15, 23, 42, 0.05)');
      spotGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 180, 0, Math.PI * 2);
      ctx.fill();

      // Pedestal Ring
      ctx.strokeStyle = cust.ship.glowColor;
      ctx.lineWidth = 1.5;
      ctx.save();
      ctx.translate(cx, cy + 60);
      ctx.scale(1, 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, 85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 2. Render Ship & Drones in Preview
      ctx.save();
      ctx.translate(cx, cy);

      const hullColor = blueprintView ? '#0284c7' : cust.ship.primaryColor;
      const trimColor = blueprintView ? '#38bdf8' : cust.ship.secondaryColor;
      const glowColor = cust.ship.glowColor;

      // Draw Orbiting Drones in Preview
      for (let d = 0; d < 2; d++) {
        const droneAngle = localRot * 1.2 + (d * Math.PI);
        const dx = Math.cos(droneAngle) * 82;
        const dy = Math.sin(droneAngle) * 35 - 10;

        ctx.save();
        ctx.translate(dx, dy);

        // Energy Tether Cable
        ctx.strokeStyle = glowColor;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-dx, -dy);
        ctx.stroke();

        // Flowing Light Packet
        const packet = (Date.now() * 0.002 + d * 0.5) % 1.0;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(-dx * packet, -dy * packet, 2, 0, Math.PI * 2);
        ctx.fill();

        // Draw Selected Drone Design
        ctx.globalAlpha = 1.0;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 10;
        ctx.fillStyle = hullColor;
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.8;

        const design = cust.ship.droneDesign;
        if (design === 'pincers') {
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Pincer Claws
          ctx.beginPath();
          ctx.moveTo(-4, -12); ctx.lineTo(6, -16); ctx.lineTo(8, -8);
          ctx.moveTo(-4, 12); ctx.lineTo(6, 16); ctx.lineTo(8, 8);
          ctx.stroke();
        } else if (design === 'spheres') {
          ctx.save();
          ctx.rotate(Date.now() * 0.003);
          ctx.strokeRect(-10, -10, 20, 20);
          ctx.restore();
          ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (design === 'scythes') {
          ctx.save();
          ctx.rotate(Date.now() * 0.006);
          for (let b = 0; b < 3; b++) {
            const ba = (b * Math.PI * 2) / 3;
            ctx.fillStyle = trimColor;
            ctx.fillRect(Math.cos(ba) * 4, Math.sin(ba) * 4, 12, 3);
          }
          ctx.restore();
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
        } else {
          // Turrets
          ctx.fillRect(-6, -6, 12, 12);
          ctx.strokeRect(-6, -6, 12, 12);
          ctx.fillStyle = trimColor;
          ctx.fillRect(2, -4, 10, 3);
          ctx.fillRect(2, 1, 10, 3);
        }

        // Optic Eye
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Draw Main Player Ship Frame in Preview
      ctx.save();

      // Interactive Test Firing Plasma Streams
      if (testFiring) {
        ctx.fillStyle = glowColor;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 15;
        ctx.fillRect(-18, -shipRadius * 1.8, 4, 30);
        ctx.fillRect(14, -shipRadius * 1.8, 4, 30);
        ctx.fillRect(-4, -shipRadius * 2.2, 8, 40);
      }

      // Thruster Plumes
      const thrustLen = 22 + Math.sin(Date.now() * 0.02) * 6;
      const engineGrad = ctx.createLinearGradient(0, shipRadius * 0.7, 0, shipRadius * 0.7 + thrustLen);
      engineGrad.addColorStop(0, '#ffffff');
      engineGrad.addColorStop(0.4, glowColor);
      engineGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = engineGrad;

      ctx.beginPath();
      ctx.moveTo(-10, shipRadius * 0.7);
      ctx.lineTo(-5, shipRadius * 0.7 + thrustLen);
      ctx.lineTo(0, shipRadius * 0.7);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, shipRadius * 0.7);
      ctx.lineTo(5, shipRadius * 0.7 + thrustLen);
      ctx.lineTo(10, shipRadius * 0.7);
      ctx.fill();

      // Ship Chassis Geometry
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = blueprintView ? 4 : 16;
      ctx.fillStyle = hullColor;
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 2.5;

      const chassis = cust.ship.chassisId;

      if (chassis === 'valkyrie') {
        // Valkyrie Interceptor
        ctx.beginPath();
        ctx.moveTo(0, -shipRadius * 1.4);
        ctx.lineTo(-shipRadius * 0.35, -shipRadius * 0.4);
        ctx.lineTo(-shipRadius * 1.2, shipRadius * 0.85);
        ctx.lineTo(-shipRadius * 0.6, shipRadius * 0.95);
        ctx.lineTo(-shipRadius * 0.25, shipRadius * 0.65);
        ctx.lineTo(0, shipRadius * 0.8);
        ctx.lineTo(shipRadius * 0.25, shipRadius * 0.65);
        ctx.lineTo(shipRadius * 0.6, shipRadius * 0.95);
        ctx.lineTo(shipRadius * 1.2, shipRadius * 0.85);
        ctx.lineTo(shipRadius * 0.35, -shipRadius * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wing Blades
        ctx.fillStyle = trimColor;
        ctx.beginPath();
        ctx.moveTo(-shipRadius * 1.2, shipRadius * 0.85);
        ctx.lineTo(-shipRadius * 1.4, shipRadius * 0.2);
        ctx.lineTo(-shipRadius * 1.0, shipRadius * 0.7);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(shipRadius * 1.2, shipRadius * 0.85);
        ctx.lineTo(shipRadius * 1.4, shipRadius * 0.2);
        ctx.lineTo(shipRadius * 1.0, shipRadius * 0.7);
        ctx.fill();
      } else if (chassis === 'solaris') {
        // Solaris Mirage
        ctx.beginPath();
        ctx.moveTo(0, -shipRadius * 1.5);
        ctx.lineTo(-shipRadius * 0.5, -shipRadius * 0.2);
        ctx.lineTo(-shipRadius * 1.35, shipRadius * 0.4);
        ctx.lineTo(-shipRadius * 0.8, shipRadius * 0.9);
        ctx.lineTo(0, shipRadius * 0.6);
        ctx.lineTo(shipRadius * 0.8, shipRadius * 0.9);
        ctx.lineTo(shipRadius * 1.35, shipRadius * 0.4);
        ctx.lineTo(shipRadius * 0.5, -shipRadius * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Solar Wing Sails
        ctx.fillStyle = glowColor;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(-shipRadius * 0.5, -shipRadius * 0.2);
        ctx.lineTo(-shipRadius * 1.35, shipRadius * 0.4);
        ctx.lineTo(-shipRadius * 0.8, shipRadius * 0.9);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(shipRadius * 0.5, -shipRadius * 0.2);
        ctx.lineTo(shipRadius * 1.35, shipRadius * 0.4);
        ctx.lineTo(shipRadius * 0.8, shipRadius * 0.9);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      } else if (chassis === 'titan') {
        // Titan Dreadnought
        ctx.beginPath();
        ctx.moveTo(0, -shipRadius * 1.2);
        ctx.lineTo(-shipRadius * 0.6, -shipRadius * 0.7);
        ctx.lineTo(-shipRadius * 1.1, -shipRadius * 0.1);
        ctx.lineTo(-shipRadius * 1.1, shipRadius * 0.8);
        ctx.lineTo(-shipRadius * 0.4, shipRadius * 0.95);
        ctx.lineTo(0, shipRadius * 0.75);
        ctx.lineTo(shipRadius * 0.4, shipRadius * 0.95);
        ctx.lineTo(shipRadius * 1.1, shipRadius * 0.8);
        ctx.lineTo(shipRadius * 1.1, -shipRadius * 0.1);
        ctx.lineTo(shipRadius * 0.6, -shipRadius * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Heavy Shoulder Shields
        ctx.fillStyle = trimColor;
        ctx.fillRect(-shipRadius * 1.15, -shipRadius * 0.3, 8, shipRadius * 0.8);
        ctx.fillRect(shipRadius * 1.15 - 8, -shipRadius * 0.3, 8, shipRadius * 0.8);
      } else {
        // Obsidian Spectre
        ctx.beginPath();
        ctx.moveTo(0, -shipRadius * 1.6);
        ctx.lineTo(-shipRadius * 0.25, -shipRadius * 0.8);
        ctx.lineTo(-shipRadius * 1.3, shipRadius * 0.85);
        ctx.lineTo(-shipRadius * 0.3, shipRadius * 0.5);
        ctx.lineTo(0, shipRadius * 0.85);
        ctx.lineTo(shipRadius * 0.3, shipRadius * 0.5);
        ctx.lineTo(shipRadius * 1.3, shipRadius * 0.85);
        ctx.lineTo(shipRadius * 0.25, -shipRadius * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Carbon Panels
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-shipRadius * 0.6, 0); ctx.lineTo(0, -shipRadius * 0.8); ctx.lineTo(shipRadius * 0.6, 0);
        ctx.stroke();
      }

      // Decal Overlay Pattern
      const decal = cust.ship.decalPattern;
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 1.2;
      if (decal === 'apex_stripe') {
        ctx.beginPath();
        ctx.moveTo(0, -shipRadius * 1.1);
        ctx.lineTo(0, shipRadius * 0.5);
        ctx.stroke();
      } else if (decal === 'hex_mesh') {
        for (let h = -12; h <= 12; h += 8) {
          ctx.beginPath();
          ctx.arc(0, h, 6, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (decal === 'cyber_matrix') {
        ctx.strokeRect(-8, -12, 16, 24);
      } else if (decal === 'racing_stripes') {
        ctx.beginPath();
        ctx.moveTo(-4, -shipRadius * 0.9); ctx.lineTo(-4, shipRadius * 0.4);
        ctx.moveTo(4, -shipRadius * 0.9); ctx.lineTo(4, shipRadius * 0.4);
        ctx.stroke();
      }

      // Cockpit Canopy Glass
      const canopyGrad = ctx.createLinearGradient(0, -shipRadius * 0.8, 0, 0);
      canopyGrad.addColorStop(0, '#ffffff');
      canopyGrad.addColorStop(0.6, trimColor);
      canopyGrad.addColorStop(1, hullColor);
      ctx.fillStyle = canopyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -shipRadius * 0.35, 7, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glowing Hitbox Core
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      ctx.restore();

      ctx.restore();

      animId = requestAnimationFrame(renderPreview);
    };

    animId = requestAnimationFrame(renderPreview);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [cust, isRotating, testFiring, blueprintView]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
        {/* Left Side: Customization Control Center */}
        <div className="w-full md:w-7/12 p-6 flex flex-col justify-between overflow-y-auto border-r border-slate-800">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div>
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-sky-400" />
                  <h2 className="text-xl font-black text-white tracking-wide">
                    BULLET-H3LL HANGAR & PILOT CREATION
                  </h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  STAGE 1 VISUAL UPGRADE // AAA FLEET CUSTOMIZATION SUITE
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex space-x-2 mb-6 bg-slate-950/60 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveTab('ship')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center space-x-1.5 ${
                  activeTab === 'ship'
                    ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>CHASSIS</span>
              </button>
              <button
                onClick={() => setActiveTab('drones')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center space-x-1.5 ${
                  activeTab === 'drones'
                    ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Bot className="w-4 h-4" />
                <span>DRONES</span>
              </button>
              <button
                onClick={() => setActiveTab('pilot')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center space-x-1.5 ${
                  activeTab === 'pilot'
                    ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <User className="w-4 h-4" />
                <span>PILOT</span>
              </button>
              <button
                onClick={() => setActiveTab('livery')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center space-x-1.5 ${
                  activeTab === 'livery'
                    ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Palette className="w-4 h-4" />
                <span>LIVERY</span>
              </button>
            </div>

            {/* TAB CONTENT: SHIP CHASSIS */}
            {activeTab === 'ship' && (
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  SELECT SHIP ARCHETYPE
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {(Object.keys(CHASSIS_DATA) as ShipChassisId[]).map((cid) => {
                    const data = CHASSIS_DATA[cid];
                    const isSelected = cust.ship.chassisId === cid;
                    return (
                      <div
                        key={cid}
                        onClick={() => updateCustomization({ ship: { chassisId: cid } })}
                        className={`p-3.5 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                          isSelected
                            ? 'bg-sky-950/40 border-sky-500/80 shadow-lg shadow-sky-500/10'
                            : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-black text-white">{data.name}</span>
                            {isSelected && <Check className="w-4 h-4 text-sky-400" />}
                          </div>
                          <span className="text-[10px] text-sky-400 font-semibold block mb-2">
                            {data.title}
                          </span>
                          <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                            {data.description}
                          </p>
                        </div>
                        <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-emerald-400 font-medium">
                          ⚡ {data.perk}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Chassis Radar Stats */}
                {CHASSIS_DATA[cust.ship.chassisId] && (
                  <div className="mt-4 p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex justify-between text-xs text-slate-300 font-bold mb-1">
                      <span>TACTICAL SPECIFICATIONS</span>
                      <span className="text-sky-400">
                        {CHASSIS_DATA[cust.ship.chassisId].name}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">FLIGHT SPEED</span>
                        <div className="w-36 h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-sky-400 rounded-full"
                            style={{ width: `${CHASSIS_DATA[cust.ship.chassisId].speed}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">HULL ARMOR / SHIELD</span>
                        <div className="w-36 h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full"
                            style={{ width: `${CHASSIS_DATA[cust.ship.chassisId].armor}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">LASER CHARGE RATE</span>
                        <div className="w-36 h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 rounded-full"
                            style={{ width: `${CHASSIS_DATA[cust.ship.chassisId].energy}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: COMPANION DRONES */}
            {activeTab === 'drones' && (
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  TACTICAL WINGMAN DRONE SYSTEM
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {(Object.keys(DRONE_DATA) as DroneDesignId[]).map((did) => {
                    const data = DRONE_DATA[did];
                    const isSelected = cust.ship.droneDesign === did;
                    return (
                      <div
                        key={did}
                        onClick={() => updateCustomization({ ship: { droneDesign: did } })}
                        className={`p-3.5 rounded-xl border cursor-pointer transition ${
                          isSelected
                            ? 'bg-sky-950/40 border-sky-500/80 shadow-lg shadow-sky-500/10'
                            : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-black text-white">{data.name}</span>
                          {isSelected && <Check className="w-4 h-4 text-sky-400" />}
                        </div>
                        <span className="text-[10px] text-sky-400 font-semibold block mb-2">
                          {data.title}
                        </span>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {data.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB CONTENT: PILOT DOSSIER */}
            {activeTab === 'pilot' && (
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  PILOT IDENTITY & CALLSIGN
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 font-semibold block mb-1">
                      PILOT NAME
                    </label>
                    <input
                      type="text"
                      value={cust.pilot.pilotName}
                      onChange={(e) => updateCustomization({ pilot: { pilotName: e.target.value } })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 font-semibold block mb-1">
                      CALLSIGN
                    </label>
                    <input
                      type="text"
                      value={cust.pilot.callsign}
                      onChange={(e) => updateCustomization({ pilot: { callsign: e.target.value } })}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-sky-400 font-bold focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                {/* Avatar Roster */}
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold block mb-2">
                    COMMUNITY PILOT AVATAR
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(AVATAR_DATA) as PilotAvatarId[]).map((aid) => {
                      const av = AVATAR_DATA[aid];
                      const isSel = cust.pilot.avatarId === aid;
                      return (
                        <div
                          key={aid}
                          onClick={() => updateCustomization({ pilot: { avatarId: aid } })}
                          className={`p-2.5 rounded-lg border cursor-pointer transition flex items-center space-x-2.5 ${
                            isSel
                              ? 'bg-sky-950/40 border-sky-500'
                              : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-full bg-slate-800 border border-sky-500/40 flex items-center justify-center text-sky-400 font-black text-xs">
                            {av.name.charAt(0)}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white">{av.name}</div>
                            <div className="text-[10px] text-slate-400">{av.role}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tactical Traits */}
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold block mb-2">
                    TACTICAL PILOT TRAIT PERK
                  </label>
                  <div className="space-y-2">
                    {(Object.keys(TRAIT_DATA) as PilotTraitId[]).map((tid) => {
                      const trait = TRAIT_DATA[tid];
                      const isSel = cust.pilot.traitId === tid;
                      return (
                        <div
                          key={tid}
                          onClick={() => updateCustomization({ pilot: { traitId: tid } })}
                          className={`p-2.5 rounded-lg border cursor-pointer transition flex items-center justify-between ${
                            isSel
                              ? 'bg-emerald-950/30 border-emerald-500'
                              : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div>
                            <span className="text-xs font-bold text-white block">
                              {trait.name}
                            </span>
                            <span className="text-[11px] text-emerald-400">{trait.effect}</span>
                          </div>
                          {isSel && <Check className="w-4 h-4 text-emerald-400" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: LIVERY & PAINT LAB */}
            {activeTab === 'livery' && (
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  PAINT SCHEME & DECAL LAB
                </h3>

                {/* Presets */}
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold block mb-2">
                    QUICK COLOR PRESETS
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {COLOR_PRESETS.map((p) => (
                      <button
                        key={p.name}
                        onClick={() =>
                          updateCustomization({
                            ship: {
                              primaryColor: p.primary,
                              secondaryColor: p.secondary,
                              glowColor: p.glow,
                            },
                          })
                        }
                        className="p-2 bg-slate-950 border border-slate-800 rounded-lg hover:border-slate-700 transition flex items-center space-x-2 text-left"
                      >
                        <div className="flex space-x-1">
                          <div
                            className="w-3.5 h-3.5 rounded-full border border-slate-700"
                            style={{ backgroundColor: p.primary }}
                          />
                          <div
                            className="w-3.5 h-3.5 rounded-full border border-slate-700"
                            style={{ backgroundColor: p.secondary }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-slate-300 truncate">
                          {p.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Pickers */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block mb-1">
                      PRIMARY HULL
                    </label>
                    <input
                      type="color"
                      value={cust.ship.primaryColor}
                      onChange={(e) => updateCustomization({ ship: { primaryColor: e.target.value } })}
                      className="w-full h-8 bg-slate-950 border border-slate-800 rounded-lg cursor-pointer p-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block mb-1">
                      SECONDARY TRIM
                    </label>
                    <input
                      type="color"
                      value={cust.ship.secondaryColor}
                      onChange={(e) => updateCustomization({ ship: { secondaryColor: e.target.value } })}
                      className="w-full h-8 bg-slate-950 border border-slate-800 rounded-lg cursor-pointer p-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block mb-1">
                      ENGINE GLOW
                    </label>
                    <input
                      type="color"
                      value={cust.ship.glowColor}
                      onChange={(e) => updateCustomization({ ship: { glowColor: e.target.value } })}
                      className="w-full h-8 bg-slate-950 border border-slate-800 rounded-lg cursor-pointer p-0.5"
                    />
                  </div>
                </div>

                {/* Decal Patterns */}
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold block mb-2">
                    DECAL OVERLAY PATTERN
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'apex_stripe', label: 'Apex Central Stripe' },
                      { id: 'hex_mesh', label: 'Hex Mesh Armor' },
                      { id: 'cyber_matrix', label: 'Cyber Matrix Circuit' },
                      { id: 'racing_stripes', label: 'Twin Velocity Stripes' },
                    ].map((d) => (
                      <button
                        key={d.id}
                        onClick={() => updateCustomization({ ship: { decalPattern: d.id as DecalPatternId } })}
                        className={`p-2.5 rounded-lg border text-xs font-bold transition text-left ${
                          cust.ship.decalPattern === d.id
                            ? 'bg-sky-950/40 border-sky-500 text-sky-400'
                            : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="pt-6 border-t border-slate-800 flex items-center justify-between">
            <button
              onClick={() => {
                // Randomize
                const keysC = Object.keys(CHASSIS_DATA) as ShipChassisId[];
                const keysD = Object.keys(DRONE_DATA) as DroneDesignId[];
                const preset = COLOR_PRESETS[Math.floor(Math.random() * COLOR_PRESETS.length)];
                updateCustomization({
                  ship: {
                    chassisId: keysC[Math.floor(Math.random() * keysC.length)],
                    droneDesign: keysD[Math.floor(Math.random() * keysD.length)],
                    primaryColor: preset.primary,
                    secondaryColor: preset.secondary,
                    glowColor: preset.glow,
                    decalPattern: cust.ship.decalPattern,
                    engineTailType: cust.ship.engineTailType,
                  },
                });
              }}
              className="px-3.5 py-2 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 rounded-xl text-xs font-bold transition flex items-center space-x-1.5"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>RANDOMIZE</span>
            </button>

            <button
              onClick={() => {
                onLaunch();
              }}
              className="px-6 py-2.5 bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-black rounded-xl text-xs tracking-wider uppercase hover:brightness-110 transition shadow-lg shadow-sky-500/20 flex items-center space-x-2"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>SAVE & LAUNCH MISSION</span>
            </button>
          </div>
        </div>

        {/* Right Side: Interactive 3D Hangar Canvas Inspector */}
        <div className="w-full md:w-5/12 bg-slate-950 p-6 flex flex-col justify-between relative overflow-hidden">
          {/* Controls Overlay Bar */}
          <div className="flex items-center justify-between z-10">
            <span className="text-[10px] font-bold text-sky-400 tracking-widest uppercase bg-sky-950/60 px-2.5 py-1 rounded-full border border-sky-500/30">
              LIVE HANGAR INSPECTOR
            </span>
            <div className="flex space-x-1.5">
              <button
                onClick={() => setBlueprintView(!blueprintView)}
                className={`p-1.5 rounded-lg border text-xs transition ${
                  blueprintView
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Toggle Blueprint Mode"
              >
                <Sliders className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setTestFiring(!testFiring)}
                className={`p-1.5 rounded-lg border text-xs transition ${
                  testFiring
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Test Fire Weapons"
              >
                <Flame className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Preview Canvas */}
          <div className="my-auto flex items-center justify-center py-4">
            <canvas
              ref={previewCanvasRef}
              width={340}
              height={320}
              className="rounded-xl border border-slate-800 shadow-2xl bg-slate-950"
            />
          </div>

          {/* Summary Pilot & Ship Dossier Card */}
          <div className="z-10 bg-slate-900/80 border border-slate-800/80 backdrop-blur-md rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-black text-white">
                [{cust.pilot.callsign}] {cust.pilot.pilotName}
              </span>
              <span className="text-[10px] text-emerald-400 font-bold uppercase">
                {TRAIT_DATA[cust.pilot.traitId]?.name}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Ship: <span className="text-sky-400 font-semibold">{CHASSIS_DATA[cust.ship.chassisId]?.name}</span> // Drones: <span className="text-slate-200">{DRONE_DATA[cust.ship.droneDesign]?.name}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
