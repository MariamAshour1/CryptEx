'use client';

import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import { LoadingSpinner } from './LoadingSpinner';
import { AlgorithmIcon } from './AlgorithmIcon';

export type StatusType = 'idle' | 'success' | 'error' | 'computing';

export interface StatusIndicatorProps {
  status: StatusType;
  message: string;
  algorithm?: 'aes' | 'rsa' | 'sha256';
}

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  idle: null, // hidden
  success: {
    bg: 'rgba(0,255,195,0.08)',
    border: '#00FFC3',
    color: '#00FFC3',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M20 6L9 17L4 12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  error: {
    bg: 'rgba(214,69,80,0.1)',
    border: '#D64550',
    color: '#D64550',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M18 6L6 18M6 6l12 12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  computing: {
    bg: 'rgba(0,221,170,0.06)',
    border: '#0A8065',
    color: '#00DDAA',
    icon: null, // replaced by spinner
  },
} as const;

// ─── Component ────────────────────────────────────────────────────────────────

/** Animated status banner for cipher/hash operation results. */
export function StatusIndicator({ status, message, algorithm }: StatusIndicatorProps) {
  const isVisible = status !== 'idle';

  return (
    <AnimatePresence mode="wait">
      {isVisible && (
        <motion.div
          key={status}
          role={status === 'error' ? 'alert' : 'status'}
          aria-live={status === 'error' ? 'assertive' : 'polite'}
          aria-atomic="true"
          initial={{ opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.97 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className={clsx(
            'flex min-h-[44px] w-full items-center gap-3 rounded-xl border px-4 py-3',
            'font-mono text-sm font-semibold tracking-widest uppercase'
          )}
          style={{
            backgroundColor: STATUS_CONFIG[status]?.bg,
            borderColor: STATUS_CONFIG[status]?.border,
            color: STATUS_CONFIG[status]?.color,
            fontFamily: '"JetBrains Mono", monospace',
          }}
        >
          {/* Left icon / spinner */}
          <span className="shrink-0" aria-hidden="true">
            {status === 'computing' ? (
              <LoadingSpinner size={20} label="" color="#00DDAA" />
            ) : (
              <span style={{ color: STATUS_CONFIG[status]?.color }}>
                {STATUS_CONFIG[status]?.icon}
              </span>
            )}
          </span>

          {/* Message */}
          <span className="flex-1 leading-tight">{message}</span>

          {/* Optional algorithm badge on the right */}
          {algorithm && status !== 'computing' && (
            <span className="shrink-0">
              <AlgorithmIcon algorithm={algorithm} size={18} />
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
