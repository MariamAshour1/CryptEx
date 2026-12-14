'use client';

import { useEffect, useRef } from 'react';

/** Falling binary digits canvas background for CRYPTEX hero section. */
export function BinaryRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Respect prefers-reduced-motion
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    const FONT_SIZE = 14;
    const BINARY_COLOR = '#07523F';
    const LEAD_COLOR = '#00FFC3';
    const FONT = `${FONT_SIZE}px "JetBrains Mono", monospace`;

    // Column state
    let columns = 0;
    // drops[i] = current y position (in rows) for column i
    let drops: number[] = [];
    // speeds[i] = pixels per frame for column i
    let speeds: number[] = [];

    function resize() {
      canvas!.width = window.innerWidth;
      canvas!.height = window.innerHeight;
      columns = Math.floor(canvas!.width / FONT_SIZE);

      // Reinitialize drops & speeds only for new columns
      const prev = drops.length;
      drops = Array.from({ length: columns }, (_, i) =>
        i < prev ? drops[i] : Math.random() * (-canvas!.height / FONT_SIZE)
      );
      speeds = Array.from({ length: columns }, (_, i) =>
        i < prev ? speeds[i] : 3 + Math.random() * 12
      );
    }

    resize();

    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    function draw() {
      const h = canvas!.height;
      const w = canvas!.width;

      // Fade trail
      ctx!.fillStyle = 'rgba(2, 11, 9, 0.18)'; // bg #020B09 at low alpha
      ctx!.fillRect(0, 0, w, h);

      ctx!.font = FONT;

      for (let i = 0; i < columns; i++) {
        const y = Math.floor(drops[i]) * FONT_SIZE;
        const char = Math.random() > 0.5 ? '1' : '0';

        // Leading character — bright neon
        ctx!.fillStyle = LEAD_COLOR;
        ctx!.fillText(char, i * FONT_SIZE, y);

        // Ghost character one row behind — dim binary green
        const prevY = (Math.floor(drops[i]) - 1) * FONT_SIZE;
        ctx!.fillStyle = BINARY_COLOR;
        ctx!.fillText(Math.random() > 0.5 ? '1' : '0', i * FONT_SIZE, prevY);

        // Advance drop by speed (in pixels) then convert back to rows
        drops[i] += speeds[i] / FONT_SIZE;

        // Reset when off-screen — randomise start to avoid synchronized columns
        if (drops[i] * FONT_SIZE > h + FONT_SIZE * 10) {
          drops[i] = -Math.random() * (h / FONT_SIZE);
          speeds[i] = 3 + Math.random() * 12;
        }
      }
    }

    let running = true;

    function loop() {
      if (!running) return;
      draw();
      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);

    // Pause when tab is hidden to save resources
    const handleVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(rafRef.current);
      } else {
        running = true;
        rafRef.current = requestAnimationFrame(loop);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      style={{ display: 'block' }}
    />
  );
}
