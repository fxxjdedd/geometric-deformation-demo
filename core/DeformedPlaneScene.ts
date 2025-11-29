import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import * as TWEEN from "@tweenjs/tween.js";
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

export class DeformedPlaneScene {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private mesh: THREE.Mesh;
  private group: THREE.Group;
  private material: THREE.ShaderMaterial;
  private texture: THREE.Texture | null = null;
  private animationId: number | null = null;
  private config: AppState;
  private isAnimating: boolean = false;
  private currentStrengthTween: TWEEN.Tween<{ value: number }> | null = null;
  private currentExpandTween: TWEEN.Tween<{ value: number }> | null = null;
  private currentRotationTween: TWEEN.Tween<{
    progress: number;
    time: number;
  }> | null = null;

  constructor(container: HTMLElement, config: AppState) {
    this.config = config;

    // Create scene
    this.scene = new THREE.Scene();

    // Create camera
    this.camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 0, 5);

    // Create renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(this.renderer.domElement);

    // Create controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 12;
    this.controls.target.set(0, 0, 0);

    // Setup lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 10, 5);
    this.scene.add(directionalLight);

    // Create group for pivot (positioned at bottom center of plane)
    this.group = new THREE.Group();
    this.group.position.set(0, -1, 0);
    this.scene.add(this.group);

    // Create plane geometry
    const geometry = new THREE.PlaneGeometry(
      2,
      2,
      config.segments,
      config.segments
    );

    // Create shader material (texture will be loaded later)
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTexture: { value: null },
        uThreshold: { value: config.threshold },
        uStrength: { value: config.strength },
        uExponent: { value: config.exponent },
        uWireframe: { value: config.wireframe ? 1.0 : 0.0 },
      },
      side: THREE.DoubleSide,
      wireframe: config.wireframe,
      transparent: true,
    });

    // Create mesh
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.position.set(0, 1, 0);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);

    // Load environment map (city preset equivalent)
    this.loadEnvironment();

    // Load texture
    this.loadTexture();

    // Handle window resize
    window.addEventListener("resize", this.handleResize);

    // Start animation loop
    this.animate();

    // Update initial config
    this.updateConfig(config);
  }

  private loadTexture(): void {
    const loader = new THREE.TextureLoader();
    loader.load(
      "droplet.png",
      (texture) => {
        texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        this.texture = texture;
        if (this.material) {
          this.material.uniforms.uTexture.value = texture;
        }
      },
      undefined,
      (error) => {
        console.error("Error loading texture:", error);
      }
    );
  }

  private loadEnvironment(): void {
    // Load HDR environment map for city preset equivalent
    const rgbeLoader = new RGBELoader();
    // Using a simple approach: create a basic environment map
    // For a more accurate city preset, you would load an HDR file
    // For now, we'll use a simple approach with ambient lighting
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    pmremGenerator.compileEquirectangularShader();

    // Create a simple environment map
    const envScene = new THREE.Scene();
    const envLight = new THREE.AmbientLight(0xffffff, 0.5);
    envScene.add(envLight);
    const envMap = pmremGenerator.fromScene(envScene, 0.04).texture;
    this.scene.environment = envMap;
    this.scene.background = null;

    pmremGenerator.dispose();
  }

  private handleResize = (): void => {
    if (!this.renderer.domElement.parentElement) return;
    const container = this.renderer.domElement.parentElement;
    this.camera.aspect = container.clientWidth / container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(container.clientWidth, container.clientHeight);
  };

  private animate = (): void => {
    this.animationId = requestAnimationFrame(this.animate);

    // Update controls
    this.controls.update();

    // Update Tween animations
    TWEEN.update();

    // Render
    this.renderer.render(this.scene, this.camera);
  };

  public updateConfig(config: AppState): void {
    this.config = config;

    // Update geometry segments if changed
    if (this.mesh.geometry instanceof THREE.PlaneGeometry) {
      const currentSegments = (this.mesh.geometry as THREE.PlaneGeometry)
        .parameters.widthSegments;
      if (currentSegments !== config.segments) {
        this.mesh.geometry.dispose();
        this.mesh.geometry = new THREE.PlaneGeometry(
          2,
          2,
          config.segments,
          config.segments
        );
      }
    }

    // Update material uniforms
    if (this.material) {
      this.material.uniforms.uThreshold.value = config.threshold;
      this.material.uniforms.uExponent.value = config.exponent;
      this.material.uniforms.uWireframe.value = config.wireframe ? 1.0 : 0.0;
      this.material.wireframe = config.wireframe;

      // Update strength only if not animating
      if (!this.isAnimating) {
        this.material.uniforms.uStrength.value = config.strength;
      }
    }

    // Smoothly return rotation to 0 if not animating
    if (!this.isAnimating && this.group) {
      this.group.rotation.z = THREE.MathUtils.lerp(
        this.group.rotation.z,
        0,
        0.1
      );
    }
  }

  public triggerAnimation(): void {
    if (this.isAnimating) {
      // Stop current animations
      if (this.currentExpandTween) {
        this.currentExpandTween.stop();
      }
      if (this.currentStrengthTween) {
        this.currentStrengthTween.stop();
      }
      if (this.currentRotationTween) {
        this.currentRotationTween.stop();
      }
    }

    this.isAnimating = true;
    this.animationCompleteCount = 0;

    // --- 1. STRENGTH ANIMATION (0 -> Max -> 0) ---
    // Use separate tweens for expand and shrink
    const expandDuration = this.config.deformationExpandDuration * 1000;
    const shrinkDuration = this.config.deformationShrinkDuration * 1000;

    // Expand phase: 0 -> Max
    const expandObj = { value: 0 };
    this.currentExpandTween = new TWEEN.Tween(expandObj)
      .to({ value: 1 }, expandDuration)
      .easing(TWEEN.Easing.Quadratic.Out) // Smooth acceleration
      .onUpdate(() => {
        const currentStrength =
          this.config.deformationMaxStrength * expandObj.value;
        if (this.material) {
          this.material.uniforms.uStrength.value = currentStrength;
        }
      })
      .onComplete(() => {
        // Ensure we're at max
        if (this.material) {
          this.material.uniforms.uStrength.value =
            this.config.deformationMaxStrength;
        }
        // When expand completes, start both shrink and wobble simultaneously
        this.startShrinkAndWobble();
      })
      .start();
  }

  private startShrinkAndWobble(): void {
    const shrinkDuration = this.config.deformationShrinkDuration * 1000;
    const wobbleDuration = this.config.wobbleDuration * 1000;
    const wobbleStartTimestamp = performance.now();

    // --- Shrink phase: Max -> 0 ---
    const shrinkObj = { value: 1 };
    this.currentStrengthTween = new TWEEN.Tween(shrinkObj)
      .to({ value: 0 }, shrinkDuration)
      .easing(TWEEN.Easing.Quadratic.In) // Smooth deceleration
      .onUpdate(() => {
        const currentStrength =
          this.config.deformationMaxStrength * shrinkObj.value;
        if (this.material) {
          this.material.uniforms.uStrength.value = currentStrength;
        }
      })
      .onComplete(() => {
        // Ensure we end at 0
        if (this.material) {
          this.material.uniforms.uStrength.value = 0;
        }
        // Check if wobble is also done
        this.checkAnimationComplete();
      })
      .start();

    // --- Wobble Animation (starts simultaneously with shrink) ---
    const wobbleProgressObj = { progress: 0, time: 0 };
    this.currentRotationTween = new TWEEN.Tween(wobbleProgressObj)
      .to({ progress: 1 }, wobbleDuration)
      .easing(TWEEN.Easing.Linear.None)
      .onUpdate(() => {
        if (!this.isAnimating) return;

        const progress = wobbleProgressObj.progress;
        const elapsedTime = (performance.now() - wobbleStartTimestamp) / 1000;

        // Amplitude envelope: Quadratic decay from Max -> 0
        const amplitudeDeg =
          this.config.wobbleMaxAngle * Math.pow(1.0 - progress, 2);
        const amplitudeRad = THREE.MathUtils.degToRad(amplitudeDeg);

        // Frequency envelope: Linear increase
        const freqDiff =
          this.config.wobbleFreqEnd - this.config.wobbleFreqStart;
        // Phase Integral: start*t + (diff/dur) * (t^2/2)
        const phase =
          this.config.wobbleFreqStart * elapsedTime +
          (freqDiff / (wobbleDuration / 1000)) *
            (elapsedTime * elapsedTime * 0.5);

        // Calculate final angle
        const angle = amplitudeRad * Math.sin(phase * Math.PI * 2);
        this.group.rotation.z = angle;
      })
      .onComplete(() => {
        this.group.rotation.z = 0;
        this.checkAnimationComplete();
      })
      .start();
  }

  private animationCompleteCount = 0;
  private readonly ANIMATION_COMPLETE_TARGET = 2; // strength + wobble

  private checkAnimationComplete(): void {
    this.animationCompleteCount++;
    if (this.animationCompleteCount >= this.ANIMATION_COMPLETE_TARGET) {
      this.isAnimating = false;
      this.animationCompleteCount = 0;
    }
  }

  public dispose(): void {
    // Stop animation loop
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
    }

    // Stop tweens
    TWEEN.removeAll();

    // Remove event listeners
    window.removeEventListener("resize", this.handleResize);

    // Dispose three.js resources
    if (this.mesh.geometry) {
      this.mesh.geometry.dispose();
    }
    if (this.material) {
      this.material.dispose();
    }
    if (this.texture) {
      this.texture.dispose();
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
    if (this.controls) {
      this.controls.dispose();
    }

    // Remove renderer from DOM
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(
        this.renderer.domElement
      );
    }
  }
}
