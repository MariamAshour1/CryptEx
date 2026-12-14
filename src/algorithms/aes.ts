/**
 * AES-128 / AES-192 / AES-256 implementation
 * Matches NIST FIPS 197 standard and reference implementation
 *
 * S-box, Inverse S-box, Key Expansion (128/192/256), SubBytes, ShiftRows, MixColumns, AddRoundKey,
 * PKCS#7 block padding and unpadding.
 */

// ── S-box (FIPS 197 Figure 7) ───────────────────────────────────────────────
const SBOX: Uint8Array = new Uint8Array([
  0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
  0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
  0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
  0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
  0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
  0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
  0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
  0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
  0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
  0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
  0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
  0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
  0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
  0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
  0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
  0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
])

// ── Inverse S-box ────────────────────────────────────────────────────────────
const INV_SBOX: Uint8Array = new Uint8Array([
  0x52,0x09,0x6a,0xd5,0x30,0x36,0xa5,0x38,0xbf,0x40,0xa3,0x9e,0x81,0xf3,0xd7,0xfb,
  0x7c,0xe3,0x39,0x82,0x9b,0x2f,0xff,0x87,0x34,0x8e,0x43,0x44,0xc4,0xde,0xe9,0xcb,
  0x54,0x7b,0x94,0x32,0xa6,0xc2,0x23,0x3d,0xee,0x4c,0x95,0x0b,0x42,0xfa,0xc3,0x4e,
  0x08,0x2e,0xa1,0x66,0x28,0xd9,0x24,0xb2,0x76,0x5b,0xa2,0x49,0x6d,0x8b,0xd1,0x25,
  0x72,0xf8,0xf6,0x64,0x86,0x68,0x98,0x16,0xd4,0xa4,0x5c,0xcc,0x5d,0x65,0xb6,0x92,
  0x6c,0x70,0x48,0x50,0xfd,0xed,0xb9,0xda,0x5e,0x15,0x46,0x57,0xa7,0x8d,0x9d,0x84,
  0x90,0xd8,0xab,0x00,0x8c,0xbc,0xd3,0x0a,0xf7,0xe4,0x58,0x05,0xb8,0xb3,0x45,0x06,
  0xd0,0x2c,0x1e,0x8f,0xca,0x3f,0x0f,0x02,0xc1,0xaf,0xbd,0x03,0x01,0x13,0x8a,0x6b,
  0x3a,0x91,0x11,0x41,0x4f,0x67,0xdc,0xea,0x97,0xf2,0xcf,0xce,0xf0,0xb4,0xe6,0x73,
  0x96,0xac,0x74,0x22,0xe7,0xad,0x35,0x85,0xe2,0xf9,0x37,0xe8,0x1c,0x75,0xdf,0x6e,
  0x47,0xf1,0x1a,0x71,0x1d,0x29,0xc5,0x89,0x6f,0xb7,0x62,0x0e,0xaa,0x18,0xbe,0x1b,
  0xfc,0x56,0x3e,0x4b,0xc6,0xd2,0x79,0x20,0x9a,0xdb,0xc0,0xfe,0x78,0xcd,0x5a,0xf4,
  0x1f,0xdd,0xa8,0x33,0x88,0x07,0xc7,0x31,0xb1,0x12,0x10,0x59,0x27,0x80,0xec,0x5f,
  0x60,0x51,0x7f,0xa9,0x19,0xb5,0x4a,0x0d,0x2d,0xe5,0x7a,0x9f,0x93,0xc9,0x9c,0xef,
  0xa0,0xe0,0x3b,0x4d,0xae,0x2a,0xf5,0xb0,0xc8,0xeb,0xbb,0x3c,0x83,0x53,0x99,0x61,
  0x17,0x2b,0x04,0x7e,0xba,0x77,0xd6,0x26,0xe1,0x69,0x14,0x63,0x55,0x21,0x0c,0x7d,
])

// ── Round constants RCON ───────────────────────────────────────────────────
const RCON: Uint8Array = new Uint8Array([
  0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1B, 0x36, 0x6C, 0xD8, 0xAB, 0x4D,
])

// ── Galois Field GF(2^8) arithmetic ──────────────────────────────────────────
export function mul2(x: number): number {
  const result = (x << 1) & 0xFF
  return x >= 128 ? result ^ 0x1B : result
}

export function mul3(x: number): number {
  return mul2(x) ^ x
}

export function gmul(a: number, b: number): number {
  let result = 0
  for (let i = 0; i < 8; i++) {
    if (b & 1) result ^= a
    const highBit = a & 0x80
    a = (a << 1) & 0xFF
    if (highBit) a ^= 0x1B
    b >>= 1
  }
  return result
}

// ── Key Expansion (128 / 192 / 256 bits) ──────────────────────────────────────
export function keyExpansion(key: Uint8Array): Uint8Array[] {
  if (![16, 24, 32].includes(key.length)) {
    throw new Error('Key must be 16, 24, or 32 bytes (AES-128/192/256)')
  }

  const numKey = key.length / 4          // 4, 6, or 8 words
  const numRounds = numKey + 6           // 10, 12, or 14 rounds
  const totalWords = 4 * (numRounds + 1)
  const w = new Uint8Array(totalWords * 4)
  w.set(key)

  let rconIndex = 0
  for (let i = numKey; i < totalWords; i++) {
    const prev = w.slice((i - 1) * 4, i * 4)
    let t = new Uint8Array(prev)

    if (i % numKey === 0) {
      // RotWord + SubWord + RCON
      t[0] = SBOX[prev[1]] ^ RCON[rconIndex]
      t[1] = SBOX[prev[2]]
      t[2] = SBOX[prev[3]]
      t[3] = SBOX[prev[0]]
      rconIndex++
    } else if (numKey > 6 && i % numKey === 4) {
      // AES-256 extra SubWord
      t[0] = SBOX[prev[0]]
      t[1] = SBOX[prev[1]]
      t[2] = SBOX[prev[2]]
      t[3] = SBOX[prev[3]]
    }

    for (let j = 0; j < 4; j++) {
      w[i * 4 + j] = w[(i - numKey) * 4 + j] ^ t[j]
    }
  }

  const roundKeys: Uint8Array[] = []
  for (let r = 0; r <= numRounds; r++) {
    roundKeys.push(w.slice(r * 16, (r + 1) * 16))
  }
  return roundKeys
}

// ── State helpers ─────────────────────────────────────────────────────────────
export function bytesToState(bytes: Uint8Array): number[][] {
  const s: number[][] = Array.from({ length: 4 }, () => new Array(4).fill(0))
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      s[row][col] = bytes[col * 4 + row]
    }
  }
  return s
}

export function stateToBytes(state: number[][]): Uint8Array {
  const out = new Uint8Array(16)
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] = state[row][col]
    }
  }
  return out
}

export function cloneState(s: number[][]): number[][] {
  return s.map(row => [...row])
}

// ── AES Round Operations ──────────────────────────────────────────────────────
export function addRoundKey(state: number[][], roundKey: Uint8Array): number[][] {
  const rk = bytesToState(roundKey)
  return state.map((row, r) => row.map((v, c) => v ^ rk[r][c]))
}

export function subBytes(state: number[][]): number[][] {
  return state.map(row => row.map(v => SBOX[v]))
}

export function invSubBytes(state: number[][]): number[][] {
  return state.map(row => row.map(v => INV_SBOX[v]))
}

export function shiftRows(state: number[][]): number[][] {
  return [
    state[0],
    [...state[1].slice(1), ...state[1].slice(0, 1)],
    [...state[2].slice(2), ...state[2].slice(0, 2)],
    [...state[3].slice(3), ...state[3].slice(0, 3)],
  ]
}

export function invShiftRows(state: number[][]): number[][] {
  return [
    state[0],
    [...state[1].slice(-1), ...state[1].slice(0, -1)],
    [...state[2].slice(-2), ...state[2].slice(0, -2)],
    [...state[3].slice(-3), ...state[3].slice(0, -3)],
  ]
}

export function mixColumns(state: number[][]): number[][] {
  const out = cloneState(state)
  for (let c = 0; c < 4; c++) {
    const s0 = state[0][c], s1 = state[1][c], s2 = state[2][c], s3 = state[3][c]
    out[0][c] = mul2(s0) ^ mul3(s1) ^ s2 ^ s3
    out[1][c] = s0 ^ mul2(s1) ^ mul3(s2) ^ s3
    out[2][c] = s0 ^ s1 ^ mul2(s2) ^ mul3(s3)
    out[3][c] = mul3(s0) ^ s1 ^ s2 ^ mul2(s3)
  }
  return out
}

export function invMixColumns(state: number[][]): number[][] {
  const out = cloneState(state)
  for (let c = 0; c < 4; c++) {
    const a0 = state[0][c], a1 = state[1][c], a2 = state[2][c], a3 = state[3][c]
    out[0][c] = gmul(a0, 0x0E) ^ gmul(a1, 0x0B) ^ gmul(a2, 0x0D) ^ gmul(a3, 0x09)
    out[1][c] = gmul(a0, 0x09) ^ gmul(a1, 0x0E) ^ gmul(a2, 0x0B) ^ gmul(a3, 0x0D)
    out[2][c] = gmul(a0, 0x0D) ^ gmul(a1, 0x09) ^ gmul(a2, 0x0E) ^ gmul(a3, 0x0B)
    out[3][c] = gmul(a0, 0x0B) ^ gmul(a1, 0x0D) ^ gmul(a2, 0x09) ^ gmul(a3, 0x0E)
  }
  return out
}

// ── Single 16-byte block encryption ──────────────────────────────────────────
export function encrypt(plaintext: Uint8Array, key: Uint8Array): Uint8Array {
  const roundKeys = keyExpansion(key)
  const numRounds = roundKeys.length - 1
  let state = bytesToState(plaintext)

  state = addRoundKey(state, roundKeys[0])

  for (let round = 1; round < numRounds; round++) {
    state = subBytes(state)
    state = shiftRows(state)
    state = mixColumns(state)
    state = addRoundKey(state, roundKeys[round])
  }

  state = subBytes(state)
  state = shiftRows(state)
  state = addRoundKey(state, roundKeys[numRounds])

  return stateToBytes(state)
}

// ── Single 16-byte block decryption ──────────────────────────────────────────
// ── Single 16-byte block decryption ──────────────────────────────────────────
// This function implements the inverse of the AES encryption process for a single 16‑byte block.
// It follows the standard NIST FIPS‑197 decryption routine:
//   1. Expand the original key into the same round keys used for encryption.
//   2. Load the ciphertext into the state matrix.
//   3. Apply the final round key (the last round key generated during encryption).
//   4. For each round (in reverse order) perform the inverse transformations:
//        – Inverse ShiftRows (reverses the row transposition)
//        – Inverse SubBytes (reverses the S‑box substitution)
//        – AddRoundKey (XORs the state with the corresponding round key)
//        – Inverse MixColumns (undoes the column mixing).  The inverse mix is omitted
//          in the final round because the encryption counterpart does not apply MixColumns
//          after the last AddRoundKey, so applying it would corrupt the output.
//   5. After processing all rounds, perform the initial inverse operations and the first
//      AddRoundKey to recover the original plaintext state.
//   6. Convert the final state matrix back to a Uint8Array.
// The function does not perform padding handling; that is managed by higher‑level helpers.
export function decrypt(ciphertext: Uint8Array, key: Uint8Array): Uint8Array {
  const roundKeys = keyExpansion(key)
  const numRounds = roundKeys.length - 1
  let state = bytesToState(ciphertext)

  state = addRoundKey(state, roundKeys[numRounds])

  for (let round = numRounds - 1; round >= 1; round--) {
    state = invShiftRows(state)
    state = invSubBytes(state)
    state = addRoundKey(state, roundKeys[round])
    state = invMixColumns(state)
  }

  state = invShiftRows(state)
  state = invSubBytes(state)
  state = addRoundKey(state, roundKeys[0])

  return stateToBytes(state)
}

// ── Multi-block text encryption & decryption with PKCS#7 padding ─────────────
export function prepareTextToBlocks(plainText: string): Uint8Array[] {
  const textBytes = Array.from(new TextEncoder().encode(plainText))
  const paddingLen = 16 - (textBytes.length % 16)
  for (let i = 0; i < paddingLen; i++) {
    textBytes.push(paddingLen)
  }

  const blocks: Uint8Array[] = []
  for (let i = 0; i < textBytes.length; i += 16) {
    blocks.push(new Uint8Array(textBytes.slice(i, i + 16)))
  }
  return blocks
}

export function unpad(plaintext: Uint8Array): Uint8Array {
  const paddingLen = plaintext[plaintext.length - 1]
  if (paddingLen < 1 || paddingLen > 16) {
    throw new Error('Invalid PKCS#7 padding: invalid byte length')
  }
  for (let i = plaintext.length - paddingLen; i < plaintext.length; i++) {
    if (plaintext[i] !== paddingLen) {
      throw new Error('Invalid PKCS#7 padding: inconsistent padding bytes')
    }
  }
  return plaintext.slice(0, plaintext.length - paddingLen)
}

export function aesEncryptText(plainText: string, key: Uint8Array): { blocks: Uint8Array[]; hex: string } {
  const blocks = prepareTextToBlocks(plainText)
  const encryptedBlocks = blocks.map(b => encrypt(b, key))
  const total = new Uint8Array(encryptedBlocks.length * 16)
  encryptedBlocks.forEach((b, idx) => total.set(b, idx * 16))
  return { blocks: encryptedBlocks, hex: bytesToHex(total) }
}

export function aesDecryptText(cipherHexOrBytes: string | Uint8Array, key: Uint8Array): string {
  const bytes = typeof cipherHexOrBytes === 'string'
    ? hexToBytes(cipherHexOrBytes.replace(/\s+/g, ''))
    : cipherHexOrBytes

  if (bytes.length === 0 || bytes.length % 16 !== 0) {
    throw new Error('Ciphertext must be a multiple of 16 bytes')
  }

  const decrypted = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i += 16) {
    const block = bytes.slice(i, i + 16)
    decrypted.set(decrypt(block, key), i)
  }

  const unpadded = unpad(decrypted)
  return new TextDecoder().decode(unpadded)
}

// ── Step visualization engine ─────────────────────────────────────────────────
export interface CTRBlockSummary {
  blockIndex: number
  counterValue: number
  counterHex: string
  counterBlock: Uint8Array
  keystreamBlock: Uint8Array
  inputBlock: Uint8Array
  outputBlock: Uint8Array
  activeLength: number
}

export interface AESStep {
  id: string
  title: string
  explanation: string
  formula: string
  caption: string
  whatHappens: string
  whyItMatters: string
  state: Uint8Array
  prevState?: Uint8Array
  roundKey?: Uint8Array
  highlights?: number[]
  roundNum?: number
  operation?: string
  totalRounds?: number
  ctrMeta?: {
    direction: 'encrypt' | 'decrypt'
    blockIndex: number
    totalBlocks: number
    nonce: Uint8Array
    initialCounter: number
    counterValue: number
    counterBytes: Uint8Array
    counterBlock: Uint8Array
    keystreamBlock?: Uint8Array
    inputBlock?: Uint8Array
    outputBlock?: Uint8Array
    activeLength?: number
    fullInputText?: string
    fullOutputHex?: string
    fullRecoveredText?: string
    keyBits: number
    keyHex: string
    allBlocks?: CTRBlockSummary[]
  }
}

export function getSteps(plaintext: Uint8Array, key: Uint8Array): AESStep[] {
  const roundKeys = keyExpansion(key)
  const numRounds = roundKeys.length - 1
  const keyBits = key.length * 8
  const steps: AESStep[] = []
  let state = bytesToState(plaintext)

  const push = (
    id: string, title: string, explanation: string, formula: string,
    stateArr: number[][], prevStateArr?: number[][], rk?: Uint8Array, roundNum?: number,
    operation?: string, highlights?: number[]
  ) => {
    const firstDot = explanation.indexOf('.')
    const what = firstDot !== -1 ? explanation.substring(0, firstDot + 1) : explanation
    const why = firstDot !== -1 ? explanation.substring(firstDot + 1).trim() : ''

    steps.push({
      id, title, explanation, formula,
      caption: `AES-${keyBits} | ${title.toUpperCase()}`,
      whatHappens: what,
      whyItMatters: why,
      state: stateToBytes(stateArr),
      prevState: prevStateArr ? stateToBytes(prevStateArr) : undefined,
      roundKey: rk,
      roundNum,
      operation,
      highlights,
      totalRounds: numRounds,
    })
  }

  push(
    'input',
    'Plaintext Input',
    `128-bit block loaded into 4×4 state matrix. AES-${keyBits} uses ${numRounds} transformation rounds.`,
    'state[r][c] = block[c·4 + r]',
    state, state, undefined, undefined, 'input'
  )

  push(
    'key-expansion',
    `Key Expansion (${keyBits}-bit)`,
    `${keyBits}-bit cipher key expanded into ${numRounds + 1} round keys (total ${(numRounds + 1) * 16} bytes) using RCON and S-Box substitutions.`,
    'W[i] = W[i - Nk] ⊕ SubWord(RotWord(W[i - 1])) ⊕ RCON[i/Nk]',
    state, state, roundKeys[0], undefined, 'keyexpansion'
  )

  // Initial AddRoundKey (Round 0)
  const prevArk0 = cloneState(state)
  state = addRoundKey(state, roundKeys[0])
  push(
    'add-round-key-0',
    'Initial AddRoundKey',
    'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This combines the state with the round key, adding the key-dependent transformation to the encryption process.',
    'state = state ⊕ roundKey[0]',
    state, prevArk0, roundKeys[0], 0, 'addroundkey'
  )

  // Main Rounds 1 to (numRounds - 1)
  for (let round = 1; round < numRounds; round++) {
    const prevSub = cloneState(state)
    state = subBytes(state)
    push(
      `subbytes-${round}`,
      `SubBytes (Round ${round}/${numRounds})`,
      'Each byte in the state matrix is replaced with a new value using the AES S-box. The S-box performs a non-linear substitution, making the relationship between the original and substituted values more complex.',
      'state[r][c] = SBOX[state[r][c]]',
      state, prevSub, undefined, round, 'subbytes'
    )

    const prevShift = cloneState(state)
    state = shiftRows(state)
    push(
      `shiftrows-${round}`,
      `ShiftRows (Round ${round}/${numRounds})`,
      'In this step, the rows of the state matrix are shifted to the left. The first row remains unchanged, the second row shifts one position, the third row shifts two positions, and the fourth row shifts three positions. This rearranges the bytes across columns, helping spread the data throughout the state matrix.',
      'row[i] = row[i] <<< i',
      state, prevShift, undefined, round, 'shiftrows'
    )

    const prevMix = cloneState(state)
    state = mixColumns(state)
    push(
      `mixcolumns-${round}`,
      `MixColumns (Round ${round}/${numRounds})`,
      'Each column is multiplied by the fixed AES matrix. The four multiplication results are combined through individual XOR operations to produce each output byte.',
      '[02 03 01 01; 01 02 03 01; 01 01 02 03; 03 01 01 02] × col',
      state, prevMix, undefined, round, 'mixcolumns'
    )

    const prevArk = cloneState(state)
    state = addRoundKey(state, roundKeys[round])
    push(
      `addroundkey-${round}`,
      `AddRoundKey (Round ${round}/${numRounds})`,
      'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This combines the state with the round key, adding the key-dependent transformation to the encryption process.',
      `state = state ⊕ roundKey[${round}]`,
      state, prevArk, roundKeys[round], round, 'addroundkey'
    )
  }

  // Final Round (skips MixColumns)
  const prevSubFinal = cloneState(state)
  state = subBytes(state)
  push(
    `subbytes-${numRounds}`,
    `SubBytes (Round ${numRounds}/${numRounds})`,
    'Each byte in the state matrix is replaced with a new value using the AES S-box. The S-box performs a non-linear substitution, making the relationship between the original and substituted values more complex.',
    'state[r][c] = SBOX[state[r][c]]',
    state, prevSubFinal, undefined, numRounds, 'subbytes'
  )

  const prevShiftFinal = cloneState(state)
  state = shiftRows(state)
  push(
    `shiftrows-${numRounds}`,
    `ShiftRows (Round ${numRounds}/${numRounds})`,
    'In this step, the rows of the state matrix are shifted to the left. The first row remains unchanged, the second row shifts one position, the third row shifts two positions, and the fourth row shifts three positions. This rearranges the bytes across columns, helping spread the data throughout the state matrix.',
    'row[i] = row[i] <<< i',
    state, prevShiftFinal, undefined, numRounds, 'shiftrows'
  )

  const prevArkFinal = cloneState(state)
  state = addRoundKey(state, roundKeys[numRounds])
  push(
    `addroundkey-${numRounds}`,
    `AddRoundKey (Round ${numRounds}/${numRounds})`,
    'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This combines the state with the round key, adding the key-dependent transformation to the encryption process.',
    `state = state ⊕ roundKey[${numRounds}]`,
    state, prevArkFinal, roundKeys[numRounds], numRounds, 'addroundkey'
  )

  push(
    'output',
    'Ciphertext Block Output',
    'State matrix columns concatenated to produce the final 128-bit ciphertext block.',
    'ciphertext = stateToBytes(state)',
    state, state, undefined, numRounds, 'output'
  )

  return steps
}

export function getDecryptSteps(ciphertext: Uint8Array, key: Uint8Array): AESStep[] {
  const roundKeys = keyExpansion(key)
  const numRounds = roundKeys.length - 1
  const keyBits = key.length * 8
  const steps: AESStep[] = []
  let state = bytesToState(ciphertext)

  const push = (
    id: string, title: string, explanation: string, formula: string,
    stateArr: number[][], prevStateArr?: number[][], rk?: Uint8Array, roundNum?: number, operation?: string
  ) => {
    const firstDot = explanation.indexOf('.')
    const what = firstDot !== -1 ? explanation.substring(0, firstDot + 1) : explanation
    const why = firstDot !== -1 ? explanation.substring(firstDot + 1).trim() : ''

    steps.push({
      id, title, explanation, formula,
      caption: `AES-${keyBits} | DECRYPT | ${title.toUpperCase()}`,
      whatHappens: what,
      whyItMatters: why,
      state: stateToBytes(stateArr),
      prevState: prevStateArr ? stateToBytes(prevStateArr) : undefined,
      roundKey: rk,
      roundNum,
      operation,
      totalRounds: numRounds,
    })
  }

  push(
    'decrypt-input',
    'Ciphertext Input',
    '128-bit ciphertext block loaded into state matrix.',
    'state = bytesToState(ciphertext)',
    state, state
  )

  // Initial AddRoundKey using the final encryption round key
  const prevArkInit = cloneState(state)
  state = addRoundKey(state, roundKeys[numRounds])
  push(
    `decrypt-ark-${numRounds}`,
    `AddRoundKey (Round ${numRounds})`,
    'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This reverses the key addition performed during encryption when the matching round key is used.',
    `state = state ⊕ roundKey[${numRounds}]`,
    state, prevArkInit, roundKeys[numRounds], numRounds, 'addroundkey'
  )

  // Main Rounds
  for (let round = numRounds - 1; round >= 1; round--) {
    const prevIsr = cloneState(state)
    state = invShiftRows(state)
    push(
      `decrypt-isr-${round}`,
      `InvShiftRows (Round ${round})`,
      'In this step, the rows of the state matrix are shifted to the right. The first row remains unchanged, the second row shifts one position, the third row shifts two positions, and the fourth row shifts three positions. This reverses the row shifts performed during encryption.',
      'row[i] = row[i] >>> i',
      state, prevIsr, undefined, round, 'invshiftrows'
    )

    const prevIsb = cloneState(state)
    state = invSubBytes(state)
    push(
      `decrypt-isb-${round}`,
      `InvSubBytes (Round ${round})`,
      'Each byte in the state matrix is replaced using the inverse AES S-box. This reverses the substitution performed during encryption and restores the original byte values.',
      'state[r][c] = INV_SBOX[state[r][c]]',
      state, prevIsb, undefined, round, 'invsubbytes'
    )

    const prevArk = cloneState(state)
    state = addRoundKey(state, roundKeys[round])
    push(
      `decrypt-ark-${round}`,
      `AddRoundKey (Round ${round})`,
      'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This reverses the key addition performed during encryption when the matching round key is used.',
      `state = state ⊕ roundKey[${round}]`,
      state, prevArk, roundKeys[round], round, 'addroundkey'
    )

    const prevImc = cloneState(state)
    state = invMixColumns(state)
    push(
      `decrypt-imc-${round}`,
      `InvMixColumns (Round ${round})`,
      'Each column is multiplied by the inverse AES matrix. The multiplication results are combined through individual XOR operations to recover the original column.',
      '[0E 0B 0D 09; 09 0E 0B 0D; 0D 09 0E 0B; 0B 0D 09 0E] × col',
      state, prevImc, undefined, round, 'invmixcolumns'
    )
  }

  // Final Round (skips Inverse MixColumns)
  const prevIsrFinal = cloneState(state)
  state = invShiftRows(state)
  push(
    'decrypt-isr-0',
    'InvShiftRows (Final)',
    'In this step, the rows of the state matrix are shifted to the right. The first row remains unchanged, the second row shifts one position, the third row shifts two positions, and the fourth row shifts three positions. This reverses the row shifts performed during encryption.',
    'row[i] = row[i] >>> i',
    state, prevIsrFinal, undefined, 0, 'invshiftrows'
  )

  const prevIsbFinal = cloneState(state)
  state = invSubBytes(state)
  push(
    'decrypt-isb-0',
    'InvSubBytes (Final)',
    'Each byte in the state matrix is replaced using the inverse AES S-box. This reverses the substitution performed during encryption and restores the original byte values.',
    'state[r][c] = INV_SBOX[state[r][c]]',
    state, prevIsbFinal, undefined, 0, 'invsubbytes'
  )

  const prevArkFinal = cloneState(state)
  state = addRoundKey(state, roundKeys[0])
  push(
    'decrypt-ark-0',
    'AddRoundKey (Initial Key)',
    'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This reverses the key addition performed during encryption when the matching round key is used.',
    'state = state ⊕ roundKey[0]',
    state, prevArkFinal, roundKeys[0], 0, 'addroundkey'
  )

  push(
    'decrypt-output',
    'Plaintext Block Output',
    'Decrypted state matrix recovered to original 128-bit plaintext block.',
    'plaintext = stateToBytes(state)',
    state, state, undefined, 0, 'output'
  )

  return steps
}

// ── Key & Byte Utilities ──────────────────────────────────────────────────────
export function generateKey(keyBits: 128 | 192 | 256): Uint8Array {
  const bytes = new Uint8Array(keyBits / 8)
  window.crypto.getRandomValues(bytes)
  return bytes
}

export function generateKey128(): Uint8Array {
  return generateKey(128)
}

export function hexToBytes(hex: string): Uint8Array {
  const cleanHex = hex.replace(/[^0-9a-fA-F]/g, '')
  const bytes = new Uint8Array(Math.floor(cleanHex.length / 2))
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleanHex.substring(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
}

// ── AES-CTR Mode (12-byte Nonce + 4-byte Big-Endian Counter) ─────────────────
export function counterToBytesBE(counter: number): Uint8Array {
  const c = counter >>> 0
  return new Uint8Array([
    (c >>> 24) & 0xff,
    (c >>> 16) & 0xff,
    (c >>> 8) & 0xff,
    c & 0xff,
  ])
}

export function constructCounterBlock(nonce: Uint8Array, counter: number): Uint8Array {
  if (nonce.length !== 12) {
    throw new Error('AES-CTR nonce must be exactly 12 bytes (24 hex characters)')
  }
  const block = new Uint8Array(16)
  block.set(nonce, 0)
  block.set(counterToBytesBE(counter), 12)
  return block
}

export function generateNonce(): Uint8Array {
  const bytes = new Uint8Array(12)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}

export function aesCtrCryptBytes(
  input: Uint8Array,
  key: Uint8Array,
  nonce: Uint8Array,
  initialCounter = 0
): { bytes: Uint8Array; blocks: CTRBlockSummary[] } {
  if (![16, 24, 32].includes(key.length)) {
    throw new Error('Key must be 16, 24, or 32 bytes (AES-128/192/256)')
  }
  if (nonce.length !== 12) {
    throw new Error('Nonce must be exactly 12 bytes (24 hex characters)')
  }
  if (input.length === 0) {
    throw new Error('Input must not be empty')
  }

  const output = new Uint8Array(input.length)
  const blocks: CTRBlockSummary[] = []
  const totalBlocks = Math.ceil(input.length / 16)

  for (let b = 0; b < totalBlocks; b++) {
    const start = b * 16
    const end = Math.min(input.length, start + 16)
    const inputBlock = input.slice(start, end)
    const activeLength = inputBlock.length
    const counterValue = (initialCounter + b) >>> 0
    const counterBytes = counterToBytesBE(counterValue)
    const counterBlock = constructCounterBlock(nonce, counterValue)
    const keystreamBlock = encrypt(counterBlock, key)
    const outputBlock = new Uint8Array(activeLength)

    for (let i = 0; i < activeLength; i++) {
      outputBlock[i] = inputBlock[i] ^ keystreamBlock[i]
      output[start + i] = outputBlock[i]
    }

    blocks.push({
      blockIndex: b,
      counterValue,
      counterHex: bytesToHex(counterBytes),
      counterBlock,
      keystreamBlock,
      inputBlock,
      outputBlock,
      activeLength,
    })
  }

  return { bytes: output, blocks }
}

export function aesCtrEncryptText(
  plainText: string,
  key: Uint8Array,
  nonce: Uint8Array,
  initialCounter = 0
): { bytes: Uint8Array; hex: string; blocks: CTRBlockSummary[] } {
  const plainBytes = new TextEncoder().encode(plainText)
  if (plainBytes.length === 0) {
    throw new Error('Plaintext must not be empty')
  }
  const { bytes, blocks } = aesCtrCryptBytes(plainBytes, key, nonce, initialCounter)
  return { bytes, hex: bytesToHex(bytes), blocks }
}

export function aesCtrDecryptText(
  cipherHexOrBytes: string | Uint8Array,
  key: Uint8Array,
  nonce: Uint8Array,
  initialCounter = 0
): { text: string; bytes: Uint8Array; blocks: CTRBlockSummary[] } {
  const cleanBytes =
    typeof cipherHexOrBytes === 'string'
      ? hexToBytes(cipherHexOrBytes.replace(/\s+/g, ''))
      : cipherHexOrBytes

  if (cleanBytes.length === 0) {
    throw new Error('Ciphertext must contain at least 1 byte (2 hex characters)')
  }

  const { bytes, blocks } = aesCtrCryptBytes(cleanBytes, key, nonce, initialCounter)
  return { text: new TextDecoder().decode(bytes), bytes, blocks }
}

export function getCTRSteps(
  input: string | Uint8Array,
  key: Uint8Array,
  nonce: Uint8Array,
  direction: 'encrypt' | 'decrypt' = 'encrypt',
  initialCounter = 0
): AESStep[] {
  if (![16, 24, 32].includes(key.length)) {
    throw new Error('Key must be 16, 24, or 32 bytes (AES-128/192/256)')
  }
  if (nonce.length !== 12) {
    throw new Error('Nonce must be exactly 12 bytes (24 hex characters)')
  }

  const inputBytes =
    direction === 'encrypt'
      ? typeof input === 'string'
        ? new TextEncoder().encode(input)
        : input
      : typeof input === 'string'
        ? hexToBytes(input.replace(/\s+/g, ''))
        : input

  if (inputBytes.length === 0) {
    throw new Error(direction === 'encrypt' ? 'Plaintext must not be empty' : 'Ciphertext must not be empty')
  }

  const roundKeys = keyExpansion(key)
  const numRounds = roundKeys.length - 1
  const keyBits = key.length * 8
  const keyHex = bytesToHex(key)
  const totalBlocks = Math.ceil(inputBytes.length / 16)
  const steps: AESStep[] = []
  const allBlocks: CTRBlockSummary[] = []
  const fullOutputBytes = new Uint8Array(inputBytes.length)

  const makeStep = (
    id: string,
    title: string,
    explanation: string,
    formula: string,
    caption: string,
    stateArr: number[][],
    prevStateArr: number[][] | undefined,
    rk: Uint8Array | undefined,
    roundNum: number | undefined,
    operation: string,
    ctrMeta: AESStep['ctrMeta']
  ): AESStep => {
    const firstDot = explanation.indexOf('.')
    const what = firstDot !== -1 ? explanation.substring(0, firstDot + 1) : explanation
    const why = firstDot !== -1 ? explanation.substring(firstDot + 1).trim() : ''
    return {
      id,
      title,
      explanation,
      formula,
      caption,
      whatHappens: what,
      whyItMatters: why,
      state: stateToBytes(stateArr),
      prevState: prevStateArr ? stateToBytes(prevStateArr) : undefined,
      roundKey: rk,
      roundNum,
      operation,
      totalRounds: numRounds,
      ctrMeta,
    }
  }

  const initCounterBytes = counterToBytesBE(initialCounter)
  const initCounterBlock = constructCounterBlock(nonce, initialCounter)

  // Step 1: CTR Input & Nonce/Counter Overview
  steps.push(
    makeStep(
      'ctr-input',
      `CTR Mode Input (${direction === 'encrypt' ? 'Encryption' : 'Decryption'})`,
      direction === 'encrypt'
        ? 'Counter mode converts AES from a block cipher into a stream cipher using a 12-byte nonce and an incrementing counter. Never reuse the same nonce with the same key, because repeating a counter block would reuse the identical keystream.'
        : 'Counter mode decryption uses the exact same AES encryption key, 12-byte nonce, and initial counter value to regenerate the identical keystream. No block padding or inverse AES transformations are used.',
      'CounterBlock[i] = Nonce (12 B) || (Counter₀ + i) (4 B)',
      `AES-${keyBits} CTR | ${direction.toUpperCase()} | INPUT & NONCE SETUP`,
      bytesToState(initCounterBlock),
      bytesToState(initCounterBlock),
      undefined,
      undefined,
      'ctr-input',
      {
        direction,
        blockIndex: 0,
        totalBlocks,
        nonce,
        initialCounter: initialCounter >>> 0,
        counterValue: initialCounter >>> 0,
        counterBytes: initCounterBytes,
        counterBlock: initCounterBlock,
        inputBlock: inputBytes,
        activeLength: inputBytes.length,
        fullInputText: direction === 'encrypt' && typeof input === 'string' ? input : undefined,
        keyBits,
        keyHex,
      }
    )
  )

  for (let blockIdx = 0; blockIdx < totalBlocks; blockIdx++) {
    const start = blockIdx * 16
    const end = Math.min(inputBytes.length, start + 16)
    const inputChunk = inputBytes.slice(start, end)
    const activeLength = inputChunk.length
    const counterValue = (initialCounter + blockIdx) >>> 0
    const counterBytes = counterToBytesBE(counterValue)
    const counterBlock = constructCounterBlock(nonce, counterValue)
    let state = bytesToState(counterBlock)

    const baseMeta: NonNullable<AESStep['ctrMeta']> = {
      direction,
      blockIndex: blockIdx,
      totalBlocks,
      nonce,
      initialCounter: initialCounter >>> 0,
      counterValue,
      counterBytes,
      counterBlock,
      inputBlock: inputChunk,
      activeLength,
      keyBits,
      keyHex,
    }

    const blockTag = `AES-${keyBits} CTR | BLOCK ${blockIdx + 1}/${totalBlocks}`

    // Step 2: Counter Block Construction
    steps.push(
      makeStep(
        `ctr-counter-block-${blockIdx}`,
        `Counter Block Construction (Block ${blockIdx + 1}/${totalBlocks})`,
        blockIdx === 0
          ? 'The 12-byte nonce and 4-byte big-endian counter are concatenated into a 16-byte counter block. This counter block serves as the input state matrix to standard AES encryption.'
          : 'For the next block, the counter value increments by one while keeping the 12-byte nonce unchanged. This guarantees a fresh, unique 16-byte counter block for AES encryption.',
        `CounterBlock[${blockIdx}] = Nonce || 0x${bytesToHex(counterBytes).toUpperCase()}`,
        `${blockTag} | COUNTER BLOCK`,
        state,
        state,
        undefined,
        undefined,
        'ctr-counter-block',
        baseMeta
      )
    )

    // Key Expansion (shown once before Block 0's AES encryption rounds)
    if (blockIdx === 0) {
      steps.push(
        makeStep(
          'ctr-key-expansion',
          `Key Expansion (${keyBits}-bit)`,
          `${keyBits}-bit cipher key expanded into ${numRounds + 1} round keys (total ${(numRounds + 1) * 16} bytes) using RCON and S-Box substitutions.`,
          'W[i] = W[i - Nk] ⊕ SubWord(RotWord(W[i - 1])) ⊕ RCON[i/Nk]',
          `${blockTag} | KEY EXPANSION (${keyBits}-BIT)`,
          state,
          state,
          roundKeys[0],
          undefined,
          'keyexpansion',
          baseMeta
        )
      )
    }

    // Step 3: Shared AES Block Encryption Process (Initial AddRoundKey + Rounds 1..N)
    const prevArk0 = cloneState(state)
    state = addRoundKey(state, roundKeys[0])
    steps.push(
      makeStep(
        `ctr-b${blockIdx}-add-round-key-0`,
        'Initial AddRoundKey',
        'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This combines the state with the round key, adding the key-dependent transformation to the encryption process.',
        'state = state ⊕ roundKey[0]',
        `${blockTag} | INITIAL ADDROUNDKEY`,
        state,
        prevArk0,
        roundKeys[0],
        0,
        'addroundkey',
        baseMeta
      )
    )

    for (let round = 1; round < numRounds; round++) {
      const prevSub = cloneState(state)
      state = subBytes(state)
      steps.push(
        makeStep(
          `ctr-b${blockIdx}-subbytes-${round}`,
          `SubBytes (Round ${round}/${numRounds})`,
          'Each byte in the state matrix is replaced with a new value using the AES S-box. The S-box performs a non-linear substitution, making the relationship between the original and substituted values more complex.',
          'state[r][c] = SBOX[state[r][c]]',
          `${blockTag} | SUBBYTES (ROUND ${round}/${numRounds})`,
          state,
          prevSub,
          undefined,
          round,
          'subbytes',
          baseMeta
        )
      )

      const prevShift = cloneState(state)
      state = shiftRows(state)
      steps.push(
        makeStep(
          `ctr-b${blockIdx}-shiftrows-${round}`,
          `ShiftRows (Round ${round}/${numRounds})`,
          'In this step, the rows of the state matrix are shifted to the left. The first row remains unchanged, the second row shifts one position, the third row shifts two positions, and the fourth row shifts three positions. This rearranges the bytes across columns, helping spread the data throughout the state matrix.',
          'row[i] = row[i] <<< i',
          `${blockTag} | SHIFTROWS (ROUND ${round}/${numRounds})`,
          state,
          prevShift,
          undefined,
          round,
          'shiftrows',
          baseMeta
        )
      )

      const prevMix = cloneState(state)
      state = mixColumns(state)
      steps.push(
        makeStep(
          `ctr-b${blockIdx}-mixcolumns-${round}`,
          `MixColumns (Round ${round}/${numRounds})`,
          'Each column is multiplied by the fixed AES matrix. The four multiplication results are combined through individual XOR operations to produce each output byte.',
          '[02 03 01 01; 01 02 03 01; 01 01 02 03; 03 01 01 02] × col',
          `${blockTag} | MIXCOLUMNS (ROUND ${round}/${numRounds})`,
          state,
          prevMix,
          undefined,
          round,
          'mixcolumns',
          baseMeta
        )
      )

      const prevArk = cloneState(state)
      state = addRoundKey(state, roundKeys[round])
      steps.push(
        makeStep(
          `ctr-b${blockIdx}-addroundkey-${round}`,
          `AddRoundKey (Round ${round}/${numRounds})`,
          'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This combines the state with the round key, adding the key-dependent transformation to the encryption process.',
          `state = state ⊕ roundKey[${round}]`,
          `${blockTag} | ADDROUNDKEY (ROUND ${round}/${numRounds})`,
          state,
          prevArk,
          roundKeys[round],
          round,
          'addroundkey',
          baseMeta
        )
      )
    }

    // Final AES Round (no MixColumns)
    const prevSubFinal = cloneState(state)
    state = subBytes(state)
    steps.push(
      makeStep(
        `ctr-b${blockIdx}-subbytes-${numRounds}`,
        `SubBytes (Round ${numRounds}/${numRounds})`,
        'Each byte in the state matrix is replaced with a new value using the AES S-box. The S-box performs a non-linear substitution, making the relationship between the original and substituted values more complex.',
        'state[r][c] = SBOX[state[r][c]]',
        `${blockTag} | SUBBYTES (ROUND ${numRounds}/${numRounds})`,
        state,
        prevSubFinal,
        undefined,
        numRounds,
        'subbytes',
        baseMeta
      )
    )

    const prevShiftFinal = cloneState(state)
    state = shiftRows(state)
    steps.push(
      makeStep(
        `ctr-b${blockIdx}-shiftrows-${numRounds}`,
        `ShiftRows (Round ${numRounds}/${numRounds})`,
        'In this step, the rows of the state matrix are shifted to the left. The first row remains unchanged, the second row shifts one position, the third row shifts two positions, and the fourth row shifts three positions. This rearranges the bytes across columns, helping spread the data throughout the state matrix.',
        'row[i] = row[i] <<< i',
        `${blockTag} | SHIFTROWS (ROUND ${numRounds}/${numRounds})`,
        state,
        prevShiftFinal,
        undefined,
        numRounds,
        'shiftrows',
        baseMeta
      )
    )

    const prevArkFinal = cloneState(state)
    state = addRoundKey(state, roundKeys[numRounds])
    steps.push(
      makeStep(
        `ctr-b${blockIdx}-addroundkey-${numRounds}`,
        `AddRoundKey (Round ${numRounds}/${numRounds})`,
        'Each byte in the state matrix is XORed with its corresponding byte in the current round key. This combines the state with the round key, adding the key-dependent transformation to the encryption process.',
        `state = state ⊕ roundKey[${numRounds}]`,
        `${blockTag} | ADDROUNDKEY (ROUND ${numRounds}/${numRounds})`,
        state,
        prevArkFinal,
        roundKeys[numRounds],
        numRounds,
        'addroundkey',
        baseMeta
      )
    )

    // Keystream Block = AES(CounterBlock, Key)
    const keystreamBlock = stateToBytes(state)
    const outputChunk = new Uint8Array(activeLength)
    for (let i = 0; i < activeLength; i++) {
      outputChunk[i] = inputChunk[i] ^ keystreamBlock[i]
      fullOutputBytes[start + i] = outputChunk[i]
    }

    allBlocks.push({
      blockIndex: blockIdx,
      counterValue,
      counterHex: bytesToHex(counterBytes),
      counterBlock,
      keystreamBlock,
      inputBlock: inputChunk,
      outputBlock: outputChunk,
      activeLength,
    })

    // Step 4: Keystream Generation
    steps.push(
      makeStep(
        `ctr-keystream-${blockIdx}`,
        `Keystream Generation (Block ${blockIdx + 1}/${totalBlocks})`,
        direction === 'encrypt'
          ? 'AES encryption of the counter block produces a 16-byte pseudorandom keystream. This keystream is kept completely secret and will be exclusive ORed with the plaintext bytes.'
          : 'Encrypting the identical counter block with AES regenerates the exact same 16-byte keystream. Notice that CTR decryption never runs inverse S-box, inverse ShiftRows, or inverse MixColumns.',
        `Keystream = AES-${keyBits}(Nonce || 0x${bytesToHex(counterBytes).toUpperCase()})`,
        `${blockTag} | KEYSTREAM GENERATION`,
        state,
        state,
        undefined,
        numRounds,
        'ctr-keystream',
        {
          ...baseMeta,
          keystreamBlock,
        }
      )
    )

    // Step 5: Stream XOR Operation
    const isPartial = activeLength < 16
    steps.push(
      makeStep(
        `ctr-xor-${blockIdx}`,
        `XOR Stream Operation (Block ${blockIdx + 1}/${totalBlocks}${isPartial ? ` • ${activeLength} B Partial` : ''})`,
        direction === 'encrypt'
          ? isPartial
            ? `Each byte of the ${activeLength}-byte final plaintext block is exclusive ORed with its matching keystream byte. Because CTR acts as a stream cipher, unused keystream bytes are simply ignored and no padding is needed.`
            : 'Each plaintext byte is exclusive ORed with the corresponding byte of the generated keystream to produce the ciphertext block.'
          : isPartial
            ? `Each byte of the ${activeLength}-byte final ciphertext block is exclusive ORed with its matching keystream byte to recover the original plaintext. Unused keystream bytes are ignored with no unpadding required.`
            : 'Each ciphertext byte is exclusive ORed with the identical keystream byte to cancel the mask and recover the original plaintext block.',
        direction === 'encrypt'
          ? 'Ciphertext[i] = Plaintext[i] ⊕ Keystream[i]'
          : 'Plaintext[i] = Ciphertext[i] ⊕ Keystream[i]',
        `${blockTag} | ${direction === 'encrypt' ? 'PLAINTEXT ⊕ KEYSTREAM' : 'CIPHERTEXT ⊕ KEYSTREAM'}`,
        bytesToState(outputChunk.length === 16 ? outputChunk : (() => {
          const p = new Uint8Array(16)
          p.set(outputChunk)
          return p
        })()),
        bytesToState(inputChunk.length === 16 ? inputChunk : (() => {
          const p = new Uint8Array(16)
          p.set(inputChunk)
          return p
        })()),
        keystreamBlock,
        undefined,
        'ctr-xor',
        {
          ...baseMeta,
          keystreamBlock,
          outputBlock: outputChunk,
        }
      )
    )
  }

  // Step 7: Final Output
  const finalOutputHex = bytesToHex(fullOutputBytes)
  const finalRecoveredText = direction === 'decrypt' ? new TextDecoder().decode(fullOutputBytes) : undefined
  const lastBlock = allBlocks[allBlocks.length - 1]

  steps.push(
    makeStep(
      'ctr-output',
      direction === 'encrypt' ? 'Final AES-CTR Ciphertext Output' : 'Recovered AES-CTR Plaintext Output',
      direction === 'encrypt'
        ? 'All blocks have been masked with their counter-derived keystreams and combined into the final ciphertext. Decryption requires the same key, 12-byte nonce, and initial counter sequence.'
        : 'All ciphertext blocks have been exclusive ORed with their regenerated keystreams to recover the exact original plaintext without any padding removal.',
      direction === 'encrypt'
        ? 'Ciphertext = Plaintext ⊕ AES(Nonce || Counter)'
        : 'Plaintext = Ciphertext ⊕ AES(Nonce || Counter)',
      `AES-${keyBits} CTR | ${direction.toUpperCase()} COMPLETE`,
      bytesToState(lastBlock.keystreamBlock),
      bytesToState(lastBlock.counterBlock),
      undefined,
      numRounds,
      'ctr-output',
      {
        direction,
        blockIndex: totalBlocks - 1,
        totalBlocks,
        nonce,
        initialCounter: initialCounter >>> 0,
        counterValue: lastBlock.counterValue,
        counterBytes: counterToBytesBE(lastBlock.counterValue),
        counterBlock: lastBlock.counterBlock,
        keystreamBlock: lastBlock.keystreamBlock,
        inputBlock: inputBytes,
        outputBlock: fullOutputBytes,
        activeLength: fullOutputBytes.length,
        fullInputText: direction === 'encrypt' && typeof input === 'string' ? input : undefined,
        fullOutputHex: finalOutputHex,
        fullRecoveredText: finalRecoveredText,
        keyBits,
        keyHex,
        allBlocks,
      }
    )
  )

  return steps
}

export { SBOX, INV_SBOX, RCON }
