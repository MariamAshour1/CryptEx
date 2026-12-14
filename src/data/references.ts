export interface Reference {
  tag: string
  title: string
  authors: string
  year: number
  url: string
}

export const REFERENCES: Reference[] = [
  {
    tag: 'FIPS 197',
    title: 'Advanced Encryption Standard (AES)',
    authors: 'NIST',
    year: 2001,
    url: 'https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197-upd1.pdf',
  },
  {
    tag: 'FIPS 180-4',
    title: 'Secure Hash Standard (SHS)',
    authors: 'NIST',
    year: 2015,
    url: 'https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf',
  },
  {
    tag: 'RFC 8017',
    title: 'PKCS #1: RSA Cryptography Specifications Version 2.2',
    authors: 'K. Moriarty, B. Kaliski, J. Jonsson, A. Rusch',
    year: 2016,
    url: 'https://www.rfc-editor.org/rfc/rfc8017',
  },
  {
    tag: 'NIST SP 800-38D',
    title: 'Recommendation for Block Cipher Modes of Operation: Galois/Counter Mode (GCM)',
    authors: 'Morris Dworkin',
    year: 2007,
    url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38d.pdf',
  },
  {
    tag: 'RFC 2104',
    title: 'HMAC: Keyed-Hashing for Message Authentication',
    authors: 'H. Krawczyk, M. Bellare, R. Canetti',
    year: 1997,
    url: 'https://www.rfc-editor.org/rfc/rfc2104',
  },
  {
    tag: 'Rijndael Submission',
    title: 'AES Proposal: Rijndael',
    authors: 'Joan Daemen, Vincent Rijmen',
    year: 1999,
    url: 'https://csrc.nist.gov/csrc/media/projects/cryptographic-standards-and-guidelines/documents/aes-development/rijndael-ammended.pdf',
  },
  {
    tag: 'RSA 1978',
    title: 'A Method for Obtaining Digital Signatures and Public-Key Cryptosystems',
    authors: 'R. Rivest, A. Shamir, L. Adleman',
    year: 1978,
    url: 'https://people.csail.mit.edu/rivest/Rsapaper.pdf',
  },
  {
    tag: 'OWASP Crypto',
    title: 'Cryptographic Storage Cheat Sheet',
    authors: 'OWASP Foundation',
    year: 2024,
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html',
  },
  {
    tag: 'OWASP Passwords',
    title: 'Password Storage Cheat Sheet',
    authors: 'OWASP Foundation',
    year: 2024,
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
  },
]
