import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Code from '@/pages/Code'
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

describe('Source Code section (Code.tsx)', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    })
    URL.createObjectURL = vi.fn(() => 'blob:mock-url')
    URL.revokeObjectURL = vi.fn()
  })

  it('preserves AES, Raw RSA, and SHA-256 categories and exact source code', () => {
    render(<Code />)

    // Default AES ECB
    expect(screen.getByText('AES_Algorithm.py')).toBeTruthy()
    expect(screen.getByText(/def prapertext_to_matrix/)).toBeTruthy()
    expect(AES_SOURCE_CODE).toContain('def AES_Encryption')

    // AES CTR
    fireEvent.click(screen.getByRole('tab', { name: /AES-CTR/i }))
    expect(screen.getByText('AES_CTR_Algorithm.py')).toBeTruthy()
    expect(AES_CTR_SOURCE_CODE).toContain('def aes_ctr')

    // SHA-256 & HMAC
    fireEvent.click(screen.getByRole('tab', { name: /SHA-256 Hash/i }))
    expect(screen.getByText('HashSHA256.py')).toBeTruthy()
    expect(SHA256_SOURCE_CODE).toContain('def sha256_file')
    fireEvent.click(screen.getByRole('tab', { name: /HMAC-SHA256/i }))
    expect(screen.getByText('hmac_sha256.py')).toBeTruthy()
    expect(HMAC_SHA256_SOURCE_CODE).toContain('def hmac_sha256')
  })

  it('supports switching between Raw RSA and RSA-OAEP with exact supplied code', () => {
    render(<Code />)

    fireEvent.click(screen.getByRole('tab', { name: /RSA Asymmetric/i }))

    // Default Raw RSA unchanged
    expect(screen.getByRole('tab', { name: /Raw RSA/i }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('RSA_Hex-1.py')).toBeTruthy()
    expect(RSA_SOURCE_CODE).toContain('def is_prime(n):')

    // Switch to RSA-OAEP
    fireEvent.click(screen.getByRole('tab', { name: /RSA-OAEP/i }))
    expect(screen.getByText('rsa.py')).toBeTruthy()
    expect(screen.getByText(/def oaep_encode/)).toBeTruthy()
    expect(screen.getByText(/def oaep_decode/)).toBeTruthy()
    expect(screen.getByText(/def rsa_oaep_encrypt/)).toBeTruthy()
    expect(screen.getByText(/def rsa_oaep_decrypt/)).toBeTruthy()
    expect(screen.getByText(/def miller_rabin/)).toBeTruthy()
    expect(RSA_OAEP_SOURCE_CODE).toContain('ps = b"\\x00" * (k - len(message) - 2 * h_len - 2)')
    expect(RSA_OAEP_SOURCE_CODE).toContain('separator_index = rest.find(b"\\x01")')
    expect(RSA_OAEP_SOURCE_CODE).toContain('print("\\nPublic Key:", public_key)')
  })

  it('supports Integrations category with Full Cryptographic Integration and AES + HMAC Integration', async () => {
    render(<Code />)

    fireEvent.click(screen.getByRole('tab', { name: 'Integrations' }))

    // Full Cryptographic Integration
    expect(
      screen.getByRole('tab', { name: 'Full Cryptographic Integration' }).getAttribute('aria-selected')
    ).toBe('true')
    expect(screen.getByText('full_integration.py')).toBeTruthy()
    expect(screen.getByText(/def encrypt_file/)).toBeTruthy()
    expect(screen.getByText(/def decrypt_file/)).toBeTruthy()
    expect(screen.getByText(/def save_encrypted_file/)).toBeTruthy()
    expect(screen.getByText(/def load_encrypted_file/)).toBeTruthy()
    expect(FULL_INTEGRATION_SOURCE_CODE).toContain('from rsa import generate_keys, rsa_oaep_encrypt, rsa_oaep_decrypt')

    // Copy & Download work for Full Cryptographic Integration
    fireEvent.click(screen.getByRole('button', { name: /Copy Code/i }))
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(FULL_INTEGRATION_SOURCE_CODE)
    expect(await screen.findByText('Copied!')).toBeTruthy()

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: /Download/i }))
    expect(clickSpy).toHaveBeenCalled()

    // Switch to AES + HMAC Integration
    fireEvent.click(screen.getByRole('tab', { name: 'AES + HMAC Integration' }))
    expect(
      screen.getByRole('tab', { name: 'AES + HMAC Integration' }).getAttribute('aria-selected')
    ).toBe('true')
    expect(screen.getByText('aes_hmac_integration.py')).toBeTruthy()
    expect(screen.getByText(/from my_hmac import derive_keys, hmac_sha256, verify_hmac/)).toBeTruthy()
    expect(screen.getByText(/MAGIC = b"AEF1"/)).toBeTruthy()
    expect(screen.getByText(/def encrypt_file/)).toBeTruthy()
    expect(screen.getByText(/def decrypt_file/)).toBeTruthy()
    expect(AES_HMAC_INTEGRATION_SOURCE_CODE).toContain('if not verify_hmac(mac_key, header + ciphertext, tag):')

    // Copy & Download work for AES + HMAC Integration
    fireEvent.click(screen.getByRole('button', { name: /Copy Code|Copied!/i }))
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(AES_HMAC_INTEGRATION_SOURCE_CODE)
    fireEvent.click(screen.getByRole('button', { name: /Download/i }))
    expect(clickSpy).toHaveBeenCalledTimes(2)
    clickSpy.mockRestore()
  })
})
