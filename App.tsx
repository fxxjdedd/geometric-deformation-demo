import React, { useState } from "react";
import { DeformedPlane } from "./components/DeformedPlane";
import { ControlPanel } from "./components/ControlPanel";

export interface AppState {
  // Deformation Config
  segments: number;
  threshold: number;
  strength: number;
  exponent: number;
  wireframe: boolean;

  // New: Deformation Animation Config
  deformationExpandDuration: number; // Duration for expanding (0 -> Max)
  deformationShrinkDuration: number; // Duration for shrinking (Max -> 0)
  deformationMaxStrength: number;

  // Wobble Animation Config
  wobbleMaxAngle: number; // Degrees
  wobbleDuration: number; // Seconds
  wobbleFreqStart: number; // Hz
  wobbleFreqEnd: number; // Hz
  wobbleMixTime: number; // Seconds (Delay/Mix point)
  triggerAnimation: number; // Simple counter to trigger effects
}

export default function App() {
  const [config, setConfig] = useState<AppState>({
    segments: 64,
    threshold: 0.38,
    strength: 1.5,
    exponent: 1.0,
    wireframe: false,

    // Default deformation anim values
    deformationExpandDuration: 0.6, // Expand duration
    deformationShrinkDuration: 0.2, // Shrink duration (default: 1/3 of expand)
    deformationMaxStrength: 1,

    wobbleMaxAngle: 17,
    wobbleDuration: 1,
    wobbleFreqStart: 1,
    wobbleFreqEnd: 6,
    wobbleMixTime: 0.6,
    triggerAnimation: 0,
  });

  const handleConfigChange = (key: keyof AppState, value: number | boolean) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const triggerAnimation = () => {
    setConfig((prev) => ({
      ...prev,
      triggerAnimation: prev.triggerAnimation + 1,
    }));
  };

  return (
    <div className="relative w-full h-full">
      {/* 3D Scene */}
      <div className="w-full h-full block">
        <DeformedPlane config={config} />
      </div>

      {/* UI Overlay */}
      <ControlPanel
        config={config}
        onChange={handleConfigChange}
        onTrigger={triggerAnimation}
      />

      <div className="absolute bottom-4 left-4 text-slate-500 text-xs pointer-events-none select-none">
        <p>Drag to rotate • Scroll to zoom</p>
      </div>
    </div>
  );
}
