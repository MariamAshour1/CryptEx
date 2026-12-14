import React from 'react'

interface LogoProps {
  size?: number
  className?: string
  glow?: boolean
}

export function CryptexLogo({ size = 32, className = '', glow = true }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{
        filter: glow ? 'drop-shadow(0 0 8px rgba(0,255,195,0.65))' : 'none',
      }}
    >
      <defs>
        <linearGradient id="cryptex-neon-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00FFC3" />
          <stop offset="50%" stopColor="#00DDAA" />
          <stop offset="100%" stopColor="#0A8065" />
        </linearGradient>
        <radialGradient id="cryptex-glow-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#00FFC3" stopOpacity="0.8" />
          <stop offset="70%" stopColor="#00DDAA" stopOpacity="0.2" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>

      {/* Outer Cryptex Hexagonal Vault Seal */}
      <polygon
        points="24,2 43,13 43,35 24,46 5,35 5,13"
        stroke="url(#cryptex-neon-grad)"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="#061B16"
      />

      {/* Intermediate Cipher Tumbler Ring with Notches */}
      <circle
        cx="24"
        cy="24"
        r="14"
        stroke="#00DDAA"
        strokeWidth="1.5"
        strokeDasharray="4 2"
        fill="#09251E"
      />

      {/* Rotating Dial Notches (Tick marks) */}
      <line x1="24" y1="5" x2="24" y2="9" stroke="#00FFC3" strokeWidth="2" />
      <line x1="24" y1="39" x2="24" y2="43" stroke="#00FFC3" strokeWidth="2" />
      <line x1="7" y1="24" x2="11" y2="24" stroke="#00FFC3" strokeWidth="2" />
      <line x1="37" y1="24" x2="41" y2="24" stroke="#00FFC3" strokeWidth="2" />
      <line x1="12" y1="12" x2="15" y2="15" stroke="#00DDAA" strokeWidth="1.5" />
      <line x1="33" y1="33" x2="36" y2="36" stroke="#00DDAA" strokeWidth="1.5" />
      <line x1="36" y1="12" x2="33" y2="15" stroke="#00DDAA" strokeWidth="1.5" />
      <line x1="15" y1="33" x2="12" y2="36" stroke="#00DDAA" strokeWidth="1.5" />

      {/* Internal Cryptographic Core Shield */}
      <path
        d="M24 14L32 18V26C32 30.5 28.5 33.5 24 35C19.5 33.5 16 30.5 16 26V18L24 14Z"
        fill="url(#cryptex-glow-core)"
        stroke="#00FFC3"
        strokeWidth="1.5"
      />

      {/* Keyhole / Cryptex Central Cylinder Aperture */}
      <circle cx="24" cy="22" r="2.5" fill="#020B09" stroke="#00FFC3" strokeWidth="1" />
      <polygon points="23,23 25,23 26,29 22,29" fill="#020B09" />
    </svg>
  )
}
