'use client';

import { motion } from 'framer-motion';
import clsx from 'clsx';
import { AlgorithmIcon } from './AlgorithmIcon';

export interface AlgoBadgeProps {
  algorithm: 'aes' | 'rsa' | 'sha256';
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}

const LABELS: Record<AlgoBadgeProps['algorithm'], string> = {
  aes: 'AES',
  rsa: 'RSA',
  sha256: 'SHA-256',
};

const SIZE_CONFIG = {
  sm: { icon: 14, text: 'text-[10px]', px: 'px-2.5 py-1', gap: 'gap-1.5' },
  md: { icon: 18, text: 'text-xs', px: 'px-3.5 py-1.5', gap: 'gap-2' },
  lg: { icon: 22, text: 'text-sm', px: 'px-4 py-2', gap: 'gap-2.5' },
} as const;

/** Neon-bordered pill badge showing an algorithm icon and label. */
export function AlgoBadge({
  algorithm,
  size = 'md',
  animated = false,
  className,
}: AlgoBadgeProps) {
  const { icon, text, px, gap } = SIZE_CONFIG[size];

  const badge = (
    <span
      className={clsx(
        'inline-flex items-center rounded-full border font-mono font-semibold uppercase tracking-widest',
        'transition-colors duration-200',
        px,
        gap,
        text,
        className
      )}
      style={{
        borderColor: '#00FFC3',
        color: '#00FFC3',
        backgroundColor: 'rgba(0,255,195,0.1)',
        fontFamily: '"JetBrains Mono", monospace',
      }}
      aria-label={`${LABELS[algorithm]} algorithm`}
    >
      <AlgorithmIcon algorithm={algorithm} size={icon} />
      {LABELS[algorithm]}
    </span>
  );

  if (!animated) return badge;

  return (
    <motion.span
      className="inline-flex"
      animate={{
        boxShadow: [
          '0 0 0px rgba(0,255,195,0)',
          '0 0 8px rgba(0,255,195,0.6)',
          '0 0 0px rgba(0,255,195,0)',
        ],
      }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      style={{ borderRadius: 9999 }}
    >
      {badge}
    </motion.span>
  );
}
