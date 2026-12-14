import React from 'react'
import clsx from 'clsx'
import {
  CheckCircle2,
  AlertCircle,
  Download,
  FileCode2,
  Key,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { AESVisualization } from '@/visualizations/AESVisualization'
import { RSAVisualization } from '@/visualizations/RSAVisualization'
import { SHA256Visualization } from '@/visualizations/SHA256Visualization'
import { type HybridStageSummary, type HybridStep } from '@/algorithms/hybridSteps'

interface HybridVisualizationProps {
  step: HybridStep
  stages: HybridStageSummary[]
  currentStepIndex: number
  onJumpToStep: (idx: number) => void
  opMode: 'encrypt' | 'decrypt'
  hoveredCell: number | null
  setHoveredCell: (idx: number | null) => void
  isFullscreen: boolean
  setIsFullscreen: (val: boolean | ((prev: boolean) => boolean)) => void
  subStep: number
  setSubStep: (val: number | ((prev: number) => number)) => void
  inputPreviewString: string
  onDownloadEncrypted?: () => void
  onDownloadRestored?: () => void
  encryptedFilename?: string
}

export function HybridVisualization({
  step,
  stages,
  currentStepIndex,
  onJumpToStep,
  opMode,
  hoveredCell,
  setHoveredCell,
  isFullscreen,
  setIsFullscreen,
  subStep,
  setSubStep,
  inputPreviewString,
  onDownloadEncrypted,
  onDownloadRestored,
  encryptedFilename,
}: HybridVisualizationProps) {
  const hd = step.hybridData

  const currentStageNum = step.stageNumber

  return (
    <div className="w-full space-y-4">
      {/* Stage Quick-Jump Pipeline Bar */}
      {stages.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[#020B09]/95 border border-border/70 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {stages.map((st, idx) => {
              const isActive = st.stageNumber === currentStageNum
              const isDone = st.stageNumber < currentStageNum
              const nextFirst = stages[idx + 1]?.firstStepIndex ?? Infinity
              const isInStage = currentStepIndex >= st.firstStepIndex && currentStepIndex < nextFirst
              return (
                <button
                  key={st.stageNumber}
                  onClick={() => onJumpToStep(st.firstStepIndex)}
                  className={clsx(
                    'px-2.5 py-1.5 rounded-lg font-mono text-[10px] font-bold transition-all flex items-center gap-1.5 border',
                    isActive || isInStage
                      ? 'bg-neon text-bg border-neon shadow-[0_0_12px_rgba(0,255,195,0.35)]'
                      : isDone
                        ? 'bg-neon/10 text-neon border-neon/40 hover:bg-neon/20'
                        : 'bg-[#061B16] text-text2 border-border/60 hover:text-text hover:border-accent/50'
                  )}
                >
                  <span>{st.stageNumber}.</span>
                  <span>{st.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Reused Standalone Algorithm Visualizations ── */}
      {(step.kind === 'rsa-keypair' || step.kind === 'rsa-oaep') && step.rsaStep && (
        <RSAVisualization
          step={step.rsaStep}
          opMode={opMode}
          isFullscreen={isFullscreen}
          subStep={subStep}
          setSubStep={setSubStep}
        />
      )}

      {step.kind === 'aes-ctr' && step.aesStep && (
        <AESVisualization
          step={step.aesStep}
          opMode="encrypt"
          hoveredCell={hoveredCell}
          setHoveredCell={setHoveredCell}
          isFullscreen={isFullscreen}
          setIsFullscreen={setIsFullscreen}
          subStep={subStep}
          setSubStep={setSubStep}
        />
      )}

      {step.kind === 'sha256' && step.shaStep && (
        <div className="space-y-2">
          <div className="px-3 py-2 rounded-xl bg-[#061B16] border border-[#38BDF8]/40 text-[11px] font-mono text-[#38BDF8] flex items-center justify-between gap-2">
            <span>File Integrity Hash (hashes original plaintext bytes — separate from RSA-OAEP internal SHA-256)</span>
            <span className="font-bold text-neon shrink-0">SHA-256</span>
          </div>
          <SHA256Visualization
            step={step.shaStep}
            inputMessage={inputPreviewString}
            isFullscreen={isFullscreen}
            subStep={subStep}
            setSubStep={setSubStep}
          />
        </div>
      )}

      {/* ── Stage 2 (Encrypt): AES-256 Session Key Generation ── */}
      {step.kind === 'session-key' && hd && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4 font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#020B09]/90 border border-border/60 text-xs">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-neon/15 text-neon font-bold text-[10px] border border-neon/30 uppercase">
                Session Key {Math.min(subStep, 1) + 1} of 2
              </span>
              <span className="text-text2 text-[11px]">
                {subStep === 0
                  ? 'Sampling 32 cryptographically random bytes (256 bits) for AES-CTR...'
                  : '256-bit AES session key ready for data encryption and RSA-OAEP wrapping.'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1].map(i => (
                <button
                  key={i}
                  onClick={() => setSubStep(i)}
                  className={clsx(
                    'w-2.5 h-2.5 rounded-full cursor-pointer transition-all',
                    i === subStep ? 'bg-neon scale-125 shadow-[0_0_8px_#00FFC3]' : 'bg-neon/60'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-[#061B16] border border-neon/40 space-y-2">
              <span className="text-[10px] text-neon uppercase font-bold flex items-center gap-1.5">
                <Key size={13} /> Generated 256-Bit Session Key (Hex)
              </span>
              <p className="text-white font-bold break-all text-sm tracking-wide">
                {hd.sessionKeyHex}
              </p>
              <span className="text-[10px] text-text2 block">32 bytes · 64 hex chars · Single-use per encryption</span>
            </div>

            <div className="p-4 rounded-xl bg-[#061B16] border border-[#38BDF8]/40 space-y-2">
              <span className="text-[10px] text-[#38BDF8] uppercase font-bold flex items-center gap-1.5">
                <Sparkles size={13} /> Why a Hybrid Session Key?
              </span>
              <p className="text-text2 leading-relaxed text-[11px]">
                RSA-2048 OAEP can encrypt at most 190 bytes directly and is computationally heavy. Generating a fresh 256-bit AES key encrypts arbitrary-sized files ({hd.inputMeta?.byteLength ?? 0} bytes here) at high speed, while RSA wraps only this 32-byte key.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Stage 3 (Encrypt): 12-Byte Nonce Generation ── */}
      {step.kind === 'nonce' && hd && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#F59E0B]/35 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4 font-mono text-xs">
          <div className="grid grid-cols-1 md:grid-cols-[1fr,1.2fr] gap-4">
            <div className="p-4 rounded-xl bg-[#061B16] border border-[#F59E0B]/50 space-y-2">
              <span className="text-[10px] text-[#F59E0B] uppercase font-bold block">
                Generated 12-Byte Nonce (96 Bits)
              </span>
              <p className="text-[#F59E0B] font-black text-base break-all tracking-wider">
                {hd.nonceHex}
              </p>
              <span className="text-[10px] text-text2 block">
                12 bytes · 24 hex chars · Stored in ENC1 header
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#061B16] border border-border/70 space-y-2">
              <span className="text-[10px] text-[#38BDF8] uppercase font-bold block">
                16-Byte AES-CTR Counter Block Layout
              </span>
              <div className="grid grid-cols-[3fr,1fr] gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/50">
                  <span className="text-[9px] text-[#F59E0B] uppercase block">Nonce (Bytes 0..11)</span>
                  <span className="text-white font-bold break-all">{hd.nonceHex}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/50">
                  <span className="text-[9px] text-[#38BDF8] uppercase block">Counter (12..15)</span>
                  <span className="text-[#38BDF8] font-bold">00000000 → …</span>
                </div>
              </div>
              <p className="text-[11px] text-text2">
                Each 16-byte block increments the 4-byte big-endian counter while keeping the nonce fixed.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Empty-File AES-CTR Notice ── */}
      {step.kind === 'aes-empty' && hd && (
        <div className="p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 font-mono text-xs space-y-3">
          <div className="p-4 rounded-xl bg-[#061B16] border border-neon/40 space-y-1.5">
            <span className="text-neon font-bold uppercase block">
              AES-256-CTR {hd.direction === 'encrypt' ? 'Encryption' : 'Decryption'} — 0 Bytes
            </span>
            <p className="text-text2">
              Input length is 0 bytes. Counter mode produces 0 bytes without block padding, matching Python&apos;s{' '}
              <code className="text-neon">aes_ctr(b&quot;&quot;, key, nonce)</code>.
            </p>
          </div>
        </div>
      )}

      {/* ── Stage 7 (Encrypt): Final ENC1 Assembly & Download ── */}
      {step.kind === 'assemble' && hd?.header && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/40 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/50">
            <span className="text-neon font-bold uppercase tracking-wider flex items-center gap-2">
              <Layers size={15} /> Final ENC1 Binary File Structure ({hd.header.totalByteLength} Bytes Total)
            </span>
            {onDownloadEncrypted && (
              <button
                onClick={onDownloadEncrypted}
                className="px-4 py-2 rounded-xl bg-neon text-bg font-bold text-xs flex items-center gap-2 hover:shadow-[0_0_16px_rgba(0,255,195,0.45)] transition-all"
              >
                <Download size={14} /> Download {encryptedFilename || 'encrypted.enc'}
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-border/60 bg-[#061B16]">
            <table className="w-full text-left">
              <thead className="bg-[#020B09] text-text2 border-b border-border/60">
                <tr>
                  <th className="p-2.5">Component</th>
                  <th className="p-2.5">Size</th>
                  <th className="p-2.5">Actual Value (Hex / ASCII)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                <tr>
                  <td className="p-2.5 text-neon font-bold">Magic (ENC1)</td>
                  <td className="p-2.5 text-white">4 bytes</td>
                  <td className="p-2.5 text-[#00FFC3] break-all">
                    "{hd.header.magic}" ({hd.header.magicHex})
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-[#38BDF8] font-bold">RSA Key Length (BE)</td>
                  <td className="p-2.5 text-white">2 bytes</td>
                  <td className="p-2.5 text-[#38BDF8]">
                    {hd.header.keyLength} bytes (0x{hd.header.keyLengthBytesHex})
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-accent font-bold">Encrypted Session Key</td>
                  <td className="p-2.5 text-white">{hd.header.keyLength} bytes</td>
                  <td className="p-2.5 text-text2 break-all">
                    {hd.header.encryptedSessionKeyHex.slice(0, 48)}…{hd.header.encryptedSessionKeyHex.slice(-24)}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 text-[#F59E0B] font-bold">AES-CTR Nonce</td>
                  <td className="p-2.5 text-white">12 bytes</td>
                  <td className="p-2.5 text-[#F59E0B] break-all">{hd.header.nonceHex}</td>
                </tr>
                <tr>
                  <td className="p-2.5 text-neon font-bold">SHA-256 Digest (ASCII)</td>
                  <td className="p-2.5 text-white">64 ASCII chars</td>
                  <td className="p-2.5 text-neon break-all">{hd.header.fileHash}</td>
                </tr>
                <tr>
                  <td className="p-2.5 text-white font-bold">AES-CTR Ciphertext</td>
                  <td className="p-2.5 text-white">{hd.header.ciphertext.length} bytes</td>
                  <td className="p-2.5 text-text2 break-all">{hd.ciphertextHexPreview}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Stage 1 (Decrypt): Parse ENC1 File ── */}
      {step.kind === 'parse' && hd?.header && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#38BDF8]/40 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/50">
            <span className="text-[#38BDF8] font-bold uppercase tracking-wider flex items-center gap-2">
              <FileCode2 size={15} /> Loaded ENC1 Envelope: {hd.inputMeta?.filename}
            </span>
            <span className="px-2.5 py-0.5 rounded bg-neon/15 text-neon font-bold">
              Header Validated ({hd.header.headerByteLength} B header + {hd.header.ciphertext.length} B ciphertext)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[#061B16] border border-neon/40">
              <span className="text-[10px] text-text2 uppercase block">Magic &amp; Key Length</span>
              <span className="text-neon font-bold block mt-1">
                "{hd.header.magic}" · {hd.header.keyLength} bytes ({hd.header.keyLength * 8}-bit RSA)
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#061B16] border border-[#F59E0B]/40">
              <span className="text-[10px] text-text2 uppercase block">Extracted Nonce (12 B)</span>
              <span className="text-[#F59E0B] font-bold break-all block mt-1">{hd.header.nonceHex}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#061B16] border border-border">
              <span className="text-[10px] text-text2 uppercase block">Ciphertext Payload</span>
              <span className="text-white font-bold block mt-1">{hd.header.ciphertext.length} bytes</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#061B16] border border-border/70 space-y-1">
            <span className="text-[10px] text-text2 uppercase block">Stored SHA-256 Digest (64 ASCII Hex)</span>
            <p className="text-neon font-bold break-all">{hd.header.fileHash}</p>
          </div>

          <div className="p-3 rounded-xl bg-[#061B16] border border-border/70 space-y-1">
            <span className="text-[10px] text-text2 uppercase block">Extracted Ciphertext Preview</span>
            <p className="text-text2 break-all">{hd.ciphertextHexPreview}</p>
          </div>
        </div>
      )}

      {/* ── Stage 4 (Decrypt): SHA-256 Verification ── */}
      {step.kind === 'verify' && hd && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4 font-mono text-xs">
          <div
            className={clsx(
              'p-4 rounded-xl border-2 flex flex-wrap items-center justify-between gap-3',
              hd.integrityValid
                ? 'bg-[#05281e] border-neon text-neon shadow-[0_0_20px_rgba(0,255,195,0.2)]'
                : 'bg-failure/10 border-failure text-failure shadow-[0_0_20px_rgba(255,0,85,0.2)]'
            )}
          >
            <div className="flex items-center gap-2.5 font-bold text-sm">
              {hd.integrityValid ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              <span>
                {hd.integrityValid
                  ? 'Integrity check passed — Computed SHA-256 matches stored header digest'
                  : 'Integrity check failed — Computed SHA-256 does NOT match stored header digest'}
              </span>
            </div>
            <span className="text-[10px] uppercase px-2 py-0.5 rounded border border-current">
              {hd.totalBytes ?? 0} recovered bytes
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="p-3.5 rounded-xl bg-[#061B16] border border-border/70 space-y-1">
              <span className="text-[10px] text-[#38BDF8] uppercase font-bold block">
                Newly Calculated SHA-256 Digest (of Recovered Plaintext)
              </span>
              <p className="text-white font-bold break-all">{hd.calculatedHash}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#061B16] border border-border/70 space-y-1">
              <span className="text-[10px] text-[#F59E0B] uppercase font-bold block">
                Stored SHA-256 Digest (from ENC1 Header)
              </span>
              <p className="text-white font-bold break-all">{hd.storedHash}</p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#061B16]/70 border border-border/50 text-[11px] text-text2">
            Note: Comparing unkeyed SHA-256 digests verifies file integrity against accidental corruption or modification when the header hash is trusted; it is not a digital signature or keyed MAC.
          </div>
        </div>
      )}

      {/* ── Stage 5 (Decrypt): Restore Original File ── */}
      {step.kind === 'restore' && hd && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#020B09]/95 border border-[#00FFC3]/30 shadow-[0_0_25px_rgba(0,0,0,0.6)] space-y-4 font-mono text-xs">
          {hd.integrityValid && hd.recoveredBytes ? (
            <>
              <div className="p-4 rounded-xl bg-[#05281e] border-2 border-neon flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-neon font-bold">
                  <ShieldCheck size={20} />
                  <div>
                    <div className="text-sm">File Decrypted &amp; Verified Successfully</div>
                    <div className="text-[11px] text-text2 font-normal">
                      {hd.restoredFilename} · {hd.recoveredBytes.length} bytes · {hd.restoredMimeType}
                    </div>
                  </div>
                </div>
                {onDownloadRestored && (
                  <button
                    onClick={onDownloadRestored}
                    className="px-4 py-2 rounded-xl bg-neon text-bg font-bold text-xs flex items-center gap-2 hover:shadow-[0_0_16px_rgba(0,255,195,0.45)] transition-all"
                  >
                    <Download size={14} /> Download {hd.restoredFilename}
                  </button>
                )}
              </div>

              {hd.recoveredBytes.length > 0 && hd.recoveredBytes.length <= 4096 && hd.restoredMimeType?.startsWith('text/') && (
                <div className="p-3.5 rounded-xl bg-[#061B16] border border-border/70 space-y-1">
                  <span className="text-[10px] text-neon uppercase font-bold block">Recovered Text Preview</span>
                  <pre className="text-white whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                    {new TextDecoder().decode(hd.recoveredBytes)}
                  </pre>
                </div>
              )}
            </>
          ) : (
            <div className="p-4 rounded-xl bg-failure/10 border-2 border-failure text-failure flex items-center gap-3">
              <Lock size={20} />
              <div>
                <div className="font-bold text-sm">Restoration Blocked — Integrity Check Failed</div>
                <div className="text-[11px] text-text2 mt-0.5">
                  The decrypted data failed SHA-256 verification and cannot be presented as a valid restored file.
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default HybridVisualization
