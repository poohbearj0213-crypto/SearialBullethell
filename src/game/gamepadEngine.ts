/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { triggerHaptic } from './haptics';

export interface GamepadButtonStates {
  a: boolean; // Button 0 - Fire / Confirm
  b: boolean; // Button 1 - Polarity Switch / Back
  x: boolean; // Button 2 - Laser Cannon Pulse
  y: boolean; // Button 3 - Homing Missiles
  lb: boolean; // Button 4 - Focus Mode
  rb: boolean; // Button 5 - Primary Fire
  lt: boolean; // Button 6 - Polarity Switch / Focus
  rt: boolean; // Button 7 - Primary Fire
  select: boolean; // Button 8 - Mute / Back / View
  start: boolean; // Button 9 - Pause / Menu
  l3: boolean; // Button 10
  r3: boolean; // Button 11
  dpadUp: boolean; // Button 12
  dpadDown: boolean; // Button 13
  dpadLeft: boolean; // Button 14
  dpadRight: boolean; // Button 15
}

export type GamepadAction =
  | 'fire'
  | 'polarity'
  | 'laser'
  | 'homing'
  | 'focus'
  | 'pause'
  | 'confirm'
  | 'back'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'select';

export type RumblePreset =
  | 'hit'
  | 'polarity'
  | 'laser'
  | 'homing'
  | 'absorb'
  | 'boss_kill'
  | 'powerup'
  | 'ui';

export class GamepadEngine {
  public isConnected = false;
  public gamepadName = '';
  public activeGamepadIndex = -1;

  public moveX = 0; // -1 to +1
  public moveY = 0; // -1 to +1
  public isFocusHeld = false;
  public isFireHeld = false;

  private prevButtons: GamepadButtonStates = this.getEmptyButtons();
  private currButtons: GamepadButtonStates = this.getEmptyButtons();
  private justPressedMap: Record<GamepadAction, boolean> = {
    fire: false,
    polarity: false,
    laser: false,
    homing: false,
    focus: false,
    pause: false,
    confirm: false,
    back: false,
    up: false,
    down: false,
    left: false,
    right: false,
    select: false,
  };

  private deadzone = 0.18;
  private listenersInstalled = false;
  public lastConnectedName = '';
  public showConnectionNotice = false;
  private noticeTimer = 0;

  constructor() {
    this.setupListeners();
  }

  private getEmptyButtons(): GamepadButtonStates {
    return {
      a: false,
      b: false,
      x: false,
      y: false,
      lb: false,
      rb: false,
      lt: false,
      rt: false,
      select: false,
      start: false,
      l3: false,
      r3: false,
      dpadUp: false,
      dpadDown: false,
      dpadLeft: false,
      dpadRight: false,
    };
  }

  public setupListeners() {
    if (this.listenersInstalled || typeof window === 'undefined') return;
    this.listenersInstalled = true;

    window.addEventListener('gamepadconnected', (e: GamepadEvent) => {
      console.log('XInput Gamepad Connected:', e.gamepad.id);
      this.isConnected = true;
      this.activeGamepadIndex = e.gamepad.index;
      this.gamepadName = this.formatGamepadName(e.gamepad.id);
      this.lastConnectedName = this.gamepadName;
      this.showConnectionNotice = true;
      this.noticeTimer = 240; // ~4 seconds
      this.playRumble('ui');
    });

    window.addEventListener('gamepaddisconnected', (e: GamepadEvent) => {
      console.log('Gamepad Disconnected:', e.gamepad.id);
      if (e.gamepad.index === this.activeGamepadIndex) {
        this.isConnected = false;
        this.activeGamepadIndex = -1;
        this.gamepadName = '';
      }
    });
  }

  private formatGamepadName(rawId: string): string {
    const id = rawId.toLowerCase();
    if (id.includes('xinput') || id.includes('xbox') || id.includes('360') || id.includes('one')) {
      return 'XInput Xbox Controller';
    }
    if (id.includes('dualsense') || id.includes('dualshock') || id.includes('sony') || id.includes('playstation')) {
      return 'PlayStation DualSense Controller';
    }
    if (id.includes('switch') || id.includes('nintendo') || id.includes('pro controller')) {
      return 'Nintendo Switch Pro Controller';
    }
    if (id.includes('8bitdo')) {
      return '8BitDo Wireless Controller';
    }
    return rawId.split('(')[0].trim() || 'XInput Compatible Gamepad';
  }

  public poll() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;

    if (this.noticeTimer > 0) {
      this.noticeTimer--;
      if (this.noticeTimer === 0) {
        this.showConnectionNotice = false;
      }
    }

    const gamepads = navigator.getGamepads();
    let pad: Gamepad | null = null;

    // Search for active gamepad
    if (this.activeGamepadIndex >= 0 && gamepads[this.activeGamepadIndex]) {
      pad = gamepads[this.activeGamepadIndex];
    } else {
      for (let i = 0; i < gamepads.length; i++) {
        if (gamepads[i]) {
          pad = gamepads[i];
          this.activeGamepadIndex = i;
          this.isConnected = true;
          this.gamepadName = this.formatGamepadName(pad.id);
          break;
        }
      }
    }

    if (!pad) {
      this.isConnected = false;
      this.moveX = 0;
      this.moveY = 0;
      this.isFireHeld = false;
      this.isFocusHeld = false;
      return;
    }

    this.isConnected = true;
    this.prevButtons = { ...this.currButtons };

    // Read Buttons according to XInput Standard Mapping
    const b = pad.buttons;
    const isPress = (btnIndex: number) => {
      if (!b[btnIndex]) return false;
      return typeof b[btnIndex] === 'object' ? b[btnIndex].pressed : b[btnIndex] === 1.0;
    };

    const getTriggerVal = (btnIndex: number) => {
      if (!b[btnIndex]) return 0;
      return typeof b[btnIndex] === 'object' ? b[btnIndex].value : (b[btnIndex] ? 1 : 0);
    };

    this.currButtons = {
      a: isPress(0),
      b: isPress(1),
      x: isPress(2),
      y: isPress(3),
      lb: isPress(4),
      rb: isPress(5),
      lt: isPress(6) || getTriggerVal(6) > 0.25,
      rt: isPress(7) || getTriggerVal(7) > 0.25,
      select: isPress(8),
      start: isPress(9),
      l3: isPress(10),
      r3: isPress(11),
      dpadUp: isPress(12),
      dpadDown: isPress(13),
      dpadLeft: isPress(14),
      dpadRight: isPress(15),
    };

    // Calculate Movement Vectors (Left Stick + D-Pad)
    let rawX = pad.axes[0] || 0;
    let rawY = pad.axes[1] || 0;

    // Apply Radial Deadzone for Left Stick
    const stickDist = Math.hypot(rawX, rawY);
    if (stickDist < this.deadzone) {
      rawX = 0;
      rawY = 0;
    } else {
      const scale = (stickDist - this.deadzone) / (1 - this.deadzone);
      rawX = (rawX / stickDist) * scale;
      rawY = (rawY / stickDist) * scale;
    }

    // Combine D-Pad with Left Stick
    let mx = rawX;
    let my = rawY;

    if (this.currButtons.dpadLeft) mx = -1.0;
    if (this.currButtons.dpadRight) mx = 1.0;
    if (this.currButtons.dpadUp) my = -1.0;
    if (this.currButtons.dpadDown) my = 1.0;

    // Normalize diagonal D-Pad movement
    const len = Math.hypot(mx, my);
    if (len > 1.0) {
      mx /= len;
      my /= len;
    }

    this.moveX = mx;
    this.moveY = my;

    // Held Action States
    this.isFireHeld = this.currButtons.a || this.currButtons.rt || this.currButtons.rb;
    this.isFocusHeld = this.currButtons.lb || this.currButtons.lt || this.currButtons.l3;

    // Edge-triggered Just-Pressed Action States
    const just = (curr: boolean, prev: boolean) => curr && !prev;

    this.justPressedMap = {
      fire: just(this.currButtons.a, this.prevButtons.a) || just(this.currButtons.rt, this.prevButtons.rt),
      polarity: just(this.currButtons.b, this.prevButtons.b) || just(this.currButtons.lt, this.prevButtons.lt),
      laser: just(this.currButtons.x, this.prevButtons.x),
      homing: just(this.currButtons.y, this.prevButtons.y),
      focus: just(this.currButtons.lb, this.prevButtons.lb),
      pause: just(this.currButtons.start, this.prevButtons.start),
      confirm: just(this.currButtons.a, this.prevButtons.a) || just(this.currButtons.start, this.prevButtons.start),
      back: just(this.currButtons.b, this.prevButtons.b) || just(this.currButtons.select, this.prevButtons.select),
      up: just(this.currButtons.dpadUp, this.prevButtons.dpadUp) || (rawY < -0.65 && this.prevButtons.dpadUp === false),
      down: just(this.currButtons.dpadDown, this.prevButtons.dpadDown) || (rawY > 0.65 && this.prevButtons.dpadDown === false),
      left: just(this.currButtons.dpadLeft, this.prevButtons.dpadLeft) || (rawX < -0.65 && this.prevButtons.dpadLeft === false),
      right: just(this.currButtons.dpadRight, this.prevButtons.dpadRight) || (rawX > 0.65 && this.prevButtons.dpadRight === false),
      select: just(this.currButtons.select, this.prevButtons.select),
    };
  }

  public isPressedOnce(action: GamepadAction): boolean {
    return this.justPressedMap[action] || false;
  }

  // Dual-Rumble Haptic Vibration Feedback
  public playRumble(preset: RumblePreset) {
    triggerHaptic(preset);
    if (!this.isConnected || typeof navigator === 'undefined') return;

    try {
      const gamepads = navigator.getGamepads();
      const pad = this.activeGamepadIndex >= 0 ? gamepads[this.activeGamepadIndex] : null;

      if (!pad || !(pad as any).vibrationActuator) return;

      const actuator = (pad as any).vibrationActuator;

      let weak = 0.3;
      let strong = 0.3;
      let duration = 100;

      switch (preset) {
        case 'hit':
          strong = 0.85;
          weak = 0.85;
          duration = 280;
          break;
        case 'polarity':
          strong = 0.25;
          weak = 0.65;
          duration = 70;
          break;
        case 'laser':
          strong = 0.75;
          weak = 0.95;
          duration = 380;
          break;
        case 'homing':
          strong = 0.45;
          weak = 0.55;
          duration = 160;
          break;
        case 'absorb':
          strong = 0.1;
          weak = 0.25;
          duration = 45;
          break;
        case 'boss_kill':
          strong = 1.0;
          weak = 1.0;
          duration = 650;
          break;
        case 'powerup':
          strong = 0.2;
          weak = 0.5;
          duration = 110;
          break;
        case 'ui':
          strong = 0.15;
          weak = 0.3;
          duration = 60;
          break;
      }

      if (actuator.playEffect) {
        actuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration,
          weakMagnitude: weak,
          strongMagnitude: strong,
        }).catch(() => {
          // Fallback if rumble effect fails or unsupported
        });
      }
    } catch (e) {
      // Ignore vibration errors on non-supported browsers
    }
  }
}

export const gamepadEngine = new GamepadEngine();
