'use client';

import { motion } from 'framer-motion';
import clsx from 'clsx';

export interface LoadingSpinnerProps {
  /** If true, centers the spinner fixed over the full viewport */
  fullscreen?: boolean;
  /** Override label text shown beneath the spinner */
  label?: string;
  /** Override spinner color (defaults to neon #00FFC3) */
  color?: string;
  /** Size in px for the spinner ring (default 48) */
  size?: number;
}

export function LoadingSpinner({
  fullscreen = false,
  label = 'Loading...',
  color = '#00FFC3',
  size = 48,
}: LoadingSpinnerProps) {
  const thickness = Math.max(2, Math.round(size * 0.08));

  const spinner = (
    <div
      className="flex flex-col items-center justify-center gap-3"
      role="status"
      aria-label={label}
      aria-live="polite"
    >
      {/* Ring */}
      <div
        className="relative"
        style={{ width: size, height: size }}
      >
        {/* Track */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            border: `${thickness}px solid rgba(0,255,195,0.15)`,
          }}
        />
        {/* Spinning arc */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            border: `${thickness}px solid transparent`,
            borderTopColor: color,
            borderRightColor: color,
            boxShadow: `0 0 10px ${color}66, 0 0 20px ${color}33`,
          }}
          animate={{ rotate: 360 }}
          transition={{
            duration: 0.9,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      </div>

      {/* Label */}
      <motion.p
        className="font-mono text-xs tracking-widest uppercase"
        style={{ color, fontFamily: '"JetBrains Mono", monospace' }}
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        {label}
      </motion.p>
    </div>
  );

  if (fullscreen) {
    return (
      <div
        className={clsx(
          'fixed inset-0 z-50 flex items-center justify-center',
          'bg-bg/80 backdrop-blur-sm'
        )}
        style={{ backgroundColor: 'rgba(2,11,9,0.8)' }}
        aria-modal="true"
        role="dialog"
        aria-label="Loading"
      >
        {spinner}
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-center py-6">
      {spinner}
    </div>
  );
}
