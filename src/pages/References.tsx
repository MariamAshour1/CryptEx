import { motion } from 'framer-motion'
import { ExternalLink } from 'lucide-react'
import { REFERENCES } from '@/data/references'

const TAG_COLORS: Record<string, string> = {
  'FIPS 197':          '#00DDAA',
  'FIPS 180-4':        '#00FFC3',
  'RFC 8017':          '#0A8065',
  'NIST SP 800-38D':   '#00DDAA',
  'RFC 2104':          '#126B55',
  'Rijndael Submission': '#00FFC3',
  'RSA 1978':          '#0A8065',
  'OWASP Crypto':      '#00DDAA',
  'OWASP Passwords':   '#00DDAA',
}

export default function References() {
  return (
    <div className="min-h-screen py-20 px-4">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 text-center">
          <h1 className="section-heading mb-2">References & Standards</h1>
          <p className="text-text2 font-ui max-w-xl mx-auto">
            Primary sources for CRYPTEX technical content — standards, original papers, and security guidelines
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {REFERENCES.map((ref, i) => (
            <motion.article
              key={ref.tag}
              className="glass-card p-5 flex flex-col gap-3"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.4, delay: (i % 2) * 0.08 }}
            >
              {/* Tag + Year */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center px-2.5 py-1 rounded-full font-mono text-xs font-bold"
                  style={{
                    background: `${TAG_COLORS[ref.tag] ?? '#00DDAA'}18`,
                    border:     `1px solid ${TAG_COLORS[ref.tag] ?? '#00DDAA'}60`,
                    color:       TAG_COLORS[ref.tag] ?? '#00DDAA',
                  }}
                >
                  {ref.tag}
                </span>
                <span className="font-mono text-xs text-binary">{ref.year}</span>
              </div>

              {/* Title */}
              <h2 className="font-display font-bold text-sm text-text leading-snug flex-1">
                {ref.title}
              </h2>

              {/* Authors */}
              <p className="font-ui text-xs text-text2">{ref.authors}</p>

              {/* Link */}
              <a
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-neon hover:text-accent transition-colors min-h-[36px]"
                aria-label={`View ${ref.title} (opens in new tab)`}
              >
                <ExternalLink size={12} aria-hidden="true" />
                View Document
              </a>
            </motion.article>
          ))}
        </div>

        <p className="mt-10 text-center text-xs font-mono text-binary">
          All links point to official sources (nist.gov, rfc-editor.org, owasp.org, csail.mit.edu).
        </p>
      </div>
    </div>
  )
}
