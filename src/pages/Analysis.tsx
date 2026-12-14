import { useState } from 'react'
import { motion } from 'framer-motion'
import { AlgoBadge } from '@/components/ui/AlgoBadge'
import { AESCTRArchitectureDiagram } from '@/components/diagrams/AESCTRArchitectureDiagram'

type AlgoId = 'aes' | 'rsa' | 'sha256'
type AesMode = 'ecb' | 'ctr'

interface DetailedMetric {
  category: string
  icon: string
  title: string
  primaryValue: string
  details: string
  subItems: { label: string; value: string }[]
}

const DETAILED_ANALYSIS: Record<AlgoId, DetailedMetric[]> = {
  aes: [
    {
      category: 'Time Complexity',
      icon: 'fas fa-stopwatch',
      title: 'Block Encryption & Decryption',
      primaryValue: 'O(1) / O(N)',
      details: 'Strict constant-time O(1) per 128-bit block. Overall file processing scales linearly O(N) with message size N.',
      subItems: [
        { label: 'Per-Block Rounds', value: '10 rounds (128-bit) | 12 rounds (192-bit) | 14 rounds (256-bit)' },
        { label: 'Operations / Round', value: 'SubBytes, ShiftRows, MixColumns, AddRoundKey (4 steps)' },
        { label: 'Key Expansion Time', value: 'O(1) precomputation (44 words for 128-bit, 60 for 256-bit)' },
        { label: 'Decryption Speed', value: 'Symmetric computational cost (InvSubBytes, InvShiftRows, InvMixColumns)' },
      ],
    },
    {
      category: 'Space Complexity',
      icon: 'fas fa-memory',
      title: 'State & Key Schedule Memory',
      primaryValue: 'O(1) Constant',
      details: 'Extremely lightweight footprint suitable for high-speed embedded microcontrollers, smart cards, and server CPUs.',
      subItems: [
        { label: 'State Matrix', value: '16 bytes (4×4 array of GF(2^8) elements)' },
        { label: 'Expanded Key Schedule', value: '176 bytes (AES-128) | 208 bytes (AES-192) | 240 bytes (AES-256)' },
        { label: 'Static S-Box Table', value: '256 bytes static lookup (or computed on-the-fly via algebraic affine map)' },
        { label: 'Working Auxiliary Space', value: '< 512 bytes total RAM consumption' },
      ],
    },
    {
      category: 'Security Level',
      icon: 'fas fa-shield-halved',
      title: 'Cryptographic Strength & Quantum Margin',
      primaryValue: '128 / 192 / 256 Bits',
      details: 'Gold standard symmetric cipher ratified by NIST FIPS 197. Used globally for Top Secret classification.',
      subItems: [
        { label: 'Classical Attack Cost', value: '2^128 operations (AES-128) | 2^256 operations (AES-256)' },
        { label: 'Quantum Vulnerability', value: 'Grover algorithm halves key space: AES-256 retains 128-bit quantum security' },
        { label: 'Linear / Differential Bias', value: 'Zero practical differential or linear cryptanalysis trails across 10+ rounds' },
        { label: 'Padding Defense', value: 'PKCS#7 padding validation ensures 16-byte block boundary integrity' },
      ],
    },
    {
      category: 'Performance',
      icon: 'fas fa-bolt',
      title: 'Throughput & Hardware Acceleration',
      primaryValue: '~1.5 – 4.5 GB/s',
      details: 'Unmatched throughput when utilizing hardware-assisted CPU instruction extensions (Intel AES-NI & ARMv8 Cryptography).',
      subItems: [
        { label: 'Hardware Acceleration', value: 'AES-NI native instructions (AESENC, AESENCLAST, AESDEC)' },
        { label: 'Cycle Count', value: '~0.6 to 1.3 cycles per byte on modern x86-64 microarchitectures' },
        { label: 'Software-Only Speed', value: '~150 – 350 MB/s utilizing optimized 32-bit T-tables' },
        { label: 'Parallelizability', value: 'Full block parallelizability across multi-core CPUs in CTR/GCM modes' },
      ],
    },
  ],
  rsa: [
    {
      category: 'Time Complexity',
      icon: 'fas fa-stopwatch',
      title: 'Modular Exponentiation & Key Generation',
      primaryValue: 'O(k²) – O(k³)',
      details: 'Heavy computational cost scaling with key modulus length k in bits (k = 2048, 3072, 4096).',
      subItems: [
        { label: 'Encryption c = m^e mod n', value: 'O(k²) fast modular exponentiation (e = 65537 has Hamming weight 2)' },
        { label: 'Decryption m = c^d mod n', value: 'O(k³) intensive exponentiation with full-length private exponent d' },
        { label: 'Decryption with CRT', value: '4x speedup using Chinese Remainder Theorem mod p and q' },
        { label: 'Key Generation', value: 'O(k⁴) Miller-Rabin prime test candidate filtering & Extended GCD' },
      ],
    },
    {
      category: 'Space Complexity',
      icon: 'fas fa-memory',
      title: 'BigInteger Modulus & Keys Memory',
      primaryValue: 'O(k) Linear',
      details: 'Requires high-precision multi-word BigInteger buffers to hold large prime integers and totient factors.',
      subItems: [
        { label: 'Modulus n = p × q', value: '256 bytes (2048-bit) | 384 bytes (3072-bit) | 512 bytes (4096-bit)' },
        { label: 'Public Exponent e', value: '4 bytes (65537 = 0x010001)' },
        { label: 'Private Exponent d', value: 'Same size as modulus n (256 – 512 bytes)' },
        { label: 'Working Register RAM', value: '~2 KB to 8 KB BigNumber scratchpad memory' },
      ],
    },
    {
      category: 'Security Level',
      icon: 'fas fa-shield-halved',
      title: 'Integer Factorization Hardness',
      primaryValue: '~112 – 144 Bits',
      details: 'Security rests entirely on the mathematical hardness of the Factoring Problem for large semiprime integers n.',
      subItems: [
        { label: 'RSA-2048 Security', value: '~112 bits equivalence against General Number Field Sieve (GNFS)' },
        { label: 'RSA-3072 Security', value: '~128 bits equivalence (NIST post-2030 standard recommendation)' },
        { label: 'Quantum Vulnerability', value: 'Broken in polynomial time O(k³) by Shor\'s quantum algorithm' },
        { label: 'Padding Necessity', value: 'OAEP (Optimal Asymmetric Encryption Padding) required to prevent oracle attacks' },
      ],
    },
    {
      category: 'Performance',
      icon: 'fas fa-bolt',
      title: 'Throughput & Transaction Latency',
      primaryValue: '~10 – 60 KB/s',
      details: 'Deliberately slow asymmetric mathematics; designed exclusively for key encapsulation and digital signatures, never bulk data.',
      subItems: [
        { label: 'Encryption Latency', value: '~0.1 to 0.4 ms per block (2,500 – 10,000 ops/sec)' },
        { label: 'Decryption Latency', value: '~2.5 to 8.0 ms per block (120 – 400 ops/sec)' },
        { label: 'Key Generation Time', value: '~50 ms to 1.5 seconds depending on entropy source and prime verification' },
        { label: 'Max Plaintext Block', value: 'Max payload strictly capped at modulus size minus padding (214 bytes for RSA-2048 OAEP)' },
      ],
    },
  ],
  sha256: [
    {
      category: 'Time Complexity',
      icon: 'fas fa-stopwatch',
      title: 'Message Chunk Compression',
      primaryValue: 'O(N) Linear',
      details: 'Strictly linear with input message size N. Processes exactly one 512-bit (64-byte) block at a time through 64 compression rounds.',
      subItems: [
        { label: 'Rounds per Block', value: '64 rounds utilizing bitwise boolean operations (Ch, Maj, Σ0, Σ1)' },
        { label: 'Message Schedule Expansion', value: 'Expands 16 32-bit input words into 64 words via σ0 and σ1' },
        { label: 'One-Way Property', value: 'Non-invertible; no inverse mathematical operation exists' },
        { label: 'State Accumulation', value: '8 32-bit addition operations mod 2^32 at the end of each block' },
      ],
    },
    {
      category: 'Space Complexity',
      icon: 'fas fa-memory',
      title: 'State Registers & Word Buffer',
      primaryValue: 'O(1) Constant',
      details: 'Fixed, minute memory requirement making it ideal for streaming checksums, hardware wallets, and network routers.',
      subItems: [
        { label: 'Internal State (A..H)', value: '32 bytes (8× 32-bit unsigned integers)' },
        { label: 'Message Schedule W[0..63]', value: '256 bytes (64× 32-bit words buffer)' },
        { label: 'Output Digest Size', value: 'Exactly 256 bits (32 bytes = 64 hexadecimal characters)' },
        { label: 'Buffer Allocation', value: 'Single 64-byte FIFO stream window buffer' },
      ],
    },
    {
      category: 'Security Level',
      icon: 'fas fa-shield-halved',
      title: 'Collision & Preimage Resistance',
      primaryValue: '128 / 256 Bits',
      details: 'Cryptographically secure one-way hash ratified by NIST FIPS 180-4. Backbone of Bitcoin, TLS 1.3, and digital signatures.',
      subItems: [
        { label: 'Preimage Resistance (First)', value: '2^256 operations required to invert H(m) back to m' },
        { label: 'Second Preimage Resistance', value: '2^256 operations to find m\' != m such that H(m\') = H(m)' },
        { label: 'Collision Resistance', value: '2^128 operations via Birthday Paradox (infeasible for classical computers)' },
        { label: 'Quantum Margin (Grover)', value: '~85-bit collision security; 128-bit preimage security' },
      ],
    },
    {
      category: 'Performance',
      icon: 'fas fa-bolt',
      title: 'Streaming Digest Throughput',
      primaryValue: '~450 – 2,800 MB/s',
      details: 'High-speed linear pipeline accelerated by Intel/AMD SHA-NI CPU instructions (SHA256RNDS2, SHA256MSG1, SHA256MSG2).',
      subItems: [
        { label: 'Hardware Accelerated (SHA-NI)', value: '~2,200 to 2,800 MB/s on modern CPUs' },
        { label: 'Pure Software Stream', value: '~400 to 650 MB/s' },
        { label: 'Cycles per Byte', value: '~1.8 to 3.5 cycles/byte with hardware acceleration' },
        { label: 'Avalanche Diffusion', value: '1-bit flip produces ~50% (128 bits) change across the entire digest' },
      ],
    },
  ],
}

const KEY_PROPERTIES: Record<AlgoId, { title: string; desc: string; icon: string }[]> = {
  aes: [
    { title: 'Symmetric Cryptography', desc: 'Identical secret key is used for both forward encryption and reverse decryption.', icon: 'fas fa-key' },
    { title: 'Substitution-Permutation Network', desc: 'Alternates non-linear byte substitution (SubBytes) with linear spatial permutations (ShiftRows, MixColumns).', icon: 'fas fa-network-wired' },
    { title: 'Galois Field GF(2^8) Arithmetic', desc: 'MixColumns multiplications operate in the irreducible polynomial finite field x^8 + x^4 + x^3 + x + 1 (0x11B).', icon: 'fas fa-square-root-variable' },
    { title: 'Full Diffusion & Avalanche', desc: 'After just 2 rounds, every bit of state depends on every bit of plaintext and key, guaranteeing high avalanche.', icon: 'fas fa-shuffle' },
    { title: 'FIPS 197 Standardized', desc: 'Selected by NIST in 2001 after rigorous multi-year worldwide cryptanalysis competition (Rijndael cipher).', icon: 'fas fa-certificate' },
  ],
  rsa: [
    { title: 'Asymmetric Trapdoor Function', desc: 'Forward computation (encryption) is computationally easy; inverse computation is infeasible without secret trapdoor (d).', icon: 'fas fa-door-open' },
    { title: 'Number-Theoretic Foundation', desc: 'Built upon Euler\'s Totient Theorem: m^(e·d) ≡ m (mod n) when e·d ≡ 1 (mod φ(n)).', icon: 'fas fa-calculator' },
    { title: 'Public-Key Separation', desc: 'Public key (e, n) can be distributed openly over untrusted channels while private key (d, n) remains strictly confidential.', icon: 'fas fa-users-viewfinder' },
    { title: 'Multi-Role Capability', desc: 'Simultaneously capable of asymmetric key encapsulation (encryption) and non-repudiable digital signatures.', icon: 'fas fa-signature' },
    { title: 'RFC 8017 / PKCS#1 Compliance', desc: 'Universal internet standard powering TLS certificates, SSH key pairs, and PGP encryption.', icon: 'fas fa-stamp' },
  ],
  sha256: [
    { title: 'One-Way Hash Function', desc: 'Mathematically irreversible compression algorithm. Takes arbitrary length input and maps to a fixed 256-bit output.', icon: 'fas fa-arrow-right-arrow-left' },
    { title: 'Merkle–Damgård with Davies–Meyer', desc: 'Processes messages in sequential 512-bit blocks using feedforward block cipher compression.', icon: 'fas fa-cubes-stacked' },
    { title: 'Deterministic Fingerprint', desc: 'The exact same byte sequence always generates the exact same 64-character hexadecimal digest.', icon: 'fas fa-fingerprint' },
    { title: 'Extreme Avalanche Effect', desc: 'Changing even 1 bit in a multi-gigabyte file produces an unpredictably different 256-bit output digest.', icon: 'fas fa-tornado' },
    { title: 'FIPS 180-4 Standardized', desc: 'Designed by NSA; global integrity verification primitive for blockchains, software distribution, and HMAC.', icon: 'fas fa-shield' },
  ],
}

const AES_CTR_ANALYSIS: DetailedMetric[] = [
  {
    category: 'Time Complexity',
    icon: 'fas fa-stopwatch',
    title: 'Counter Encryption & Stream XOR',
    primaryValue: 'O(1) / O(N)',
    details: 'Constant O(1) AES forward pass per 128-bit counter block and O(N) bytewise XOR across N plaintext/ciphertext bytes. Supports O(1) random-access seek to any block index i.',
    subItems: [
      { label: 'Counter Block Rounds', value: '10 (128-bit) | 12 (192-bit) | 14 (256-bit) — forward AES only' },
      { label: 'Stream Combination', value: 'Single XOR cycle per byte: Cᵢ = Pᵢ ⊕ E_K(Nonce || Counterᵢ)' },
      { label: 'Decryption Time', value: 'Identical forward AES_Encrypt runtime — zero inverse operations' },
      { label: 'Random Access Seek', value: 'Compute Counter_i = Nonce || (Counter₀ + i) independently in O(1)' },
    ],
  },
  {
    category: 'Space Complexity',
    icon: 'fas fa-memory',
    title: 'Keystream & State Footprint',
    primaryValue: 'O(1) Constant',
    details: 'Uses a single 16-byte state matrix for Counter Block encryption plus expanded round keys, with zero PKCS#7 padding buffer growth.',
    subItems: [
      { label: 'Counter Block Size', value: '16 bytes (12-byte Nonce + 4-byte Big-Endian Counter)' },
      { label: 'Expanded Key Schedule', value: '176 B (AES-128) | 208 B (AES-192) | 240 B (AES-256)' },
      { label: 'Inverse Tables Needed', value: '0 bytes (INV_SBOX and InvMixColumns are never loaded)' },
      { label: 'Ciphertext Expansion', value: '0 bytes padding — ciphertext length strictly equals plaintext bytes' },
    ],
  },
  {
    category: 'Security Level',
    icon: 'fas fa-shield-halved',
    title: 'Keystream Unpredictability & Nonce Discipline',
    primaryValue: '128 / 192 / 256 Bits',
    details: 'Transforms FIPS 197 AES into a cryptographically strong pseudorandom keystream generator under NIST SP 800-38A when (Key, Nonce) pairs are never repeated.',
    subItems: [
      { label: 'IND-CPA Guarantee', value: 'Identical plaintexts with fresh nonces produce completely distinct ciphertexts' },
      { label: 'Critical Rule', value: 'NEVER reuse a Nonce under the same key (otherwise C₁ ⊕ C₂ = P₁ ⊕ P₂)' },
      { label: '32-Bit Counter Span', value: '2³² blocks (64 GiB) safely encrypted per unique 96-bit Nonce' },
      { label: 'Integrity Pairing', value: 'CTR provides confidentiality only; pair with GHASH (AES-GCM) or HMAC' },
    ],
  },
  {
    category: 'Performance',
    icon: 'fas fa-bolt',
    title: 'Parallel Pipelining & Precomputation',
    primaryValue: '~2.5 – 6.0+ GB/s',
    details: 'Outperforms chained block modes because every counter block Counter_i is independent, saturating multi-issue AES-NI CPU execution pipelines and SIMD lanes.',
    subItems: [
      { label: 'Parallel Execution', value: 'All N blocks encrypt concurrently across CPU cores/threads' },
      { label: 'Latency Hiding', value: 'Keystreams KSᵢ can be precomputed before plaintext bytes even arrive' },
      { label: 'AES-NI Instruction Set', value: 'Uses encryption instructions only (AESENC / AESENCLAST)' },
      { label: 'Partial Tail Efficiency', value: 'Unused trailing bytes of the final keystream block are simply truncated' },
    ],
  },
]

const AES_CTR_KEY_PROPERTIES: { title: string; desc: string; icon: string }[] = [
  {
    title: 'Introduction to AES-CTR',
    desc: 'Counter Mode (CTR) turns the deterministic AES block cipher into a synchronous stream cipher by encrypting incrementing counter blocks rather than plaintext directly.',
    icon: 'fas fa-stream',
  },
  {
    title: '12-Byte Nonce + 4-Byte Counter',
    desc: 'Each 16-byte input block concatenates a unique 96-bit Nonce (constant per message) with a 32-bit Big-Endian Counter that increments +1 per block.',
    icon: 'fas fa-hashtag',
  },
  {
    title: 'Forward-Only AES Rounds',
    desc: 'Every counter block passes through SubBytes, ShiftRows, MixColumns, and AddRoundKey — yielding an unpredictable 16-byte keystream block.',
    icon: 'fas fa-gears',
  },
  {
    title: 'XOR Stream Transformation',
    desc: 'Encryption computes Plaintext ⊕ Keystream = Ciphertext byte-by-byte. Because XOR is self-inverse, identical plaintexts never collide when nonces differ.',
    icon: 'fas fa-circle-plus',
  },
  {
    title: 'No Inverse Cipher Needed',
    desc: 'CTR decryption executes the EXACT SAME forward AES Encryption on each Counter Block to regenerate the identical keystream, omitting InvSubBytes/InvMixColumns.',
    icon: 'fas fa-arrows-rotate',
  },
  {
    title: 'Zero Padding Overhead',
    desc: 'If the final plaintext block has L < 16 bytes, only the first L bytes of the keystream are XORed — no PKCS#7 padding bytes are added or stripped.',
    icon: 'fas fa-scissors',
  },
]

export default function Analysis() {
  const [algo, setAlgo] = useState<AlgoId>('aes')
  const [aesMode, setAesMode] = useState<AesMode>('ecb')

  const activeMetrics = algo === 'aes' && aesMode === 'ctr' ? AES_CTR_ANALYSIS : DETAILED_ANALYSIS[algo]
  const activeProperties = algo === 'aes' && aesMode === 'ctr' ? AES_CTR_KEY_PROPERTIES : KEY_PROPERTIES[algo]

  return (
    <div className="min-h-screen py-20 px-4">
      <div className="max-w-6xl mx-auto space-y-12">

        {/* Section Header */}
        <div className="text-center space-y-3">
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono tracking-widest font-semibold"
            style={{
              background: 'rgba(0, 245, 160, 0.08)',
              border: '1px solid rgba(0, 245, 160, 0.35)',
              color: '#00f5a0',
            }}
          >
            <i className="fas fa-chart-column" aria-hidden="true" />
            <span>ALGORITHM ARCHITECTURAL METRICS</span>
          </div>
          <h1 className="text-white text-3xl md:text-5xl font-extrabold tracking-tight">
            Cryptographic Analysis
          </h1>
          <p className="text-[#94b8b0] text-sm md:text-base font-ui max-w-2xl mx-auto">
            Rigorous mathematical analysis of Time Complexity, Space Complexity, Security Level, Performance, and Key Properties across AES, RSA, and SHA-256.
          </p>
        </div>

        {/* Algorithm Tabs */}
        <div className="flex flex-col items-center gap-3">
          <div
            className="inline-flex rounded-full p-1"
            style={{ background: '#061B16', border: '1px solid #126B55' }}
            role="tablist"
          >
            {(['aes', 'rsa', 'sha256'] as AlgoId[]).map(id => (
              <button
                key={id}
                role="tab"
                aria-selected={algo === id}
                onClick={() => setAlgo(id)}
                className="relative px-6 py-2 rounded-full font-mono text-sm font-semibold transition-colors min-h-[44px]"
                style={{ color: algo === id ? '#020B09' : '#A3C9BA', zIndex: 1 }}
              >
                {algo === id && (
                  <motion.span
                    layoutId="analysis-tab-pill"
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'linear-gradient(135deg, #00DDAA, #00FFC3)', zIndex: -1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                {id === 'aes' ? 'AES (128/192/256)' : id === 'rsa' ? 'RSA Asymmetric' : 'SHA-256 Hash'}
              </button>
            ))}
          </div>

          {/* AES Mode Switcher inside existing AES section */}
          {algo === 'aes' && (
            <div
              className="inline-flex rounded-full p-1"
              style={{ background: '#061B16', border: '1px solid #126B55' }}
              role="tablist"
              aria-label="Select AES mode"
            >
              {(['ecb', 'ctr'] as const).map(mode => (
                <button
                  key={mode}
                  role="tab"
                  aria-selected={aesMode === mode}
                  onClick={() => setAesMode(mode)}
                  className="relative px-5 py-1.5 rounded-full font-mono text-xs font-semibold transition-colors"
                  style={{ color: aesMode === mode ? '#020B09' : '#A3C9BA', zIndex: 1 }}
                >
                  {aesMode === mode && (
                    <motion.span
                      layoutId="analysis-aes-mode-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'linear-gradient(135deg, #00DDAA, #00FFC3)', zIndex: -1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  {mode === 'ecb' ? 'AES-ECB Mode' : 'AES-CTR Mode'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Badge */}
        <div className="flex justify-center">
          <AlgoBadge algorithm={algo} size="lg" animated />
        </div>

        {/* =========================================================================
             CORE METRIC CARDS (Time, Space, Security, Performance)
             ========================================================================= */}
        <section aria-labelledby="core-metrics-heading">
          <h2 id="core-metrics-heading" className="text-white text-xl font-bold font-display mb-6 flex items-center gap-2">
            <i className="fas fa-microchip text-[#00f5a0]" aria-hidden="true" />
            <span>
              {algo === 'aes' && aesMode === 'ctr'
                ? 'AES-CTR Performance & Complexity Benchmarks'
                : 'Core Performance & Complexity Benchmarks'}
            </span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeMetrics.map((metric, i) => (
              <motion.div
                key={metric.category}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: i * 0.08 }}
                className="glass-card p-6 rounded-2xl flex flex-col justify-between transition-all duration-300 relative group overflow-hidden"
                style={{ borderColor: 'rgba(0, 245, 160, 0.28)' }}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#00f5a0]/5 rounded-full blur-2xl group-hover:bg-[#00f5a0]/15 transition-all pointer-events-none" />

                <div>
                  {/* Top Category Header */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wider text-[#00f5a0] bg-[#00f5a0]/10 border border-[#00f5a0]/30">
                      <i className={metric.icon} aria-hidden="true" />
                      {metric.category}
                    </span>
                    <span className="text-[#5e857e] text-xs font-mono">FIPS / RFC COMPLIANT</span>
                  </div>

                  {/* Primary Value Highlight */}
                  <h3 className="text-white text-2xl md:text-3xl font-black font-display text-glow mb-1">
                    {metric.primaryValue}
                  </h3>
                  <div className="text-[#00dfa2] text-xs font-mono font-bold mb-3 uppercase tracking-wider">
                    {metric.title}
                  </div>
                  <p className="text-[#94b8b0] text-xs leading-relaxed font-ui mb-5">
                    {metric.details}
                  </p>
                </div>

                {/* Breakdown Sub-Items */}
                <div className="space-y-2 pt-4 border-t border-[rgba(0,245,160,0.18)]">
                  {metric.subItems.map(sub => (
                    <div key={sub.label} className="flex justify-between items-start gap-4 text-xs font-mono">
                      <span className="text-[#749b95] flex-shrink-0">{sub.label}:</span>
                      <span className="text-white text-right font-medium">{sub.value}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* =========================================================================
             KEY PROPERTIES SECTION
             ========================================================================= */}
        <section aria-labelledby="key-properties-heading">
          <h2 id="key-properties-heading" className="text-white text-xl font-bold font-display mb-6 flex items-center gap-2">
            <i className="fas fa-shield-halved text-[#00f5a0]" aria-hidden="true" />
            <span>Mathematical & Structural Key Properties</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeProperties.map(prop => (
              <div
                key={prop.title}
                className="glass-card p-6 rounded-2xl flex flex-col gap-3 transition-all duration-300 hover:border-[#00f5a0]"
                style={{ borderColor: 'rgba(0, 245, 160, 0.2)' }}
              >
                <div className="w-10 h-10 rounded-xl bg-[#00f5a0]/10 border border-[#00f5a0]/30 flex items-center justify-center text-[#00f5a0]">
                  <i className={`${prop.icon} text-base`} aria-hidden="true" />
                </div>
                <h3 className="text-white font-bold text-base font-display">
                  {prop.title}
                </h3>
                <p className="text-[#94b8b0] text-xs leading-relaxed font-ui">
                  {prop.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* =========================================================================
             AES-CTR FULL ARCHITECTURAL, SECURITY & WORKFLOW ANALYSIS
             ========================================================================= */}
        {algo === 'aes' && aesMode === 'ctr' && (
          <div className="space-y-10">
            {/* 1. Architecture Mechanism + Step-by-Step Encrypt & Decrypt */}
            <section aria-labelledby="ctr-mechanics-heading" className="space-y-6">
              <h2 id="ctr-mechanics-heading" className="text-white text-xl font-bold font-display flex items-center gap-2">
                <i className="fas fa-diagram-project text-[#00f5a0]" aria-hidden="true" />
                <span>Counter Mode (CTR) Execution Mechanics &amp; Padding Rules</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Encryption Workflow Steps */}
                <div className="glass-card p-6 rounded-2xl space-y-4 border border-[rgba(0,245,160,0.28)]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold text-[#00f5a0] bg-[#00f5a0]/10 border border-[#00f5a0]/30">
                      <i className="fas fa-lock" aria-hidden="true" /> STEP-BY-STEP ENCRYPTION
                    </span>
                    <span className="font-mono text-[11px] text-[#749b95]">Cᵢ = Pᵢ ⊕ E_K(Nonce || Ctrᵢ)</span>
                  </div>
                  <ol className="space-y-2.5 text-xs font-ui text-[#94b8b0] list-decimal pl-4">
                    <li>
                      <strong className="text-white">Divide Plaintext (No Padding):</strong> Split plaintext P into 16-byte chunks P₁…Pₙ. If |Pₙ| &lt; 16 bytes, keep exact byte length with zero PKCS#7 padding.
                    </li>
                    <li>
                      <strong className="text-white">Construct Counter Block:</strong> Concatenate unique 12-byte Nonce with 4-byte Big-Endian Counter₀ + (i − 1) to form 16-byte Counter Block CBᵢ.
                    </li>
                    <li>
                      <strong className="text-white">Run AES Internal Rounds:</strong> Feed CBᵢ through forward AES-128/192/256 (Initial AddRoundKey + rounds of SubBytes, ShiftRows, MixColumns, AddRoundKey).
                    </li>
                    <li>
                      <strong className="text-white">Extract Keystream KSᵢ:</strong> The resulting 16-byte AES output block is the keystream KSᵢ (AES encrypts Counterᵢ, never Pᵢ directly).
                    </li>
                    <li>
                      <strong className="text-white">XOR &amp; Truncate Tail:</strong> Compute Cᵢ = Pᵢ ⊕ KSᵢ byte-by-byte. For partial block Pₙ, XOR only |Pₙ| leading bytes and discard excess keystream bytes.
                    </li>
                  </ol>
                </div>

                {/* Decryption Workflow Steps */}
                <div className="glass-card p-6 rounded-2xl space-y-4 border border-[rgba(0,245,160,0.28)]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold text-[#00dfa2] bg-[#00dfa2]/10 border border-[#00dfa2]/30">
                      <i className="fas fa-unlock" aria-hidden="true" /> STEP-BY-STEP DECRYPTION
                    </span>
                    <span className="font-mono text-[11px] text-[#749b95]">Pᵢ = Cᵢ ⊕ E_K(Nonce || Ctrᵢ)</span>
                  </div>
                  <ol className="space-y-2.5 text-xs font-ui text-[#94b8b0] list-decimal pl-4">
                    <li>
                      <strong className="text-white">Obtain Nonce &amp; Counter₀:</strong> Receiver receives ciphertext C alongside the exact 12-byte Nonce and initial Counter₀ used during encryption.
                    </li>
                    <li>
                      <strong className="text-white">Reconstruct Counter Blocks:</strong> Build the identical sequence CBᵢ = Nonce || (Counter₀ + i − 1) for every block index i.
                    </li>
                    <li>
                      <strong className="text-white">Regenerate Keystream via Forward AES:</strong> Execute forward <code className="text-[#00f5a0]">AES_Encrypt(CBᵢ, K)</code> — never InvSubBytes, InvShiftRows, or InvMixColumns.
                    </li>
                    <li>
                      <strong className="text-white">Self-Inverse XOR Recovery:</strong> Compute Pᵢ = Cᵢ ⊕ KSᵢ = (Pᵢ ⊕ KSᵢ) ⊕ KSᵢ = Pᵢ.
                    </li>
                    <li>
                      <strong className="text-white">No Unpadding Step:</strong> Recovered UTF-8 plaintext immediately matches original length without padding validation.
                    </li>
                  </ol>
                </div>
              </div>

              {/* Interactive Encryption & Decryption Architecture Diagram */}
              <AESCTRArchitectureDiagram />
            </section>

            {/* 2. Advantages, Limitations & Security Considerations */}
            <section aria-labelledby="ctr-security-heading" className="space-y-6">
              <h2 id="ctr-security-heading" className="text-white text-xl font-bold font-display flex items-center gap-2">
                <i className="fas fa-triangle-exclamation text-[#00f5a0]" aria-hidden="true" />
                <span>Advantages, Limitations &amp; Critical Security Considerations</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass-card p-6 rounded-2xl space-y-3 border border-[rgba(0,245,160,0.28)]">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold text-[#00f5a0] bg-[#00f5a0]/10 border border-[#00f5a0]/30">
                    <i className="fas fa-circle-check" aria-hidden="true" /> ADVANTAGES
                  </span>
                  <ul className="space-y-2 text-xs font-ui text-[#94b8b0] list-disc pl-4">
                    <li><strong className="text-white">Full Parallelism:</strong> All blocks encrypt and decrypt independently, unlocking multi-core and GPU throughput.</li>
                    <li><strong className="text-white">Zero Padding &amp; Exact Length:</strong> Ciphertext never grows past plaintext length, preventing padding oracle attacks completely.</li>
                    <li><strong className="text-white">Precomputable Keystream:</strong> Keystream blocks can be computed ahead of time to minimize live latency.</li>
                    <li><strong className="text-white">Random Block Seek:</strong> Any arbitrary byte offset can be decrypted directly by deriving its counter index i = ⌊offset / 16⌋.</li>
                    <li><strong className="text-white">Minimal Hardware Circuitry:</strong> Only AES encryption circuitry is required; inverse S-box and InvMixColumns are unnecessary.</li>
                  </ul>
                </div>

                <div className="glass-card p-6 rounded-2xl space-y-3 border border-[#D64550]/40">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold text-[#D64550] bg-[#D64550]/10 border border-[#D64550]/40">
                    <i className="fas fa-shield-virus" aria-hidden="true" /> LIMITATIONS &amp; SECURITY RISKS
                  </span>
                  <ul className="space-y-2 text-xs font-ui text-[#94b8b0] list-disc pl-4">
                    <li><strong className="text-white">Catastrophic Nonce Reuse ("Many-Time Pad"):</strong> Reusing (Key, Nonce) emits identical keystreams, allowing attackers to compute <code className="text-[#D64550]">C₁ ⊕ C₂ = P₁ ⊕ P₂</code>.</li>
                    <li><strong className="text-white">Ciphertext Malleability:</strong> Flipping bit j in Cᵢ flips bit j in decrypted Pᵢ without key knowledge — raw CTR lacks integrity checks.</li>
                    <li><strong className="text-white">Authenticated Mode Recommendation:</strong> Real protocols pair CTR with GHASH authentication (<strong className="text-[#00f5a0]">AES-GCM</strong>) or HMAC-SHA256.</li>
                    <li><strong className="text-white">Counter Overflow Bound:</strong> A 32-bit counter wraps after 2³² blocks (64 GiB); rotate Key or Nonce strictly before wraparound.</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 3. Verified Practical Worked Example */}
            <section aria-labelledby="ctr-example-heading" className="space-y-4">
              <h2 id="ctr-example-heading" className="text-white text-xl font-bold font-display flex items-center gap-2">
                <i className="fas fa-terminal text-[#00f5a0]" aria-hidden="true" />
                <span>Verified AES-128-CTR Worked Hexadecimal Example (18 Bytes, No Padding)</span>
              </h2>

              <div className="glass-card p-6 rounded-2xl border border-[rgba(0,245,160,0.3)] space-y-4 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-bg2 border border-border">
                    <span className="text-[10px] text-[#749b95] uppercase block">Plaintext (18 UTF-8 Bytes)</span>
                    <span className="text-white font-bold break-all">"Hello CryptEx CTR!"</span>
                  </div>
                  <div className="p-3 rounded-xl bg-bg2 border border-border">
                    <span className="text-[10px] text-[#749b95] uppercase block">AES-128 Key (16 B)</span>
                    <span className="text-[#00dfa2] font-bold break-all">000102030405060708090A0B0C0D0E0F</span>
                  </div>
                  <div className="p-3 rounded-xl bg-bg2 border border-border">
                    <span className="text-[10px] text-[#749b95] uppercase block">12-Byte Nonce (Ctr₀ = 0)</span>
                    <span className="text-[#00f5a0] font-bold break-all">A1B2C3D4E5F60718293A4B5C</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-bg border border-border/80 space-y-1.5">
                    <span className="text-[#00f5a0] font-bold block">Block 1 (16 Bytes Full Block • Counter = 0x00000000)</span>
                    <div className="text-[#94b8b0] break-all">CB₀ = Nonce || Ctr₀: <span className="text-white">A1B2C3D4E5F60718293A4B5C00000000</span></div>
                    <div className="text-[#94b8b0] break-all">KS₀ = AES_Enc(CB₀): <span className="text-[#00dfa2]">55172CB16E0CD8CD45D85E31F0D1E8CA</span></div>
                    <div className="text-[#94b8b0] break-all">P₀ ("Hello CryptEx CT"): <span className="text-white">48656C6C6F2043727970744578204354</span></div>
                    <div className="text-[#00f5a0] font-bold break-all">C₀ = P₀ ⊕ KS₀: 1D7240DD012C9BBF3CA82A7488F1AB9E</div>
                  </div>

                  <div className="p-4 rounded-xl bg-bg border border-border/80 space-y-1.5">
                    <span className="text-[#00f5a0] font-bold block">Block 2 (2 Bytes Partial Tail • Counter = 0x00000001)</span>
                    <div className="text-[#94b8b0] break-all">CB₁ = Nonce || Ctr₁: <span className="text-white">A1B2C3D4E5F60718293A4B5C00000001</span></div>
                    <div className="text-[#94b8b0] break-all">KS₁ = AES_Enc(CB₁): <span className="text-[#00dfa2]">EF03</span><span className="text-[#5e857e] line-through">62F30CF625C0957ADCB801B94DE6</span></div>
                    <div className="text-[#94b8b0] break-all">P₁ ("R!"): <span className="text-white">5221</span> (exact length, no PKCS#7 padding)</div>
                    <div className="text-[#00f5a0] font-bold break-all">C₁ = P₁ ⊕ KS₁[0..1]: BD22 → Decrypt: BD22 ⊕ EF03 = 5221 ("R!")</div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* =========================================================================
             SIDE-BY-SIDE ALGORITHM COMPARISON MATRIX
             ========================================================================= */}
        <section aria-labelledby="matrix-heading">
          <h2 id="matrix-heading" className="text-white text-xl font-bold font-display mb-6 flex items-center gap-2">
            <i className="fas fa-table-columns text-[#00f5a0]" aria-hidden="true" />
            <span>Comparative Architectural Matrix</span>
          </h2>

          <div className="glass-card overflow-x-auto rounded-2xl border border-[rgba(0,245,160,0.25)]">
            <table className="w-full text-left text-xs font-mono" aria-label="Comparative cryptographic matrix">
              <thead>
                <tr style={{ background: '#061B16', borderBottom: '1px solid rgba(0,245,160,0.3)' }}>
                  <th className="py-4 px-5 text-[#00f5a0] uppercase tracking-wider font-bold">Property</th>
                  <th className="py-4 px-5 text-white font-bold">AES (128 / 192 / 256)</th>
                  <th className="py-4 px-5 text-white font-bold">RSA (2048 / 3072 / 4096)</th>
                  <th className="py-4 px-5 text-white font-bold">SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(0,245,160,0.12)]">
                <tr>
                  <td className="py-3.5 px-5 text-[#00dfa2] font-semibold">Classification</td>
                  <td className="py-3.5 px-5 text-text">Symmetric Block Cipher</td>
                  <td className="py-3.5 px-5 text-text">Asymmetric Trapdoor Cipher</td>
                  <td className="py-3.5 px-5 text-text">Cryptographic Hash Digest</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-[#00dfa2] font-semibold">Time Complexity</td>
                  <td className="py-3.5 px-5 text-text">O(1) block / O(N) stream</td>
                  <td className="py-3.5 px-5 text-text">O(k²) encrypt, O(k³) decrypt</td>
                  <td className="py-3.5 px-5 text-text">O(N) linear stream</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-[#00dfa2] font-semibold">Space Complexity</td>
                  <td className="py-3.5 px-5 text-text">O(1) (16-byte state)</td>
                  <td className="py-3.5 px-5 text-text">O(k) (256 – 512 bytes)</td>
                  <td className="py-3.5 px-5 text-text">O(1) (32-byte state)</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-[#00dfa2] font-semibold">Security Level</td>
                  <td className="py-3.5 px-5 text-text">128 to 256 bits</td>
                  <td className="py-3.5 px-5 text-text">~112 to 144 bits</td>
                  <td className="py-3.5 px-5 text-text">128-bit collision / 256-bit preimage</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-[#00dfa2] font-semibold">Hardware Acceleration</td>
                  <td className="py-3.5 px-5 text-text">AES-NI native instructions</td>
                  <td className="py-3.5 px-5 text-text">Montgomery multi-precision ALU</td>
                  <td className="py-3.5 px-5 text-text">Intel/AMD SHA-NI extensions</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-[#00dfa2] font-semibold">Quantum Resistance</td>
                  <td className="py-3.5 px-5 text-text">Grover halves key (AES-256 safe)</td>
                  <td className="py-3.5 px-5 text-[#D64550]">Vulnerable to Shor (use PQC)</td>
                  <td className="py-3.5 px-5 text-text">Grover reduces collision to ~85-bit</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 text-[#00dfa2] font-semibold">Reversible</td>
                  <td className="py-3.5 px-5 text-text">Yes (with secret key)</td>
                  <td className="py-3.5 px-5 text-text">Yes (with private key)</td>
                  <td className="py-3.5 px-5 text-text">No (one-way compression)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </div>
  )
}
