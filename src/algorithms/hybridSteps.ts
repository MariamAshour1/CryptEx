import { bytesToHex, type AESStep } from '@/algorithms/aes'
import {
  type ENC1Header,
  type HybridDecryptResult,
  type HybridEncryptResult,
  type HybridRSAPublicKey,
} from '@/algorithms/hybrid'
import { type RSAStep } from '@/algorithms/rsa'
import { type SHA256Step } from '@/algorithms/sha256'

export type HybridStepKind =
  | 'rsa-keypair'
  | 'session-key'
  | 'nonce'
  | 'aes-ctr'
  | 'aes-empty'
  | 'rsa-oaep'
  | 'sha256'
  | 'assemble'
  | 'parse'
  | 'verify'
  | 'restore'

export interface HybridStageSummary {
  stageNumber: number
  label: string
  firstStepIndex: number
}

export interface HybridInputMeta {
  sourceType: 'text' | 'file'
  filename: string
  mimeType: string
  byteLength: number
  previewText?: string
}

export interface HybridStep {
  id: string
  title: string
  explanation: string
  formula: string
  caption: string
  whatHappens: string
  whyItMatters: string
  stageNumber: number
  stageLabel: string
  kind: HybridStepKind
  aesStep?: AESStep
  rsaStep?: RSAStep
  shaStep?: SHA256Step
  hybridData?: {
    sessionKeyHex?: string
    nonceHex?: string
    direction?: 'encrypt' | 'decrypt'
    totalBytes?: number
    totalBlocks?: number
    ciphertextHexPreview?: string
    header?: ENC1Header
    inputMeta?: HybridInputMeta
    calculatedHash?: string
    storedHash?: string
    integrityValid?: boolean
    restoredFilename?: string
    restoredMimeType?: string
    recoveredBytes?: Uint8Array
    encryptedFileBytes?: Uint8Array
  }
}

function previewHex(bytes: Uint8Array, maxBytes = 48): string {
  if (bytes.length === 0) return '(empty — 0 bytes)'
  const head = bytesToHex(bytes.subarray(0, Math.min(bytes.length, maxBytes)))
  return bytes.length > maxBytes ? `${head}… (${bytes.length} bytes total)` : head
}

export function buildHybridEncryptSteps(
  result: HybridEncryptResult,
  publicKey: HybridRSAPublicKey,
  inputMeta: HybridInputMeta
): { steps: HybridStep[]; stages: HybridStageSummary[] } {
  const steps: HybridStep[] = []
  const stages: HybridStageSummary[] = []

  const markStage = (stageNumber: number, label: string) => {
    stages.push({ stageNumber, label, firstStepIndex: steps.length })
  }

  // ── Stage 1: RSA Key Generation ────────────────────────────────────────────
  markStage(1, 'RSA Key Generation')
  const rsaKeyStep: RSAStep = {
    id: 'hybrid-rsa-keypair',
    title: 'Stage 1: 2048-Bit RSA-OAEP Key Pair',
    explanation: `RSA-OAEP generates a 2048-bit asymmetric key pair with public exponent e = ${publicKey.e.toString()}. The public key (e, n) wraps the AES session key, while the matching private key (d, n) stays protected in session memory for decryption.`,
    formula: `e = ${publicKey.e.toString()}, |n| = ${publicKey.bitLength} bits, e·d ≡ 1 (mod φ(n))`,
    caption: 'STAGE 1/7 | RSA-2048 KEY GENERATION',
    whatHappens: 'Public key (e, n) and matching private key (d, n) are prepared for key wrapping.',
    whyItMatters: 'RSA asymmetrically protects the 32-byte AES session key without sharing any secret key ahead of time.',
    operation: 'keypair',
    keypair2048: {
      keySizeBits: publicKey.bitLength,
      e: publicKey.e.toString(),
      nHexPreview: publicKey.nHexPreview,
      nLengthBytes: publicKey.keyLengthBytes,
      fingerprint: publicKey.fingerprint,
      hasPrivateKey: true,
    },
  }
  steps.push({
    ...rsaKeyStep,
    stageNumber: 1,
    stageLabel: 'RSA Key Generation',
    kind: 'rsa-keypair',
    rsaStep: rsaKeyStep,
  })

  // ── Stage 2: AES Session Key Generation ────────────────────────────────────
  markStage(2, 'AES Session Key')
  const sessionKeyHex = bytesToHex(result.sessionKey)
  steps.push({
    id: 'hybrid-session-key',
    title: 'Stage 2: 256-Bit AES Session Key Generation',
    explanation: `A fresh 32-byte (256-bit) random AES session key is generated using the browser's cryptographically secure random generator. A symmetric session key encrypts large payloads orders of magnitude faster than RSA.`,
    formula: 'session_key = CSPRNG(32 bytes) → AES-256',
    caption: 'STAGE 2/7 | AES-256 SESSION KEY',
    whatHappens: 'Generates 32 random bytes (256 bits) to serve as a one-time symmetric data encryption key.',
    whyItMatters: 'RSA-OAEP can only encrypt small payloads (~190 bytes), so hybrid encryption encrypts data with AES-256 and wraps only this 32-byte key with RSA.',
    stageNumber: 2,
    stageLabel: 'AES Session Key',
    kind: 'session-key',
    hybridData: {
      sessionKeyHex,
      inputMeta,
    },
  })

  // ── Stage 3: Nonce Generation ──────────────────────────────────────────────
  markStage(3, 'Nonce Generation')
  const nonceHex = bytesToHex(result.nonce)
  steps.push({
    id: 'hybrid-nonce',
    title: 'Stage 3: 12-Byte AES-CTR Nonce Generation',
    explanation: `A fresh 12-byte (96-bit) random nonce is generated. In AES-CTR, each 16-byte counter block is constructed as Nonce (12 B) || Counter (4 B big-endian), starting at counter 0.`,
    formula: 'nonce = CSPRNG(12 bytes), CounterBlock[i] = nonce || i_BE32',
    caption: 'STAGE 3/7 | 12-BYTE NONCE',
    whatHappens: 'Generates a unique 12-byte nonce so AES-CTR produces an unpredictable keystream.',
    whyItMatters: 'Never reuse a nonce with the same AES key: repeating a counter block would reuse the identical keystream.',
    stageNumber: 3,
    stageLabel: 'Nonce Generation',
    kind: 'nonce',
    hybridData: {
      nonceHex,
      sessionKeyHex,
    },
  })

  // ── Stage 4: AES-CTR Encryption (Reuses AESVisualization) ──────────────────
  markStage(4, 'AES-CTR Encryption')
  if (result.aesSampleSteps.length === 0) {
    steps.push({
      id: 'hybrid-aes-empty',
      title: 'Stage 4: AES-256-CTR Encryption (0 Bytes)',
      explanation: 'The input file is 0 bytes. AES-CTR processes 0 blocks and produces 0 ciphertext bytes with no padding.',
      formula: 'len(data) = 0 → ciphertext = b"" (0 blocks)',
      caption: 'STAGE 4/7 | AES-256-CTR (EMPTY INPUT)',
      whatHappens: 'AES-CTR outputs 0 bytes without adding block padding.',
      whyItMatters: 'Unlike ECB/CBC with PKCS#7, CTR mode is a stream mode that preserves exact byte length, including 0 bytes.',
      stageNumber: 4,
      stageLabel: 'AES-CTR Encryption',
      kind: 'aes-empty',
      hybridData: {
        direction: 'encrypt',
        sessionKeyHex,
        nonceHex,
        totalBytes: 0,
        totalBlocks: 0,
      },
    })
  } else {
    for (let i = 0; i < result.aesSampleSteps.length; i++) {
      const aesStep = result.aesSampleSteps[i]
      const isLast = i === result.aesSampleSteps.length - 1
      const extraNote =
        isLast && result.ciphertext.length > 32
          ? ` Full payload encrypted: ${result.ciphertext.length} bytes across ${result.aesBlocksCount} AES-CTR blocks.`
          : ''
      steps.push({
        id: `hybrid-enc-${aesStep.id}`,
        title: `Stage 4: ${aesStep.title}`,
        explanation: `${aesStep.explanation}${extraNote}`,
        formula: aesStep.formula,
        caption: `STAGE 4/7 | ${aesStep.caption}`,
        whatHappens: aesStep.whatHappens,
        whyItMatters: aesStep.whyItMatters,
        stageNumber: 4,
        stageLabel: 'AES-CTR Encryption',
        kind: 'aes-ctr',
        aesStep,
      })
    }
  }

  // ── Stage 5: RSA-OAEP Session Key Encryption (Reuses RSAVisualization) ─────
  markStage(5, 'RSA-OAEP Key Wrap')
  const oaepEncStep: RSAStep = {
    id: 'hybrid-rsa-oaep-enc',
    title: 'Stage 5: RSA-OAEP Session Key Encryption',
    explanation: `The 32-byte AES session key is padded using OAEP (SHA-256 empty label hash, MGF1-SHA256, 32-byte random seed) into a ${publicKey.keyLengthBytes}-byte block and encrypted with the RSA public key: c = m^e mod n.`,
    formula: 'EM = 0x00 || maskedSeed || maskedDB;  c = EM^e mod n',
    caption: 'STAGE 5/7 | RSA-OAEP SESSION KEY ENCRYPTION',
    whatHappens: 'Applies OAEP padding with SHA-256 & MGF1 and encrypts the encoded key under the RSA public key.',
    whyItMatters: 'OAEP adds randomness and structure checks so encrypting the same session key always yields a different ciphertext and prevents padding attacks.',
    operation: 'oaep',
    oaepData: result.oaepTrace,
  }
  steps.push({
    ...oaepEncStep,
    stageNumber: 5,
    stageLabel: 'RSA-OAEP Key Wrap',
    kind: 'rsa-oaep',
    rsaStep: oaepEncStep,
  })

  // ── Stage 6: SHA-256 File Hashing (Reuses SHA256Visualization) ─────────────
  markStage(6, 'SHA-256 File Hash')
  for (let i = 0; i < result.shaSteps.length; i++) {
    const shaStep = result.shaSteps[i]
    const isInput = shaStep.operation === 'input'
    const isOutput = shaStep.operation === 'output'
    const distinction =
      isInput || isOutput
        ? ' Note: This hashes the original file bytes for integrity verification and is separate from the SHA-256 calls inside RSA-OAEP.'
        : ''
    steps.push({
      id: `hybrid-sha-${shaStep.id}`,
      title: `Stage 6: ${shaStep.title}`,
      explanation: `${shaStep.explanation}${distinction}`,
      formula: shaStep.formula,
      caption: `STAGE 6/7 | FILE INTEGRITY | ${shaStep.caption}`,
      whatHappens: shaStep.whatHappens,
      whyItMatters: shaStep.whyItMatters,
      stageNumber: 6,
      stageLabel: 'SHA-256 File Hash',
      kind: 'sha256',
      shaStep,
    })
  }

  // ── Stage 7: Final Encrypted File Assembly ─────────────────────────────────
  markStage(7, 'ENC1 File Assembly')
  steps.push({
    id: 'hybrid-assemble',
    title: 'Stage 7: Final ENC1 Encrypted File Assembly',
    explanation: `Assembles the binary .enc envelope matching the Python format: 4-byte magic ("ENC1"), 2-byte big-endian RSA key length (${result.header.keyLength}), ${result.header.keyLength}-byte encrypted session key, 12-byte nonce, 64-byte ASCII SHA-256 hex digest, and ${result.ciphertext.length} bytes of AES-CTR ciphertext.`,
    formula: 'ENC1 || key_len(2B BE) || enc_key || nonce(12B) || sha256_hex(64B) || ciphertext',
    caption: 'STAGE 7/7 | FINAL .ENC FILE ASSEMBLY',
    whatHappens: 'Serializes the ENC1 header and AES-CTR ciphertext into a downloadable binary .enc file.',
    whyItMatters: 'The self-describing ENC1 header ensures full interoperability between browser JavaScript and Python.',
    stageNumber: 7,
    stageLabel: 'ENC1 File Assembly',
    kind: 'assemble',
    hybridData: {
      header: result.header,
      inputMeta,
      ciphertextHexPreview: previewHex(result.ciphertext),
      encryptedFileBytes: result.encryptedFileBytes,
    },
  })

  return { steps, stages }
}

export function buildHybridDecryptSteps(
  result: HybridDecryptResult,
  encFilename: string,
  restoredFilename: string,
  restoredMimeType: string
): { steps: HybridStep[]; stages: HybridStageSummary[] } {
  const steps: HybridStep[] = []
  const stages: HybridStageSummary[] = []

  const markStage = (stageNumber: number, label: string) => {
    stages.push({ stageNumber, label, firstStepIndex: steps.length })
  }

  const sessionKeyHex = bytesToHex(result.recoveredSessionKey)
  const nonceHex = result.header.nonceHex

  // ── Stage 1: Load Encrypted File ───────────────────────────────────────────
  markStage(1, 'Load ENC1 File')
  steps.push({
    id: 'hybrid-parse',
    title: 'Stage 1: Parse ENC1 Header & Extract Components',
    explanation: `Parsed "${encFilename}" (${result.header.totalByteLength} bytes). Verified magic "ENC1", extracted ${result.header.keyLength}-byte RSA-encrypted session key, 12-byte nonce, 64-character ASCII SHA-256 digest, and ${result.header.ciphertext.length} bytes of ciphertext.`,
    formula: 'header = ENC1 || key_len || enc_key || nonce || sha256_hex',
    caption: 'STAGE 1/5 | LOAD & PARSE .ENC FILE',
    whatHappens: 'Validates the ENC1 binary header and splits out the wrapped key, nonce, stored hash, and ciphertext.',
    whyItMatters: 'Each component is needed in order: RSA private key unwraps the AES key, nonce + key drive AES-CTR, and the stored hash verifies recovery.',
    stageNumber: 1,
    stageLabel: 'Load ENC1 File',
    kind: 'parse',
    hybridData: {
      header: result.header,
      ciphertextHexPreview: previewHex(result.header.ciphertext),
      inputMeta: {
        sourceType: 'file',
        filename: encFilename,
        mimeType: 'application/octet-stream',
        byteLength: result.header.totalByteLength,
      },
    },
  })

  // ── Stage 2: RSA-OAEP Decryption (Reuses RSAVisualization) ─────────────────
  markStage(2, 'RSA-OAEP Unwrap')
  const oaepDecStep: RSAStep = {
    id: 'hybrid-rsa-oaep-dec',
    title: 'Stage 2: RSA-OAEP Private-Key Decryption',
    explanation: `Applies the matching RSA private key (m = c^d mod n), splits EM = 0x00 || maskedSeed || maskedDB, unmasks seed and DB via MGF1-SHA256, verifies lHash′ == SHA-256(b"") in constant time, and recovers the 32-byte AES session key.`,
    formula: 'EM = c^d mod n → MGF1 unmask → verify lHash′ == SHA-256(b"") → session_key',
    caption: 'STAGE 2/5 | RSA-OAEP SESSION KEY RECOVERY',
    whatHappens: 'Unwraps and validates the OAEP-padded AES session key using the matching RSA private key.',
    whyItMatters: 'Only the holder of the matching private key can invert c^d mod n and pass OAEP label/padding verification.',
    operation: 'oaep',
    oaepData: result.oaepTrace,
  }
  steps.push({
    ...oaepDecStep,
    stageNumber: 2,
    stageLabel: 'RSA-OAEP Unwrap',
    kind: 'rsa-oaep',
    rsaStep: oaepDecStep,
  })

  // ── Stage 3: AES-CTR Decryption (Reuses AESVisualization) ──────────────────
  markStage(3, 'AES-CTR Decryption')
  if (result.aesSampleSteps.length === 0) {
    steps.push({
      id: 'hybrid-aes-dec-empty',
      title: 'Stage 3: AES-256-CTR Decryption (0 Bytes)',
      explanation: 'Ciphertext length is 0 bytes. AES-CTR recovers an empty 0-byte payload without unpadding.',
      formula: 'len(ciphertext) = 0 → plaintext = b"" (0 blocks)',
      caption: 'STAGE 3/5 | AES-256-CTR DECRYPTION (EMPTY)',
      whatHappens: 'No CTR blocks need to be decrypted; recovered payload is 0 bytes.',
      whyItMatters: 'CTR mode handles arbitrary lengths including 0 bytes identically in both encryption and decryption.',
      stageNumber: 3,
      stageLabel: 'AES-CTR Decryption',
      kind: 'aes-empty',
      hybridData: {
        direction: 'decrypt',
        sessionKeyHex,
        nonceHex,
        totalBytes: 0,
        totalBlocks: 0,
      },
    })
  } else {
    for (let i = 0; i < result.aesSampleSteps.length; i++) {
      const aesStep = result.aesSampleSteps[i]
      const isLast = i === result.aesSampleSteps.length - 1
      const extraNote =
        isLast && result.recoveredBytes.length > 32
          ? ` Full payload recovered: ${result.recoveredBytes.length} bytes across ${result.aesBlocksCount} AES-CTR blocks.`
          : ''
      steps.push({
        id: `hybrid-dec-${aesStep.id}`,
        title: `Stage 3: ${aesStep.title}`,
        explanation: `${aesStep.explanation}${extraNote}`,
        formula: aesStep.formula,
        caption: `STAGE 3/5 | ${aesStep.caption}`,
        whatHappens: aesStep.whatHappens,
        whyItMatters: aesStep.whyItMatters,
        stageNumber: 3,
        stageLabel: 'AES-CTR Decryption',
        kind: 'aes-ctr',
        aesStep,
      })
    }
  }

  // ── Stage 4: SHA-256 Verification ──────────────────────────────────────────
  markStage(4, 'SHA-256 Verification')
  steps.push({
    id: 'hybrid-verify',
    title: 'Stage 4: SHA-256 File Integrity Verification',
    explanation: result.integrityValid
      ? 'Recomputed SHA-256 over the recovered plaintext bytes and compared it against the stored 64-character digest in the ENC1 header. The two digests match.'
      : 'Recomputed SHA-256 over the recovered bytes, and it does NOT match the stored digest in the ENC1 header. The ciphertext or header hash was altered.',
    formula: 'sha256(recovered_bytes) == stored_file_hash',
    caption: 'STAGE 4/5 | SHA-256 INTEGRITY CHECK',
    whatHappens: 'Compares the freshly computed SHA-256 digest of recovered bytes against the stored header digest.',
    whyItMatters: 'This unkeyed SHA-256 check detects corruption or tampering of the file payload (note: unkeyed SHA-256 checks integrity, not a digital signature or keyed MAC).',
    stageNumber: 4,
    stageLabel: 'SHA-256 Verification',
    kind: 'verify',
    hybridData: {
      calculatedHash: result.calculatedHash,
      storedHash: result.storedHash,
      integrityValid: result.integrityValid,
      totalBytes: result.recoveredBytes.length,
      ciphertextHexPreview: previewHex(result.recoveredBytes),
    },
  })

  // ── Stage 5: Restore Original File ─────────────────────────────────────────
  markStage(5, 'Restore File')
  steps.push({
    id: 'hybrid-restore',
    title: result.integrityValid
      ? 'Stage 5: File Restored Successfully'
      : 'Stage 5: Restoration Blocked (Integrity Check Failed)',
    explanation: result.integrityValid
      ? `Decryption and SHA-256 integrity verification succeeded. "${restoredFilename}" (${result.recoveredBytes.length} bytes) is ready to download.`
      : 'SHA-256 verification failed, so the recovered bytes cannot be trusted and file restoration is blocked.',
    formula: result.integrityValid ? 'status = RESTORED ✓' : 'status = INTEGRITY_FAILED ✗',
    caption: 'STAGE 5/5 | RESTORE ORIGINAL FILE',
    whatHappens: result.integrityValid
      ? 'Provides the verified decrypted bytes as a downloadable file with preserved filename and extension.'
      : 'Refuses to present tampered output as a restored file.',
    whyItMatters: 'Never accept or download decrypted data when integrity verification fails.',
    stageNumber: 5,
    stageLabel: 'Restore File',
    kind: 'restore',
    hybridData: {
      integrityValid: result.integrityValid,
      restoredFilename,
      restoredMimeType,
      recoveredBytes: result.integrityValid ? result.recoveredBytes : undefined,
      totalBytes: result.recoveredBytes.length,
    },
  })

  return { steps, stages }
}

export interface HybridNarrationMeta {
  key: string
  shouldSpeak: boolean
}

/**
 * Maps each HybridStep to a canonical algorithm/method key so the narrator
 * explains each algorithm, transformation, or concept only on its first
 * appearance during a playback session.
 */
export function getHybridNarrationMeta(step: HybridStep): HybridNarrationMeta {
  switch (step.kind) {
    case 'rsa-keypair':
      return { key: 'hybrid:rsa-keypair', shouldSpeak: true }
    case 'session-key':
      return { key: 'hybrid:aes-session-key', shouldSpeak: true }
    case 'nonce':
      return { key: 'hybrid:aes-ctr-nonce', shouldSpeak: true }
    case 'aes-empty':
      return { key: 'hybrid:aes-ctr-input', shouldSpeak: true }
    case 'aes-ctr': {
      const op = (step.aesStep?.operation || step.id || '').toLowerCase()
      const blockIdx = step.aesStep?.ctrMeta?.blockIndex ?? 0
      const activeLen = step.aesStep?.ctrMeta?.activeLength ?? 16
      if (op === 'ctr-counter-block' && blockIdx > 0) {
        return {
          key: 'hybrid:aes-ctr-counter-increment',
          shouldSpeak: blockIdx === 1,
        }
      }
      if (op === 'ctr-xor' && activeLen < 16) {
        return {
          key: 'hybrid:aes-ctr-xor-partial',
          shouldSpeak: true,
        }
      }
      return {
        key: `hybrid:aes-${op}`,
        shouldSpeak: blockIdx === 0,
      }
    }
    case 'rsa-oaep':
      return { key: 'hybrid:rsa-oaep', shouldSpeak: true }
    case 'sha256': {
      const op = (step.shaStep?.operation || step.shaStep?.id || '').toLowerCase()
      const roundNum = step.shaStep?.roundNum ?? 0
      const blockIdx = step.shaStep?.blockIndex ?? 0
      const isRepeatedRound =
        (op === 'round' && (roundNum >= 1 || blockIdx > 0)) ||
        (op === 'schedule' && blockIdx > 0) ||
        (op === 'update' && blockIdx > 0)
      return {
        key: `hybrid:sha-${op}`,
        shouldSpeak: !isRepeatedRound,
      }
    }
    case 'assemble':
      return { key: 'hybrid:enc1-assemble', shouldSpeak: true }
    case 'parse':
      return { key: 'hybrid:enc1-parse', shouldSpeak: true }
    case 'verify':
      return { key: 'hybrid:sha-verify', shouldSpeak: true }
    case 'restore':
      return { key: 'hybrid:file-restore', shouldSpeak: true }
    default:
      return { key: `hybrid:${step.id}`, shouldSpeak: true }
  }
}
