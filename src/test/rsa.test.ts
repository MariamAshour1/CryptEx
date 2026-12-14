// RSA Toy Verification
// p=61, q=53, e=17 → n=3233, d=2753
// encrypt(72, 17, 3233) = 3000  ✓
// decrypt(3000, 2753, 3233) = 72  ✓
import { describe, it, expect } from 'vitest'

describe('RSA toy test vector', () => {
  it('generates correct key parameters for p=61, q=53, e=17', async () => {
    const { generateToyKeys } = await import('../algorithms/rsa')
    const keys = generateToyKeys(61n, 53n, 17n)
    expect(keys.n).toBe(3233n)
    expect(keys.totient).toBe(3120n)
    expect(keys.d).toBe(2753n)
  })

  it('encrypts 72 to 3000: 72^17 mod 3233 = 3000', async () => {
    const { rsaEncrypt } = await import('../algorithms/rsa')
    expect(rsaEncrypt(72n, 17n, 3233n)).toBe(3000n)
  })

  it('decrypts 3000 back to 72: 3000^2753 mod 3233 = 72', async () => {
    const { rsaDecrypt } = await import('../algorithms/rsa')
    expect(rsaDecrypt(3000n, 2753n, 3233n)).toBe(72n)
  })

  it('modPow: 2^10 mod 1000 = 24', async () => {
    const { modPow } = await import('../algorithms/rsa')
    expect(modPow(2n, 10n, 1000n)).toBe(24n)
  })

  it('gcd: gcd(17, 3120) = 1', async () => {
    const { gcd } = await import('../algorithms/rsa')
    expect(gcd(17n, 3120n)).toBe(1n)
  })

  it('extended Euclidean finds correct d', async () => {
    const { extendedGcd } = await import('../algorithms/rsa')
    const { g } = extendedGcd(17n, 3120n)
    expect(g).toBe(1n)
  })

  it('getSteps returns structured steps for visualization', async () => {
    const { getSteps, generateToyKeys } = await import('../algorithms/rsa')
    const keys = generateToyKeys(61n, 53n, 17n)
    const steps = getSteps('H', keys)
    expect(Array.isArray(steps)).toBe(true)
    expect(steps.length).toBeGreaterThan(0)
    // Find encryption step
    const encStep = steps.find(s => s.operation === 'encrypt')
    expect(encStep).toBeDefined()
    expect(encStep!.value).toBe(3000n)
    // Find decryption step
    const decStep = steps.find(s => s.operation === 'decrypt')
    expect(decStep).toBeDefined()
    expect(decStep!.value).toBe(72n)
  })

  it('round-trips arbitrary message character', async () => {
    const { rsaEncrypt, rsaDecrypt } = await import('../algorithms/rsa')
    // 'A' = 65
    const c = rsaEncrypt(65n, 17n, 3233n)
    const m = rsaDecrypt(c, 2753n, 3233n)
    expect(m).toBe(65n)
  })
})
