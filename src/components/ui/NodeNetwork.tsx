'use client';

import { useEffect, useRef } from 'react';

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

/** Animated connected-node network overlay canvas for CRYPTEX hero. */
export function NodeNetwork() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    const NODE_COUNT = 30;
    const CONNECTION_DIST = 150;
    const NODE_COLOR = '#126B55';
    const LINE_MAX_OPACITY = 0.3;
    const NODE_RADIUS = 2.5;
    const MAX_SPEED = 0.6;

    let nodes: Node[] = [];
    let width = 0;
    let height = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = width;
      canvas!.height = height;
    }

    function createNodes() {
      nodes = Array.from({ length: NODE_COUNT }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * MAX_SPEED * 2,
        vy: (Math.random() - 0.5) * MAX_SPEED * 2,
        radius: NODE_RADIUS,
      }));
    }

    resize();
    createNodes();

    const onResize = () => {
      resize();
      // Clamp existing nodes into new bounds rather than recreating
      nodes.forEach((n) => {
        n.x = Math.min(n.x, width);
        n.y = Math.min(n.y, height);
      });
    };
    window.addEventListener('resize', onResize);

    function update() {
      nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;

        // Bounce off edges with a small padding
        if (n.x <= n.radius || n.x >= width - n.radius) {
          n.vx *= -1;
          n.x = Math.max(n.radius, Math.min(n.x, width - n.radius));
        }
        if (n.y <= n.radius || n.y >= height - n.radius) {
          n.vy *= -1;
          n.y = Math.max(n.radius, Math.min(n.y, height - n.radius));
        }
      });
    }

    function draw() {
      ctx!.clearRect(0, 0, width, height);

      // Draw connections
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < CONNECTION_DIST) {
            const opacity = LINE_MAX_OPACITY * (1 - dist / CONNECTION_DIST);
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.strokeStyle = `rgba(18, 107, 85, ${opacity.toFixed(3)})`;
            ctx!.lineWidth = 1;
            ctx!.stroke();
          }
        }
      }

      // Draw nodes
      nodes.forEach((n) => {
        ctx!.beginPath();
        ctx!.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx!.fillStyle = NODE_COLOR;
        ctx!.fill();
      });
    }

    let running = true;

    function loop() {
      if (!running) return;
      update();
      draw();
      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);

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
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
      style={{ display: 'block' }}
    />
  );
}
