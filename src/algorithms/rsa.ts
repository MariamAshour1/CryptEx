/**
 * RSA implementation using BigInt
 * Key generation, prime generation, modular inverse via Extended Euclidean Algorithm,
 * square-and-multiply modular exponentiation, character-level and block-level encryption and decryption.
 */

// ── Types ─────────────────────────────────────────────────────────────────────
export interface EuclidStep {
  a: bigint
  b: bigint
  quotient: bigint
  remainder: bigint
  x: bigint
  y: bigint
}

export interface RSAKeyPair {
  p: bigint
  q: bigint
  n: bigint
  totient: bigint
  e: bigint
  d: bigint
}

export interface SquareMultiplyStep {
  bitIndex: number
  bit: string
  currentValue: bigint
  squaredValue?: bigint
  multipliedValue?: bigint
  operation: 'square' | 'square-multiply'
  result: bigint
}

export interface RSACharMapping {
  char: string
  code: bigint
  cipher: bigint
  recovered: bigint
}

export interface RSAKeyPair2048Meta {
  keySizeBits: number
  e: string
  nHexPreview: string
  nLengthBytes: number
  fingerprint: string
  hasPrivateKey: boolean
}

export interface RSAOAEPTrace {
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

export interface RSAStep {
  id: string
  title: string
  explanation: string
  formula: string
  caption: string
  whatHappens: string
  whyItMatters: string
  value?: bigint | bigint[]
  squareMultiplyBits?: SquareMultiplyStep[]
  euclidSteps?: EuclidStep[]
  keys?: RSAKeyPair
  keypair2048?: RSAKeyPair2048Meta
  oaepData?: RSAOAEPTrace
  operation?: string
  base?: bigint
  exponent?: bigint
  modulus?: bigint
  rawBezoutX?: bigint
  messageText?: string
  allChars?: RSACharMapping[]
}

// ── BigInt math ───────────────────────────────────────────────────────────────
export function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) {
    ;[a, b] = [b, a % b]
  }
  return a
}

export function extendedGcd(
  a: bigint,
  b: bigint
): { g: bigint; x: bigint; y: bigint; steps: EuclidStep[] } {
  const steps: EuclidStep[] = []
  let old_r = a, r = b
  let old_s = 1n, s = 0n
  let old_t = 0n, t = 1n

  while (r !== 0n) {
    const q = old_r / r
    const rem = old_r % r
    steps.push({ a: old_r, b: r, quotient: q, remainder: rem, x: old_s, y: old_t })
    ;[old_r, r] = [r, rem]
    ;[old_s, s] = [s, old_s - q * s]
    ;[old_t, t] = [t, old_t - q * t]
  }

  return { g: old_r, x: old_s, y: old_t, steps }
}

export function modInverse(e: bigint, phi: bigint): bigint {
  const { g, x } = extendedGcd(e, phi)
  if (g !== 1n) throw new Error('Modular inverse does not exist')
  return ((x % phi) + phi) % phi
}

// ── Square-and-multiply (returns steps for visualization) ─────────────────────
export function modPowSteps(
  base: bigint,
  exp: bigint,
  mod: bigint
): { result: bigint; steps: SquareMultiplyStep[] } {
  const bits = exp.toString(2).split('')
  let current = 1n
  const steps: SquareMultiplyStep[] = []

  for (let i = 0; i < bits.length; i++) {
    const bit = bits[i]
    const beforeSquare = current
    const squared = (current * current) % mod
    current = squared

    if (bit === '1') {
      current = (current * base) % mod
      steps.push({
        bitIndex: i,
        bit,
        currentValue: beforeSquare,
        squaredValue: squared,
        multipliedValue: current,
        operation: 'square-multiply',
        result: current,
      })
    } else {
      steps.push({
        bitIndex: i,
        bit,
        currentValue: beforeSquare,
        squaredValue: squared,
        operation: 'square',
        result: current,
      })
    }
  }

  return { result: current, steps }
}

export function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  return modPowSteps(base, exp, mod).result
}

// ── Key generation ────────────────────────────────────────────────────────────
export function isPrime(n: number): boolean {
  if (n < 2) return false
  for (let i = 2; i <= Math.floor(Math.sqrt(n)); i++) {
    if (n % i === 0) return false
  }
  return true
}

export function generatePrime(min = 100, max = 9900): number {
  while (true) {
    const num = Math.floor(Math.random() * (max - min)) + min
    if (isPrime(num)) return num
  }
}

export function generateKeys(e = 65537n): RSAKeyPair {
  while (true) {
    const pNum = generatePrime(100, 9900)
    const qNum = generatePrime(100, 9900)
    if (pNum === qNum) continue
    const p = BigInt(pNum)
    const q = BigInt(qNum)
    const n = p * q
    const phi = (p - 1n) * (q - 1n)
    if (gcd(e, phi) === 1n) {
      const d = modInverse(e, phi)
      return { p, q, n, totient: phi, e, d }
    }
  }
}

export function generateToyKeys(p: bigint, q: bigint, e: bigint): RSAKeyPair {
  const n = p * q
  const totient = (p - 1n) * (q - 1n)
  if (gcd(e, totient) !== 1n) {
    throw new Error(`e=${e} is not coprime with φ(n)=${totient}`)
  }
  const d = modInverse(e, totient)
  return { p, q, n, totient, e, d }
}

// ── Core RSA ──────────────────────────────────────────────────────────────────
export function rsaEncrypt(m: bigint, e: bigint, n: bigint): bigint {
  if (m >= n) throw new Error('Message must be less than n')
  return modPow(m, e, n)
}

export function rsaDecrypt(c: bigint, d: bigint, n: bigint): bigint {
  return modPow(c, d, n)
}

export function rsaEncryptText(plainText: string, publicKey: { e: bigint; n: bigint }): { cipherNumbers: bigint[]; hexArray: string[] } {
  const { e, n } = publicKey
  const cipherNumbers: bigint[] = []
  for (let i = 0; i < plainText.length; i++) {
    const m = BigInt(plainText.charCodeAt(i))
    if (m >= n) {
      throw new Error(`Character code ${m} is greater than modulus n (${n}). Increase key modulus n.`)
    }
    cipherNumbers.push(modPow(m, e, n))
  }
  const hexArray = cipherNumbers.map(num => num.toString(16))
  return { cipherNumbers, hexArray }
}

export function rsaDecryptText(cipherNumbers: bigint[], privateKey: { d: bigint; n: bigint }): string {
  const { d, n } = privateKey
  let decryptedText = ''
  for (const c of cipherNumbers) {
    const m = modPow(c, d, n)
    decryptedText += String.fromCharCode(Number(m))
  }
  return decryptedText
}

// ── Toy verification (matches spec) ──────────────────────────────────────────
// p=61, q=53, e=17 → n=3233, d=2753
// rsaEncrypt(72n, 17n, 3233n) === 3000n ✓
// rsaDecrypt(3000n, 2753n, 3233n) === 72n ✓

// ── Step generator ────────────────────────────────────────────────────────────
export function getSteps(message: string, keys: RSAKeyPair): RSAStep[] {
  const steps: RSAStep[] = []
  const safeMsg = message && message.length > 0 ? message : 'H'
  // Use first character's char code as message number, capped to n-1
  const m = BigInt(Math.min(safeMsg.charCodeAt(0), Number(keys.n) - 1))

  const allChars: RSACharMapping[] = Array.from(safeMsg).map(ch => {
    const code = BigInt(Math.min(ch.charCodeAt(0), Number(keys.n) - 1))
    const cipher = modPow(code, keys.e, keys.n)
    const rec = modPow(cipher, keys.d, keys.n)
    return { char: ch, code, cipher, recovered: rec }
  })

  const push = (step: Omit<RSAStep, 'caption' | 'whatHappens' | 'whyItMatters'> & { whatHappens?: string; whyItMatters?: string }) => {
    steps.push({
      keys,
      messageText: safeMsg,
      allChars,
      ...step,
      caption: `RSA | ${step.title.toUpperCase()}`,
      whatHappens: step.whatHappens ?? step.explanation.split('.')[0].substring(0, 60),
      whyItMatters: step.whyItMatters ?? (step.explanation.split('.')[1]?.trim() || ''),
    })
  }

  push({
    id: 'primes',
    title: 'Choose Primes p and q',
    explanation: `RSA is an asymmetric encryption algorithm, meaning it uses two different keys: a public key for encryption and a private key for decryption. The security of RSA starts with selecting two large, distinct prime numbers. In this demonstration, we use p equals ${keys.p} and q equals ${keys.q}. In real-world RSA, these primes would each be over 1000 bits long, making it practically impossible to guess them.`,
    formula: `p = ${keys.p} (prime), q = ${keys.q} (prime)`,
    value: [keys.p, keys.q],
    operation: 'primes',
    whyItMatters: 'The entire security of RSA rests on the difficulty of factoring n back into p and q. Larger primes make factoring exponentially harder.',
  })

  push({
    id: 'modulus',
    title: 'Compute n = p × q',
    explanation: `The RSA modulus n is computed by multiplying the two primes: ${keys.p} times ${keys.q} equals ${keys.n}. This modulus n is the public number that appears in both the public and private keys. While n is published openly, recovering p and q from n requires integer factorization, which is computationally infeasible for large numbers.`,
    formula: `n = ${keys.p} × ${keys.q} = ${keys.n}`,
    value: keys.n,
    operation: 'modulus',
    whyItMatters: 'n is public and used in both encryption and decryption. Its security depends on the hardness of factoring large numbers.',
  })

  push({
    id: 'totient',
    title: 'Compute Euler\'s Totient φ(n)',
    explanation: `Euler's totient function counts how many integers less than n are coprime to n. For the product of two primes, this simplifies to p minus 1 times q minus 1. So phi of n equals ${keys.p - 1n} times ${keys.q - 1n}, which gives us ${keys.totient}. This value is kept secret because knowing it would allow anyone to compute the private key.`,
    formula: `φ(n) = (p−1)(q−1) = ${keys.p - 1n} × ${keys.q - 1n} = ${keys.totient}`,
    value: keys.totient,
    operation: 'totient',
    whyItMatters: 'φ(n) is kept secret. It is essential for computing the private key d. If an attacker learns φ(n), they can break RSA.',
  })

  push({
    id: 'public-exp',
    title: 'Choose Public Exponent e',
    explanation: `The public exponent e is chosen such that it is greater than 1, less than phi of n, and coprime with phi of n. Coprime means their greatest common divisor is 1. Here, e equals ${keys.e}, and we verify that the greatest common divisor of ${keys.e} and ${keys.totient} equals ${gcd(keys.e, keys.totient)}. The value 65537 is commonly used because it has only two set bits in binary, making modular exponentiation efficient.`,
    formula: `gcd(${keys.e}, ${keys.totient}) = ${gcd(keys.e, keys.totient)} (must be 1)`,
    value: keys.e,
    operation: 'pubexp',
    whyItMatters: 'e forms part of the public key (e, n) used by anyone to encrypt messages or verify signatures.',
  })

  const { x: bezoutX, steps: euclidSteps } = extendedGcd(keys.e, keys.totient)
  push({
    id: 'private-key',
    title: 'Find Private Key d (Extended Euclidean)',
    explanation: `The private exponent d is the modular multiplicative inverse of e modulo phi of n. This means d times e, modulo phi of n, equals 1. We compute d using the Extended Euclidean Algorithm, which finds d and y such that d times e plus y times phi of n equals 1. The result is d equals ${keys.d}. Only the holder of d can decrypt messages encrypted with e.`,
    formula: `d × ${keys.e} ≡ 1 (mod ${keys.totient})\nd = ${keys.d}`,
    value: keys.d,
    euclidSteps,
    rawBezoutX: bezoutX,
    operation: 'privkey',
    whyItMatters: 'd is the private key. It must be kept secret. Without d, decryption requires factoring n, which is infeasible.',
  })

  push({
    id: 'keypair',
    title: 'Key Pair Summary',
    explanation: `The RSA key pair is now complete. The public key consists of e equals ${keys.e} and n equals ${keys.n}. Anyone can use this key to encrypt a message. The private key consists of d equals ${keys.d} and n equals ${keys.n}. Only the owner of this key can decrypt messages. This separation of keys is what makes RSA an asymmetric cryptosystem.`,
    formula: `Public key: (e=${keys.e}, n=${keys.n})\nPrivate key: (d=${keys.d}, n=${keys.n})`,
    keys,
    operation: 'keypair',
    whyItMatters: 'Anyone with the public key can encrypt. Only the holder of the private key can decrypt. This is the foundation of public-key cryptography.',
  })

  // Plaintext encoding step
  push({
    id: 'plaintext',
    title: 'Plaintext Encoding',
    explanation: `The plaintext character ${message[0]} is converted to its numerical ASCII value: ${m}. RSA operates on numbers, not text. The message number must be less than the modulus n, which is ${keys.n}. Each character is encrypted individually in this textbook RSA demonstration.`,
    formula: `m = ASCII('${message[0]}') = ${m}`,
    value: m,
    operation: 'plaintext',
    whyItMatters: 'RSA encrypts numbers, not text. The plaintext must be converted to a numerical representation smaller than n.',
  })

  // Encryption
  const { result: c, steps: encSteps } = modPowSteps(m, keys.e, keys.n)
  push({
    id: 'encrypt',
    title: 'Encryption: c = m^e mod n',
    explanation: `Encryption computes c equals m to the power of e, modulo n. That is, ${m} raised to the power ${keys.e}, modulo ${keys.n}. This is computed efficiently using the square-and-multiply algorithm. The exponent e is represented in binary, and for each bit, we square the current value. If the bit is 1, we also multiply by the base. After all bits are processed, the result is the ciphertext c equals ${c}.`,
    formula: `c = m^e mod n = ${m}^${keys.e} mod ${keys.n} = ${c}`,
    value: c,
    base: m,
    exponent: keys.e,
    modulus: keys.n,
    squareMultiplyBits: encSteps,
    operation: 'encrypt',
    whyItMatters: 'Without the private key d, recovering m from c requires solving the discrete logarithm, which is computationally infeasible for large numbers.',
  })

  // Decryption
  const { result: recovered, steps: decSteps } = modPowSteps(c, keys.d, keys.n)
  push({
    id: 'decrypt',
    title: 'Decryption: m = c^d mod n',
    explanation: `Decryption reverses the process. We compute m equals c to the power of d, modulo n. That is, ${c} raised to the power ${keys.d}, modulo ${keys.n}. Using the same square-and-multiply algorithm with the private exponent d, we recover the original message number ${recovered}. This works because of Euler's theorem: raising a number to the power of e times d modulo n returns the original number.`,
    formula: `m = c^d mod n = ${c}^${keys.d} mod ${keys.n} = ${recovered}`,
    value: recovered,
    base: c,
    exponent: keys.d,
    modulus: keys.n,
    squareMultiplyBits: decSteps,
    operation: 'decrypt',
    whyItMatters: 'Only the private key holder can decrypt. This is the core security guarantee of RSA.',
  })

  // Recovery
  push({
    id: 'recovery',
    title: 'Plaintext Recovery',
    explanation: `The recovered numerical value ${recovered} is converted back to the character '${String.fromCharCode(Number(recovered))}' using ASCII decoding. The original message has been successfully recovered. This confirms that RSA encryption followed by decryption returns the original plaintext, verifying the mathematical relationship between the public and private keys.`,
    formula: `ASCII(${recovered}) = '${String.fromCharCode(Number(recovered))}'\nOriginal: '${message[0]}' = Recovered: '${String.fromCharCode(Number(recovered))}'`,
    value: recovered,
    operation: 'recovery',
    whyItMatters: 'Successful recovery proves the mathematical correctness of RSA: encryption and decryption are true inverses.',
  })

  push({
    id: 'oaep',
    title: 'OAEP Padding (Real RSA)',
    explanation: 'Textbook RSA, as shown above, is deterministic: the same plaintext always produces the same ciphertext. This is insecure for real-world use. Production RSA uses OAEP padding, which adds random data before encryption, making the ciphertext different each time. OAEP also prevents several mathematical attacks such as chosen-ciphertext attacks.',
    formula: 'c = RSA_OAEP_Encrypt(m, e, n, SHA-256)\nm = RSA_OAEP_Decrypt(c, d, n, SHA-256)',
    operation: 'oaep',
    whyItMatters: 'Always use RSA-OAEP in production. Textbook RSA without padding is vulnerable to multiple attacks.',
  })

  return steps
}

// ── Web Crypto RSA-OAEP wrapper ───────────────────────────────────────────────
export async function webcryptoGenerateRSA(): Promise<CryptoKeyPair> {
  return window.crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]), // 65537
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt']
  )
}

export async function webcryptoRSAEncrypt(
  message: Uint8Array,
  publicKey: CryptoKey
): Promise<Uint8Array> {
  const ct = await window.crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, message as any)
  return new Uint8Array(ct)
}

export async function webcryptoRSADecrypt(
  ciphertext: Uint8Array,
  privateKey: CryptoKey
): Promise<Uint8Array> {
  const pt = await window.crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, ciphertext as any)
  return new Uint8Array(pt)
}
