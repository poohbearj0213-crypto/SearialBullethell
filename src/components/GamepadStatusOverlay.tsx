/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { gamepadEngine } from '../game/gamepadEngine';
import { Gamepad, CheckCircle2, HelpCircle, X, Sparkles } from 'lucide-react';

interface GamepadStatusOverlayProps {
  showHelpModal: boolean;
  onToggleHelpModal: (show: boolean) => void;
}

export const GamepadStatusOverlay: React.FC<GamepadStatusOverlayProps> = ({
  showHelpModal,
  onToggleHelpModal,
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [gamepadName, setGamepadName] = useState('');
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsConnected(gamepadEngine.isConnected);
      setGamepadName(gamepadEngine.gamepadName);
      setShowToast(gamepadEngine.showConnectionNotice);
    }, 100);

    return () => clearInterval(interval);
  }, []);

  if (!isConnected && !showToast && !showHelpModal) {
    return null;
  }

  return (
    <>
      {/* GAMEPAD CONNECTED TOAST NOTIFICATION */}
      {showToast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2.5 px-4 py-2.5 bg-slate-900/95 border-2 border-emerald-400 text-white rounded-xl shadow-[0_0_25px_rgba(52,211,153,0.4)] animate-bounce font-mono text-xs">
          <Gamepad className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <div className="font-bold text-emerald-300 uppercase tracking-wider flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>XINPUT CONTROLLER DETECTED</span>
            </div>
            <div className="text-[10px] text-slate-300 leading-tight">{gamepadName}</div>
          </div>
        </div>
      )}

      {/* GAMEPAD HUD BADGE & CONTROLLER MAPPING QUICK GUIDE */}
      {isConnected && (
        <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 bg-slate-950/80 border border-slate-800 rounded-lg text-[10px] font-mono text-slate-300">
          <div className="flex items-center space-x-1.5 text-emerald-400 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>XINPUT READY</span>
          </div>
          <span className="text-slate-600">|</span>
          <div className="flex items-center space-x-2 text-slate-400">
            <span><strong className="text-sky-300">[A / RT]</strong> Fire</span>
            <span><strong className="text-rose-400">[B / LT]</strong> Flip</span>
            <span><strong className="text-purple-400">[X]</strong> Laser</span>
            <span><strong className="text-amber-400">[Y]</strong> Homing</span>
            <span><strong className="text-emerald-400">[LB]</strong> Focus</span>
          </div>
          <button
            onClick={() => onToggleHelpModal(true)}
            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors cursor-pointer ml-1"
            title="XInput Controls Manual"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* XINPUT CONTROLS MANUAL MODAL */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-slate-950 border-2 border-sky-500/80 rounded-2xl p-5 md:p-6 text-white space-y-4 shadow-[0_0_50px_rgba(56,189,248,0.3)] font-mono">
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-sky-950 border border-sky-500/60 rounded-xl text-sky-400">
                  <Gamepad className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-base md:text-lg tracking-wider uppercase text-sky-300">
                    XINPUT CONTROLLER GUIDE
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    XBOX / DUALSENSE / SWITCH PRO MAPPINGS
                  </p>
                </div>
              </div>
              <button
                onClick={() => onToggleHelpModal(false)}
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* STATUS SUMMARY */}
            <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <span className="text-slate-400">CONTROLLER STATUS:</span>
              {isConnected ? (
                <span className="text-emerald-400 font-bold flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>CONNECTED ({gamepadName})</span>
                </span>
              ) : (
                <span className="text-amber-400 font-bold">DISCONNECTED (PLUG IN USB OR PAIR BLUETOOTH)</span>
              )}
            </div>

            {/* BUTTON MAPPINGS LIST */}
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center space-x-2.5">
                  <span className="px-2 py-1 bg-sky-500/20 border border-sky-400 text-sky-300 rounded font-black">
                    A / RT / RB
                  </span>
                  <div className="text-[11px]">
                    <span className="block font-bold text-white">PRIMARY CANNON</span>
                    <span className="text-slate-400 text-[10px]">Hold for Rapid Plasma</span>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center space-x-2.5">
                  <span className="px-2 py-1 bg-rose-500/20 border border-rose-400 text-rose-300 rounded font-black">
                    B / LT
                  </span>
                  <div className="text-[11px]">
                    <span className="block font-bold text-white">POLARITY SHIFT</span>
                    <span className="text-slate-400 text-[10px]">Invert White ↔ Black</span>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center space-x-2.5">
                  <span className="px-2 py-1 bg-purple-500/20 border border-purple-400 text-purple-300 rounded font-black">
                    X BUTTON
                  </span>
                  <div className="text-[11px]">
                    <span className="block font-bold text-white">LASER CANNON</span>
                    <span className="text-slate-400 text-[10px]">Overcharge Pulse Cannon</span>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center space-x-2.5">
                  <span className="px-2 py-1 bg-amber-500/20 border border-amber-400 text-amber-300 rounded font-black">
                    Y BUTTON
                  </span>
                  <div className="text-[11px]">
                    <span className="block font-bold text-white">HOMING MISSILES</span>
                    <span className="text-slate-400 text-[10px]">Discharge Absorbed Energy</span>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center space-x-2.5">
                  <span className="px-2 py-1 bg-emerald-500/20 border border-emerald-400 text-emerald-300 rounded font-black">
                    LB / L3
                  </span>
                  <div className="text-[11px]">
                    <span className="block font-bold text-white">FOCUS MODE</span>
                    <span className="text-slate-400 text-[10px]">Precision Speed & Core</span>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center space-x-2.5">
                  <span className="px-2 py-1 bg-slate-800 border border-slate-600 text-slate-300 rounded font-black">
                    START
                  </span>
                  <div className="text-[11px]">
                    <span className="block font-bold text-white">PAUSE / UNPAUSE</span>
                    <span className="text-slate-400 text-[10px]">Tactical Pause Menu</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-sky-950/40 border border-sky-800/80 rounded-xl flex items-center space-x-2 text-[11px] text-sky-300">
                <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
                <span>
                  <strong>HAPTIC DUAL-RUMBLE:</strong> XInput vibration feedback is enabled for damage hits, laser pulses, polarity shifts, and boss eliminations!
                </span>
              </div>
            </div>

            {/* CLOSE BUTTON */}
            <button
              onClick={() => onToggleHelpModal(false)}
              className="w-full py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black tracking-widest uppercase rounded-xl transition-all cursor-pointer shadow-[0_0_20px_rgba(56,189,248,0.4)]"
            >
              CLOSE GUIDE & RETURN
            </button>
          </div>
        </div>
      )}
    </>
  );
};
