'use client';

import { motion } from 'framer-motion';
import clsx from 'clsx';

export interface AlgorithmIconProps {
  algorithm: 'aes' | 'rsa' | 'sha256';
  size?: number;
  className?: string;
  glow?: boolean;
}

// ─── Individual SVG paths ─────────────────────────────────────────────────────

function AesIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="AES Shield icon"
    >
      {/* Shield outline */}
      <path
        d="M12 2L4 6V12C4 16.418 7.582 20.472 12 22C16.418 20.472 20 16.418 20 12V6L12 2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Inner shield fill */}
      <path
        d="M12 4.236L6 7.472V12C6 15.314 8.686 18.472 12 19.9C15.314 18.472 18 15.314 18 12V7.472L12 4.236Z"
        fill="currentColor"
        fillOpacity="0.12"
      />
      {/* Checkmark */}
      <path
        d="M9 12L11 14L15 10"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RsaIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="RSA Key icon"
    >
      {/* Key bow (circle) */}
      <circle
        cx="8.5"
        cy="10.5"
        r="4"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      {/* Key bow inner */}
      <circle cx="8.5" cy="10.5" r="1.75" fill="currentColor" fillOpacity="0.3" />
      {/* Key shaft */}
      <line
        x1="11.9"
        y1="12.5"
        x2="20"
        y2="12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Key teeth */}
      <line
        x1="17"
        y1="12.5"
        x2="17"
        y2="14.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="14.5"
        y1="12.5"
        x2="14.5"
        y2="15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Sha256Icon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="SHA-256 Hash icon"
    >
      {/* # symbol — two horizontal bars */}
      <line
        x1="4"
        y1="8.5"
        x2="20"
        y2="8.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="4"
        y1="15.5"
        x2="20"
        y2="15.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* # symbol — two vertical bars */}
      <line
        x1="9"
        y1="4"
        x2="7"
        y2="20"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="17"
        y1="4"
        x2="15"
        y2="20"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Technical corner accents */}
      <rect
        x="9.25"
        y="9.25"
        width="5.5"
        height="5.5"
        stroke="currentColor"
        strokeWidth="0.75"
        fill="currentColor"
        fillOpacity="0.08"
        strokeOpacity="0.6"
      />
    </svg>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

const GLOW_FILTER =
  'drop-shadow(0 0 6px #00FFC3) drop-shadow(0 0 14px rgba(0,255,195,0.5))';

export function AlgorithmIcon({
  algorithm,
  size = 24,
  className,
  glow = false,
}: AlgorithmIconProps) {
  const icon =
    algorithm === 'aes' ? (
      <AesIcon size={size} />
    ) : algorithm === 'rsa' ? (
      <RsaIcon size={size} />
    ) : (
      <Sha256Icon size={size} />
    );

  const motionProps = glow
    ? {
        animate: {
          scale: [1, 1.08, 1],
          rotate: algorithm === 'rsa' ? [0, 8, -8, 0] : [0, 0, 0, 0],
          filter: [
            'drop-shadow(0 0 4px #00FFC3)',
            'drop-shadow(0 0 12px rgba(0,255,195,0.8))',
            'drop-shadow(0 0 4px #00FFC3)',
          ],
        },
        transition: {
          duration: 2.4,
          repeat: Infinity,
          ease: 'easeInOut' as const,
        },
      }
    : {};

  return (
    <motion.span
      role="img"
      aria-label={`${algorithm.toUpperCase()} algorithm icon`}
      className={clsx('inline-flex items-center justify-center text-neon', className)}
      style={{
        color: '#00FFC3',
        filter: glow && !motionProps.animate ? GLOW_FILTER : undefined,
        willChange: glow ? 'filter, transform' : undefined,
      }}
      {...motionProps}
    >
      {icon}
    </motion.span>
  );
}
