import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Play, Pause, ChevronLeft, ChevronRight, RotateCcw,
  Key, Shield, Hash, Lock, Unlock, Copy, Check, Sparkles,
  ArrowRight, RefreshCw, CheckCircle2, AlertCircle, Eye, Sliders,
  Volume2, VolumeX, Maximize2, Minimize2, X, Layers, Upload, Download, Square
} from 'lucide-react'
import clsx from 'clsx'
import { AlgoBadge } from '@/components/ui/AlgoBadge'
import { AESVisualization } from '@/visualizations/AESVisualization'
import { RSAVisualization } from '@/visualizations/RSAVisualization'
import { SHA256Visualization } from '@/visualizations/SHA256Visualization'
import { HybridVisualization } from '@/visualizations/HybridVisualization'
import {
  getSteps as aesGetSteps, getDecryptSteps as aesGetDecryptSteps,
  getCTRSteps as aesGetCTRSteps,
  aesEncryptText, aesDecryptText,
  aesCtrEncryptText, aesCtrDecryptText,
  generateKey, generateNonce, bytesToHex, hexToBytes,
  SBOX, INV_SBOX, type AESStep
} from '@/algorithms/aes'
import {
  getSteps as rsaGetSteps, generateKeys as rsaGenerateKeys, generateToyKeys,
  rsaEncryptText, rsaDecryptText, type RSAStep, type RSAKeyPair
} from '@/algorithms/rsa'
import {
  getSteps as sha256GetSteps, hashHex as sha256HashHex,
  type SHA256Step, avalancheDemo
} from '@/algorithms/sha256'
import {
  buildEncryptedFilename,
  buildKeyPairFromJwks,
  generateHybridRSAKeyPair,
  hybridDecryptBytes,
  hybridEncryptBytes,
  restoreOriginalFilename,
  type HybridDecryptResult,
  type HybridEncryptResult,
  type HybridRSAKeyPair,
} from '@/algorithms/hybrid'
import {
  buildHybridDecryptSteps,
  buildHybridEncryptSteps,
  getHybridNarrationMeta,
  type HybridInputMeta,
  type HybridStageSummary,
  type HybridStep,
} from '@/algorithms/hybridSteps'

type AlgoId = 'aes' | 'rsa' | 'sha256' | 'hybrid'
type OperationMode = 'encrypt' | 'decrypt'

const HYBRID_KEY_STORAGE_KEY = 'cryptex_hybrid_rsa_jwk_v1'

export default function Visualization() {
  const [algo, setAlgo] = useState<AlgoId>('aes')
  const [opMode, setOpMode] = useState<OperationMode>('encrypt')
  const [copied, setCopied] = useState(false)

  // ── AES States ─────────────────────────────────────────────────────────────
  const [aesMode, setAesMode] = useState<'ecb' | 'ctr'>('ecb')
  const [aesKeySize, setAesKeySize] = useState<128 | 192 | 256>(128)
  const [aesPlaintext, setAesPlaintext] = useState('government to protect classified information')
  const [aesKeyHex, setAesKeyHex] = useState('000102030405060708090a0b0c0d0e0f')
  const [aesCiphertextHex, setAesCiphertextHex] = useState('')
  const [aesDecryptedText, setAesDecryptedText] = useState('')
  const [aesCtrNonceHex, setAesCtrNonceHex] = useState('a1b2c3d4e5f60718293a4b5c')
  const [aesCtrCounter, setAesCtrCounter] = useState<number>(0)
  const [aesCtrCiphertextHex, setAesCtrCiphertextHex] = useState('')
  const [aesCtrDecryptedText, setAesCtrDecryptedText] = useState('')
  const [lastCtrSnapshot, setLastCtrSnapshot] = useState<{ hex: string; nonceHex: string; counter: number } | null>(null)
  const [aesError, setAesError] = useState<string | null>(null)
  const [aesSuccess, setAesSuccess] = useState<string | null>(null)

  // ── RSA States ─────────────────────────────────────────────────────────────
  const [rsaPlaintext, setRsaPlaintext] = useState('HELLO CRYPTEX')
  const [rsaKeys, setRsaKeys] = useState<RSAKeyPair>(() => generateToyKeys(61n, 53n, 17n))
  const [rsaCipherNumbers, setRsaCipherNumbers] = useState<bigint[]>([])
  const [rsaCipherHex, setRsaCipherHex] = useState<string[]>([])
  const [rsaDecryptedText, setRsaDecryptedText] = useState('')
  const [rsaError, setRsaError] = useState<string | null>(null)

  // ── SHA-256 States ─────────────────────────────────────────────────────────
  const [shaInput, setShaInput] = useState('HELLO WORLD, WELCOME TO CRYPTEX')
  const [shaHash, setShaHash] = useState('')
  const [shaVerifyInput, setShaVerifyInput] = useState('')
  const [shaVerifyStatus, setShaVerifyStatus] = useState<'match' | 'mismatch' | null>(null)

  // ── Hybrid (AES + RSA + SHA-256) States ────────────────────────────────────
  const [hybridKeyPair, setHybridKeyPair] = useState<HybridRSAKeyPair | null>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.sessionStorage.getItem(HYBRID_KEY_STORAGE_KEY) : null
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (parsed?.publicKey && parsed?.privateKey) {
        return buildKeyPairFromJwks(parsed.publicKey, parsed.privateKey)
      }
    } catch {
      // Ignore malformed sessionStorage entries
    }
    return null
  })
  const [hybridInputMode, setHybridInputMode] = useState<'text' | 'file'>('text')
  const [hybridTextInput, setHybridTextInput] = useState('HELLO WORLD, WELCOME TO CRYPTEX')
  const [hybridUploadFile, setHybridUploadFile] = useState<{
    name: string
    mimeType: string
    bytes: Uint8Array
  } | null>(null)
  const [hybridEncUploadFile, setHybridEncUploadFile] = useState<{
    name: string
    bytes: Uint8Array
    knownOriginalName?: string
  } | null>(null)
  const [hybridEncryptResult, setHybridEncryptResult] = useState<HybridEncryptResult | null>(null)
  const [hybridEncryptedFilename, setHybridEncryptedFilename] = useState<string>('encrypted_message.txt.enc')
  const [hybridDecryptResult, setHybridDecryptResult] = useState<HybridDecryptResult | null>(null)
  const [hybridRestoredInfo, setHybridRestoredInfo] = useState<{ name: string; mimeType: string } | null>(null)
  const [hybridStages, setHybridStages] = useState<HybridStageSummary[]>([])
  const [hybridStagesDecrypt, setHybridStagesDecrypt] = useState<HybridStageSummary[]>([])
  const [hybridEncStepsCache, setHybridEncStepsCache] = useState<HybridStep[]>([])
  const [hybridDecStepsCache, setHybridDecStepsCache] = useState<HybridStep[]>([])
  const [hybridInputPreview, setHybridInputPreview] = useState<string>('HELLO WORLD, WELCOME TO CRYPTEX')
  const [hybridBusy, setHybridBusy] = useState(false)
  const [hybridError, setHybridError] = useState<string | null>(null)
  const [hybridSuccess, setHybridSuccess] = useState<string | null>(null)

  // ── Stepper Engine ─────────────────────────────────────────────────────────
  const [steps, setSteps] = useState<(AESStep | RSAStep | SHA256Step | HybridStep)[]>([])
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [subStep, setSubStep] = useState<number>(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1)
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false)
  const [hoveredCell, setHoveredCell] = useState<number | null>(null)
  const [isGlobalFullscreen, setIsGlobalFullscreen] = useState(false)
  const [replayTick, setReplayTick] = useState(0)

  // Maximum sub-steps for operations across all algorithms (AES, RSA, SHA-256, Hybrid)
  const getMaxSubStep = (step: any, algorithm: AlgoId): number => {
    if (!step) return 0
    if (algorithm === 'hybrid') {
      const hs = step as HybridStep
      if (hs.kind === 'rsa-keypair') return 1
      if (hs.kind === 'session-key') return 1
      if (hs.kind === 'rsa-oaep') return 4
      if (hs.kind === 'aes-ctr' && hs.aesStep) return getMaxSubStep(hs.aesStep, 'aes')
      if (hs.kind === 'sha256' && hs.shaStep) return getMaxSubStep(hs.shaStep, 'sha256')
      return 0
    }
    if (algorithm === 'aes') {
      const op = (step.operation as string || '').toLowerCase()
      if (op === 'subbytes' || op === 'invsubbytes') return 15
      if (op === 'shiftrows' || op === 'invshiftrows') return 3
      if (op === 'mixcolumns' || op === 'invmixcolumns') return 3
      if (op === 'addroundkey') return 15
      if (op === 'ctr-counter-block') return 2
      if (op === 'ctr-keystream') return 1
      if (op === 'ctr-xor') return Math.max(0, (step.ctrMeta?.activeLength ?? 16) - 1)
      return 0
    }
    if (algorithm === 'rsa') {
      const op = (step.operation || step.id || '').toLowerCase()
      if (op === 'primes') return 2
      if (op === 'modulus') return 2
      if (op === 'totient') return 2
      if (op === 'pubexp') return 2
      if (op === 'privkey') return Math.max(1, (step.euclidSteps?.length ?? 2) - 1)
      if (op === 'keypair') return 1
      if (op === 'plaintext') return 2
      if (op === 'encrypt' || op === 'decrypt') {
        return Math.max(1, (step.squareMultiplyBits?.length ?? 1) - 1)
      }
      if (op === 'recovery') return 1
      if (op === 'oaep') return 1
      return 0
    }
    if (algorithm === 'sha256') {
      const op = (step.operation || step.id || '').toLowerCase()
      if (op === 'input') return 2
      if (op === 'padding') return 3
      if (op === 'blocks') return 2
      if (op === 'init' || op === 'init-hash') return 3
      if (op === 'schedule') return 2
      if (op === 'round') return 4
      if (op === 'update' || op === 'update-state') return 1
      if (op === 'output') return 1
      if (op === 'oneway' || op === 'one-way') return 1
      return 0
    }
    return 0
  }

  // Toggle fullscreen with both native browser Fullscreen API and overlay
  const handleToggleFullscreen = useCallback(() => {
    setIsGlobalFullscreen(prev => {
      const next = !prev
      if (next) {
        try {
          if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {})
          }
        } catch (e) {}
      } else {
        try {
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {})
          }
        } catch (e) {}
      }
      return next
    })
  }, [])

  const handleExitFullscreen = useCallback(() => {
    setIsGlobalFullscreen(false)
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {})
      }
    } catch (e) {}
  }, [])

  // Sync state if user exits browser native fullscreen (e.g. via browser Esc)
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isGlobalFullscreen) {
        setIsGlobalFullscreen(false)
      }
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [isGlobalFullscreen])

  // Prevent background body scroll when in fullscreen
  useEffect(() => {
    if (isGlobalFullscreen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isGlobalFullscreen])

  // Listen for 'Q' / 'Escape' to exit fullscreen (ignoring input/textarea fields)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase()
      if (tag === 'input' || tag === 'textarea') return

      if (e.key === 'q' || e.key === 'Q' || e.key === 'Escape') {
        if (isGlobalFullscreen) {
          handleExitFullscreen()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isGlobalFullscreen, handleExitFullscreen])

  // Ref tracking to ensure step explanation is only read once per step
  const spokenStepRef = useRef<number | null>(null);
  // Track which operation names have already been narrated to avoid repetition
  const spokenOpsRef = useRef<Set<string>>(new Set())
  const isPlayingRef = useRef(isPlaying)
  isPlayingRef.current = isPlaying
  // Keep strong reference to prevent Chromium garbage collection of SpeechSynthesisUtterance
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false)
  const isSpeakingRef = useRef<boolean>(false)

  // Pre-load voices
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices()
      const handler = () => { window.speechSynthesis.getVoices() }
      window.speechSynthesis.addEventListener('voiceschanged', handler)
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', handler)
      }
    }
  }, [])

  // Helper to pick a high quality female voice
  const getFemaleVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
    const voices = window.speechSynthesis.getVoices()
    if (!voices.length) return null
    const femaleKeywords = ['zira', 'samantha', 'victoria', 'karen', 'hazel', 'susan', 'catherine', 'jenny', 'aria', 'female']
    const enVoices = voices.filter(v => v.lang.startsWith('en'))
    const matched = enVoices.find(v => femaleKeywords.some(kw => v.name.toLowerCase().includes(kw)))
    return matched || enVoices[0] || voices[0] || null
  }, [])

  // Stop active speech synthesis immediately (with Chrome bug workaround)
  const stopVoice = useCallback(() => {
    isSpeakingRef.current = false
    setIsSpeaking(false)
    activeUtteranceRef.current = null
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      // Chrome sometimes gets stuck after cancel(); calling resume() resets the internal state
      window.speechSynthesis.resume()
    }
  }, [])

  // Speak step once using a female voice: announces step and why it matters, then stops
  const speakStep = useCallback((stepIndex: number, onEnd?: () => void) => {
    // Narrator must NEVER speak unless Play is actively ON
    if (!isPlayingRef.current) {
      onEnd?.()
      return
    }

    const target = steps[stepIndex]
    if (!target || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.()
      return
    }

    stopVoice()

    // Clean formatting for voice so it naturally pronounces technical terms
    const cleanForSpeech = (str: string) => {
      return str
        .replace(/\bbytes\b/gi, 'bites')
        .replace(/\bbyte\b/gi, 'bite')
        .replace(/\bS-box\b/gi, 'S box')
        .replace(/\bSubBytes\b/gi, 'Sub Bytes')
        .replace(/\bShiftRows\b/gi, 'Shift Rows')
        .replace(/\bMixColumns\b/gi, 'Mix Columns')
        .replace(/\bAddRoundKey\b/gi, 'Add Round Key')
        .replace(/\bXORed\b/gi, 'exclusive ORed')
        .replace(/\bXORs\b/gi, 'exclusive ORs')
        .replace(/\bXOR\b/gi, 'exclusive OR')
        .replace(/GF\(2\^8\)/gi, 'Galois field')
        .replace(/φ\(n\)/gi, 'phi of n')
        .replace(/\bmod\b/gi, 'modulo')
        .replace(/gcd\(/gi, 'greatest common divisor of ')
        .replace(/Σ0/gi, 'uppercase Sigma zero')
        .replace(/Σ1/gi, 'uppercase Sigma one')
        .replace(/σ0/gi, 'sigma zero')
        .replace(/σ1/gi, 'sigma one')
        .replace(/ROTR\^?(\d+)/gi, 'rotate right by $1')
        .replace(/SHR\^?(\d+)/gi, 'shift right by $1')
        .replace(/\s*\([^)]*\)/g, '') // remove parentheticals
        .replace(/0x[0-9a-fA-F]+/g, '') // remove raw hex values
        .replace(/←\d/g, '')
        .replace(/⊕|\^/g, ' exclusive OR ')
        .replace(/\s+/g, ' ')
        .trim()
    }

    const speechText = cleanForSpeech(target.explanation || `${target.title}. ${target.whyItMatters}.`)

    const utterance = new SpeechSynthesisUtterance(speechText)
    activeUtteranceRef.current = utterance
    const voice = getFemaleVoice()
    if (voice) utterance.voice = voice
    utterance.rate = 1.05 * playbackSpeed
    utterance.pitch = 1.05

    isSpeakingRef.current = true
    setIsSpeaking(true)

    let called = false
    let speechGuard: any = null

    const handleFinished = () => {
      if (called) return
      called = true
      if (speechGuard) clearTimeout(speechGuard)
      // CRITICAL: Only update speaking state if THIS utterance is still the active one.
      // When stopVoice() cancels the old utterance and a new one is queued,
      // the old utterance's onend/onerror fires asynchronously. Without this guard,
      // it would set isSpeaking=false and clobber the NEW utterance's speaking state.
      if (activeUtteranceRef.current === utterance) {
        isSpeakingRef.current = false
        setIsSpeaking(false)
        activeUtteranceRef.current = null
      }
      onEnd?.()
    }

    // Safety timeout fallback (generous 45s so long narrations are never prematurely cut off)
    speechGuard = setTimeout(() => {
      if (isSpeakingRef.current && activeUtteranceRef.current === utterance) {
        handleFinished()
      }
    }, 45000)

    utterance.onend = handleFinished
    utterance.onerror = (ev) => {
      // Ignore events from stale utterances that were already replaced
      if (activeUtteranceRef.current !== utterance) return
      // 'interrupted'/'canceled' are expected when stopVoice() calls cancel()
      if (ev.error === 'interrupted' || ev.error === 'canceled') return
      handleFinished()
    }

    // Chrome bug workaround: ensure synthesis is not stuck in paused state
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume()
    }

    // Small delay to let the cancel()+resume() fully settle before queueing a new utterance
    setTimeout(() => {
      if (!isPlayingRef.current) {
        handleFinished()
        return
      }
      // Double-check synthesis isn't stuck
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume()
      }
      window.speechSynthesis.speak(utterance)
    }, 50)
  }, [steps, playbackSpeed, getFemaleVoice, stopVoice])

  // Helper for copying
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // ── AES Actions ────────────────────────────────────────────────────────────
  const handleGenerateAESKey = () => {
    const newKey = generateKey(aesKeySize)
    const hex = bytesToHex(newKey)
    setAesKeyHex(hex)
    setAesError(null)
  }

  const handleGenerateCTRNonce = () => {
    const newNonce = generateNonce()
    setAesCtrNonceHex(bytesToHex(newNonce))
    setAesError(null)
  }

  // Handle key size change
  const handleKeySizeChange = (size: 128 | 192 | 256) => {
    setAesKeySize(size)
    const newKey = generateKey(size)
    setAesKeyHex(bytesToHex(newKey))
    setAesError(null)
  }

  const runAESEncrypt = (modeOverride?: 'ecb' | 'ctr') => {
    const activeMode = modeOverride ?? aesMode
    try {
      setAesError(null)
      const keyBytes = hexToBytes(aesKeyHex)
      if (keyBytes.length !== aesKeySize / 8) {
        throw new Error(`AES-${aesKeySize} key must be exactly ${aesKeySize / 4} hex characters (${aesKeySize / 8} bytes)`)
      }

      if (activeMode === 'ctr') {
        const nonceBytes = hexToBytes(aesCtrNonceHex)
        if (nonceBytes.length !== 12) {
          throw new Error('AES-CTR nonce must be exactly 24 hex characters (12 bytes)')
        }
        const safeCounter = Number.isFinite(aesCtrCounter) && aesCtrCounter >= 0 ? Math.floor(aesCtrCounter) >>> 0 : 0
        const res = aesCtrEncryptText(aesPlaintext, keyBytes, nonceBytes, safeCounter)
        setAesCtrCiphertextHex(res.hex)
        setLastCtrSnapshot({ hex: res.hex, nonceHex: bytesToHex(nonceBytes), counter: safeCounter })
        setAesSuccess('CTR ENCRYPTION COMPLETED ✓')

        const visualSteps = aesGetCTRSteps(aesPlaintext, keyBytes, nonceBytes, 'encrypt', safeCounter)
        setSteps(visualSteps)
        setCurrentStepIndex(0)
        setSubStep(0)
        spokenOpsRef.current.clear()
        spokenStepRef.current = null
        return
      }

      const res = aesEncryptText(aesPlaintext, keyBytes)
      setAesCiphertextHex(res.hex)
      setAesSuccess('ENCRYPTION COMPLETED ✓')

      // Compute visual steps for first block
      const firstBlock = res.blocks[0] || new Uint8Array(16)
      const visualSteps = aesGetSteps(firstBlock, keyBytes)
      setSteps(visualSteps)
      setCurrentStepIndex(0)
    } catch (err: any) {
      setAesError(err.message || 'Encryption failed')
      setAesSuccess(null)
    }
  }

  const handleAESEncrypt = () => runAESEncrypt()

  const runAESDecrypt = (modeOverride?: 'ecb' | 'ctr') => {
    const activeMode = modeOverride ?? aesMode
    try {
      setAesError(null)
      const keyBytes = hexToBytes(aesKeyHex)
      if (keyBytes.length !== aesKeySize / 8) {
        throw new Error(`AES-${aesKeySize} key must be exactly ${aesKeySize / 4} hex characters`)
      }

      if (activeMode === 'ctr') {
        const nonceBytes = hexToBytes(aesCtrNonceHex)
        if (nonceBytes.length !== 12) {
          throw new Error('AES-CTR nonce must be exactly 24 hex characters (12 bytes)')
        }
        const cleanHex = aesCtrCiphertextHex.replace(/\s+/g, '')
        if (!cleanHex || cleanHex.length < 2 || cleanHex.length % 2 !== 0) {
          throw new Error('Enter valid hexadecimal ciphertext (even number of hex characters)')
        }
        const safeCounter = Number.isFinite(aesCtrCounter) && aesCtrCounter >= 0 ? Math.floor(aesCtrCounter) >>> 0 : 0
        const res = aesCtrDecryptText(cleanHex, keyBytes, nonceBytes, safeCounter)
        setAesCtrDecryptedText(res.text)
        setAesSuccess('CTR DECRYPTION SUCCESSFUL ✓')

        const visualSteps = aesGetCTRSteps(cleanHex, keyBytes, nonceBytes, 'decrypt', safeCounter)
        setSteps(visualSteps)
        setCurrentStepIndex(0)
        setSubStep(0)
        spokenOpsRef.current.clear()
        spokenStepRef.current = null
        return
      }

      const recovered = aesDecryptText(aesCiphertextHex, keyBytes)
      setAesDecryptedText(recovered)
      setAesSuccess('DECRYPTION SUCCESSFUL ✓')

      // Compute reverse visual steps for first block
      const ctBytes = hexToBytes(aesCiphertextHex.substring(0, 32))
      if (ctBytes.length === 16) {
        const visualSteps = aesGetDecryptSteps(ctBytes, keyBytes)
        setSteps(visualSteps)
        setCurrentStepIndex(0)
      }
    } catch (err: any) {
      setAesError(err.message || 'Decryption failed')
      setAesSuccess(null)
    }
  }

  const handleAESDecrypt = () => runAESDecrypt()

  const handleAESModeChange = (nextMode: 'ecb' | 'ctr') => {
    if (nextMode === aesMode) return
    setIsPlaying(false)
    stopVoice()
    spokenOpsRef.current.clear()
    spokenStepRef.current = null
    setSubStep(0)
    setCurrentStepIndex(0)
    setAesError(null)
    setAesSuccess(null)
    setAesMode(nextMode)

    if (opMode === 'decrypt') {
      if (nextMode === 'ctr' && aesCtrCiphertextHex.trim().length >= 2) {
        runAESDecrypt('ctr')
      } else if (nextMode === 'ecb' && aesCiphertextHex.trim().length >= 32) {
        runAESDecrypt('ecb')
      } else {
        runAESEncrypt(nextMode)
      }
    } else {
      runAESEncrypt(nextMode)
    }
  }

  // ── RSA Actions ────────────────────────────────────────────────────────────
  const handleGenerateRSAKeys = () => {
    try {
      const keys = rsaGenerateKeys()
      setRsaKeys(keys)
      setRsaError(null)
    } catch (e: any) {
      setRsaError(e.message)
    }
  }

  const handleRSAEncrypt = () => {
    try {
      setRsaError(null)
      const { cipherNumbers, hexArray } = rsaEncryptText(rsaPlaintext, { e: rsaKeys.e, n: rsaKeys.n })
      setRsaCipherNumbers(cipherNumbers)
      setRsaCipherHex(hexArray)

      // Visual steps
      const visualSteps = rsaGetSteps(rsaPlaintext, rsaKeys)
      setSteps(visualSteps)
      setCurrentStepIndex(0)
    } catch (e: any) {
      setRsaError(e.message)
    }
  }

  const handleRSADecrypt = () => {
    try {
      setRsaError(null)
      if (rsaCipherNumbers.length === 0) {
        throw new Error('Encrypt a message first to generate ciphertext')
      }
      const plain = rsaDecryptText(rsaCipherNumbers, { d: rsaKeys.d, n: rsaKeys.n })
      setRsaDecryptedText(plain)

      // Set visualization steps and navigate to decryption
      const visualSteps = rsaGetSteps(rsaPlaintext, rsaKeys)
      setSteps(visualSteps)
      const decIdx = visualSteps.findIndex(s => s.id === 'decrypt')
      setCurrentStepIndex(decIdx !== -1 ? decIdx : 0)
    } catch (e: any) {
      setRsaError(e.message)
    }
  }

  // ── SHA-256 Actions ────────────────────────────────────────────────────────
  const handleSHA256Hash = () => {
    const digest = sha256HashHex(shaInput)
    setShaHash(digest)

    const visualSteps = sha256GetSteps(shaInput)
    setSteps(visualSteps)
    setCurrentStepIndex(0)
  }

  const handleVerifySHA256 = () => {
    if (!shaVerifyInput) return
    const actual = sha256HashHex(shaVerifyInput).toLowerCase().trim()
    const target = shaHash.toLowerCase().trim()
    if (actual === target) {
      setShaVerifyStatus('match')
    } else {
      setShaVerifyStatus('mismatch')
    }
  }

  // ── Hybrid (AES + RSA + SHA-256) Actions ───────────────────────────────────
  const persistHybridKeyPair = (kp: HybridRSAKeyPair | null) => {
    try {
      if (typeof window === 'undefined') return
      if (!kp || !kp.jwkPublic || !kp.jwkPrivate) {
        window.sessionStorage.removeItem(HYBRID_KEY_STORAGE_KEY)
      } else {
        window.sessionStorage.setItem(
          HYBRID_KEY_STORAGE_KEY,
          JSON.stringify({ publicKey: kp.jwkPublic, privateKey: kp.jwkPrivate })
        )
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  const ensureHybridKeyPair = async (): Promise<HybridRSAKeyPair> => {
    if (hybridKeyPair) return hybridKeyPair
    const kp = await generateHybridRSAKeyPair()
    setHybridKeyPair(kp)
    persistHybridKeyPair(kp)
    return kp
  }

  const handleHybridGenerateKeys = async () => {
    try {
      setHybridBusy(true)
      setHybridError(null)
      const kp = await generateHybridRSAKeyPair()
      setHybridKeyPair(kp)
      persistHybridKeyPair(kp)
      setHybridSuccess(`Generated new 2048-bit RSA-OAEP key pair (Fingerprint: ${kp.publicKey.fingerprint})`)
    } catch (err: any) {
      setHybridError(err?.message || 'Failed to generate 2048-bit RSA key pair')
    } finally {
      setHybridBusy(false)
    }
  }

  const handleHybridClearKeys = () => {
    setHybridKeyPair(null)
    persistHybridKeyPair(null)
    setHybridSuccess(null)
    setHybridError(null)
  }

  const handleHybridExportKeys = () => {
    if (!hybridKeyPair?.jwkPublic || !hybridKeyPair?.jwkPrivate) {
      setHybridError('No exportable RSA key pair is currently loaded in session')
      return
    }
    const payload = JSON.stringify(
      { publicKey: hybridKeyPair.jwkPublic, privateKey: hybridKeyPair.jwkPrivate },
      null,
      2
    )
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cryptex_rsa2048_${hybridKeyPair.publicKey.fingerprint}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleHybridImportKeys = async (file: File | undefined) => {
    if (!file) return
    try {
      setHybridError(null)
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed?.publicKey || !parsed?.privateKey) {
        throw new Error('Key file must contain publicKey and privateKey JWK fields')
      }
      const kp = buildKeyPairFromJwks(parsed.publicKey, parsed.privateKey)
      setHybridKeyPair(kp)
      persistHybridKeyPair(kp)
      setHybridSuccess(`Imported 2048-bit RSA key pair (Fingerprint: ${kp.publicKey.fingerprint})`)
    } catch (err: any) {
      setHybridError(err?.message || 'Failed to import RSA key pair JSON')
    }
  }

  const triggerDownloadBytes = (bytes: Uint8Array, filename: string, mimeType: string) => {
    const copy = new Uint8Array(bytes.length)
    copy.set(bytes)
    const blob = new Blob([copy.buffer], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleHybridEncrypt = async () => {
    try {
      setIsPlaying(false)
      stopVoice()
      setHybridError(null)
      setHybridSuccess(null)
      setHybridBusy(true)

      let inputBytes: Uint8Array
      let inputMeta: HybridInputMeta

      if (hybridInputMode === 'text') {
        if (!hybridTextInput || hybridTextInput.length === 0) {
          throw new Error('Missing input: enter text or switch to File Upload to encrypt')
        }
        inputBytes = new TextEncoder().encode(hybridTextInput)
        inputMeta = {
          sourceType: 'text',
          filename: 'message.txt',
          mimeType: 'text/plain;charset=utf-8',
          byteLength: inputBytes.length,
          previewText: hybridTextInput,
        }
        setHybridInputPreview(hybridTextInput)
      } else {
        if (!hybridUploadFile) {
          throw new Error('Missing input: select a file to encrypt')
        }
        inputBytes = hybridUploadFile.bytes
        inputMeta = {
          sourceType: 'file',
          filename: hybridUploadFile.name,
          mimeType: hybridUploadFile.mimeType || 'application/octet-stream',
          byteLength: inputBytes.length,
        }
        setHybridInputPreview(
          inputBytes.length <= 256 && (hybridUploadFile.mimeType.startsWith('text/') || hybridUploadFile.name.endsWith('.txt'))
            ? new TextDecoder().decode(inputBytes)
            : `[Binary file: ${hybridUploadFile.name} · ${inputBytes.length} bytes]`
        )
      }

      const kp = await ensureHybridKeyPair()
      const result = await hybridEncryptBytes(inputBytes, kp.publicKey)
      const encFilename = buildEncryptedFilename(inputMeta.filename)
      const built = buildHybridEncryptSteps(result, kp.publicKey, inputMeta)

      setHybridEncryptResult(result)
      setHybridEncryptedFilename(encFilename)
      setHybridStages(built.stages)
      setHybridEncStepsCache(built.steps)

      setHybridEncUploadFile({
        name: encFilename,
        bytes: result.encryptedFileBytes,
        knownOriginalName: inputMeta.filename,
      })

      setSteps(built.steps)
      setCurrentStepIndex(0)
      setSubStep(0)
      spokenOpsRef.current.clear()
      spokenStepRef.current = null
      setHybridSuccess(
        `Encrypted ${inputMeta.byteLength} bytes → ${result.encryptedFileBytes.length} bytes (${encFilename})`
      )
    } catch (err: any) {
      setHybridError(err?.message || 'Hybrid encryption failed')
      setHybridSuccess(null)
    } finally {
      setHybridBusy(false)
    }
  }

  const handleHybridDecrypt = async () => {
    try {
      setIsPlaying(false)
      stopVoice()
      setHybridError(null)
      setHybridSuccess(null)
      setHybridBusy(true)

      if (!hybridEncUploadFile) {
        throw new Error('Missing input: upload an encrypted .enc file (or encrypt data first)')
      }
      if (hybridEncUploadFile.bytes.length === 0) {
        throw new Error('Empty file: the uploaded .enc file contains 0 bytes')
      }
      if (!hybridKeyPair?.privateKey) {
        throw new Error(
          'Matching RSA private key is unavailable in this session. Generate/encrypt in this session or import the matching key pair JSON to decrypt.'
        )
      }

      const result = await hybridDecryptBytes(hybridEncUploadFile.bytes, hybridKeyPair.privateKey)
      const restored = restoreOriginalFilename(
        hybridEncUploadFile.name,
        hybridEncUploadFile.knownOriginalName
      )
      const built = buildHybridDecryptSteps(
        result,
        hybridEncUploadFile.name,
        restored.restoredName,
        restored.mimeType
      )

      setHybridDecryptResult(result)
      setHybridRestoredInfo({ name: restored.restoredName, mimeType: restored.mimeType })
      setHybridStagesDecrypt(built.stages)
      setHybridDecStepsCache(built.steps)

      setSteps(built.steps)
      setCurrentStepIndex(0)
      setSubStep(0)
      spokenOpsRef.current.clear()
      spokenStepRef.current = null

      if (result.integrityValid) {
        setHybridSuccess(
          `Decrypted & SHA-256 verified ✓ (${result.recoveredBytes.length} bytes restored as ${restored.restoredName})`
        )
      } else {
        setHybridError(
          'SHA-256 integrity verification FAILED: recovered data does not match stored header hash. Restored file withheld.'
        )
      }
    } catch (err: any) {
      setHybridError(err?.message || 'Hybrid decryption failed')
      setHybridSuccess(null)
    } finally {
      setHybridBusy(false)
    }
  }

  // Initialize steps on tab change
  useEffect(() => {
    if (algo === 'aes') {
      handleAESEncrypt()
    } else if (algo === 'rsa') {
      handleRSAEncrypt()
    } else if (algo === 'sha256') {
      handleSHA256Hash()
    } else if (algo === 'hybrid') {
      if (opMode === 'encrypt') {
        if (hybridEncStepsCache.length > 0) {
          setSteps(hybridEncStepsCache)
          setCurrentStepIndex(0)
          setSubStep(0)
        } else {
          void handleHybridEncrypt()
        }
      } else if (hybridDecStepsCache.length > 0) {
        setSteps(hybridDecStepsCache)
        setCurrentStepIndex(0)
        setSubStep(0)
      }
    }
  }, [algo])

  // Stop voice immediately when isPlaying becomes false; reset synthesis when resuming
  useEffect(() => {
    if (!isPlaying) {
      stopVoice()
    } else {
      // When resuming playback, ensure speechSynthesis is not stuck from a previous cancel
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume()
        }
      }
    }
  }, [isPlaying, stopVoice])

  // Coordinated playback and voice step sequencing with progressive sub-steps
  useEffect(() => {
    if (!isPlaying) return

    const step = steps[currentStepIndex]
    if (!step) {
      setIsPlaying(false)
      return
    }

    let timerId: any = null

    // Determine sub-steps for current step across algorithms
    const maxSub = getMaxSubStep(step, algo)

    if (maxSub > 0) {
      const opKey = ((step as any).operation || (step as any).id || '').toLowerCase()

      // Start narration at beginning of operation if enabled and not already narrated
      if (isVoiceEnabled && !isSpeakingRef.current && subStep === 0) {
        if (algo === 'aes') {
          const isAesOp = [
            'subbytes', 'shiftrows', 'mixcolumns', 'addroundkey',
            'invshiftrows', 'invsubbytes', 'invmixcolumns',
            'ctr-counter-block', 'ctr-keystream', 'ctr-xor'
          ].includes(opKey)
          if (isAesOp) {
            let voiceKey = opKey
            if (opKey === 'ctr-counter-block' && ((step as AESStep).ctrMeta?.blockIndex ?? 0) > 0) {
              voiceKey = 'ctr-counter-increment'
            } else if (opKey === 'ctr-xor' && ((step as AESStep).ctrMeta?.activeLength ?? 16) < 16) {
              voiceKey = 'ctr-xor-partial'
            }
            if (!spokenOpsRef.current.has(voiceKey)) {
              spokenOpsRef.current.add(voiceKey)
              speakStep(currentStepIndex)
            }
          }
        } else if (algo === 'sha256') {
          // SHA-256: Narrate Rounds 1 & 2 and unique pipeline steps once; keep Rounds 3..64 silent while animating
          const roundNum = (step as SHA256Step).roundNum
          const blockIdx = (step as SHA256Step).blockIndex ?? 0
          const isSilentRepeat =
            (opKey === 'round' && ((roundNum ?? 0) >= 2 || blockIdx > 0)) ||
            (opKey === 'schedule' && blockIdx > 0) ||
            (opKey === 'update' && blockIdx > 0)

          if (!isSilentRepeat) {
            const stepKey = step.id || `step-${currentStepIndex}`
            if (!spokenOpsRef.current.has(stepKey)) {
              spokenOpsRef.current.add(stepKey)
              speakStep(currentStepIndex)
            }
          }
        } else if (algo === 'hybrid') {
          const meta = getHybridNarrationMeta(step as HybridStep)
          if (meta.shouldSpeak && !spokenOpsRef.current.has(meta.key)) {
            spokenOpsRef.current.add(meta.key)
            speakStep(currentStepIndex)
          }
        } else {
          // RSA: Speak once per unique step
          const stepKey = step.id || `step-${currentStepIndex}`
          if (!spokenOpsRef.current.has(stepKey)) {
            spokenOpsRef.current.add(stepKey)
            speakStep(currentStepIndex)
          }
        }
      }

      // Progressive Sub-Steps:
      // Pattern: Highlight element -> Perform calculation -> Display result -> Keep result visible -> Next element
      if (subStep < maxSub) {
        const isFastProgression = maxSub >= 8
        const isSilentShaRound =
          (algo === 'sha256' &&
            opKey === 'round' &&
            (((step as SHA256Step).roundNum ?? 0) >= 2 || ((step as SHA256Step).blockIndex ?? 0) > 0)) ||
          (algo === 'hybrid' &&
            (step as HybridStep).kind === 'sha256' &&
            ((step as HybridStep).shaStep?.operation || '').toLowerCase() === 'round' &&
            (((step as HybridStep).shaStep?.roundNum ?? 0) >= 1 || ((step as HybridStep).shaStep?.blockIndex ?? 0) > 0))

        const delay = isSilentShaRound
          ? Math.max(110, Math.round(320 / playbackSpeed))
          : isVoiceEnabled
            ? isFastProgression
              ? Math.max(120, Math.round(500 / playbackSpeed))
              : Math.max(350, Math.round(1800 / playbackSpeed))
            : isFastProgression
              ? Math.max(90, Math.round(360 / playbackSpeed))
              : Math.max(250, Math.round(1200 / playbackSpeed))

        timerId = setTimeout(() => {
          if (!isPlayingRef.current) return
          setSubStep(prev => prev + 1)
        }, delay)
      } else {
        // subStep === maxSub (all sub-steps completed for this operation)
        // SYNC GATE: Wait for narration to also complete before advancing.
        // `isSpeaking` is in the effect's dependency array, so when the narrator
        // finishes and sets isSpeaking=false, this effect automatically re-fires.
        if (isSpeaking) {
          // Narration still active → do nothing; effect will re-run when isSpeaking flips to false.
          return
        }
        // Both animation AND narration are done → advance after comfort pause
        const isSilentShaRound =
          (algo === 'sha256' &&
            opKey === 'round' &&
            (((step as SHA256Step).roundNum ?? 0) >= 2 || ((step as SHA256Step).blockIndex ?? 0) > 0)) ||
          (algo === 'hybrid' &&
            (step as HybridStep).kind === 'sha256' &&
            ((step as HybridStep).shaStep?.operation || '').toLowerCase() === 'round' &&
            (((step as HybridStep).shaStep?.roundNum ?? 0) >= 1 || ((step as HybridStep).shaStep?.blockIndex ?? 0) > 0))
        const holdDelay = isSilentShaRound
          ? Math.max(150, Math.round(400 / playbackSpeed))
          : Math.max(500, Math.round(1200 / playbackSpeed))
        timerId = setTimeout(() => {
          if (!isPlayingRef.current) return
          setCurrentStepIndex(prev => {
            if (prev >= steps.length - 1) {
              setIsPlaying(false)
              return prev
            }
            return prev + 1
          })
          setSubStep(0)
        }, holdDelay)
      }
    } else {
      // Non-AES or single-step operations (e.g. Key Expansion, Plaintext, RSA, SHA256)
      if (isVoiceEnabled) {
        // Start narration once per introduced operation/step (marked immediately on start)
        if (algo === 'hybrid') {
          const meta = getHybridNarrationMeta(step as HybridStep)
          if (
            meta.shouldSpeak &&
            !spokenOpsRef.current.has(meta.key) &&
            !isSpeakingRef.current &&
            spokenStepRef.current !== currentStepIndex
          ) {
            spokenStepRef.current = currentStepIndex
            spokenOpsRef.current.add(meta.key)
            speakStep(currentStepIndex)
          }
        } else {
          const stepKey =
            algo === 'aes'
              ? ((step as AESStep).operation || step.id || `step-${currentStepIndex}`).toLowerCase()
              : (step.id || `step-${currentStepIndex}`)
          if (
            !spokenOpsRef.current.has(stepKey) &&
            !isSpeakingRef.current &&
            spokenStepRef.current !== currentStepIndex
          ) {
            spokenStepRef.current = currentStepIndex
            spokenOpsRef.current.add(stepKey)
            speakStep(currentStepIndex)
          }
        }

        // SYNC GATE: isSpeakingRef is checked synchronously (survives the same render),
        // isSpeaking is in the dependency array (re-fires when narration ends).
        if (isSpeakingRef.current || isSpeaking) {
          // Narration still active → return; effect re-runs when isSpeaking flips to false.
          return
        }

        // Narration finished (or was never started) → advance after comfort pause
        const holdDelay = Math.max(500, Math.round(1200 / playbackSpeed))
        timerId = setTimeout(() => {
          if (!isPlayingRef.current) return
          setCurrentStepIndex(prev => {
            if (prev >= steps.length - 1) {
              setIsPlaying(false)
              return prev
            }
            return prev + 1
          })
          setSubStep(0)
        }, holdDelay)
      } else {
        timerId = setTimeout(() => {
          setCurrentStepIndex(prev => {
            if (prev >= steps.length - 1) {
              setIsPlaying(false)
              return prev
            }
            return prev + 1
          })
          setSubStep(0)
        }, 2400 / playbackSpeed)
      }
    }

    return () => {
      if (timerId) clearTimeout(timerId)
    }
  }, [isPlaying, currentStepIndex, subStep, isSpeaking, isVoiceEnabled, playbackSpeed, steps, speakStep, algo, replayTick])

  const currentStep = steps[currentStepIndex]

  return (
    <div className="min-h-screen py-10 px-4 max-w-7xl mx-auto">
      {/* ── Top Header Bar ─────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8 pb-6 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display font-black text-2xl md:text-3xl text-text tracking-wide">
              CRYPTOGRAPHIC VISUALIZER
            </h1>
            {algo === 'hybrid' ? (
              <span
                className="inline-flex items-center rounded-full border font-mono font-semibold uppercase tracking-widest px-3.5 py-1.5 gap-2 text-xs shadow-[0_0_8px_rgba(0,255,195,0.35)]"
                style={{
                  borderColor: '#00FFC3',
                  color: '#00FFC3',
                  backgroundColor: 'rgba(0,255,195,0.1)',
                  fontFamily: '"JetBrains Mono", monospace',
                }}
              >
                <Layers size={16} />
                AES + RSA + SHA
              </span>
            ) : (
              <AlgoBadge algorithm={algo} size="md" animated />
            )}
          </div>
          <p className="text-text2 text-sm font-ui mt-1">
            Real-time interactive state transformations, key schedules, and mathematical bitwise operations
          </p>
        </div>

        {/* Algorithm Switcher */}
        <div className="flex flex-wrap bg-card p-1 rounded-xl border border-border">
          {(['aes', 'rsa', 'sha256', 'hybrid'] as const).map(id => (
            <button
              key={id}
              onClick={() => {
                setAlgo(id)
                setIsPlaying(false)
                stopVoice()
                spokenOpsRef.current.clear()
                spokenStepRef.current = null
                setSubStep(0)
                setCurrentStepIndex(0)
              }}
              className={clsx(
                'px-4 py-2 rounded-lg font-mono text-xs font-bold uppercase transition-all duration-200',
                algo === id
                  ? 'bg-accent text-bg shadow-[0_0_15px_rgba(0,221,170,0.4)]'
                  : 'text-text2 hover:text-text'
              )}
            >
              {id === 'aes'
                ? 'AES (128/192/256)'
                : id === 'rsa'
                  ? 'RSA Asymmetric'
                  : id === 'sha256'
                    ? 'SHA-256 Hash'
                    : 'AES + RSA + SHA'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Main Two-Column Layout ──────────────────────────────────── */}
      <div className="grid gap-8 lg:grid-cols-[400px,1fr]">

        {/* ── LEFT: Interactive Encrypt / Decrypt Control Panel ─────── */}
        <div className="space-y-6">

          {/* AES Mode Selector (ECB vs CTR inside AES section) */}
          {algo === 'aes' && (
            <div className="flex bg-card p-1 rounded-xl border border-border">
              <button
                onClick={() => handleAESModeChange('ecb')}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-mono text-xs font-bold uppercase transition-all',
                  aesMode === 'ecb'
                    ? 'bg-accent text-bg shadow-[0_0_12px_rgba(0,221,170,0.35)]'
                    : 'text-text2 hover:text-text'
                )}
              >
                AES-ECB Mode
              </button>
              <button
                onClick={() => handleAESModeChange('ctr')}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-mono text-xs font-bold uppercase transition-all',
                  aesMode === 'ctr'
                    ? 'bg-accent text-bg shadow-[0_0_12px_rgba(0,221,170,0.35)]'
                    : 'text-text2 hover:text-text'
                )}
              >
                AES-CTR Mode
              </button>
            </div>
          )}

          {/* Operation Tab (Encrypt vs Decrypt for AES, RSA, and Hybrid) */}
          {algo !== 'sha256' && (
            <div className="flex bg-card p-1 rounded-xl border border-border">
              <button
                onClick={() => {
                  setIsPlaying(false)
                  stopVoice()
                  setOpMode('encrypt')
                  if (algo === 'hybrid') {
                    setHybridError(null)
                    if (hybridEncStepsCache.length > 0) {
                      setSteps(hybridEncStepsCache)
                      setCurrentStepIndex(0)
                      setSubStep(0)
                    }
                  }
                }}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-mono text-xs font-bold uppercase transition-all',
                  opMode === 'encrypt'
                    ? 'bg-neon/15 text-neon border border-neon/40 shadow-[0_0_12px_rgba(0,255,195,0.2)]'
                    : 'text-text2 hover:text-text'
                )}
              >
                <Lock size={14} /> Encrypt
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false)
                  stopVoice()
                  setOpMode('decrypt')
                  if (algo === 'hybrid') {
                    setHybridError(null)
                    if (hybridDecStepsCache.length > 0) {
                      setSteps(hybridDecStepsCache)
                      setCurrentStepIndex(0)
                      setSubStep(0)
                    }
                  }
                }}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-mono text-xs font-bold uppercase transition-all',
                  opMode === 'decrypt'
                    ? 'bg-neon/15 text-neon border border-neon/40 shadow-[0_0_12px_rgba(0,255,195,0.2)]'
                    : 'text-text2 hover:text-text'
                )}
              >
                <Unlock size={14} /> Decrypt
              </button>
            </div>
          )}

          {/* ════ AES CONTROLS ════ */}
          {algo === 'aes' && (
            <div className="glass-card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-text2 uppercase tracking-wider">Key Length Specification</span>
                <span className="font-mono text-xs text-neon font-bold">
                  {aesKeySize === 128 ? '10 Rounds (16 B)' : aesKeySize === 192 ? '12 Rounds (24 B)' : '14 Rounds (32 B)'}
                </span>
              </div>

              {/* 128 / 192 / 256 Selector */}
              <div className="grid grid-cols-3 gap-2">
                {([128, 192, 256] as const).map(bits => (
                  <button
                    key={bits}
                    onClick={() => handleKeySizeChange(bits)}
                    className={clsx(
                      'py-2 rounded-lg font-mono text-xs font-bold border transition-all',
                      aesKeySize === bits
                        ? 'border-neon bg-neon/10 text-neon'
                        : 'border-border text-text2 hover:border-accent'
                    )}
                  >
                    AES-{bits}
                  </button>
                ))}
              </div>

              {/* Plaintext Input (Encrypt Mode) */}
              {opMode === 'encrypt' && (
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-mono text-text2">Plaintext Input</label>
                    <span className="text-[10px] font-mono text-binary">
                      {aesMode === 'ctr'
                        ? `${new TextEncoder().encode(aesPlaintext).length} bytes (No padding — CTR)`
                        : `${aesPlaintext.length} bytes (PKCS#7 padded)`}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    className="w-full p-3 rounded-lg bg-bg2 border border-border text-text font-mono text-xs focus:border-neon focus:outline-none"
                    value={aesPlaintext}
                    onChange={e => setAesPlaintext(e.target.value)}
                    placeholder="Enter plaintext message to encrypt..."
                  />
                </div>
              )}

              {/* Ciphertext Input (Decrypt Mode) */}
              {opMode === 'decrypt' && (
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-mono text-text2">Ciphertext (Hexadecimal)</label>
                    <button
                      onClick={() => {
                        if (aesMode === 'ctr' && lastCtrSnapshot) {
                          setAesCtrCiphertextHex(lastCtrSnapshot.hex)
                          setAesCtrNonceHex(lastCtrSnapshot.nonceHex)
                          setAesCtrCounter(lastCtrSnapshot.counter)
                        } else {
                          setAesCiphertextHex(aesCiphertextHex)
                        }
                      }}
                      className="text-[10px] font-mono text-accent hover:underline"
                    >
                      Use Last Encrypted
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    className="w-full p-3 rounded-lg bg-bg2 border border-border text-accent font-mono text-xs focus:border-neon focus:outline-none"
                    value={aesMode === 'ctr' ? aesCtrCiphertextHex : aesCiphertextHex}
                    onChange={e => {
                      const clean = e.target.value.replace(/[^0-9a-fA-F]/g, '')
                      if (aesMode === 'ctr') {
                        setAesCtrCiphertextHex(clean)
                      } else {
                        setAesCiphertextHex(clean)
                      }
                    }}
                    placeholder={aesMode === 'ctr' ? 'Enter CTR hex ciphertext bytes...' : 'Enter hex ciphertext blocks...'}
                  />
                </div>
              )}

              {/* Key Input */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-mono text-text2">Cipher Key ({aesKeySize}-bit Hex)</label>
                  <button
                    onClick={handleGenerateAESKey}
                    className="text-[10px] font-mono text-neon flex items-center gap-1 hover:underline"
                  >
                    <RefreshCw size={10} /> Generate
                  </button>
                </div>
                <input
                  type="text"
                  className="w-full px-3 py-2 rounded-lg bg-bg2 border border-border text-text font-mono text-xs focus:border-neon focus:outline-none"
                  value={aesKeyHex}
                  onChange={e => setAesKeyHex(e.target.value.replace(/[^0-9a-fA-F]/g, ''))}
                  maxLength={aesKeySize / 4}
                />
              </div>

              {/* CTR Nonce & Initial Counter Inputs (CTR Mode Only) */}
              {aesMode === 'ctr' && (
                <div className="space-y-3 pt-1 border-t border-border/50">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-mono text-text2">12-Byte Nonce (24 Hex)</label>
                      <button
                        onClick={handleGenerateCTRNonce}
                        className="text-[10px] font-mono text-neon flex items-center gap-1 hover:underline"
                      >
                        <RefreshCw size={10} /> Random Nonce
                      </button>
                    </div>
                    <input
                      type="text"
                      className="w-full px-3 py-2 rounded-lg bg-bg2 border border-[#f59e0b]/40 text-[#f59e0b] font-mono text-xs focus:border-neon focus:outline-none"
                      value={aesCtrNonceHex}
                      onChange={e => setAesCtrNonceHex(e.target.value.replace(/[^0-9a-fA-F]/g, ''))}
                      maxLength={24}
                      placeholder="24 hex characters (12 bytes)"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-xs font-mono text-text2 shrink-0">Initial Counter (32-bit)</label>
                    <input
                      type="number"
                      min={0}
                      max={4294967295}
                      className="w-28 px-3 py-1.5 rounded-lg bg-bg2 border border-[#38BDF8]/40 text-[#38BDF8] font-mono text-xs text-right focus:border-neon focus:outline-none"
                      value={aesCtrCounter}
                      onChange={e => {
                        const val = parseInt(e.target.value, 10)
                        setAesCtrCounter(Number.isNaN(val) || val < 0 ? 0 : Math.min(4294967295, val))
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {opMode === 'encrypt' ? (
                <button
                  onClick={handleAESEncrypt}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  <Lock size={16} /> Execute AES-{aesKeySize}{aesMode === 'ctr' ? '-CTR' : ''} Encryption
                </button>
              ) : (
                <button
                  onClick={handleAESDecrypt}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  <Unlock size={16} /> Execute AES-{aesKeySize}{aesMode === 'ctr' ? '-CTR' : ''} Decryption
                </button>
              )}

              {/* Output Results */}
              {opMode === 'encrypt' && (aesMode === 'ctr' ? aesCtrCiphertextHex : aesCiphertextHex) && (
                <div className="p-3 rounded-lg bg-bg border border-border space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono text-neon uppercase tracking-wider font-bold">
                      {aesMode === 'ctr' ? 'CTR Ciphertext Output (Hex)' : 'Ciphertext Output (Hex)'}
                    </span>
                    <button
                      onClick={() => copyToClipboard(aesMode === 'ctr' ? aesCtrCiphertextHex : aesCiphertextHex)}
                      className="text-xs text-text2 hover:text-neon flex items-center gap-1"
                    >
                      {copied ? <Check size={12} className="text-neon" /> : <Copy size={12} />}
                    </button>
                  </div>
                  <p className="font-mono text-xs text-accent break-all max-h-24 overflow-y-auto">
                    {aesMode === 'ctr' ? aesCtrCiphertextHex : aesCiphertextHex}
                  </p>
                </div>
              )}

              {opMode === 'decrypt' && (aesMode === 'ctr' ? aesCtrDecryptedText : aesDecryptedText) && (
                <div className="p-3 rounded-lg bg-bg border border-neon/40 space-y-2">
                  <span className="text-[10px] font-mono text-neon uppercase tracking-wider font-bold">
                    {aesMode === 'ctr' ? 'Recovered CTR Plaintext' : 'Decrypted Plaintext'}
                  </span>
                  <p className="font-mono text-xs text-text font-semibold break-all">
                    {aesMode === 'ctr' ? aesCtrDecryptedText : aesDecryptedText}
                  </p>
                </div>
              )}

              {aesError && (
                <div className="p-3 rounded-lg bg-failure/10 border border-failure/40 text-failure font-mono text-xs flex items-center gap-2">
                  <AlertCircle size={14} /> {aesError}
                </div>
              )}
              {aesSuccess && (
                <div className="p-3 rounded-lg bg-neon/10 border border-neon/40 text-neon font-mono text-xs flex items-center gap-2">
                  <CheckCircle2 size={14} /> {aesSuccess}
                </div>
              )}
            </div>
          )}

          {/* ════ RSA CONTROLS ════ */}
          {algo === 'rsa' && (
            <div className="glass-card p-6 space-y-5">
              <div className="flex justify-between items-center">
                <span className="font-mono text-xs text-text2 uppercase tracking-wider">Asymmetric Key Pair</span>
                <button
                  onClick={handleGenerateRSAKeys}
                  className="text-xs font-mono text-neon flex items-center gap-1 hover:underline"
                >
                  <RefreshCw size={12} /> New Keypair
                </button>
              </div>

              {/* Key Pair Badges */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-bg2 border border-border">
                  <div className="text-text2 text-[10px] uppercase">Public Key (e, n)</div>
                  <div className="text-accent mt-0.5 truncate font-bold">({rsaKeys.e.toString()}, {rsaKeys.n.toString()})</div>
                </div>
                <div className="p-2.5 rounded-lg bg-bg2 border border-border">
                  <div className="text-text2 text-[10px] uppercase">Private Key (d, n)</div>
                  <div className="text-neon mt-0.5 truncate font-bold">({rsaKeys.d.toString()}, {rsaKeys.n.toString()})</div>
                </div>
              </div>

              {opMode === 'encrypt' ? (
                <>
                  <div>
                    <label className="text-xs font-mono text-text2 block mb-1">Message to Encrypt</label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 rounded-lg bg-bg2 border border-border text-text font-mono text-sm focus:border-neon focus:outline-none"
                      value={rsaPlaintext}
                      onChange={e => setRsaPlaintext(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={handleRSAEncrypt}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    <Lock size={16} /> Encrypt via Public Key
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-mono text-text2 block mb-1">Encrypted Cipher Numbers</label>
                    <div className="p-2.5 rounded-lg bg-bg2 border border-border text-xs font-mono text-accent break-all max-h-20 overflow-y-auto">
                      {rsaCipherNumbers.length > 0
                        ? `[${rsaCipherNumbers.join(', ')}]`
                        : 'No ciphertext. Encrypt a message first.'}
                    </div>
                  </div>
                  <button
                    onClick={handleRSADecrypt}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                    disabled={rsaCipherNumbers.length === 0}
                  >
                    <Unlock size={16} /> Decrypt via Private Key
                  </button>
                </>
              )}

              {/* RSA Results */}
              {opMode === 'encrypt' && rsaCipherHex.length > 0 && (
                <div className="p-3 rounded-lg bg-bg border border-border space-y-1">
                  <div className="text-[10px] font-mono text-neon font-bold uppercase">Ciphertext (Hex Tokens)</div>
                  <p className="font-mono text-xs text-accent break-all">
                    [{rsaCipherHex.join(', ')}]
                  </p>
                </div>
              )}

              {opMode === 'decrypt' && rsaDecryptedText && (
                <div className="p-3 rounded-lg bg-bg border border-neon/40 space-y-1">
                  <div className="text-[10px] font-mono text-neon font-bold uppercase">Decrypted Result</div>
                  <p className="font-mono text-sm text-text font-bold">
                    {rsaDecryptedText}
                  </p>
                </div>
              )}

              {rsaError && (
                <div className="p-3 rounded-lg bg-failure/10 border border-failure/40 text-failure font-mono text-xs flex items-center gap-2">
                  <AlertCircle size={14} /> {rsaError}
                </div>
              )}
            </div>
          )}

          {/* ════ SHA-256 CONTROLS ════ */}
          {algo === 'sha256' && (
            <div className="glass-card p-6 space-y-5">
              <span className="font-mono text-xs text-text2 uppercase tracking-wider block">One-Way Hash Engine</span>

              <div>
                <label className="text-xs font-mono text-text2 block mb-1">Message String</label>
                <textarea
                  rows={3}
                  className="w-full p-3 rounded-lg bg-bg2 border border-border text-text font-mono text-xs focus:border-neon focus:outline-none"
                  value={shaInput}
                  onChange={e => setShaInput(e.target.value)}
                  placeholder="Enter message to hash..."
                />
              </div>

              <button
                onClick={handleSHA256Hash}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <Hash size={16} /> Compute 256-Bit Digest
              </button>

              {shaHash && (
                <div className="p-3 rounded-lg bg-bg border border-neon/40 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono text-neon uppercase tracking-wider font-bold">SHA-256 Digest (64 Hex)</span>
                    <button
                      onClick={() => copyToClipboard(shaHash)}
                      className="text-xs text-text2 hover:text-neon"
                    >
                      {copied ? <Check size={12} className="text-neon" /> : <Copy size={12} />}
                    </button>
                  </div>
                  <p className="font-mono text-xs text-neon break-all font-bold">
                    {shaHash}
                  </p>
                </div>
              )}

              {/* Hash Verification tool */}
              <div className="pt-3 border-t border-border/50 space-y-2">
                <span className="text-[11px] font-mono text-text2 uppercase block">Verify String Against Digest</span>
                <input
                  type="text"
                  className="w-full px-3 py-2 rounded-lg bg-bg2 border border-border text-text font-mono text-xs focus:border-neon focus:outline-none"
                  placeholder="Type test string..."
                  value={shaVerifyInput}
                  onChange={e => {
                    setShaVerifyInput(e.target.value)
                    setShaVerifyStatus(null)
                  }}
                />
                <button
                  onClick={handleVerifySHA256}
                  className="btn-secondary w-full text-xs py-2"
                >
                  Verify Hash Match
                </button>
                {shaVerifyStatus === 'match' && (
                  <div className="p-2 rounded bg-neon/10 border border-neon/40 text-neon font-mono text-xs flex items-center gap-1.5">
                    <CheckCircle2 size={13} /> HASH VERIFIED ✓ (Digest Matches)
                  </div>
                )}
                {shaVerifyStatus === 'mismatch' && (
                  <div className="p-2 rounded bg-failure/10 border border-failure/40 text-failure font-mono text-xs flex items-center gap-1.5">
                    <AlertCircle size={13} /> HASH MISMATCH ✗ (Preimage Resistance Confirmed)
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ════ HYBRID (AES + RSA + SHA-256) CONTROLS ════ */}
          {algo === 'hybrid' && (
            <div className="glass-card p-6 space-y-5">
              {/* Session RSA-2048 Key Management */}
              <div className="space-y-2.5 pb-4 border-b border-border/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-text2 uppercase tracking-wider">
                    RSA-2048 Key Pair (Session)
                  </span>
                  <button
                    onClick={handleHybridGenerateKeys}
                    disabled={hybridBusy}
                    className="text-[11px] font-mono text-neon flex items-center gap-1 hover:underline disabled:opacity-50"
                  >
                    <RefreshCw size={11} /> New 2048-Bit Pair
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-bg2 border border-border font-mono text-xs space-y-1.5">
                  {hybridKeyPair ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-neon font-bold flex items-center gap-1.5">
                          <CheckCircle2 size={13} /> Active 2048-Bit Key
                        </span>
                        <span className="text-[10px] text-accent">e = {hybridKeyPair.publicKey.e.toString()}</span>
                      </div>
                      <div className="text-[11px] text-text2 flex justify-between">
                        <span>Fingerprint:</span>
                        <span className="text-white font-bold">{hybridKeyPair.publicKey.fingerprint}</span>
                      </div>
                      <div className="text-[10px] text-text2">
                        Private key protected in session memory (not exposed).
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] text-failure">
                      No RSA private key loaded in this session. Encrypting will generate a pair, or import a matching key JSON.
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleHybridExportKeys}
                    disabled={!hybridKeyPair}
                    className="flex-1 py-1.5 px-2 rounded-lg bg-bg2 border border-border text-[10px] font-mono text-text2 hover:text-neon disabled:opacity-40 flex items-center justify-center gap-1"
                  >
                    <Download size={11} /> Export Key
                  </button>
                  <label className="flex-1 py-1.5 px-2 rounded-lg bg-bg2 border border-border text-[10px] font-mono text-text2 hover:text-neon cursor-pointer flex items-center justify-center gap-1">
                    <Upload size={11} /> Import Key
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={e => {
                        void handleHybridImportKeys(e.target.files?.[0])
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {hybridKeyPair && (
                    <button
                      type="button"
                      onClick={handleHybridClearKeys}
                      className="py-1.5 px-2 rounded-lg bg-bg2 border border-border text-[10px] font-mono text-failure/80 hover:text-failure"
                      title="Clear session key pair"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {opMode === 'encrypt' ? (
                <>
                  {/* Text vs File Upload Toggle */}
                  <div className="flex bg-bg2 p-1 rounded-lg border border-border">
                    <button
                      type="button"
                      onClick={() => setHybridInputMode('text')}
                      className={clsx(
                        'flex-1 py-1.5 rounded font-mono text-xs font-bold transition-all',
                        hybridInputMode === 'text' ? 'bg-accent text-bg' : 'text-text2 hover:text-text'
                      )}
                    >
                      Text Input
                    </button>
                    <button
                      type="button"
                      onClick={() => setHybridInputMode('file')}
                      className={clsx(
                        'flex-1 py-1.5 rounded font-mono text-xs font-bold transition-all',
                        hybridInputMode === 'file' ? 'bg-accent text-bg' : 'text-text2 hover:text-text'
                      )}
                    >
                      File Upload
                    </button>
                  </div>

                  {hybridInputMode === 'text' ? (
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-mono text-text2">Plaintext Message (UTF-8)</label>
                        <span className="text-[10px] font-mono text-binary">
                          {new TextEncoder().encode(hybridTextInput).length} bytes
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        className="w-full p-3 rounded-lg bg-bg2 border border-border text-text font-mono text-xs focus:border-neon focus:outline-none"
                        value={hybridTextInput}
                        onChange={e => setHybridTextInput(e.target.value)}
                        placeholder="Enter text to encrypt with AES-CTR + RSA-OAEP + SHA-256..."
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-text2 block">
                        Upload File (TXT, Image, Audio, PDF, Binary)
                      </label>
                      <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-border hover:border-neon bg-bg2/60 cursor-pointer transition-colors text-center gap-1.5">
                        <Upload size={18} className="text-neon" />
                        <span className="font-mono text-xs text-text">
                          {hybridUploadFile ? hybridUploadFile.name : 'Choose any file to encrypt'}
                        </span>
                        <span className="font-mono text-[10px] text-text2">
                          {hybridUploadFile
                            ? `${hybridUploadFile.bytes.length} bytes · ${hybridUploadFile.mimeType || 'binary'}`
                            : 'Processed 100% locally in your browser'}
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={async e => {
                            const f = e.target.files?.[0]
                            if (!f) return
                            try {
                              const buf = await f.arrayBuffer()
                              setHybridUploadFile({
                                name: f.name,
                                mimeType: f.type || 'application/octet-stream',
                                bytes: new Uint8Array(buf),
                              })
                              setHybridError(null)
                            } catch {
                              setHybridError('Could not read the selected file')
                            }
                            e.target.value = ''
                          }}
                        />
                      </label>
                    </div>
                  )}

                  <button
                    onClick={() => void handleHybridEncrypt()}
                    disabled={hybridBusy}
                    className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Lock size={16} />
                    {hybridBusy ? 'Encrypting…' : 'Execute AES + RSA + SHA Encryption'}
                  </button>

                  {hybridEncryptResult && (
                    <div className="p-3.5 rounded-lg bg-bg border border-border space-y-2.5 font-mono text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-neon font-bold uppercase">Encrypted ENC1 Output</span>
                        <span className="text-[10px] text-text2">
                          {hybridEncryptResult.encryptedFileBytes.length} bytes
                        </span>
                      </div>
                      <div className="text-[11px] text-text2 break-all">
                        SHA-256: <span className="text-neon">{hybridEncryptResult.fileHash}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownloadBytes(
                              hybridEncryptResult.encryptedFileBytes,
                              hybridEncryptedFilename,
                              'application/octet-stream'
                            )
                          }
                          className="flex-1 py-2 px-3 rounded-lg bg-neon text-bg font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <Download size={13} /> Download .enc
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpMode('decrypt')
                            setHybridError(null)
                          }}
                          className="py-2 px-3 rounded-lg bg-bg2 border border-border text-accent hover:border-neon text-xs font-bold"
                        >
                          Open in Decrypt →
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <label className="text-xs font-mono text-text2 block">
                      Upload Encrypted .enc File (ENC1 Format)
                    </label>
                    <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-border hover:border-neon bg-bg2/60 cursor-pointer transition-colors text-center gap-1.5">
                      <Upload size={18} className="text-accent" />
                      <span className="font-mono text-xs text-text">
                        {hybridEncUploadFile ? hybridEncUploadFile.name : 'Select a .enc file to decrypt'}
                      </span>
                      <span className="font-mono text-[10px] text-text2">
                        {hybridEncUploadFile
                          ? `${hybridEncUploadFile.bytes.length} bytes ready`
                          : 'Or encrypt data first to auto-stage .enc'}
                      </span>
                      <input
                        type="file"
                        accept=".enc,*"
                        className="hidden"
                        onChange={async e => {
                          const f = e.target.files?.[0]
                          if (!f) return
                          try {
                            const buf = await f.arrayBuffer()
                            setHybridEncUploadFile({
                              name: f.name,
                              bytes: new Uint8Array(buf),
                            })
                            setHybridError(null)
                          } catch {
                            setHybridError('Could not read the selected .enc file')
                          }
                          e.target.value = ''
                        }}
                      />
                    </label>
                  </div>

                  <button
                    onClick={() => void handleHybridDecrypt()}
                    disabled={hybridBusy}
                    className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Unlock size={16} />
                    {hybridBusy ? 'Decrypting…' : 'Execute AES + RSA + SHA Decryption'}
                  </button>

                  {hybridDecryptResult && hybridDecryptResult.integrityValid && hybridRestoredInfo && (
                    <div className="p-3.5 rounded-lg bg-bg border border-neon/40 space-y-2.5 font-mono text-xs">
                      <div className="text-[10px] text-neon font-bold uppercase">
                        Restored File Ready ({hybridDecryptResult.recoveredBytes.length} bytes)
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          triggerDownloadBytes(
                            hybridDecryptResult.recoveredBytes,
                            hybridRestoredInfo.name,
                            hybridRestoredInfo.mimeType
                          )
                        }
                        className="w-full py-2 px-3 rounded-lg bg-neon text-bg font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <Download size={13} /> Download {hybridRestoredInfo.name}
                      </button>
                    </div>
                  )}
                </>
              )}

              {hybridError && (
                <div className="p-3 rounded-lg bg-failure/10 border border-failure/40 text-failure font-mono text-xs flex items-start gap-2">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{hybridError}</span>
                </div>
              )}
              {hybridSuccess && (
                <div className="p-3 rounded-lg bg-neon/10 border border-neon/40 text-neon font-mono text-xs flex items-start gap-2">
                  <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                  <span>{hybridSuccess}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── RIGHT: High-Tech Visualization Stepper & Visualizer ───── */}
        <div
          className={clsx(
            'space-y-6',
            isGlobalFullscreen &&
              'fixed inset-0 w-screen h-screen z-[9999] bg-[#020B09] p-4 sm:p-6 lg:p-8 overflow-y-auto flex flex-col'
          )}
        >
          {/* Dedicated Full-Screen Header with Quick Exit */}
          {isGlobalFullscreen && (
            <div className="flex flex-wrap items-center justify-between pb-3 border-b border-border/70 text-xs font-mono gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-neon animate-pulse shadow-[0_0_8px_#00FFC3]" />
                <span className="font-bold text-neon uppercase tracking-wider text-sm">
                  CRYPTEX {algo === 'hybrid' ? 'AES + RSA + SHA' : algo.toUpperCase()} FULL-SCREEN EXECUTION MODE
                </span>
                <span className="text-text2/70 text-[11px] hidden sm:inline">
                  (All steps, matrices & operations visible at once)
                </span>
              </div>
              <button
                onClick={handleExitFullscreen}
                className="px-3 py-1.5 rounded-xl bg-[#061B16] border border-failure/50 text-failure hover:bg-failure/15 hover:border-failure font-bold flex items-center gap-2 transition-all shadow-[0_0_12px_rgba(255,0,85,0.2)]"
                title="Exit Full Screen (Press Q or Esc)"
              >
                <X size={15} />
                <span>Exit Full Screen (Q / Esc)</span>
              </button>
            </div>
          )}

          {/* Stepper Timeline & Playback Bar */}
          <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  stopVoice()
                  spokenOpsRef.current.clear()
                  spokenStepRef.current = null
                  setCurrentStepIndex(0)
                  setSubStep(0)
                  setReplayTick(t => t + 1)
                }}
                className="p-2 rounded-lg bg-bg2 border border-border text-text2 hover:text-neon transition-colors"
                title="Restart"
              >
                <RotateCcw size={16} />
              </button>
              <button
                onClick={() => {
                  stopVoice()
                  setCurrentStepIndex(prev => Math.max(0, prev - 1))
                  setSubStep(0)
                }}
                disabled={currentStepIndex === 0}
                className="p-2 rounded-lg bg-bg2 border border-border text-text2 hover:text-neon disabled:opacity-40 transition-colors"
                title="Previous step"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => {
                  setIsPlaying(prev => {
                    const next = !prev
                    if (next) {
                      const currStep = steps[currentStepIndex]
                      const maxSub = getMaxSubStep(currStep, algo)
                      if (maxSub > 0 && subStep >= maxSub) {
                        setSubStep(0)
                      }
                    } else {
                      stopVoice()
                    }
                    return next
                  })
                }}
                className="px-4 py-2 rounded-lg bg-neon text-bg font-mono font-bold text-xs flex items-center gap-1.5 hover:shadow-[0_0_15px_rgba(0,255,195,0.4)] transition-all"
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                {isPlaying ? 'PAUSE' : 'PLAY'}
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false)
                  stopVoice()
                  spokenOpsRef.current.clear()
                  spokenStepRef.current = null
                  setCurrentStepIndex(0)
                  setSubStep(0)
                }}
                className="p-2 rounded-lg bg-bg2 border border-border text-text2 hover:text-failure transition-colors"
                title="Stop"
              >
                <Square size={14} />
              </button>
              <button
                onClick={() => {
                  stopVoice()
                  setCurrentStepIndex(prev => Math.min(steps.length - 1, prev + 1))
                  setSubStep(0)
                }}
                disabled={currentStepIndex >= steps.length - 1}
                className="p-2 rounded-lg bg-bg2 border border-border text-text2 hover:text-neon disabled:opacity-40 transition-colors"
                title="Next step"
              >
                <ChevronRight size={16} />
              </button>

              {/* Narrator Voice Button (Only talks when Play is ON) */}
              <button
                onClick={() => {
                  setIsVoiceEnabled(prev => {
                    const nextState = !prev
                    if (!nextState) {
                      stopVoice()
                    }
                    return nextState
                  })
                }}
                className={clsx(
                  'px-3 py-2 rounded-lg border font-mono text-xs flex items-center gap-1.5 transition-all',
                  isVoiceEnabled
                    ? 'bg-neon/15 border-neon text-neon shadow-[0_0_12px_rgba(0,255,195,0.3)]'
                    : 'bg-bg2 border-border text-text2 hover:text-text'
                )}
                title={isVoiceEnabled ? 'Disable Narrator' : 'Enable Narrator (Plays with Animation)'}
              >
                {isVoiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                <span className="hidden sm:inline text-[11px] font-bold">
                  {isVoiceEnabled ? 'NARRATOR ON' : 'NARRATOR'}
                </span>
              </button>
            </div>

            {/* Step Counter & Speed & Fullscreen */}
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-text2">
                Step <span className="text-neon font-bold">{currentStepIndex + 1}</span> of {steps.length || 1}
              </span>
              <div className="flex items-center bg-bg2 rounded-lg border border-border p-1">
                {([0.5, 1, 2, 4] as const).map(speed => (
                  <button
                    key={speed}
                    onClick={() => setPlaybackSpeed(speed)}
                    className={clsx(
                      'px-2 py-0.5 rounded font-mono text-[10px] transition-colors',
                      playbackSpeed === speed ? 'bg-accent text-bg font-bold' : 'text-text2 hover:text-text'
                    )}
                  >
                    {speed}x
                  </button>
                ))}
              </div>

              {/* Clearly visible Full-Screen button next to speed control bar */}
              <button
                onClick={handleToggleFullscreen}
                className={clsx(
                  'px-2.5 py-1.5 rounded-lg border font-mono text-xs flex items-center gap-1.5 transition-all',
                  isGlobalFullscreen
                    ? 'bg-neon text-bg font-bold shadow-[0_0_12px_rgba(0,255,195,0.4)] border-neon'
                    : 'bg-bg2 border-border text-text2 hover:text-neon hover:border-neon/40'
                )}
                title={isGlobalFullscreen ? 'Exit Full Screen (Press Q or Esc)' : 'Full Screen Visualization Mode'}
              >
                {isGlobalFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                <span className="hidden sm:inline text-[11px] font-bold">
                  {isGlobalFullscreen ? 'EXIT' : 'FULL SCREEN'}
                </span>
              </button>
            </div>
          </div>

          {/* Stepper Progress Bar */}
          <div className="w-full bg-card rounded-full h-1.5 overflow-hidden border border-border">
            <div
              className="h-full bg-gradient-to-r from-accent to-neon transition-all duration-300 shadow-[0_0_10px_#00FFC3]"
              style={{ width: `${steps.length ? ((currentStepIndex + 1) / steps.length) * 100 : 0}%` }}
            />
          </div>

          {/* Active Step Details Card */}
          {currentStep && (
            <div className="glass-card p-6 space-y-6">
              {/* Step Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-4">
                <div>
                  <span className="text-[10px] font-mono text-neon uppercase tracking-widest font-semibold block">
                    {currentStep.caption}
                  </span>
                  <h3 className="font-display font-bold text-lg text-text mt-0.5">
                    {currentStep.title}
                  </h3>
                </div>
                <div className="font-mono text-xs px-3 py-1 rounded bg-bg2 border border-border text-accent self-start">
                  {currentStep.formula}
                </div>
              </div>

              {/* Explanatory Context */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-bg2/60 border border-border/40">
                  <span className="text-[10px] font-mono text-accent uppercase tracking-wider block font-semibold mb-1">
                    WHAT HAPPENS
                  </span>
                  <p className="font-ui text-xs text-text2 leading-relaxed">
                    {currentStep.whatHappens}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-bg2/60 border border-border/40">
                  <span className="text-[10px] font-mono text-neon uppercase tracking-wider block font-semibold mb-1">
                    WHY IT MATTERS
                  </span>
                  <p className="font-ui text-xs text-text2 leading-relaxed">
                    {currentStep.whyItMatters}
                  </p>
                </div>
              </div>

              {/* ════ SPECIFIC VISUAL GRAPHICS ════ */}

              {/* 1. AES High-Tech State Grid & Transformation Graphics */}
              {algo === 'aes' && 'state' in currentStep && (
                <AESVisualization
                  step={currentStep as AESStep}
                  opMode={aesMode === 'ctr' ? 'encrypt' : opMode}
                  hoveredCell={hoveredCell}
                  setHoveredCell={setHoveredCell}
                  isFullscreen={isGlobalFullscreen}
                  setIsFullscreen={setIsGlobalFullscreen}
                  subStep={subStep}
                  setSubStep={setSubStep}
                />
              )}

              {/* 2. RSA Interactive Mathematical Graphics */}
              {algo === 'rsa' && (
                <RSAVisualization
                  step={currentStep as RSAStep}
                  opMode={opMode}
                  isFullscreen={isGlobalFullscreen}
                  subStep={subStep}
                  setSubStep={setSubStep}
                />
              )}

              {/* 3. SHA-256 State & Compression Graphics */}
              {algo === 'sha256' && (
                <SHA256Visualization
                  step={currentStep as SHA256Step}
                  inputMessage={shaInput}
                  isFullscreen={isGlobalFullscreen}
                  subStep={subStep}
                  setSubStep={setSubStep}
                />
              )}

              {/* 4. Hybrid AES + RSA + SHA-256 End-to-End Graphics */}
              {algo === 'hybrid' && 'kind' in currentStep && (
                <HybridVisualization
                  step={currentStep as HybridStep}
                  stages={opMode === 'encrypt' ? hybridStages : hybridStagesDecrypt}
                  currentStepIndex={currentStepIndex}
                  onJumpToStep={idx => {
                    setIsPlaying(false)
                    stopVoice()
                    setCurrentStepIndex(idx)
                    setSubStep(0)
                  }}
                  opMode={opMode}
                  hoveredCell={hoveredCell}
                  setHoveredCell={setHoveredCell}
                  isFullscreen={isGlobalFullscreen}
                  setIsFullscreen={setIsGlobalFullscreen}
                  subStep={subStep}
                  setSubStep={setSubStep}
                  inputPreviewString={hybridInputPreview}
                  encryptedFilename={hybridEncryptedFilename}
                  onDownloadEncrypted={
                    hybridEncryptResult
                      ? () =>
                          triggerDownloadBytes(
                            hybridEncryptResult.encryptedFileBytes,
                            hybridEncryptedFilename,
                            'application/octet-stream'
                          )
                      : undefined
                  }
                  onDownloadRestored={
                    hybridDecryptResult && hybridDecryptResult.integrityValid && hybridRestoredInfo
                      ? () =>
                          triggerDownloadBytes(
                            hybridDecryptResult.recoveredBytes,
                            hybridRestoredInfo.name,
                            hybridRestoredInfo.mimeType
                          )
                      : undefined
                  }
                />
              )}

            </div>
          )}
        </div>

      </div>
    </div>
  )
}
