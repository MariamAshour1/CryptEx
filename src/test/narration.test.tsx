import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import Visualization from '@/pages/Visualization'

class MockUtterance {
  text: string
  voice: unknown = null
  rate = 1
  pitch = 1
  onend: (() => void) | null = null
  onerror: ((ev: { error: string }) => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

describe('Global Narration Start-Tracking & Replay Reset', () => {
  let speakSpy: ReturnType<typeof vi.fn>
  let cancelSpy: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    window.sessionStorage.clear()
    speakSpy = vi.fn()
    cancelSpy = vi.fn()

    ;(globalThis as any).SpeechSynthesisUtterance = MockUtterance
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        paused: false,
        getVoices: vi.fn(() => [{ name: 'Microsoft Zira', lang: 'en-US' }]),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        speak: speakSpy,
        cancel: cancelSpy,
        resume: vi.fn(),
      },
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('marks explanations introduced immediately on start (even if skipped mid-speech) and resets on Replay in AES', async () => {
    render(<Visualization />)

    // Enable Narrator
    fireEvent.click(screen.getByRole('button', { name: /NARRATOR/i }))

    // Start PLAY at Step 1 (Plaintext Input, maxSub=0)
    fireEvent.click(screen.getByRole('button', { name: /^PLAY$/i }))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    expect(speakSpy).toHaveBeenCalledTimes(1)
    const firstText = (speakSpy.mock.calls[0][0] as MockUtterance).text

    // Skip mid-speech (onend NEVER fired!) to Step 2 (Key Expansion), then go back to Step 1
    fireEvent.click(screen.getByTitle('Next step'))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    // Step 2 (Key Expansion) starts speaking
    expect(speakSpy).toHaveBeenCalledTimes(2)

    // Skip back to Step 1 while still playing — must NOT repeat Step 1
    fireEvent.click(screen.getByTitle('Previous step'))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    expect(speakSpy).toHaveBeenCalledTimes(2)

    // Advance to Round 1 SubBytes (Step 4: Plaintext -> KeyExpansion -> Initial AddRoundKey -> SubBytes Round 1)
    fireEvent.click(screen.getByTitle('Next step')) // Key Expansion (already introduced -> silent)
    fireEvent.click(screen.getByTitle('Next step')) // Initial AddRoundKey
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    expect(speakSpy).toHaveBeenCalledTimes(3) // Initial AddRoundKey spoke

    fireEvent.click(screen.getByTitle('Next step')) // Round 1 SubBytes (index 3)
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    expect(speakSpy).toHaveBeenCalledTimes(4)
    const subBytesText = (speakSpy.mock.calls[3][0] as MockUtterance).text
    expect(subBytesText.toLowerCase()).toContain('s box')

    // Skip mid-speech past ShiftRows, MixColumns, AddRoundKey into Round 2 SubBytes (index 7)
    fireEvent.click(screen.getByTitle('Next step')) // Round 1 ShiftRows
    fireEvent.click(screen.getByTitle('Next step')) // Round 1 MixColumns
    fireEvent.click(screen.getByTitle('Next step')) // Round 1 AddRoundKey (already introduced -> silent)
    fireEvent.click(screen.getByTitle('Next step')) // Round 2 SubBytes (index 7)
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    // SubBytes in Round 2 MUST NOT repeat even though Round 1 SubBytes was skipped before onend
    const spokenTexts = speakSpy.mock.calls.map(c => (c[0] as MockUtterance).text)
    expect(spokenTexts.filter(t => t === subBytesText)).toHaveLength(1)

    // Now click Restart (Replay): tracking resets and Step 1 is eligible to play again
    fireEvent.click(screen.getByTitle('Restart'))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    const afterReplayTexts = speakSpy.mock.calls.map(c => (c[0] as MockUtterance).text)
    expect(afterReplayTexts.filter(t => t === firstText)).toHaveLength(2)
  })

  it('applies immediate start-tracking and Replay reset in AES + RSA + SHA integration', async () => {
    vi.useRealTimers()
    render(<Visualization />)

    fireEvent.click(screen.getByRole('button', { name: 'AES + RSA + SHA' }))
    await waitFor(() => {
      expect(screen.getByText(/Stage 1: 2048-Bit RSA-OAEP Key Pair/i)).toBeTruthy()
    }, { timeout: 10000 })

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: /NARRATOR/i }))
    fireEvent.click(screen.getByRole('button', { name: /^PLAY$/i }))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    expect(speakSpy).toHaveBeenCalledTimes(1)
    const stage1Text = (speakSpy.mock.calls[0][0] as MockUtterance).text

    // Skip mid-speech via Next step to Stage 2, then jump back to Stage 1 and resume -> must NOT replay Stage 1
    fireEvent.click(screen.getByTitle('Next step'))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    expect(speakSpy).toHaveBeenCalledTimes(2)

    fireEvent.click(screen.getByRole('button', { name: /1\.\s*RSA Key Generation/i }))
    fireEvent.click(screen.getByRole('button', { name: /^PLAY$/i }))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    expect(speakSpy).toHaveBeenCalledTimes(2)

    // Click Restart (Replay) -> Stage 1 becomes eligible again immediately while playing
    fireEvent.click(screen.getByTitle('Restart'))
    await act(async () => {
      vi.advanceTimersByTime(60)
    })
    const spokenAfterReplay = speakSpy.mock.calls.map(c => (c[0] as MockUtterance).text)
    expect(spokenAfterReplay.filter(t => t === stage1Text)).toHaveLength(2)
  }, 15000)
})
