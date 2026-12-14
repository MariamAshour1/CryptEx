// src/visualizations/SHA256Visualization.tsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { Activity, ArrowRight } from 'lucide-react';
import { type SHA256Step, avalancheDemo, rotr32, sigma0, sigma1 } from '@/algorithms/sha256';

interface SHA256VisualizationProps {
  step: SHA256Step;
  inputMessage: string;
  isFullscreen?: boolean;
  subStep?: number;
  setSubStep?: (val: number | ((prev: number) => number)) => void;
}

const toHex32 = (n: number) => (n >>> 0).toString(16).padStart(8, '0').toUpperCase();
const toHex8 = (n: number) => (n & 0xff).toString(16).padStart(2, '0').toUpperCase();
const toBin8 = (n: number) => (n & 0xff).toString(2).padStart(8, '0');

export function SHA256Visualization({
  step,
  inputMessage,
  isFullscreen: _isFullscreen,
  subStep = 0,
  setSubStep,
}: SHA256VisualizationProps) {
  const [selectedWordIdx, setSelectedWordIdx] = useState<number | null>(16);
  const [selectedBlockIdx, setSelectedBlockIdx] = useState<number>(0);
  const [avalancheInput, setAvalancheInput] = useState(inputMessage ? inputMessage + '!' : 'HELLO WORLD!');
  const [showAvalanche, setShowAvalanche] = useState(false);

  const op = (step.operation || step.id || '').toLowerCase();

  // Compute avalanche live when needed
  const avalancheResult = React.useMemo(() => {
    try {
      return avalancheDemo(inputMessage || 'A', avalancheInput || 'B');
    } catch {
      return null;
    }
  }, [inputMessage, avalancheInput]);

  // Parse 512-bit blocks and their sixteen 32-bit BE words when paddedMessage is available
  const parsedBlocks = React.useMemo(() => {
    if (!step.paddedMessage) return [];
    const buf = step.paddedMessage;
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const numBlocks = Math.floor(buf.length / 64);
    const blocks: number[][] = [];
    for (let b = 0; b < numBlocks; b++) {
      const words: number[] = [];
      for (let w = 0; w < 16; w++) {
        words.push(view.getUint32(b * 64 + w * 4, false));
      }
      blocks.push(words);
    }
    return blocks;
  }, [step.paddedMessage]);

  return (
    <div className="w-full space-y-4">
      {/* ── 1. MESSAGE INPUT & UTF-8 ENCODING ── */}
      {op === 'input' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Input Sub-Step {Math.min(subStep, 2) + 1} of 3
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 && 'Reading raw input message string...'}
                {subStep === 1 && 'Encoding UTF-8 characters into hexadecimal bytes...'}
                {subStep >= 2 && 'Displaying 8-bit binary representation ready for padding.'}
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

          <div className="space-y-2 font-mono">
            <div className="flex justify-between items-center text-xs">
              <span className="text-text2 uppercase font-semibold">Original Input Message</span>
              <span className="text-neon font-bold">{step.inputBytes?.length ?? 0} Bytes ({(step.inputBytes?.length ?? 0) * 8} Bits)</span>
            </div>
            <div
              className={clsx(
                'p-3 rounded-xl border text-sm break-all font-mono transition-all',
                subStep === 0 ? 'bg-[#061B16] border-2 border-neon text-white shadow-[0_0_16px_rgba(0,255,195,0.25)]' : 'bg-[#061B16] border-border text-white'
              )}
            >
              "{inputMessage}"
            </div>
          </div>

          {step.inputBytes && step.inputBytes.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-mono text-text2 uppercase block font-semibold">
                Character → UTF-8 Byte → 8-Bit Binary Stream:
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-1.5 p-2.5 rounded-xl bg-[#061B16] border border-border/50 max-h-48 overflow-y-auto font-mono text-xs">
                {step.inputBytes.map((b, idx) => (
                  <div
                    key={idx}
                    className={clsx(
                      'p-1.5 rounded-lg text-center border transition-all',
                      subStep >= 1 ? 'bg-[#020B09] border-[#00FFC3]/35' : 'bg-[#020B09]/40 border-border/30 opacity-45'
                    )}
                  >
                    <span className="text-[10px] text-[#F59E0B] font-bold block">
                      {b >= 32 && b <= 126 ? `'${String.fromCharCode(b)}'` : `B${idx}`}
                    </span>
                    <span className="text-[#00FFC3] font-bold block text-[11px]">
                      {subStep >= 1 ? `0x${toHex8(b)}` : '··'}
                    </span>
                    <span className="text-[9px] text-[#38BDF8] block">
                      {subStep >= 2 ? toBin8(b) : '········'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── 2. MESSAGE PADDING STEP ── */}
      {op === 'padding' && (() => {
        const msgLen = step.inputBytes?.length ?? 0;
        const paddedLen = step.paddedMessage?.length ?? 64;
        const zeroBytes = Math.max(0, paddedLen - msgLen - 1 - 8);
        const msgBits = msgLen * 8;
        const zeroBits = zeroBytes * 8;
        const totalBits = paddedLen * 8;

        return (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                  Padding Sub-Step {Math.min(subStep, 3) + 1} of 4
                </span>
                <span className="text-text2 text-[11px]">
                  {subStep === 0 && `1. Original Message: ${msgLen} bytes (${msgBits} bits)`}
                  {subStep === 1 && "2. Appending '1' bit delimiter: 0x80 (10000000₂)"}
                  {subStep === 2 && `3. Appending ${zeroBytes} zero bytes (${zeroBits} zero bits) to reach 448 mod 512 bits`}
                  {subStep >= 3 && `4. Appending 64-bit length (${msgBits} bits) → Total ${totalBits} bits (${paddedLen / 64} × 512-bit block)`}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3].map(i => (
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

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 font-mono text-xs">
              <motion.div
                onClick={() => setSubStep?.(0)}
                animate={{ scale: subStep === 0 ? 1.03 : 1 }}
                className={clsx('p-3 rounded-xl cursor-pointer transition-all', subStep === 0 ? 'border-2 border-[#00FFC3] bg-[#00FFC3]/15 shadow-[0_0_15px_#00FFC3]' : 'bg-[#061B16] border border-[#00FFC3]/40')}
              >
                <span className="text-[10px] text-text2 uppercase block">1. Message Data</span>
                <span className="text-white font-bold block mt-1">{msgLen} B ({msgBits} bits)</span>
                <span className="text-[10px] text-[#00FFC3]">Original payload</span>
              </motion.div>

              <motion.div
                onClick={() => setSubStep?.(1)}
                animate={{ scale: subStep === 1 ? 1.03 : 1 }}
                className={clsx('p-3 rounded-xl cursor-pointer transition-all', subStep === 1 ? 'border-2 border-[#38BDF8] bg-[#38BDF8]/15 shadow-[0_0_15px_#38BDF8]' : subStep >= 1 ? 'bg-[#061B16] border border-[#38BDF8]/40' : 'bg-[#061B16]/40 border border-border/30 opacity-40')}
              >
                <span className="text-[10px] text-text2 uppercase block">2. Delimiter Bit '1'</span>
                <span className="text-[#38BDF8] font-bold block mt-1">{subStep >= 1 ? '0x80 (8 bits)' : '··'}</span>
                <span className="text-[10px] text-text2">10000000₂ marker</span>
              </motion.div>

              <motion.div
                onClick={() => setSubStep?.(2)}
                animate={{ scale: subStep === 2 ? 1.03 : 1 }}
                className={clsx('p-3 rounded-xl cursor-pointer transition-all', subStep === 2 ? 'border-2 border-[#F59E0B] bg-[#F59E0B]/15 shadow-[0_0_15px_#F59E0B]' : subStep >= 2 ? 'bg-[#061B16] border border-[#F59E0B]/40' : 'bg-[#061B16]/40 border border-border/30 opacity-40')}
              >
                <span className="text-[10px] text-text2 uppercase block">3. Zero Padding</span>
                <span className="text-[#F59E0B] font-bold block mt-1">{subStep >= 2 ? `${zeroBytes} B (${zeroBits} bits)` : '··'}</span>
                <span className="text-[10px] text-text2">Reaches L ≡ 448 (mod 512)</span>
              </motion.div>

              <motion.div
                onClick={() => setSubStep?.(3)}
                animate={{ scale: subStep >= 3 ? 1.03 : 1 }}
                className={clsx('p-3 rounded-xl cursor-pointer transition-all', subStep >= 3 ? 'border-2 border-neon bg-neon/15 shadow-[0_0_15px_#00FFC3]' : 'bg-[#061B16]/40 border border-border/30 opacity-40')}
              >
                <span className="text-[10px] text-text2 uppercase block">4. 64-Bit BE Length</span>
                <span className="text-neon font-bold block mt-1">{subStep >= 3 ? `8 B (len = ${msgBits})` : '··'}</span>
                <span className="text-[10px] text-text2">Big-endian bit count</span>
              </motion.div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#061B16] border border-border/60 font-mono text-[11px] text-center text-text2">
              Bit Alignment:{' '}
              <strong className="text-[#00FFC3]">{msgBits}</strong> +{' '}
              <strong className="text-[#38BDF8]">{subStep >= 1 ? 8 : '?'}</strong> +{' '}
              <strong className="text-[#F59E0B]">{subStep >= 2 ? zeroBits : '?'}</strong> +{' '}
              <strong className="text-neon">{subStep >= 3 ? 64 : '?'}</strong> ={' '}
              <strong className="text-white">{subStep >= 3 ? `${totalBits} bits (${paddedLen / 64} × 512-bit block)` : '···'}</strong>
            </div>

            {step.paddedMessage && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-text2 uppercase block font-semibold">
                  Padded Buffer ({paddedLen} Bytes):
                </span>
                <div className="flex flex-wrap gap-1 p-2.5 rounded-xl bg-[#020B09] border border-border/50 max-h-36 overflow-y-auto font-mono text-[11px]">
                  {Array.from(step.paddedMessage).map((b, idx) => {
                    const isMsg = idx < msgLen;
                    const isOne = idx === msgLen;
                    const isLen = idx >= paddedLen - 8;
                    const isZero = !isMsg && !isOne && !isLen;
                    const isVisible = isMsg || (isOne && subStep >= 1) || (isZero && subStep >= 2) || (isLen && subStep >= 3);

                    return (
                      <span
                        key={idx}
                        className={clsx(
                          'px-1.5 py-0.5 rounded font-bold transition-all',
                          isMsg
                            ? 'bg-[#00FFC3]/15 text-[#00FFC3] border border-[#00FFC3]/30'
                            : isOne && isVisible
                            ? 'bg-[#38BDF8]/25 text-[#38BDF8] border border-[#38BDF8]/60 shadow-[0_0_8px_#38BDF8]'
                            : isLen && isVisible
                            ? 'bg-neon/25 text-white border border-neon/50 shadow-[0_0_8px_#00FFC3]'
                            : isZero && isVisible
                            ? 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30'
                            : 'bg-[#061B16] text-text2/20 border border-border/20'
                        )}
                      >
                        {isVisible ? toHex8(b) : '··'}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── 3. 512-BIT BLOCK PARSING (REAL WORDS) ── */}
      {op === 'blocks' && (() => {
        const activeBlock = parsedBlocks[Math.min(selectedBlockIdx, Math.max(0, parsedBlocks.length - 1))] || [];
        return (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                  Block Parsing Sub-Step {Math.min(subStep, 2) + 1} of 3
                </span>
                <span className="text-text2 text-[11px]">
                  {subStep === 0 && `Dividing padded stream into ${parsedBlocks.length} × 512-bit block(s)...`}
                  {subStep === 1 && 'Extracting first 8 big-endian 32-bit words (W₀–W₇)...'}
                  {subStep >= 2 && 'All sixteen 32-bit block words (W₀–W₁₅) parsed for schedule expansion.'}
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

            {parsedBlocks.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="text-text2">512-bit Message Blocks:</span>
                {parsedBlocks.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedBlockIdx(idx)}
                    className={clsx(
                      'px-3 py-1 rounded-lg border font-bold transition-all',
                      selectedBlockIdx === idx ? 'border-neon bg-neon/15 text-neon' : 'border-border bg-[#061B16] text-text2 hover:text-white'
                    )}
                  >
                    Block {idx + 1} (512 bits)
                  </button>
                ))}
              </div>
            )}

            <div className="p-4 rounded-xl bg-[#061B16] border border-border space-y-3 font-mono text-xs">
              <div className="flex justify-between items-center text-[11px] text-text2">
                <span>Block #{selectedBlockIdx + 1} — Sixteen 32-Bit Words (512 Bits Total)</span>
                <span className="text-neon font-bold">Big-Endian Byte Order</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeBlock.map((word, idx) => {
                  const isVisible = subStep === 0 ? idx < 4 : subStep === 1 ? idx < 12 : true;
                  return (
                    <div
                      key={idx}
                      className={clsx(
                        'p-2.5 rounded-lg border transition-all',
                        isVisible ? 'bg-[#020B09] border-[#00FFC3]/45' : 'bg-[#020B09]/40 border-border/30 opacity-35'
                      )}
                    >
                      <div className="flex justify-between text-[10px] text-text2 mb-0.5">
                        <span className="font-bold text-neon">W[{idx}]</span>
                        <span>32 bits</span>
                      </div>
                      <div className="font-bold text-white text-xs">
                        {isVisible ? `0x${toHex32(word)}` : '········'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── 4. INITIAL HASH VALUES ── */}
      {(op === 'init' || op === 'init-hash') && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Register Init {Math.min(subStep, 3) + 1} of 4
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 && 'Initializing H₀, H₁ (fractional bits of √2, √3)...'}
                {subStep === 1 && 'Initializing H₂, H₃ (fractional bits of √5, √7)...'}
                {subStep === 2 && 'Initializing H₄, H₅ (fractional bits of √11, √13)...'}
                {subStep >= 3 && 'Initializing H₆, H₇ (fractional bits of √17, √19)...'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3].map(i => (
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

          {step.registers && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
              {Object.entries(step.registers).map(([reg, val], idx) => {
                const primes = [2, 3, 5, 7, 11, 13, 17, 19];
                const regGroup = Math.floor(idx / 2);
                const isRevealed = subStep >= regGroup;
                const isCurrent = subStep === regGroup;

                return (
                  <motion.div
                    key={reg}
                    onClick={() => setSubStep?.(regGroup)}
                    animate={{ scale: isCurrent ? 1.04 : 1 }}
                    className={clsx(
                      'p-3 rounded-xl text-center transition-all duration-300 cursor-pointer',
                      isCurrent
                        ? 'border-2 border-neon bg-neon/15 shadow-[0_0_15px_rgba(0,255,195,0.35)]'
                        : isRevealed
                        ? 'border border-[#00FFC3]/35 bg-[#061B16]'
                        : 'border border-border/30 bg-[#061B16]/30 opacity-40'
                    )}
                  >
                    <div className="flex items-center justify-between text-[10px] text-text2 mb-1">
                      <span className="uppercase font-bold text-neon">H{idx} ({reg})</span>
                      <span>frac(√{primes[idx]})</span>
                    </div>
                    <span className="text-sm font-bold text-white tracking-wider block">
                      {isRevealed ? `0x${toHex32(val)}` : '········'}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── 5. MESSAGE SCHEDULE EXPANSION W[0..63] WITH LIVE CALCULATION INSPECTOR ── */}
      {op === 'schedule' && step.schedule && (() => {
        const inspectIdx = selectedWordIdx !== null && selectedWordIdx >= 0 && selectedWordIdx < 64 ? selectedWordIdx : 16;
        const depIndices = inspectIdx >= 16 ? [inspectIdx - 2, inspectIdx - 7, inspectIdx - 15, inspectIdx - 16] : [];
        const s1Val = inspectIdx >= 16 ? sigma1(step.schedule[inspectIdx - 2]) : 0;
        const s0Val = inspectIdx >= 16 ? sigma0(step.schedule[inspectIdx - 15]) : 0;

        return (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                  Schedule Expansion {Math.min(subStep, 2) + 1} of 3
                </span>
                <span className="text-text2 text-[11px]">
                  {subStep === 0 && 'W₀–W₁₅ copied directly from the 512-bit block...'}
                  {subStep === 1 && 'Computing σ₀ and σ₁ rotations/shifts to expand W₁₆–W₆₃...'}
                  {subStep >= 2 && 'All 64 schedule words computed. Click any W[t] to trace its formula!'}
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

            {/* 64 words grid */}
            <div className="space-y-2 font-mono">
              <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                <span className="text-text2 uppercase font-semibold">
                  Message Schedule Array W[0..63] (Click any word to inspect calculation)
                </span>
                <span className="text-[11px] text-text2">
                  <span className="text-[#00FFC3]">W₀–W₁₅</span>: Block | <span className="text-[#38BDF8]">W₁₆–W₆₃</span>: Expanded | <span className="text-[#F59E0B]">Source Words</span>
                </span>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 max-h-48 overflow-y-auto p-2 rounded-xl bg-[#020B09] border border-border/60 text-[11px]">
                {step.schedule.map((word, idx) => {
                  const isOriginal = idx < 16;
                  const isVisible = isOriginal || subStep >= 2 || (subStep === 1 && idx === 16);
                  const isSelected = inspectIdx === idx;
                  const isDep = depIndices.includes(idx);

                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedWordIdx(idx)}
                      className={clsx(
                        'p-1.5 rounded text-left transition-all cursor-pointer',
                        isSelected
                          ? 'bg-neon text-bg font-bold scale-105 shadow-[0_0_10px_#00FFC3] z-10'
                          : isDep
                          ? 'bg-[#F59E0B]/25 text-[#F59E0B] border-2 border-[#F59E0B]'
                          : isOriginal
                          ? 'bg-[#00FFC3]/15 text-[#00FFC3] border border-[#00FFC3]/30 hover:bg-[#00FFC3]/25'
                          : isVisible
                          ? 'bg-[#061B16] text-[#38BDF8] border border-[#38BDF8]/30 hover:border-[#38BDF8]/60'
                          : 'bg-[#020B09]/40 text-text2/20 border border-border/20'
                      )}
                    >
                      <div className="text-[9px] opacity-80">W[{idx}]</div>
                      <div className="font-bold truncate">{isVisible ? toHex32(word) : '········'}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Word Calculation Inspector */}
            <div className="p-3.5 rounded-xl bg-[#061B16] border border-neon/40 font-mono text-xs space-y-2.5">
              <div className="flex flex-wrap justify-between items-center border-b border-border/50 pb-2 gap-2">
                <span className="text-neon font-bold uppercase text-[11px]">
                  Live Word Calculation: W[{inspectIdx}] = 0x{toHex32(step.schedule[inspectIdx])}
                </span>
                <span className="text-[10px] text-text2">
                  {inspectIdx < 16 ? `Copied directly from Block Bytes ${inspectIdx * 4}–${inspectIdx * 4 + 3}` : `σ₁(W[${inspectIdx - 2}]) + W[${inspectIdx - 7}] + σ₀(W[${inspectIdx - 15}]) + W[${inspectIdx - 16}] mod 2³²`}
                </span>
              </div>

              {inspectIdx >= 16 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-[#020B09] border border-[#38BDF8]/40 space-y-1">
                    <span className="text-[#38BDF8] font-bold block">
                      σ₀(W[{inspectIdx - 15}]) = 0x{toHex32(s0Val)}
                    </span>
                    <div className="text-text2">
                      ROTR⁷({toHex32(step.schedule[inspectIdx - 15])}) = {toHex32(rotr32(step.schedule[inspectIdx - 15], 7))}
                    </div>
                    <div className="text-text2">
                      ROTR¹⁸ = {toHex32(rotr32(step.schedule[inspectIdx - 15], 18))} | SHR³ = {toHex32(step.schedule[inspectIdx - 15] >>> 3)}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#020B09] border border-[#00FFC3]/40 space-y-1">
                    <span className="text-[#00FFC3] font-bold block">
                      σ₁(W[{inspectIdx - 2}]) = 0x{toHex32(s1Val)}
                    </span>
                    <div className="text-text2">
                      ROTR¹⁷({toHex32(step.schedule[inspectIdx - 2])}) = {toHex32(rotr32(step.schedule[inspectIdx - 2], 17))}
                    </div>
                    <div className="text-text2">
                      ROTR¹⁹ = {toHex32(rotr32(step.schedule[inspectIdx - 2], 19))} | SHR¹⁰ = {toHex32(step.schedule[inspectIdx - 2] >>> 10)}
                    </div>
                  </div>

                  <div className="md:col-span-2 p-2.5 rounded-lg bg-[#05281e] border border-neon/40 flex flex-wrap items-center justify-center gap-1.5 text-xs">
                    <span className="text-[#00FFC3] font-bold">{toHex32(s1Val)}</span>
                    <span className="text-text2">+</span>
                    <span className="text-[#F59E0B] font-bold">{toHex32(step.schedule[inspectIdx - 7])}</span>
                    <span className="text-text2">+</span>
                    <span className="text-[#38BDF8] font-bold">{toHex32(s0Val)}</span>
                    <span className="text-text2">+</span>
                    <span className="text-[#F59E0B] font-bold">{toHex32(step.schedule[inspectIdx - 16])}</span>
                    <span className="text-neon font-black">≡</span>
                    <span className="text-white font-black bg-neon/20 px-2 py-0.5 rounded border border-neon/50">
                      0x{toHex32(step.schedule[inspectIdx])}
                    </span>
                    <span className="text-text2 text-[10px]">(mod 2³²)</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ── 6. COMPRESSION ROUND (ALL 64 ROUNDS WITH FULL INTERMEDIATE FLOW) ── */}
      {op === 'round' && step.roundDetail && (() => {
        const rd = step.roundDetail;
        const prev = rd.prevRegisters;
        const next = step.registers!;
        const s0_r2 = rotr32(prev.a, 2);
        const s0_r13 = rotr32(prev.a, 13);
        const s0_r22 = rotr32(prev.a, 22);
        const s1_r6 = rotr32(prev.e, 6);
        const s1_r11 = rotr32(prev.e, 11);
        const s1_r25 = rotr32(prev.e, 25);

        return (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
            {/* Sub-step indicator bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                  Round {rd.t + 1}/64 — Step {subStep + 1} of 5
                </span>
                <span className="text-text2 text-[11px]">
                  {subStep === 0 && `1. Inputs: Loading W[${rd.t}] = 0x${toHex32(rd.Wt)} & K[${rd.t}] = 0x${toHex32(rd.Kt)}`}
                  {subStep === 1 && '2. Bitwise Mixing: Computing Ch(e,f,g) & Maj(a,b,c)...'}
                  {subStep === 2 && '3. Rotations: Computing Σ₀(a) & Σ₁(e)...'}
                  {subStep === 3 && '4. Temp Sums: Computing T₁ and T₂ modulo 2³²...'}
                  {subStep >= 4 && '5. State Shift: a = T₁ + T₂, e = d + T₁, cascade shift!'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3, 4].map(i => (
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

            {/* Round Constants Inputs Bar (W[t] & K[t]) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
              <div
                onClick={() => setSubStep?.(0)}
                className={clsx(
                  'p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all',
                  subStep === 0 ? 'border-2 border-[#F59E0B] bg-[#F59E0B]/15 shadow-[0_0_12px_rgba(245,158,11,0.3)]' : 'bg-[#061B16] border-[#F59E0B]/40'
                )}
              >
                <span className="text-[#F59E0B] font-bold">Message Word W[{rd.t}]</span>
                <span className="text-white font-bold">0x{toHex32(rd.Wt)}</span>
              </div>
              <div
                onClick={() => setSubStep?.(0)}
                className={clsx(
                  'p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all',
                  subStep === 0 ? 'border-2 border-[#c084fc] bg-[#a855f7]/15 shadow-[0_0_12px_rgba(168,85,247,0.3)]' : 'bg-[#061B16] border-[#a855f7]/40'
                )}
              >
                <span className="text-[#c084fc] font-bold">Round Constant K[{rd.t}]</span>
                <span className="text-white font-bold">0x{toHex32(rd.Kt)}</span>
              </div>
            </div>

            {/* Bitwise & Rotation Intermediate Equations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono text-xs">
              <div
                onClick={() => setSubStep?.(1)}
                className={clsx(
                  'p-2.5 rounded-xl cursor-pointer transition-all space-y-1',
                  subStep === 1 ? 'border-2 border-[#00FFC3] bg-[#00FFC3]/15 shadow-[0_0_12px_#00FFC3]' : subStep >= 1 ? 'bg-[#061B16] border border-border/60' : 'bg-[#061B16]/40 border border-border/30 opacity-40'
                )}
              >
                <span className="text-[10px] text-text2 block">Ch(e, f, g) = (e∧f) ⊕ (¬e∧g)</span>
                <span className="text-[#00FFC3] font-bold text-sm block">{subStep >= 1 ? `0x${toHex32(rd.ch)}` : '········'}</span>
                <span className="text-[9px] text-text2/80 block truncate">e={toHex32(prev.e)} f={toHex32(prev.f)}</span>
              </div>

              <div
                onClick={() => setSubStep?.(1)}
                className={clsx(
                  'p-2.5 rounded-xl cursor-pointer transition-all space-y-1',
                  subStep === 1 ? 'border-2 border-[#38BDF8] bg-[#38BDF8]/15 shadow-[0_0_12px_#38BDF8]' : subStep >= 1 ? 'bg-[#061B16] border border-border/60' : 'bg-[#061B16]/40 border border-border/30 opacity-40'
                )}
              >
                <span className="text-[10px] text-text2 block">Maj(a, b, c) = (a∧b)⊕(a∧c)⊕(b∧c)</span>
                <span className="text-[#38BDF8] font-bold text-sm block">{subStep >= 1 ? `0x${toHex32(rd.maj)}` : '········'}</span>
                <span className="text-[9px] text-text2/80 block truncate">a={toHex32(prev.a)} b={toHex32(prev.b)}</span>
              </div>

              <div
                onClick={() => setSubStep?.(2)}
                className={clsx(
                  'p-2.5 rounded-xl cursor-pointer transition-all space-y-1',
                  subStep === 2 ? 'border-2 border-[#F59E0B] bg-[#F59E0B]/15 shadow-[0_0_12px_#F59E0B]' : subStep >= 2 ? 'bg-[#061B16] border border-border/60' : 'bg-[#061B16]/40 border border-border/30 opacity-40'
                )}
              >
                <span className="text-[10px] text-text2 block">Σ₀(a) = ROTR²⊕ROTR¹³⊕ROTR²²</span>
                <span className="text-[#F59E0B] font-bold text-sm block">{subStep >= 2 ? `0x${toHex32(rd.sigma0)}` : '········'}</span>
                <span className="text-[9px] text-text2/80 block truncate">
                  {subStep >= 2 ? `${toHex32(s0_r2)}⊕${toHex32(s0_r13)}⊕${toHex32(s0_r22)}` : '··'}
                </span>
              </div>

              <div
                onClick={() => setSubStep?.(2)}
                className={clsx(
                  'p-2.5 rounded-xl cursor-pointer transition-all space-y-1',
                  subStep === 2 ? 'border-2 border-[#F59E0B] bg-[#F59E0B]/15 shadow-[0_0_12px_#F59E0B]' : subStep >= 2 ? 'bg-[#061B16] border border-border/60' : 'bg-[#061B16]/40 border border-border/30 opacity-40'
                )}
              >
                <span className="text-[10px] text-text2 block">Σ₁(e) = ROTR⁶⊕ROTR¹¹⊕ROTR²⁵</span>
                <span className="text-[#F59E0B] font-bold text-sm block">{subStep >= 2 ? `0x${toHex32(rd.sigma1)}` : '········'}</span>
                <span className="text-[9px] text-text2/80 block truncate">
                  {subStep >= 2 ? `${toHex32(s1_r6)}⊕${toHex32(s1_r11)}⊕${toHex32(s1_r25)}` : '··'}
                </span>
              </div>
            </div>

            {/* Temporary Values T1 & T2 with Full Sum Operands */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
              <div
                onClick={() => setSubStep?.(3)}
                className={clsx(
                  'p-3 rounded-xl cursor-pointer transition-all space-y-1',
                  subStep === 3 ? 'border-2 border-neon bg-neon/15 shadow-[0_0_16px_rgba(0,255,195,0.3)]' : subStep >= 3 ? 'bg-[#061B16] border border-[#00FFC3]/40' : 'bg-[#061B16]/40 border border-border/30 opacity-40'
                )}
              >
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-text2 uppercase font-bold">T₁ = h + Σ₁(e) + Ch + K[{rd.t}] + W[{rd.t}]</span>
                  <span className="text-[#00FFC3] font-black text-sm">{subStep >= 3 ? `0x${toHex32(rd.T1)}` : '········'}</span>
                </div>
                <div className="text-[10px] text-text2/90 truncate">
                  {subStep >= 3 ? `${toHex32(prev.h)} + ${toHex32(rd.sigma1)} + ${toHex32(rd.ch)} + ${toHex32(rd.Kt)} + ${toHex32(rd.Wt)} mod 2³²` : 'Pending addition...'}
                </div>
              </div>

              <div
                onClick={() => setSubStep?.(3)}
                className={clsx(
                  'p-3 rounded-xl cursor-pointer transition-all space-y-1',
                  subStep === 3 ? 'border-2 border-[#38BDF8] bg-[#38BDF8]/15 shadow-[0_0_16px_rgba(56,189,248,0.3)]' : subStep >= 3 ? 'bg-[#061B16] border border-[#38BDF8]/40' : 'bg-[#061B16]/40 border border-border/30 opacity-40'
                )}
              >
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-text2 uppercase font-bold">T₂ = Σ₀(a) + Maj(a,b,c)</span>
                  <span className="text-[#38BDF8] font-black text-sm">{subStep >= 3 ? `0x${toHex32(rd.T2)}` : '········'}</span>
                </div>
                <div className="text-[10px] text-text2/90 truncate">
                  {subStep >= 3 ? `${toHex32(rd.sigma0)} + ${toHex32(rd.maj)} mod 2³²` : 'Pending addition...'}
                </div>
              </div>
            </div>

            {/* Working Registers Before -> Shift Flow -> After */}
            <div className="space-y-2 font-mono">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text2 uppercase font-semibold">Working Variables State Transition (Before → After Round {rd.t + 1})</span>
                <span className={clsx('text-[11px] font-bold', subStep >= 4 ? 'text-neon' : 'text-text2')}>
                  {subStep >= 4 ? 'Shifted & Updated (a = T₁+T₂, e = d+T₁)' : 'Pre-shift working values'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2 text-center">
                {(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const).map(reg => {
                  const beforeVal = prev[reg];
                  const afterVal = next[reg];
                  const isShifted = subStep >= 4;
                  const sourceNote =
                    reg === 'a' ? 'T₁+T₂' :
                    reg === 'e' ? 'd+T₁' :
                    reg === 'b' ? '←a' :
                    reg === 'c' ? '←b' :
                    reg === 'd' ? '←c' :
                    reg === 'f' ? '←e' :
                    reg === 'g' ? '←f' : '←g';

                  return (
                    <motion.div
                      key={reg}
                      onClick={() => setSubStep?.(4)}
                      animate={{ scale: isShifted && (reg === 'a' || reg === 'e') ? 1.04 : 1 }}
                      className={clsx(
                        'p-2 rounded-xl border transition-all cursor-pointer',
                        isShifted && reg === 'a'
                          ? 'bg-[#00FFC3]/20 border-2 border-neon shadow-[0_0_12px_rgba(0,255,195,0.35)]'
                          : isShifted && reg === 'e'
                          ? 'bg-[#38BDF8]/20 border-2 border-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                          : 'bg-[#061B16] border-border/60'
                      )}
                    >
                      <div className="flex items-center justify-between text-[9px] uppercase font-bold mb-1">
                        <span className="text-white">{reg}</span>
                        <span className={reg === 'a' ? 'text-neon' : reg === 'e' ? 'text-[#38BDF8]' : 'text-text2'}>{sourceNote}</span>
                      </div>
                      <div className="text-[10px] text-text2/75 line-through">{toHex32(beforeVal)}</div>
                      <div className={clsx('text-xs font-bold mt-0.5', isShifted ? 'text-white' : 'text-text2/40')}>
                        {isShifted ? toHex32(afterVal) : '········'}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── 7. UPDATE HASH STATE (DAVIES-MEYER H_prev + reg = H_new) ── */}
      {op === 'update' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Davies-Meyer Update {Math.min(subStep, 1) + 1} of 2
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 ? 'Reading previous hash state H₀..H₇ and Round 64 registers a..h...' : 'Computing H[i] = (H[i] + working[i]) mod 2³²...'}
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

          {step.registers && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
              {(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const).map((reg, idx) => {
                const newVal = step.registers![reg];
                const prevH = step.prevHashState?.[idx];
                const compVal = step.compressedRegisters?.[reg];

                return (
                  <div
                    key={reg}
                    onClick={() => setSubStep?.(1)}
                    className={clsx(
                      'p-3 rounded-xl transition-all cursor-pointer space-y-1',
                      subStep >= 1 ? 'border-2 border-neon bg-[#05281e] shadow-[0_0_14px_rgba(0,255,195,0.25)]' : 'border border-border/50 bg-[#061B16]'
                    )}
                  >
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-neon font-bold">H[{idx}]</span>
                      <span className="text-text2">+ {reg} (mod 2³²)</span>
                    </div>
                    {prevH !== undefined && compVal !== undefined && (
                      <div className="text-[10px] text-text2">
                        {toHex32(prevH)} + {toHex32(compVal)}
                      </div>
                    )}
                    <div className="text-sm font-black text-white pt-0.5">
                      = {subStep >= 1 ? `0x${toHex32(newVal)}` : '········'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-xs font-mono text-text2 leading-relaxed">
            Adding the compressed working registers back to the incoming hash state prevents inversion and links sequential 512-bit blocks together.
          </p>
        </div>
      )}

      {/* ── 8. FINAL HASH OUTPUT (HEX + 256-BIT BINARY) ── */}
      {op === 'output' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Digest Assembly {Math.min(subStep, 1) + 1} of 2
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0 ? 'Reading eight 32-bit state words H₀..H₇...' : 'Concatenated 256-bit SHA-256 Digest (64 Hex Characters)'}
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

          {step.registers && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2 font-mono text-center">
              {Object.values(step.registers).map((val, idx) => (
                <div key={idx} className="p-2 rounded-lg bg-[#061B16] border border-[#00FFC3]/40">
                  <span className="text-[9px] text-text2 block">H{idx}</span>
                  <span className="text-xs font-bold text-[#00FFC3]">{toHex32(val)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-center">
            <ArrowRight className="text-neon rotate-90" size={18} />
          </div>

          <div
            className={clsx(
              'p-4 rounded-xl border-2 transition-all duration-300 space-y-2',
              subStep >= 1 ? 'border-neon bg-[#061B16] shadow-[0_0_22px_rgba(0,255,195,0.28)]' : 'border-border/60 bg-[#061B16]'
            )}
          >
            <span className="text-[10px] font-mono text-text2 uppercase block font-semibold">
              Final 256-Bit Hexadecimal Digest (64 Hex Characters):
            </span>
            <p className="font-mono text-sm sm:text-base font-black text-neon break-all tracking-wider">
              {subStep >= 1 ? (step.outputHex ?? '—') : '································································'}
            </p>
            {subStep >= 1 && step.registers && (
              <div className="pt-2 border-t border-border/40">
                <span className="text-[10px] font-mono text-text2 uppercase block mb-1">256-Bit Binary Representation:</span>
                <div className="font-mono text-[10px] text-[#38BDF8] break-all leading-relaxed">
                  {Object.values(step.registers).map(v => (v >>> 0).toString(2).padStart(32, '0')).join(' ')}
                </div>
              </div>
            )}
          </div>

          <div>
            <button
              onClick={() => setShowAvalanche(prev => !prev)}
              className="btn-secondary w-full text-xs font-mono py-2.5 flex items-center justify-center gap-2"
            >
              <Activity size={14} />
              {showAvalanche ? 'Hide Avalanche Effect Test' : 'Test Avalanche Effect (Flip 1 Bit)'}
            </button>
          </div>
        </div>
      )}

      {/* ── 9. AVALANCHE EFFECT DEMO SECTION ── */}
      {(showAvalanche || op === 'oneway') && avalancheResult && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#38BDF8]/40 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-border/50 font-mono text-xs">
            <span className="text-[#38BDF8] font-bold uppercase tracking-wider flex items-center gap-2">
              <Activity size={14} /> SHA-256 Avalanche Effect Demonstration
            </span>
            <span className="text-neon font-bold">
              {avalancheResult.diffPercent}% of bits flipped!
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 rounded-lg bg-[#061B16] border border-border">
              <span className="text-text2 text-[10px] block">Input A (Original):</span>
              <span className="text-white font-bold truncate block mt-0.5">"{inputMessage}"</span>
            </div>

            <div className="p-3 rounded-lg bg-[#061B16] border border-border">
              <span className="text-text2 text-[10px] block">Input B (Modified):</span>
              <input
                type="text"
                className="w-full bg-[#020B09] border border-border/60 text-neon rounded px-2 py-0.5 mt-0.5 font-mono text-xs"
                value={avalancheInput}
                onChange={e => setAvalancheInput(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#061B16] border border-neon/30 font-mono text-xs">
            <div>
              <span className="text-text2 text-[10px] block">Differing Bits:</span>
              <span className="text-neon font-bold text-lg">{avalancheResult.diffCount} / 256</span>
            </div>
            <div className="text-right">
              <span className="text-text2 text-[10px] block">Avalanche Percentage:</span>
              <span className="text-2xl font-black text-white">{avalancheResult.diffPercent}%</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-mono text-text2 uppercase block">
              256-Bit Difference Map (<span className="text-failure font-bold">Red</span> = Flipped, <span className="text-text2/40">Grey</span> = Unchanged):
            </span>
            <div className="flex flex-wrap gap-1 p-2 rounded-xl bg-[#020B09] border border-border/50 max-h-28 overflow-y-auto">
              {Array.from({ length: 256 }).map((_, idx) => {
                const isDiff = avalancheResult.diffPositions.includes(idx);
                return (
                  <span
                    key={idx}
                    className={clsx(
                      'w-2 h-2 rounded-sm transition-all',
                      isDiff ? 'bg-failure shadow-[0_0_6px_#ff0055]' : 'bg-slate-700/40'
                    )}
                    title={`Bit #${idx}: ${isDiff ? 'DIFFERS' : 'MATCHES'}`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SHA256Visualization;
