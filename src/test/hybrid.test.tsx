import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { bytesToHex } from '@/algorithms/aes'
import {
  buildEncryptedFilename,
  generateHybridRSAKeyPair,
  hybridDecryptBytes,
  hybridEncryptBytes,
  parseEnc1File,
  restoreOriginalFilename,
  sha256HexBytes,
} from '@/algorithms/hybrid'
import {
  buildHybridDecryptSteps,
  buildHybridEncryptSteps,
  getHybridNarrationMeta,
} from '@/algorithms/hybridSteps'
import Visualization from '@/pages/Visualization'

describe('Hybrid AES-CTR + RSA-OAEP + SHA-256 Engine', () => {
  it('round-trips UTF-8 text, empty (0 B), small, multi-block, and partial-block payloads', async () => {
    const kp = await generateHybridRSAKeyPair()

    const cases: { label: string; bytes: Uint8Array }[] = [
      { label: 'empty 0 B', bytes: new Uint8Array(0) },
      { label: '1 byte', bytes: new Uint8Array([0x41]) },
      { label: 'small 5 bytes', bytes: new TextEncoder().encode('Hello') },
      { label: 'exact 16-byte block', bytes: new TextEncoder().encode('0123456789ABCDEF') },
      { label: 'partial final block (19 B)', bytes: new TextEncoder().encode('Partial final block') },
      { label: 'UTF-8 text multi-block', bytes: new TextEncoder().encode('HELLO WORLD, WELCOME TO CRYPTEX — 🔐 Hybrid AES-CTR + RSA-OAEP + SHA-256!') },
    ]

    for (const tc of cases) {
      const enc = await hybridEncryptBytes(tc.bytes, kp.publicKey)
      expect(enc.header.magic).toBe('ENC1')
      expect(enc.header.keyLength).toBe(256)
      expect(enc.header.nonce.length).toBe(12)
      expect(enc.header.fileHash).toBe(sha256HexBytes(tc.bytes))
      expect(enc.ciphertext.length).toBe(tc.bytes.length) // CTR produces exact byte length (no padding)

      const dec = await hybridDecryptBytes(enc.encryptedFileBytes, kp.privateKey)
      expect(dec.integrityValid).toBe(true)
      expect(dec.calculatedHash).toBe(enc.fileHash)
      expect(dec.storedHash).toBe(enc.fileHash)
      expect(bytesToHex(dec.recoveredSessionKey)).toBe(bytesToHex(enc.sessionKey))
      expect(bytesToHex(dec.recoveredBytes)).toBe(bytesToHex(tc.bytes))
    }
  })

  it('round-trips simulated PNG image, WAV audio, PDF, large >256KB binary, and arbitrary binary payloads', async () => {
    const kp = await generateHybridRSAKeyPair()

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0xde, 0xad, 0xbe, 0xef])
    const wavBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45, 0x66, 0x6d, 0x74, 0x20, 0x10, 0x00, 0x00, 0x00])
    const pdfBytes = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n')

    const largeBinary = new Uint8Array(300_003) // > 256 KB with partial final block
    for (let i = 0; i < largeBinary.length; i++) largeBinary[i] = (i * 131 + 17) & 0xff

    for (const payload of [pngBytes, wavBytes, pdfBytes, largeBinary]) {
      const enc = await hybridEncryptBytes(payload, kp.publicKey)
      const dec = await hybridDecryptBytes(enc.encryptedFileBytes, kp.privateKey)
      expect(dec.integrityValid).toBe(true)
      expect(bytesToHex(dec.recoveredBytes)).toBe(bytesToHex(payload))
    }
  })

  it('rejects wrong RSA private key, modified ciphertext, modified stored hash, and invalid headers', async () => {
    const kp1 = await generateHybridRSAKeyPair()
    const kp2 = await generateHybridRSAKeyPair()
    const payload = new TextEncoder().encode('Confidential payload for tamper checks')
    const enc = await hybridEncryptBytes(payload, kp1.publicKey)

    // Wrong RSA private key
    await expect(hybridDecryptBytes(enc.encryptedFileBytes, kp2.privateKey)).rejects.toThrow(/Decryption failed/i)

    // Modified ciphertext (1 bit flipped in final byte)
    const tamperedCt = new Uint8Array(enc.encryptedFileBytes)
    tamperedCt[tamperedCt.length - 1] ^= 0x01
    const decTamperedCt = await hybridDecryptBytes(tamperedCt, kp1.privateKey)
    expect(decTamperedCt.integrityValid).toBe(false)
    expect(decTamperedCt.calculatedHash).not.toBe(decTamperedCt.storedHash)

    // Modified stored hash inside ENC1 header
    const tamperedHash = new Uint8Array(enc.encryptedFileBytes)
    const hashOffset = 6 + enc.header.keyLength + 12
    tamperedHash[hashOffset] = tamperedHash[hashOffset] === 0x30 ? 0x31 : 0x30
    const decTamperedHash = await hybridDecryptBytes(tamperedHash, kp1.privateKey)
    expect(decTamperedHash.integrityValid).toBe(false)

    // Invalid / empty / truncated ENC1 headers
    expect(() => parseEnc1File(new Uint8Array(0))).toThrow(/empty/i)
    expect(() => parseEnc1File(new TextEncoder().encode('BAD1'))).toThrow(/too short|magic/i)
    expect(() => parseEnc1File(new TextEncoder().encode('BAD1000000'))).toThrow(/magic/i)
  })

  it('produces visualization steps containing exact real execution values', async () => {
    const kp = await generateHybridRSAKeyPair()
    const message = 'Exact visualization values!'
    const bytes = new TextEncoder().encode(message)
    const enc = await hybridEncryptBytes(bytes, kp.publicKey)

    const { steps: encSteps, stages: encStages } = buildHybridEncryptSteps(enc, kp.publicKey, {
      sourceType: 'text',
      filename: 'message.txt',
      mimeType: 'text/plain',
      byteLength: bytes.length,
      previewText: message,
    })
    expect(encStages.map(s => s.stageNumber)).toEqual([1, 2, 3, 4, 5, 6, 7])
    const sessionStep = encSteps.find(s => s.kind === 'session-key')
    expect(sessionStep?.hybridData?.sessionKeyHex).toBe(bytesToHex(enc.sessionKey))
    const nonceStep = encSteps.find(s => s.kind === 'nonce')
    expect(nonceStep?.hybridData?.nonceHex).toBe(bytesToHex(enc.nonce))
    const oaepStep = encSteps.find(s => s.kind === 'rsa-oaep')
    expect(oaepStep?.rsaStep?.oaepData?.ciphertextHex).toBe(enc.oaepTrace.ciphertextHex)
    const assembleStep = encSteps.find(s => s.kind === 'assemble')
    expect(assembleStep?.hybridData?.header?.fileHash).toBe(enc.fileHash)

    const dec = await hybridDecryptBytes(enc.encryptedFileBytes, kp.privateKey)
    const { steps: decSteps, stages: decStages } = buildHybridDecryptSteps(
      dec,
      buildEncryptedFilename('photo.png'),
      'restored_photo.png',
      'image/png'
    )
    expect(decStages.map(s => s.stageNumber)).toEqual([1, 2, 3, 4, 5])
    const verifyStep = decSteps.find(s => s.kind === 'verify')
    expect(verifyStep?.hybridData?.integrityValid).toBe(true)
    expect(verifyStep?.hybridData?.calculatedHash).toBe(enc.fileHash)
    expect(verifyStep?.hybridData?.storedHash).toBe(enc.fileHash)
  })

  it('assigns non-repeating canonical narration keys across rounds, blocks, and encrypt->decrypt', async () => {
    const kp = await generateHybridRSAKeyPair()
    // 25 bytes => 2 AES-CTR blocks (16 B + 9 B partial), exercising multi-block & multi-round steps
    const payload = new TextEncoder().encode('Multi-block narration msg')
    const enc = await hybridEncryptBytes(payload, kp.publicKey)
    const dec = await hybridDecryptBytes(enc.encryptedFileBytes, kp.privateKey)

    const { steps: encSteps } = buildHybridEncryptSteps(enc, kp.publicKey, {
      sourceType: 'text',
      filename: 'message.txt',
      mimeType: 'text/plain',
      byteLength: payload.length,
    })
    const { steps: decSteps } = buildHybridDecryptSteps(dec, 'encrypted_message.txt.enc', 'restored_message.txt', 'text/plain')

    const seen = new Set<string>()
    const spokenEncIds: string[] = []
    for (const s of encSteps) {
      const meta = getHybridNarrationMeta(s)
      if (meta.shouldSpeak && !seen.has(meta.key)) {
        seen.add(meta.key)
        spokenEncIds.push(meta.key)
      }
    }

    // AES SubBytes, ShiftRows, MixColumns, AddRoundKey, CounterBlock, Keystream, XOR each spoken ONCE
    // (plus ctr-counter-increment & ctr-xor-partial once when block 1 / partial block first appear)
    expect(spokenEncIds.filter(k => k === 'hybrid:aes-subbytes')).toHaveLength(1)
    expect(spokenEncIds.filter(k => k === 'hybrid:aes-shiftrows')).toHaveLength(1)
    expect(spokenEncIds.filter(k => k === 'hybrid:aes-mixcolumns')).toHaveLength(1)
    expect(spokenEncIds.filter(k => k === 'hybrid:aes-addroundkey')).toHaveLength(1)
    expect(spokenEncIds.filter(k => k === 'hybrid:aes-ctr-counter-block')).toHaveLength(1)
    expect(spokenEncIds.filter(k => k === 'hybrid:aes-ctr-counter-increment')).toHaveLength(1)
    expect(spokenEncIds.filter(k => k === 'hybrid:aes-ctr-xor')).toHaveLength(1)
    expect(spokenEncIds.filter(k => k === 'hybrid:aes-ctr-xor-partial')).toHaveLength(1)
    // SHA-256 Round spoken ONCE (Round 1 only; Rounds 2..64 silent)
    expect(spokenEncIds.filter(k => k === 'hybrid:sha-round')).toHaveLength(1)
    // RSA-OAEP and ENC1 Assemble spoken ONCE
    expect(spokenEncIds).toContain('hybrid:rsa-oaep')
    expect(spokenEncIds).toContain('hybrid:enc1-assemble')

    // In a fresh Decrypt playback session, Decrypt narrates each Decrypt stage once without repeating rounds/blocks
    const decSeen = new Set<string>()
    const spokenDecIds: string[] = []
    for (const s of decSteps) {
      const meta = getHybridNarrationMeta(s)
      if (meta.shouldSpeak && !decSeen.has(meta.key)) {
        decSeen.add(meta.key)
        spokenDecIds.push(meta.key)
      }
    }
    expect(spokenDecIds.filter(k => k === 'hybrid:aes-subbytes')).toHaveLength(1)
    expect(spokenDecIds).toContain('hybrid:enc1-parse')
    expect(spokenDecIds).toContain('hybrid:rsa-oaep')
    expect(spokenDecIds).toContain('hybrid:sha-verify')
    expect(spokenDecIds).toContain('hybrid:file-restore')
  })

  it('preserves filenames and MIME extensions cleanly across .enc naming', () => {
    expect(buildEncryptedFilename('diagram.png')).toBe('encrypted_diagram.png.enc')
    const r1 = restoreOriginalFilename('encrypted_diagram.png.enc')
    expect(r1).toEqual({ restoredName: 'restored_diagram.png', mimeType: 'image/png' })
    const r2 = restoreOriginalFilename('encrypted_report.pdf.enc')
    expect(r2).toEqual({ restoredName: 'restored_report.pdf', mimeType: 'application/pdf' })
    const r3 = restoreOriginalFilename('encrypted_track.mp3.enc')
    expect(r3).toEqual({ restoredName: 'restored_track.mp3', mimeType: 'audio/mpeg' })
  })
})

describe('Visualization UI — AES + RSA + SHA tab', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    URL.createObjectURL = vi.fn(() => 'blob:mock-hybrid')
    URL.revokeObjectURL = vi.fn()
  })

  it('allows encrypting text, navigating stages, downloading .enc, and decrypting back to exact text', async () => {
    render(<Visualization />)

    // Switch to AES + RSA + SHA option
    fireEvent.click(screen.getByRole('button', { name: 'AES + RSA + SHA' }))

    // Wait for initial auto-run encryption to finish
    await waitFor(() => {
      expect(screen.getByText(/Stage 1: 2048-Bit RSA-OAEP Key Pair/i)).toBeTruthy()
    }, { timeout: 10000 })

    // Enter custom text and encrypt
    const textarea = screen.getByPlaceholderText(/Enter text to encrypt with AES-CTR/i)
    fireEvent.change(textarea, { target: { value: 'UI Roundtrip Test 123!' } })
    fireEvent.click(screen.getByRole('button', { name: /Execute AES \+ RSA \+ SHA Encryption/i }))

    await waitFor(() => {
      expect(screen.getByText(/Encrypted 22 bytes/i)).toBeTruthy()
    }, { timeout: 10000 })

    // Download .enc button works
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: /Download \.enc/i }))
    expect(clickSpy).toHaveBeenCalled()

    // Transfer to Decrypt & execute decryption
    fireEvent.click(screen.getByRole('button', { name: /Open in Decrypt/i }))
    fireEvent.click(screen.getByRole('button', { name: /Execute AES \+ RSA \+ SHA Decryption/i }))

    await waitFor(() => {
      expect(screen.getByText(/Decrypted & SHA-256 verified ✓/i)).toBeTruthy()
    }, { timeout: 10000 })

    // Jump to Stage 5 and download restored file
    fireEvent.click(screen.getByRole('button', { name: /5\.\s*Restore File/i }))
    expect(screen.getByText('UI Roundtrip Test 123!')).toBeTruthy()
    const downloadRestoredBtns = screen.getAllByRole('button', { name: /Download restored_message\.txt/i })
    expect(downloadRestoredBtns.length).toBe(2)
    fireEvent.click(downloadRestoredBtns[0])
    expect(clickSpy).toHaveBeenCalledTimes(2)
    clickSpy.mockRestore()
  }, 20000)

  it('handles binary file upload encryption and reports missing private key on decrypt', async () => {
    render(<Visualization />)
    fireEvent.click(screen.getByRole('button', { name: 'AES + RSA + SHA' }))

    await waitFor(() => {
      expect(screen.getByText(/Active 2048-Bit Key/i)).toBeTruthy()
    }, { timeout: 10000 })

    // Switch to File Upload and upload a simulated PNG file
    fireEvent.click(screen.getByRole('button', { name: 'File Upload' }))
    const fileInput = document.querySelector('input[type="file"]:not([accept*=".json"])') as HTMLInputElement
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])
    const pngFile = new File([pngBytes], 'sample.png', { type: 'image/png' })
    Object.defineProperty(pngFile, 'arrayBuffer', {
      value: () => Promise.resolve(pngBytes.buffer.slice(0)),
    })
    fireEvent.change(fileInput, { target: { files: [pngFile] } })

    await waitFor(() => {
      expect(screen.getByText('sample.png')).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: /Execute AES \+ RSA \+ SHA Encryption/i }))
    await waitFor(() => {
      expect(screen.getByText(/encrypted_sample\.png\.enc/i)).toBeTruthy()
    }, { timeout: 10000 })

    // Clear session key and attempt decrypt -> must clearly report unavailable private key
    fireEvent.click(screen.getByRole('button', { name: /Open in Decrypt/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    fireEvent.click(screen.getByRole('button', { name: /Execute AES \+ RSA \+ SHA Decryption/i }))

    await waitFor(() => {
      expect(screen.getByText(/Matching RSA private key is unavailable in this session/i)).toBeTruthy()
    })
  }, 20000)
})
