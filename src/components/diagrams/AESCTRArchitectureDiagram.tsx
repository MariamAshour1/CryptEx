import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Key, Lock, Unlock, ArrowDown, ArrowRight } from 'lucide-react'

export function AESCTRArchitectureDiagram() {
  const [keySize, setKeySize] = useState<128 | 192 | 256>(128)
  const [processView, setProcessView] = useState<'encrypt' | 'decrypt'>('encrypt')

  const numRounds = keySize === 128 ? 10 : keySize === 192 ? 12 : 14
  const isEnc = processView === 'encrypt'

  const columns: Array<{ id: string; counterLabel: string; ksSub: string; inLabel: string; outLabel: string }> = [
    { id: '1', counterLabel: 'Counter 1', ksSub: '₁', inLabel: isEnc ? 'P₁' : 'C₁', outLabel: isEnc ? 'C₁' : 'P₁' },
    { id: '2', counterLabel: 'Counter 2', ksSub: '₂', inLabel: isEnc ? 'P₂' : 'C₂', outLabel: isEnc ? 'C₂' : 'P₂' },
    { id: 'N', counterLabel: 'Counter N', ksSub: 'ₙ', inLabel: isEnc ? 'Pₙ' : 'Cₙ', outLabel: isEnc ? 'Cₙ' : 'Pₙ' },
  ]

  return (
    <div className="glass-card p-6 md:p-8 space-y-6">
      {/* Header matching AESArchitectureDiagram */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div>
          <span className="text-neon font-display font-black text-xl block">
            Counter Mode (CTR) — {isEnc ? 'Encryption Process' : 'Decryption Process'}
          </span>
          <p className="text-text2 text-xs font-ui mt-1">
            Parallel keystream pipeline: encrypting Counter blocks with K and XORing without padding or inverse AES
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Process Switch (Encryption vs Decryption) */}
          <div className="flex items-center gap-1 bg-bg2 p-1 rounded-xl border border-border">
            <button
              onClick={() => setProcessView('encrypt')}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold flex items-center gap-1.5 transition-all ${
                isEnc
                  ? 'bg-neon text-bg shadow-[0_0_12px_rgba(0,255,195,0.4)]'
                  : 'text-text2 hover:text-text'
              }`}
            >
              <Lock size={12} /> Encrypt
            </button>
            <button
              onClick={() => setProcessView('decrypt')}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold flex items-center gap-1.5 transition-all ${
                !isEnc
                  ? 'bg-neon text-bg shadow-[0_0_12px_rgba(0,255,195,0.4)]'
                  : 'text-text2 hover:text-text'
              }`}
            >
              <Unlock size={12} /> Decrypt
            </button>
          </div>

          {/* Key Length Selector */}
          <div className="flex items-center gap-1 bg-bg2 p-1 rounded-xl border border-border">
            {([128, 192, 256] as const).map(size => (
              <button
                key={size}
                onClick={() => setKeySize(size)}
                className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold transition-all ${
                  keySize === size
                    ? 'bg-accent text-bg shadow-[0_0_10px_rgba(0,221,170,0.35)]'
                    : 'text-text2 hover:text-text'
                }`}
              >
                AES-{size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Reference-Matched CTR Parallel Architecture Diagram (Collinear Axes) */}
      <div className="overflow-x-auto py-2">
        <div className="min-w-[700px]">
          <div className="relative">
            {/* Dashed Keystream Stage Frame enclosing Counter + Encrypt across all columns */}
            <div
              className="rounded-2xl border-2 border-dashed border-[#f59e0b]/75 bg-[#020B09]/70 px-4 pt-6 pb-5"
              style={{ marginBottom: '-1px' }}
            >
              <span className="absolute -top-3 left-5 px-2.5 py-0.5 rounded bg-[#020B09] border border-[#f59e0b]/60 font-mono text-[10px] font-bold text-[#f59e0b] uppercase tracking-wider">
                Parallel AES-{keySize} Forward Keystream Stage ({numRounds} Rounds — Same for Encrypt &amp; Decrypt)
              </span>

              <div className="grid grid-cols-[1fr,1fr,auto,1fr] gap-3 items-start">
                {columns.map((col, idx) => (
                  <React.Fragment key={col.id}>
                    {idx === 2 && (
                      <div className="flex items-center justify-center self-center px-2 font-mono text-2xl font-black text-neon tracking-widest">
                        ···
                      </div>
                    )}

                    {/* Strictly aligned 2-track grid: [64px Left Key Feed | 132px Vertical Cipher Axis] */}
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: idx * 0.06 }}
                      className="grid grid-cols-[64px,132px] gap-x-1.5 gap-y-2 items-center justify-center mx-auto"
                    >
                      {/* Row 1: Counter i */}
                      <div />
                      <div className="py-2 px-2.5 rounded-lg bg-[#061B16] border-2 border-[#38BDF8]/80 text-center font-mono text-xs font-bold text-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.18)]">
                        {col.counterLabel}
                        <span className="block text-[9px] text-text2 font-normal mt-0.5">
                          Nonce || Ctr {col.id}
                        </span>
                      </div>

                      {/* Row 2: Down Arrow */}
                      <div />
                      <div className="flex justify-center text-[#38BDF8]">
                        <ArrowDown size={15} />
                      </div>

                      {/* Row 3: K -> Encrypt */}
                      <div className="flex items-center justify-end gap-1 font-mono text-xs font-bold text-[#c084fc]">
                        <Key size={11} />
                        <span>K</span>
                        <ArrowRight size={14} className="text-neon shrink-0" />
                      </div>
                      <div className="py-2.5 px-2.5 rounded-lg bg-[#1a1308] border-2 border-[#f59e0b] text-center font-mono text-xs font-black text-[#f59e0b] shadow-[0_0_14px_rgba(245,158,11,0.25)]">
                        Encrypt
                        <span className="block text-[9px] font-normal text-text2 mt-0.5">
                          AES-{keySize} ({numRounds}R)
                        </span>
                      </div>
                    </motion.div>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Lower XOR Stream Stage (aligned vertically under each Encrypt block!) */}
            <div className="px-4 pt-3 pb-1">
              <div className="grid grid-cols-[1fr,1fr,auto,1fr] gap-3 items-start">
                {columns.map((col, idx) => (
                  <React.Fragment key={`lower-${col.id}`}>
                    {idx === 2 && (
                      <div className="flex items-center justify-center pt-12 px-2 font-mono text-2xl font-black text-text2/50 tracking-widest">
                        ···
                      </div>
                    )}

                    {/* Exact same [64px Left Data Feed | 132px Vertical Cipher Axis] */}
                    <div className="grid grid-cols-[64px,132px] gap-x-1.5 gap-y-2 items-center justify-center mx-auto">
                      {/* Row 1: Keystream Down Arrow */}
                      <div />
                      <div className="flex flex-col items-center text-neon">
                        <span className="text-[9px] font-mono text-[#c084fc] uppercase font-bold">
                          KS{col.ksSub}
                        </span>
                        <ArrowDown size={15} />
                      </div>

                      {/* Row 2: Input P_i / C_i -> XOR Circle */}
                      <div className="flex items-center justify-end gap-1">
                        <div className="py-1.5 px-2.5 rounded-lg bg-[#061B16] border-2 border-[#38BDF8]/80 font-mono text-xs font-black text-white text-center min-w-[40px]">
                          {col.inLabel}
                        </div>
                        <ArrowRight size={14} className="text-neon shrink-0" />
                      </div>
                      <div className="flex justify-center">
                        <div className="w-9 h-9 rounded-full border-2 border-[#00FFC3] bg-[#00FFC3]/15 flex items-center justify-center text-[#00FFC3] text-base font-black shadow-[0_0_14px_rgba(0,255,195,0.4)]">
                          ⊕
                        </div>
                      </div>

                      {/* Row 3: Output Down Arrow */}
                      <div />
                      <div className="flex justify-center text-neon">
                        <ArrowDown size={15} />
                      </div>

                      {/* Row 4: Output C_i / P_i */}
                      <div />
                      <div className="py-2 px-3 rounded-lg bg-[#05281e] border-2 border-neon text-center font-mono text-xs font-black text-neon shadow-[0_0_14px_rgba(0,255,195,0.22)]">
                        {col.outLabel}
                      </div>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer note matching AESArchitectureDiagram */}
      <div className="p-3 rounded-lg bg-bg border border-border font-mono text-xs text-text2 flex flex-wrap items-center justify-between gap-2">
        <span>
          {isEnc
            ? 'Encryption: Cᵢ = Pᵢ ⊕ AES_Encrypt(K, Counterᵢ)  — No padding required'
            : 'Decryption: Pᵢ = Cᵢ ⊕ AES_Encrypt(K, Counterᵢ)  — Uses forward AES Encrypt (no InvSubBytes/InvMixColumns)'}
        </span>
        <span className="text-neon font-bold">NIST SP 800-38A Standard</span>
      </div>
    </div>
  )
}
