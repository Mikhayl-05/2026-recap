import type { MutableRefObject } from 'react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useMotionSettings } from './MotionProvider';
import { cn } from '../../lib/utils/cn';

interface ChronicleOrb3DProps {
  className?: string;
  interactive?: boolean;
  opacity?: number;
  scrollProgressRef?: MutableRefObject<number>;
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

// Module-scope reusable vector to ensure zero GC inside the render loop
const _tmpVec = new THREE.Vector3();

/**
 * 2026 Brass & Charcoal Chronometer / Astrolabe 3D sculpture.
 * Features composite gimbal rings, 12 instanced month markers, 12 orbital constellation nodes,
 * RoomEnvironment PBR reflections, pointer-reactive tilt & click impulse, scroll-linked rotation,
 * and software-WebGL frame pacing.
 */
export function ChronicleOrb3D({
  className,
  interactive = true,
  opacity = 0.78,
  scrollProgressRef,
}: ChronicleOrb3DProps) {
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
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
    const maxDpr = isFinePointer ? 2 : 1.5;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 0.15, 7.15);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;

    const hemiLight = new THREE.HemisphereLight(0xefe6d5, 0x171916, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe5b8, 2.3);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xb99b69, 3.2, 18);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0xffe5b8, 1.4, 8);
    coreLight.position.set(0, 0, 0.5);
    scene.add(coreLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const brassMaterial = new THREE.MeshStandardMaterial({
      color: 0xc9a86d,
      metalness: 0.92,
      roughness: 0.2,
    });
    const bronzeMaterial = new THREE.MeshStandardMaterial({
      color: 0x9b7a44,
      metalness: 0.84,
      roughness: 0.28,
    });
    const charcoalMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a2c26,
      metalness: 0.62,
      roughness: 0.42,
    });
    const corePrismMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x24211b,
      metalness: 0.28,
      roughness: 0.15,
      transparent: true,
      opacity: 0.46,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    });
    const ivoryNodeMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0e7,
      metalness: 0.4,
      roughness: 0.25,
      emissive: 0x42351d,
      emissiveIntensity: 0.45,
    });
    materials.push(brassMaterial, bronzeMaterial, charcoalMaterial, corePrismMaterial, ivoryNodeMat);

    // 1. Outer Ring (12 Months Frame)
    const outerRingGeo = new THREE.TorusGeometry(1.78, 0.032, 20, 96);
    geometries.push(outerRingGeo);
    const outerRing = new THREE.Mesh(outerRingGeo, brassMaterial);
    outerRing.rotation.x = 0.24;
    rootGroup.add(outerRing);

    // 2. 12 InstancedMesh Brass Month Ticks around the outer ring
    const tickGeo = new THREE.BoxGeometry(0.035, 0.15, 0.05);
    geometries.push(tickGeo);
    const monthTicks = new THREE.InstancedMesh(tickGeo, brassMaterial, 12);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const radius = 1.78;
      dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      dummy.rotation.set(0, 0, angle + Math.PI / 2);
      dummy.updateMatrix();
      monthTicks.setMatrixAt(i, dummy.matrix);
    }
    monthTicks.instanceMatrix.needsUpdate = true;
    outerRing.add(monthTicks);

    // 3. 12 Orbital Constellation Pearls along an outer tilted meridian
    const pearlGeo = new THREE.SphereGeometry(0.034, 12, 12);
    geometries.push(pearlGeo);
    const constellationNodes = new THREE.InstancedMesh(pearlGeo, ivoryNodeMat, 12);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + 0.26;
      const r = 2.06;
      dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r * 0.88, Math.sin(angle * 2) * 0.24);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      constellationNodes.setMatrixAt(i, dummy.matrix);
    }
    constellationNodes.instanceMatrix.needsUpdate = true;
    rootGroup.add(constellationNodes);

    // 4. Middle Charcoal Gimbal Ring
    const midRingGeo = new THREE.TorusGeometry(1.38, 0.038, 18, 84);
    geometries.push(midRingGeo);
    const midRing = new THREE.Mesh(midRingGeo, charcoalMaterial);
    midRing.rotation.set(-0.55, 0.42, 0.18);
    rootGroup.add(midRing);

    // 5. Inner Meridian Bronze Ring
    const innerRingGeo = new THREE.TorusGeometry(0.96, 0.024, 16, 72);
    geometries.push(innerRingGeo);
    const innerRing = new THREE.Mesh(innerRingGeo, bronzeMaterial);
    innerRing.rotation.set(0.65, -0.32, 0.4);
    rootGroup.add(innerRing);

    // 6. Central Subtle Obsidian Prism + Inner Wire Core
    const prismGeo = new THREE.OctahedronGeometry(0.32, 0);
    geometries.push(prismGeo);
    const prism = new THREE.Mesh(prismGeo, corePrismMaterial);
    rootGroup.add(prism);

    const wireGeo = new THREE.OctahedronGeometry(0.5, 0);
    geometries.push(wireGeo);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xb99b69,
      wireframe: true,
      transparent: true,
      opacity: 0.3,
    });
    materials.push(wireMat);
    const prismWire = new THREE.Mesh(wireGeo, wireMat);
    rootGroup.add(prismWire);

    // 7. Subtle Orbital Gold Dust Particles
    const particleCount = isSoftwareGl ? 36 : isFinePointer ? 110 : 54;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.15 + Math.random() * 1.65;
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
      size: 0.036,
      transparent: true,
      opacity: 0.58,
      sizeAttenuation: true,
    });
    materials.push(particleMat);
    const dust = new THREE.Points(particleGeo, particleMat);
    rootGroup.add(dust);

    // Pointer tilt, click impulse & scroll reactivity
    let targetRotX = 0;
    let targetRotY = 0;
    let spinImpulse = 0;
    let scrollFactor = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetRotY = nx * 0.4;
      targetRotX = -ny * 0.25;
    };

    const onPointerDown = () => {
      if (!interactive) return;
      spinImpulse = Math.min(spinImpulse + 1.15, 2.2);
    };

    const onScroll = () => {
      scrollFactor = Math.min(window.scrollY / 900, 1.5);
    };

    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
    }
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      if (!container || !renderer) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let isVisible = true;
    let rafId = 0;
    let timerId = 0;
    const startMs = performance.now();
    let prevMs = startMs;

    const visObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    visObserver.observe(container);

    const animateStep = () => {
      if (disposed || !renderer) return;
      const nowMs = performance.now();
      if (!isVisible || document.hidden) {
        prevMs = nowMs;
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(animateStep);
        }, 250);
        return;
      }

      const delta = Math.min((nowMs - prevMs) / 1000, 0.08);
      const elapsed = (nowMs - startMs) / 1000;
      prevMs = nowMs;

      spinImpulse = THREE.MathUtils.damp(spinImpulse, 0, 2.8, delta);
      const extProgress = scrollProgressRef ? scrollProgressRef.current : 0;
      const boost = 1 + spinImpulse * 2.2 + extProgress * 0.85;

      outerRing.rotation.z += delta * 0.14 * boost;
      constellationNodes.rotation.z -= delta * 0.08 * boost;
      constellationNodes.rotation.y += delta * 0.06;
      midRing.rotation.y += delta * 0.22 * boost;
      midRing.rotation.x += delta * 0.08;
      innerRing.rotation.z -= delta * 0.3 * boost;
      innerRing.rotation.y -= delta * 0.14;
      prism.rotation.y += delta * 0.45 * boost;
      prism.rotation.x = Math.sin(elapsed * 0.7) * 0.25;
      prismWire.rotation.y -= delta * 0.25 * boost;
      dust.rotation.y += delta * 0.06;

      coreLight.intensity = 1.2 + Math.sin(elapsed * 1.8) * 0.35 + spinImpulse * 1.4 + extProgress * 0.6;
      _tmpVec.set(1, 1, 1).multiplyScalar(1 + spinImpulse * 0.04);
      prismWire.scale.copy(_tmpVec);

      const combinedScroll = scrollFactor + extProgress * 1.35;
      rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, targetRotX + combinedScroll * 0.28, 4, delta);
      rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, targetRotY + combinedScroll * 0.52, 4, delta);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(animateStep);
        }, 140);
      } else {
        rafId = requestAnimationFrame(animateStep);
      }
    };

    animateStep();

    return () => {
      disposed = true;
      visObserver.disconnect();
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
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
  }, [prefersReducedMotion, isFinePointer, interactive]);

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
