import React from 'react'
import { motion } from 'framer-motion'
import { CryptexLogo } from '@/components/ui/CryptexLogo'

// ---------------------------------------------------------------------------
// Algorithm badge
// ---------------------------------------------------------------------------
interface AlgoBadgeProps {
  label: string
  delay?: number
}

const AlgoBadge: React.FC<AlgoBadgeProps> = ({ label, delay = 0 }) => (
  <motion.span
    initial={{ opacity: 0, scale: 0.85 }}
    whileInView={{ opacity: 1, scale: 1 }}
    viewport={{ once: true }}
    transition={{ duration: 0.4, delay, ease: 'easeOut' }}
    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-semibold tracking-widest"
    style={{
      fontFamily:      'JetBrains Mono, monospace',
      color:           '#00DDAA',
      backgroundColor: 'rgba(0,221,170,0.08)',
      border:          '1px solid rgba(0,221,170,0.3)',
      boxShadow:       '0 0 8px rgba(0,221,170,0.08)',
    }}
    aria-label={`Algorithm: ${label}`}
  >
    {label}
  </motion.span>
)

// ---------------------------------------------------------------------------
// Hex icon (matches Nav.tsx for brand consistency)
// ---------------------------------------------------------------------------
const HexIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="w-6 h-6"
  >
    <path
      d="M12 2L21.196 7V17L12 22L2.804 17V7L12 2Z"
      stroke="#00FFC3"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M12 7L16.598 9.75V15.25L12 18L7.402 15.25V9.75L12 7Z"
      fill="#00FFC3"
      fillOpacity="0.2"
      stroke="#00DDAA"
      strokeWidth="1"
      strokeLinejoin="round"
    />
  </svg>
)

// ---------------------------------------------------------------------------
// Thin decorative separator line
// ---------------------------------------------------------------------------
const Separator: React.FC = () => (
  <div
    className="w-16 h-px mx-auto my-4"
    style={{ backgroundColor: '#126B55' }}
    aria-hidden="true"
  />
)

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------
const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer
      className="bg-bg2 border-t border-border"
      role="contentinfo"
      aria-label="Site footer"
    >
      {/* Top glow line */}
      <div
        className="h-px w-full"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, #00DDAA 50%, transparent 100%)',
          opacity: 0.35,
        }}
        aria-hidden="true"
      />

      <div className="max-w-4xl mx-auto px-6 py-10 flex flex-col items-center gap-6 text-center">

        {/* Logo + tagline */}
        <motion.div
          className="flex flex-col items-center gap-3"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: 'rgba(0, 245, 160, 0.12)',
                border: '1.5px solid #00f5a0',
                boxShadow: '0 0 12px rgba(0, 245, 160, 0.25)',
              }}
            >
              <i className="fas fa-shield-halved text-[#00f5a0] text-base" aria-hidden="true" />
            </div>
            <span
              className="font-black tracking-tight text-2xl text-white leading-none"
              style={{ fontFamily: 'Orbitron, sans-serif' }}
            >
              Crypt<span className="text-[#00f5a0]">Ex</span>
            </span>
          </div>

          <p
            className="text-text2 text-xs tracking-widest uppercase font-mono"
            style={{ letterSpacing: '0.2em' }}
          >
            Explore the World of Cryptography
          </p>
        </motion.div>

        <Separator />

        {/* Algorithm badges */}
        <motion.div
          className="flex flex-wrap items-center justify-center gap-3"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          aria-label="Featured cryptographic algorithms"
        >
          <AlgoBadge label="AES"     delay={0.00} />
          <span className="text-border font-mono text-xs" aria-hidden="true">|</span>
          <AlgoBadge label="RSA"     delay={0.07} />
          <span className="text-border font-mono text-xs" aria-hidden="true">|</span>
          <AlgoBadge label="SHA-256" delay={0.14} />
        </motion.div>

        <Separator />

        {/* Copyright */}
        <motion.p
          className="text-text2 text-xs leading-relaxed"
          style={{ fontFamily: 'Sora, sans-serif' }}
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          &copy; {currentYear} CRYPTEX &mdash; Encrypt. Decrypt. Protect.
          <br />
          <span className="opacity-70 text-text2">
            Cryptography explorer featuring AES (128/192/256), RSA, and SHA-256.
          </span>
        </motion.p>

      </div>

      {/* Bottom fade */}
      <div
        className="h-1"
        style={{
          background: 'linear-gradient(180deg, rgba(18,107,85,0.15) 0%, transparent 100%)',
        }}
        aria-hidden="true"
      />
    </footer>
  )
}

export default Footer
