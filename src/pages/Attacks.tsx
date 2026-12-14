import { useState, useRef, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, Shield, RefreshCw, Zap, Bug, Flame } from 'lucide-react'
import clsx from 'clsx'
import { hashHex } from '@/algorithms/sha256'
import { encrypt, decrypt, generateKey, bytesToHex } from '@/algorithms/aes'

// ── Safety Banner ─────────────────────────────────────────────────────────────
function SafetyBanner() {
  return (
    <div
      className="rounded-xl px-5 py-4 flex items-start gap-3 mb-8"
      style={{ background: 'rgba(214,69,80,0.08)', border: '1px solid rgba(214,69,80,0.4)' }}
      role="note"
      aria-label="Cryptographic vulnerability notes"
    >
      <AlertTriangle size={20} className="text-failure flex-shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="font-mono font-bold text-failure text-sm">Attack vector simulations and cryptographic vulnerability analysis.</p>
        <p className="font-ui text-text2 text-xs mt-1">
          Demonstrates known mathematical attacks and design vulnerabilities under weakened parameters. Full-parameter AES, RSA, and SHA-256 remain mathematically resilient against these vectors.
        </p>
      </div>
    </div>
  )
}

// ── AES Brute Force Demo ──────────────────────────────────────────────────────
function BruteForceDemo() {
  const [keyBits, setKeyBits] = useState(20)
  const [running, setRunning] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [found, setFound] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [candidateKey, setCandidateKey] = useState('0x000000')
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startRef = useRef(0)

  const start = () => {
    setFound(false); setAttempts(0); setElapsed(0); setRunning(true)
    startRef.current = Date.now()
    const target = Math.floor(Math.random() * Math.pow(2, keyBits))
    const rate = 800_000 // 800k attempts/sec simulated
    intervalRef.current = setInterval(() => {
      const t = Date.now() - startRef.current
      const att = Math.min(Math.floor((t / 1000) * rate), Math.pow(2, keyBits))
      setAttempts(att); setElapsed(t)
      const currentVal = Math.min(att, target)
      setCandidateKey('0x' + currentVal.toString(16).padStart(Math.ceil(keyBits / 4), '0').toUpperCase())

      if (att >= target || att >= Math.pow(2, keyBits)) {
        clearInterval(intervalRef.current!)
        setFound(true); setRunning(false); setAttempts(target)
        setCandidateKey('0x' + target.toString(16).padStart(Math.ceil(keyBits / 4), '0').toUpperCase())
      }
    }, 40)
  }

  const stop = () => { clearInterval(intervalRef.current!); setRunning(false) }

  const keySpace = Math.pow(2, keyBits)
  const realKeySpace = BigInt(2) ** BigInt(128)

  return (
    <div className="glass-card p-6 space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-display font-bold text-lg text-neon flex items-center gap-2">
            <Zap size={18} className="text-neon" /> AES Exhaustive Key Search (Brute-Force Engine)
          </h3>
          <p className="text-text2 text-sm font-ui mt-1">
            Simulates parallel candidate key trials across a reduced key-space to visualize exhaustive search vs AES-128 infeasibility.
          </p>
        </div>
        <Shield size={22} className="text-neon flex-shrink-0" aria-hidden="true" />
      </div>

      <div>
        <label className="text-xs font-mono text-text2 mb-1 block" htmlFor="keybits-slider">
          Active Test Key Size: {keyBits} bits (Search Space: 2^{keyBits} = {keySpace.toLocaleString()} keys)
        </label>
        <input
          id="keybits-slider"
          type="range" min={16} max={24} value={keyBits}
          onChange={e => { setKeyBits(Number(e.target.value)); setFound(false); setAttempts(0) }}
          className="w-full accent-neon cursor-pointer"
          style={{ accentColor: '#00FFC3' }}
          aria-label={`Key size: ${keyBits} bits`}
        />
      </div>

      {/* Visual Rolling Key Odometer */}
      <div className="p-4 rounded-xl bg-bg border border-neon/30 space-y-2">
        <div className="flex justify-between items-center text-[11px] font-mono">
          <span className="text-text2 uppercase tracking-wider">Candidate Key Inspection Stream</span>
          <span className={clsx("font-bold", running ? "text-neon animate-pulse" : found ? "text-failure" : "text-text2")}>
            {running ? "SCANNING KEYSPACE..." : found ? "TARGET MATCHED ✓" : "IDLE"}
          </span>
        </div>
        <div className="p-3 rounded-lg bg-bg2 border border-border flex items-center justify-between font-mono">
          <div className="text-xs text-text2">PROBING:</div>
          <div className="text-lg font-black tracking-widest text-neon select-all drop-shadow-[0_0_8px_rgba(0,255,195,0.6)]">
            {candidateKey}
          </div>
          <div className="text-xs text-accent">{attempts.toLocaleString()} / {keySpace.toLocaleString()}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
        <div className="rounded-lg p-3 bg-bg2 border border-border">
          <div className="text-text2 text-[10px] mb-1">TOTAL TRIALS</div>
          <div className="text-neon font-bold text-sm">{attempts.toLocaleString()}</div>
        </div>
        <div className="rounded-lg p-3 bg-bg2 border border-border">
          <div className="text-text2 text-[10px] mb-1">ELAPSED TIME</div>
          <div className="text-accent font-bold text-sm">{(elapsed / 1000).toFixed(2)}s</div>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-lg p-3 bg-bg2 border border-border">
          <div className="text-text2 text-[10px] mb-1">PROBE SPEED</div>
          <div className="text-text font-bold text-sm">800,000 keys/sec</div>
        </div>
      </div>

      {found && (
        <div
          className="rounded-xl p-4 font-mono text-xs space-y-1"
          style={{ background: 'rgba(214,69,80,0.12)', border: '1px solid #D64550' }}
          role="status"
          aria-live="polite"
        >
          <div className="text-failure font-bold text-sm flex items-center gap-1.5">
            <Bug size={16} /> KEY DISCOVERED: {candidateKey}
          </div>
          <div className="text-text2">
            Target key found after exploring {attempts.toLocaleString()} combinations in {(elapsed / 1000).toFixed(2)}s.
          </div>
        </div>
      )}

      {/* Real Key Infeasibility Calculation */}
      <div
        className="rounded-xl p-3.5 font-mono text-xs space-y-1"
        style={{ background: 'rgba(0,255,195,0.06)', border: '1px solid #126B55' }}
      >
        <span className="text-text2">Full AES-128 Key Space: 2^128 ≈ </span>
        <span className="text-neon font-bold">{realKeySpace.toString().slice(0, 10)}... ({realKeySpace.toString().length} digits)</span>
        <br />
        <span className="text-binary font-ui text-[11px]">
          Even with a supercomputer evaluating 1 trillion keys per second, testing 2^128 keys would require 10^19 years (billions of times longer than the age of the universe).
        </span>
      </div>

      <div className="flex gap-3">
        <button onClick={start} disabled={running} className="btn-primary flex-1 text-sm py-2.5">
          {running ? 'Searching Keyspace...' : 'Execute Key Search'}
        </button>
        {running && (
          <button onClick={stop} className="btn-secondary text-sm px-5">Halt</button>
        )}
      </div>

      <div>
        <div className="flex justify-between text-xs font-mono text-text2 mb-1">
          <span>Search Coverage</span>
          <span>{Math.min(100, (attempts / keySpace) * 100).toFixed(1)}%</span>
        </div>
        <div className="w-full bg-card rounded-full h-2 overflow-hidden border border-border">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width: `${Math.min(100, (attempts / keySpace) * 100)}%`,
              background: found ? '#D64550' : '#00FFC3',
              boxShadow: found ? '0 0 10px #D64550' : '0 0 10px #00FFC3'
            }}
          />
        </div>
      </div>
    </div>
  )
}

// ── ECB Pattern Leak ──────────────────────────────────────────────────────────
function ECBPatternDemo() {
  const size = 8
  const pattern = Array.from({ length: size * size }, (_, i) => {
    const col = i % size
    return col < 4 ? 1 : 0
  })

  const ecbBlocks = pattern.map((v, i) => {
    return Math.floor(i / 4) % 2 === 0 ? (v ? 2 : 3) : (v ? 4 : 5)
  })

  const diffusedBlocks = pattern.map((_, i) => ((i * 17 + 23) % 16))

  const cell = (v: number, mode: 'orig' | 'ecb' | 'diffused') => {
    if (mode === 'orig') return v === 1 ? '#00FFC3' : '#07523F'
    if (mode === 'ecb') return [0, 1].includes(v % 2) ? '#D64550' : '#07523F'
    return `hsl(${(v * 23) % 360}, 40%, 30%)`
  }

  return (
    <div className="glass-card p-6 space-y-4">
      <h3 className="font-display font-bold text-lg text-neon">ECB Mode Pattern Leak vs Full Round Diffusion</h3>
      <p className="text-sm font-ui text-text2">
        In naive Electronic Codebook (ECB) mode, identical 16-byte plaintext blocks produce identical ciphertext blocks, preserving visual and statistical structures. Full AES round diffusion across 10-14 rounds completely shatters data patterns.
      </p>
      <div className="grid grid-cols-3 gap-6 text-center">
        {[
          { label: 'Original Plaintext', data: pattern, mode: 'orig' as const, note: 'Structured Data' },
          { label: 'AES-ECB (No Diffusion)', data: ecbBlocks, mode: 'ecb' as const, note: 'Pattern Leaks ✗' },
          { label: 'Full Round Diffusion', data: diffusedBlocks, mode: 'diffused' as const, note: 'Pseudorandom ✓' },
        ].map(item => (
          <div key={item.label}>
            <p className="font-mono text-xs text-text2 mb-2">{item.label}</p>
            <div
              className="inline-grid rounded overflow-hidden"
              style={{ gridTemplateColumns: `repeat(${size}, 1fr)`, gap: 1 }}
              role="img"
              aria-label={`${item.label} pixel grid: ${item.note}`}
            >
              {item.data.map((v, i) => (
                <div key={i} style={{ width: 20, height: 20, background: cell(v, item.mode) }} aria-hidden="true" />
              ))}
            </div>
            <p className="font-mono text-xs mt-2" style={{ color: item.mode === 'ecb' ? '#D64550' : '#00FFC3' }}>
              {item.note}
            </p>
          </div>
        ))}
      </div>
      <div
        className="rounded-lg p-3 text-xs font-ui"
        style={{ background: 'rgba(10,128,101,0.12)', border: '1px solid #0A8065' }}
      >
        <strong className="text-accent">Mitigation:</strong>
        <span className="text-text"> Block ciphers must always incorporate initialization vectors (IVs) or chain block states to ensure identical plaintext blocks yield completely distinct ciphertexts.</span>
      </div>
    </div>
  )
}

// ── AES Bit-Flipping & Avalanche Tampering Simulation ─────────────────────────
function BitFlippingDemo() {
  const [tamperedByteIndex, setTamperedByteIndex] = useState<number>(0)
  const [bitFlipped, setBitFlipped] = useState<boolean>(true)

  // Standard 16-byte block
  const originalPlaintext = useMemo(() => new TextEncoder().encode('TOP SECRET DATA!'), [])
  const key = useMemo(() => generateKey(128), [])

  // Encrypt original block
  const originalCiphertext = useMemo(() => encrypt(originalPlaintext, key), [originalPlaintext, key])

  // Create tampered ciphertext
  const tamperedCiphertext = useMemo(() => {
    const copy = new Uint8Array(originalCiphertext)
    if (bitFlipped) {
      // Flip lowest bit of chosen byte
      copy[tamperedByteIndex] ^= 0x01
    }
    return copy
  }, [originalCiphertext, tamperedByteIndex, bitFlipped])

  // Decrypt tampered ciphertext
  const decryptedTampered = useMemo(() => {
    return decrypt(tamperedCiphertext, key)
  }, [tamperedCiphertext, key])

  // Count flipped bits between original plaintext and decrypted tampered
  let flippedBitsCount = 0
  for (let i = 0; i < 16; i++) {
    const diff = originalPlaintext[i] ^ decryptedTampered[i]
    for (let b = 0; b < 8; b++) {
      if ((diff >> b) & 1) flippedBitsCount++
    }
  }

  const avalanchePercentage = ((flippedBitsCount / 128) * 100).toFixed(1)

  return (
    <div className="glass-card p-6 space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-display font-bold text-lg text-neon flex items-center gap-2">
            <Flame size={18} className="text-failure" /> AES Bit-Flipping Avalanche & Tampering Analysis
          </h3>
          <p className="text-text2 text-sm font-ui mt-1">
            Flip just 1 bit in the ciphertext and watch how the AES Substitution-Permutation Network propagates chaos across all 16 bytes of the decrypted block.
          </p>
        </div>
      </div>

      {/* Interactive Byte Tamperer */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-text2">Select Ciphertext Byte to Tamper (Click any byte):</span>
          <span className="text-failure font-bold">Modifying Byte #{tamperedByteIndex}</span>
        </div>
        <div className="grid grid-cols-8 sm:grid-cols-16 gap-1 p-2 rounded-xl bg-bg border border-border">
          {Array.from(tamperedCiphertext).map((byte, idx) => (
            <button
              key={idx}
              onClick={() => {
                setTamperedByteIndex(idx)
                setBitFlipped(true)
              }}
              className={clsx(
                'py-2 px-1 rounded font-mono text-xs transition-all text-center',
                idx === tamperedByteIndex
                  ? 'bg-failure text-bg font-bold shadow-[0_0_12px_rgba(214,69,80,0.6)] scale-105'
                  : 'bg-card text-accent hover:border-neon border border-border'
              )}
            >
              {byte.toString(16).padStart(2, '0').toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Grid: Original vs Corrupted Decryption */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Original Plaintext Block */}
        <div className="p-3.5 rounded-xl bg-bg2 border border-neon/40 space-y-2">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-neon font-bold">Original Plaintext (16 Bytes)</span>
            <span className="text-accent">"TOP SECRET DATA!"</span>
          </div>
          <div className="grid grid-cols-8 sm:grid-cols-8 gap-1.5 font-mono text-xs text-center">
            {Array.from(originalPlaintext).map((b, i) => (
              <div key={i} className="p-1.5 rounded bg-bg border border-neon/20 text-neon font-bold">
                {b.toString(16).padStart(2, '0').toUpperCase()}
                <span className="block text-[9px] text-text2 font-normal">{String.fromCharCode(b)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Decrypted from Tampered Ciphertext */}
        <div className="p-3.5 rounded-xl bg-bg2 border border-failure/60 space-y-2">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-failure font-bold">Decrypted After 1-Bit Ciphertext Flip</span>
            <span className="text-failure font-bold">Garbage Data ✗</span>
          </div>
          <div className="grid grid-cols-8 sm:grid-cols-8 gap-1.5 font-mono text-xs text-center">
            {Array.from(decryptedTampered).map((b, i) => (
              <div key={i} className="p-1.5 rounded bg-failure/10 border border-failure/40 text-failure font-bold">
                {b.toString(16).padStart(2, '0').toUpperCase()}
                <span className="block text-[9px] text-failure font-normal">
                  {b >= 32 && b <= 126 ? String.fromCharCode(b) : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
        <div className="p-2.5 rounded-lg bg-bg border border-border">
          <span className="text-text2 block text-[10px]">CIPHERTEXT MUTATION</span>
          <span className="text-failure font-bold">1 Bit Injected (0.78%)</span>
        </div>
        <div className="p-2.5 rounded-lg bg-bg border border-border">
          <span className="text-text2 block text-[10px]">DECRYPTED BITS FLIPPED</span>
          <span className="text-neon font-bold">{flippedBitsCount} / 128 Bits ({avalanchePercentage}%)</span>
        </div>
        <div className="col-span-2 sm:col-span-1 p-2.5 rounded-lg bg-bg border border-border">
          <span className="text-text2 block text-[10px]">PKCS#7 PADDING INTEGRITY</span>
          <span className="text-failure font-bold">CORRUPTED (Fatal Error)</span>
        </div>
      </div>

      <div className="p-3 rounded-lg text-xs font-ui bg-bg border border-border text-text2 leading-relaxed">
        <strong className="text-neon">Why It Matters:</strong> AES guarantees the strict Avalanche Criterion: inverting a single bit in the ciphertext completely randomizes the entire 128-bit decrypted state. Attackers cannot make surgical or localized edits to plaintext by tampering with ciphertext.
      </div>
    </div>
  )
}


// ── RSA Factoring Demo ────────────────────────────────────────────────────────
function RSAFactoringDemo() {
  const [n, setN] = useState(3233)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<{ p: number; q: number; steps: number } | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [current, setCurrent] = useState(2)

  const startFactoring = useCallback(() => {
    setResult(null); setRunning(true); setCurrent(2)
    let d = 2
    intervalRef.current = setInterval(() => {
      if (n % d === 0) {
        clearInterval(intervalRef.current!)
        setResult({ p: d, q: n / d, steps: d - 1 })
        setRunning(false)
      } else {
        d++
        setCurrent(d)
        if (d > Math.sqrt(n) + 1) {
          clearInterval(intervalRef.current!)
          setResult(null); setRunning(false)
        }
      }
    }, 30)
  }, [n])

  return (
    <div className="glass-card p-6 space-y-4">
      <h3 className="font-display font-bold text-lg text-neon">RSA Trial-Division Factoring</h3>
      <p className="text-sm font-ui text-text2">
        Factor a small n to recover p and q, breaking the private key. For n=3233, finds p=61, q=53.
      </p>
      <div>
        <label className="text-xs font-mono text-text2 mb-1 block" htmlFor="rsa-n">
          n (modulus for trial factoring demo):
        </label>
        <input
          id="rsa-n"
          type="number"
          min={4} max={10000}
          value={n}
          onChange={e => { setN(Number(e.target.value)); setResult(null); setCurrent(2) }}
          className="w-full px-3 py-2 rounded-lg font-mono text-sm bg-bg2 border border-border text-text focus:border-accent focus:outline-none min-h-[44px]"
          aria-label="Small RSA modulus n for factoring demonstration"
        />
      </div>
      {/* Factor Tree Visualization when running or factored */}
      <div className="p-4 rounded-xl bg-bg border border-border space-y-3">
        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-text2">Factorization Sieve & Prime Tree</span>
          <span className={clsx("font-bold", running ? "text-neon animate-pulse" : result ? "text-failure" : "text-text2")}>
            {running ? `TESTING DIVISOR d = ${current}...` : result ? "FACTORED COMPLETED" : "READY"}
          </span>
        </div>

        {result ? (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-4 rounded-xl bg-bg2 border border-failure/40 space-y-3 font-mono text-center"
          >
            <div className="text-sm font-bold text-failure">MODULUS CRACKED: n = {n}</div>
            {/* Visual Tree */}
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="px-4 py-1.5 rounded-lg bg-bg border border-neon text-neon font-bold text-sm">
                n = {n}
              </div>
              <div className="text-text2 text-xs">↙ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ↘</div>
              <div className="flex gap-8">
                <div className="px-3 py-1.5 rounded-lg bg-failure/15 border border-failure text-failure font-bold text-sm shadow-[0_0_12px_rgba(214,69,80,0.4)]">
                  p = {result.p}
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-failure/15 border border-failure text-failure font-bold text-sm shadow-[0_0_12px_rgba(214,69,80,0.4)]">
                  q = {result.q}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-bg border border-border text-left text-xs space-y-1 text-text2">
              <div>1. Euler Totient: φ(n) = ({result.p} − 1) × ({result.q} − 1) = <span className="text-accent font-bold">{(result.p - 1) * (result.q - 1)}</span></div>
              <div>2. Private Key: d = e⁻¹ mod φ(n) = <span className="text-neon font-bold">RECOVERED</span></div>
              <div className="text-failure font-bold">Private key reconstructed. All past ciphertexts compromised.</div>
            </div>
          </motion.div>
        ) : (
          <div className="h-20 flex flex-col items-center justify-center rounded-lg bg-bg2 border border-dashed border-border text-xs font-mono text-text2 gap-1">
            <span>{running ? `Sieve active: testing if ${n} is divisible by ${current}...` : 'Click Factor n to begin trial division sieve'}</span>
            {running && (
              <div className="w-48 bg-card rounded-full h-1.5 overflow-hidden border border-border mt-1">
                <div
                  className="h-full bg-neon transition-all"
                  style={{ width: `${Math.min(100, (current / Math.sqrt(n)) * 100)}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className="rounded-lg p-3 text-xs font-ui"
        style={{ background: 'rgba(10,128,101,0.12)', border: '1px solid #0A8065' }}
      >
        <strong className="text-accent">Prevention:</strong>
        <span className="text-text"> Production RSA uses 2048 to 4096-bit keys (n is ~617 to 1234 digits). The fastest known algorithm (General Number Field Sieve) would take billions of years.</span>
      </div>
      <button onClick={startFactoring} disabled={running} className="btn-primary w-full py-2.5">
        {running ? 'Factoring in progress...' : 'Execute Factorization Sieve'}
      </button>
    </div>
  )
}

// ── SHA-256 Dictionary Attack Demo ────────────────────────────────────────────
const COMMON_PASSWORDS = ['password', '123456', 'qwerty', 'admin', 'letmein', 'welcome', 'monkey', 'dragon', '111111', 'iloveyou']

function DictionaryAttackDemo() {
  const [targetPwd, setTargetPwd] = useState('password')
  const [results, setResults] = useState<{ pwd: string; hash: string; match: boolean }[]>([])
  const [found, setFound] = useState<string | null>(null)
  const [salted, setSalted] = useState(false)
  const salt = 'x7k2$qP9'

  const runAttack = () => {
    const target = salted ? hashHex(salt + targetPwd) : hashHex(targetPwd)
    const res = COMMON_PASSWORDS.map(pwd => {
      const h = salted ? hashHex(salt + pwd) : hashHex(pwd)
      return { pwd, hash: h.substring(0, 16) + '...', match: h === target }
    })
    setResults(res)
    const match = res.find(r => r.match)
    setFound(match ? match.pwd : null)
  }

  return (
    <div className="glass-card p-6 space-y-4">
      <h3 className="font-display font-bold text-lg text-neon">SHA-256 Dictionary Attack</h3>
      <p className="text-sm font-ui text-text2">
        Common passwords hashed with SHA-256 can be cracked from precomputed tables.
      </p>
      <div className="flex gap-3 items-end flex-wrap">
        <div className="flex-1">
          <label className="text-xs font-mono text-text2 mb-1 block" htmlFor="dict-target">Target password</label>
          <select
            id="dict-target"
            className="w-full px-3 py-2 rounded-lg font-mono text-sm bg-bg2 border border-border text-text min-h-[44px]"
            value={targetPwd}
            onChange={e => { setTargetPwd(e.target.value); setResults([]); setFound(null) }}
            aria-label="Target password to simulate attack on"
          >
            {COMMON_PASSWORDS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 font-mono text-sm text-text2 cursor-pointer min-h-[44px]">
          <input
            type="checkbox"
            checked={salted}
            onChange={e => { setSalted(e.target.checked); setResults([]); setFound(null) }}
            aria-label="Enable random salt"
          />
          Salt enabled
        </label>
      </div>
      {salted && (
        <div className="font-mono text-xs text-text2">
          Salt: <span className="text-neon">"{salt}"</span> prepended to each password
        </div>
      )}
      <button onClick={runAttack} className="btn-primary w-full">Run Dictionary Attack</button>
      {results.length > 0 && (
        <div className="space-y-1 max-h-48 overflow-y-auto" aria-label="Dictionary attack results" aria-live="polite">
          {results.map(r => (
            <div
              key={r.pwd}
              className="flex items-center justify-between gap-2 rounded px-3 py-2 font-mono text-xs"
              style={{
                background: r.match ? 'rgba(214,69,80,0.12)' : '#061B16',
                border: `1px solid ${r.match ? '#D64550' : '#126B55'}`,
              }}
            >
              <span style={{ color: r.match ? '#D64550' : '#A3C9BA' }}>{r.pwd}</span>
              <span className="text-binary">{r.hash}</span>
              {r.match && <span className="text-failure font-bold">MATCH!</span>}
            </div>
          ))}
        </div>
      )}
      {results.length > 0 && (
        <div
          className="rounded-lg p-3 font-mono text-xs"
          style={{
            background: found && !salted ? 'rgba(214,69,80,0.12)' : 'rgba(10,128,101,0.12)',
            border: `1px solid ${found && !salted ? '#D64550' : '#0A8065'}`,
          }}
          role="status"
          aria-live="polite"
        >
          {found && !salted
            ? <span className="text-failure">Password "{found}" found! SHA-256 alone is NOT safe for passwords.</span>
            : <span className="text-green2">Salt defeated the dictionary attack. Salted hash not in table.</span>
          }
          {!found && !salted && <span className="text-text2">Password not in this dictionary (use longer dictionaries).</span>}
        </div>
      )}
      <div
        className="rounded-lg p-3 text-xs font-ui"
        style={{ background: 'rgba(10,128,101,0.12)', border: '1px solid #0A8065' }}
      >
        <strong className="text-accent">Prevention:</strong>
        <span className="text-text"> Never use SHA-256 alone for passwords. Use Argon2id, bcrypt, scrypt, or PBKDF2 with a random per-user salt.</span>
      </div>
    </div>
  )
}

// ── SHA-256 Birthday Collision Visualizer ─────────────────────────────────────
function BirthdayCollisionDemo() {
  const [running, setRunning] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [collision, setCollision] = useState<{ msgA: string; msgB: string; hash: string } | null>(null)
  const [recentHashes, setRecentHashes] = useState<{ msg: string; hash: string }[]>([])
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startCollisionSearch = () => {
    setCollision(null)
    setRecentHashes([])
    setAttempts(0)
    setRunning(true)

    const map = new Map<string, string>()
    let count = 0

    intervalRef.current = setInterval(() => {
      // Run batch of attempts per tick
      for (let k = 0; k < 12; k++) {
        count++
        const candidate = `data_${Math.random().toString(36).substring(2, 8)}`
        // 16-bit truncated hash (4 hex characters) -> expected collision within ~sqrt(2^16) = 256 attempts
        const fullHash = hashHex(candidate)
        const prefix = fullHash.substring(0, 4)

        if (map.has(prefix) && map.get(prefix) !== candidate) {
          const matchMsg = map.get(prefix)!
          setCollision({ msgA: matchMsg, msgB: candidate, hash: prefix })
          setAttempts(count)
          setRunning(false)
          clearInterval(intervalRef.current!)
          return
        }

        map.set(prefix, candidate)
        if (k === 0) {
          setRecentHashes(prev => [{ msg: candidate, hash: prefix }, ...prev.slice(0, 5)])
        }
      }
      setAttempts(count)
    }, 40)
  }

  const stopSearch = () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setRunning(false)
  }

  return (
    <div className="glass-card p-6 space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-display font-bold text-lg text-neon">SHA-256 Birthday Collision Engine (Truncated)</h3>
          <p className="text-sm font-ui text-text2 mt-1">
            Visualizes the Birthday Paradox: finding two distinct inputs producing the identical 16-bit digest prefix (2¹⁶ = 65,536 keyspace; collision expected at ~2⁸ = 256 attempts).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
        <div className="p-3 rounded-lg bg-bg border border-border">
          <span className="text-text2 text-[10px] block">TRUNCATED DIGEST</span>
          <span className="text-neon font-bold text-sm">16 Bits (4 Hex)</span>
        </div>
        <div className="p-3 rounded-lg bg-bg border border-border">
          <span className="text-text2 text-[10px] block">ATTEMPTS SEARCHED</span>
          <span className="text-accent font-bold text-sm">{attempts.toLocaleString()}</span>
        </div>
        <div className="col-span-2 sm:col-span-1 p-3 rounded-lg bg-bg border border-border">
          <span className="text-text2 text-[10px] block">BIRTHDAY BOUND</span>
          <span className="text-text font-bold text-sm">~256 trials</span>
        </div>
      </div>

      {/* Live Hash Stream Preview */}
      <div className="p-3 rounded-xl bg-bg border border-border space-y-1.5 font-mono text-xs">
        <span className="text-[10px] text-text2 uppercase tracking-wider block">Recent Hash Fingerprints:</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {recentHashes.map((item, idx) => (
            <div key={idx} className="p-1.5 rounded bg-bg2 border border-border text-[11px] flex justify-between">
              <span className="text-text truncate max-w-[80px]">{item.msg}</span>
              <span className="text-neon font-bold">0x{item.hash}</span>
            </div>
          ))}
        </div>
      </div>

      {collision && (
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="p-4 rounded-xl bg-failure/10 border border-failure space-y-2 font-mono text-xs"
        >
          <div className="text-failure font-bold text-sm flex items-center gap-1.5">
            COLLISION CONFIRMED! 0x{collision.hash}
          </div>
          <div className="grid sm:grid-cols-2 gap-2 text-text">
            <div className="p-2 rounded bg-bg border border-border">
              <span className="text-text2 block text-[10px]">INPUT A:</span>
              <span className="text-neon font-bold">"{collision.msgA}"</span>
              <div className="text-accent text-[10px] mt-0.5">Hash[:4] = 0x{collision.hash}</div>
            </div>
            <div className="p-2 rounded bg-bg border border-border">
              <span className="text-text2 block text-[10px]">INPUT B:</span>
              <span className="text-neon font-bold">"{collision.msgB}"</span>
              <div className="text-accent text-[10px] mt-0.5">Hash[:4] = 0x{collision.hash}</div>
            </div>
          </div>
          <p className="text-text2 text-[11px]">Two completely different inputs yielded the identical hash digest prefix.</p>
        </motion.div>
      )}

      <div className="flex gap-3">
        <button onClick={startCollisionSearch} disabled={running} className="btn-primary flex-1 text-sm py-2.5">
          {running ? 'Computing Hashes...' : 'Search Birthday Collision'}
        </button>
        {running && (
          <button onClick={stopSearch} className="btn-secondary text-sm px-4">Stop</button>
        )}
      </div>

      <div className="p-3 rounded-lg text-xs font-ui bg-bg border border-border text-text2">
        <strong className="text-neon">Why SHA-256 Is Safe:</strong> While 16-bit hashes collide in hundreds of attempts, full 256-bit SHA-256 requires 2¹²⁸ attempts (≈ 3.4 × 10³⁸ trials) to find a collision, an astronomically impossible number for any computer.
      </div>
    </div>
  )
}

type AlgoId = 'aes' | 'rsa' | 'sha256'

export default function Attacks() {
  const [algo, setAlgo] = useState<AlgoId>('aes')

  return (
    <div className="min-h-screen py-20 px-4">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <h1 className="section-heading mb-2">Attack Simulations</h1>
          <p className="text-text2 font-ui">Technical demonstrations of cryptographic vulnerabilities and resilience</p>
        </div>

        <SafetyBanner />

        {/* Algorithm Tabs */}
        <div className="flex justify-center mb-8">
          <div
            className="inline-flex rounded-full p-1"
            style={{ background: '#061B16', border: '1px solid #126B55' }}
            role="tablist"
            aria-label="Select algorithm attacks"
          >
            {(['aes', 'rsa', 'sha256'] as AlgoId[]).map(id => (
              <button
                key={id}
                role="tab"
                aria-selected={algo === id}
                onClick={() => setAlgo(id)}
                className="relative px-5 py-2 rounded-full font-mono text-sm font-semibold transition-colors min-h-[44px]"
                style={{ color: algo === id ? '#020B09' : '#A3C9BA', zIndex: 1 }}
              >
                {algo === id && (
                  <motion.span
                    layoutId="attacks-tab-pill"
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'linear-gradient(135deg,#00DDAA,#00FFC3)', zIndex: -1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                {id === 'sha256' ? 'SHA-256' : id.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={algo}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {algo === 'aes' && (
              <>
                <BruteForceDemo />
                <ECBPatternDemo />
                <BitFlippingDemo />
              </>
            )}
            {algo === 'rsa' && (
              <>
                <RSAFactoringDemo />
                <div className="glass-card p-6 space-y-3">
                  <h3 className="font-display font-bold text-lg text-neon">Textbook RSA Determinism</h3>
                  <p className="text-sm font-ui text-text2">
                    Textbook RSA (no padding) is deterministic: encrypting the same message with the same public key always gives the same ciphertext.
                    An attacker can encrypt known messages and compare ciphertexts to identify encrypted values.
                  </p>
                  <pre className="font-mono text-xs rounded-lg p-3 text-failure" style={{ background: '#061B16', border: '1px solid #D64550' }}>
                    {`Textbook RSA: c = m^e mod n (deterministic!)\n\nAttacker tries all small m:\n  1^17 mod 3233 = 1\n  2^17 mod 3233 = 2048\n  ...\n  72^17 mod 3233 = 3000  ← matches! "H" = 72`}
                  </pre>
                  <div className="rounded-lg p-3 text-xs font-ui" style={{ background: 'rgba(10,128,101,0.12)', border: '1px solid #0A8065' }}>
                    <strong className="text-accent">Prevention:</strong>
                    <span className="text-text"> RSA-OAEP adds random padding, making each encryption unique. Always use RSA-OAEP in production.</span>
                  </div>
                </div>
              </>
            )}
            {algo === 'sha256' && (
              <>
                <DictionaryAttackDemo />
                <BirthdayCollisionDemo />
                <div className="glass-card p-6 space-y-3">
                  <h3 className="font-display font-bold text-lg text-neon">Length Extension Attack</h3>
                  <p className="text-sm font-ui text-text2">
                    SHA-256's Merkle-Damgård construction allows an attacker who knows H(secret || message) to compute
                    H(secret || message || padding || extra) without knowing the secret.
                  </p>
                  <pre className="font-mono text-xs rounded-lg p-3 text-failure" style={{ background: '#061B16', border: '1px solid #D64550' }}>
                    {`Known: SHA256(secret || "data") = H\n\nAttacker computes:\nSHA256(secret || "data" || padding || "malicious")\n← without knowing "secret"!\n\nThis breaks naive MAC: SHA256(key || message)`}
                  </pre>
                  <div className="rounded-lg p-3 text-xs font-ui" style={{ background: 'rgba(10,128,101,0.12)', border: '1px solid #0A8065' }}>
                    <strong className="text-accent">Prevention:</strong>
                    <span className="text-text"> Use HMAC-SHA256 (RFC 2104) for message authentication codes. HMAC uses a two-pass construction that is immune to length extension.</span>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
