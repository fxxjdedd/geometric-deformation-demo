import React, { useRef, useEffect } from "react";
import { AppState } from "../App";
import { DeformedPlaneScene } from "../core/DeformedPlaneScene";

interface DeformedPlaneProps {
  config: AppState;
}

export const DeformedPlane: React.FC<DeformedPlaneProps> = ({ config }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<DeformedPlaneScene | null>(null);
  const triggerAnimationRef = useRef<number>(0);

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;

    // Create scene instance
    sceneRef.current = new DeformedPlaneScene(containerRef.current, config);

    // Cleanup on unmount
    return () => {
      if (sceneRef.current) {
        sceneRef.current.dispose();
        sceneRef.current = null;
      }
    };
  }, []); // Only run once on mount

  // Update config when it changes
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.updateConfig(config);
    }
  }, [config]);

  // Watch for trigger animation changes
  useEffect(() => {
    if (
      sceneRef.current &&
      config.triggerAnimation > triggerAnimationRef.current
    ) {
      triggerAnimationRef.current = config.triggerAnimation;
      sceneRef.current.triggerAnimation();
    }
  }, [config.triggerAnimation]);

  return <div ref={containerRef} className="w-full h-full" />;
};
