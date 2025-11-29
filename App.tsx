import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { DeformedPlane } from './components/DeformedPlane';
import { ControlPanel } from './components/ControlPanel';

export interface AppState {
  // Deformation Config
  segments: number;
  threshold: number;
  strength: number;
  exponent: number;
  wireframe: boolean;
  
  // New: Deformation Animation Config
  deformationDuration: number;
  deformationMaxStrength: number;
  
  // Wobble Animation Config
  wobbleMaxAngle: number;    // Degrees
  wobbleDuration: number;    // Seconds
  wobbleFreqStart: number;   // Hz
  wobbleFreqEnd: number;     // Hz
  wobbleMixTime: number;     // Seconds (Delay/Mix point)
  triggerAnimation: number;  // Simple counter to trigger effects
}

export default function App() {
  const [config, setConfig] = useState<AppState>({
    segments: 64,
    threshold: 0.2,
    strength: 1.5,
    exponent: 3.0,
    wireframe: false,
    
    // Default deformation anim values
    deformationDuration: 3.0,
    deformationMaxStrength: 2.5,
    
    wobbleMaxAngle: 30,
    wobbleDuration: 6,
    wobbleFreqStart: 1,
    wobbleFreqEnd: 6,
    wobbleMixTime: 1.0,
    triggerAnimation: 0
  });

  const handleConfigChange = (key: keyof AppState, value: number | boolean) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const triggerAnimation = () => {
    setConfig(prev => ({ ...prev, triggerAnimation: prev.triggerAnimation + 1 }));
  };

  return (
    <div className="relative w-full h-full">
      {/* 3D Scene */}
      <Canvas className="w-full h-full block">
        <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
        
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 10, 5]} intensity={1} />
        
        {/* Main Content */}
        <React.Suspense fallback={null}>
          {/* We move the plane up slightly or adjust camera so the pivot (0,-1,0) is visible */}
          <group position={[0, 0.5, 0]}>
            <DeformedPlane config={config} />
          </group>
          <Environment preset="city" />
        </React.Suspense>

        <OrbitControls 
          enableDamping 
          dampingFactor={0.05} 
          minDistance={2} 
          maxDistance={12}
          target={[0, 0, 0]} 
        />
      </Canvas>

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