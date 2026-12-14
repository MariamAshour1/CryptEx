export type AlgorithmId = 'aes' | 'rsa' | 'sha256'

export interface AlgorithmStep {
  id: string
  title: string
  explanation: string
  formula: string
  diagramType: string
}

export interface FlowNode {
  id: string
  label: string
  type: 'input' | 'process' | 'output' | 'arrow'
}

export interface AlgorithmInfo {
  id: AlgorithmId
  name: string
  fullName: string
  icon: 'shield-check' | 'key' | 'hash'
  designer: string
  standard: string
  year: number
  description: string
  keyFacts: string[]
  realUses: string[]
  steps: AlgorithmStep[]
  flow: FlowNode[]
}

export const ALGORITHMS: Record<AlgorithmId, AlgorithmInfo> = {
  aes: {
    id: 'aes',
    name: 'AES',
    fullName: 'Advanced Encryption Standard',
    icon: 'shield-check',
    designer: 'Joan Daemen & Vincent Rijmen (selected by NIST)',
    standard: 'FIPS 197',
    year: 2001,
    description:
      'AES is a symmetric block cipher that encrypts data in fixed 128-bit blocks using a substitution-permutation network. It supports 128-, 192-, and 256-bit keys and is the global standard for symmetric encryption.',
    keyFacts: [
      '128-bit block size',
      '10 rounds (AES-128), 12 (AES-192), 14 (AES-256)',
      'Same key encrypts and decrypts (symmetric)',
      'Hardware-accelerated via AES-NI CPU instructions',
      'Broken by no known practical attack',
    ],
    realUses: [
      'Classified government and sensitive data protection',
      'Operating system storage and file system encryption',
      'Hardware and software cryptographic engines worldwide',
      'Secure messaging and data communication',
      'Database and credential storage protection',
    ],
    steps: [
      {
        id: 'padding',
        title: 'Message Padding (PKCS#7)',
        explanation:
          'Plaintext is partitioned into 16-byte blocks. PKCS#7 appends N padding bytes each of value N so that total length is a multiple of 16 bytes.',
        formula: 'padding_len = 16 - (len % 16); text += [padding_len] * padding_len',
        diagramType: 'bytes',
      },
      {
        id: 'state',
        title: '4×4 State Matrix',
        explanation:
          'Each 16-byte block is arranged into a 4×4 state matrix in column-major order.',
        formula: 'state[row][col] = block[col·4 + row]',
        diagramType: 'grid',
      },
      {
        id: 'keyexpansion',
        title: 'Key Expansion (128 / 192 / 256)',
        explanation:
          'The cipher key (16, 24, or 32 bytes) is expanded into round keys: 10 rounds (11 keys) for AES-128, 12 rounds (13 keys) for AES-192, and 14 rounds (15 keys) for AES-256.',
        formula: 'w[i] = w[i-Nk] ⊕ SubWord(RotWord(w[i-1])) ⊕ RCON[rcon_index]',
        diagramType: 'roundkeys',
      },
      {
        id: 'addroundkey0',
        title: 'Initial AddRoundKey',
        explanation:
          'Before the main rounds, the state is XORed with round key 0 (the original key) to prevent known-plaintext precomputation.',
        formula: 'state = state ⊕ roundKey[0]',
        diagramType: 'xor',
      },
      {
        id: 'subbytes',
        title: 'SubBytes',
        explanation:
          'Each byte of the state is independently substituted using the AES 16×16 S-box. This is the only non-linear step — it provides confusion.',
        formula: 'state[r][c] = SBOX[state[r][c]]',
        diagramType: 'sbox',
      },
      {
        id: 'shiftrows',
        title: 'ShiftRows',
        explanation:
          'Row 0 is unchanged; rows 1, 2, 3 are cyclically shifted left by 1, 2, 3 positions respectively. This spreads bytes across columns (diffusion).',
        formula: 'row_i = row_i <<< i  (cyclic left shift by i)',
        diagramType: 'shift',
      },
      {
        id: 'mixcolumns',
        title: 'MixColumns',
        explanation:
          'Each column of 4 bytes is treated as a polynomial over GF(2^8) and multiplied by a fixed matrix. This fully mixes all 4 bytes within a column.',
        formula: '[2,3,1,1; 1,2,3,1; 1,1,2,3; 3,1,1,2] × col  (mod 0x11b)',
        diagramType: 'matrix',
      },
      {
        id: 'addroundkey',
        title: 'AddRoundKey',
        explanation:
          'The state is XORed with the current round key. This is the step where the key material enters the cipher.',
        formula: 'state[r][c] = state[r][c] ⊕ roundKey[round][r][c]',
        diagramType: 'xor',
      },
      {
        id: 'rounds',
        title: '10 Main Rounds',
        explanation:
          'Rounds 1–9 perform SubBytes → ShiftRows → MixColumns → AddRoundKey. Round 10 omits MixColumns. Each round further diffuses and confuses the data.',
        formula: 'for round in 1..9: SubBytes→ShiftRows→MixColumns→AddRoundKey\nround 10: SubBytes→ShiftRows→AddRoundKey',
        diagramType: 'rounds',
      },
      {
        id: 'decryption',
        title: 'Decryption (Inverse Cipher)',
        explanation:
          'Decryption applies all operations in reverse: InvShiftRows, InvSubBytes, AddRoundKey, InvMixColumns using the same key schedule in reverse order.',
        formula: 'for round in 10..1: InvShiftRows→InvSubBytes→AddRoundKey→InvMixColumns',
        diagramType: 'rounds',
      },
    ],
    flow: [
      { id: 'key', label: 'Key (128-bit)', type: 'input' },
      { id: 'pt', label: 'Plaintext', type: 'input' },
      { id: 'ark0', label: 'AddRoundKey 0', type: 'process' },
      { id: 'r1', label: 'Round 1', type: 'process' },
      { id: 'dots', label: '⋯', type: 'process' },
      { id: 'r9', label: 'Round 9', type: 'process' },
      { id: 'r10', label: 'Round 10\n(no MixColumns)', type: 'process' },
      { id: 'ct', label: 'Ciphertext', type: 'output' },
    ],
  },

  rsa: {
    id: 'rsa',
    name: 'RSA',
    fullName: 'Rivest-Shamir-Adleman',
    icon: 'key',
    designer: 'Ron Rivest, Adi Shamir, Leonard Adleman (MIT)',
    standard: 'RFC 8017 (PKCS #1)',
    year: 1977,
    description:
      'RSA is an asymmetric public-key cryptosystem based on the mathematical difficulty of factoring the product of two large prime numbers. It uses a key pair: a public key for encryption and a private key for decryption.',
    keyFacts: [
      'Asymmetric: different keys to encrypt and decrypt',
      '2048-bit minimum recommended key size (NIST 2030)',
      'Security based on integer factorization hardness',
      'Slow — used for key exchange, not bulk encryption',
      'Requires OAEP padding for security (RFC 8017)',
    ],
    realUses: [
      'TLS handshake key exchange',
      'Digital signatures (code signing, certificates)',
      'SSH authentication',
      'PGP/GPG email encryption',
      'Key encapsulation in hybrid encryption',
    ],
    steps: [
      {
        id: 'primes',
        title: 'Choose Primes p and q',
        explanation:
          'Two large distinct prime numbers p and q are secretly chosen. Educational example: p=61, q=53. Real RSA uses 1024-bit primes.',
        formula: 'p = 61 (prime), q = 53 (prime)   [Educational example]',
        diagramType: 'primes',
      },
      {
        id: 'modulus',
        title: 'Compute n = p × q',
        explanation:
          'The modulus n is the product of p and q. It is the main component of both public and private keys.',
        formula: 'n = p × q = 61 × 53 = 3233',
        diagramType: 'multiply',
      },
      {
        id: 'totient',
        title: "Euler's Totient φ(n)",
        explanation:
          'φ(n) = (p−1)(q−1) counts integers from 1 to n−1 that are coprime to n. This is kept secret.',
        formula: 'φ(n) = (p−1)(q−1) = 60 × 52 = 3120',
        diagramType: 'totient',
      },
      {
        id: 'pubexp',
        title: 'Choose Public Exponent e',
        explanation:
          'e must satisfy 1 < e < φ(n) and gcd(e, φ(n)) = 1. Standard choices: 17 or 65537 (2^16 + 1).',
        formula: 'e = 17, gcd(17, 3120) = 1  ✓',
        diagramType: 'gcd',
      },
      {
        id: 'privkey',
        title: 'Find Private Key d (Extended Euclidean Algorithm)',
        explanation:
          'd is the modular inverse of e mod φ(n), found using the extended Euclidean algorithm. d × e ≡ 1 (mod φ(n)).',
        formula: 'd × 17 ≡ 1 (mod 3120) → d = 2753',
        diagramType: 'euclid',
      },
      {
        id: 'keypair',
        title: 'Key Pair',
        explanation:
          'Public key (e=17, n=3233) is shared openly. Private key (d=2753, n=3233) is kept secret.',
        formula: 'Public key: (e=17, n=3233)\nPrivate key: (d=2753, n=3233)',
        diagramType: 'keypair',
      },
      {
        id: 'encrypt',
        title: 'Encryption: c = m^e mod n',
        explanation:
          'To encrypt message m (as an integer), compute c = m^e mod n using square-and-multiply. Example: "H"=72, c = 72^17 mod 3233 = 3000.',
        formula: 'c = m^e mod n = 72^17 mod 3233 = 3000',
        diagramType: 'squaremul',
      },
      {
        id: 'decrypt',
        title: 'Decryption: m = c^d mod n',
        explanation:
          'Only the private key holder can decrypt: m = c^d mod n. Example: 3000^2753 mod 3233 = 72 = "H".',
        formula: 'm = c^d mod n = 3000^2753 mod 3233 = 72  ("H")',
        diagramType: 'squaremul',
      },
      {
        id: 'sign',
        title: 'Digital Signatures',
        explanation:
          'Sign: s = hash(m)^d mod n (using private key). Verify: s^e mod n = hash(m) (using public key). Proves origin and integrity.',
        formula: 's = H(m)^d mod n  (sign)\nverify: s^e mod n =? H(m)',
        diagramType: 'sign',
      },
      {
        id: 'oaep',
        title: 'OAEP Padding (Real RSA)',
        explanation:
          'Textbook RSA without padding is vulnerable (deterministic, small-message attacks). Real RSA-OAEP uses probabilistic padding with SHA-256, preventing all known attacks.',
        formula: 'ciphertext = RSA_OAEP_Encrypt(m, pubKey, SHA-256)',
        diagramType: 'oaep',
      },
    ],
    flow: [
      { id: 'msg', label: 'Message m', type: 'input' },
      { id: 'pubkey', label: 'Public Key (e, n)', type: 'input' },
      { id: 'enc', label: 'c = m^e mod n', type: 'process' },
      { id: 'ct', label: 'Ciphertext c', type: 'output' },
      { id: 'privkey', label: 'Private Key (d, n)', type: 'input' },
      { id: 'dec', label: 'm = c^d mod n', type: 'process' },
      { id: 'msg2', label: 'Message m (recovered)', type: 'output' },
    ],
  },

  sha256: {
    id: 'sha256',
    name: 'SHA-256',
    fullName: 'SHA-256 (Secure Hash Algorithm 256-bit)',
    icon: 'hash',
    designer: 'NSA (National Security Agency)',
    standard: 'FIPS 180-4',
    year: 2001,
    description:
      'SHA-256 is a cryptographic hash function that produces a fixed 256-bit (32-byte) digest from any input. It is deterministic, one-way, and NOT reversible. SHA-256 is used for data integrity verification, digital signatures, and proof-of-work — never for encryption or decryption.',
    keyFacts: [
      '256-bit (64 hex char) fixed-size output',
      '64 compression rounds per 512-bit block',
      'Deterministic: same input always gives same digest',
      'One-way: cannot reverse a digest to find input',
      'Avalanche effect: 1-bit change ≈ 50% output bits flip',
      'NOT encryption — has no key, cannot be "decrypted"',
    ],
    realUses: [
      'TLS certificate fingerprints',
      'Git commit hashes',
      'Bitcoin proof-of-work',
      'Password hashing base (use PBKDF2/bcrypt/Argon2)',
      'HMAC-SHA256 for message authentication',
      'Digital signature schemes (RSA-SHA256, ECDSA)',
    ],
    steps: [
      {
        id: 'padding',
        title: 'Message Padding',
        explanation:
          'A 1-bit (0x80) is appended, then zeros, then the original bit length as a 64-bit big-endian integer. The result is a multiple of 512 bits.',
        formula: 'padded = msg || 0x80 || 0x00...0x00 || len_64BE',
        diagramType: 'padding',
      },
      {
        id: 'blocks',
        title: '512-bit Block Parsing',
        explanation:
          'The padded message is split into 512-bit (64-byte) blocks. Each block is treated as 16 big-endian 32-bit words W[0..15].',
        formula: 'W[i] = block_bytes[i·4 .. (i+1)·4]  (big-endian), i ∈ {0..15}',
        diagramType: 'blocks',
      },
      {
        id: 'schedule',
        title: 'Message Schedule W[0..63]',
        explanation:
          'The 16 original words are expanded to 64 words using the σ0 and σ1 rotation-shift functions. This creates data-dependent diffusion.',
        formula: 'W[i] = σ1(W[i−2]) + W[i−7] + σ0(W[i−15]) + W[i−16]  (mod 2^32)',
        diagramType: 'schedule',
      },
      {
        id: 'init',
        title: 'Initialize Registers a–h',
        explanation:
          'Eight 32-bit registers a–h are initialized to H0–H7: the first 32 bits of the fractional parts of the square roots of the first 8 primes.',
        formula: 'a=H0=0x6a09e667, b=H1=0xbb67ae85, ..., h=H7=0x5be0cd19',
        diagramType: 'registers',
      },
      {
        id: 'rounds',
        title: '64 Compression Rounds',
        explanation:
          'For each round t: T1 = h + Σ1(e) + Ch(e,f,g) + K[t] + W[t]; T2 = Σ0(a) + Maj(a,b,c); registers rotate: a=T1+T2, e=d+T1, others shift.',
        formula: 'T1 = h + Σ1(e) + Ch(e,f,g) + K[t] + W[t]\nT2 = Σ0(a) + Maj(a,b,c)\na=T1+T2, b=a, c=b, d=c, e=d+T1, f=e, g=f, h=g',
        diagramType: 'compression',
      },
      {
        id: 'ch-maj',
        title: 'Ch and Maj Functions',
        explanation:
          'Ch(e,f,g) = (e AND f) XOR (NOT e AND g) — "choose" f or g based on e. Maj(a,b,c) = (a AND b) XOR (a AND c) XOR (b AND c) — majority vote.',
        formula: 'Ch(e,f,g)  = (e ∧ f) ⊕ (¬e ∧ g)\nMaj(a,b,c) = (a ∧ b) ⊕ (a ∧ c) ⊕ (b ∧ c)',
        diagramType: 'logic',
      },
      {
        id: 'update',
        title: 'Update Hash State',
        explanation:
          'After 64 rounds, add each register to the initial hash value for this block (mod 2^32). This is the Davies-Meyer construction.',
        formula: 'H0 += a, H1 += b, H2 += c, H3 += d, H4 += e, H5 += f, H6 += g, H7 += h  (mod 2^32)',
        diagramType: 'update',
      },
      {
        id: 'output',
        title: 'Hash Digest',
        explanation:
          'After all blocks are processed, the eight 32-bit values H0–H7 are concatenated to form the 256-bit (64 hex character) digest.',
        formula: 'digest = H0 || H1 || H2 || H3 || H4 || H5 || H6 || H7',
        diagramType: 'output',
      },
      {
        id: 'avalanche',
        title: 'Avalanche Effect',
        explanation:
          'Changing even 1 bit of the input causes approximately 50% of the 256 output bits to change. This is a critical security property.',
        formula: 'Δinput = 1 bit  →  Δoutput ≈ 128 bits (50%)',
        diagramType: 'avalanche',
      },
      {
        id: 'oneway',
        title: 'One-Way Property (NOT Encryption)',
        explanation:
          'SHA-256 is irreversible by design. Given a digest, finding the input requires 2^256 operations (preimage resistance). It has no key — it is a hash function, not encryption.',
        formula: 'Given H(m), finding m requires O(2^256) operations\n(computationally infeasible)',
        diagramType: 'oneway',
      },
    ],
    flow: [
      { id: 'msg', label: 'Message', type: 'input' },
      { id: 'pad', label: 'Padding', type: 'process' },
      { id: 'parse', label: '512-bit Blocks', type: 'process' },
      { id: 'compress', label: '64 Rounds\nCompression', type: 'process' },
      { id: 'update', label: 'Update\nHash State', type: 'process' },
      { id: 'digest', label: '256-bit Digest', type: 'output' },
    ],
  },
}

export const AES_CTR_INFO: AlgorithmInfo = {
  id: 'aes',
  name: 'AES-CTR',
  fullName: 'Advanced Encryption Standard — Counter Mode (CTR)',
  icon: 'shield-check',
  designer: 'Whitfield Diffie & Martin Hellman (mode); NIST SP 800-38A',
  standard: 'FIPS 197 + NIST SP 800-38A',
  year: 2001,
  description:
    'AES-CTR transforms the AES block cipher into a parallel, high-speed stream cipher. Instead of encrypting plaintext blocks directly, CTR encrypts incrementing 128-bit Counter Blocks (12-byte Nonce || 4-byte Counter) using standard forward AES encryption to generate a pseudorandom keystream, which is then XORed with the plaintext — requiring zero padding and no inverse cipher operations for decryption.',
  keyFacts: [
    'Turns AES block cipher into a stream cipher (no PKCS#7 padding needed)',
    '128-bit Counter Block = 12-byte (96-bit) Nonce || 4-byte (32-bit) Counter',
    'Uses ONLY forward AES Encryption for both encryption AND decryption',
    'Never requires InvSubBytes, InvShiftRows, or InvMixColumns',
    'Fully parallelizable & random-access (independent counter blocks per block i)',
    'Critical rule: NEVER reuse the same (Key, Nonce) pair twice',
  ],
  realUses: [
    'High-throughput TLS 1.3 & QUIC network packet encryption (basis of AES-GCM)',
    'Full-disk and cloud storage encryption with random block seek access',
    'IPsec VPN tunnels and SSH encrypted transport sessions',
    'Disk/video streaming where partial or arbitrary-length blocks appear',
    'Hardware-accelerated AES-NI multi-block parallel encryption pipelines',
  ],
  steps: [
    {
      id: 'ctr-block-division',
      title: 'Plaintext Division into Blocks (No Padding)',
      explanation:
        'Arbitrary-length plaintext bytes are split sequentially into 16-byte (128-bit) segments P₁, P₂, ..., Pₙ. Unlike ECB, if the final block Pₙ is shorter than 16 bytes, only the matching number of leading keystream bytes are used — eliminating PKCS#7 padding.',
      formula: 'P = P₁ || P₂ || ... || Pₙ  where |Pᵢ| = 16 B (1 ≤ |Pₙ| ≤ 16 B, no padding)',
      diagramType: 'bytes',
    },
    {
      id: 'ctr-nonce-counter',
      title: 'Nonce & Counter Block Construction',
      explanation:
        'Each block pairs a unique 12-byte (96-bit) Nonce ("number used once") with a 4-byte (32-bit) big-endian Counter to form a 16-byte (128-bit) Counter Block. The nonce remains constant across blocks of the same message, while changing every encryption so identical plaintexts yield distinct ciphertexts.',
      formula: 'Counter_i = Nonce (96 bits) || CounterValue_i (32-bit big-endian)  [16 bytes total]',
      diagramType: 'grid',
    },
    {
      id: 'ctr-increment',
      title: 'Counter Incrementing Across Blocks',
      explanation:
        'For each subsequent block i = 1, 2, ..., N, the 32-bit counter increments by 1 modulo 2³². Because each Counter_i depends only on the block index i (never on previous ciphertext blocks), all N counter blocks can be prepared independently in parallel.',
      formula: 'CounterValue_i = (Counter₀ + (i − 1)) mod 2³²',
      diagramType: 'roundkeys',
    },
    {
      id: 'ctr-aes-encrypt',
      title: 'AES Block Encryption of Each Counter Block',
      explanation:
        'Each Counter_i is fed as the 4×4 initial state matrix alongside the expanded secret cipher key K (128, 192, or 256 bits) into standard forward AES encryption: Initial AddRoundKey followed by 10, 12, or 14 rounds of SubBytes, ShiftRows, MixColumns (omitted in final round), and AddRoundKey.',
      formula: 'E_K(Counter_i) = AES_Encrypt(block = Counter_i, key = K)',
      diagramType: 'rounds',
    },
    {
      id: 'ctr-keystream',
      title: 'Keystream Generation',
      explanation:
        'The 128-bit AES output E_K(Counter_i) is the block\'s pseudorandom Keystream KSᵢ. Even though Counter_i and Counter_{i+1} differ by only 1 bit, AES\'s non-linear S-box and MixColumns avalanche make KSᵢ and KS_{i+1} statistically independent and unpredictable without key K.',
      formula: 'KSᵢ = AES_Encrypt(Nonce || CounterValue_i, K)',
      diagramType: 'sbox',
    },
    {
      id: 'ctr-xor-encrypt',
      title: 'XOR Keystream with Plaintext → Ciphertext',
      explanation:
        'Each plaintext block Pᵢ is XORed byte-by-byte with its corresponding keystream KSᵢ to produce ciphertext Cᵢ. For an incomplete final block of L < 16 bytes, only KSᵢ[0..L−1] is XORed and trailing keystream bytes are discarded.',
      formula: 'Cᵢ = Pᵢ ⊕ KSᵢ = Pᵢ ⊕ AES_Encrypt(Nonce || CounterValue_i, K)',
      diagramType: 'xor',
    },
    {
      id: 'ctr-decryption',
      title: 'CTR Decryption via Forward AES Encryption',
      explanation:
        'To decrypt ciphertext C₁..Cₙ, the receiver uses the identical secret key K, 12-byte Nonce, and Counter₀ to reconstruct Counter_i, runs the EXACT SAME forward AES_Encrypt(Counter_i, K) to regenerate KSᵢ, and XORs Cᵢ ⊕ KSᵢ to recover Pᵢ.',
      formula: 'Pᵢ = Cᵢ ⊕ KSᵢ = (Pᵢ ⊕ KSᵢ) ⊕ KSᵢ = Pᵢ ⊕ 0 = Pᵢ',
      diagramType: 'xor',
    },
    {
      id: 'ctr-no-inverse',
      title: 'Why CTR Never Requires Inverse AES Operations',
      explanation:
        'Because XOR is self-inverse (A ⊕ B ⊕ B = A) and AES encrypts the known Counter_i rather than Pᵢ, decryption never needs to invert AES transformations. InvSubBytes, InvShiftRows, and InvMixColumns are completely unnecessary, reducing hardware/code footprint.',
      formula: 'Encrypt & Decrypt both call forward AES_Encrypt(K, Counter_i) only — ZERO inverse cipher',
      diagramType: 'rounds',
    },
    {
      id: 'ctr-advantages',
      title: 'Advantages, Parallelism & Nonce Security Rule',
      explanation:
        'CTR supports parallel multi-core encryption/decryption, precomputation of keystreams before plaintext arrives, and O(1) random-access decryption of any block i. However, reusing the same Nonce with the same key exposes P₁ ⊕ P₂ = C₁ ⊕ C₂, completely breaking confidentiality.',
      formula: 'If Nonce reused: C₁ ⊕ C₂ = (P₁ ⊕ KS) ⊕ (P₂ ⊕ KS) = P₁ ⊕ P₂  (FATAL LEAK)',
      diagramType: 'matrix',
    },
  ],
  flow: [
    { id: 'nonce', label: 'Nonce (12 B)\n+ Counter (4 B)', type: 'input' },
    { id: 'ctr-blk', label: 'Counter Block i\n(128-bit)', type: 'process' },
    { id: 'aes-enc', label: 'AES Encrypt(K)\n(Forward Only)', type: 'process' },
    { id: 'ks', label: 'Keystream KSᵢ', type: 'process' },
    { id: 'xor', label: '⊕ Plaintext Pᵢ\n(or Ciphertext Cᵢ)', type: 'process' },
    { id: 'out', label: 'Ciphertext Cᵢ\n(or Plaintext Pᵢ)', type: 'output' },
  ],
}
