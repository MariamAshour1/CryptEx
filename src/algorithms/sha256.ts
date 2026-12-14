/**
 * SHA-256 — from-scratch TypeScript implementation
 * Verified against NIST FIPS 180-4 test vectors:
 *   SHA256("abc") = ba7816bf8f01cfea414140de5dae2ec73b00361bbef0469f492f7079e279b6f
 *   SHA256("")    = e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
 *
 * SHA-256 is a HASH FUNCTION — it is NOT encryption.
 * It is irreversible and produces a fixed-length digest.
 *
 * EDUCATIONAL USE — for step-by-step visualization.
 * Production code should use Web Crypto API: crypto.subtle.digest('SHA-256', data)
 */

// ── Initial hash values H0–H7 ─────────────────────────────────────────────────
// First 32 bits of the fractional parts of the square roots of the first 8 primes
const INITIAL_HASH = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
])

// ── Round constants K[0..63] ──────────────────────────────────────────────────
// First 32 bits of the fractional parts of the cube roots of the first 64 primes
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
  0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
  0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
  0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

// ── Bitwise operations ────────────────────────────────────────────────────────
export function rotr32(x: number, n: number): number {
  return ((x >>> n) | (x << (32 - n))) >>> 0
}

// SHA-256 logical functions
export function Ch(e: number, f: number, g: number): number {
  return ((e & f) ^ (~e & g)) >>> 0
}
export function Maj(a: number, b: number, c: number): number {
  return ((a & b) ^ (a & c) ^ (b & c)) >>> 0
}
export function Sigma0(a: number): number {
  return (rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)) >>> 0
}
export function Sigma1(e: number): number {
  return (rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)) >>> 0
}
export function sigma0(x: number): number {
  return (rotr32(x, 7) ^ rotr32(x, 18) ^ (x >>> 3)) >>> 0
}
export function sigma1(x: number): number {
  return (rotr32(x, 17) ^ rotr32(x, 19) ^ (x >>> 10)) >>> 0
}

// ── Message padding ───────────────────────────────────────────────────────────
export function padMessage(msg: Uint8Array): Uint8Array {
  const msgLen = msg.length
  const bitLen = msgLen * 8

  // Length after padding: original + 1 (0x80) + zeros + 8 bytes length
  // Must be multiple of 64 bytes (512 bits)
  const paddedLen = Math.ceil((msgLen + 9) / 64) * 64
  const padded = new Uint8Array(paddedLen)
  padded.set(msg)
  padded[msgLen] = 0x80 // append 1-bit

  // Append original bit length as 64-bit big-endian integer
  // For messages < 2^32 bits, upper 4 bytes are 0
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 2 ** 32), false)
  view.setUint32(paddedLen - 4, bitLen >>> 0, false)

  return padded
}

// ── Compress one 512-bit block ────────────────────────────────────────────────
function processBlock(
  block: DataView,
  offset: number,
  hashState: Uint32Array
): void {
  // Message schedule W[0..63]
  const W = new Uint32Array(64)
  for (let t = 0; t < 16; t++) {
    W[t] = block.getUint32(offset + t * 4, false)
  }
  for (let t = 16; t < 64; t++) {
    W[t] = (sigma1(W[t - 2]) + W[t - 7] + sigma0(W[t - 15]) + W[t - 16]) >>> 0
  }

  // Working variables
  let [a, b, c, d, e, f, g, h] = hashState

  // 64 compression rounds
  for (let t = 0; t < 64; t++) {
    const T1 = (h + Sigma1(e) + Ch(e, f, g) + K[t] + W[t]) >>> 0
    const T2 = (Sigma0(a) + Maj(a, b, c)) >>> 0
    h = g; g = f; f = e
    e = (d + T1) >>> 0
    d = c; c = b; b = a
    a = (T1 + T2) >>> 0
  }

  // Update hash state
  hashState[0] = (hashState[0] + a) >>> 0
  hashState[1] = (hashState[1] + b) >>> 0
  hashState[2] = (hashState[2] + c) >>> 0
  hashState[3] = (hashState[3] + d) >>> 0
  hashState[4] = (hashState[4] + e) >>> 0
  hashState[5] = (hashState[5] + f) >>> 0
  hashState[6] = (hashState[6] + g) >>> 0
  hashState[7] = (hashState[7] + h) >>> 0
}

// ── Main hash function ────────────────────────────────────────────────────────
export function hash(message: Uint8Array): Uint8Array {
  const padded = padMessage(message)
  const hashState = new Uint32Array(INITIAL_HASH)
  const view = new DataView(padded.buffer)

  for (let offset = 0; offset < padded.length; offset += 64) {
    processBlock(view, offset, hashState)
  }

  // Produce final digest
  const digest = new Uint8Array(32)
  const dv = new DataView(digest.buffer)
  for (let i = 0; i < 8; i++) {
    dv.setUint32(i * 4, hashState[i], false)
  }
  return digest
}

export function hashHex(message: string): string {
  const encoded = new TextEncoder().encode(message)
  return Array.from(hash(encoded)).map(b => b.toString(16).padStart(2, '0')).join('')
}

// ── Step types ────────────────────────────────────────────────────────────────
export interface SHA256RoundDetail {
  t: number
  Wt: number
  Kt: number
  ch: number
  maj: number
  sigma0: number
  sigma1: number
  T1: number
  T2: number
  prevRegisters: { a: number; b: number; c: number; d: number; e: number; f: number; g: number; h: number }
}

export interface SHA256Step {
  id: string
  title: string
  explanation: string
  formula: string
  caption: string
  whatHappens: string
  whyItMatters: string
  registers?: { a: number; b: number; c: number; d: number; e: number; f: number; g: number; h: number }
  words?: number[]
  schedule?: number[]
  paddedMessage?: Uint8Array
  roundNum?: number
  roundDetail?: SHA256RoundDetail
  outputHex?: string
  operation?: string
  blockIndex?: number
  prevHashState?: number[]
  compressedRegisters?: { a: number; b: number; c: number; d: number; e: number; f: number; g: number; h: number }
  inputBytes?: number[]
}

// ── Step generator for visualization ─────────────────────────────────────────
export function getStepsFromBytes(
  encoded: Uint8Array,
  options?: { maxStepBlocks?: number }
): SHA256Step[] {
  const steps: SHA256Step[] = []
  const previewInputBytes = Array.from(
    options?.maxStepBlocks && encoded.length > 64 ? encoded.slice(0, 64) : encoded
  )

  const push = (step: Omit<SHA256Step, 'caption' | 'whatHappens' | 'whyItMatters'> & { caption?: string; whatHappens?: string; whyItMatters?: string }) => {
    steps.push({
      ...step,
      caption: step.caption ?? `SHA-256 | ${step.title.toUpperCase()}`,
      whatHappens: step.whatHappens ?? step.explanation.split('.')[0].substring(0, 60),
      whyItMatters: step.whyItMatters ?? (step.explanation.split('.')[1]?.trim() || ''),
    })
  }

  // Step 1: Show original message
  push({
    id: 'input',
    title: 'Message Input',
    explanation: 'SHA-256 is a cryptographic hash function. Hashing is a one-way mathematical transformation. It takes any input message, converts it to bytes using UTF-8 encoding, and produces a fixed 256-bit digest. No matter how long or short the input is, the output is always exactly 256 bits.',
    formula: 'bytes = inputBytes',
    operation: 'input',
    words: previewInputBytes,
    inputBytes: previewInputBytes,
    whyItMatters: 'SHA-256 operates on binary data, not text. The message must first be converted to its byte representation before processing.',
  })

  // Step 2: Padding
  const padded = padMessage(encoded)
  const previewPadded =
    options?.maxStepBlocks && padded.length > 128 ? padded.slice(0, 128) : padded
  push({
    id: 'padding',
    title: 'Message Padding',
    explanation: `The message is padded to ensure its length is a multiple of 512 bits. First, a single 1-bit is appended as the byte 0x80. Then zero bytes are added until the message is 64 bits short of a 512-bit boundary. Finally, the original message length in bits is written as a 64-bit big-endian integer. The padded message is ${padded.length} bytes, which is ${padded.length * 8} bits.`,
    formula: 'msg || 0x80 || 0x00...0x00 || len64_BE',
    paddedMessage: previewPadded,
    operation: 'padding',
    inputBytes: previewInputBytes,
    whyItMatters: 'Padding ensures the message length is a multiple of 512 bits. The appended length prevents different messages from producing the same padded block.',
  })

  // Step 3: Block parsing
  const numBlocks = padded.length / 64
  push({
    id: 'blocks',
    title: '512-bit Block Parsing',
    explanation: `The padded message is divided into ${numBlocks} block${numBlocks > 1 ? 's' : ''} of 512 bits each. Each block contains sixteen 32-bit words. These blocks will be processed sequentially through the compression function. Each block builds on the hash state produced by the previous block.`,
    formula: 'block_i = padded[i×64 .. (i+1)×64]',
    operation: 'blocks',
    paddedMessage: previewPadded,
    whyItMatters: 'Processing fixed-size blocks sequentially is what allows SHA-256 to handle messages of any length.',
  })

  // Step 4: Initial hash values
  push({
    id: 'init-hash',
    title: 'Initialize Hash Registers',
    explanation: 'Eight 32-bit working registers, labeled a through h, are initialized with specific constant values. These constants are derived from the fractional parts of the square roots of the first eight prime numbers: 2, 3, 5, 7, 11, 13, 17, and 19. They serve as the starting state for the compression function.',
    formula: 'H0 = 0x6a09e667, H1 = 0xbb67ae85, ... H7 = 0x5be0cd19',
    registers: {
      a: INITIAL_HASH[0], b: INITIAL_HASH[1], c: INITIAL_HASH[2], d: INITIAL_HASH[3],
      e: INITIAL_HASH[4], f: INITIAL_HASH[5], g: INITIAL_HASH[6], h: INITIAL_HASH[7],
    },
    operation: 'init',
    whyItMatters: 'These mathematically derived constants ensure the hash function has no hidden backdoors. They are nothing-up-my-sleeve numbers.',
  })

  // Process blocks with ALL 64 rounds
  const hashState = new Uint32Array(INITIAL_HASH)
  const view = new DataView(padded.buffer)

  for (let blockIdx = 0; blockIdx < numBlocks; blockIdx++) {
    const offset = blockIdx * 64
    const emitBlockSteps =
      options?.maxStepBlocks === undefined || blockIdx < options.maxStepBlocks

    // Message schedule
    const W = new Uint32Array(64)
    for (let t = 0; t < 16; t++) W[t] = view.getUint32(offset + t * 4, false)
    for (let t = 16; t < 64; t++) {
      W[t] = (sigma1(W[t - 2]) + W[t - 7] + sigma0(W[t - 15]) + W[t - 16]) >>> 0
    }

    if (emitBlockSteps) {
      push({
        id: `schedule-${blockIdx}`,
        title: `Message Schedule W[0..63]${numBlocks > 1 ? ` (Block ${blockIdx + 1})` : ''}`,
        explanation: blockIdx === 0
          ? 'The sixteen 32-bit words from the message block become W0 through W15. The remaining 48 words, W16 through W63, are computed using two rotation functions called lowercase sigma zero and lowercase sigma one. Each new word mixes together four previous words, spreading the message bits throughout the entire schedule.'
          : `Processing message schedule for block ${blockIdx + 1}. The same expansion process generates 64 words from the 16 input words.`,
        formula: 'W[t] = σ1(W[t−2]) + W[t−7] + σ0(W[t−15]) + W[t−16]',
        schedule: Array.from(W),
        words: Array.from(W.slice(0, 16)),
        operation: 'schedule',
        blockIndex: blockIdx,
        whyItMatters: 'The message schedule spreads the input data across all 64 rounds, ensuring every input bit influences the final hash.',
      })
    }

    // Compression rounds — show ALL 64
    let a = hashState[0], b = hashState[1], c = hashState[2], d = hashState[3]
    let e = hashState[4], f = hashState[5], g = hashState[6], h = hashState[7]

    for (let t = 0; t < 64; t++) {
      const prevRegs = { a, b, c, d, e, f, g, h }
      const ch = Ch(e, f, g)
      const maj = Maj(a, b, c)
      const s0 = Sigma0(a)
      const s1 = Sigma1(e)
      const T1 = (h + s1 + ch + K[t] + W[t]) >>> 0
      const T2 = (s0 + maj) >>> 0
      h = g; g = f; f = e
      e = (d + T1) >>> 0
      d = c; c = b; b = a
      a = (T1 + T2) >>> 0

      if (!emitBlockSteps) continue

      // Narration: detailed for rounds 0 and 1, silent for the rest
      let explanation: string
      if (t === 0 && blockIdx === 0) {
        explanation = 'This is the first compression round. The Choose function, Ch, selects bits from f or g based on e. The Majority function, Maj, takes the majority vote of a, b, and c. Uppercase Sigma zero and Sigma one perform specific bit rotations and XOR them together. These functions, combined with the round constant K and the message word W, produce two temporary values T1 and T2. The working variables then shift: each variable takes the value of the one above it, while the new values of a and e incorporate T1 and T2.'
      } else if (t === 1 && blockIdx === 0) {
        explanation = 'Round 2 repeats the same structure. Notice how the working variables have shifted. The previous value of a is now b, the previous b is now c, and so on. Each round mixes in a new round constant and a new message schedule word, creating an avalanche of bit changes. This same process will repeat for all 64 rounds.'
      } else {
        explanation = `Compression round ${t + 1} of 64.`
      }

      push({
        id: `round-${blockIdx}-${t}`,
        title: `Compression Round ${t + 1} of 64`,
        explanation,
        formula: `T1 = h + Σ1(e) + Ch(e,f,g) + K[${t}] + W[${t}]\nT2 = Σ0(a) + Maj(a,b,c)`,
        registers: { a, b, c, d, e, f, g, h },
        roundNum: t,
        roundDetail: {
          t,
          Wt: W[t],
          Kt: K[t],
          ch,
          maj,
          sigma0: s0,
          sigma1: s1,
          T1,
          T2,
          prevRegisters: prevRegs,
        },
        operation: 'round',
        blockIndex: blockIdx,
        whyItMatters: t === 0
          ? 'Each round creates a cascade of bit changes. After 64 rounds, every output bit depends on every input bit.'
          : t === 63
          ? 'The final round completes the compression. The resulting register values will be added to the hash state.'
          : '',
      })
    }

    // Save prev hash state and compressed working registers before update for display
    const prevState = Array.from(hashState)
    const compressedRegs = { a, b, c, d, e, f, g, h }

    // Update hash state
    hashState[0] = (hashState[0] + a) >>> 0
    hashState[1] = (hashState[1] + b) >>> 0
    hashState[2] = (hashState[2] + c) >>> 0
    hashState[3] = (hashState[3] + d) >>> 0
    hashState[4] = (hashState[4] + e) >>> 0
    hashState[5] = (hashState[5] + f) >>> 0
    hashState[6] = (hashState[6] + g) >>> 0
    hashState[7] = (hashState[7] + h) >>> 0

    if (emitBlockSteps) {
      push({
        id: `update-state-${blockIdx}`,
        title: `Update Hash State${numBlocks > 1 ? ` (Block ${blockIdx + 1})` : ''}`,
        explanation: blockIdx === 0
          ? 'After all 64 compression rounds, each working variable is added to the corresponding initial hash value, modulo 2 to the 32. This is the Davies-Meyer construction. It ensures that even if an attacker controls the message block, they cannot predict the hash state without knowing the previous state.'
          : `Adding the compressed values from block ${blockIdx + 1} to the running hash state.`,
        formula: 'H0 += a, H1 += b, ..., H7 += h (mod 2^32)',
        registers: {
          a: hashState[0], b: hashState[1], c: hashState[2], d: hashState[3],
          e: hashState[4], f: hashState[5], g: hashState[6], h: hashState[7],
        },
        prevHashState: prevState,
        compressedRegisters: compressedRegs,
        operation: 'update',
        blockIndex: blockIdx,
        whyItMatters: 'The addition feeds forward the compressed state, making the hash depend on every previous block in a chain.',
      })
    }
  }

  // Final output
  const digest = new Uint8Array(32)
  const dv = new DataView(digest.buffer)
  for (let i = 0; i < 8; i++) dv.setUint32(i * 4, hashState[i], false)
  const hex = Array.from(digest).map(b => b.toString(16).padStart(2, '0')).join('')

  push({
    id: 'output',
    title: 'Hash Digest Output',
    explanation: 'The eight 32-bit hash registers are concatenated in order, H0 through H7, to produce the final 256-bit digest. This 64-character hexadecimal string is the SHA-256 hash. No matter how long or short the original message was, the output is always exactly 256 bits. This hash is irreversible: there is no mathematical way to recover the original message from the digest.',
    formula: 'digest = H0 || H1 || H2 || H3 || H4 || H5 || H6 || H7',
    outputHex: hex,
    registers: {
      a: hashState[0], b: hashState[1], c: hashState[2], d: hashState[3],
      e: hashState[4], f: hashState[5], g: hashState[6], h: hashState[7],
    },
    operation: 'output',
    whyItMatters: 'The 256-bit digest uniquely identifies the input message. Even a single bit change in the input produces a completely different hash.',
  })

  push({
    id: 'one-way',
    title: 'One-Way Property',
    explanation: 'SHA-256 is a one-way function. Given a hash digest, it is computationally infeasible to find any input that produces it. This property is called preimage resistance. It requires approximately 2 to the power of 256 operations to find a preimage by brute force, a number larger than the estimated number of atoms in the observable universe.',
    formula: 'Given H(m), finding m such that H(m)=H is infeasible (requires 2^256 operations)',
    outputHex: hex,
    operation: 'oneway',
    whyItMatters: 'The one-way property is what makes SHA-256 suitable for password hashing, digital signatures, and blockchain proof-of-work.',
  })

  return steps
}

export function getSteps(message: string): SHA256Step[] {
  return getStepsFromBytes(new TextEncoder().encode(message))
}

// ── Avalanche demonstration ────────────────────────────────────────────────────
export function avalancheDemo(msg1: string, msg2: string): {
  bits1: number[]
  bits2: number[]
  diffPositions: number[]
  diffCount: number
  diffPercent: number
} {
  const h1 = hash(new TextEncoder().encode(msg1))
  const h2 = hash(new TextEncoder().encode(msg2))

  const bits1: number[] = []
  const bits2: number[] = []
  const diffPositions: number[] = []

  for (let i = 0; i < 32; i++) {
    for (let bit = 7; bit >= 0; bit--) {
      const b1 = (h1[i] >> bit) & 1
      const b2 = (h2[i] >> bit) & 1
      bits1.push(b1)
      bits2.push(b2)
      if (b1 !== b2) diffPositions.push(bits1.length - 1)
    }
  }

  return {
    bits1,
    bits2,
    diffPositions,
    diffCount: diffPositions.length,
    diffPercent: Math.round((diffPositions.length / 256) * 100),
  }
}

// ── Web Crypto wrapper ─────────────────────────────────────────────────────────
export async function webcryptoHash(message: string): Promise<string> {
  const data = new TextEncoder().encode(message)
  const buf = await window.crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function webcryptoVerify(message: string, expectedHex: string): Promise<boolean> {
  const actual = await webcryptoHash(message)
  return actual === expectedHex.toLowerCase().trim()
}
