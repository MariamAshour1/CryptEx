// src/visualizations/AESVisualization.tsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { SBOX, INV_SBOX, mul2, mul3, gmul, type AESStep } from '@/algorithms/aes';
import { Maximize2, Minimize2, Eye, EyeOff } from 'lucide-react';

const toHex = (n: number) => (n ?? 0).toString(16).padStart(2, '0').toUpperCase();
const toBin = (n: number) => (n ?? 0).toString(2).padStart(8, '0');

interface AESVisualizationProps {
  step: AESStep;
  opMode: 'encrypt' | 'decrypt';
  hoveredCell: number | null;
  setHoveredCell: (idx: number | null) => void;
  isFullscreen?: boolean;
  setIsFullscreen?: (val: boolean | ((prev: boolean) => boolean)) => void;
  subStep?: number;
  setSubStep?: (val: number | ((prev: number) => number)) => void;
}

/** Row highlight color definitions for ShiftRows */
const ROW_COLORS = [
  { border: 'border-slate-500/40', bg: 'bg-slate-500/10', text: 'text-slate-300', glow: '' },
  { border: 'border-[#00FFC3]', bg: 'bg-[#00FFC3]/15', text: 'text-[#00FFC3]', glow: 'shadow-[0_0_10px_rgba(0,255,195,0.3)]' },
  { border: 'border-[#38BDF8]', bg: 'bg-[#38BDF8]/15', text: 'text-[#38BDF8]', glow: 'shadow-[0_0_10px_rgba(56,189,248,0.3)]' },
  { border: 'border-[#F59E0B]', bg: 'bg-[#F59E0B]/15', text: 'text-[#F59E0B]', glow: 'shadow-[0_0_10px_rgba(245,158,11,0.3)]' },
];

/** 16×16 AES S-Box Matrix Display with Real-Time Coordinate Lookup */
function SBox16x16Grid({
  activeByte,
  isDecrypt = false,
}: {
  activeByte: number | null;
  isDecrypt?: boolean;
}) {
  const table = isDecrypt ? INV_SBOX : SBOX;
  const activeRow = activeByte !== null ? (activeByte >> 4) & 0x0f : null;
  const activeCol = activeByte !== null ? activeByte & 0x0f : null;
  const activeVal = activeByte !== null ? table[activeByte] : null;

  const hexLabels = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F'];

  return (
    <div className="p-3 sm:p-4 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_20px_rgba(0,0,0,0.6)] space-y-3">
      {/* Header and Lookup Breakdown */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/50 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#00FFC3] uppercase tracking-wider text-[11px]">
            {isDecrypt ? 'AES Inverse S-Box (16×16 Table - 256 Entries)' : 'AES S-Box Matrix (16×16 Table - 256 Entries)'}
          </span>
          {activeByte !== null && (
            <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30">
              Active: 0x{toHex(activeByte)}
            </span>
          )}
        </div>
        {activeByte !== null && activeVal !== null && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] bg-[#061B16] px-2.5 py-1 rounded-lg border border-border">
            <span className="text-text2">
              Row: <strong className="text-[#F59E0B]">0x{activeRow?.toString(16).toUpperCase()}</strong>
            </span>
            <span className="text-text2">
              Col: <strong className="text-[#38BDF8]">0x{activeCol?.toString(16).toUpperCase()}</strong>
            </span>
            <span className="text-neon font-black">➔</span>
            <span className="text-[#00FFC3] font-bold">
              Entry: <strong>0x{toHex(activeVal)}</strong>
            </span>
          </div>
        )}
      </div>

      {/* 16x16 Table Grid with Column and Row Headers */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-block min-w-full">
          {/* Column Headers */}
          <div className="flex items-center gap-1 mb-1 font-mono text-[9px]">
            <div className="w-5 text-center text-text2/50 font-bold shrink-0">R\C</div>
            <div className="grid gap-1 flex-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
              {hexLabels.map((ch, c) => (
                <div
                  key={`col-hdr-${c}`}
                  className={clsx(
                    'h-4 sm:h-5 flex items-center justify-center rounded font-bold transition-all text-center',
                    activeCol === c
                      ? 'bg-[#38BDF8] text-black shadow-[0_0_8px_#38BDF8] scale-110 z-10'
                      : 'text-text2/60 bg-bg2/40'
                  )}
                >
                  {ch}
                </div>
              ))}
            </div>
          </div>

          {/* 16 Rows */}
          <div className="space-y-1 font-mono text-[8px] sm:text-[9px]">
            {hexLabels.map((rh, r) => (
              <div key={`row-${r}`} className="flex items-center gap-1">
                {/* Row Header */}
                <div
                  className={clsx(
                    'w-5 h-4 sm:h-5 flex items-center justify-center rounded font-bold shrink-0 transition-all text-center',
                    activeRow === r
                      ? 'bg-[#F59E0B] text-black shadow-[0_0_8px_#F59E0B] scale-110 z-10'
                      : 'text-text2/60 bg-bg2/40'
                  )}
                >
                  {rh}
                </div>

                {/* 16 Cells in this Row */}
                <div className="grid gap-1 flex-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
                  {hexLabels.map((ch, c) => {
                    const idx = r * 16 + c;
                    const val = table[idx];
                    const isTarget = activeRow === r && activeCol === c;
                    const isRowMatch = activeRow === r;
                    const isColMatch = activeCol === c;

                    return (
                      <div
                        key={`cell-${r}-${c}`}
                        className={clsx(
                          'h-4 sm:h-5 flex items-center justify-center rounded select-none transition-all text-center',
                          isTarget
                            ? 'bg-[#00FFC3] text-black font-black scale-125 shadow-[0_0_14px_#00FFC3] z-20 border border-white'
                            : isRowMatch || isColMatch
                            ? 'bg-[#00FFC3]/15 text-white border border-[#00FFC3]/40 font-semibold'
                            : 'bg-[#020B09]/80 text-text2/50 border border-border/30 hover:text-white'
                        )}
                        title={`SBOX[0x${rh}][0x${ch}] = 0x${toHex(val)}`}
                      >
                        {toHex(val)}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 4×4 State Matrix Grid with Progressive Sub-Step Visibility */
function StateMatrixGrid({
  bytes,
  prevBytes,
  label,
  sublabel,
  activeCol = null,
  activeRow = null,
  activeByteIdx = null,
  accent = 'neon',
  onHoverCell,
  onClickCell,
  hoveredIdx,
  isTransformed = false,
  operation = '',
  isDecrypt = false,
  visibleUpToIdx = null,
  visibleUpToRow = null,
  visibleUpToCol = null,
}: {
  bytes: Uint8Array | number[];
  prevBytes?: Uint8Array | number[];
  label: string;
  sublabel?: string;
  activeCol?: number | null;
  activeRow?: number | null;
  activeByteIdx?: number | null;
  accent?: 'neon' | 'accent' | 'dim';
  onHoverCell?: (idx: number | null) => void;
  onClickCell?: (idx: number) => void;
  hoveredIdx?: number | null;
  isTransformed?: boolean;
  operation?: string;
  isDecrypt?: boolean;
  visibleUpToIdx?: number | null;
  visibleUpToRow?: number | null;
  visibleUpToCol?: number | null;
}) {
  const isShiftRows = operation === 'shiftrows' || operation === 'invshiftrows';
  const isSubBytes = operation === 'subbytes' || operation === 'invsubbytes';

  return (
    <div className="flex flex-col items-center">
      <div className="text-center mb-1.5">
        <span
          className={clsx(
            'text-[11px] font-mono font-bold tracking-wider uppercase block',
            accent === 'neon' ? 'text-[#00FFC3]' : accent === 'accent' ? 'text-[#00DDAA]' : 'text-text2'
          )}
        >
          {label}
        </span>
        {sublabel && <span className="text-[9px] font-mono text-text2/70 block">{sublabel}</span>}
      </div>

      {/* Column indicators */}
      <div className="flex items-center gap-1.5 w-full mb-1">
        {isShiftRows && <span className="w-10 text-[8px] font-mono text-transparent shrink-0">R#</span>}
        <div className="grid grid-cols-4 gap-1.5 flex-1 text-center font-mono text-[9px]">
          {['C0', 'C1', 'C2', 'C3'].map((c, i) => (
            <span
              key={c}
              className={clsx(
                'py-0.5 rounded transition-colors',
                activeCol === i ? 'text-[#00FFC3] font-bold bg-[#00FFC3]/15' : 'text-text2/60'
              )}
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* Grid Container */}
      <div
        className={clsx(
          'p-2 rounded-xl border transition-all duration-300 relative',
          accent === 'neon'
            ? 'bg-[#061B16] border-[#00FFC3]/40 shadow-[0_0_15px_rgba(0,255,195,0.12)]'
            : accent === 'accent'
            ? 'bg-[#061B16] border-[#00DDAA]/40'
            : 'bg-card border-border'
        )}
      >
        <div className="flex flex-col gap-1.5">
          {[0, 1, 2, 3].map(row => {
            const shiftLabel = row === 0 ? '0' : isDecrypt ? `${row}→` : `←${row}`;
            const rowColor = ROW_COLORS[row];

            return (
              <div key={row} className="flex items-center gap-1.5">
                {/* Row Label Badge for ShiftRows */}
                {isShiftRows && (
                  <div
                    className={clsx(
                      'w-10 py-1 rounded text-[8px] font-mono font-bold text-center border shrink-0 flex flex-col items-center justify-center transition-all',
                      activeRow === row
                        ? 'border-[#00FFC3] bg-[#00FFC3]/30 text-white font-black scale-105 shadow-[0_0_10px_#00FFC3]'
                        : clsx(rowColor.border, rowColor.bg, rowColor.text)
                    )}
                    title={`Row ${row}: shift by ${row} byte(s)`}
                  >
                    <span>R{row}</span>
                    <span className="text-[7px] opacity-80">{shiftLabel}</span>
                  </div>
                )}

                {/* 4 Cells for this row */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map(col => {
                    const idx = col * 4 + row;
                    const cardOrder = row * 4 + col;
                    const byte = bytes[idx] ?? 0;
                    const prevByte = prevBytes ? prevBytes[idx] : byte;
                    const isHovered = hoveredIdx === idx;
                    const isSelected = activeByteIdx === idx;
                    const isRowSelected = activeRow !== null && activeRow === row;
                    const isColSelected = activeCol !== null && activeCol === col;

                    // Progressive visibility check for transformed output matrix
                    let isCellVisible = true;
                    if (isTransformed) {
                      if (visibleUpToIdx !== null && visibleUpToIdx !== undefined) {
                        isCellVisible = cardOrder <= visibleUpToIdx;
                      } else if (visibleUpToRow !== null && visibleUpToRow !== undefined) {
                        isCellVisible = row <= visibleUpToRow;
                      } else if (visibleUpToCol !== null && visibleUpToCol !== undefined) {
                        isCellVisible = col <= visibleUpToCol;
                      }
                    }

                    const isCurrentlyActive = isSelected || isHovered;

                    // Cell styles
                    let cellStyle = 'border-border text-text2 bg-[#020B09]/80';

                    if (!isCellVisible) {
                      cellStyle = 'border border-border/20 text-text2/20 bg-[#020B09]/40';
                    } else if (isHovered) {
                      cellStyle = 'border-2 border-[#00FFC3] bg-[#00FFC3]/30 text-white font-black scale-105 shadow-[0_0_14px_#00FFC3] z-20';
                    } else if (isSelected) {
                      cellStyle = !isTransformed
                        ? 'border-2 border-[#F59E0B] bg-[#F59E0B]/25 text-[#F59E0B] font-bold shadow-[0_0_14px_rgba(245,158,11,0.5)] scale-105 z-20'
                        : 'border-2 border-[#00FFC3] bg-[#00FFC3]/30 text-[#00FFC3] font-black shadow-[0_0_16px_#00FFC3] scale-105 z-20';
                    } else if (isShiftRows) {
                      cellStyle = clsx('border', rowColor.border, rowColor.bg, rowColor.text, rowColor.glow);
                    } else if (isRowSelected || isColSelected) {
                      cellStyle = 'border border-[#00FFC3] bg-[#00FFC3]/20 text-[#00FFC3] font-bold shadow-[0_0_8px_rgba(0,255,195,0.4)]';
                    } else if (isTransformed) {
                      cellStyle = 'border border-[#00FFC3]/70 bg-[#00FFC3]/15 text-[#00FFC3] font-bold shadow-[0_0_8px_rgba(0,255,195,0.25)]';
                    }

                    return (
                      <motion.div
                        key={`${operation}-${isTransformed ? 'trans' : 'orig'}-${idx}-${byte}-${isCellVisible}`}
                        onClick={() => onClickCell?.(idx)}
                        onMouseEnter={() => onHoverCell?.(idx)}
                        onMouseLeave={() => onHoverCell?.(null)}
                        initial={false}
                        animate={{ scale: isCurrentlyActive ? 1.05 : 1 }}
                        transition={{ type: 'spring' as const, stiffness: 260, damping: 22 }}
                        className={clsx(
                          'w-8 h-8 sm:w-9 sm:h-9 flex flex-col items-center justify-center rounded-lg font-mono text-xs cursor-pointer transition-colors duration-200 select-none relative overflow-hidden',
                          cellStyle
                        )}
                      >
                        <span className="font-bold text-[11px] leading-none z-10">
                          {isCellVisible ? toHex(byte) : '··'}
                        </span>

                        {/* Informative Sub-tag */}
                        {isCellVisible && (
                          isSubBytes && isTransformed && prevBytes ? (
                            <span className="text-[7px] text-[#00FFC3] font-bold leading-none mt-0.5 z-10 truncate px-0.5">
                              {isDecrypt ? `S⁻¹(${toHex(prevByte)})` : `S(${toHex(prevByte)})`}
                            </span>
                          ) : isShiftRows && isTransformed ? (
                            <span className="text-[7px] font-bold font-mono leading-none mt-0.5 z-10 opacity-90">
                              {row === 0
                                ? `C${col}`
                                : isDecrypt
                                ? `C${(col - row + 4) % 4}→`
                                : `←C${(col + row) % 4}`}
                            </span>
                          ) : (
                            <span className="text-[7px] text-text2/50 mt-0.5 leading-none z-10">
                              {byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : '·'}
                            </span>
                          )
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AESVisualization({
  step,
  opMode,
  hoveredCell,
  setHoveredCell,
  isFullscreen: externalFullscreen,
  setIsFullscreen: setExternalFullscreen,
  subStep = 0,
  setSubStep,
}: AESVisualizationProps) {
  const [xorPage, setXorPage] = useState<0 | 1 | 2>(0);
  const [matrixTab, setMatrixTab] = useState<'roundKey' | 'transformed'>('roundKey');
  const [showFullSBox, setShowFullSBox] = useState<boolean>(true);
  const [internalFullscreen, setInternalFullscreen] = useState<boolean>(false);

  const isFullscreen = externalFullscreen !== undefined ? externalFullscreen : internalFullscreen;

  // Active selected cell for inspection
  const [selectedCellIdx, setSelectedCellIdx] = useState<number>(0);
  const [selectedColIdx, setSelectedColIdx] = useState<number>(0);

  const isDecrypt = opMode === 'decrypt';
  const op = step.operation?.toLowerCase() || '';

  const originalBytes = step.prevState || step.state;
  const transformedBytes = step.state;
  const roundKeyBytes = step.roundKey;

  // Calculate current sub-step variables
  const currentSubStep = subStep;

  // For 16-element operations (SubBytes, AddRoundKey):
  // Map row-by-row card order (0..15) to AES column-major matrix index
  const autoRow = Math.floor(currentSubStep / 4);
  const autoCol = currentSubStep % 4;
  const autoIdx = autoCol * 4 + autoRow;

  const activeByteIndex = hoveredCell !== null ? hoveredCell : autoIdx;
  const inspectRow = activeByteIndex % 4;
  const inspectCol = Math.floor(activeByteIndex / 4);
  const origByte = originalBytes[activeByteIndex] ?? 0;
  const transByte = transformedBytes[activeByteIndex] ?? 0;
  const rkByte = roundKeyBytes ? (roundKeyBytes[activeByteIndex] ?? 0) : 0;

  // For 4-row ShiftRows:
  const activeShiftRow = currentSubStep % 4;

  // For 4-column MixColumns:
  const activeMixCol = currentSubStep % 4;

  // MixColumns fixed matrices
  const encMatrix = [
    [2, 3, 1, 1],
    [1, 2, 3, 1],
    [1, 1, 2, 3],
    [3, 1, 1, 2],
  ];

  const decMatrix = [
    [14, 11, 13, 9],
    [9, 14, 11, 13],
    [13, 9, 14, 11],
    [11, 13, 9, 14],
  ];

  const currentMixMatrix = isDecrypt ? decMatrix : encMatrix;

  const colBytes = [
    originalBytes[activeMixCol * 4 + 0],
    originalBytes[activeMixCol * 4 + 1],
    originalBytes[activeMixCol * 4 + 2],
    originalBytes[activeMixCol * 4 + 3],
  ];

  // Auto-switch XOR card pagination as sub-steps advance
  useEffect(() => {
    if (currentSubStep >= 8 && xorPage === 0) {
      setXorPage(1);
    } else if (currentSubStep < 8 && xorPage === 1) {
      setXorPage(0);
    }
  }, [currentSubStep]);

  return (
    <div className="w-full space-y-6">
      {/* ── OPERATION 1: AddRoundKey (Unified in single box, matching screenshot) ── */}
      {op === 'addroundkey' && roundKeyBytes && (
        <div className="space-y-5">
          {/* Sub-step indicator bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                XOR Step {currentSubStep + 1} of 16
              </span>
              <span className="text-text2 text-[11px]">
                Cell [{autoRow},{autoCol}]: State <strong className="text-[#f59e0b]">0x{toHex(origByte)}</strong> ⊕ Key <strong className="text-[#c084fc]">0x{toHex(rkByte)}</strong> = <strong className="text-[#00FFC3]">0x{toHex(transByte)}</strong>
              </span>
            </div>
            {/* 16-dot progress indicators */}
            <div className="flex items-center gap-1">
              {Array.from({ length: 16 }).map((_, i) => (
                <div
                  key={i}
                  className={clsx(
                    'w-2 h-2 rounded-full transition-all duration-200',
                    i === currentSubStep
                      ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                      : i < currentSubStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          {/* Center Layout: Left (XOR Cards) + Center (⊕) + Right (ROUND KEY Matrix) */}
          <div className="flex flex-col lg:flex-row items-center justify-center gap-5 lg:gap-8">
            {/* Left: Calculation Columns Grid */}
            <div className="flex flex-col items-center gap-3">
              <div
                className={clsx(
                  'grid gap-2 sm:gap-3',
                  isFullscreen || xorPage === 2
                    ? 'grid-cols-4 sm:grid-cols-8 lg:grid-cols-8'
                    : 'grid-cols-4'
                )}
              >
                {(isFullscreen || xorPage === 2
                  ? [0, 1, 2, 3]
                  : xorPage === 0
                  ? [0, 1]
                  : [2, 3]
                ).map(row =>
                  [0, 1, 2, 3].map(col => {
                    const cardIdx = row * 4 + col;
                    const idx = col * 4 + row;
                    const sByte = originalBytes[idx] ?? 0;
                    const kByte = roundKeyBytes[idx] ?? 0;
                    const resByte = transformedBytes[idx] ?? 0;
                    const isHovered = hoveredCell === idx;
                    const isActive = currentSubStep === cardIdx;
                    const isCalculated = cardIdx <= currentSubStep;

                    return (
                      <div
                        key={`xor-card-${row}-${col}`}
                        onClick={() => {
                          setHoveredCell(idx);
                          setSubStep?.(cardIdx);
                        }}
                        onMouseEnter={() => setHoveredCell(idx)}
                        onMouseLeave={() => setHoveredCell(null)}
                        className={clsx(
                          'w-16 sm:w-20 p-2 sm:p-2.5 rounded-2xl flex flex-col items-center justify-between gap-1.5 transition-all cursor-pointer select-none',
                          isActive
                            ? 'bg-[#031d24] border-2 border-[#00FFC3] shadow-[0_0_16px_#00FFC3] scale-105 z-10'
                            : isHovered
                            ? 'bg-[#031d24] border border-[#00FFC3]/60'
                            : 'bg-[#020e14]/90 border border-[#003c44]/70'
                        )}
                      >
                        <span className="text-[10px] sm:text-[11px] font-mono text-cyan-300/80 tracking-wider">
                          [{row},{col}]
                        </span>

                        {/* Top: State Byte */}
                        <div className="w-full py-1.5 px-1 rounded-xl bg-[#2a170b] border border-[#d97706]/70 text-[#f59e0b] font-mono font-bold text-xs sm:text-sm text-center shadow-inner">
                          {toHex(sByte)}
                        </div>

                        <span className="text-[#00FFC3] text-sm font-black leading-none my-0.5">⊕</span>

                        {/* Middle: Round Key Byte */}
                        <div className="w-full py-1.5 px-1 rounded-xl bg-[#1b122e] border border-[#a855f7]/70 text-[#c084fc] font-mono font-bold text-xs sm:text-sm text-center shadow-inner">
                          {toHex(kByte)}
                        </div>

                        <span className="text-[#00FFC3] text-sm font-black leading-none my-0.5">=</span>

                        {/* Bottom: Result Byte - Keeps result visible once calculated! */}
                        <div className="w-full py-1.5 px-1 rounded-xl bg-[#05281e] border border-[#00FFC3]/70 text-[#00FFC3] font-mono font-bold text-xs sm:text-sm text-center shadow-[0_0_10px_rgba(0,255,195,0.25)]">
                          {isCalculated ? toHex(resByte) : '··'}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Showing 8 of 16 XOR operations label & pagination buttons */}
              {!isFullscreen && (
                <div className="flex flex-wrap items-center justify-between w-full max-w-sm px-1 text-xs font-mono text-text2/70 gap-2">
                  <span className="text-[11px]">
                    Showing {xorPage === 2 ? '16 of 16' : xorPage === 1 ? 'Rows 2–3 (8 of 16)' : '8 of 16'} XOR operations
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setXorPage(0)}
                      className={clsx(
                        'px-2 py-0.5 rounded text-[10px] font-bold border transition-all',
                        xorPage === 0
                          ? 'border-neon bg-neon/15 text-neon shadow-sm'
                          : 'border-border text-text2 hover:text-white'
                      )}
                    >
                      Rows 0–1
                    </button>
                    <button
                      onClick={() => setXorPage(1)}
                      className={clsx(
                        'px-2 py-0.5 rounded text-[10px] font-bold border transition-all',
                        xorPage === 1
                          ? 'border-neon bg-neon/15 text-neon shadow-sm'
                          : 'border-border text-text2 hover:text-white'
                      )}
                    >
                      Rows 2–3
                    </button>
                    <button
                      onClick={() => setXorPage(2)}
                      className={clsx(
                        'px-2 py-0.5 rounded text-[10px] font-bold border transition-all',
                        xorPage === 2
                          ? 'border-neon bg-neon/15 text-neon shadow-sm'
                          : 'border-border text-text2 hover:text-white'
                      )}
                    >
                      All 16
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Center: Glowing ⊕ Circle */}
            <div className="flex flex-col items-center justify-center gap-1 shrink-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#00FFC3]/70 bg-[#00FFC3]/15 flex items-center justify-center text-[#00FFC3] text-xl font-bold shadow-[0_0_16px_rgba(0,255,195,0.4)]">
                ⊕
              </div>
            </div>

            {/* Right: Round Key / State Matrix */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-2 mb-1">
                <button
                  onClick={() => setMatrixTab('roundKey')}
                  className={clsx(
                    'px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-widest uppercase transition-all',
                    matrixTab === 'roundKey'
                      ? 'bg-[#a855f7]/20 border border-[#a855f7] text-[#c084fc] shadow-[0_0_8px_rgba(168,85,247,0.3)]'
                      : 'text-text2/70 hover:text-text'
                  )}
                >
                  ROUND KEY
                </button>
                <span className="text-text2/40 text-[10px]">|</span>
                <button
                  onClick={() => setMatrixTab('transformed')}
                  className={clsx(
                    'px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-widest uppercase transition-all',
                    matrixTab === 'transformed'
                      ? 'bg-[#00FFC3]/20 border border-[#00FFC3] text-[#00FFC3] shadow-[0_0_8px_rgba(0,255,195,0.3)]'
                      : 'text-text2/70 hover:text-text'
                  )}
                >
                  TRANSFORMED STATE
                </button>
              </div>

              {/* 4x4 Grid with active cell highlighted */}
              <div className="p-3 rounded-2xl bg-[#020d0b]/90 border border-[#00FFC3]/30 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                  {[0, 1, 2, 3].map(row =>
                    [0, 1, 2, 3].map(col => {
                      const cardIdx = row * 4 + col;
                      const idx = col * 4 + row;
                      const byte = matrixTab === 'roundKey' ? (roundKeyBytes[idx] ?? 0) : (transformedBytes[idx] ?? 0);
                      const isHovered = hoveredCell === idx;
                      const isActive = currentSubStep === cardIdx;
                      const isVisible = matrixTab === 'roundKey' || cardIdx <= currentSubStep;

                      return (
                        <motion.div
                          key={`rk-grid-${row}-${col}`}
                          onClick={() => {
                            setHoveredCell(idx);
                            setSubStep?.(cardIdx);
                          }}
                          onMouseEnter={() => setHoveredCell(idx)}
                          onMouseLeave={() => setHoveredCell(null)}
                          whileHover={{ scale: 1.08 }}
                          className={clsx(
                            'w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-mono font-bold text-xs sm:text-sm select-none cursor-pointer transition-all',
                            isActive
                              ? 'border-2 border-[#00FFC3] bg-[#00FFC3]/30 text-white shadow-[0_0_16px_#00FFC3] scale-105 z-10'
                              : isHovered
                              ? 'border border-[#00FFC3] bg-[#00FFC3]/20 text-[#00FFC3]'
                              : matrixTab === 'roundKey'
                              ? 'border border-[#00FFC3]/70 bg-[#04241b] text-[#00FFC3] shadow-[0_0_10px_rgba(0,255,195,0.2)]'
                              : isVisible
                              ? 'border border-[#00FFC3]/70 bg-[#04241b] text-[#00FFC3]'
                              : 'border border-border/20 text-text2/20 bg-[#020B09]/40'
                          )}
                        >
                          {isVisible ? toHex(byte) : '··'}
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </div>

              <span className="text-[10px] font-mono text-text2/60 mt-1">
                {matrixTab === 'roundKey' ? 'Round Key matrix values' : 'Progressive transformed output state'}
              </span>
            </div>
          </div>

          {/* 8-bit Binary XOR Verification directly in the same box */}
          <div className="p-4 rounded-xl bg-bg border border-neon/30 space-y-3 font-mono text-xs">
            <div className="flex flex-wrap items-center justify-between text-sm pb-2 border-b border-border/50">
              <span className="text-text2">
                Active Byte [R{autoRow}, C{autoCol}]:{' '}
                <strong className="text-[#f59e0b]">0x{toHex(origByte)}</strong>
              </span>
              <span className="text-neon font-black">⊕</span>
              <span className="text-text2">
                Round Key: <strong className="text-[#c084fc]">0x{toHex(rkByte)}</strong>
              </span>
              <span className="text-neon font-black">=</span>
              <span className="text-text2">
                Transformed: <strong className="text-[#00FFC3]">0x{toHex(transByte)}</strong>
              </span>
            </div>

            <div className="space-y-1 font-mono text-xs max-w-md mx-auto pt-1">
              <div className="flex justify-between text-text2">
                <span>Original State Byte:</span>
                <span className="tracking-widest font-bold text-[#f59e0b]">
                  {toBin(origByte).split('').join(' ')}
                </span>
              </div>
              <div className="flex justify-between text-accent">
                <span>Round Key Byte:</span>
                <span className="tracking-widest font-bold text-[#c084fc]">
                  ⊕ {toBin(rkByte).split('').join(' ')}
                </span>
              </div>
              <div className="border-t border-neon/40 my-1" />
              <div className="flex justify-between text-[#00FFC3]">
                <span className="font-bold">Resulting New State:</span>
                <span className="tracking-widest font-black text-[#00FFC3]">
                  {toBin(transByte).split('').join(' ')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── OPERATION 2: SubBytes / Inverse SubBytes (Dedicated Two-Column Layout in Single Box) ── */}
      {(op === 'subbytes' || op === 'invsubbytes') && (
        <div className="space-y-5">
          {/* Sub-step indicator bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Byte Substitution {currentSubStep + 1} of 16
              </span>
              <span className="text-text2 text-[11px]">
                Byte [R{autoRow}, C{autoCol}]: <strong className="text-[#F59E0B]">0x{toHex(origByte)}</strong> ➔{' '}
                {isDecrypt ? 'INV_SBOX' : 'SBOX'}[<strong className="text-[#F59E0B]">0x{(origByte >> 4).toString(16).toUpperCase()}</strong>][<strong className="text-[#38BDF8]">0x{(origByte & 0x0f).toString(16).toUpperCase()}</strong>] ={' '}
                <strong className="text-[#00FFC3]">0x{toHex(transByte)}</strong>
              </span>
            </div>
            {/* 16-dot progress indicators */}
            <div className="flex items-center gap-1">
              {Array.from({ length: 16 }).map((_, i) => (
                <div
                  key={i}
                  className={clsx(
                    'w-2 h-2 rounded-full transition-all duration-200',
                    i === currentSubStep
                      ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                      : i < currentSubStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          {/* 2-Column Main Layout: Left (16x16 S-Box Table) | Right (State Matrices) */}
          <div className="grid lg:grid-cols-[1.1fr,1fr] gap-6 items-start pt-2">
            {/* LEFT COLUMN: 16x16 S-Box Table */}
            <div className="space-y-2">
              <SBox16x16Grid activeByte={origByte} isDecrypt={isDecrypt} />
            </div>

            {/* RIGHT COLUMN: Original State -> S-Box -> Progressive Transformed State */}
            <div className="flex flex-col items-center justify-center gap-4">
              {/* 1. Original State Matrix (Input) */}
              <StateMatrixGrid
                bytes={originalBytes}
                label="Original State Matrix (Input)"
                sublabel="Unchanged Throughout Operation"
                accent="dim"
                activeByteIdx={activeByteIndex}
                hoveredIdx={hoveredCell}
                onHoverCell={setHoveredCell}
                onClickCell={idx => {
                  setSelectedCellIdx(idx);
                  const r = idx % 4;
                  const c = Math.floor(idx / 4);
                  setSubStep?.(r * 4 + c);
                }}
                operation={op}
                isDecrypt={isDecrypt}
              />

              {/* In-Line Coordinate Lookup Connector Card */}
              <div className="w-full max-w-sm p-3 rounded-xl bg-[#061B16] border border-[#00FFC3]/40 font-mono text-xs shadow-[0_0_12px_rgba(0,255,195,0.15)] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-text2 uppercase tracking-wider">
                    Active Byte [R{autoRow}, C{autoCol}]:
                  </span>
                  <span className="text-white font-bold text-sm">0x{toHex(origByte)}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-border/40">
                  <span className="text-text2">
                    S-Box [Row: <strong className="text-[#F59E0B]">0x{(origByte >> 4).toString(16).toUpperCase()}</strong>, Col: <strong className="text-[#38BDF8]">0x{(origByte & 0x0f).toString(16).toUpperCase()}</strong>]
                  </span>
                  <span className="text-neon font-black">➔</span>
                  <span className="text-[#00FFC3] font-bold text-sm">0x{toHex(transByte)}</span>
                </div>
              </div>

              {/* 2. Transformed State Matrix (Output) with Progressive Sub-step Visibility */}
              <StateMatrixGrid
                bytes={transformedBytes}
                prevBytes={originalBytes}
                label="Transformed State Matrix (Output)"
                sublabel="Progressive Substituted State"
                accent="neon"
                activeByteIdx={activeByteIndex}
                visibleUpToIdx={currentSubStep}
                hoveredIdx={hoveredCell}
                onHoverCell={setHoveredCell}
                onClickCell={idx => {
                  setSelectedCellIdx(idx);
                  const r = idx % 4;
                  const c = Math.floor(idx / 4);
                  setSubStep?.(r * 4 + c);
                }}
                isTransformed={true}
                operation={op}
                isDecrypt={isDecrypt}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── OPERATION 3: ShiftRows / Inverse ShiftRows ── */}
      {(op === 'shiftrows' || op === 'invshiftrows') && (
        <div className="space-y-5">
          {/* Sub-step indicator bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Row Shift {activeShiftRow + 1} of 4
              </span>
              <span className="text-text2 text-[11px]">
                Row {activeShiftRow}:{' '}
                <strong className={ROW_COLORS[activeShiftRow].text}>
                  {activeShiftRow === 0
                    ? 'Unchanged (0-byte shift)'
                    : `Shifted by ${activeShiftRow} byte${activeShiftRow > 1 ? 's' : ''} ${isDecrypt ? 'Right →' : 'Left ←'}`}
                </strong>
              </span>
            </div>
            {/* 4-bar progress indicators */}
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3].map(r => (
                <div
                  key={r}
                  className={clsx(
                    'w-6 h-2 rounded-full transition-all duration-200',
                    r === activeShiftRow
                      ? 'bg-neon scale-110 shadow-[0_0_8px_#00FFC3]'
                      : r < activeShiftRow
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-center justify-center gap-5 lg:gap-8">
            {/* Left: 4 Animated Row Tracks */}
            <div className="space-y-2.5 font-mono text-xs w-full max-w-lg">
              {[0, 1, 2, 3].map(rowIdx => {
                const rowColor = ROW_COLORS[rowIdx];
                const dir = isDecrypt ? 'Right →' : 'Left ←';
                const origRow = [0, 1, 2, 3].map(c => originalBytes[c * 4 + rowIdx]);
                const transRow = [0, 1, 2, 3].map(c => transformedBytes[c * 4 + rowIdx]);
                const isActiveRow = activeShiftRow === rowIdx;
                const isRowDone = rowIdx <= activeShiftRow;

                return (
                  <div
                    key={`shift-track-${rowIdx}`}
                    onClick={() => {
                      setSelectedCellIdx(rowIdx);
                      setSubStep?.(rowIdx);
                    }}
                    className={clsx(
                      'p-3 rounded-xl border transition-all duration-300 space-y-2 cursor-pointer',
                      isActiveRow
                        ? 'border-[#00FFC3] bg-[#00FFC3]/20 shadow-[0_0_15px_rgba(0,255,195,0.3)] scale-[1.02]'
                        : clsx(rowColor.border, rowColor.bg)
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className={clsx('font-bold px-2 py-0.5 rounded text-[10px] border', rowColor.border, rowColor.text)}>
                          Row {rowIdx}
                        </span>
                        <span className="text-white text-xs">
                          {rowIdx === 0
                            ? 'Unchanged (0-byte shift)'
                            : `Shifted by ${rowIdx} byte${rowIdx > 1 ? 's' : ''} ${dir}`}
                        </span>
                      </div>
                      <span className={clsx('text-[11px] font-bold', rowColor.text)}>
                        {rowIdx === 0 ? 'Stationary' : `${rowIdx} Pos ${dir}`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-border/40 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-text2/80">Original:</span>
                        <div className="flex gap-1">
                          {origRow.map((b, c) => (
                            <div
                              key={c}
                              className="w-7 h-7 flex items-center justify-center rounded bg-[#020B09] border border-border/70 text-white font-bold"
                            >
                              {toHex(b)}
                            </div>
                          ))}
                        </div>
                      </div>

                      <span className="text-neon font-black text-xs">
                        {rowIdx === 0 ? '≡' : isDecrypt ? '──►' : '◄──'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-text2/80">Transformed:</span>
                        <div className="flex gap-1">
                          {transRow.map((b, c) => (
                            <motion.div
                              key={c}
                              className={clsx(
                                'w-7 h-7 flex items-center justify-center rounded border font-bold shadow-sm',
                                rowColor.border,
                                'bg-[#061B16]',
                                isRowDone ? 'text-[#00FFC3]' : 'text-text2/30 border-border/30'
                              )}
                            >
                              {isRowDone ? toHex(b) : '··'}
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Center: Glowing <<< Circle */}
            <div className="flex flex-col items-center justify-center gap-1 shrink-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#00FFC3]/70 bg-[#00FFC3]/15 flex items-center justify-center text-[#00FFC3] text-sm font-bold shadow-[0_0_16px_rgba(0,255,195,0.4)]">
                {isDecrypt ? '>>>' : '<<<'}
              </div>
            </div>

            {/* Right: Transformed Matrix with Progressive Row Visibility */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs font-mono font-bold tracking-widest uppercase text-[#00FFC3] mb-1">
                TRANSFORMED STATE
              </span>
              <div className="p-3 rounded-2xl bg-[#020d0b]/90 border border-[#00FFC3]/30 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                <div className="flex flex-col gap-1.5">
                  {[0, 1, 2, 3].map(row => {
                    const rowColor = ROW_COLORS[row];
                    const shiftLabel = row === 0 ? '0' : isDecrypt ? `${row}→` : `←${row}`;
                    const isRowDone = row <= activeShiftRow;

                    return (
                      <div key={`sr-row-${row}`} className="flex items-center gap-1.5">
                        <div
                          className={clsx(
                            'w-8 py-1 rounded text-[8px] font-mono font-bold text-center border shrink-0 flex flex-col items-center justify-center',
                            rowColor.border,
                            rowColor.bg,
                            rowColor.text
                          )}
                        >
                          <span>R{row}</span>
                          <span className="text-[7px] opacity-80">{shiftLabel}</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[0, 1, 2, 3].map(col => {
                            const idx = col * 4 + row;
                            const byte = transformedBytes[idx] ?? 0;
                            return (
                              <div
                                key={`sr-cell-${row}-${col}`}
                                className={clsx(
                                  'w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex flex-col items-center justify-center font-mono font-bold text-xs border',
                                  isRowDone
                                    ? clsx(rowColor.border, rowColor.bg, rowColor.text)
                                    : 'border-border/30 text-text2/25 bg-[#020B09]/40'
                                )}
                              >
                                <span>{isRowDone ? toHex(byte) : '··'}</span>
                                {isRowDone && (
                                  <span className="text-[7px] opacity-75 font-mono">
                                    {row === 0
                                      ? `C${col}`
                                      : isDecrypt
                                      ? `C${(col - row + 4) % 4}→`
                                      : `←C${(col + row) % 4}`}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── OPERATION 4: MixColumns / Inverse MixColumns ── */}
      {(op === 'mixcolumns' || op === 'invmixcolumns') && (
        <div className="space-y-5">
          {/* Sub-step indicator bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Column Mix {activeMixCol + 1} of 4
              </span>
              <span className="text-text2 text-[11px]">
                Column {activeMixCol}: GF(2⁸) Matrix Multiplication & Sequential XOR Chain
              </span>
            </div>
            {/* 4-bar progress indicators */}
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3].map(c => (
                <div
                  key={c}
                  className={clsx(
                    'w-6 h-2 rounded-full transition-all duration-200',
                    c === activeMixCol
                      ? 'bg-neon scale-110 shadow-[0_0_8px_#00FFC3]'
                      : c < activeMixCol
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-center justify-center gap-5 lg:gap-8">
            {/* Left: Column Multiplications & Sequential XOR Chain */}
            <div className="space-y-3 w-full max-w-xl font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-border/50">
                <span className="text-text2 font-bold">Active Column Vector:</span>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3].map(colIdx => (
                    <button
                      key={colIdx}
                      onClick={() => setSubStep?.(colIdx)}
                      className={clsx(
                        'px-3 py-1 rounded-lg font-mono text-xs font-bold transition-all',
                        activeMixCol === colIdx
                          ? 'bg-neon text-bg shadow-[0_0_10px_rgba(0,255,195,0.4)]'
                          : 'bg-[#061B16] text-text2 hover:text-white border border-border'
                      )}
                    >
                      Col {colIdx}
                    </button>
                  ))}
                </div>
              </div>

              {/* Equations for all 4 output bytes of the active column */}
              <div className="space-y-2">
                {[0, 1, 2, 3].map(rowIdx => {
                  const mRow = currentMixMatrix[rowIdx];
                  const p0 = isDecrypt ? gmul(colBytes[0], mRow[0]) : mRow[0] === 2 ? mul2(colBytes[0]) : mRow[0] === 3 ? mul3(colBytes[0]) : colBytes[0];
                  const p1 = isDecrypt ? gmul(colBytes[1], mRow[1]) : mRow[1] === 2 ? mul2(colBytes[1]) : mRow[1] === 3 ? mul3(colBytes[1]) : colBytes[1];
                  const p2 = isDecrypt ? gmul(colBytes[2], mRow[2]) : mRow[2] === 2 ? mul2(colBytes[2]) : mRow[2] === 3 ? mul3(colBytes[2]) : colBytes[2];
                  const p3 = isDecrypt ? gmul(colBytes[3], mRow[3]) : mRow[3] === 2 ? mul2(colBytes[3]) : mRow[3] === 3 ? mul3(colBytes[3]) : colBytes[3];
                  const xor1 = p0 ^ p1;
                  const xor2 = xor1 ^ p2;
                  const resultByte = xor2 ^ p3;

                  return (
                    <div
                      key={`mix-eq-${rowIdx}`}
                      className="p-2.5 rounded-xl bg-bg border border-border/70 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-accent font-bold">
                          Output Byte r{rowIdx} [Row {rowIdx}, Col {activeMixCol}]:
                        </span>
                        <span className="text-[#00FFC3] font-black">= 0x{toHex(resultByte)}</span>
                      </div>
                      <div className="text-[11px] text-text2/90 flex flex-wrap items-center gap-1">
                        <span>(0x{toHex(p0)})</span>
                        <span className="text-neon font-black">⊕</span>
                        <span>(0x{toHex(p1)})</span>
                        <span className="text-neon font-black">⊕</span>
                        <span>(0x{toHex(p2)})</span>
                        <span className="text-neon font-black">⊕</span>
                        <span>(0x{toHex(p3)})</span>
                        <span className="text-neon font-bold">➔</span>
                        <span className="text-white font-bold">0x{toHex(resultByte)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Center: Glowing × Circle */}
            <div className="flex flex-col items-center justify-center gap-1 shrink-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#00FFC3]/70 bg-[#00FFC3]/15 flex items-center justify-center text-[#00FFC3] text-xl font-bold shadow-[0_0_16px_rgba(0,255,195,0.4)]">
                ×
              </div>
            </div>

            {/* Right: State Matrix with Progressive Column Visibility */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs font-mono font-bold tracking-widest uppercase text-[#00FFC3] mb-1">
                STATE MATRIX (COL {activeMixCol})
              </span>
              <div className="p-3 rounded-2xl bg-[#020d0b]/90 border border-[#00FFC3]/30 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                  {[0, 1, 2, 3].map(row =>
                    [0, 1, 2, 3].map(col => {
                      const idx = col * 4 + row;
                      const byte = transformedBytes[idx] ?? 0;
                      const isSelectedCol = activeMixCol === col;
                      const isColDone = col <= activeMixCol;

                      return (
                        <div
                          key={`mix-right-${row}-${col}`}
                          className={clsx(
                            'w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-mono font-bold text-xs sm:text-sm transition-all',
                            isSelectedCol
                              ? 'border-2 border-[#00FFC3] bg-[#00FFC3]/25 text-white shadow-[0_0_14px_#00FFC3] scale-105 z-10'
                              : isColDone
                              ? 'border border-[#00FFC3]/70 bg-[#04241b] text-[#00FFC3]'
                              : 'border border-border/30 text-text2/25 bg-[#020B09]/40'
                          )}
                        >
                          {isColDone ? toHex(byte) : '··'}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── CTR MODE OPERATION 1: Input & Nonce/Counter Overview ── */}
      {op === 'ctr-input' && step.ctrMeta && (
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Message Input Card */}
            <div className="p-4 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 space-y-3">
              <div className="flex items-center justify-between border-b border-border/50 pb-2">
                <span className="text-[11px] font-mono font-bold text-[#00FFC3] uppercase tracking-wider">
                  {step.ctrMeta.direction === 'encrypt' ? 'Original Plaintext Input' : 'Input Ciphertext Stream'}
                </span>
                <span className="px-2 py-0.5 rounded bg-neon/10 border border-neon/30 text-neon font-mono text-[10px] font-bold">
                  {step.ctrMeta.activeLength} B • {step.ctrMeta.totalBlocks} Block{step.ctrMeta.totalBlocks > 1 ? 's' : ''} (No Padding)
                </span>
              </div>

              {step.ctrMeta.fullInputText && (
                <div className="p-2.5 rounded-xl bg-[#061B16] border border-border/60 font-mono text-xs text-text break-all">
                  “{step.ctrMeta.fullInputText}”
                </div>
              )}

              <div>
                <span className="text-[10px] font-mono text-text2 uppercase block mb-1.5">
                  Hexadecimal Bytes ({step.ctrMeta.inputBlock?.length ?? 0} Bytes)
                </span>
                <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto p-2 rounded-xl bg-bg2/60 border border-border/40 font-mono text-[10px]">
                  {Array.from(step.ctrMeta.inputBlock || []).map((b, idx) => (
                    <span
                      key={idx}
                      className={clsx(
                        'px-1.5 py-0.5 rounded border',
                        Math.floor(idx / 16) % 2 === 0
                          ? 'bg-[#04241b] border-[#00FFC3]/30 text-[#00FFC3]'
                          : 'bg-[#0a1b2a] border-[#38BDF8]/30 text-[#38BDF8]'
                      )}
                      title={`Block ${Math.floor(idx / 16) + 1}, Byte ${idx % 16}`}
                    >
                      {toHex(b)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Key, Nonce & Counter Parameters */}
            <div className="p-4 rounded-2xl bg-[#020B09]/95 border border-[#a855f7]/30 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-border/50 pb-2">
                <span className="text-[11px] font-bold text-[#c084fc] uppercase tracking-wider">
                  AES-{step.ctrMeta.keyBits} CTR Cryptographic Parameters
                </span>
                <span className="text-[10px] text-text2">
                  {step.totalRounds} Rounds / Block
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="p-2.5 rounded-xl bg-[#1b122e]/60 border border-[#a855f7]/40">
                  <div className="flex justify-between text-[10px] text-text2 mb-1">
                    <span>AES KEY ({step.ctrMeta.keyBits}-BIT)</span>
                    <span className="text-[#c084fc]">{step.ctrMeta.keyBits / 8} Bytes</span>
                  </div>
                  <div className="text-[11px] text-[#c084fc] font-bold break-all">
                    {step.ctrMeta.keyHex.toUpperCase().match(/.{1,2}/g)?.join(' ')}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#2a170b]/60 border border-[#f59e0b]/40">
                  <div className="flex justify-between text-[10px] text-text2 mb-1">
                    <span>12-BYTE NONCE (96-BIT UNIQUE IV)</span>
                    <span className="text-[#f59e0b] font-bold">Must Never Repeat Per Key</span>
                  </div>
                  <div className="text-[11px] text-[#f59e0b] font-bold break-all">
                    {Array.from(step.ctrMeta.nonce).map(toHex).join(' ')}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#071f2b]/70 border border-[#38BDF8]/40 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-text2 block">4-BYTE INITIAL COUNTER (32-BIT BE)</span>
                    <span className="text-[11px] text-[#38BDF8] font-bold">
                      Decimal: {step.ctrMeta.initialCounter} (Increments +1 per block)
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#020B09] border border-[#38BDF8]/60 text-[#38BDF8] font-bold">
                    {Array.from(step.ctrMeta.counterBytes).map(toHex).join(' ')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#061B16] border border-[#00FFC3]/30 font-mono text-[11px] text-center text-text2">
            CTR Pipeline: <strong className="text-[#f59e0b]">Nonce (12 B)</strong> || <strong className="text-[#38BDF8]">Counter (4 B)</strong>{' '}
            <span className="text-neon font-bold">➔</span> Standard <strong className="text-[#00FFC3]">AES-{step.ctrMeta.keyBits} Encrypt</strong>{' '}
            <span className="text-neon font-bold">➔</span> <strong className="text-[#c084fc]">Keystream</strong> ⊕ Input = Output
          </div>
        </div>
      )}

      {/* ── CTR MODE OPERATION 2: 16-Byte Counter Block Construction ── */}
      {op === 'ctr-counter-block' && step.ctrMeta && (
        <div className="space-y-5">
          {/* Sub-step indicator bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Counter Block Step {Math.min(currentSubStep, 2) + 1} of 3
              </span>
              <span className="text-text2 text-[11px]">
                {currentSubStep === 0 && 'Step 1: Select 12-byte Nonce (Bytes 0–11)'}
                {currentSubStep === 1 && `Step 2: Set 4-byte Counter = ${step.ctrMeta.counterValue} (Bytes 12–15)`}
                {currentSubStep >= 2 && 'Step 3: Concatenate into 16-byte AES Input State Matrix'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map(idx => (
                <button
                  key={idx}
                  onClick={() => setSubStep?.(idx)}
                  className={clsx(
                    'w-6 h-2 rounded-full transition-all duration-200 cursor-pointer',
                    currentSubStep === idx
                      ? 'bg-neon scale-110 shadow-[0_0_8px_#00FFC3]'
                      : idx < currentSubStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-[1.25fr,auto,1fr] gap-5 items-center">
            {/* Left: Nonce + Counter Concatenation */}
            <div className="space-y-3 font-mono text-xs">
              {/* 12-Byte Nonce */}
              <div
                onClick={() => setSubStep?.(0)}
                className={clsx(
                  'p-3 rounded-xl border transition-all cursor-pointer',
                  currentSubStep === 0
                    ? 'bg-[#2a170b]/90 border-2 border-[#f59e0b] shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                    : 'bg-[#2a170b]/40 border-[#f59e0b]/40'
                )}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-[#f59e0b] uppercase tracking-wider">
                    12-Byte Nonce (Bytes 0–11)
                  </span>
                  <span className="text-[10px] text-text2">Constant across all blocks of this message</span>
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
                  {Array.from(step.ctrMeta.nonce).map((b, i) => (
                    <div
                      key={i}
                      className="py-1.5 rounded bg-[#020B09] border border-[#f59e0b]/50 text-[#f59e0b] font-bold text-center text-[11px]"
                    >
                      {toHex(b)}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-center text-neon font-mono font-bold text-xs">
                + Concatenated With (||)
              </div>

              {/* 4-Byte Counter */}
              <div
                onClick={() => setSubStep?.(1)}
                className={clsx(
                  'p-3 rounded-xl border transition-all cursor-pointer',
                  currentSubStep === 1
                    ? 'bg-[#071f2b]/95 border-2 border-[#38BDF8] shadow-[0_0_15px_rgba(56,189,248,0.35)]'
                    : 'bg-[#071f2b]/50 border-[#38BDF8]/40'
                )}
              >
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <span className="text-[10px] font-bold text-[#38BDF8] uppercase tracking-wider">
                    4-Byte Big-Endian Counter (Bytes 12–15)
                  </span>
                  <span className="text-[10px] text-[#38BDF8] font-bold">
                    Counter = {step.ctrMeta.initialCounter} + {step.ctrMeta.blockIndex} = {step.ctrMeta.counterValue}
                    {step.ctrMeta.blockIndex > 0 ? ' (Incremented +1)' : ' (Initial)'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 max-w-xs">
                  {Array.from(step.ctrMeta.counterBytes).map((b, i) => (
                    <div
                      key={i}
                      className="py-1.5 rounded bg-[#020B09] border border-[#38BDF8]/60 text-[#38BDF8] font-bold text-center text-xs"
                    >
                      {toHex(b)}
                    </div>
                  ))}
                </div>
              </div>

              {/* Combined 16-byte Counter Block */}
              <div
                onClick={() => setSubStep?.(2)}
                className={clsx(
                  'p-3 rounded-xl border transition-all cursor-pointer',
                  currentSubStep >= 2
                    ? 'bg-[#061B16] border-2 border-[#00FFC3] shadow-[0_0_15px_rgba(0,255,195,0.25)]'
                    : 'bg-[#020B09]/60 border-border/50 opacity-50'
                )}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-[#00FFC3] uppercase tracking-wider">
                    16-Byte Counter Block ({step.ctrMeta.blockIndex + 1} of {step.ctrMeta.totalBlocks})
                  </span>
                  <span className="text-[10px] text-text2">Input to AES Encrypt</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
                  {Array.from(step.ctrMeta.counterBlock).map((b, i) => {
                    const isCounterByte = i >= 12;
                    return (
                      <div
                        key={i}
                        className={clsx(
                          'py-1.5 rounded border font-bold text-center text-[10px]',
                          currentSubStep >= 2
                            ? isCounterByte
                              ? 'bg-[#071f2b] border-[#38BDF8]/70 text-[#38BDF8]'
                              : 'bg-[#2a170b] border-[#f59e0b]/60 text-[#f59e0b]'
                            : 'bg-[#020B09] border-border/30 text-text2/30'
                        )}
                      >
                        {currentSubStep >= 2 ? toHex(b) : '··'}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Center Arrow */}
            <div className="flex flex-col items-center justify-center shrink-0">
              <div className="w-10 h-10 rounded-full border border-[#00FFC3]/70 bg-[#00FFC3]/15 flex items-center justify-center text-[#00FFC3] text-lg font-bold shadow-[0_0_16px_rgba(0,255,195,0.4)]">
                ➔
              </div>
            </div>

            {/* Right: Same 4x4 StateMatrixGrid Entering AES Encryption */}
            <div className="flex flex-col items-center">
              <StateMatrixGrid
                bytes={step.state}
                label="AES Input State Matrix"
                sublabel={`Counter Block #${step.ctrMeta.blockIndex + 1} (Column-Major)`}
                accent={currentSubStep >= 2 ? 'neon' : 'dim'}
                hoveredIdx={hoveredCell}
                onHoverCell={setHoveredCell}
                isTransformed={currentSubStep >= 2}
                visibleUpToIdx={currentSubStep >= 2 ? 15 : -1}
                operation="ctr-counter-block"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── CTR MODE OPERATION 3: Keystream Generation ── */}
      {op === 'ctr-keystream' && step.ctrMeta && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                Keystream Step {Math.min(currentSubStep, 1) + 1} of 2
              </span>
              <span className="text-text2 text-[11px]">
                {currentSubStep === 0
                  ? `AES-${step.ctrMeta.keyBits} output of Counter Block #${step.ctrMeta.blockIndex + 1}`
                  : `16-byte Keystream ready (${step.ctrMeta.activeLength} B required for this block)`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1].map(idx => (
                <button
                  key={idx}
                  onClick={() => setSubStep?.(idx)}
                  className={clsx(
                    'w-6 h-2 rounded-full transition-all duration-200 cursor-pointer',
                    currentSubStep === idx
                      ? 'bg-neon scale-110 shadow-[0_0_8px_#00FFC3]'
                      : idx < currentSubStep
                      ? 'bg-neon/60'
                      : 'bg-bg2 border border-border/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-center justify-center gap-6">
            {/* Left: AES Counter Encryption Output Matrix */}
            <StateMatrixGrid
              bytes={step.ctrMeta.keystreamBlock || step.state}
              label="AES Encryption Output"
              sublabel={`AES(Nonce || 0x${Array.from(step.ctrMeta.counterBytes).map(toHex).join('')})`}
              accent="neon"
              hoveredIdx={hoveredCell}
              onHoverCell={setHoveredCell}
              operation="ctr-keystream"
            />

            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className="w-10 h-10 rounded-full border border-[#c084fc]/70 bg-[#a855f7]/15 flex items-center justify-center text-[#c084fc] text-lg font-bold shadow-[0_0_16px_rgba(168,85,247,0.35)]">
                ➔
              </div>
              <span className="text-[9px] font-mono text-[#c084fc] uppercase font-bold">Keystream</span>
            </div>

            {/* Right: 16-Byte Keystream Sequence */}
            <div className="p-4 rounded-2xl bg-[#020B09]/95 border border-[#a855f7]/40 space-y-3 font-mono w-full max-w-lg">
              <div className="flex items-center justify-between border-b border-border/50 pb-2">
                <span className="text-[11px] font-bold text-[#c084fc] uppercase tracking-wider">
                  Generated 16-Byte Keystream Block
                </span>
                <span className="text-[10px] text-neon font-bold">
                  {(step.ctrMeta.activeLength ?? 16) < 16
                    ? `First ${step.ctrMeta.activeLength} B Used`
                    : 'All 16 Bytes Used'}
                </span>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                {Array.from(step.ctrMeta.keystreamBlock || step.state).map((b, i) => {
                  const isUsed = i < (step.ctrMeta?.activeLength ?? 16);
                  return (
                    <div
                      key={i}
                      className={clsx(
                        'p-1.5 rounded-lg border text-center transition-all',
                        currentSubStep >= 1
                          ? isUsed
                            ? 'bg-[#1b122e] border-[#a855f7]/70 text-[#c084fc] shadow-[0_0_8px_rgba(168,85,247,0.2)]'
                            : 'bg-[#020B09]/40 border-border/30 text-text2/30 line-through'
                          : 'bg-[#04241b] border-[#00FFC3]/40 text-[#00FFC3]'
                      )}
                      title={isUsed ? `Keystream byte ${i}` : 'Unused keystream byte (partial final block)'}
                    >
                      <div className="text-[8px] text-text2/60">K{i}</div>
                      <div className="text-xs font-bold">{toHex(b)}</div>
                    </div>
                  );
                })}
              </div>

              {step.ctrMeta.direction === 'decrypt' && (
                <div className="p-2 rounded-lg bg-[#061B16] border border-[#00FFC3]/30 text-[10px] text-[#00FFC3]">
                  CTR Decryption runs the exact same forward AES encryption to regenerate this identical keystream — no inverse S-Box or InvMixColumns required.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── CTR MODE OPERATION 4: Byte-by-Byte Stream XOR ── */}
      {op === 'ctr-xor' && step.ctrMeta && (() => {
        const inputBlock = step.ctrMeta.inputBlock || new Uint8Array(0);
        const keystreamBlock = step.ctrMeta.keystreamBlock || new Uint8Array(16);
        const outputBlock = step.ctrMeta.outputBlock || new Uint8Array(0);
        const activeLen = step.ctrMeta.activeLength ?? inputBlock.length;
        const activeXorIdx = Math.min(currentSubStep, Math.max(0, activeLen - 1));
        const inByte = inputBlock[activeXorIdx] ?? 0;
        const ksByte = keystreamBlock[activeXorIdx] ?? 0;
        const outByte = outputBlock[activeXorIdx] ?? 0;
        const isCtrDecrypt = step.ctrMeta.direction === 'decrypt';
        const inputName = isCtrDecrypt ? 'Ciphertext' : 'Plaintext';
        const outputName = isCtrDecrypt ? 'Plaintext' : 'Ciphertext';

        const visibleIndices =
          isFullscreen || activeLen <= 8 || xorPage === 2
            ? Array.from({ length: activeLen }, (_, i) => i)
            : xorPage === 0
            ? Array.from({ length: Math.min(8, activeLen) }, (_, i) => i)
            : Array.from({ length: Math.max(0, activeLen - 8) }, (_, i) => i + 8);

        return (
          <div className="space-y-5">
            {/* Sub-step indicator bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase tracking-wider">
                  CTR XOR Byte {activeXorIdx + 1} of {activeLen}
                </span>
                <span className="text-text2 text-[11px]">
                  Byte [{activeXorIdx}]: {inputName} <strong className="text-[#f59e0b]">0x{toHex(inByte)}</strong> ⊕ Keystream <strong className="text-[#c084fc]">0x{toHex(ksByte)}</strong> = <strong className="text-[#00FFC3]">0x{toHex(outByte)}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1">
                {Array.from({ length: activeLen }).map((_, i) => (
                  <div
                    key={i}
                    onClick={() => setSubStep?.(i)}
                    className={clsx(
                      'w-2 h-2 rounded-full transition-all duration-200 cursor-pointer',
                      i === activeXorIdx
                        ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]'
                        : i < activeXorIdx
                        ? 'bg-neon/60'
                        : 'bg-bg2 border border-border/60'
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Center Layout: Progressive Byte XOR Cards + Side-by-Side Comparison */}
            <div className="flex flex-col lg:flex-row items-center justify-center gap-5 lg:gap-8">
              {/* Left: Progressive Byte XOR Cards */}
              <div className="flex flex-col items-center gap-3">
                <div
                  className={clsx(
                    'grid gap-2 sm:gap-2.5',
                    isFullscreen || xorPage === 2
                      ? 'grid-cols-4 sm:grid-cols-8'
                      : 'grid-cols-4'
                  )}
                >
                  {visibleIndices.map(byteIdx => {
                    const bIn = inputBlock[byteIdx] ?? 0;
                    const bKs = keystreamBlock[byteIdx] ?? 0;
                    const bOut = outputBlock[byteIdx] ?? 0;
                    const isActive = activeXorIdx === byteIdx;
                    const isCalculated = byteIdx <= activeXorIdx;

                    return (
                      <div
                        key={`ctr-xor-card-${byteIdx}`}
                        onClick={() => setSubStep?.(byteIdx)}
                        className={clsx(
                          'w-16 sm:w-20 p-2 rounded-2xl flex flex-col items-center justify-between gap-1 transition-all cursor-pointer select-none',
                          isActive
                            ? 'bg-[#031d24] border-2 border-[#00FFC3] shadow-[0_0_16px_#00FFC3] scale-105 z-10'
                            : 'bg-[#020e14]/90 border border-[#003c44]/70 hover:border-[#00FFC3]/50'
                        )}
                      >
                        <span className="text-[10px] font-mono text-cyan-300/80">
                          B[{byteIdx}]
                        </span>
                        <div className="w-full py-1 px-1 rounded-xl bg-[#2a170b] border border-[#d97706]/70 text-[#f59e0b] font-mono font-bold text-xs text-center">
                          {toHex(bIn)}
                        </div>
                        <span className="text-[#00FFC3] text-xs font-black leading-none">⊕</span>
                        <div className="w-full py-1 px-1 rounded-xl bg-[#1b122e] border border-[#a855f7]/70 text-[#c084fc] font-mono font-bold text-xs text-center">
                          {toHex(bKs)}
                        </div>
                        <span className="text-[#00FFC3] text-xs font-black leading-none">=</span>
                        <div className="w-full py-1 px-1 rounded-xl bg-[#05281e] border border-[#00FFC3]/70 text-[#00FFC3] font-mono font-bold text-xs text-center">
                          {isCalculated ? toHex(bOut) : '··'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {!isFullscreen && activeLen > 8 && (
                  <div className="flex flex-wrap items-center justify-between w-full max-w-sm px-1 text-xs font-mono text-text2/70 gap-2">
                    <span className="text-[11px]">
                      Showing {xorPage === 2 ? `All ${activeLen}` : xorPage === 1 ? `Bytes 8–${activeLen - 1}` : 'Bytes 0–7'} of {activeLen}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setXorPage(0)}
                        className={clsx(
                          'px-2 py-0.5 rounded text-[10px] font-bold border transition-all',
                          xorPage === 0 ? 'border-neon bg-neon/15 text-neon' : 'border-border text-text2 hover:text-white'
                        )}
                      >
                        0–7
                      </button>
                      <button
                        onClick={() => setXorPage(1)}
                        className={clsx(
                          'px-2 py-0.5 rounded text-[10px] font-bold border transition-all',
                          xorPage === 1 ? 'border-neon bg-neon/15 text-neon' : 'border-border text-text2 hover:text-white'
                        )}
                      >
                        8–{activeLen - 1}
                      </button>
                      <button
                        onClick={() => setXorPage(2)}
                        className={clsx(
                          'px-2 py-0.5 rounded text-[10px] font-bold border transition-all',
                          xorPage === 2 ? 'border-neon bg-neon/15 text-neon' : 'border-border text-text2 hover:text-white'
                        )}
                      >
                        All
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Side-by-Side Byte Stream Matrix */}
              <div className="p-4 rounded-2xl bg-[#020d0b]/90 border border-[#00FFC3]/30 space-y-3 font-mono w-full max-w-md">
                <div className="flex items-center justify-between text-[10px] border-b border-border/50 pb-2">
                  <span className="font-bold text-[#00FFC3] uppercase tracking-wider">
                    Stream XOR Comparison ({activeLen} Bytes)
                  </span>
                  {activeLen < 16 && (
                    <span className="px-2 py-0.5 rounded bg-[#f59e0b]/15 border border-[#f59e0b]/40 text-[#f59e0b] font-bold">
                      No Padding ({16 - activeLen} B unused)
                    </span>
                  )}
                </div>

                {/* Input Bytes */}
                <div>
                  <span className="text-[10px] text-[#f59e0b] uppercase block mb-1">{inputName} Block</span>
                  <div className="grid grid-cols-8 gap-1">
                    {Array.from({ length: 16 }).map((_, i) => (
                      <div
                        key={i}
                        onClick={() => i < activeLen && setSubStep?.(i)}
                        className={clsx(
                          'py-1 rounded text-center text-[10px] font-bold border cursor-pointer',
                          i >= activeLen
                            ? 'border-border/20 text-text2/25 bg-[#020B09]/30 cursor-default'
                            : i === activeXorIdx
                            ? 'border-[#f59e0b] bg-[#f59e0b]/25 text-white scale-105'
                            : 'border-[#f59e0b]/40 bg-[#2a170b]/50 text-[#f59e0b]'
                        )}
                      >
                        {i < activeLen ? toHex(inputBlock[i]) : '—'}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Keystream Bytes */}
                <div>
                  <span className="text-[10px] text-[#c084fc] uppercase block mb-1">Keystream Block</span>
                  <div className="grid grid-cols-8 gap-1">
                    {Array.from(keystreamBlock).map((b, i) => (
                      <div
                        key={i}
                        onClick={() => i < activeLen && setSubStep?.(i)}
                        className={clsx(
                          'py-1 rounded text-center text-[10px] font-bold border cursor-pointer',
                          i >= activeLen
                            ? 'border-border/20 text-text2/25 bg-[#020B09]/30 line-through cursor-default'
                            : i === activeXorIdx
                            ? 'border-[#c084fc] bg-[#a855f7]/30 text-white scale-105'
                            : 'border-[#a855f7]/40 bg-[#1b122e]/60 text-[#c084fc]'
                        )}
                      >
                        {toHex(b)}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Output Bytes */}
                <div>
                  <span className="text-[10px] text-[#00FFC3] uppercase block mb-1">
                    {outputName} Result (Progressive)
                  </span>
                  <div className="grid grid-cols-8 gap-1">
                    {Array.from({ length: 16 }).map((_, i) => {
                      const isDone = i < activeLen && i <= activeXorIdx;
                      return (
                        <div
                          key={i}
                          onClick={() => i < activeLen && setSubStep?.(i)}
                          className={clsx(
                            'py-1 rounded text-center text-[10px] font-bold border cursor-pointer',
                            i >= activeLen
                              ? 'border-border/20 text-text2/25 bg-[#020B09]/30 cursor-default'
                              : i === activeXorIdx
                              ? 'border-[#00FFC3] bg-[#00FFC3]/30 text-white scale-105 shadow-[0_0_8px_#00FFC3]'
                              : isDone
                              ? 'border-[#00FFC3]/60 bg-[#05281e] text-[#00FFC3]'
                              : 'border-border/30 bg-[#020B09]/50 text-text2/30'
                          )}
                        >
                          {i >= activeLen ? '—' : isDone ? toHex(outputBlock[i]) : '··'}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* 8-Bit Binary XOR Verification (Identical visual grammar to AddRoundKey) */}
            <div className="p-4 rounded-xl bg-bg border border-neon/30 space-y-3 font-mono text-xs">
              <div className="flex flex-wrap items-center justify-between text-sm pb-2 border-b border-border/50">
                <span className="text-text2">
                  {inputName} [{activeXorIdx}]: <strong className="text-[#f59e0b]">0x{toHex(inByte)}</strong>
                  {!isCtrDecrypt && inByte >= 32 && inByte <= 126 && (
                    <span className="text-text2/70 ml-1">('{String.fromCharCode(inByte)}')</span>
                  )}
                </span>
                <span className="text-neon font-black">⊕</span>
                <span className="text-text2">
                  Keystream [{activeXorIdx}]: <strong className="text-[#c084fc]">0x{toHex(ksByte)}</strong>
                </span>
                <span className="text-neon font-black">=</span>
                <span className="text-text2">
                  {outputName} [{activeXorIdx}]: <strong className="text-[#00FFC3]">0x{toHex(outByte)}</strong>
                  {isCtrDecrypt && outByte >= 32 && outByte <= 126 && (
                    <span className="text-[#00FFC3]/80 ml-1">('{String.fromCharCode(outByte)}')</span>
                  )}
                </span>
              </div>

              <div className="space-y-1 font-mono text-xs max-w-md mx-auto pt-1">
                <div className="flex justify-between text-text2">
                  <span>{inputName} Byte:</span>
                  <span className="tracking-widest font-bold text-[#f59e0b]">
                    {toBin(inByte).split('').join(' ')}
                  </span>
                </div>
                <div className="flex justify-between text-accent">
                  <span>Keystream Byte:</span>
                  <span className="tracking-widest font-bold text-[#c084fc]">
                    ⊕ {toBin(ksByte).split('').join(' ')}
                  </span>
                </div>
                <div className="border-t border-neon/40 my-1" />
                <div className="flex justify-between text-[#00FFC3]">
                  <span className="font-bold">Resulting {outputName}:</span>
                  <span className="tracking-widest font-black text-[#00FFC3]">
                    {toBin(outByte).split('').join(' ')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── CTR MODE OPERATION 5: Final Complete Output Summary ── */}
      {op === 'ctr-output' && step.ctrMeta && (
        <div className="space-y-4 font-mono text-xs">
          {/* Top Metadata Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-[#020B09]/90 border border-border/60">
              <span className="text-[10px] text-text2 block uppercase">Algorithm</span>
              <span className="text-neon font-bold text-sm">AES-{step.ctrMeta.keyBits}-CTR</span>
            </div>
            <div className="p-3 rounded-xl bg-[#020B09]/90 border border-border/60">
              <span className="text-[10px] text-text2 block uppercase">Blocks / Padding</span>
              <span className="text-[#00FFC3] font-bold text-sm">
                {step.ctrMeta.totalBlocks} Block{step.ctrMeta.totalBlocks > 1 ? 's' : ''} (None)
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#020B09]/90 border border-[#f59e0b]/40">
              <span className="text-[10px] text-text2 block uppercase">12-Byte Nonce</span>
              <span className="text-[#f59e0b] font-bold text-[11px] break-all">
                {Array.from(step.ctrMeta.nonce).map(toHex).join('')}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#020B09]/90 border border-[#38BDF8]/40">
              <span className="text-[10px] text-text2 block uppercase">Counter Range</span>
              <span className="text-[#38BDF8] font-bold text-sm">
                {step.ctrMeta.initialCounter} → {step.ctrMeta.counterValue}
              </span>
            </div>
          </div>

          {/* Per-Block Ledger */}
          {step.ctrMeta.allBlocks && step.ctrMeta.allBlocks.length > 0 && (
            <div className="p-3 rounded-2xl bg-[#020B09]/95 border border-border/70 space-y-2 max-h-56 overflow-y-auto">
              <span className="text-[10px] font-bold text-text2 uppercase tracking-wider block">
                Block-by-Block Execution Ledger
              </span>
              {step.ctrMeta.allBlocks.map(b => (
                <div
                  key={b.blockIndex}
                  className="p-2 rounded-xl bg-[#061B16]/70 border border-border/40 grid sm:grid-cols-[auto,1fr,1fr] gap-2 items-center text-[10px]"
                >
                  <div className="px-2 py-1 rounded bg-[#071f2b] border border-[#38BDF8]/40 text-[#38BDF8] font-bold">
                    B{b.blockIndex + 1} (Ctr {b.counterValue}) • {b.activeLength} B
                  </div>
                  <div className="truncate text-[#c084fc]">
                    KS: {Array.from(b.keystreamBlock.slice(0, b.activeLength)).map(toHex).join('')}
                  </div>
                  <div className="truncate text-[#00FFC3] font-bold">
                    OUT: {Array.from(b.outputBlock).map(toHex).join('')}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Final Result Card */}
          <div className="p-4 rounded-2xl bg-[#05281e]/70 border border-[#00FFC3]/60 space-y-2">
            <span className="text-[10px] font-bold text-[#00FFC3] uppercase tracking-wider block">
              {step.ctrMeta.direction === 'encrypt' ? 'Final Ciphertext (Hex)' : 'Recovered Original Plaintext'}
            </span>
            {step.ctrMeta.direction === 'encrypt' ? (
              <p className="text-xs text-accent font-bold break-all">
                {step.ctrMeta.fullOutputHex}
              </p>
            ) : (
              <p className="text-sm text-white font-bold break-all">
                {step.ctrMeta.fullRecoveredText}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AESVisualization;
