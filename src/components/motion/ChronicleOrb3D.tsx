import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useMotionSettings } from './MotionProvider';
import { cn } from '../../lib/utils/cn';

interface ChronicleOrb3DProps {
  className?: string;
  interactive?: boolean;
  opacity?: number;
}

function AstrolabeFallback({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none flex items-center justify-center', className)}
    >
      <svg viewBox="0 0 320 320" className="h-full w-full max-w-[360px] opacity-35">
        <circle cx="160" cy="160" r="134" fill="none" stroke="#B99B69" strokeWidth="0.9" strokeDasharray="3 5" />
        <circle cx="160" cy="160" r="106" fill="none" stroke="#B99B69" strokeWidth="1.2" opacity="0.7" />
        <ellipse cx="160" cy="160" rx="126" ry="52" fill="none" stroke="#E7DFD0" strokeWidth="0.7" transform="rotate(-24 160 160)" />
        <ellipse cx="160" cy="160" rx="126" ry="52" fill="none" stroke="#B99B69" strokeWidth="0.7" transform="rotate(28 160 160)" />
        <polygon points="160,136 184,160 160,184 136,160" fill="none" stroke="#B99B69" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

/**
 * 2026 Brass & Charcoal Chronometer / Astrolabe 3D sculpture.
 * Follows WebGL hardware vs software-GL frame pacing, RoomEnvironment PBR lighting,
 * InstancedMesh 12-month brass markers, and automatic static SVG fallback.
 */
export function ChronicleOrb3D({
  className,
  interactive = true,
  opacity = 0.78,
}: ChronicleOrb3DProps) {
  const { prefersReducedMotion } = useMotionSettings();
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const glRenderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(glRenderer);

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 240);

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 0.15, 7.15);

    // PMREM procedural studio environment for rich brass specular reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;

    // Warm editorial studio lighting
    const hemiLight = new THREE.HemisphereLight(0xefe6d5, 0x171916, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe5b8, 2.2);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xb99b69, 3.0, 18);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    // Composite Astrolabe Group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const brassMaterial = new THREE.MeshStandardMaterial({
      color: 0xc9a86d,
      metalness: 0.9,
      roughness: 0.22,
    });
    const bronzeMaterial = new THREE.MeshStandardMaterial({
      color: 0x9b7a44,
      metalness: 0.82,
      roughness: 0.3,
    });
    const charcoalMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a2c26,
      metalness: 0.58,
      roughness: 0.44,
    });
    const corePrismMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x24211b,
      metalness: 0.25,
      roughness: 0.18,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    });
    materials.push(brassMaterial, bronzeMaterial, charcoalMaterial, corePrismMaterial);

    // 1. Outer Ring (12 Months Frame)
    const outerRingGeo = new THREE.TorusGeometry(1.75, 0.032, 20, 96);
    geometries.push(outerRingGeo);
    const outerRing = new THREE.Mesh(outerRingGeo, brassMaterial);
    outerRing.rotation.x = 0.24;
    rootGroup.add(outerRing);

    // 2. 12 InstancedMesh Brass Month Ticks around the outer ring
    const tickGeo = new THREE.BoxGeometry(0.035, 0.14, 0.05);
    geometries.push(tickGeo);
    const monthTicks = new THREE.InstancedMesh(tickGeo, brassMaterial, 12);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const radius = 1.75;
      dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      dummy.rotation.set(0, 0, angle + Math.PI / 2);
      dummy.updateMatrix();
      monthTicks.setMatrixAt(i, dummy.matrix);
    }
    monthTicks.instanceMatrix.needsUpdate = true;
    outerRing.add(monthTicks);

    // 3. Middle Charcoal Gimbal Ring
    const midRingGeo = new THREE.TorusGeometry(1.36, 0.038, 18, 84);
    geometries.push(midRingGeo);
    const midRing = new THREE.Mesh(midRingGeo, charcoalMaterial);
    midRing.rotation.set(-0.55, 0.42, 0.18);
    rootGroup.add(midRing);

    // 4. Inner Meridian Bronze Ring
    const innerRingGeo = new THREE.TorusGeometry(0.96, 0.024, 16, 72);
    geometries.push(innerRingGeo);
    const innerRing = new THREE.Mesh(innerRingGeo, bronzeMaterial);
    innerRing.rotation.set(0.65, -0.32, 0.4);
    rootGroup.add(innerRing);

    // 5. Central Subtle Obsidian Prism + Inner Wire Core
    const prismGeo = new THREE.OctahedronGeometry(0.32, 0);
    geometries.push(prismGeo);
    const prism = new THREE.Mesh(prismGeo, corePrismMaterial);
    rootGroup.add(prism);

    const wireGeo = new THREE.OctahedronGeometry(0.48, 0);
    geometries.push(wireGeo);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xb99b69,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    materials.push(wireMat);
    const prismWire = new THREE.Mesh(wireGeo, wireMat);
    rootGroup.add(prismWire);

    // 6. Subtle Orbital Gold Dust Particles
    const particleCount = isSoftwareGl ? 36 : 90;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.2 + Math.random() * 1.45;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometries.push(particleGeo);
    const particleMat = new THREE.PointsMaterial({
      color: 0xe7dfd0,
      size: 0.035,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    materials.push(particleMat);
    const dust = new THREE.Points(particleGeo, particleMat);
    rootGroup.add(dust);

    // Pointer tilt tracking
    let targetRotX = 0;
    let targetRotY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetRotY = nx * 0.35;
      targetRotX = -ny * 0.22;
    };
    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    const onResize = () => {
      if (!container || !renderer) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop with Software WebGL gentle pacing so headless Chromium never stalls
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    const startMs = performance.now();
    let prevMs = startMs;

    const animateStep = () => {
      if (disposed || !renderer) return;
      const nowMs = performance.now();
      const delta = Math.min((nowMs - prevMs) / 1000, 0.08);
      const elapsed = (nowMs - startMs) / 1000;
      prevMs = nowMs;

      outerRing.rotation.z += delta * 0.14;
      midRing.rotation.y += delta * 0.22;
      midRing.rotation.x += delta * 0.08;
      innerRing.rotation.z -= delta * 0.3;
      innerRing.rotation.y -= delta * 0.14;
      prism.rotation.y += delta * 0.45;
      prism.rotation.x = Math.sin(elapsed * 0.7) * 0.25;
      prismWire.rotation.y -= delta * 0.25;
      dust.rotation.y += delta * 0.06;

      rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, targetRotX, 4, delta);
      rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, targetRotY, 4, delta);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(animateStep);
        }, 140);
      } else {
        rafId = requestAnimationFrame(animateStep);
      }
    };

    // Draw first frame immediately
    animateStep();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove);
      }
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envTarget.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [prefersReducedMotion, interactive]);

  if (prefersReducedMotion || webglFailed) {
    return <AstrolabeFallback className={className} />;
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{ opacity }}
      className={cn('pointer-events-none select-none', className)}
    />
  );
}
