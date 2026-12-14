import React, { useEffect, useRef } from 'react'

export const CyberLockCanvas: React.FC<{ className?: string }> = ({ className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number
    let angle = 0
    let mouseX = 0
    let mouseY = 0
    const binaryString = "0101000001011010100101100101101"

    function resize() {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = (rect.width || 420) * dpr
      canvas.height = (rect.height || 420) * dpr
    }

    resize()
    window.addEventListener('resize', resize)

    const handleMouseMove = (e: MouseEvent) => {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width > 0) {
        mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.4
        mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.4
      }
    }
    window.addEventListener('mousemove', handleMouseMove)

    function drawHexagon(cx: number, cy: number, size: number, rot: number) {
      if (!ctx) return
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = rot + (i * Math.PI / 3)
        const x = cx + size * Math.cos(a)
        const y = cy + size * Math.sin(a) * 0.6 // isometric tilt
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
    }

    function render() {
      if (!ctx || !canvas) return
      animId = requestAnimationFrame(render)

      const width = canvas.width
      const height = canvas.height
      const dpr = window.devicePixelRatio || 1
      const cx = width / 2
      const cy = height / 2
      const baseRadius = (Math.min(width, height) / 2) * 0.72

      ctx.clearRect(0, 0, width, height)
      angle += 0.015

      // 1. Ambient Background Radial Glow
      const glowGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, baseRadius * 1.4)
      glowGrad.addColorStop(0, 'rgba(0, 245, 160, 0.22)')
      glowGrad.addColorStop(0.4, 'rgba(0, 223, 162, 0.08)')
      glowGrad.addColorStop(1, 'rgba(2, 8, 7, 0)')
      ctx.fillStyle = glowGrad
      ctx.beginPath()
      ctx.arc(cx, cy, baseRadius * 1.4, 0, Math.PI * 2)
      ctx.fill()

      // 2. Tilted Orbital Binary Ring (Outer)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-0.35 + mouseY * 0.2)

      const ringRadiusX = baseRadius * 1.15
      const ringRadiusY = baseRadius * 0.38

      ctx.beginPath()
      ctx.ellipse(0, 0, ringRadiusX, ringRadiusY, 0, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(0, 245, 160, 0.35)'
      ctx.lineWidth = 1.5 * dpr
      ctx.shadowColor = '#00f5a0'
      ctx.shadowBlur = 10 * dpr
      ctx.stroke()

      // Rotating binary characters along orbital ring
      const totalChars = 28
      ctx.font = `bold ${Math.round(11 * dpr)}px "JetBrains Mono", monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      for (let i = 0; i < totalChars; i++) {
        const charAngle = angle + (i * (Math.PI * 2 / totalChars))
        const px = ringRadiusX * Math.cos(charAngle)
        const py = ringRadiusY * Math.sin(charAngle)

        const depth = (Math.sin(charAngle) + 1) / 2 // 0 (back) to 1 (front)
        const alpha = 0.2 + depth * 0.8
        const char = binaryString[i % binaryString.length]

        ctx.save()
        ctx.fillStyle = depth > 0.7 ? '#ffffff' : `rgba(0, 245, 160, ${alpha})`
        ctx.shadowColor = '#00f5a0'
        ctx.shadowBlur = (depth > 0.7 ? 12 : 4) * dpr
        ctx.fillText(char, px, py)
        ctx.restore()
      }
      ctx.restore()

      // 3. Central Hexagonal Cyber Glass Shield
      const hexSize = baseRadius * 0.65
      const hexTilt = 0.52 + mouseX * 0.1

      // Back glow
      ctx.save()
      drawHexagon(cx, cy, hexSize * 1.1, hexTilt)
      ctx.fillStyle = 'rgba(0, 245, 160, 0.08)'
      ctx.fill()
      ctx.restore()

      // Hexagon border 1
      ctx.save()
      drawHexagon(cx, cy, hexSize, hexTilt)
      ctx.fillStyle = 'rgba(6, 26, 24, 0.85)'
      ctx.fill()
      ctx.lineWidth = 3 * dpr
      ctx.strokeStyle = '#00f5a0'
      ctx.shadowColor = '#00f5a0'
      ctx.shadowBlur = 18 * dpr
      ctx.stroke()
      ctx.restore()

      // Concentric inner hexagon
      ctx.save()
      drawHexagon(cx, cy, hexSize * 0.78, hexTilt)
      ctx.lineWidth = 1.5 * dpr
      ctx.strokeStyle = 'rgba(0, 223, 162, 0.45)'
      ctx.stroke()
      ctx.restore()

      // 4. Central Glowing Cyber Lock Icon
      ctx.save()
      ctx.translate(cx, cy - 4 * dpr)
      const lockScale = (baseRadius / 150) * dpr

      // Lock Shackle (Loop)
      ctx.beginPath()
      ctx.arc(0, -18 * lockScale, 18 * lockScale, Math.PI, 0, false)
      ctx.lineWidth = 7 * lockScale
      ctx.strokeStyle = '#00f5a0'
      ctx.shadowColor = '#00f5a0'
      ctx.shadowBlur = 16 * dpr
      ctx.lineCap = 'round'
      ctx.stroke()

      // Lock Body
      ctx.beginPath()
      const bw = 46 * lockScale
      const bh = 36 * lockScale
      const bx = -bw / 2
      const by = -6 * lockScale
      const br = 6 * lockScale
      if ((ctx as any).roundRect) {
        (ctx as any).roundRect(bx, by, bw, bh, br)
      } else {
        ctx.rect(bx, by, bw, bh)
      }
      ctx.fillStyle = 'rgba(2, 20, 18, 0.95)'
      ctx.fill()
      ctx.lineWidth = 3.5 * lockScale
      ctx.strokeStyle = '#00f5a0'
      ctx.shadowColor = '#00f5a0'
      ctx.shadowBlur = 20 * dpr
      ctx.stroke()

      // Keyhole circle
      ctx.beginPath()
      ctx.arc(0, 8 * lockScale, 5 * lockScale, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = '#00f5a0'
      ctx.shadowBlur = 12 * dpr
      ctx.fill()

      // Keyhole slot
      ctx.beginPath()
      ctx.moveTo(-2.5 * lockScale, 10 * lockScale)
      ctx.lineTo(2.5 * lockScale, 10 * lockScale)
      ctx.lineTo(4 * lockScale, 20 * lockScale)
      ctx.lineTo(-4 * lockScale, 20 * lockScale)
      ctx.closePath()
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.restore()
    }

    render()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={className || "w-full h-full block rounded-2xl"}
      style={{ maxWidth: '480px', aspectRatio: '1/1' }}
      aria-label="3D Interactive Cryptographic Vault"
    />
  )
}
