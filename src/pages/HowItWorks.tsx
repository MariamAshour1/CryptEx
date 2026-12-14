import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Sparkles } from 'lucide-react'
import { ALGORITHMS, AES_CTR_INFO, type AlgorithmId, type AlgorithmInfo } from '@/data/algorithms'
import { AlgorithmIcon } from '@/components/ui/AlgorithmIcon'
import { AlgoBadge } from '@/components/ui/AlgoBadge'
import { AESArchitectureDiagram } from '@/components/diagrams/AESArchitectureDiagram'
import { AESCTRArchitectureDiagram } from '@/components/diagrams/AESCTRArchitectureDiagram'

const ALGO_TABS: { id: AlgorithmId; label: string }[] = [
  { id: 'aes', label: 'AES' },
  { id: 'rsa', label: 'RSA' },
  { id: 'sha256', label: 'SHA-256' },
]

function FlowDiagram({ info }: { info: AlgorithmInfo }) {
  return (
    <div className="glass-card p-6">
      <h3 className="font-display font-bold text-lg text-neon mb-4">Algorithm Flow</h3>
      <div className="flex flex-wrap items-center gap-2" aria-label={`${info.name} algorithm flow`}>
        {info.flow.map((node, i) => (
          <div key={node.id} className="flex items-center gap-2">
            <div
              className={`px-3 py-2 rounded-lg text-xs font-mono text-center ${
                node.type === 'input'
                  ? 'bg-green2/20 border border-green2 text-accent'
                  : node.type === 'output'
                  ? 'border text-neon neon-border'
                  : 'bg-card border border-border text-text2'
              }`}
              style={{ minWidth: '90px', whiteSpace: 'pre-line' }}
            >
              {node.label}
            </div>
            {i < info.flow.length - 1 && (
              <ChevronRight size={14} className="text-border flex-shrink-0" aria-hidden="true" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function AlgoContent({ algo, aesMode }: { algo: AlgorithmId; aesMode: 'ecb' | 'ctr' }) {
  const info = algo === 'aes' && aesMode === 'ctr' ? AES_CTR_INFO : ALGORITHMS[algo]
  return (
    <motion.div
      key={algo === 'aes' ? `${algo}-${aesMode}` : algo}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      {/* Overview with hover effects */}
      <motion.div
        className="glass-card p-6 md:p-8 transition-all duration-300 relative overflow-hidden group"
        whileHover={{ y: -4, borderColor: '#00FFC3', boxShadow: '0 0 30px rgba(0,255,195,0.2)' }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-neon/5 rounded-full blur-2xl group-hover:bg-neon/15 transition-all pointer-events-none" />
        <div className="flex flex-wrap items-start gap-4 mb-6">
          <AlgorithmIcon algorithm={algo} size={48} glow />
          <div>
            <h2 className="font-display font-bold text-2xl md:text-3xl text-neon">{info.fullName}</h2>
            <div className="flex flex-wrap gap-2 mt-2 text-xs font-mono text-text2">
              <span>Designer: {info.designer}</span>
              <span>·</span>
              <span>Standard: {info.standard}</span>
              <span>·</span>
              <span>Year: {info.year}</span>
            </div>
          </div>
        </div>
        <p className="text-text font-ui leading-relaxed mb-6">{info.description}</p>

        <div className="grid gap-6 md:grid-cols-2">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="p-4 rounded-xl bg-bg2/60 border border-border/60 transition-colors hover:border-accent/50"
          >
            <h3 className="font-display font-semibold text-sm text-accent mb-3 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={14} /> Key Facts
            </h3>
            <ul className="space-y-2" aria-label={`${info.name} key facts`}>
              {info.keyFacts.map(f => (
                <li key={f} className="flex items-start gap-2 text-sm font-ui text-text">
                  <span className="text-neon mt-1 flex-shrink-0" aria-hidden="true">▸</span>
                  {f}
                </li>
              ))}
            </ul>
          </motion.div>
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="p-4 rounded-xl bg-bg2/60 border border-border/60 transition-colors hover:border-neon/50"
          >
            <h3 className="font-display font-semibold text-sm text-neon mb-3 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={14} /> Real-World Uses
            </h3>
            <ul className="space-y-2" aria-label={`${info.name} real-world uses`}>
              {info.realUses.map(u => (
                <li key={u} className="flex items-start gap-2 text-sm font-ui text-text">
                  <span className="text-green2 mt-1 flex-shrink-0" aria-hidden="true">◆</span>
                  {u}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </motion.div>

      {/* Steps */}
      <div>
        <h2 className="font-display font-bold text-xl text-text mb-6">
          How It Works — Step by Step
        </h2>
        <div className="space-y-4">
          {info.steps.map((step, i) => (
            <motion.div
              key={step.id}
              className="step-card group transition-all duration-300"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              whileHover={{ x: 6, borderColor: '#00FFC3', boxShadow: '0 0 20px rgba(0,255,195,0.15)' }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-mono font-bold text-sm group-hover:scale-110 transition-transform"
                  style={{ background: 'rgba(0,255,195,0.15)', border: '1px solid #00FFC3', color: '#00FFC3' }}
                  aria-hidden="true"
                >
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-semibold text-base text-neon mb-1 group-hover:text-accent transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-text font-ui text-sm leading-relaxed mb-3">{step.explanation}</p>
                  <pre
                    className="font-mono text-xs rounded-lg p-3 overflow-x-auto group-hover:border-neon transition-colors"
                    style={{ background: '#061B16', border: '1px solid #126B55', color: '#00DDAA' }}
                    aria-label={`Formula for ${step.title}`}
                  >
                    {step.formula}
                  </pre>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Architectural Diagram for AES */}
      {algo === 'aes' && (
        aesMode === 'ctr' ? <AESCTRArchitectureDiagram /> : <AESArchitectureDiagram />
      )}

      {/* Flow diagram */}
      <FlowDiagram info={info} />
    </motion.div>
  )
}

export default function HowItWorks() {
  const [active, setActive] = useState<AlgorithmId>('aes')
  const [aesMode, setAesMode] = useState<'ecb' | 'ctr'>('ecb')

  return (
    <div className="min-h-screen py-20 px-4">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="section-heading mb-2">How It Works</h1>
          <p className="text-text2 font-ui">
            Deep-dive into the mathematics and mechanics of each algorithm
          </p>
        </div>

        {/* Sticky switcher + badge */}
        <div
          className="sticky top-20 z-30 mb-8"
          style={{ background: 'rgba(2,11,9,0.95)', backdropFilter: 'blur(12px)', paddingTop: '0.5rem', paddingBottom: '0.5rem' }}
        >
          <div className="flex flex-col items-center gap-3">
            <div
              className="inline-flex rounded-full p-1"
              style={{ background: '#061B16', border: '1px solid #126B55' }}
              role="tablist"
              aria-label="Select algorithm"
            >
              {ALGO_TABS.map(tab => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active === tab.id}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => setActive(tab.id)}
                  className="relative px-5 py-2 rounded-full font-mono text-sm font-semibold transition-colors min-h-[44px]"
                  style={{
                    color: active === tab.id ? '#020B09' : '#A3C9BA',
                    zIndex: 1,
                  }}
                >
                  {active === tab.id && (
                    <motion.span
                      layoutId="how-tab-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'linear-gradient(135deg, #00DDAA, #00FFC3)', zIndex: -1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  {tab.label}
                </button>
              ))}
            </div>

            {active === 'aes' && (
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
                    className="relative px-4 py-1.5 rounded-full font-mono text-xs font-semibold transition-colors"
                    style={{
                      color: aesMode === mode ? '#020B09' : '#A3C9BA',
                      zIndex: 1,
                    }}
                  >
                    {aesMode === mode && (
                      <motion.span
                        layoutId="how-aes-mode-pill"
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

            <AlgoBadge algorithm={active} animated />
          </div>
        </div>

        {/* Content */}
        <div role="tabpanel" id={`panel-${active}`} aria-label={`${ALGORITHMS[active].name} content`}>
          <AnimatePresence mode="wait">
            <AlgoContent key={active === 'aes' ? `${active}-${aesMode}` : active} algo={active} aesMode={aesMode} />
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
