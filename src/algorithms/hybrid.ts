/**
 * CRYPTEX — Full Hybrid Cryptographic Integration
 * Browser-compatible TypeScript/JavaScript reproduction of the Python workflow:
 *   - AES-256-CTR (32-byte key, 12-byte nonce, 4-byte big-endian counter starting at 0)
 *   - RSA-2048 OAEP with SHA-256 and MGF1-SHA256 (empty label b"")
 *   - SHA-256 file integrity digest (64-char lowercase ASCII hex)
 *   - Binary ENC1 file envelope compatible with full_integration.py
 */

import {
  aesCtrCryptBytes,
  bytesToHex,
  constructCounterBlock,
  encrypt as aesEncryptBlock,
  getCTRSteps,
  hexToBytes,
  type AESStep,
} from '@/algorithms/aes'
import {
  getStepsFromBytes as sha256GetStepsFromBytes,
  hash as sha256HashBytes,
  type SHA256Step,
} from '@/algorithms/sha256'

export const ENC_MAGIC = new Uint8Array([0x45, 0x4e, 0x43, 0x31]) // "ENC1"
export const ENC_MAGIC_STR = 'ENC1'
export const NONCE_LENGTH = 12
export const HASH_LENGTH = 64
export const SESSION_KEY_LENGTH = 32
export const RSA_MODULUS_BITS = 2048

export interface HybridRSAPublicKey {
  e: bigint
  n: bigint
  keyLengthBytes: number
  bitLength: number
  fingerprint: string
  nHexPreview: string
}

export interface HybridRSAPrivateKey {
  d: bigint
  n: bigint
  p?: bigint
  q?: bigint
  dp?: bigint
  dq?: bigint
  qi?: bigint
}

export interface HybridRSAKeyPair {
  publicKey: HybridRSAPublicKey
  privateKey: HybridRSAPrivateKey
  jwkPublic?: JsonWebKey
  jwkPrivate?: JsonWebKey
}

export interface OAEPEncodeTrace {
  mode: 'encrypt' | 'decrypt'
  keySizeBytes: number
  hLen: number
  labelHex: string
  lHashHex: string
  lHashPrimeHex?: string
  labelMatch?: boolean
  psLength: number
  separatorByte: string
  separatorIndex?: number
  separatorValid?: boolean
  psAllZero?: boolean
  dbHex: string
  seedHex: string
  dbMaskHex: string
  maskedDbHex: string
  seedMaskHex: string
  maskedSeedHex: string
  encodedMessageHex: string
  encodedIntPreview: string
  ciphertextHex: string
  sessionKeyHex: string
}

export interface ENC1Header {
  magic: string
  magicHex: string
  keyLength: number
  keyLengthBytesHex: string
  encryptedSessionKey: Uint8Array
  encryptedSessionKeyHex: string
  nonce: Uint8Array
  nonceHex: string
  fileHash: string
  ciphertext: Uint8Array
  headerByteLength: number
  totalByteLength: number
}

export interface HybridEncryptResult {
  encryptedFileBytes: Uint8Array
  header: ENC1Header
  sessionKey: Uint8Array
  nonce: Uint8Array
  fileHash: string
  ciphertext: Uint8Array
  oaepTrace: OAEPEncodeTrace
  aesBlocksCount: number
  aesSampleSteps: AESStep[]
  shaSteps: SHA256Step[]
}

export interface HybridDecryptResult {
  recoveredBytes: Uint8Array
  header: ENC1Header
  recoveredSessionKey: Uint8Array
  oaepTrace: OAEPEncodeTrace
  calculatedHash: string
  storedHash: string
  integrityValid: boolean
  aesBlocksCount: number
  aesSampleSteps: AESStep[]
}

// ── Byte / BigInt / Base64Url helpers ─────────────────────────────────────────
export function bytesToBigInt(bytes: Uint8Array): bigint {
  let result = 0n
  for (let i = 0; i < bytes.length; i++) {
    result = (result << 8n) | BigInt(bytes[i])
  }
  return result
}

export function bigIntToBytes(value: bigint, length: number): Uint8Array {
  if (value < 0n) throw new Error('Cannot convert negative BigInt to unsigned bytes')
  const out = new Uint8Array(length)
  let v = value
  for (let i = length - 1; i >= 0; i--) {
    out[i] = Number(v & 0xffn)
    v >>= 8n
  }
  if (v > 0n) {
    throw new Error(`Integer exceeds ${length}-byte representation`)
  }
  return out
}

export function bitLength(n: bigint): number {
  return n === 0n ? 0 : n.toString(2).length
}

export function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4)
  const bin = atob(padded)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export function sha256HexBytes(data: Uint8Array): string {
  return bytesToHex(sha256HashBytes(data))
}

export async function sha256BytesFast(data: Uint8Array): Promise<Uint8Array> {
  if (data.length > 262144 && globalThis.crypto?.subtle) {
    const copy = new Uint8Array(data.length)
    copy.set(data)
    const buf = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer)
    return new Uint8Array(buf)
  }
  return sha256HashBytes(data)
}

export async function sha256HexFast(data: Uint8Array): Promise<string> {
  return bytesToHex(await sha256BytesFast(data))
}

export function randomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length)
  globalThis.crypto.getRandomValues(buf)
  return buf
}

// ── Iterative modular exponentiation + CRT decryption ─────────────────────────
export function modPowFast(base: bigint, exp: bigint, mod: bigint): bigint {
  if (mod === 1n) return 0n
  let result = 1n
  let b = ((base % mod) + mod) % mod
  let e = exp
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod
    b = (b * b) % mod
    e >>= 1n
  }
  return result
}

export function rsaRawEncryptInt(messageInt: bigint, publicKey: Pick<HybridRSAPublicKey, 'e' | 'n'>): bigint {
  if (messageInt < 0n || messageInt >= publicKey.n) {
    throw new Error('Message must be an integer between 0 and n - 1')
  }
  return modPowFast(messageInt, publicKey.e, publicKey.n)
}

export function rsaRawDecryptInt(ciphertextInt: bigint, privateKey: HybridRSAPrivateKey): bigint {
  if (ciphertextInt < 0n || ciphertextInt >= privateKey.n) {
    throw new Error('Ciphertext integer out of range')
  }
  const { d, n, p, q, dp, dq, qi } = privateKey
  if (p && q && dp && dq && qi) {
    const m1 = modPowFast(ciphertextInt % p, dp, p)
    const m2 = modPowFast(ciphertextInt % q, dq, q)
    const diff = ((m1 - m2) % p + p) % p
    const h = (qi * diff) % p
    return m2 + h * q
  }
  return modPowFast(ciphertextInt, d, n)
}

// ── MGF1 with SHA-256 (RFC 8017 / mgf1.py) ────────────────────────────────────
export function mgf1Sha256(seed: Uint8Array, maskLen: number): Uint8Array {
  const out = new Uint8Array(maskLen)
  let offset = 0
  let counter = 0
  const input = new Uint8Array(seed.length + 4)
  input.set(seed, 0)

  while (offset < maskLen) {
    input[seed.length] = (counter >>> 24) & 0xff
    input[seed.length + 1] = (counter >>> 16) & 0xff
    input[seed.length + 2] = (counter >>> 8) & 0xff
    input[seed.length + 3] = counter & 0xff

    const digest = sha256HashBytes(input)
    const take = Math.min(digest.length, maskLen - offset)
    out.set(digest.subarray(0, take), offset)
    offset += take
    counter++
  }

  return out
}

// ── OAEP Encode & Decode (SHA-256, MGF1-SHA256, empty label b"") ──────────────
export function oaepEncodeWithTrace(
  message: Uint8Array,
  keySizeBytes: number,
  label: Uint8Array = new Uint8Array(0),
  seedOverride?: Uint8Array
): { encodedMessage: Uint8Array; trace: Omit<OAEPEncodeTrace, 'encodedIntPreview' | 'ciphertextHex'> } {
  const hLen = 32
  const k = keySizeBytes

  if (k < 2 * hLen + 2) {
    throw new Error('RSA key is too small')
  }
  if (message.length > k - 2 * hLen - 2) {
    throw new Error('Message is too long for RSA-OAEP')
  }

  const lHash = sha256HashBytes(label)
  const psLen = k - message.length - 2 * hLen - 2
  const ps = new Uint8Array(psLen)

  const db = new Uint8Array(k - hLen - 1)
  db.set(lHash, 0)
  db.set(ps, hLen)
  db[hLen + psLen] = 0x01
  db.set(message, hLen + psLen + 1)

  const seed = seedOverride ? new Uint8Array(seedOverride) : randomBytes(hLen)
  if (seed.length !== hLen) throw new Error('OAEP seed must be 32 bytes')

  const dbMask = mgf1Sha256(seed, k - hLen - 1)
  const maskedDb = new Uint8Array(db.length)
  for (let i = 0; i < db.length; i++) maskedDb[i] = db[i] ^ dbMask[i]

  const seedMask = mgf1Sha256(maskedDb, hLen)
  const maskedSeed = new Uint8Array(hLen)
  for (let i = 0; i < hLen; i++) maskedSeed[i] = seed[i] ^ seedMask[i]

  const encodedMessage = new Uint8Array(k)
  encodedMessage[0] = 0x00
  encodedMessage.set(maskedSeed, 1)
  encodedMessage.set(maskedDb, 1 + hLen)

  return {
    encodedMessage,
    trace: {
      mode: 'encrypt',
      keySizeBytes: k,
      hLen,
      labelHex: bytesToHex(label),
      lHashHex: bytesToHex(lHash),
      psLength: psLen,
      separatorByte: '0x01',
      dbHex: bytesToHex(db),
      seedHex: bytesToHex(seed),
      dbMaskHex: bytesToHex(dbMask),
      maskedDbHex: bytesToHex(maskedDb),
      seedMaskHex: bytesToHex(seedMask),
      maskedSeedHex: bytesToHex(maskedSeed),
      encodedMessageHex: bytesToHex(encodedMessage),
      sessionKeyHex: bytesToHex(message),
    },
  }
}

export function oaepDecodeWithTrace(
  encodedMessage: Uint8Array,
  label: Uint8Array = new Uint8Array(0)
): { message: Uint8Array; trace: Omit<OAEPEncodeTrace, 'encodedIntPreview' | 'ciphertextHex'> } {
  const hLen = 32
  const k = encodedMessage.length

  if (k < 2 * hLen + 2) {
    throw new Error('Decryption failed: encoded block too short')
  }
  if (encodedMessage[0] !== 0x00) {
    throw new Error('Decryption failed: invalid OAEP leading byte')
  }

  const maskedSeed = encodedMessage.subarray(1, hLen + 1)
  const maskedDb = encodedMessage.subarray(hLen + 1)

  const seedMask = mgf1Sha256(maskedDb, hLen)
  const seed = new Uint8Array(hLen)
  for (let i = 0; i < hLen; i++) seed[i] = maskedSeed[i] ^ seedMask[i]

  const dbMask = mgf1Sha256(seed, k - hLen - 1)
  const db = new Uint8Array(maskedDb.length)
  for (let i = 0; i < maskedDb.length; i++) db[i] = maskedDb[i] ^ dbMask[i]

  const lHash = sha256HashBytes(label)
  const lHashPrime = db.subarray(0, hLen)
  const labelMatch = constantTimeEqual(lHash, lHashPrime)

  const rest = db.subarray(hLen)
  const separatorIndex = rest.indexOf(0x01)
  const separatorValid = separatorIndex !== -1
  let psAllZero = true
  if (separatorValid) {
    for (let i = 0; i < separatorIndex; i++) {
      if (rest[i] !== 0x00) {
        psAllZero = false
        break
      }
    }
  } else {
    psAllZero = false
  }

  if (!labelMatch || !separatorValid || !psAllZero) {
    throw new Error('Decryption failed: OAEP padding or label verification failed')
  }

  const message = rest.slice(separatorIndex + 1)

  return {
    message,
    trace: {
      mode: 'decrypt',
      keySizeBytes: k,
      hLen,
      labelHex: bytesToHex(label),
      lHashHex: bytesToHex(lHash),
      lHashPrimeHex: bytesToHex(lHashPrime),
      labelMatch,
      psLength: separatorIndex,
      separatorByte: '0x01',
      separatorIndex,
      separatorValid,
      psAllZero,
      dbHex: bytesToHex(db),
      seedHex: bytesToHex(seed),
      dbMaskHex: bytesToHex(dbMask),
      maskedDbHex: bytesToHex(maskedDb),
      seedMaskHex: bytesToHex(seedMask),
      maskedSeedHex: bytesToHex(maskedSeed),
      encodedMessageHex: bytesToHex(encodedMessage),
      sessionKeyHex: bytesToHex(message),
    },
  }
}

export function rsaOaepEncryptWithTrace(
  message: Uint8Array,
  publicKey: HybridRSAPublicKey,
  label: Uint8Array = new Uint8Array(0),
  seedOverride?: Uint8Array
): { ciphertextInt: bigint; ciphertextBytes: Uint8Array; trace: OAEPEncodeTrace } {
  const k = publicKey.keyLengthBytes
  const { encodedMessage, trace } = oaepEncodeWithTrace(message, k, label, seedOverride)
  const messageInt = bytesToBigInt(encodedMessage)
  const ciphertextInt = rsaRawEncryptInt(messageInt, publicKey)
  const ciphertextBytes = bigIntToBytes(ciphertextInt, k)
  const ciphertextHex = bytesToHex(ciphertextBytes)

  return {
    ciphertextInt,
    ciphertextBytes,
    trace: {
      ...trace,
      encodedIntPreview: `${trace.encodedMessageHex.slice(0, 24)}…${trace.encodedMessageHex.slice(-16)}`,
      ciphertextHex,
    },
  }
}

export function rsaOaepDecryptWithTrace(
  ciphertextInt: bigint,
  privateKey: HybridRSAPrivateKey,
  label: Uint8Array = new Uint8Array(0)
): { message: Uint8Array; trace: OAEPEncodeTrace } {
  const n = privateKey.n
  const k = Math.ceil(bitLength(n) / 8)
  if (ciphertextInt < 0n || ciphertextInt >= n) {
    throw new Error('Decryption failed: encrypted session key out of modulus range')
  }

  let decryptedInt: bigint
  try {
    decryptedInt = rsaRawDecryptInt(ciphertextInt, privateKey)
  } catch {
    throw new Error('Decryption failed: RSA modular exponentiation failed')
  }

  const encodedMessage = bigIntToBytes(decryptedInt, k)
  const { message, trace } = oaepDecodeWithTrace(encodedMessage, label)
  const ciphertextBytes = bigIntToBytes(ciphertextInt, k)

  return {
    message,
    trace: {
      ...trace,
      encodedIntPreview: `${trace.encodedMessageHex.slice(0, 24)}…${trace.encodedMessageHex.slice(-16)}`,
      ciphertextHex: bytesToHex(ciphertextBytes),
    },
  }
}

// ── 2048-bit RSA Key Pair Generation & JWK Serialization ──────────────────────
export function buildKeyPairFromJwks(
  jwkPublic: JsonWebKey,
  jwkPrivate: JsonWebKey
): HybridRSAKeyPair {
  if (!jwkPublic.n || !jwkPublic.e || !jwkPrivate.d) {
    throw new Error('Invalid RSA JWK parameters')
  }
  const nBytes = base64UrlToBytes(jwkPublic.n)
  const eBytes = base64UrlToBytes(jwkPublic.e)
  const dBytes = base64UrlToBytes(jwkPrivate.d)

  const n = bytesToBigInt(nBytes)
  const e = bytesToBigInt(eBytes)
  const d = bytesToBigInt(dBytes)

  const p = jwkPrivate.p ? bytesToBigInt(base64UrlToBytes(jwkPrivate.p)) : undefined
  const q = jwkPrivate.q ? bytesToBigInt(base64UrlToBytes(jwkPrivate.q)) : undefined
  const dp = jwkPrivate.dp ? bytesToBigInt(base64UrlToBytes(jwkPrivate.dp)) : undefined
  const dq = jwkPrivate.dq ? bytesToBigInt(base64UrlToBytes(jwkPrivate.dq)) : undefined
  const qi = jwkPrivate.qi ? bytesToBigInt(base64UrlToBytes(jwkPrivate.qi)) : undefined

  const bits = bitLength(n)
  const keyLengthBytes = Math.ceil(bits / 8)
  const nHex = bytesToHex(nBytes)
  const fingerprint = sha256HexBytes(nBytes).slice(0, 16).toUpperCase()

  return {
    publicKey: {
      e,
      n,
      keyLengthBytes,
      bitLength: bits,
      fingerprint,
      nHexPreview: `${nHex.slice(0, 24)}…${nHex.slice(-16)}`,
    },
    privateKey: { d, n, p, q, dp, dq, qi },
    jwkPublic,
    jwkPrivate,
  }
}

export function buildKeyPairFromBigInts(
  e: bigint,
  n: bigint,
  d: bigint
): HybridRSAKeyPair {
  const bits = bitLength(n)
  const keyLengthBytes = Math.ceil(bits / 8)
  const nBytes = bigIntToBytes(n, keyLengthBytes)
  const nHex = bytesToHex(nBytes)
  const fingerprint = sha256HexBytes(nBytes).slice(0, 16).toUpperCase()

  return {
    publicKey: {
      e,
      n,
      keyLengthBytes,
      bitLength: bits,
      fingerprint,
      nHexPreview: `${nHex.slice(0, 24)}…${nHex.slice(-16)}`,
    },
    privateKey: { d, n },
  }
}

export async function generateHybridRSAKeyPair(): Promise<HybridRSAKeyPair> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser context')
  }
  const keyPair = await globalThis.crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: RSA_MODULUS_BITS,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt']
  )
  const jwkPublic = await globalThis.crypto.subtle.exportKey('jwk', keyPair.publicKey)
  const jwkPrivate = await globalThis.crypto.subtle.exportKey('jwk', keyPair.privateKey)
  return buildKeyPairFromJwks(jwkPublic, jwkPrivate)
}

// ── AES-256-CTR Full-Bytes Helper (matches aes_ctr.py) ────────────────────────
export async function aesCtrCryptFullBytes(
  data: Uint8Array,
  key: Uint8Array,
  nonce: Uint8Array
): Promise<Uint8Array> {
  if (key.length !== SESSION_KEY_LENGTH) {
    throw new Error('AES session key must be 32 bytes (256 bits)')
  }
  if (nonce.length !== NONCE_LENGTH) {
    throw new Error('AES-CTR nonce must be 12 bytes')
  }
  if (data.length === 0) {
    return new Uint8Array(0)
  }

  // Hardware-accelerated path for large binary files (> 256 KB) using identical counter block:
  // CounterBlock[0] = Nonce (12 B) || 0x00000000 (4 B BE), rightmost 32 bits increment per block.
  if (data.length > 262144 && globalThis.crypto?.subtle) {
    const keyCopy = new Uint8Array(key.length)
    keyCopy.set(key)
    const cryptoKey = await globalThis.crypto.subtle.importKey(
      'raw',
      keyCopy.buffer,
      { name: 'AES-CTR' },
      false,
      ['encrypt']
    )
    const counter = constructCounterBlock(nonce, 0)
    const counterCopy = new Uint8Array(counter.length)
    counterCopy.set(counter)
    const dataCopy = new Uint8Array(data.length)
    dataCopy.set(data)
    const outBuf = await globalThis.crypto.subtle.encrypt(
      { name: 'AES-CTR', counter: counterCopy.buffer, length: 32 },
      cryptoKey,
      dataCopy.buffer
    )
    return new Uint8Array(outBuf)
  }

  // Exact pure-JS AES-CTR block loop (avoids allocating block-summary array for large payloads)
  if (data.length <= 65536) {
    return aesCtrCryptBytes(data, key, nonce, 0).bytes
  }

  const out = new Uint8Array(data.length)
  const totalBlocks = Math.ceil(data.length / 16)
  for (let b = 0; b < totalBlocks; b++) {
    const start = b * 16
    const end = Math.min(data.length, start + 16)
    const counterBlock = constructCounterBlock(nonce, b)
    const keystream = aesEncryptBlock(counterBlock, key)
    for (let i = start; i < end; i++) {
      out[i] = data[i] ^ keystream[i - start]
    }
  }
  return out
}

// ── ENC1 File Header Serialization / Parsing ──────────────────────────────────
export function assembleEnc1File(
  encryptedSessionKeyBytes: Uint8Array,
  nonce: Uint8Array,
  fileHashHex: string,
  ciphertext: Uint8Array
): { fileBytes: Uint8Array; header: ENC1Header } {
  if (nonce.length !== NONCE_LENGTH) throw new Error('Nonce must be 12 bytes')
  if (!/^[0-9a-f]{64}$/i.test(fileHashHex)) throw new Error('SHA-256 hash must be 64 hex characters')

  const keyLength = encryptedSessionKeyBytes.length
  if (keyLength <= 0 || keyLength > 65535) {
    throw new Error('Invalid RSA key length for ENC1 header')
  }

  const headerByteLength = 4 + 2 + keyLength + NONCE_LENGTH + HASH_LENGTH
  const totalByteLength = headerByteLength + ciphertext.length
  const fileBytes = new Uint8Array(totalByteLength)

  fileBytes.set(ENC_MAGIC, 0)
  fileBytes[4] = (keyLength >>> 8) & 0xff
  fileBytes[5] = keyLength & 0xff
  fileBytes.set(encryptedSessionKeyBytes, 6)
  fileBytes.set(nonce, 6 + keyLength)

  const normalizedHash = fileHashHex.toLowerCase()
  const hashBytes = new TextEncoder().encode(normalizedHash)
  fileBytes.set(hashBytes, 6 + keyLength + NONCE_LENGTH)
  fileBytes.set(ciphertext, headerByteLength)

  return {
    fileBytes,
    header: {
      magic: ENC_MAGIC_STR,
      magicHex: bytesToHex(ENC_MAGIC),
      keyLength,
      keyLengthBytesHex: bytesToHex(fileBytes.subarray(4, 6)),
      encryptedSessionKey: encryptedSessionKeyBytes,
      encryptedSessionKeyHex: bytesToHex(encryptedSessionKeyBytes),
      nonce,
      nonceHex: bytesToHex(nonce),
      fileHash: normalizedHash,
      ciphertext,
      headerByteLength,
      totalByteLength,
    },
  }
}

export function parseEnc1File(data: Uint8Array): ENC1Header {
  if (data.length === 0) {
    throw new Error('The uploaded encrypted file is empty (0 bytes)')
  }
  if (data.length < 6) {
    throw new Error('Invalid encrypted file: file is too short to contain ENC1 header')
  }
  for (let i = 0; i < 4; i++) {
    if (data[i] !== ENC_MAGIC[i]) {
      throw new Error('Invalid encrypted file: missing ENC1 magic header')
    }
  }

  const keyLength = (data[4] << 8) | data[5]
  const headerByteLength = 6 + keyLength + NONCE_LENGTH + HASH_LENGTH
  if (keyLength === 0 || data.length < headerByteLength) {
    throw new Error('Invalid or incomplete encrypted file header')
  }

  const keyStart = 6
  const encryptedSessionKey = data.slice(keyStart, keyStart + keyLength)
  const nonceStart = keyStart + keyLength
  const nonce = data.slice(nonceStart, nonceStart + NONCE_LENGTH)
  const hashStart = nonceStart + NONCE_LENGTH
  const hashBytes = data.subarray(hashStart, hashStart + HASH_LENGTH)
  const fileHash = new TextDecoder().decode(hashBytes)

  if (!/^[0-9a-f]{64}$/i.test(fileHash)) {
    throw new Error('Invalid encrypted file: corrupted SHA-256 header digest')
  }

  const ciphertext = data.slice(headerByteLength)

  return {
    magic: ENC_MAGIC_STR,
    magicHex: bytesToHex(ENC_MAGIC),
    keyLength,
    keyLengthBytesHex: bytesToHex(data.subarray(4, 6)),
    encryptedSessionKey,
    encryptedSessionKeyHex: bytesToHex(encryptedSessionKey),
    nonce,
    nonceHex: bytesToHex(nonce),
    fileHash: fileHash.toLowerCase(),
    ciphertext,
    headerByteLength,
    totalByteLength: data.length,
  }
}

// ── Complete Hybrid Encryption & Decryption Workflows ─────────────────────────
export async function hybridEncryptBytes(
  fileData: Uint8Array,
  publicKey: HybridRSAPublicKey
): Promise<HybridEncryptResult> {
  const sessionKey = randomBytes(SESSION_KEY_LENGTH)
  const nonce = randomBytes(NONCE_LENGTH)

  const ciphertext = await aesCtrCryptFullBytes(fileData, sessionKey, nonce)
  const { ciphertextBytes, trace: oaepTrace } = rsaOaepEncryptWithTrace(sessionKey, publicKey)
  const fileHash = await sha256HexFast(fileData)

  const { fileBytes, header } = assembleEnc1File(ciphertextBytes, nonce, fileHash, ciphertext)

  // Sample up to 32 bytes (2 blocks) for step-by-step AES-CTR matrix animation
  const aesSampleBytes = fileData.length > 0 ? fileData.slice(0, Math.min(fileData.length, 32)) : new Uint8Array(0)
  const aesSampleSteps =
    aesSampleBytes.length > 0 ? getCTRSteps(aesSampleBytes, sessionKey, nonce, 'encrypt', 0) : []

  // Reuse SHA-256 step generator (capped at 1 compression block for large payloads, while preserving true digest)
  const shaSteps = sha256GetStepsFromBytes(fileData, fileData.length > 128 ? { maxStepBlocks: 1 } : undefined)
  // Ensure output/oneway steps always display exact full-file digest even on >256KB files
  for (const s of shaSteps) {
    if (s.operation === 'output' || s.operation === 'oneway') {
      s.outputHex = fileHash
    }
  }

  return {
    encryptedFileBytes: fileBytes,
    header,
    sessionKey,
    nonce,
    fileHash,
    ciphertext,
    oaepTrace,
    aesBlocksCount: Math.ceil(fileData.length / 16),
    aesSampleSteps,
    shaSteps,
  }
}

export async function hybridDecryptBytes(
  encryptedFileBytes: Uint8Array,
  privateKey: HybridRSAPrivateKey
): Promise<HybridDecryptResult> {
  const header = parseEnc1File(encryptedFileBytes)

  if (header.keyLength !== Math.ceil(bitLength(privateKey.n) / 8)) {
    throw new Error(
      `RSA key mismatch: file expects ${header.keyLength * 8}-bit key, active private key is ${bitLength(privateKey.n)}-bit`
    )
  }

  const ciphertextKeyInt = bytesToBigInt(header.encryptedSessionKey)
  const { message: recoveredSessionKey, trace: oaepTrace } = rsaOaepDecryptWithTrace(
    ciphertextKeyInt,
    privateKey
  )

  if (recoveredSessionKey.length !== SESSION_KEY_LENGTH) {
    throw new Error(`Invalid recovered AES session key length (${recoveredSessionKey.length} bytes)`)
  }

  const recoveredBytes = await aesCtrCryptFullBytes(header.ciphertext, recoveredSessionKey, header.nonce)
  const calculatedHash = await sha256HexFast(recoveredBytes)
  const storedHash = header.fileHash.toLowerCase()
  const integrityValid = constantTimeEqual(hexToBytes(calculatedHash), hexToBytes(storedHash))

  const aesSampleBytes =
    header.ciphertext.length > 0 ? header.ciphertext.slice(0, Math.min(header.ciphertext.length, 32)) : new Uint8Array(0)
  const aesSampleSteps =
    aesSampleBytes.length > 0
      ? getCTRSteps(aesSampleBytes, recoveredSessionKey, header.nonce, 'decrypt', 0)
      : []

  return {
    recoveredBytes,
    header,
    recoveredSessionKey,
    oaepTrace,
    calculatedHash,
    storedHash,
    integrityValid,
    aesBlocksCount: Math.ceil(header.ciphertext.length / 16),
    aesSampleSteps,
  }
}

// ── Filename & MIME Preservation Helpers ──────────────────────────────────────
const EXTENSION_MIME: Record<string, string> = {
  txt: 'text/plain;charset=utf-8',
  md: 'text/markdown;charset=utf-8',
  json: 'application/json;charset=utf-8',
  csv: 'text/csv;charset=utf-8',
  html: 'text/html;charset=utf-8',
  css: 'text/css;charset=utf-8',
  js: 'text/javascript;charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  flac: 'audio/flac',
  mp4: 'video/mp4',
  webm: 'video/webm',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  zip: 'application/zip',
}

export function buildEncryptedFilename(originalFilename?: string): string {
  const safe = originalFilename && originalFilename.trim().length > 0 ? originalFilename.trim() : 'message.txt'
  return `encrypted_${safe}.enc`
}

export function restoreOriginalFilename(
  encFilename?: string,
  knownOriginalFilename?: string
): { restoredName: string; mimeType: string } {
  let baseName = knownOriginalFilename?.trim() || ''
  if (!baseName && encFilename) {
    let stripped = encFilename.trim()
    if (stripped.toLowerCase().endsWith('.enc')) {
      stripped = stripped.slice(0, -4)
    }
    if (stripped.startsWith('encrypted_') && stripped.length > 'encrypted_'.length) {
      stripped = stripped.slice('encrypted_'.length)
    }
    baseName = stripped
  }
  if (!baseName) {
    baseName = 'decrypted_output.bin'
  }
  const restoredName = baseName.startsWith('restored_') ? baseName : `restored_${baseName}`
  const ext = baseName.includes('.') ? baseName.split('.').pop()?.toLowerCase() || '' : ''
  const mimeType = EXTENSION_MIME[ext] || 'application/octet-stream'
  return { restoredName, mimeType }
}
