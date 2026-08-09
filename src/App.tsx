/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { GameCanvas } from './components/GameCanvas';

export default function App() {
  return (
    <div className="w-screen h-[100dvh] max-h-[100dvh] bg-slate-950 flex flex-col items-center justify-center overflow-hidden m-0 p-0 select-none">
      <GameCanvas />
    </div>
  );
}

