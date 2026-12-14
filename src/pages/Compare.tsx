import { AlgoBadge } from '@/components/ui/AlgoBadge'

// ── Comparison table data ──────────────────────────────────────────────────────
const TABLE_ROWS = [
  {
    property: 'Type',
    aes: 'Symmetric block cipher',
    rsa: 'Asymmetric public-key',
    sha256: 'Cryptographic hash function',
    aesWins: true,
  },
  {
    property: 'Purpose',
    aes: 'Data encryption / decryption',
    rsa: 'Key exchange, digital signatures',
    sha256: 'Data integrity, fingerprinting',
  },
  {
    property: 'Key Size',
    aes: '128 / 192 / 256 bits',
    rsa: '2048 – 4096 bits',
    sha256: 'No key (hash function)',
  },
  {
    property: 'Output Size',
    aes: 'Same as input (block-aligned)',
    rsa: 'Same as key modulus size',
    sha256: '256 bits fixed',
  },
  {
    property: 'Speed',
    aes: '~1 GB/s (AES-NI hardware acceleration)',
    rsa: '~10 KB/s (computationally intensive)',
    sha256: '~500 MB/s',
    aesWins: true,
  },
  {
    property: 'Security Level',
    aes: '128-bit (AES-128), 256-bit (AES-256)',
    rsa: '~112-bit (RSA-2048)',
    sha256: '128-bit collision / 256-bit preimage',
  },
  {
    property: 'Key Management',
    aes: 'Shared secret required',
    rsa: 'Public key shareable',
    sha256: 'No key management',
  },
  {
    property: 'Reversible',
    aes: 'Yes (with secret key)',
    rsa: 'Yes (with private key)',
    sha256: 'No — one-way cryptographic digest',
  },
  {
    property: 'Quantum Impact',
    aes: "Grover algorithm halves key length → use AES-256",
    rsa: "Shor algorithm breaks factorization → use post-quantum",
    sha256: "Grover reduces collision resistance → still secure",
  },
  {
    property: 'Standard',
    aes: 'FIPS 197',
    rsa: 'RFC 8017 / PKCS#1',
    sha256: 'FIPS 180-4',
  },
]

export default function Compare() {
  return (
    <div className="min-h-screen py-20 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 text-center">
          <h1 className="section-heading mb-2">Compare</h1>
          <p className="text-text2 font-ui">AES vs RSA vs SHA-256 — side by side</p>
        </div>

        {/* ── Comparison Table ─────────────────────────────── */}
        <section aria-labelledby="comparison-table-heading" className="mb-14">
          <h2 id="comparison-table-heading" className="font-display font-bold text-xl text-text mb-4">Feature Comparison</h2>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm font-ui" aria-label="Algorithm comparison table">
              <thead>
                <tr style={{ background: '#061B16', borderBottom: '1px solid #126B55' }}>
                  <th className="text-left px-4 py-3 font-mono text-xs text-text2 uppercase tracking-wider w-36">Property</th>
                  {(['aes', 'rsa', 'sha256'] as const).map(id => (
                    <th key={id} className="text-left px-4 py-3">
                      <AlgoBadge algorithm={id} size="sm" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TABLE_ROWS.map((row, i) => (
                  <tr
                    key={row.property}
                    style={{
                      background: i % 2 === 0 ? '#061B16' : '#020B09',
                      borderBottom: '1px solid rgba(18,107,85,0.3)',
                    }}
                  >
                    <td className="px-4 py-3 font-mono text-xs text-text2 font-semibold">{row.property}</td>
                    <td className="px-4 py-3 text-text">{row.aes}</td>
                    <td className="px-4 py-3 text-text">{row.rsa}</td>
                    <td className="px-4 py-3 text-text">{row.sha256}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-6">
            {(['aes', 'rsa', 'sha256'] as const).map(id => (
              <div key={id} className="glass-card p-5">
                <div className="mb-4"><AlgoBadge algorithm={id} size="md" /></div>
                <div className="space-y-3">
                  {TABLE_ROWS.map(row => (
                    <div key={row.property} className="flex justify-between gap-3 text-sm border-b border-border/30 pb-2">
                      <span className="font-mono text-xs text-text2 flex-shrink-0">{row.property}</span>
                      <span className="text-text text-right">{row[id]}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Which Should I Use? ──────────────────────────── */}
        <section aria-labelledby="decision-heading">
          <h2 id="decision-heading" className="font-display font-bold text-xl text-text mb-4">Which Should I Use?</h2>
          <div className="space-y-3">
            {[
              { q: 'Need to encrypt data securely?',    a: 'AES (128 / 192 / 256)', algo: 'aes' as const, note: 'symmetric block cipher with PKCS#7 padding' },
              { q: 'Need to exchange keys securely?',   a: 'RSA Public Key Trapdoor', algo: 'rsa' as const, note: 'asymmetric encryption using large prime modulus' },
              { q: 'Need to verify data integrity?',    a: 'SHA-256 Digest', algo: 'sha256' as const, note: 'cryptographic 256-bit one-way hash for tamper detection' },
              { q: 'Need digital signatures?',          a: 'RSA Signature + SHA-256', algo: 'rsa' as const, note: 'sign the hash digest using private exponent d' },
            ].map(item => (
              <div
                key={item.q}
                className="glass-card p-4 flex flex-wrap items-center gap-4"
              >
                <span className="font-mono text-sm text-text2 flex-1 min-w-0">{item.q}</span>
                <span className="font-mono text-xs text-neon">→</span>
                <div className="flex flex-col gap-1">
                  <span className="font-display font-bold text-sm text-accent">{item.a}</span>
                  {item.algo && <AlgoBadge algorithm={item.algo} size="sm" />}
                  <span className="text-xs font-mono text-binary">{item.note}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
