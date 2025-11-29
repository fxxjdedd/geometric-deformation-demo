import React, { useMemo, useRef, useState, useEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { AppState } from "../App";

// Vertex Shader: Handles the geometry deformation
const vertexShader = `
  varying vec2 vUv;
  varying float vElevation;

  uniform float uThreshold;
  uniform float uStrength;
  uniform float uExponent;

  void main() {
    vUv = uv;
    
    vec3 pos = position;

    // Normalize Y from [-height/2, height/2] to [0, 1]
    // Assuming plane height is 2.0
    float normalizedY = (pos.y + 1.0) * 0.5;

    // Calculate deformation factor
    // We only deform if y is above the threshold
    float delta = max(0.0, normalizedY - uThreshold);
    
    // Apply non-linear function: Strength * (delta ^ exponent)
    float deformation = uStrength * pow(delta, uExponent);

    // Calculate scale factor
    float scale = 1.0 + deformation;

    // Apply scaling to BOTH X and Y axes
    // This magnifies the geometry in 2D planar space based on the deformation factor
    pos.xy *= scale;

    vElevation = deformation;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

// Fragment Shader: Handles the texture mapping
const fragmentShader = `
  uniform sampler2D uTexture;
  uniform float uWireframe;
  
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    // Sample the texture
    vec4 textureColor = texture2D(uTexture, vec2(vUv.x, 1.0 - vUv.y));

    // Simple darkening effect based on deformation amount to add some depth perception
    float darken = 1.0 - (vElevation * 0.05);
    
    // Apply color and preserve texture alpha
    gl_FragColor = vec4(textureColor.rgb * darken, textureColor.a);
  }
`;

interface DeformedPlaneProps {
  config: AppState;
}

export const DeformedPlane: React.FC<DeformedPlaneProps> = ({ config }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  // Animation state
  const [animating, setAnimating] = useState(false);
  const [startTime, setStartTime] = useState(0);

  // Watch for trigger changes to start animation
  useEffect(() => {
    if (config.triggerAnimation > 0) {
      setAnimating(true);
      setStartTime(performance.now() / 1000);
    }
  }, [config.triggerAnimation]);

  // Load a smiley face emoji texture
  const texture = useTexture("droplet.png");

  // Fix texture wrapping/encoding
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;

  // Create the Uniforms object
  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uThreshold: { value: config.threshold },
      uStrength: { value: config.strength },
      uExponent: { value: config.exponent },
    }),
    [texture]
  );

  // Update uniforms each frame to reflect config changes without re-compiling shaders
  useFrame((state) => {
    const now = state.clock.elapsedTime; // This is absolute time
    const performanceTime = performance.now() / 1000; // Use consistent time source with start time

    // Get material reference
    const material = meshRef.current?.material as THREE.ShaderMaterial;
    if (!material) return;

    // Always update static parameters
    material.uniforms.uThreshold.value = config.threshold;
    material.uniforms.uExponent.value = config.exponent;

    if (animating) {
      const elapsed = performanceTime - startTime;

      // --- 1. STRENGTH ANIMATION (0 -> Max -> 0) ---
      let currentStrength = 0;
      if (elapsed < config.deformationDuration) {
        // Normalize time 0->1
        const t = elapsed / config.deformationDuration;
        // Sine wave: Starts 0, Peaks at 1 (at PI/2), Ends 0 (at PI)
        const wave = Math.sin(t * Math.PI);
        currentStrength = config.deformationMaxStrength * wave;
      } else {
        // Animation finished, strictly recover to 0 as requested
        currentStrength = 0;
      }
      material.uniforms.uStrength.value = currentStrength;

      // --- 2. WOBBLE ANIMATION ---
      if (groupRef.current) {
        // Mix Time logic: Wait before wobbling
        if (elapsed < config.wobbleMixTime) {
          groupRef.current.rotation.z = 0;
        } else {
          // Time effective for the wobble part
          const wobbleT = elapsed - config.wobbleMixTime;

          if (wobbleT < config.wobbleDuration) {
            // Normalized time 0 -> 1 for wobble
            const progress = wobbleT / config.wobbleDuration;

            // Amplitude envelope: Quadratic decay from Max -> 0
            const amplitudeDeg =
              config.wobbleMaxAngle * Math.pow(1.0 - progress, 2);
            const amplitudeRad = THREE.MathUtils.degToRad(amplitudeDeg);

            // Frequency envelope: Linear increase
            const freqDiff = config.wobbleFreqEnd - config.wobbleFreqStart;
            // Phase Integral: start*t + (diff/dur) * (t^2/2)
            const phase =
              config.wobbleFreqStart * wobbleT +
              (freqDiff / config.wobbleDuration) * (wobbleT * wobbleT * 0.5);

            // Calculate final angle
            const angle = amplitudeRad * Math.sin(phase * Math.PI * 2);
            groupRef.current.rotation.z = angle;
          } else {
            // Wobble done
            groupRef.current.rotation.z = 0;
          }
        }
      }

      // Check if BOTH animations are finished
      const maxDuration = Math.max(
        config.deformationDuration,
        config.wobbleMixTime + config.wobbleDuration
      );
      if (elapsed > maxDuration) {
        setAnimating(false);
      }
    } else {
      // --- NOT ANIMATING: Use Static Config ---
      material.uniforms.uStrength.value = config.strength;

      if (groupRef.current) {
        // Smoothly return to 0 rotation if stopped
        groupRef.current.rotation.z = THREE.MathUtils.lerp(
          groupRef.current.rotation.z,
          0,
          0.1
        );
      }
    }
  });

  return (
    // Pivot Group: Positioned at world origin (or adjusted by parent).
    // We want the rotation pivot to be at the bottom center of the plane.
    <group ref={groupRef} position={[0, -1, 0]}>
      {/* 
        Mesh: Positioned at (0, 1, 0) inside the group.
        Shifting it up by +1 makes it go from Y=0 to Y=2 relative to the group origin.
      */}
      <mesh ref={meshRef} position={[0, 1, 0]} frustumCulled={false}>
        <planeGeometry args={[2, 2, config.segments, config.segments]} />

        {/* Custom Shader Material */}
        <shaderMaterial
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          side={THREE.DoubleSide}
          wireframe={config.wireframe}
          transparent={true}
        />
      </mesh>
    </group>
  );
};
