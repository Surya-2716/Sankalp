import React, { useEffect, useRef } from 'react';

interface ConfettiBurstProps {
  triggerKey: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
}

const COLORS = ['#6D4AFF', '#22C55E', '#F59E0B', '#EC4899', '#3B82F6', '#A78BFA', '#34D399'];

/**
 * Lightweight celebratory paper-confetti blast rendered on an overlay canvas
 * whenever the user completes a task.
 */
export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ triggerKey }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!triggerKey) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Launch dual paper-confetti blasts from lower-left and lower-right center
    const particles: Particle[] = [];
    const origins = [
      { x: width * 0.35, y: height * 0.62 },
      { x: width * 0.65, y: height * 0.62 },
    ];

    origins.forEach((origin, oIdx) => {
      for (let i = 0; i < 42; i++) {
        const angle =
          (oIdx === 0 ? -Math.PI * 0.42 : -Math.PI * 0.58) + (Math.random() - 0.5) * 1.1;
        const speed = 5 + Math.random() * 8.5;
        particles.push({
          x: origin.x + (Math.random() - 0.5) * 40,
          y: origin.y + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 5,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.25,
          alpha: 1,
        });
      }
    });

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);

      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.26; // gravity
        p.vx *= 0.99; // air drag
        p.rotation += p.vr;
        if (elapsed > 1100) {
          p.alpha = Math.max(0, p.alpha - 0.035);
        }
        if (p.alpha > 0.01 && p.y < height + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive && elapsed < 2400) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [triggerKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] w-full h-full"
    />
  );
};
