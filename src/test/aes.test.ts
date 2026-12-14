// AES FIPS 197 Test Vector Verification
// Plaintext:  00112233445566778899aabbccddeeff
// Key:        000102030405060708090a0b0c0d0e0f
// Ciphertext: 69c4e0d86a7b0430d8cdb78070b4c55a

import { describe, it, expect } from 'vitest'

// Helper: hex string to Uint8Array
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, 2 + i), 16)
  }
  return bytes
}

// Helper: Uint8Array to hex string
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
}

describe('AES-128 FIPS 197 Test Vector', () => {
  it('encrypts correctly against FIPS 197 Appendix B vector', async () => {
    const { encrypt } = await import('../algorithms/aes')
    const plaintext  = hexToBytes('00112233445566778899aabbccddeeff')
    const key        = hexToBytes('000102030405060708090a0b0c0d0e0f')
    const expected   = '69c4e0d86a7b0430d8cdb78070b4c55a'
    const result     = encrypt(plaintext, key)
    expect(bytesToHex(result)).toBe(expected)
  })

  it('decrypts back to original plaintext', async () => {
    const { encrypt, decrypt } = await import('../algorithms/aes')
    const plaintext = hexToBytes('00112233445566778899aabbccddeeff')
    const key       = hexToBytes('000102030405060708090a0b0c0d0e0f')
    const ciphertext = encrypt(plaintext, key)
    const recovered  = decrypt(ciphertext, key)
    expect(bytesToHex(recovered)).toBe(bytesToHex(plaintext))
  })

  it('produces different output for different keys', async () => {
    const { encrypt } = await import('../algorithms/aes')
    const plaintext = hexToBytes('00112233445566778899aabbccddeeff')
    const key1      = hexToBytes('000102030405060708090a0b0c0d0e0f')
    const key2      = hexToBytes('0f0e0d0c0b0a09080706050403020100')
    const ct1 = encrypt(plaintext, key1)
    const ct2 = encrypt(plaintext, key2)
    expect(bytesToHex(ct1)).not.toBe(bytesToHex(ct2))
  })

  it('1-bit change in plaintext changes output significantly (avalanche)', async () => {
    const { encrypt } = await import('../algorithms/aes')
    const key   = hexToBytes('000102030405060708090a0b0c0d0e0f')
    const pt1   = hexToBytes('00112233445566778899aabbccddeeff')
    const pt2   = new Uint8Array(pt1)
    pt2[0] ^= 0x01 // flip one bit
    const ct1 = encrypt(pt1, key)
    const ct2 = encrypt(pt2, key)
    // Count differing bytes
    let diff = 0
    for (let i = 0; i < 16; i++) if (ct1[i] !== ct2[i]) diff++
    // Avalanche: expect at least 8 of 16 bytes to differ
    expect(diff).toBeGreaterThanOrEqual(8)
  })
})

describe('AES getSteps', () => {
  it('returns steps array with required fields', async () => {
    const { getSteps } = await import('../algorithms/aes')
    const plaintext = hexToBytes('00112233445566778899aabbccddeeff')
    const key       = hexToBytes('000102030405060708090a0b0c0d0e0f')
    const steps = getSteps(plaintext, key)
    expect(Array.isArray(steps)).toBe(true)
    expect(steps.length).toBeGreaterThan(0)
    for (const step of steps) {
      expect(step).toHaveProperty('id')
      expect(step).toHaveProperty('title')
      expect(step).toHaveProperty('explanation')
      expect(step).toHaveProperty('state')
    }
  })
})

describe('AES-CTR Mode (128 / 192 / 256)', () => {
  it('constructs 16-byte counter block as 12-byte Nonce || 4-byte Big-Endian Counter', async () => {
    const { constructCounterBlock } = await import('../algorithms/aes')
    const nonce = hexToBytes('a1b2c3d4e5f60718293a4b5c')
    const cb0 = constructCounterBlock(nonce, 0)
    const cb1 = constructCounterBlock(nonce, 1)
    const cb258 = constructCounterBlock(nonce, 0x0102)
    expect(bytesToHex(cb0)).toBe('a1b2c3d4e5f60718293a4b5c00000000')
    expect(bytesToHex(cb1)).toBe('a1b2c3d4e5f60718293a4b5c00000001')
    expect(bytesToHex(cb258)).toBe('a1b2c3d4e5f60718293a4b5c00000102')
  })

  it('matches NIST SP 800-38A CTR vectors and multi-block partial tail for AES-128/192/256', async () => {
    const { aesCtrCryptBytes, aesCtrEncryptText, aesCtrDecryptText } = await import('../algorithms/aes')

    // NIST SP 800-38A F.5.1 / F.5.3 / F.5.5 (12-byte prefix + 32-bit BE counter 0xfcfdfeff)
    const nistPt = hexToBytes('6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e51')
    const nistNonce = hexToBytes('f0f1f2f3f4f5f6f7f8f9fafb')
    const nistInitCounter = 0xfcfdfeff

    const nistVectors = [
      {
        keyHex: '2b7e151628aed2a6abf7158809cf4f3c',
        expectedHex: '874d6191b620e3261bef6864990db6ce9806f66b7970fdff8617187bb9fffdff',
      },
      {
        keyHex: '8e73b0f7da0e6452c810f32b809079e562f8ead2522c6b7b',
        expectedHex: '1abc932417521ca24f2b0459fe7e6e0b090339ec0aa6faefd5ccc2c6f4ce8e94',
      },
      {
        keyHex: '603deb1015ca71be2b73aef0857d77811f352c073b6108d72d9810a30914dff4',
        expectedHex: '601ec313775789a5b7a7f504bbf3d228f443e3ca4d62b59aca84e990cacaf5c5',
      },
    ]

    for (const vec of nistVectors) {
      const res = aesCtrCryptBytes(nistPt, hexToBytes(vec.keyHex), nistNonce, nistInitCounter)
      expect(bytesToHex(res.bytes)).toBe(vec.expectedHex)
    }

    // Multi-block partial final block (44 bytes = 16 + 16 + 12, no padding)
    const message = 'government to protect classified information'
    const nonce = hexToBytes('a1b2c3d4e5f60718293a4b5c')

    const msgVectors = [
      {
        keyHex: '000102030405060708090a0b0c0d0e0f',
        expectedHex: '32785ad41c62b5a82bac7e459ff198b88077079078d646acf409afd167d02882831da1fa4cba67c16c0316b9',
      },
      {
        keyHex: '000102030405060708090a0b0c0d0e0f1011121314151617',
        expectedHex: 'ffcae7acd5493fee216674eed3bc83d8622c6c4b3d5e56ba9b3007124b4bf9e87ff42b4c0d2ea6cd520eadae',
      },
      {
        keyHex: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
        expectedHex: '2f27004f978d593fa1009f1670b98efd9723cc201ac49d47a86f73b0d6e2c5f0224f0f9ff0400aa9c06c56e8',
      },
    ]

    for (const tc of msgVectors) {
      const key = hexToBytes(tc.keyHex)
      const enc = aesCtrEncryptText(message, key, nonce, 0)
      expect(enc.bytes.length).toBe(44)
      expect(enc.hex).toBe(tc.expectedHex)
      expect(enc.blocks.length).toBe(3)
      expect(enc.blocks[2].activeLength).toBe(12)

      const dec = aesCtrDecryptText(enc.hex, key, nonce, 0)
      expect(dec.text).toBe(message)
    }
  })

  it('getCTRSteps covers counter construction, shared forward AES rounds, keystream, XOR, and decryption without inverse ops', async () => {
    const { getCTRSteps, aesCtrEncryptText } = await import('../algorithms/aes')
    const key = hexToBytes('000102030405060708090a0b0c0d0e0f')
    const nonce = hexToBytes('a1b2c3d4e5f60718293a4b5c')
    const message = 'Hello CTR Stream!' // 17 bytes -> 2 blocks (16 + 1)

    const encResult = aesCtrEncryptText(message, key, nonce, 0)
    const encSteps = getCTRSteps(message, key, nonce, 'encrypt', 0)

    const encOps = new Set(encSteps.map(s => s.operation))
    expect(encOps.has('ctr-input')).toBe(true)
    expect(encOps.has('ctr-counter-block')).toBe(true)
    expect(encOps.has('keyexpansion')).toBe(true)
    expect(encOps.has('addroundkey')).toBe(true)
    expect(encOps.has('subbytes')).toBe(true)
    expect(encOps.has('shiftrows')).toBe(true)
    expect(encOps.has('mixcolumns')).toBe(true)
    expect(encOps.has('ctr-keystream')).toBe(true)
    expect(encOps.has('ctr-xor')).toBe(true)
    expect(encOps.has('ctr-output')).toBe(true)

    const finalEncStep = encSteps[encSteps.length - 1]
    expect(finalEncStep.ctrMeta?.fullOutputHex).toBe(encResult.hex)

    // CTR decryption must use forward AES ops ONLY (zero inverse ops) and recover exact plaintext
    const decSteps = getCTRSteps(encResult.hex, key, nonce, 'decrypt', 0)
    const decOps = new Set(decSteps.map(s => s.operation))
    expect(decOps.has('invsubbytes')).toBe(false)
    expect(decOps.has('invshiftrows')).toBe(false)
    expect(decOps.has('invmixcolumns')).toBe(false)
    expect(decOps.has('subbytes')).toBe(true)

    const finalDecStep = decSteps[decSteps.length - 1]
    expect(finalDecStep.ctrMeta?.fullRecoveredText).toBe(message)
  })
})
