import { useEffect, useRef } from 'react';
import { useMotionSettings } from './MotionProvider';
import { cn } from '../../lib/utils/cn';

interface AmbientParticlesCanvasProps {
  className?: string;
  density?: number;
  color?: string;
  connectLines?: boolean;
  interactive?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

export function AmbientParticlesCanvas({
  className,
  density = 36,
  color = '185, 155, 105',
  connectLines = true,
  interactive = true,
}: AmbientParticlesCanvasProps) {
  const { prefersReducedMotion, isFinePointer } = useMotionSettings();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    const pointer = { x: -9999, y: -9999, active: false };

    const particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, isFinePointer ? 2 : 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const targetCount = isFinePointer ? density : Math.min(density, 16);
    for (let i = 0; i < targetCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.08 - Math.random() * 0.2,
        radius: 0.9 + Math.random() * 1.4,
        alpha: 0.16 + Math.random() * 0.36,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive || !isFinePointer) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 && pointer.x <= width && pointer.y >= 0 && pointer.y <= height;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);

    window.addEventListener('resize', resize);
    if (interactive && isFinePointer) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('mouseleave', onPointerLeave);
    }

    let prev = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!isVisible || document.hidden) {
        prev = now;
        return;
      }
      const dt = Math.min((now - prev) / 16.67, 2.5);
      prev = now;

      ctx.clearRect(0, 0, width, height);
      const shouldConnect = connectLines && isFinePointer && width >= 640;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += 0.015 * dt;
        p.x += (p.vx + Math.sin(p.phase) * 0.08) * dt;
        p.y += p.vy * dt;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 15000 && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / 122) * 0.45 * dt;
            p.x += (dx / dist) * force;
            p.y += (dy / dist) * force;
          }
        }

        if (p.y < -10) p.y = height + 10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const twinkle = 0.72 + Math.sin(p.phase * 1.4) * 0.28;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${(p.alpha * twinkle).toFixed(3)})`;
        ctx.fill();

        if (shouldConnect) {
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 11000) {
              const lineAlpha = (1 - Math.sqrt(d2) / 105) * 0.14;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.strokeStyle = `rgba(${color}, ${lineAlpha.toFixed(3)})`;
              ctx.lineWidth = 0.6;
              ctx.stroke();
            }
          }
        }
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      if (interactive && isFinePointer) {
        window.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('mouseleave', onPointerLeave);
      }
    };
  }, [prefersReducedMotion, isFinePointer, density, color, connectLines, interactive]);

  if (prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}
