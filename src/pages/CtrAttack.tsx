import React, { useEffect, useMemo, useRef, useState } from 'react'
import ctrAttackHtml from '../../public/aes-ctr-nonce-reuse.html?raw'
import ctrAttackCss from '../../public/aes-ctr-nonce-reuse.css?raw'
import ctrAttackJs from '../../public/aes-ctr-nonce-reuse.js?raw'

/**
 * Builds a self-contained embedded HTML document for offline/file:// access
 * where relative ./aes-ctr-nonce-reuse.html assets are not adjacent to CRYPTEX.html.
 */
function buildEmbeddedSrcDoc(): string {
  const safeJs = ctrAttackJs.replace(/<\/script>/gi, '<\\/script>')
  const resizeBridge = `<script>
(() => {
  const postHeight = () => {
    if (window.parent && window.parent !== window) {
      const appRoot = document.getElementById('ctrnrAppRoot');
      const height = appRoot
        ? Math.ceil(appRoot.getBoundingClientRect().height)
        : (document.body ? document.body.offsetHeight : document.documentElement.offsetHeight);
      window.parent.postMessage({ type: 'ctrnr-resize', height }, '*');
    }
  };
  const target = document.getElementById('ctrnrAppRoot') || document.body;
  if (typeof ResizeObserver !== 'undefined' && target) {
    new ResizeObserver(postHeight).observe(target);
  }
  window.addEventListener('load', postHeight);
  setTimeout(postHeight, 120);
  setTimeout(postHeight, 400);
})();
</script>`

  return ctrAttackHtml
    .replace('<link rel="stylesheet" href="./aes-ctr-nonce-reuse.css" />', () => `<style>${ctrAttackCss}</style>`)
    .replace('<body class="ctrnr-body">', () => '<body class="ctrnr-body ctrnr-is-embedded">')
    .replace(
      '<script src="./aes-ctr-nonce-reuse.js" defer></script>',
      () => `<script>${safeJs}</script>\n${resizeBridge}`
    )
}

/**
 * Dedicated route page for the AES-CTR Nonce Reuse Attack Simulation.
 * Uses the standalone public HTML document over HTTP(S) and a self-contained
 * srcDoc bundle when opened directly via file:// (CRYPTEX.html).
 */
const CtrAttack: React.FC = () => {
  const [frameHeight, setFrameHeight] = useState<number>(980)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'
  const embeddedSrcDoc = useMemo(() => (isFileProtocol ? buildEmbeddedSrcDoc() : undefined), [isFileProtocol])

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const fromIframe = iframeRef.current?.contentWindow != null && event.source === iframeRef.current.contentWindow
      if (!fromIframe && event.origin !== window.location.origin) return
      if (
        event.data &&
        typeof event.data === 'object' &&
        event.data.type === 'ctrnr-resize' &&
        typeof event.data.height === 'number'
      ) {
        let nextHeight = Math.ceil(event.data.height)
        try {
          const appRoot = iframeRef.current?.contentDocument?.getElementById('ctrnrAppRoot')
          if (appRoot) {
            nextHeight = Math.ceil(appRoot.getBoundingClientRect().height)
          }
        } catch {
          // Cross-origin or opaque-origin iframe: use posted height directly.
        }
        setFrameHeight(Math.max(400, nextHeight))
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  return (
    <section className="min-h-screen px-2 sm:px-4 py-4" aria-label="AES-CTR Nonce Reuse Attack Simulation">
      <div className="mx-auto max-w-7xl">
        <iframe
          ref={iframeRef}
          src={isFileProtocol ? undefined : './aes-ctr-nonce-reuse.html?embed=1'}
          srcDoc={embeddedSrcDoc}
          title="AES-CTR Nonce Reuse Attack — Interactive Simulation"
          className="w-full border-0 bg-transparent block"
          style={{ height: `${frameHeight}px`, backgroundColor: 'transparent' }}
        />
      </div>
    </section>
  )
}

export default CtrAttack
