import React from 'react'
import { motion } from 'framer-motion'
import { Shield, Key, Hash } from 'lucide-react'

export default function Team() {
  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-6xl mx-auto px-4">

        {/* =========================================================================
             ABOUT THE CRYPTEX PLATFORM (Exact Reference Content)
             ========================================================================= */}
        <section aria-labelledby="about-heading" className="mb-20">
          <div className="text-center mb-12">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono tracking-widest font-semibold mb-3"
              style={{
                background: 'rgba(0, 245, 160, 0.08)',
                border: '1px solid rgba(0, 245, 160, 0.35)',
                color: '#00f5a0',
              }}
            >
              <i className="fas fa-shield" aria-hidden="true" />
              <span>UNIVERSITY GRADUATION CAPSTONE PROJECT</span>
            </div>
            <h1 id="about-heading" className="text-white text-3xl md:text-5xl font-black tracking-tight mb-4 font-display">
              About the CryptEx Platform
            </h1>
            <p className="text-[#94b8b0] text-base md:text-lg max-w-2xl mx-auto font-ui leading-relaxed">
              A modern, educational cybersecurity and applied cryptography demonstration designed to explore symmetric encryption, asymmetric key exchange, and cryptographic hashing.
            </p>
          </div>

          {/* Project Objectives & Educational Value */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7 mb-14">
            {/* Project Objectives */}
            <motion.div
              className="glass-card p-7 rounded-2xl relative transition-all duration-300"
              style={{ borderColor: 'rgba(0, 245, 160, 0.35)' }}
              whileHover={{ y: -4, borderColor: '#00f5a0', boxShadow: '0 0 30px rgba(0, 245, 160, 0.2)' }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                style={{
                  background: 'rgba(0, 245, 160, 0.1)',
                  border: '1px solid #00f5a0',
                }}
              >
                <i className="fas fa-bullseye text-[#00f5a0] text-xl" aria-hidden="true" />
              </div>
              <h3 className="text-white text-xl font-bold mb-4 font-display">
                Project Objectives
              </h3>
              <ul className="text-[#94b8b0] text-sm leading-relaxed space-y-2.5 font-ui list-disc pl-5">
                <li>Provide an intuitive, visual playground for fundamental cryptographic standards.</li>
                <li>Bridge the gap between theoretical mathematical equations and executable source code.</li>
                <li>Demonstrate real-world encryption and decryption with authentic algorithms (AES, RSA, SHA-256).</li>
                <li>Illustrate key differences between symmetric, asymmetric, and hashing paradigms.</li>
              </ul>
            </motion.div>

            {/* Educational Value */}
            <motion.div
              className="glass-card p-7 rounded-2xl relative transition-all duration-300"
              style={{ borderColor: 'rgba(0, 245, 160, 0.35)' }}
              whileHover={{ y: -4, borderColor: '#00f5a0', boxShadow: '0 0 30px rgba(0, 245, 160, 0.2)' }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                style={{
                  background: 'rgba(0, 245, 160, 0.1)',
                  border: '1px solid #00f5a0',
                }}
              >
                <i className="fas fa-brain text-[#00f5a0] text-xl" aria-hidden="true" />
              </div>
              <h3 className="text-white text-xl font-bold mb-4 font-display">
                Educational Value
              </h3>
              <ul className="text-[#94b8b0] text-sm leading-relaxed space-y-2.5 font-ui list-disc pl-5">
                <li>Interactive breakdown of AES byte substitution, cyclic row shifts, and Galois field mixing.</li>
                <li>Hands-on prime factor generation and modular exponentiation for public-key RSA.</li>
                <li>Side-by-side Avalanche effect visualization demonstrating non-linearity in SHA-256.</li>
                <li>Complete transparency: view, copy, and download the exact underlying code.</li>
              </ul>
            </motion.div>
          </div>

          {/* Comparative Analysis Table */}
          <div className="glass-card p-6 md:p-8 rounded-2xl mb-14" style={{ borderColor: 'rgba(0, 245, 160, 0.25)' }}>
            <h2 className="text-white text-lg md:text-xl font-bold mb-6 font-display flex items-center gap-2.5">
              <i className="fas fa-table-columns text-[#00f5a0]" aria-hidden="true" />
              <span>Comparative Analysis: Encryption, Decryption & Hashing</span>
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse font-ui">
                <thead>
                  <tr className="border-b-2 border-[#00f5a0]/40 text-[#00f5a0] font-mono text-xs uppercase">
                    <th className="py-3 px-4 font-bold">Dimension</th>
                    <th className="py-3 px-4 font-bold">AES (Symmetric)</th>
                    <th className="py-3 px-4 font-bold">RSA (Asymmetric)</th>
                    <th className="py-3 px-4 font-bold">SHA-256 (Hashing)</th>
                  </tr>
                </thead>
                <tbody className="text-[#94b8b0] divide-y divide-[#00f5a0]/10 text-xs md:text-sm">
                  <tr>
                    <td className="py-3.5 px-4 font-semibold text-white">Key Structure</td>
                    <td className="py-3.5 px-4">Single Shared Secret Key (128, 192, 256 bits)</td>
                    <td className="py-3.5 px-4">Dual Keys: Public (e, n) & Private (d, n)</td>
                    <td className="py-3.5 px-4">No Key Required (Keyless Function)</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-semibold text-white">Directionality</td>
                    <td className="py-3.5 px-4">Two-way (Reversible with Secret Key)</td>
                    <td className="py-3.5 px-4">Two-way (Reversible with Private Key)</td>
                    <td className="py-3.5 px-4">One-way (Strictly Irreversible)</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-semibold text-white">Output Length</td>
                    <td className="py-3.5 px-4">Multiple of 16 bytes (PKCS#7 padded)</td>
                    <td className="py-3.5 px-4">Integer array (1 per character code)</td>
                    <td className="py-3.5 px-4">Fixed 256 bits (64 hex characters)</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-semibold text-white">Computational Speed</td>
                    <td className="py-3.5 px-4">Extremely Fast (Ideal for bulk data)</td>
                    <td className="py-3.5 px-4">Computationally Intensive (Modular Exponentiation)</td>
                    <td className="py-3.5 px-4">High Throughput (Stream hashing)</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-semibold text-white">Primary Use Case</td>
                    <td className="py-3.5 px-4">Database encryption, hard drives, VPNs</td>
                    <td className="py-3.5 px-4">Key exchange, TLS certificates, signatures</td>
                    <td className="py-3.5 px-4">Integrity checks, password hashing, blockchain</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Footer Signature */}
        <p className="text-center font-mono text-xs text-[#5e857e] tracking-wider uppercase mb-16">
          CryptEx — Cryptography Research & Verification Platform
        </p>

      </div>

      {/* ── How They Work Together ─────────────────────────────── */}
      <section
        className="py-20 px-4"
        style={{ background: '#061B16' }}
        aria-labelledby="harmony-heading"
      >
        <div className="mx-auto max-w-5xl">
          <div className="mb-14 text-center">
            <h2 id="harmony-heading" className="section-heading mb-3">
              How They Complement Each Other
            </h2>
            <p className="text-text2 font-ui max-w-xl mx-auto">
              Symmetric, asymmetric, and hashing cryptography fulfill distinct security guarantees in modern internet protocols.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                title: 'Confidentiality (Bulk Data)',
                algo: 'AES',
                icon: Shield,
                desc: 'Fast, hardware-accelerated symmetric encryption protects large files, databases, and network streams.',
              },
              {
                title: 'Authentication & Key Sharing',
                algo: 'RSA',
                icon: Key,
                desc: 'Asymmetric mathematics securely exchange symmetric session keys and produce non-repudiable digital signatures.',
              },
              {
                title: 'Integrity & Verification',
                algo: 'SHA-256',
                icon: Hash,
                desc: 'One-way collision-resistant digests ensure data has not been modified or corrupted in transit.',
              },
            ].map(pillar => {
              const Icon = pillar.icon
              return (
                <div
                  key={pillar.title}
                  className="glass-card p-6 flex flex-col gap-3 border border-border"
                >
                  <div className="w-10 h-10 rounded-xl bg-neon/10 border border-neon/30 flex items-center justify-center text-neon">
                    <Icon size={20} />
                  </div>
                  <h3 className="font-display font-semibold text-base text-neon">{pillar.title}</h3>
                  <p className="text-text2 text-xs font-mono">{pillar.algo}</p>
                  <p className="text-text text-sm font-ui leading-relaxed">{pillar.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
