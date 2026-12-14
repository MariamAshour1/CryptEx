// src/visualizations/RSAVisualization.tsx
import React from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { Lock, Unlock, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import type { RSAStep } from '@/algorithms/rsa';

interface RSAVisualizationProps {
  step: RSAStep;
  opMode: 'encrypt' | 'decrypt';
  isFullscreen?: boolean;
  subStep?: number;
  setSubStep?: (val: number | ((prev: number) => number)) => void;
}

export function RSAVisualization({
  step,
  opMode: _opMode,
  isFullscreen,
  subStep = 0,
  setSubStep,
}: RSAVisualizationProps) {
  const op = (step.operation || step.id || '').toLowerCase();
  const keys = step.keys;

  return (
    <div className="w-full space-y-4">
      {/* ── 1. PRIME SELECTION STEP ── */}
      {op === 'primes' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Prime Selection {Math.min(subStep, 2) + 1} of 3
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 && 'Selecting distinct secret prime p...'}
                {subStep === 1 && 'Selecting distinct secret prime q...'}
                {subStep >= 2 && 'Primes verified distinct (p ≠ q) — ready to compute modulus n.'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map(i => (
                <button
                  key={i}
                  onClick={() => setSubStep?.(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                    i === subStep
                      ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                      : i < subStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 items-center">
            {/* Prime p */}
            <motion.div
              onClick={() => setSubStep?.(0)}
              animate={{ scale: subStep === 0 ? 1.02 : 1 }}
              className={clsx(
                'p-4 rounded-xl transition-all duration-300 space-y-2 cursor-pointer',
                subStep === 0
                  ? 'bg-[#061B16] border-2 border-[#00FFC3] shadow-[0_0_20px_rgba(0,255,195,0.35)] z-10'
                  : 'bg-[#061B16] border border-[#00FFC3]/50 shadow-[0_0_15px_rgba(0,255,195,0.12)]'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-text2 uppercase tracking-wider">Prime Factor p (Secret)</span>
                <span className="px-2 py-0.5 rounded-full bg-neon/20 text-neon text-[10px] font-mono font-bold flex items-center gap-1">
                  <CheckCircle2 size={11} /> Prime
                </span>
              </div>
              <div className="text-3xl font-mono font-black text-[#00FFC3] tracking-wide">
                {Array.isArray(step.value) ? step.value[0]?.toString() : (keys?.p?.toString() ?? '—')}
              </div>
              <p className="text-[11px] font-mono text-text2/80">
                First secret prime factor. Kept strictly confidential.
              </p>
            </motion.div>

            {/* Center Verification Circle */}
            <div className="flex flex-col items-center justify-center gap-1 shrink-0">
              <div
                className={clsx(
                  'w-10 h-10 rounded-full border flex items-center justify-center font-mono text-xs font-bold transition-all',
                  subStep >= 2
                    ? 'border-[#00FFC3] bg-[#00FFC3]/20 text-[#00FFC3] shadow-[0_0_16px_rgba(0,255,195,0.4)]'
                    : 'border-border bg-[#061B16] text-text2'
                )}
              >
                p ≠ q
              </div>
              <span className="text-[9px] font-mono text-text2/70 uppercase">
                {subStep >= 2 ? 'Distinct ✓' : 'Pair'}
              </span>
            </div>

            {/* Prime q */}
            <motion.div
              onClick={() => setSubStep?.(1)}
              animate={{ scale: subStep === 1 ? 1.02 : 1 }}
              className={clsx(
                'p-4 rounded-xl transition-all duration-300 space-y-2 cursor-pointer',
                subStep === 1
                  ? 'bg-[#061B16] border-2 border-[#38BDF8] shadow-[0_0_20px_rgba(56,189,248,0.35)] z-10'
                  : subStep >= 2
                  ? 'bg-[#061B16] border border-[#38BDF8]/50 shadow-[0_0_15px_rgba(56,189,248,0.12)]'
                  : 'bg-[#061B16]/50 border border-border/40 opacity-60'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-text2 uppercase tracking-wider">Prime Factor q (Secret)</span>
                {subStep >= 1 ? (
                  <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/20 text-[#38BDF8] text-[10px] font-mono font-bold flex items-center gap-1">
                    <CheckCircle2 size={11} /> Prime
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-text2/50">Pending...</span>
                )}
              </div>
              <div className="text-3xl font-mono font-black text-[#38BDF8] tracking-wide">
                {subStep >= 1 ? (Array.isArray(step.value) ? step.value[1]?.toString() : (keys?.q?.toString() ?? '—')) : '··'}
              </div>
              <p className="text-[11px] font-mono text-text2/80">
                Second secret prime distinct from p.
              </p>
            </motion.div>
          </div>

          <div className="p-3 rounded-xl bg-[#020B09] border border-border/60 text-xs font-mono text-text2 flex items-center gap-3">
            <span className="text-neon font-bold shrink-0">SECURITY PRINCIPLE:</span>
            <span>RSA relies on the integer factorization trapdoor: multiplying p × q is instant, while factoring n back into p and q is infeasible at scale.</span>
          </div>
        </div>
      )}

      {/* ── 2. MODULUS COMPUTATION STEP ── */}
      {op === 'modulus' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Modulus Step {Math.min(subStep, 2) + 1} of 3
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 && `Loading secret prime p = ${keys?.p?.toString() ?? '—'}...`}
                {subStep === 1 && `Multiplying p (${keys?.p?.toString()}) × q (${keys?.q?.toString()})...`}
                {subStep >= 2 && `Public Modulus n = ${keys?.p?.toString()} × ${keys?.q?.toString()} = ${keys?.n?.toString()}`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map(i => (
                <button
                  key={i}
                  onClick={() => setSubStep?.(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                    i === subStep
                      ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                      : i < subStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4 p-5 rounded-xl bg-[#061B16] border border-border">
            <motion.div
              onClick={() => setSubStep?.(0)}
              animate={{ scale: subStep === 0 ? 1.06 : 1 }}
              className={clsx(
                'p-3.5 rounded-xl text-center min-w-[110px] transition-all cursor-pointer',
                subStep === 0
                  ? 'border-2 border-[#00FFC3] bg-[#00FFC3]/20 shadow-[0_0_16px_#00FFC3]'
                  : 'border border-[#00FFC3]/40 bg-[#020B09]'
              )}
            >
              <span className="text-[10px] font-mono text-text2 uppercase block">Prime p (Input)</span>
              <span className="text-2xl font-mono font-bold text-[#00FFC3]">
                {keys?.p?.toString() ?? '—'}
              </span>
            </motion.div>

            <div className="w-9 h-9 rounded-full border border-[#00FFC3]/60 bg-[#00FFC3]/10 flex items-center justify-center text-[#00FFC3] text-lg font-black shadow-[0_0_12px_rgba(0,255,195,0.25)]">
              ×
            </div>

            <motion.div
              onClick={() => setSubStep?.(1)}
              animate={{ scale: subStep === 1 ? 1.06 : 1 }}
              className={clsx(
                'p-3.5 rounded-xl text-center min-w-[110px] transition-all cursor-pointer',
                subStep === 1
                  ? 'border-2 border-[#38BDF8] bg-[#38BDF8]/20 shadow-[0_0_16px_#38BDF8]'
                  : subStep >= 1
                  ? 'border border-[#38BDF8]/40 bg-[#020B09]'
                  : 'border border-border/30 bg-[#020B09]/40 opacity-45'
              )}
            >
              <span className="text-[10px] font-mono text-text2 uppercase block">Prime q (Input)</span>
              <span className="text-2xl font-mono font-bold text-[#38BDF8]">
                {subStep >= 1 ? (keys?.q?.toString() ?? '—') : '··'}
              </span>
            </motion.div>

            <div className="w-9 h-9 rounded-full border border-neon/60 bg-neon/10 flex items-center justify-center text-neon text-lg font-black">
              =
            </div>

            <motion.div
              onClick={() => setSubStep?.(2)}
              animate={{ scale: subStep >= 2 ? 1.06 : 1 }}
              className={clsx(
                'p-4 rounded-xl text-center min-w-[155px] transition-all cursor-pointer',
                subStep >= 2
                  ? 'border-2 border-neon bg-neon/15 shadow-[0_0_22px_rgba(0,255,195,0.4)]'
                  : 'border border-border/40 bg-[#020B09]/40 opacity-40'
              )}
            >
              <span className="text-[10px] font-mono text-neon uppercase block font-bold">Public Modulus n</span>
              <span className="text-2xl font-mono font-black text-white">
                {subStep >= 2 ? (keys?.n?.toString() ?? step.value?.toString() ?? '—') : '··'}
              </span>
              {subStep >= 2 && keys?.n && (
                <span className="text-[10px] font-mono text-accent block mt-0.5">
                  {keys.n.toString(2).length}-bit modulus
                </span>
              )}
            </motion.div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-[#020B09] border border-border/50">
              <span className="text-[#38BDF8] text-[10px] uppercase block mb-1 font-bold">Shared Component</span>
              <p className="text-text2">n is published inside BOTH the Public Key (e, n) and Private Key (d, n).</p>
            </div>
            <div className="p-3 rounded-xl bg-[#020B09] border border-border/50">
              <span className="text-neon text-[10px] uppercase block mb-1 font-bold">One-Way Hardness</span>
              <p className="text-text2">Knowing n alone does not reveal p or q without integer factorization.</p>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. EULER'S TOTIENT STEP ── */}
      {op === 'totient' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Totient Step {Math.min(subStep, 2) + 1} of 3
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 && `Substituting p: (p − 1) = ${keys?.p.toString()} − 1 = ${keys ? (keys.p - 1n).toString() : '—'}`}
                {subStep === 1 && `Substituting q: (q − 1) = ${keys?.q.toString()} − 1 = ${keys ? (keys.q - 1n).toString() : '—'}`}
                {subStep >= 2 && `Multiplying: φ(n) = ${keys ? (keys.p - 1n).toString() : '—'} × ${keys ? (keys.q - 1n).toString() : '—'} = ${keys?.totient.toString()}`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map(i => (
                <button
                  key={i}
                  onClick={() => setSubStep?.(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                    i === subStep
                      ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                      : i < subStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#061B16] border border-border space-y-4 font-mono">
            <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-4">
              {/* p - 1 card */}
              <motion.div
                onClick={() => setSubStep?.(0)}
                animate={{ scale: subStep === 0 ? 1.05 : 1 }}
                className={clsx(
                  'p-3 rounded-xl text-center min-w-[130px] cursor-pointer transition-all',
                  subStep === 0
                    ? 'border-2 border-[#00FFC3] bg-[#00FFC3]/20 shadow-[0_0_14px_#00FFC3]'
                    : 'bg-[#020B09] border border-[#00FFC3]/40'
                )}
              >
                <span className="text-[10px] text-text2 block uppercase">p − 1 ({keys?.p.toString()} − 1)</span>
                <span className="text-2xl font-black text-[#00FFC3] mt-1 block">
                  {keys ? (keys.p - 1n).toString() : '—'}
                </span>
              </motion.div>

              <div className="w-8 h-8 rounded-full border border-neon/60 bg-neon/10 flex items-center justify-center text-neon font-black">
                ×
              </div>

              {/* q - 1 card */}
              <motion.div
                onClick={() => setSubStep?.(1)}
                animate={{ scale: subStep === 1 ? 1.05 : 1 }}
                className={clsx(
                  'p-3 rounded-xl text-center min-w-[130px] cursor-pointer transition-all',
                  subStep === 1
                    ? 'border-2 border-[#38BDF8] bg-[#38BDF8]/20 shadow-[0_0_14px_#38BDF8]'
                    : subStep >= 1
                    ? 'bg-[#020B09] border border-[#38BDF8]/40'
                    : 'bg-[#020B09]/40 border border-border/30 opacity-45'
                )}
              >
                <span className="text-[10px] text-text2 block uppercase">q − 1 ({keys?.q.toString()} − 1)</span>
                <span className="text-2xl font-black text-[#38BDF8] mt-1 block">
                  {subStep >= 1 && keys ? (keys.q - 1n).toString() : '··'}
                </span>
              </motion.div>

              <div className="w-8 h-8 rounded-full border border-[#F59E0B]/70 bg-[#F59E0B]/15 flex items-center justify-center text-[#F59E0B] font-black">
                =
              </div>

              {/* phi(n) card */}
              <motion.div
                onClick={() => setSubStep?.(2)}
                animate={{ scale: subStep >= 2 ? 1.06 : 1 }}
                className={clsx(
                  'p-3.5 rounded-xl text-center min-w-[155px] cursor-pointer transition-all',
                  subStep >= 2
                    ? 'border-2 border-[#F59E0B] bg-[#F59E0B]/15 shadow-[0_0_18px_rgba(245,158,11,0.35)]'
                    : 'border border-border/40 bg-[#020B09]/40 opacity-40'
                )}
              >
                <span className="text-[10px] text-[#F59E0B] font-bold uppercase block">Secret Totient φ(n)</span>
                <span className="text-2xl font-black text-white mt-1 block">
                  {subStep >= 2 ? (keys?.totient?.toString() ?? step.value?.toString() ?? '—') : '··'}
                </span>
              </motion.div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#020B09] border border-border/50 text-center text-xs text-text2">
              φ(n) = (p − 1) × (q − 1) ={' '}
              <strong className="text-[#00FFC3]">{keys ? (keys.p - 1n).toString() : '—'}</strong> ×{' '}
              <strong className="text-[#38BDF8]">{subStep >= 1 && keys ? (keys.q - 1n).toString() : '··'}</strong> ={' '}
              <strong className="text-[#F59E0B]">{subStep >= 2 && keys ? keys.totient.toString() : '··'}</strong>
            </div>
          </div>

          <p className="text-xs font-mono text-text2 leading-relaxed">
            φ(n) counts integers less than n that share no common factor with n. It must remain secret because knowing φ(n) directly exposes the private exponent d.
          </p>
        </div>
      )}

      {/* ── 4. CHOOSE PUBLIC EXPONENT e ── */}
      {op === 'pubexp' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Public Exponent {Math.min(subStep, 2) + 1} of 3
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 && `Selecting public exponent e = ${keys?.e.toString()}...`}
                {subStep === 1 && `Checking valid bounds: 1 < ${keys?.e.toString()} < ${keys?.totient.toString()}...`}
                {subStep >= 2 && `Checking coprimality: gcd(${keys?.e.toString()}, ${keys?.totient.toString()}) = 1 ✓`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map(i => (
                <button
                  key={i}
                  onClick={() => setSubStep?.(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                    i === subStep
                      ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                      : i < subStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
            <motion.div
              onClick={() => setSubStep?.(0)}
              animate={{ scale: subStep === 0 ? 1.04 : 1 }}
              className={clsx(
                'p-4 rounded-xl text-center transition-all cursor-pointer',
                subStep === 0
                  ? 'border-2 border-[#38BDF8] bg-[#38BDF8]/15 shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                  : 'border border-border bg-[#061B16]'
              )}
            >
              <span className="text-[10px] text-text2 uppercase block">Public Exponent e</span>
              <span className="text-3xl font-black text-[#38BDF8] mt-1 block">
                {keys?.e?.toString() ?? step.value?.toString() ?? '—'}
              </span>
              {keys?.e && (
                <span className="text-[10px] text-text2 block mt-1">
                  Binary: {keys.e.toString(2)}₂
                </span>
              )}
            </motion.div>

            <motion.div
              onClick={() => setSubStep?.(1)}
              animate={{ scale: subStep === 1 ? 1.04 : 1 }}
              className={clsx(
                'p-4 rounded-xl text-center transition-all cursor-pointer',
                subStep === 1
                  ? 'border-2 border-neon bg-neon/15 shadow-[0_0_16px_rgba(0,255,195,0.3)]'
                  : subStep >= 1
                  ? 'border border-neon/40 bg-[#061B16]'
                  : 'border border-border/30 bg-[#061B16]/40 opacity-45'
              )}
            >
              <span className="text-[10px] text-text2 uppercase block">Condition 1: Range</span>
              <div className="text-xs text-white font-bold mt-2">
                1 &lt; {keys?.e.toString() ?? 'e'} &lt; {keys?.totient.toString() ?? 'φ(n)'}
              </div>
              <span className="text-neon text-[11px] font-bold block mt-1.5">
                {subStep >= 1 ? '✓ Bounds Valid' : 'Pending...'}
              </span>
            </motion.div>

            <motion.div
              onClick={() => setSubStep?.(2)}
              animate={{ scale: subStep >= 2 ? 1.04 : 1 }}
              className={clsx(
                'p-4 rounded-xl text-center transition-all cursor-pointer',
                subStep >= 2
                  ? 'border-2 border-[#00FFC3] bg-[#00FFC3]/15 shadow-[0_0_16px_rgba(0,255,195,0.3)]'
                  : 'border border-border/30 bg-[#061B16]/40 opacity-45'
              )}
            >
              <span className="text-[10px] text-text2 uppercase block">Condition 2: Coprime</span>
              <div className="text-xs text-white font-bold mt-2">
                gcd({keys?.e.toString() ?? 'e'}, {keys?.totient.toString() ?? 'φ(n)'}) = 1
              </div>
              <span className="text-[#00FFC3] text-[11px] font-bold block mt-1.5">
                {subStep >= 2 ? '✓ Coprime (Inverse Exists)' : 'Pending...'}
              </span>
            </motion.div>
          </div>
        </div>
      )}

      {/* ── 5. EXTENDED EUCLIDEAN ALGORITHM FOR d ── */}
      {op === 'privkey' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Euclidean Step {subStep + 1} of {step.euclidSteps?.length || 1}
              </span>
              {step.euclidSteps && step.euclidSteps[subStep] && (
                <span className="text-text2 text-[11px]">
                  {step.euclidSteps[subStep].a.toString()} = {step.euclidSteps[subStep].quotient.toString()} × {step.euclidSteps[subStep].b.toString()} + {step.euclidSteps[subStep].remainder.toString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {(step.euclidSteps || []).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setSubStep?.(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                    i === subStep
                      ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                      : i < subStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono">
            <div className="p-3.5 rounded-xl bg-[#061B16] border border-border/70 space-y-1">
              <span className="text-[10px] text-text2 uppercase block">Modular Inverse Congruence</span>
              <div className="text-xs text-white font-bold">
                d × <span className="text-[#38BDF8]">{keys?.e.toString()}</span> ≡ 1 (mod <span className="text-[#F59E0B]">{keys?.totient.toString()}</span>)
              </div>
              {subStep >= (step.euclidSteps?.length ?? 1) - 1 && keys && step.rawBezoutX !== undefined && (
                <div className="text-[11px] text-accent pt-1">
                  Normalize Bézout x = {step.rawBezoutX.toString()} → d = (({step.rawBezoutX.toString()} mod {keys.totient.toString()}) + {keys.totient.toString()}) mod {keys.totient.toString()}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#05281e] border border-neon/40 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-neon uppercase block font-bold">Private Exponent d (Secret)</span>
                <span className="text-2xl font-black text-white">
                  {subStep >= (step.euclidSteps?.length ?? 1) - 1 ? (keys?.d?.toString() ?? step.value?.toString() ?? '—') : '·· (Computing)'}
                </span>
              </div>
              {subStep >= (step.euclidSteps?.length ?? 1) - 1 && keys && (
                <div className="text-right text-[10px] text-[#00FFC3] font-bold">
                  <div>{keys.d.toString()} × {keys.e.toString()} mod {keys.totient.toString()}</div>
                  <div className="text-xs">= {((keys.d * keys.e) % keys.totient).toString()} ✓</div>
                </div>
              )}
            </div>
          </div>

          {step.euclidSteps && step.euclidSteps.length > 0 && (
            <div className="overflow-x-auto max-h-48 border border-border/60 rounded-xl bg-[#020B09]">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-[#061B16] text-text2 border-b border-border/60 sticky top-0">
                  <tr>
                    <th className="p-2">Step</th>
                    <th className="p-2">a</th>
                    <th className="p-2">b</th>
                    <th className="p-2">Quotient (q)</th>
                    <th className="p-2">Remainder (r)</th>
                    <th className="p-2">Bézout x</th>
                    <th className="p-2">Bézout y</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30 text-text">
                  {step.euclidSteps.map((s, idx) => {
                    const isActive = idx === subStep;
                    const isDone = idx <= subStep;
                    return (
                      <tr
                        key={idx}
                        onClick={() => setSubStep?.(idx)}
                        className={clsx(
                          'transition-all duration-200 cursor-pointer',
                          isActive
                            ? 'bg-neon/15 border-l-4 border-neon font-bold'
                            : isDone
                            ? 'hover:bg-bg2/40 text-text'
                            : 'opacity-25'
                        )}
                      >
                        <td className="p-2 text-text2">#{idx + 1}</td>
                        <td className="p-2 text-[#00FFC3]">{isDone ? s.a.toString() : '··'}</td>
                        <td className="p-2 text-[#38BDF8]">{isDone ? s.b.toString() : '··'}</td>
                        <td className="p-2 text-text2">{isDone ? s.quotient.toString() : '··'}</td>
                        <td className="p-2 text-[#F59E0B]">{isDone ? s.remainder.toString() : '··'}</td>
                        <td className="p-2 text-white">{isDone ? s.x.toString() : '··'}</td>
                        <td className="p-2 text-white">{isDone ? s.y.toString() : '··'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── 6. KEY PAIR SUMMARY ── */}
      {op === 'keypair' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Asymmetric Key Pair {Math.min(subStep, 1) + 1} of 2
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 ? 'Public Key (e, n) shared openly for encryption' : 'Private Key (d, n) kept secret for decryption'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1].map(i => (
                <button
                  key={i}
                  onClick={() => setSubStep?.(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                    i === subStep ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]' : 'bg-neon/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 items-center">
            <motion.div
              onClick={() => setSubStep?.(0)}
              animate={{ scale: subStep === 0 ? 1.02 : 1 }}
              className={clsx(
                'p-5 rounded-2xl bg-[#061B16] border-2 transition-all duration-300 space-y-3 cursor-pointer',
                subStep === 0
                  ? 'border-[#38BDF8] shadow-[0_0_22px_rgba(56,189,248,0.35)]'
                  : 'border-[#38BDF8]/50 shadow-[0_0_12px_rgba(56,189,248,0.12)]'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-[#38BDF8]/20 text-[#38BDF8] font-mono font-bold text-xs flex items-center gap-1.5">
                  <Unlock size={14} /> PUBLIC KEY (e, n)
                </span>
                <span className="text-[10px] font-mono text-[#38BDF8] uppercase font-bold">Encrypts m → c</span>
              </div>
              <div className="space-y-2 pt-2 border-t border-border/50 font-mono text-xs">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-text2">Public Exponent (e):</span>
                  <span className="text-[#38BDF8] font-bold text-sm">
                    {step.keypair2048 ? step.keypair2048.e : keys?.e.toString()}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-text2">Shared Modulus (n):</span>
                  <span className="text-white font-bold text-xs break-all text-right">
                    {step.keypair2048
                      ? `${step.keypair2048.keySizeBits}-bit (${step.keypair2048.nHexPreview})`
                      : keys?.n.toString()}
                  </span>
                </div>
                {step.keypair2048 && (
                  <div className="flex justify-between items-center gap-2 text-[11px]">
                    <span className="text-text2">Key Fingerprint:</span>
                    <span className="text-neon font-bold">{step.keypair2048.fingerprint}</span>
                  </div>
                )}
              </div>
            </motion.div>

            <div className="flex flex-col items-center gap-1 shrink-0 font-mono">
              <div className="w-10 h-10 rounded-full border border-neon/60 bg-neon/10 flex items-center justify-center text-neon text-xs font-black">
                e·d≡1
              </div>
              <span className="text-[9px] text-text2 uppercase">Inverse Pair</span>
            </div>

            <motion.div
              onClick={() => setSubStep?.(1)}
              animate={{ scale: subStep >= 1 ? 1.02 : 1 }}
              className={clsx(
                'p-5 rounded-2xl bg-[#061B16] border-2 transition-all duration-300 space-y-3 cursor-pointer',
                subStep >= 1
                  ? 'border-neon shadow-[0_0_22px_rgba(0,255,195,0.35)]'
                  : 'border-border/40 opacity-50'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-neon/20 text-neon font-mono font-bold text-xs flex items-center gap-1.5">
                  <Lock size={14} /> PRIVATE KEY (d, n)
                </span>
                <span className="text-[10px] font-mono text-failure uppercase font-bold">Decrypts c → m</span>
              </div>
              <div className="space-y-2 pt-2 border-t border-border/50 font-mono text-xs">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-text2">Private Exponent (d):</span>
                  <span className="text-neon font-bold text-xs text-right">
                    {subStep >= 1
                      ? step.keypair2048
                        ? step.keypair2048.hasPrivateKey
                          ? '•••••••• (Protected in session)'
                          : 'Unavailable'
                        : keys?.d.toString()
                      : '··'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-text2">Shared Modulus (n):</span>
                  <span className="text-white font-bold text-xs break-all text-right">
                    {subStep >= 1
                      ? step.keypair2048
                        ? `${step.keypair2048.nLengthBytes} bytes (${step.keypair2048.keySizeBits}-bit)`
                        : keys?.n.toString()
                      : '··'}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* ── 7. PLAINTEXT ENCODING ── */}
      {op === 'plaintext' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Encoding Sub-Step {Math.min(subStep, 2) + 1} of 3
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 && `Reading plaintext character '${String.fromCharCode(Number(step.value ?? 0))}'...`}
                {subStep === 1 && `Converting character to ASCII integer m = ${step.value?.toString()}...`}
                {subStep >= 2 && `Verifying message constraint: ${step.value?.toString()} < ${keys?.n.toString()} (n) ✓`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map(i => (
                <button
                  key={i}
                  onClick={() => setSubStep?.(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                    i === subStep ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]' : i < subStep ? 'bg-neon/60' : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            <motion.div
              onClick={() => setSubStep?.(0)}
              animate={{ scale: subStep === 0 ? 1.05 : 1 }}
              className={clsx(
                'p-4 rounded-xl text-center min-w-[140px] cursor-pointer transition-all',
                subStep === 0 ? 'border-2 border-[#F59E0B] bg-[#F59E0B]/20 shadow-[0_0_16px_rgba(245,158,11,0.35)]' : 'border border-border bg-[#061B16]'
              )}
            >
              <span className="text-[10px] font-mono text-text2 uppercase block">Character Input</span>
              <span className="text-3xl font-mono font-bold text-[#F59E0B] mt-2 block">
                '{String.fromCharCode(Number(step.value ?? 0))}'
              </span>
            </motion.div>

            <ArrowRight className="text-neon shrink-0 hidden md:block" size={20} />

            <motion.div
              onClick={() => setSubStep?.(1)}
              animate={{ scale: subStep === 1 ? 1.05 : 1 }}
              className={clsx(
                'p-4 rounded-xl text-center min-w-[140px] cursor-pointer transition-all',
                subStep === 1 ? 'border-2 border-neon bg-neon/20 shadow-[0_0_16px_rgba(0,255,195,0.4)]' : subStep >= 1 ? 'border border-neon/40 bg-[#061B16]' : 'border border-border/30 bg-[#061B16]/40 opacity-40'
              )}
            >
              <span className="text-[10px] font-mono text-neon uppercase block font-semibold">ASCII Integer m</span>
              <span className="text-3xl font-mono font-black text-neon mt-2 block">
                {subStep >= 1 ? (step.value?.toString() ?? '—') : '··'}
              </span>
            </motion.div>

            <ArrowRight className="text-neon shrink-0 hidden md:block" size={20} />

            <motion.div
              onClick={() => setSubStep?.(2)}
              animate={{ scale: subStep >= 2 ? 1.05 : 1 }}
              className={clsx(
                'p-4 rounded-xl text-center min-w-[170px] cursor-pointer transition-all',
                subStep >= 2 ? 'border-2 border-[#38BDF8] bg-[#38BDF8]/20 shadow-[0_0_16px_rgba(56,189,248,0.35)]' : 'border border-border/30 bg-[#061B16]/40 opacity-40'
              )}
            >
              <span className="text-[10px] font-mono text-text2 uppercase block">Binary &amp; Modulus Guard</span>
              <span className="text-xs font-mono font-bold text-[#38BDF8] mt-2 block">
                {subStep >= 2 ? `${Number(step.value).toString(2).padStart(8, '0')}₂` : '··'}
              </span>
              <span className="text-[10px] font-mono text-neon block mt-1">
                {subStep >= 2 ? `✓ ${step.value?.toString()} < ${keys?.n.toString()}` : 'Validating...'}
              </span>
            </motion.div>
          </div>

          {/* Full Message Character Token Mapping Strip */}
          {step.allChars && step.allChars.length > 1 && (
            <div className="p-3 rounded-xl bg-[#061B16] border border-border/50 space-y-2 font-mono text-xs">
              <span className="text-[10px] text-text2 uppercase block">
                Full Message ASCII Encoding (Character #1 traced step-by-step below):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {step.allChars.map((item, idx) => (
                  <div
                    key={idx}
                    className={clsx(
                      'px-2 py-1 rounded border text-center',
                      idx === 0 ? 'border-neon bg-neon/15 text-neon font-bold' : 'border-border/40 bg-[#020B09] text-text2'
                    )}
                  >
                    <span className="block text-[10px]">{item.char === ' ' ? '␣' : item.char}</span>
                    <span className="block text-[10px]">{item.code.toString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── 8. ENCRYPTION OR DECRYPTION (ANIMATED SQUARE-AND-MULTIPLY) ── */}
      {(op === 'encrypt' || op === 'decrypt') && (() => {
        const isEnc = op === 'encrypt';
        const bitsArr = step.squareMultiplyBits || [];
        const activeBitStep = bitsArr[Math.min(subStep, Math.max(0, bitsArr.length - 1))];
        const baseVal = step.base ?? 0n;
        const expVal = step.exponent ?? (isEnc ? keys?.e : keys?.d) ?? 0n;
        const modVal = step.modulus ?? keys?.n ?? 1n;
        const expLabel = isEnc ? 'e (Public)' : 'd (Private)';

        return (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
            {/* Visually Distinct Encrypt vs Decrypt Direction Banner */}
            <div
              className={clsx(
                'flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border font-mono text-xs',
                isEnc
                  ? 'bg-[#071f2b]/70 border-[#38BDF8]/50'
                  : 'bg-[#05281e]/70 border-[#00FFC3]/50'
              )}
            >
              <div className="flex items-center gap-2">
                {isEnc ? <Lock size={15} className="text-[#38BDF8]" /> : <Unlock size={15} className="text-[#00FFC3]" />}
                <span className={clsx('font-bold uppercase tracking-wider', isEnc ? 'text-[#38BDF8]' : 'text-[#00FFC3]')}>
                  {isEnc ? 'Public Key Encryption: c = m^e mod n' : 'Private Key Decryption: m = c^d mod n'}
                </span>
              </div>
              <div className="text-[11px] text-text2">
                {isEnc
                  ? <>Plaintext <strong className="text-[#F59E0B]">{baseVal.toString()}</strong> ──[Key ({expVal.toString()}, {modVal.toString()})]──► Ciphertext</>
                  : <>Ciphertext <strong className="text-[#38BDF8]">{baseVal.toString()}</strong> ──[Key ({expVal.toString()}, {modVal.toString()})]──► Plaintext</>
                }
              </div>
            </div>

            {/* Sub-step indicator bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                  Bit Step {subStep + 1} of {bitsArr.length || 1}
                </span>
                {activeBitStep && (
                  <span className="text-text2 text-[11px]">
                    Exponent Bit #{activeBitStep.bitIndex} = <strong className="text-neon">{activeBitStep.bit}</strong> ({activeBitStep.operation === 'square-multiply' ? 'Square + Multiply' : 'Square only'})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 max-w-[220px] overflow-x-auto">
                {bitsArr.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setSubStep?.(i)}
                    className={clsx(
                      'w-2 h-2 rounded-full transition-all duration-200 cursor-pointer shrink-0',
                      i === subStep
                        ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                        : i < subStep
                        ? 'bg-neon/60'
                        : 'bg-bg2 border border-border/60'
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Interactive Exponent Binary Strip */}
            <div className="p-3 rounded-xl bg-[#020B09] border border-border/60 space-y-2 font-mono text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] text-text2 uppercase">
                  Exponent {expLabel} = <strong className="text-white">{expVal.toString()}</strong> in Binary ({bitsArr.length} bits):
                </span>
                <span className="text-[10px] text-text2">Click any bit to inspect calculation</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {bitsArr.map((b, idx) => {
                  const isActive = idx === subStep;
                  const isDone = idx < subStep;
                  return (
                    <button
                      key={idx}
                      onClick={() => setSubStep?.(idx)}
                      className={clsx(
                        'px-2.5 py-1 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer',
                        isActive
                          ? 'bg-neon text-bg scale-110 shadow-[0_0_12px_#00FFC3] z-10'
                          : isDone
                          ? 'bg-[#00FFC3]/20 text-[#00FFC3] border border-[#00FFC3]/40'
                          : 'bg-card text-text2/45 border border-border/30 hover:border-border'
                      )}
                    >
                      {b.bit}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* AES-style Left (Trace) -> Center (Op) -> Right (Live Math & Final Result) */}
            <div className={clsx('grid gap-4 items-start', isFullscreen ? 'lg:grid-cols-[1fr,auto,1.15fr]' : 'lg:grid-cols-[1fr,auto,1fr]')}>
              {/* Left: Progressive Bit Trace */}
              <div className="max-h-56 overflow-y-auto divide-y divide-border/30 rounded-xl bg-[#061B16] border border-border/50 font-mono text-xs">
                {bitsArr.map((s, idx) => {
                  const isActive = idx === subStep;
                  const isDone = idx <= subStep;
                  return (
                    <div
                      key={idx}
                      onClick={() => setSubStep?.(idx)}
                      className={clsx(
                        'p-2.5 flex items-center justify-between gap-2 transition-all duration-200 cursor-pointer',
                        isActive
                          ? 'bg-neon/20 border-l-4 border-neon font-bold text-white'
                          : isDone
                          ? 'hover:bg-bg2/30 text-text'
                          : 'opacity-25'
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-text2/70">b{s.bitIndex}</span>
                        <span className={clsx('px-1.5 py-0.5 rounded text-[10px] font-bold', s.bit === '1' ? 'bg-neon/25 text-neon' : 'bg-card text-text2')}>
                          {s.bit}
                        </span>
                        <span className="text-accent text-[11px]">{s.operation === 'square-multiply' ? 'sq + mul' : 'square'}</span>
                      </div>
                      <div className="font-bold text-right">
                        <span className="text-white">{isDone ? s.result.toString() : '··'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Center Glowing Operator */}
              <div className="flex lg:flex-col items-center justify-center gap-1 self-center">
                <div className="w-10 h-10 rounded-full border border-[#00FFC3]/70 bg-[#00FFC3]/15 flex items-center justify-center text-[#00FFC3] text-xs font-mono font-black shadow-[0_0_16px_rgba(0,255,195,0.4)]">
                  {activeBitStep?.bit === '1' ? 'x²·b' : 'x²'}
                </div>
              </div>

              {/* Right: Live Active Bit Arithmetic Breakdown + Output Card */}
              <div className="space-y-3 font-mono text-xs">
                {activeBitStep && (
                  <div className="p-3.5 rounded-xl bg-bg border border-neon/40 space-y-2.5">
                    <div className="flex justify-between items-center pb-2 border-b border-border/50">
                      <span className="text-neon font-bold uppercase text-[10px]">
                        Live Calculation — Bit #{activeBitStep.bitIndex} (bit = {activeBitStep.bit})
                      </span>
                      <span className="text-text2 text-[10px]">Prev = {activeBitStep.currentValue.toString()}</span>
                    </div>

                    <div className="p-2 rounded-lg bg-[#061B16] border border-border/50 space-y-1">
                      <span className="text-[10px] text-[#38BDF8] uppercase font-bold block">1. Square Step</span>
                      <div className="text-white">
                        {activeBitStep.currentValue.toString()}² mod {modVal.toString()} ={' '}
                        <strong className="text-[#38BDF8]">
                          {(activeBitStep.squaredValue ?? ((activeBitStep.currentValue * activeBitStep.currentValue) % modVal)).toString()}
                        </strong>
                      </div>
                    </div>

                    <div className={clsx('p-2 rounded-lg border space-y-1', activeBitStep.bit === '1' ? 'bg-[#05281e] border-neon/40' : 'bg-[#020B09] border-border/40')}>
                      <span className={clsx('text-[10px] uppercase font-bold block', activeBitStep.bit === '1' ? 'text-neon' : 'text-text2')}>
                        2. Multiply Step ({activeBitStep.bit === '1' ? 'Bit = 1 → Multiply by base' : 'Bit = 0 → Skip Multiply'})
                      </span>
                      {activeBitStep.bit === '1' ? (
                        <div className="text-white">
                          {(activeBitStep.squaredValue ?? ((activeBitStep.currentValue * activeBitStep.currentValue) % modVal)).toString()} × {baseVal.toString()} mod {modVal.toString()} ={' '}
                          <strong className="text-neon">{activeBitStep.result.toString()}</strong>
                        </div>
                      ) : (
                        <div className="text-text2">
                          Result stays <strong className="text-white">{activeBitStep.result.toString()}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className={clsx('p-3.5 rounded-xl border flex items-center justify-between', isEnc ? 'bg-[#071f2b]/70 border-[#38BDF8]/50' : 'bg-[#05281e]/70 border-neon/50')}>
                  <div>
                    <span className="text-[10px] text-text2 uppercase block">
                      {isEnc ? 'Final Ciphertext c' : 'Recovered Numerical Plaintext m'}
                    </span>
                    <span className="text-2xl font-black text-white">
                      {subStep >= Math.max(0, bitsArr.length - 1) ? (step.value?.toString() ?? '—') : '·· (Calculating)'}
                    </span>
                  </div>
                  <div className="text-right text-[10px] text-text2">
                    <div className="font-bold text-accent">{isEnc ? 'c = m^e mod n' : 'm = c^d mod n'}</div>
                    <div>{baseVal.toString()}^{expVal.toString()} mod {modVal.toString()}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── 9. RECOVERY & VERIFICATION STEP ── */}
      {op === 'recovery' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Verification {Math.min(subStep, 1) + 1} of 2
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 ? `Converting recovered integer ${step.value?.toString()} back to ASCII character...` : 'Verifying Original Plaintext = Recovered Plaintext ✓'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1].map(i => (
                <button
                  key={i}
                  onClick={() => setSubStep?.(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                    i === subStep ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]' : 'bg-neon/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 items-center font-mono">
            <div className="p-4 rounded-xl bg-[#061B16] border border-[#38BDF8]/40 text-center space-y-1">
              <span className="text-[10px] text-text2 uppercase block">Recovered Numerical Value (m)</span>
              <div className="text-3xl font-black text-[#38BDF8]">{step.value?.toString() ?? '—'}</div>
              <span className="text-[10px] text-text2">m = c^d mod n</span>
            </div>

            <ArrowRight className="text-neon shrink-0 hidden md:block" size={22} />

            <motion.div
              animate={{ scale: subStep >= 1 ? 1.03 : 1 }}
              className="p-4 rounded-xl bg-[#05281e] border-2 border-neon text-center space-y-1 shadow-[0_0_20px_rgba(0,255,195,0.2)]"
            >
              <span className="text-[10px] text-neon uppercase block font-bold">Decoded Character</span>
              <div className="text-3xl font-black text-white">
                '{String.fromCharCode(Number(step.value ?? 0))}'
              </div>
              <span className="text-[10px] text-neon font-bold">
                Original '{step.messageText?.[0] ?? String.fromCharCode(Number(step.value ?? 0))}' = Recovered '{String.fromCharCode(Number(step.value ?? 0))}' ✓
              </span>
            </motion.div>
          </div>

          <div className="p-3 rounded-xl bg-[#061B16] border border-neon/40 flex flex-wrap items-center justify-center gap-2 font-mono text-xs text-neon font-bold">
            <ShieldCheck size={15} />
            <span>Mathematical Identity Verified: (m^e)^d ≡ m^(e·d) ≡ m (mod n)</span>
          </div>
        </div>
      )}

      {/* ── 10. OAEP PADDING EXPLANATION / LIVE TRACE ── */}
      {op === 'oaep' && !step.oaepData && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#061B16] border border-failure/40 space-y-2">
              <span className="text-failure font-bold uppercase block">Textbook RSA (Deterministic)</span>
              <p className="text-text2">
                Encrypting identical messages always produces identical ciphertext. Vulnerable to chosen-plaintext dictionary attacks and small-exponent attacks.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#061B16] border border-neon/50 space-y-2">
              <span className="text-neon font-bold uppercase block">RSA-OAEP (Probabilistic)</span>
              <p className="text-text2">
                Uses a random seed with SHA-256 mask generation functions. Every encryption of the same message yields a completely distinct, randomized ciphertext!
              </p>
            </div>
          </div>
        </div>
      )}

      {op === 'oaep' && step.oaepData && (() => {
        const oaep = step.oaepData;
        const isEnc = oaep.mode === 'encrypt';
        const preview = (hex: string, head = 24, tail = 16) =>
          hex.length > head + tail + 4 ? `${hex.slice(0, head)}…${hex.slice(-tail)}` : hex;

        const encLabels = [
          '1. Hashing empty OAEP label b"" with SHA-256 → lHash (32 B)',
          `2. Building DB = lHash (32 B) || PS (${oaep.psLength} × 0x00) || 0x01 || Session Key (32 B)`,
          '3. Generating 32-byte random seed & masking DB with MGF1-SHA256(seed)',
          '4. Masking seed with MGF1-SHA256(maskedDB) & assembling EM = 0x00 || maskedSeed || maskedDB',
          '5. Computing RSA public-key encryption c = m^e mod n (256-byte encrypted session key)',
        ];

        const decLabels = [
          '1. Extracting 256-byte encrypted session key c from ENC1 header',
          '2. Computing RSA private-key operation m = c^d mod n → EM = 0x00 || maskedSeed || maskedDB',
          '3. Computing seedMask = MGF1-SHA256(maskedDB, 32) → seed = maskedSeed ⊕ seedMask',
          '4. Computing dbMask = MGF1-SHA256(seed, 223) → DB = maskedDB ⊕ dbMask',
          '5. Verifying lHash′ == SHA-256(b"") and 0x01 separator → Recovered 32-byte AES session key',
        ];

        const labels = isEnc ? encLabels : decLabels;
        const clampedSub = Math.min(subStep, 4);

        return (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                  RSA-OAEP {isEnc ? 'Encode' : 'Decode'} {clampedSub + 1} of 5
                </span>
                <span className="text-text2 text-[11px]">{labels[clampedSub]}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3, 4].map(i => (
                  <button
                    key={i}
                    onClick={() => setSubStep?.(i)}
                    className={clsx(
                      'w-2.5 h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                      i === clampedSub
                        ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                        : i < clampedSub
                        ? 'bg-neon/60'
                        : 'bg-bg2 border border-border/60'
                    )}
                  />
                ))}
              </div>
            </div>

            {isEnc ? (
              <div className="space-y-3 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className={clsx('p-3 rounded-xl border transition-all', clampedSub === 0 ? 'bg-[#061B16] border-2 border-neon' : 'bg-[#061B16] border-border/60')}>
                    <span className="text-[10px] text-[#38BDF8] uppercase font-bold block">1. Empty Label Hash (SHA-256(b""))</span>
                    <p className="text-white font-bold break-all mt-1">{oaep.lHashHex}</p>
                    <span className="text-[10px] text-text2">32 bytes (distinct from file integrity hash)</span>
                  </div>

                  <div className={clsx('p-3 rounded-xl border transition-all', clampedSub === 1 ? 'bg-[#061B16] border-2 border-neon' : clampedSub > 1 ? 'bg-[#061B16] border-border/60' : 'bg-[#061B16]/40 border-border/30 opacity-45')}>
                    <span className="text-[10px] text-[#F59E0B] uppercase font-bold block">2. Data Block DB ({oaep.dbHex.length / 2} B)</span>
                    <p className="text-white font-bold break-all mt-1">{clampedSub >= 1 ? preview(oaep.dbHex) : '··'}</p>
                    <span className="text-[10px] text-text2">lHash (32B) || PS ({oaep.psLength}B 0x00) || 0x01 || Key (32B)</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className={clsx('p-3 rounded-xl border transition-all', clampedSub === 2 ? 'bg-[#061B16] border-2 border-neon' : clampedSub > 2 ? 'bg-[#061B16] border-border/60' : 'bg-[#061B16]/40 border-border/30 opacity-45')}>
                    <span className="text-[10px] text-neon uppercase font-bold block">3. Random Seed (32 B) &amp; maskedDB = DB ⊕ MGF1(seed)</span>
                    <p className="text-neon font-bold break-all mt-1">seed: {clampedSub >= 2 ? oaep.seedHex : '··'}</p>
                    <p className="text-text2 break-all mt-1">dbMask: {clampedSub >= 2 ? preview(oaep.dbMaskHex, 16, 12) : '··'}</p>
                    <p className="text-white break-all mt-1">maskedDB: {clampedSub >= 2 ? preview(oaep.maskedDbHex, 16, 12) : '··'}</p>
                  </div>

                  <div className={clsx('p-3 rounded-xl border transition-all', clampedSub === 3 ? 'bg-[#061B16] border-2 border-neon' : clampedSub > 3 ? 'bg-[#061B16] border-border/60' : 'bg-[#061B16]/40 border-border/30 opacity-45')}>
                    <span className="text-[10px] text-[#38BDF8] uppercase font-bold block">4. maskedSeed &amp; Encoded Message EM ({oaep.keySizeBytes} B)</span>
                    <p className="text-[#38BDF8] break-all mt-1">seedMask: {clampedSub >= 3 ? oaep.seedMaskHex : '··'}</p>
                    <p className="text-white font-bold break-all mt-1">maskedSeed: {clampedSub >= 3 ? oaep.maskedSeedHex : '··'}</p>
                    <p className="text-neon break-all mt-1">EM (0x00||maskedSeed||maskedDB): {clampedSub >= 3 ? preview(oaep.encodedMessageHex, 18, 14) : '··'}</p>
                  </div>
                </div>

                <div className={clsx('p-3.5 rounded-xl border-2 transition-all', clampedSub >= 4 ? 'bg-[#05281e] border-neon shadow-[0_0_18px_rgba(0,255,195,0.22)]' : 'bg-[#061B16]/40 border-border/30 opacity-45')}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] text-neon uppercase font-bold">5. RSA-OAEP Encrypted Session Key (c = m^e mod n, {oaep.keySizeBytes} B)</span>
                    <span className="text-[10px] text-text2">m = int.from_bytes(EM, "big")</span>
                  </div>
                  <p className="text-white font-bold break-all">
                    {clampedSub >= 4 ? preview(oaep.ciphertextHex, 48, 32) : '··'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className={clsx('p-3 rounded-xl border transition-all', clampedSub === 0 ? 'bg-[#061B16] border-2 border-[#38BDF8]' : 'bg-[#061B16] border-border/60')}>
                    <span className="text-[10px] text-[#38BDF8] uppercase font-bold block">1. Encrypted Session Key ({oaep.keySizeBytes} B)</span>
                    <p className="text-white font-bold break-all mt-1">{preview(oaep.ciphertextHex, 32, 24)}</p>
                  </div>

                  <div className={clsx('p-3 rounded-xl border transition-all', clampedSub === 1 ? 'bg-[#061B16] border-2 border-neon' : clampedSub > 1 ? 'bg-[#061B16] border-border/60' : 'bg-[#061B16]/40 border-border/30 opacity-45')}>
                    <span className="text-[10px] text-neon uppercase font-bold block">2. Private Key Decrypt m = c^d mod n → EM</span>
                    <p className="text-white font-bold break-all mt-1">{clampedSub >= 1 ? preview(oaep.encodedMessageHex, 24, 16) : '··'}</p>
                    <span className="text-[10px] text-text2">Leading byte 0x00 verified ✓</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className={clsx('p-3 rounded-xl border transition-all', clampedSub === 2 ? 'bg-[#061B16] border-2 border-neon' : clampedSub > 2 ? 'bg-[#061B16] border-border/60' : 'bg-[#061B16]/40 border-border/30 opacity-45')}>
                    <span className="text-[10px] text-[#F59E0B] uppercase font-bold block">3. MGF1 Unmask Seed</span>
                    <p className="text-text2 break-all mt-1">seedMask: {clampedSub >= 2 ? oaep.seedMaskHex : '··'}</p>
                    <p className="text-neon font-bold break-all mt-1">seed: {clampedSub >= 2 ? oaep.seedHex : '··'}</p>
                  </div>

                  <div className={clsx('p-3 rounded-xl border transition-all', clampedSub === 3 ? 'bg-[#061B16] border-2 border-neon' : clampedSub > 3 ? 'bg-[#061B16] border-border/60' : 'bg-[#061B16]/40 border-border/30 opacity-45')}>
                    <span className="text-[10px] text-[#38BDF8] uppercase font-bold block">4. MGF1 Unmask DB</span>
                    <p className="text-text2 break-all mt-1">dbMask: {clampedSub >= 3 ? preview(oaep.dbMaskHex, 16, 12) : '··'}</p>
                    <p className="text-white font-bold break-all mt-1">DB: {clampedSub >= 3 ? preview(oaep.dbHex, 20, 14) : '··'}</p>
                  </div>
                </div>

                <div className={clsx('p-3.5 rounded-xl border-2 transition-all space-y-1.5', clampedSub >= 4 ? 'bg-[#05281e] border-neon shadow-[0_0_18px_rgba(0,255,195,0.22)]' : 'bg-[#061B16]/40 border-border/30 opacity-45')}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] text-neon uppercase font-bold">5. Label Hash Verified &amp; Recovered 256-bit AES Session Key</span>
                    {clampedSub >= 4 && (
                      <span className="px-2 py-0.5 rounded bg-neon/20 text-neon text-[10px] font-bold">
                        lHash′ == lHash ✓ · PS({oaep.psLength}B) == 0 ✓ · 0x01 ✓
                      </span>
                    )}
                  </div>
                  <p className="text-white font-bold break-all">
                    {clampedSub >= 4 ? oaep.sessionKeyHex : '··'}
                  </p>
                </div>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

export default RSAVisualization;
