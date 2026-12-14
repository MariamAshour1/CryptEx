import { useNavigate, Link } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { ArrowRight, FileCode, Shield } from 'lucide-react'
import { CyberLockCanvas } from '@/components/ui/CyberLockCanvas'
import { AlgorithmIcon } from '@/components/ui/AlgorithmIcon'

const fadeUp: any = {
  hidden: { opacity: 0, y: 32 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.12, ease: 'easeOut' },
  }),
}

export default function Home() {
  const navigate = useNavigate()
  const featureRef = useRef<HTMLDivElement>(null)
  const featureInView = useInView(featureRef, { once: true, amount: 0.15 })

  return (
    <div className="min-h-screen">
      {/* ── Reference-Matched Cyber Hero Section ─────────────── */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden px-6 py-16">
        {/* Ambient Top Glow */}
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-96 -z-10"
          style={{
            background: 'radial-gradient(ellipse at 50% 0%, rgba(0, 245, 160, 0.15) 0%, rgba(0, 223, 162, 0.05) 50%, transparent 80%)'
          }}
        />

        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left Column: Cyber Brand & CTA */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="flex flex-col items-start text-left space-y-6"
          >
            {/* Mystery Badge */}
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono tracking-widest font-semibold"
              style={{
                background: 'rgba(0, 245, 160, 0.08)',
                border: '1px solid rgba(0, 245, 160, 0.35)',
                color: '#00f5a0',
                boxShadow: '0 0 15px rgba(0, 245, 160, 0.12)'
              }}
            >
              <Shield size={14} className="text-[#00f5a0]" />
              <span>THREE ALGORITHMS • ONE MYSTERY</span>
            </div>

            <p className="text-xs md:text-sm font-mono tracking-widest text-[#00dfa2] uppercase font-bold">
              WELCOME TO
            </p>

            {/* Giant Title */}
            <h1
              className="font-display font-black text-white tracking-tight leading-none"
              style={{ fontSize: 'clamp(3rem, 6vw, 4.8rem)' }}
            >
              Crypt<span className="text-[#00f5a0] drop-shadow-[0_0_25px_rgba(0,245,160,0.5)]">Ex</span>
            </h1>

            {/* Gradient Subheading */}
            <h2
              className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-white via-[#00f5a0] to-[#00dfa2] bg-clip-text text-transparent"
              style={{ fontFamily: 'Sora, sans-serif' }}
            >
              Explore the World of Cryptography.
            </h2>

            {/* Body Description */}
            <p className="text-[#94b8b0] text-sm md:text-base leading-relaxed max-w-xl font-ui">
              Explore the power of cryptography with AES, RSA, and SHA-256 — where data meets security. Experience real-time mathematical operations, inspect original source implementations, and simulate symmetric, asymmetric, and cryptographic hashing pipelines.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => navigate('/visualization')}
                className="btn-primary flex items-center gap-2 px-7 py-3 text-sm font-bold tracking-wider"
              >
                <span>START EXPLORING</span>
                <ArrowRight size={16} />
              </button>

              <button
                onClick={() => navigate('/code')}
                className="btn-secondary flex items-center gap-2 px-6 py-3 text-sm font-semibold tracking-wider"
              >
                <FileCode size={16} className="text-[#00f5a0]" />
                <span>VIEW SOURCE CODE</span>
              </button>
            </div>

            {/* Key Metric Highlights Bar */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[rgba(0,245,160,0.18)] w-full max-w-lg">
              <div>
                <div className="text-lg md:text-xl font-mono font-bold text-[#00f5a0]">AES-256</div>
                <div className="text-[11px] font-mono text-[#5e857e] uppercase">Symmetric Cipher</div>
              </div>
              <div>
                <div className="text-lg md:text-xl font-mono font-bold text-[#00f5a0]">RSA-65537</div>
                <div className="text-[11px] font-mono text-[#5e857e] uppercase">Trapdoor Cipher</div>
              </div>
              <div>
                <div className="text-lg md:text-xl font-mono font-bold text-[#00f5a0]">SHA-256</div>
                <div className="text-[11px] font-mono text-[#5e857e] uppercase">Cryptographic Hash</div>
              </div>
            </div>
          </motion.div>

          {/* Right Column: 3D Isometric Cyber Lock Vault */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="flex items-center justify-center relative"
          >
            <div className="relative w-full max-w-[460px] aspect-square flex items-center justify-center p-2 rounded-3xl bg-[rgba(6,22,20,0.45)] border border-[rgba(0,245,160,0.25)] shadow-[0_0_50px_rgba(0,245,160,0.15)]">
              <CyberLockCanvas />
            </div>
          </motion.div>

        </div>
      </section>

      {/* ── Meet the Team Section ──────────────────────────────── */}
      <section
        id="meet-the-team"
        className="py-20 px-4 border-t border-[rgba(0,245,160,0.12)]"
        aria-labelledby="meet-team-heading"
      >
        <div className="mx-auto max-w-6xl space-y-14">
          {/* Section Title */}
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
          >
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono tracking-widest font-semibold mb-3"
              style={{
                background: 'rgba(0, 245, 160, 0.08)',
                border: '1px solid rgba(0, 245, 160, 0.35)',
                color: '#00f5a0',
              }}
            >
              <i className="fas fa-users-gear" aria-hidden="true" />
              <span>ACADEMIC SUPERVISION & DEVELOPMENT TEAM</span>
            </div>
            <h2 id="meet-team-heading" className="section-heading mb-3">
              Meet the Team
            </h2>
            <p className="text-text2 font-ui max-w-2xl mx-auto text-sm md:text-base">
              Academic supervisors and computer science students behind CryptEx
            </p>
          </motion.div>

          {/* Supervisors (Visually Distinguished Tier) */}
          <div className="space-y-5">
            <div className="flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-widest text-[#00f5a0]">
              <i className="fas fa-graduation-cap" aria-hidden="true" />
              <span>Project Supervision</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7 max-w-3xl mx-auto">
              {/* Project Supervisor */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5 }}
                whileHover={{ y: -6, borderColor: '#00f5a0', boxShadow: '0 0 30px rgba(0, 245, 160, 0.25)' }}
                className="glass-card p-7 text-center rounded-2xl relative group transition-all duration-300"
                style={{ borderColor: 'rgba(0, 245, 160, 0.4)' }}
              >
                <div
                  className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center transition-transform group-hover:scale-105"
                  style={{
                    background: 'rgba(0, 245, 160, 0.1)',
                    border: '2px solid #00f5a0',
                    boxShadow: '0 0 16px rgba(0, 245, 160, 0.25)',
                  }}
                >
                  <i className="fas fa-user-tie text-[#00f5a0] text-3xl" aria-hidden="true" />
                </div>
                <span
                  className="inline-block px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-widest mb-3 uppercase"
                  style={{
                    background: 'rgba(0, 245, 160, 0.12)',
                    border: '1px solid #00f5a0',
                    color: '#00f5a0',
                  }}
                >
                  Project Supervisor
                </span>
                <h3 className="text-white text-xl font-bold font-display">
                  Prof. Wael Abd Elkader Awad
                </h3>
              </motion.div>

              {/* Co-Supervisor */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                whileHover={{ y: -6, borderColor: '#00f5a0', boxShadow: '0 0 30px rgba(0, 245, 160, 0.25)' }}
                className="glass-card p-7 text-center rounded-2xl relative group transition-all duration-300"
                style={{ borderColor: 'rgba(0, 245, 160, 0.4)' }}
              >
                <div
                  className="w-20 h-20 mx-auto mb-5 rounded-full flex items-center justify-center transition-transform group-hover:scale-105"
                  style={{
                    background: 'rgba(0, 245, 160, 0.1)',
                    border: '2px solid #00f5a0',
                    boxShadow: '0 0 16px rgba(0, 245, 160, 0.25)',
                  }}
                >
                  <i className="fas fa-user-graduate text-[#00f5a0] text-3xl" aria-hidden="true" />
                </div>
                <span
                  className="inline-block px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-widest mb-3 uppercase"
                  style={{
                    background: 'rgba(0, 210, 180, 0.12)',
                    border: '1px solid #00d2b4',
                    color: '#00d2b4',
                  }}
                >
                  Co-Supervisor
                </span>
                <h3 className="text-white text-xl font-bold font-display">
                  Eng. Ebrahim Elgazar
                </h3>
              </motion.div>
            </div>
          </div>

          {/* Team Members */}
          <div className="space-y-5">
            <div className="flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-widest text-[#00dfa2]">
              <i className="fas fa-code" aria-hidden="true" />
              <span>Team Members</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
              {[
                { name: 'Ali Eleter', id: '812745196', role: 'CS Student', icon: 'fas fa-code' },
                { name: 'Mariam Ashour', id: '812761154', role: 'CS Student', icon: 'fas fa-fingerprint' },
                { name: 'Menna Ragab', id: '812716512', role: 'CS Student', icon: 'fas fa-cubes' },
                { name: 'Farah Sameh', id: '812712876', role: 'CS Student', icon: 'fas fa-layer-group' },
                { name: 'Nada Khaled', id: '812717219', role: 'CS Student', icon: 'fas fa-key' },
              ].map((member, i) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: i * 0.06 }}
                  whileHover={{ y: -6, scale: 1.03, borderColor: '#00f5a0', boxShadow: '0 0 25px rgba(0, 245, 160, 0.25)' }}
                  className="glass-card p-6 text-center rounded-2xl flex flex-col items-center justify-between transition-all duration-300 group"
                  style={{ borderColor: 'rgba(0, 245, 160, 0.25)' }}
                >
                  <div
                    className="w-14 h-14 mx-auto mb-4 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                    style={{
                      background: 'rgba(0, 245, 160, 0.1)',
                      border: '1px solid #00f5a0',
                      boxShadow: '0 0 12px rgba(0, 245, 160, 0.2)',
                    }}
                  >
                    <i className={`${member.icon} text-[#00f5a0] text-xl`} aria-hidden="true" />
                  </div>
                  <h3 className="text-white text-base font-bold font-display group-hover:text-[#00f5a0] transition-colors mb-2">
                    {member.name}
                  </h3>
                  <div className="space-y-1.5 w-full">
                    <div
                      className="px-2.5 py-1 rounded-lg text-[11px] font-mono text-[#94b8b0]"
                      style={{
                        background: 'rgba(0, 245, 160, 0.05)',
                        border: '1px solid rgba(0, 245, 160, 0.18)',
                      }}
                    >
                      ID: {member.id}
                    </div>
                    <span className="text-[#00dfa2] text-xs font-mono font-medium block">
                      {member.role}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature Cards ──────────────────────────────────────── */}
      <section
        id="how-it-works"
        ref={featureRef}
        className="py-24 px-4"
        aria-labelledby="pillars-heading"
      >
        <div className="mx-auto max-w-6xl">
          <motion.div
            className="mb-14 text-center"
            initial={{ opacity: 0, y: 24 }}
            animate={featureInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
          >
            <h2 id="pillars-heading" className="section-heading mb-3">
              Three Pillars of Modern Cryptography
            </h2>
            <p className="text-text2 font-ui max-w-2xl mx-auto">
              AES, RSA, and SHA-256 solve different security problems — together they protect virtually all secure communication on the internet.
            </p>
          </motion.div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                algo: 'aes' as const,
                name: 'AES',
                subtitle: 'Advanced Encryption Standard',
                desc: 'Symmetric block cipher that encrypts data in 128-bit blocks across 10, 12, or 14 rounds of substitution and permutation.',
                facts: ['128-bit blocks', '10 / 12 / 14 rounds', '128 / 192 / 256-bit keys', 'FIPS 197 standard'],
                delay: 0,
              },
              {
                algo: 'rsa' as const,
                name: 'RSA',
                subtitle: 'Rivest-Shamir-Adleman',
                desc: 'Asymmetric encryption based on the mathematical difficulty of factoring large prime numbers.',
                facts: ['Public & private keys', 'Prime factoring barrier', 'RFC 8017 standard', 'Modular inverse pow(e, -1, phi)'],
                delay: 0.1,
              },
              {
                algo: 'sha256' as const,
                name: 'SHA-256',
                subtitle: 'Secure Hash Algorithm',
                desc: 'One-way cryptographic hash function producing a fixed 256-bit digest from any input. Never encrypts.',
                facts: ['256-bit output', '64 rounds', 'FIPS 180-4 standard', 'Avalanche effect'],
                delay: 0.2,
              },
            ].map(card => (
              <motion.article
                key={card.algo}
                className="glass-card p-6 flex flex-col gap-4 relative group overflow-hidden transition-all duration-300"
                initial={{ opacity: 0, y: 32 }}
                animate={featureInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: card.delay }}
                whileHover={{ y: -8, scale: 1.025, borderColor: '#00f5a0', boxShadow: '0 0 35px rgba(0,245,160,0.25)' }}
              >
                <div className="absolute -top-12 -right-12 w-28 h-28 bg-[#00f5a0]/10 rounded-full blur-xl group-hover:bg-[#00f5a0]/20 transition-all pointer-events-none" />
                <AlgorithmIcon algorithm={card.algo} size={40} glow />
                <div>
                  <h3 className="font-display font-bold text-xl text-[#00f5a0] group-hover:text-[#00dfa2] transition-colors">{card.name}</h3>
                  <p className="text-text2 text-sm font-ui">{card.subtitle}</p>
                </div>
                <p className="text-text font-ui text-sm leading-relaxed flex-1">{card.desc}</p>
                <ul className="space-y-1.5" aria-label={`${card.name} key facts`}>
                  {card.facts.map(f => (
                    <li key={f} className="flex items-center gap-2 text-xs font-mono text-text2 group-hover:text-text transition-colors">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00dfa2] flex-shrink-0 group-hover:bg-[#00f5a0] transition-colors" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/how-it-works"
                  className="text-xs font-semibold text-[#00f5a0] hover:text-[#00dfa2] transition-colors flex items-center gap-1 mt-2"
                  aria-label={`Learn more about ${card.name}`}
                >
                  Learn More →
                </Link>
              </motion.article>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
