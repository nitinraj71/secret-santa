'use client';

import { useEffect, useRef } from 'react';
import { useFestive, type SnowDensity, type ThemeName } from '@/components/FestiveProvider';

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  phase: number;
  opacity: number;
  tint: 0 | 1;
}

const DESKTOP_CAPS: Record<SnowDensity, number> = {
  low: 40,
  medium: 90,
  high: 160,
};

function getTargetCount(density: SnowDensity, width: number): number {
  const cap = DESKTOP_CAPS[density] ?? 40;
  return width < 640 ? Math.floor(cap / 2) : cap;
}

function createFlake(width: number, height: number, randomY = true): Flake {
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -10,
    radius: 1.2 + Math.random() * 2.6,
    speedY: 0.45 + Math.random() * 1.15,
    driftX: (Math.random() - 0.5) * 0.45,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.35 + Math.random() * 0.5,
    tint: Math.random() < 0.5 ? 0 : 1,
  };
}

export function Snowfall() {
  const { effectivePrefs } = useFestive();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flakesRef = useRef<Flake[]>([]);
  const themeRef = useRef<ThemeName>(effectivePrefs.theme);
  const densityRef = useRef<SnowDensity>(effectivePrefs.snowDensity);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    themeRef.current = effectivePrefs.theme;
  }, [effectivePrefs.theme]);

  useEffect(() => {
    densityRef.current = effectivePrefs.snowDensity;
    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) return;
    const target = getTargetCount(effectivePrefs.snowDensity, width);
    const current = flakesRef.current;
    if (current.length < target) {
      while (current.length < target) {
        current.push(createFlake(width, height, true));
      }
    } else if (current.length > target) {
      current.length = target;
    }
  }, [effectivePrefs.snowDensity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let tick = 0;

    function syncSize() {
      if (!canvas || !ctx) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = getTargetCount(densityRef.current, width);
      const current = flakesRef.current;
      if (current.length < target) {
        while (current.length < target) {
          current.push(createFlake(width, height, true));
        }
      } else if (current.length > target) {
        current.length = target;
      }
    }

    function drawFrame() {
      if (!ctx) return;
      const { width, height } = sizeRef.current;
      ctx.clearRect(0, 0, width, height);
      tick += 0.015;

      const isWhiteTheme = themeRef.current === 'white';
      const flakes = flakesRef.current;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY;
        f.x += f.driftX + Math.sin(tick + f.phase) * 0.25;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        else if (f.x < -10) f.x = width + 10;

        if (isWhiteTheme) {
          ctx.fillStyle =
            f.tint === 0
              ? `rgba(148, 163, 184, ${f.opacity})`
              : `rgba(203, 213, 225, ${Math.min(1, f.opacity + 0.1)})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    }

    function startLoop() {
      if (rafId !== null) return;
      if (document.visibilityState === 'hidden') return;
      rafId = window.requestAnimationFrame(drawFrame);
    }

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function handleVisibility() {
      if (document.visibilityState === 'hidden') {
        stopLoop();
      } else {
        startLoop();
      }
    }

    syncSize();
    startLoop();

    window.addEventListener('resize', syncSize);
    window.addEventListener('orientationchange', syncSize);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stopLoop();
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('orientationchange', syncSize);
      document.removeEventListener('visibilitychange', handleVisibility);
      flakesRef.current = [];
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-full w-full"
    />
  );
}
