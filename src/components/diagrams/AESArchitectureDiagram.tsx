import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Key, Lock, Unlock, ArrowDown, ArrowRight, ArrowLeft } from 'lucide-react'

export function AESArchitectureDiagram() {
  const [keySize, setKeySize] = useState<128 | 192 | 256>(128)
  const [activeStep, setActiveStep] = useState<string | null>(null)

  const numRounds = keySize === 128 ? 10 : keySize === 192 ? 12 : 14
  const finalWordIndex = (numRounds + 1) * 4 - 1
  const penultWordStart = (numRounds - 1) * 4

  return (
    <div className="glass-card p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-neon font-display font-black text-xl">
              AES Encryption and Decryption Architecture
            </span>
          </div>
          <p className="text-text2 text-xs font-ui mt-1">
            Complete symmetric pipeline with Key Schedule expansion and inverse round mapping
          </p>
        </div>

        {/* Key Length Selector */}
        <div className="flex items-center gap-1.5 bg-bg2 p-1 rounded-xl border border-border">
          {([128, 192, 256] as const).map(size => (
            <button
              key={size}
              onClick={() => setKeySize(size)}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                keySize === size
                  ? 'bg-neon text-bg shadow-[0_0_12px_rgba(0,255,195,0.4)]'
                  : 'text-text2 hover:text-text'
              }`}
            >
              AES-{size} ({size === 128 ? 10 : size === 192 ? 12 : 14} R)
            </button>
          ))}
        </div>
      </div>

      {/* Main Architecture Diagram Container */}
      <div className="relative overflow-x-auto py-4">
        <div className="min-w-[760px] grid grid-cols-[1fr,240px,1fr] gap-4 items-start">

          {/* ═══════════ LEFT COLUMN: ENCRYPTION ═══════════ */}
          <div className="space-y-4">
            <div className="text-center pb-2 border-b border-accent/40">
              <span className="font-display font-black text-sm text-neon flex items-center justify-center gap-1.5 uppercase">
                <Lock size={15} /> Encryption Pipeline
              </span>
              <span className="font-mono text-[11px] text-text2 block mt-0.5">Plaintext (16 bytes)</span>
            </div>

            {/* Input Block */}
            <div className="p-2.5 rounded-lg bg-bg border border-neon/50 text-center font-mono text-xs text-neon font-bold shadow-[0_0_10px_rgba(0,255,195,0.15)]">
              Plaintext Block (128 bits)
            </div>

            <div className="flex justify-center text-text2">
              <ArrowDown size={16} />
            </div>

            {/* Initial Add Round Key */}
            <div
              onMouseEnter={() => setActiveStep('enc-pre')}
              onMouseLeave={() => setActiveStep(null)}
              className="p-2.5 rounded-lg bg-card border border-border text-center font-mono text-xs text-text transition-all hover:border-neon"
            >
              AddRoundKey
              <span className="text-[10px] text-accent block font-normal">XOR with w[0, 3]</span>
            </div>

            <div className="flex justify-center text-text2">
              <ArrowDown size={16} />
            </div>

            {/* Round 1 Box */}
            <div className="rounded-xl border border-border/80 bg-bg2/80 p-3 relative space-y-2">
              <div className="absolute -left-2 top-3 -rotate-90 origin-left text-[10px] font-mono font-bold text-accent uppercase tracking-wider">
                Round 1
              </div>
              <div className="pl-4 space-y-1.5">
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Substitute Bytes (SubBytes)
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Shift Rows (ShiftRows)
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Mix Columns (MixColumns)
                </div>
                <div className="p-1.5 rounded bg-accent/10 text-center font-mono text-xs text-accent border border-accent/40 font-bold">
                  AddRoundKey (w[4, 7])
                </div>
              </div>
            </div>

            {/* Vertical continuation dots */}
            <div className="py-2 flex flex-col items-center justify-center gap-1 text-neon/70">
              <span className="w-1.5 h-1.5 rounded-full bg-neon"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-neon"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-neon"></span>
              <span className="text-[11px] font-mono text-text2 font-semibold">
                Rounds 2 through {numRounds - 1}
              </span>
            </div>

            {/* Round 9 (or penult) */}
            <div className="rounded-xl border border-border/80 bg-bg2/80 p-3 relative space-y-2">
              <div className="absolute -left-2 top-3 -rotate-90 origin-left text-[10px] font-mono font-bold text-accent uppercase tracking-wider">
                Round {numRounds - 1}
              </div>
              <div className="pl-4 space-y-1.5">
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Substitute Bytes
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Shift Rows
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Mix Columns
                </div>
                <div className="p-1.5 rounded bg-accent/10 text-center font-mono text-xs text-accent border border-accent/40 font-bold">
                  AddRoundKey (w[{penultWordStart}, {penultWordStart + 3}])
                </div>
              </div>
            </div>

            {/* Round 10 (Final Round - NO MixColumns) */}
            <div className="rounded-xl border border-neon/50 bg-bg2/80 p-3 relative space-y-2">
              <div className="absolute -left-2 top-3 -rotate-90 origin-left text-[10px] font-mono font-bold text-neon uppercase tracking-wider">
                Round {numRounds}
              </div>
              <div className="pl-4 space-y-1.5">
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Substitute Bytes
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Shift Rows
                </div>
                <div className="p-1.5 rounded border border-dashed border-failure/40 text-center font-mono text-[10px] text-text2 line-through">
                  Mix Columns (Skipped in Final Round)
                </div>
                <div className="p-1.5 rounded bg-neon/15 text-center font-mono text-xs text-neon border border-neon/40 font-bold">
                  AddRoundKey (w[{finalWordIndex - 3}, {finalWordIndex}])
                </div>
              </div>
            </div>

            <div className="flex justify-center text-neon">
              <ArrowDown size={16} />
            </div>

            {/* Output Block */}
            <div className="p-2.5 rounded-lg bg-bg border border-neon text-center font-mono text-xs text-neon font-bold shadow-[0_0_12px_rgba(0,255,195,0.2)]">
              Ciphertext Block (128 bits)
            </div>
          </div>

          {/* ═══════════ CENTER COLUMN: KEY SCHEDULE ═══════════ */}
          <div className="space-y-4 pt-10">
            {/* Cipher Key Header */}
            <div className="p-3 rounded-xl bg-card border border-accent/60 text-center font-mono space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-accent text-xs font-bold uppercase">
                <Key size={14} /> Cipher Key
              </div>
              <div className="text-[11px] text-text">
                {keySize / 8} Bytes ({keySize} bits)
              </div>
            </div>

            {/* Key Expansion Block */}
            <div className="p-3 rounded-xl bg-bg2 border border-neon text-center font-mono space-y-1 shadow-[0_0_15px_rgba(0,255,195,0.15)]">
              <span className="text-neon text-xs font-bold uppercase block">
                Expand Key
              </span>
              <span className="text-[10px] text-text2 block">
                Generates {numRounds + 1} 128-bit Round Keys
              </span>
            </div>

            {/* Connecting lines & words */}
            <div className="space-y-16 py-6 text-center font-mono text-[11px]">
              {/* w[0, 3] */}
              <div className="relative flex items-center justify-center">
                <div className="px-2.5 py-1 rounded bg-bg border border-border text-accent font-bold">
                  w[0, 3]
                </div>
                <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full w-6 border-t border-accent flex items-center justify-start">
                  <ArrowLeft size={10} className="text-accent" />
                </div>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-6 border-t border-accent flex items-center justify-end">
                  <ArrowRight size={10} className="text-accent" />
                </div>
              </div>

              {/* w[4, 7] */}
              <div className="relative flex items-center justify-center">
                <div className="px-2.5 py-1 rounded bg-bg border border-border text-accent font-bold">
                  w[4, 7]
                </div>
                <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full w-6 border-t border-accent flex items-center justify-start">
                  <ArrowLeft size={10} className="text-accent" />
                </div>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-6 border-t border-accent flex items-center justify-end">
                  <ArrowRight size={10} className="text-accent" />
                </div>
              </div>

              {/* Middle schedule gap */}
              <div className="text-binary text-xs">⋮</div>

              {/* Penult Key */}
              <div className="relative flex items-center justify-center">
                <div className="px-2.5 py-1 rounded bg-bg border border-border text-accent font-bold">
                  w[{penultWordStart}, {penultWordStart + 3}]
                </div>
                <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full w-6 border-t border-accent flex items-center justify-start">
                  <ArrowLeft size={10} className="text-accent" />
                </div>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-6 border-t border-accent flex items-center justify-end">
                  <ArrowRight size={10} className="text-accent" />
                </div>
              </div>

              {/* Final Key */}
              <div className="relative flex items-center justify-center">
                <div className="px-2.5 py-1 rounded bg-bg border border-neon text-neon font-bold shadow-[0_0_10px_rgba(0,255,195,0.2)]">
                  w[{finalWordIndex - 3}, {finalWordIndex}]
                </div>
                <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full w-6 border-t border-neon flex items-center justify-start">
                  <ArrowLeft size={10} className="text-neon" />
                </div>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full w-6 border-t border-neon flex items-center justify-end">
                  <ArrowRight size={10} className="text-neon" />
                </div>
              </div>
            </div>
          </div>

          {/* ═══════════ RIGHT COLUMN: DECRYPTION ═══════════ */}
          <div className="space-y-4">
            <div className="text-center pb-2 border-b border-accent/40">
              <span className="font-display font-black text-sm text-neon flex items-center justify-center gap-1.5 uppercase">
                <Unlock size={15} /> Decryption Pipeline
              </span>
              <span className="font-mono text-[11px] text-text2 block mt-0.5">Ciphertext (16 bytes)</span>
            </div>

            {/* Input Block */}
            <div className="p-2.5 rounded-lg bg-bg border border-neon/50 text-center font-mono text-xs text-neon font-bold shadow-[0_0_10px_rgba(0,255,195,0.15)]">
              Ciphertext Block (128 bits)
            </div>

            <div className="flex justify-center text-text2">
              <ArrowDown size={16} />
            </div>

            {/* Initial Add Round Key (with final key) */}
            <div className="p-2.5 rounded-lg bg-card border border-border text-center font-mono text-xs text-text transition-all hover:border-neon">
              AddRoundKey
              <span className="text-[10px] text-accent block font-normal">
                XOR with w[{finalWordIndex - 3}, {finalWordIndex}]
              </span>
            </div>

            <div className="flex justify-center text-text2">
              <ArrowDown size={16} />
            </div>

            {/* Decryption Round 10 (or first inverse round) */}
            <div className="rounded-xl border border-border/80 bg-bg2/80 p-3 relative space-y-2">
              <div className="absolute -left-2 top-3 -rotate-90 origin-left text-[10px] font-mono font-bold text-accent uppercase tracking-wider">
                Round {numRounds}
              </div>
              <div className="pl-4 space-y-1.5">
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Inverse Shift Rows (InvShiftRows)
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Inverse Substitute Bytes (InvSubBytes)
                </div>
                <div className="p-1.5 rounded bg-accent/10 text-center font-mono text-xs text-accent border border-accent/40 font-bold">
                  AddRoundKey (w[{penultWordStart}, {penultWordStart + 3}])
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Inverse Mix Columns (InvMixColumns)
                </div>
              </div>
            </div>

            {/* Vertical continuation dots */}
            <div className="py-2 flex flex-col items-center justify-center gap-1 text-neon/70">
              <span className="w-1.5 h-1.5 rounded-full bg-neon"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-neon"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-neon"></span>
              <span className="text-[11px] font-mono text-text2 font-semibold">
                Inverse Rounds {numRounds - 1} down to 2
              </span>
            </div>

            {/* Round 1 (Final round before end) */}
            <div className="rounded-xl border border-border/80 bg-bg2/80 p-3 relative space-y-2">
              <div className="absolute -left-2 top-3 -rotate-90 origin-left text-[10px] font-mono font-bold text-accent uppercase tracking-wider">
                Round 1
              </div>
              <div className="pl-4 space-y-1.5">
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Inverse Shift Rows
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Inverse Substitute Bytes
                </div>
                <div className="p-1.5 rounded bg-accent/10 text-center font-mono text-xs text-accent border border-accent/40 font-bold">
                  AddRoundKey (w[4, 7])
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Inverse Mix Columns
                </div>
              </div>
            </div>

            {/* Pre-Round Final Decryption (No InvMixColumns) */}
            <div className="rounded-xl border border-neon/50 bg-bg2/80 p-3 relative space-y-2">
              <div className="pl-4 space-y-1.5">
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Inverse Shift Rows
                </div>
                <div className="p-1.5 rounded bg-card text-center font-mono text-xs text-text border border-border/50">
                  Inverse Substitute Bytes
                </div>
                <div className="p-1.5 rounded bg-neon/15 text-center font-mono text-xs text-neon border border-neon/40 font-bold">
                  AddRoundKey (w[0, 3])
                </div>
              </div>
            </div>

            <div className="flex justify-center text-neon">
              <ArrowDown size={16} />
            </div>

            {/* Recovered Output */}
            <div className="p-2.5 rounded-lg bg-bg border border-neon text-center font-mono text-xs text-neon font-bold shadow-[0_0_12px_rgba(0,255,195,0.2)]">
              Recovered Plaintext (128 bits)
            </div>
          </div>

        </div>
      </div>

      <div className="p-3 rounded-lg bg-bg border border-border font-mono text-xs text-text2 flex items-center justify-between">
        <span>Structure Source: FIPS-197 AES Specification & Neso Academy Architecture Reference</span>
        <span className="text-neon font-bold">128-bit State / 4×4 Matrix</span>
      </div>
    </div>
  )
}
