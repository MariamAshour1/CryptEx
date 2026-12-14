import { useState } from 'react'
import { motion } from 'framer-motion'
import { Copy, Download, CheckCheck, FileCode2, Shield, Key, Hash, Layers } from 'lucide-react'
import { AlgoBadge } from '@/components/ui/AlgoBadge'
import {
  AES_SOURCE_CODE,
  AES_CTR_SOURCE_CODE,
  RSA_SOURCE_CODE,
  RSA_OAEP_SOURCE_CODE,
  SHA256_SOURCE_CODE,
  HMAC_SHA256_SOURCE_CODE,
  FULL_INTEGRATION_SOURCE_CODE,
  AES_HMAC_INTEGRATION_SOURCE_CODE,
} from '@/data/providedAlgorithms'

type AlgoId = 'aes' | 'rsa' | 'sha256' | 'integrations'
type AesCodeMode = 'ecb' | 'ctr'
type RsaCodeMode = 'raw' | 'oaep'
type ShaCodeMode = 'sha256' | 'hmac'
type IntegrationCodeMode = 'full' | 'aes-hmac'

interface CodeMeta {
  filename: string
  title: string
  desc: string
  code: string
  highlights: string[]
}

// ── Only the user's provided implementations (exact and verbatim) ──────────────
const AES_MODE_CODES: Record<AesCodeMode, CodeMeta> = {
  ecb: {
    filename: 'AES_Algorithm.py',
    title: 'AES-128/192/256 Symmetric Block Cipher (ECB & Decryption)',
    desc: 'Complete original pure Python implementation featuring dynamic key scheduling for 128, 192, and 256 bits, PKCS#7 block formatting, forward encryption, and inverse round decryption.',
    highlights: [
      'Multi-key length: 128 (10 rounds), 192 (12 rounds), 256 (14 rounds)',
      'PKCS#7 padding & matrix preparation (prapertext_to_matrix)',
      'Forward rounds: SubBytes, shift_Row, mix_Columns, add_round_key_matrix',
      'Inverse rounds & full decryption: INV_SBOX, inv_sub_bytes, inv_shift_rows, inv_mix_columns, AES_Decryption',
    ],
    code: AES_SOURCE_CODE,
  },
  ctr: {
    filename: 'AES_CTR_Algorithm.py',
    title: 'AES-128/192/256 Counter Mode (AES-CTR)',
    desc: 'Original pure Python AES-CTR stream implementation generating counter-block keystreams from a 12-byte nonce + 4-byte big-endian counter for encryption and decryption without padding.',
    highlights: [
      'Multi-key length: 128 (10 rounds), 192 (12 rounds), 256 (14 rounds)',
      '16-byte Counter Block construction: nonce (12 B) + big-endian block counter (4 B)',
      'Forward-only block cipher (encrypt_block) used for both encryption and decryption',
      'Keystream XOR without block padding via aes_ctr(data, key, nonce)',
    ],
    code: AES_CTR_SOURCE_CODE,
  },
}

const SHA_MODE_CODES: Record<ShaCodeMode, CodeMeta> = {
  sha256: {
    filename: 'HashSHA256.py',
    title: 'SHA-256 One-Way Compression Function',
    desc: 'Complete pure Python FIPS 180-4 SHA-256 implementation supporting byte hashing, streaming file hashing (sha256_file), and comprehensive NIST/random test vectors.',
    highlights: [
      'Natural constants K (cube roots of primes) and INITIAL_H (square roots of primes)',
      'Block processor (process_block) with 16-to-64 word message schedule and 64-round loop',
      'Byte-level sha256() and chunked streaming sha256_file() with arbitrary chunk sizes',
      'Verified against hashlib.sha256 across edge lengths, 1,000 random tests, and file chunks',
    ],
    code: SHA256_SOURCE_CODE,
  },
  hmac: {
    filename: 'hmac_sha256.py',
    title: 'HMAC-SHA256 Message Authentication & Key Derivation',
    desc: 'Pure Python RFC 2104 HMAC-SHA256 implementation built on HashSHA256, featuring key derivation (derive_keys) and constant-time tag verification (verify_hmac).',
    highlights: [
      'Imports sha256 from HashSHA256 and converts hex output to raw digest bytes',
      'RFC 2104 ipad (0x36) and opad (0x5C) key padding over 64-byte blocks',
      'Key derivation helper (derive_keys) producing enc_key and mac_key',
      'Constant-time MAC comparison via hmac.compare_digest (verify_hmac)',
    ],
    code: HMAC_SHA256_SOURCE_CODE,
  },
}

const RSA_MODE_CODES: Record<RsaCodeMode, CodeMeta> = {
  raw: {
    filename: 'RSA_Hex-1.py',
    title: 'RSA Asymmetric Public-Key Cryptosystem',
    desc: 'Original pure Python implementation featuring prime generation, key generation with e=65537, modular inverse, encryption, and decryption.',
    highlights: [
      'Euclidean Greatest Common Divisor (gcd)',
      'Trial division primality test (is_prime)',
      'Cryptographic prime selection via secrets.randbelow',
      'Modular inverse via pow(e, -1, phi)',
      'Hexadecimal formatted ciphertext output and string recovery',
    ],
    code: RSA_SOURCE_CODE,
  },
  oaep: {
    filename: 'rsa.py',
    title: 'RSA-OAEP Asymmetric Encryption (SHA-256 & MGF1)',
    desc: 'Pure Python RSA-OAEP implementation combining OAEP encoding/decoding, MGF1 mask generation, SHA-256 hashing, Miller-Rabin primality testing, and 2048-bit key generation.',
    highlights: [
      'OAEP encoding & decoding (oaep_encode, oaep_decode) using SHA-256 and MGF1',
      'Constant-time label digest check via hmac.compare_digest',
      'RSA-OAEP encryption & decryption (rsa_oaep_encrypt, rsa_oaep_decrypt)',
      '2048-bit prime generation (miller_rabin) & Extended Euclidean modular inverse',
    ],
    code: RSA_OAEP_SOURCE_CODE,
  },
}

const INTEGRATION_MODE_CODES: Record<IntegrationCodeMode, CodeMeta> = {
  full: {
    filename: 'full_integration.py',
    title: 'Full Cryptographic Integration (AES + RSA + SHA-256)',
    desc: 'Complete hybrid file encryption pipeline combining AES-CTR data encryption, RSA-OAEP session key wrapping, SHA-256 integrity verification, and ENC1 binary framing.',
    highlights: [
      'Per-file 256-bit AES session key and 12-byte nonce generation',
      'Hybrid encryption: aes_ctr payload + rsa_oaep_encrypt session key',
      'End-to-end SHA-256 file integrity verification (sha256)',
      'Binary ENC1 file serialization (save_encrypted_file, load_encrypted_file)',
    ],
    code: FULL_INTEGRATION_SOURCE_CODE,
  },
  'aes-hmac': {
    filename: 'aes_hmac_integration.py',
    title: 'AES + HMAC Integration (AES-CTR + HMAC-SHA256)',
    desc: 'Encrypt-then-MAC authenticated file encryption combining AES-CTR encryption, derive_keys key derivation, and HMAC-SHA256 verification inside an AEF1 binary format.',
    highlights: [
      'Derives independent enc_key and mac_key via derive_keys(secret, salt, key_len)',
      'Encrypts payload with aes_ctr using 16-byte salt and 12-byte nonce',
      'Authenticates header + ciphertext using hmac_sha256 (32-byte tag)',
      'Verifies tag in constant time (verify_hmac) prior to decryption',
    ],
    code: AES_HMAC_INTEGRATION_SOURCE_CODE,
  },
}

export default function Code() {
  const [algo, setAlgo] = useState<AlgoId>('aes')
  const [aesCodeMode, setAesCodeMode] = useState<AesCodeMode>('ecb')
  const [rsaCodeMode, setRsaCodeMode] = useState<RsaCodeMode>('raw')
  const [shaCodeMode, setShaCodeMode] = useState<ShaCodeMode>('sha256')
  const [integrationCodeMode, setIntegrationCodeMode] = useState<IntegrationCodeMode>('full')
  const [copied, setCopied] = useState(false)

  const current = algo === 'aes'
    ? AES_MODE_CODES[aesCodeMode]
    : algo === 'rsa'
      ? RSA_MODE_CODES[rsaCodeMode]
      : algo === 'sha256'
        ? SHA_MODE_CODES[shaCodeMode]
        : INTEGRATION_MODE_CODES[integrationCodeMode]

  const handleCopy = async () => {
    await navigator.clipboard.writeText(current.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const blob = new Blob([current.code], { type: 'text/x-python;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = current.filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const lines = current.code.trim().split('\n')

  return (
    <div className="min-h-screen py-20 px-4">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="section-heading mb-2">Algorithm Source Code</h1>
          <p className="text-text2 font-ui">
            Exact Python implementations powering the CRYPTEX cryptographic explorer
          </p>
        </div>

        {/* Algorithm Switcher */}
        <div className="flex flex-col items-center gap-3 mb-8">
          <div
            className="inline-flex flex-wrap justify-center rounded-full p-1"
            style={{ background: '#061B16', border: '1px solid #126B55' }}
            role="tablist"
          >
            {(['aes', 'rsa', 'sha256', 'integrations'] as AlgoId[]).map(id => (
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
                    layoutId="code-algo-pill"
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'linear-gradient(135deg,#00DDAA,#00FFC3)', zIndex: -1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                {id === 'aes'
                  ? 'AES-128/192/256'
                  : id === 'rsa'
                    ? 'RSA Asymmetric'
                    : id === 'sha256'
                      ? 'SHA-256 Hash'
                      : 'Integrations'}
              </button>
            ))}
          </div>

          {algo === 'aes' && (
            <div
              className="inline-flex rounded-full p-1"
              style={{ background: '#061B16', border: '1px solid #126B55' }}
              role="tablist"
              aria-label="AES Mode Source Code"
            >
              {(['ecb', 'ctr'] as AesCodeMode[]).map(mode => (
                <button
                  key={mode}
                  role="tab"
                  aria-selected={aesCodeMode === mode}
                  onClick={() => setAesCodeMode(mode)}
                  className="relative px-5 py-1.5 rounded-full font-mono text-xs font-semibold transition-colors"
                  style={{ color: aesCodeMode === mode ? '#020B09' : '#A3C9BA', zIndex: 1 }}
                >
                  {aesCodeMode === mode && (
                    <motion.span
                      layoutId="code-aes-mode-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'linear-gradient(135deg,#00DDAA,#00FFC3)', zIndex: -1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  {mode === 'ecb' ? 'AES-ECB (AES_Algorithm.py)' : 'AES-CTR (AES_CTR_Algorithm.py)'}
                </button>
              ))}
            </div>
          )}

          {algo === 'rsa' && (
            <div
              className="inline-flex rounded-full p-1"
              style={{ background: '#061B16', border: '1px solid #126B55' }}
              role="tablist"
              aria-label="RSA Source Code"
            >
              {(['raw', 'oaep'] as RsaCodeMode[]).map(mode => (
                <button
                  key={mode}
                  role="tab"
                  aria-selected={rsaCodeMode === mode}
                  onClick={() => setRsaCodeMode(mode)}
                  className="relative px-5 py-1.5 rounded-full font-mono text-xs font-semibold transition-colors"
                  style={{ color: rsaCodeMode === mode ? '#020B09' : '#A3C9BA', zIndex: 1 }}
                >
                  {rsaCodeMode === mode && (
                    <motion.span
                      layoutId="code-rsa-mode-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'linear-gradient(135deg,#00DDAA,#00FFC3)', zIndex: -1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  {mode === 'raw' ? 'Raw RSA (RSA_Hex-1.py)' : 'RSA-OAEP (rsa.py)'}
                </button>
              ))}
            </div>
          )}

          {algo === 'sha256' && (
            <div
              className="inline-flex rounded-full p-1"
              style={{ background: '#061B16', border: '1px solid #126B55' }}
              role="tablist"
              aria-label="SHA-256 and HMAC Source Code"
            >
              {(['sha256', 'hmac'] as ShaCodeMode[]).map(mode => (
                <button
                  key={mode}
                  role="tab"
                  aria-selected={shaCodeMode === mode}
                  onClick={() => setShaCodeMode(mode)}
                  className="relative px-5 py-1.5 rounded-full font-mono text-xs font-semibold transition-colors"
                  style={{ color: shaCodeMode === mode ? '#020B09' : '#A3C9BA', zIndex: 1 }}
                >
                  {shaCodeMode === mode && (
                    <motion.span
                      layoutId="code-sha-mode-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'linear-gradient(135deg,#00DDAA,#00FFC3)', zIndex: -1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  {mode === 'sha256' ? 'SHA-256 (HashSHA256.py)' : 'HMAC-SHA256 (hmac_sha256.py)'}
                </button>
              ))}
            </div>
          )}

          {algo === 'integrations' && (
            <div
              className="inline-flex flex-wrap justify-center rounded-full p-1"
              style={{ background: '#061B16', border: '1px solid #126B55' }}
              role="tablist"
              aria-label="Cryptographic Integrations Source Code"
            >
              {(['full', 'aes-hmac'] as IntegrationCodeMode[]).map(mode => (
                <button
                  key={mode}
                  role="tab"
                  aria-selected={integrationCodeMode === mode}
                  onClick={() => setIntegrationCodeMode(mode)}
                  className="relative px-5 py-1.5 rounded-full font-mono text-xs font-semibold transition-colors"
                  style={{ color: integrationCodeMode === mode ? '#020B09' : '#A3C9BA', zIndex: 1 }}
                >
                  {integrationCodeMode === mode && (
                    <motion.span
                      layoutId="code-integration-mode-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'linear-gradient(135deg,#00DDAA,#00FFC3)', zIndex: -1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  {mode === 'full' ? 'Full Cryptographic Integration' : 'AES + HMAC Integration'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Algorithm Details Card */}
        <motion.div
          key={`${algo}-${algo === 'aes' ? aesCodeMode : algo === 'rsa' ? rsaCodeMode : algo === 'sha256' ? shaCodeMode : integrationCodeMode}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="glass-card p-6 mb-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                {algo === 'aes' ? (
                  <Shield className="text-neon" size={20} />
                ) : algo === 'rsa' ? (
                  <Key className="text-accent" size={20} />
                ) : algo === 'sha256' ? (
                  <Hash className="text-neon" size={20} />
                ) : (
                  <Layers className="text-neon" size={20} />
                )}
                <h2 className="font-display font-bold text-lg text-neon">{current.title}</h2>
              </div>
              <p className="font-ui text-sm text-text2 mt-1">{current.desc}</p>
            </div>
            {algo === 'integrations' ? (
              <span
                className="inline-flex items-center rounded-full border font-mono font-semibold uppercase tracking-widest px-3.5 py-1.5 gap-2 text-xs"
                style={{
                  borderColor: '#00FFC3',
                  color: '#00FFC3',
                  backgroundColor: 'rgba(0,255,195,0.1)',
                  fontFamily: '"JetBrains Mono", monospace',
                }}
                aria-label="Integrations"
              >
                <Layers size={18} />
                INTEGRATIONS
              </span>
            ) : (
              <AlgoBadge algorithm={algo} size="md" />
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-border/50">
            {current.highlights.map(h => (
              <div key={h} className="flex items-center gap-2 text-xs font-mono text-text">
                <span className="text-neon">✓</span>
                <span>{h}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Code Editor Window */}
        <div
          className="rounded-2xl overflow-hidden border border-border shadow-[0_0_30px_rgba(0,255,195,0.06)]"
          style={{ background: '#020B09' }}
        >
          {/* Editor Header Bar */}
          <div
            className="flex items-center justify-between px-4 py-3 border-b border-border"
            style={{ background: '#061B16' }}
          >
            {/* Window Controls & Filename */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-3 h-3 rounded-full bg-[#D64550] inline-block opacity-80" />
                <span className="w-3 h-3 rounded-full bg-[#0A8065] inline-block opacity-80" />
                <span className="w-3 h-3 rounded-full bg-[#00FFC3] inline-block opacity-80" />
              </div>
              <span className="font-mono text-xs text-neon font-bold flex items-center gap-1.5 pl-2">
                <FileCode2 size={14} />
                {current.filename}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-bg text-text2 border border-border">
                {lines.length} lines · Pure Python
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs transition-colors"
                style={{
                  background: copied ? 'rgba(0,255,195,0.2)' : '#09251E',
                  border: copied ? '1px solid #00FFC3' : '1px solid #126B55',
                  color: copied ? '#00FFC3' : '#A3C9BA',
                }}
              >
                {copied ? <CheckCheck size={13} /> : <Copy size={13} />}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs transition-colors hover:text-neon"
                style={{ background: '#09251E', border: '1px solid #126B55', color: '#A3C9BA' }}
                title={`Download ${current.filename}`}
              >
                <Download size={13} />
                <span>Download</span>
              </button>
            </div>
          </div>

          {/* Code Body with Line Numbers */}
          <div className="p-4 font-mono text-xs overflow-x-auto max-h-[600px] leading-relaxed select-text">
            <pre className="text-text flex">
              <span
                className="select-none text-right pr-4 text-binary border-r border-border/40 mr-4 flex-shrink-0"
                aria-hidden="true"
              >
                {lines.map((_, i) => (
                  <span key={i} className="block">{i + 1}</span>
                ))}
              </span>
              <code className="text-text flex-1">
                {lines.map((line, i) => (
                  <span key={i} className="block whitespace-pre">
                    {line.startsWith('#') ? (
                      <span className="text-binary font-italic">{line}</span>
                    ) : line.includes('def ') || line.includes('class ') || line.includes('import ') ? (
                      <span className="text-neon font-bold">{line}</span>
                    ) : line.includes('return ') || line.includes('if ') || line.includes('elif ') || line.includes('else:') ? (
                      <span className="text-accent">{line}</span>
                    ) : (
                      line
                    )}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        </div>

      </div>
    </div>
  )
}
