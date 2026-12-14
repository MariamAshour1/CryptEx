// SHA-256 NIST Test Vector Verification
import { describe, it, expect } from 'vitest'

describe('SHA-256 NIST Test Vectors', () => {
  it('SHA256("abc") matches NIST vector', async () => {
    const { hashHex } = await import('../algorithms/sha256')
    // NIST FIPS 180-4 test vector
    const result = hashHex('abc')
    expect(result).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  it('SHA256("") matches NIST vector for empty string', async () => {
    const { hashHex } = await import('../algorithms/sha256')
    const result = hashHex('')
    expect(result).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  })

  it('SHA256("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq") matches NIST vector', async () => {
    const { hashHex } = await import('../algorithms/sha256')
    const result = hashHex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')
    expect(result).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
  })

  it('produces 64 hex characters always', async () => {
    const { hashHex } = await import('../algorithms/sha256')
    const inputs = ['', 'a', 'hello', 'HELLO WORLD, WELCOME TO CRYPTEX', 'x'.repeat(1000)]
    for (const input of inputs) {
      const result = hashHex(input)
      expect(result).toHaveLength(64)
      expect(result).toMatch(/^[0-9a-f]{64}$/)
    }
  })

  it('is deterministic: same input always gives same output', async () => {
    const { hashHex } = await import('../algorithms/sha256')
    const msg = 'HELLO WORLD, WELCOME TO CRYPTEX'
    expect(hashHex(msg)).toBe(hashHex(msg))
  })

  it('demonstrates avalanche effect: 1-bit change flips ~50% of output bits', async () => {
    const { hash } = await import('../algorithms/sha256')
    const enc = new TextEncoder()
    const h1 = hash(enc.encode('abc'))
    const h2 = hash(enc.encode('abd')) // 1 char different
    
    let diffBits = 0
    for (let i = 0; i < 32; i++) {
      const xor = h1[i] ^ h2[i]
      // Count set bits in xor
      let b = xor
      while (b) { diffBits += b & 1; b >>>= 1 }
    }
    // Expect between 30% and 70% of 256 bits to differ
    expect(diffBits).toBeGreaterThan(76)
    expect(diffBits).toBeLessThan(180)
  })

  it('getSteps returns structured steps for visualization', async () => {
    const { getSteps } = await import('../algorithms/sha256')
    const steps = getSteps('abc')
    expect(Array.isArray(steps)).toBe(true)
    expect(steps.length).toBeGreaterThan(0)
    for (const step of steps) {
      expect(step).toHaveProperty('id')
      expect(step).toHaveProperty('title')
      // Ensure no 'encrypt'/'decrypt' wording in SHA-256 steps
      expect(step.title.toLowerCase()).not.toContain('encrypt')
      expect(step.title.toLowerCase()).not.toContain('decrypt')
      expect(step.explanation.toLowerCase()).not.toContain('encrypt')
      expect(step.explanation.toLowerCase()).not.toContain('decrypt')
    }
  })
})
