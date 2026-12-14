// CRYPTEX — Code examples for AES, RSA, and SHA-256
// Each snippet is production-safe with correct defaults.
// FROM_SCRATCH_CODE is labeled "Educational only — not for production."

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
export interface LanguageExamples {
  python: string
  javascript: string
  java: string
  csharp: string
}

export interface CodeExamples {
  aes: LanguageExamples
  rsa: LanguageExamples
  sha256: LanguageExamples
}

export interface FromScratchEntry {
  label: string
  warning: string
  typescript: string
}

export interface FromScratchCode {
  aes: FromScratchEntry
  rsa: FromScratchEntry
  sha256: FromScratchEntry
}

// ─────────────────────────────────────────────────────────────────────────────
// AES — AES-256-GCM with random 96-bit nonce (authenticated encryption / AEAD)
// ─────────────────────────────────────────────────────────────────────────────
const AES_PYTHON = `\
# AES-256-GCM authenticated encryption
# Install: pip install cryptography
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import os

def aes_encrypt(plaintext: str, key: bytes) -> dict:
    """
    Encrypt plaintext with AES-256-GCM.
    Returns a dict with nonce, ciphertext, and tag (all as hex).
    GCM provides both confidentiality AND authenticity (AEAD).
    """
    assert len(key) == 32, "Key must be 32 bytes (256 bits)"
    nonce = os.urandom(12)          # 96-bit random nonce — never reuse with same key
    aesgcm = AESGCM(key)
    ciphertext_with_tag = aesgcm.encrypt(nonce, plaintext.encode(), None)
    # GCM appends a 16-byte authentication tag to the ciphertext
    ciphertext = ciphertext_with_tag[:-16]
    tag        = ciphertext_with_tag[-16:]
    return {
        "nonce":      nonce.hex(),
        "ciphertext": ciphertext.hex(),
        "tag":        tag.hex(),
    }

def aes_decrypt(encrypted: dict, key: bytes) -> str:
    """
    Decrypt and authenticate AES-256-GCM ciphertext.
    Raises InvalidTag if the data has been tampered with.
    """
    assert len(key) == 32, "Key must be 32 bytes (256 bits)"
    nonce      = bytes.fromhex(encrypted["nonce"])
    ciphertext = bytes.fromhex(encrypted["ciphertext"])
    tag        = bytes.fromhex(encrypted["tag"])
    aesgcm = AESGCM(key)
    plaintext = aesgcm.decrypt(nonce, ciphertext + tag, None)
    return plaintext.decode()

# ── Example usage ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    key = os.urandom(32)           # 256-bit key — store securely (e.g., KMS)
    message = "HELLO WORLD, WELCOME TO CRYPTEX"

    encrypted = aes_encrypt(message, key)
    print("Nonce     :", encrypted["nonce"])
    print("Ciphertext:", encrypted["ciphertext"])
    print("Auth Tag  :", encrypted["tag"])

    decrypted = aes_decrypt(encrypted, key)
    print("Decrypted :", decrypted)
`

const AES_JAVASCRIPT = `\
// AES-256-GCM using the Web Crypto API (built-in browser & Node.js ≥ 15)
// No external libraries required — runs directly in browser console or Node.js

/** Generate a random 256-bit AES-GCM key */
async function generateAesKey() {
  return crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },   // 256-bit key
    true,                                 // extractable (for export/import)
    ["encrypt", "decrypt"]
  );
}

/** Encrypt a string with AES-256-GCM */
async function aesEncrypt(plaintext, key) {
  const nonce = crypto.getRandomValues(new Uint8Array(12)); // 96-bit random nonce
  const encoded = new TextEncoder().encode(plaintext);

  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce },      // iv = initialization vector = nonce
    key,
    encoded
  );

  // GCM bundles ciphertext + 16-byte auth tag together in cipherBuffer
  return {
    nonce:      Array.from(nonce).map(b => b.toString(16).padStart(2,"0")).join(""),
    ciphertext: Array.from(new Uint8Array(cipherBuffer))
                     .map(b => b.toString(16).padStart(2,"0")).join(""),
  };
}

/** Decrypt AES-256-GCM ciphertext — throws if authentication fails */
async function aesDecrypt(encrypted, key) {
  const nonce      = new Uint8Array(encrypted.nonce.match(/.{2}/g).map(h => parseInt(h, 16)));
  const cipherData = new Uint8Array(encrypted.ciphertext.match(/.{2}/g).map(h => parseInt(h, 16)));

  const plainBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: nonce },
    key,
    cipherData
  );
  return new TextDecoder().decode(plainBuffer);
}

// ── Example usage (paste into browser console or run with Node.js) ───────────
(async () => {
  const key       = await generateAesKey();
  const message   = "HELLO WORLD, WELCOME TO CRYPTEX";
  const encrypted = await aesEncrypt(message, key);

  console.log("Nonce     :", encrypted.nonce);
  console.log("Ciphertext:", encrypted.ciphertext);

  const decrypted = await aesDecrypt(encrypted, key);
  console.log("Decrypted :", decrypted);
})();
`

const AES_JAVA = `\
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * AES-256-GCM authenticated encryption (AEAD).
 * GCM provides both confidentiality AND message authentication.
 * Uses javax.crypto (standard Java SE library — no extra dependencies).
 */
public class AesGcmExample {

    private static final int KEY_SIZE   = 256;      // bits
    private static final int NONCE_SIZE = 12;        // bytes (96-bit GCM nonce)
    private static final int TAG_SIZE   = 128;       // bits (GCM authentication tag)

    /** Generate a random AES-256 secret key */
    public static SecretKey generateKey() throws Exception {
        KeyGenerator kg = KeyGenerator.getInstance("AES");
        kg.init(KEY_SIZE, new SecureRandom());
        return kg.generateKey();
    }

    /** Encrypt plaintext; returns Base64(nonce || ciphertext+tag) */
    public static String encrypt(String plaintext, SecretKey key) throws Exception {
        byte[] nonce = new byte[NONCE_SIZE];
        new SecureRandom().nextBytes(nonce);           // Always use a fresh random nonce

        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_SIZE, nonce));
        byte[] ciphertext = cipher.doFinal(plaintext.getBytes("UTF-8"));

        // Prepend nonce so the recipient can extract it for decryption
        byte[] result = new byte[NONCE_SIZE + ciphertext.length];
        System.arraycopy(nonce, 0, result, 0, NONCE_SIZE);
        System.arraycopy(ciphertext, 0, result, NONCE_SIZE, ciphertext.length);
        return Base64.getEncoder().encodeToString(result);
    }

    /** Decrypt; throws AEADBadTagException if data is tampered */
    public static String decrypt(String encoded, SecretKey key) throws Exception {
        byte[] data  = Base64.getDecoder().decode(encoded);
        byte[] nonce = new byte[NONCE_SIZE];
        System.arraycopy(data, 0, nonce, 0, NONCE_SIZE);
        byte[] ciphertext = new byte[data.length - NONCE_SIZE];
        System.arraycopy(data, NONCE_SIZE, ciphertext, 0, ciphertext.length);

        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_SIZE, nonce));
        return new String(cipher.doFinal(ciphertext), "UTF-8");
    }

    public static void main(String[] args) throws Exception {
        SecretKey key      = generateKey();
        String    message  = "HELLO WORLD, WELCOME TO CRYPTEX";
        String    enc      = encrypt(message, key);

        System.out.println("Encrypted (Base64): " + enc);
        System.out.println("Decrypted         : " + decrypt(enc, key));
    }
}
`

const AES_CSHARP = `\
using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;

/// <summary>
/// AES-256-GCM authenticated encryption using .NET 6+ built-in AesGcm.
/// GCM is an AEAD mode — it simultaneously encrypts and authenticates data.
/// </summary>
public static class AesGcmExample
{
    private const int KeySize   = 32;   // 256 bits
    private const int NonceSize = 12;   // 96-bit GCM nonce (recommended)
    private const int TagSize   = 16;   // 128-bit GCM authentication tag

    /// <summary>Encrypt a UTF-8 string. Returns nonce, ciphertext, and tag as hex strings.</summary>
    public static (string Nonce, string Ciphertext, string Tag) Encrypt(string plaintext, byte[] key)
    {
        if (key.Length != KeySize) throw new ArgumentException("Key must be 32 bytes (AES-256).");

        byte[] nonce      = new byte[NonceSize];
        byte[] plaintextB = Encoding.UTF8.GetBytes(plaintext);
        byte[] ciphertext = new byte[plaintextB.Length];
        byte[] tag        = new byte[TagSize];

        RandomNumberGenerator.Fill(nonce);           // Cryptographically secure random nonce

        using var aes = new AesGcm(key, TagSize);
        aes.Encrypt(nonce, plaintextB, ciphertext, tag);

        return (Convert.ToHexString(nonce), Convert.ToHexString(ciphertext), Convert.ToHexString(tag));
    }

    /// <summary>Decrypt. Throws AuthenticationTagMismatchException if tampered.</summary>
    public static string Decrypt(string nonceHex, string ciphertextHex, string tagHex, byte[] key)
    {
        if (key.Length != KeySize) throw new ArgumentException("Key must be 32 bytes (AES-256).");

        byte[] nonce      = Convert.FromHexString(nonceHex);
        byte[] ciphertext = Convert.FromHexString(ciphertextHex);
        byte[] tag        = Convert.FromHexString(tagHex);
        byte[] plaintext  = new byte[ciphertext.Length];

        using var aes = new AesGcm(key, TagSize);
        aes.Decrypt(nonce, ciphertext, tag, plaintext);

        return Encoding.UTF8.GetString(plaintext);
    }

    public static void Main()
    {
        byte[] key     = RandomNumberGenerator.GetBytes(KeySize); // Store securely!
        string message = "HELLO WORLD, WELCOME TO CRYPTEX";

        var (nonce, ciphertext, tag) = Encrypt(message, key);
        Console.WriteLine($"Nonce     : {nonce}");
        Console.WriteLine($"Ciphertext: {ciphertext}");
        Console.WriteLine($"Tag       : {tag}");

        string decrypted = Decrypt(nonce, ciphertext, tag, key);
        Console.WriteLine($"Decrypted : {decrypted}");
    }
}
`

// ─────────────────────────────────────────────────────────────────────────────
// RSA — RSA-OAEP 2048-bit
// ─────────────────────────────────────────────────────────────────────────────
const RSA_PYTHON = `\
# RSA-OAEP-2048 asymmetric encryption
# Install: pip install cryptography
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes, serialization

def generate_rsa_keypair(key_size: int = 2048):
    """
    Generate an RSA-2048 key pair.
    Use key_size=4096 for long-term keys.
    Public key is shared openly; private key must be kept secret.
    """
    private_key = rsa.generate_private_key(
        public_exponent=65537,          # Standard safe choice — always use 65537
        key_size=key_size,
    )
    public_key = private_key.public_key()
    return private_key, public_key

def rsa_encrypt(plaintext: str, public_key) -> bytes:
    """
    Encrypt with RSA-OAEP (SHA-256).
    OAEP is the ONLY safe RSA encryption padding — never use PKCS#1 v1.5.
    RSA-2048 can encrypt at most 190 bytes of plaintext directly.
    For larger data, encrypt an AES key with RSA (hybrid encryption).
    """
    return public_key.encrypt(
        plaintext.encode(),
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None
        )
    )

def rsa_decrypt(ciphertext: bytes, private_key) -> str:
    """Decrypt RSA-OAEP ciphertext with the private key."""
    plaintext = private_key.decrypt(
        ciphertext,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None
        )
    )
    return plaintext.decode()

# ── Example usage ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    private_key, public_key = generate_rsa_keypair(2048)
    message = "HELLO WORLD, WELCOME TO CRYPTEX"

    ciphertext = rsa_encrypt(message, public_key)
    print("Ciphertext (hex):", ciphertext.hex()[:64], "...")

    decrypted = rsa_decrypt(ciphertext, private_key)
    print("Decrypted       :", decrypted)
`

const RSA_JAVASCRIPT = `\
// RSA-OAEP-2048 using the Web Crypto API (built-in browser & Node.js ≥ 15)
// No external libraries required

/** Generate an RSA-OAEP 2048-bit key pair */
async function generateRsaKeyPair() {
  return crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,                   // Use 4096 for long-term keys
      publicExponent: new Uint8Array([1, 0, 1]), // 65537 — always use this
      hash: "SHA-256",
    },
    true,                                     // extractable
    ["encrypt", "decrypt"]
  );
}

/** Encrypt plaintext with the RSA public key (OAEP padding) */
async function rsaEncrypt(plaintext, publicKey) {
  const encoded = new TextEncoder().encode(plaintext);
  // RSA-2048 can encrypt max ~190 bytes; use hybrid (AES+RSA) for larger payloads
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    publicKey,
    encoded
  );
  return Array.from(new Uint8Array(cipherBuffer))
              .map(b => b.toString(16).padStart(2, "0"))
              .join("");
}

/** Decrypt RSA-OAEP ciphertext with the private key */
async function rsaDecrypt(ciphertextHex, privateKey) {
  const data = new Uint8Array(ciphertextHex.match(/.{2}/g).map(h => parseInt(h, 16)));
  const plainBuffer = await crypto.subtle.decrypt(
    { name: "RSA-OAEP" },
    privateKey,
    data
  );
  return new TextDecoder().decode(plainBuffer);
}

// ── Example usage (paste into browser console or run with Node.js) ───────────
(async () => {
  const { publicKey, privateKey } = await generateRsaKeyPair();
  const message   = "HELLO WORLD, WELCOME TO CRYPTEX";
  const encrypted = await rsaEncrypt(message, publicKey);

  console.log("Ciphertext (hex):", encrypted.slice(0, 64) + "...");

  const decrypted = await rsaDecrypt(encrypted, privateKey);
  console.log("Decrypted       :", decrypted);
})();
`

const RSA_JAVA = `\
import javax.crypto.Cipher;
import java.security.*;
import java.util.Base64;

/**
 * RSA-OAEP-2048 asymmetric encryption using javax.crypto (standard Java SE).
 * RSA-OAEP with SHA-256 is the recommended padding — never use ECB/PKCS1Padding.
 * For messages larger than ~190 bytes, use hybrid encryption:
 *   encrypt an AES-256 key with RSA, then use AES-GCM for the actual data.
 */
public class RsaOaepExample {

    /** Generate an RSA-2048 key pair */
    public static KeyPair generateKeyPair() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("RSA");
        kpg.initialize(2048, new SecureRandom());   // Use 4096 for long-term keys
        return kpg.generateKeyPair();
    }

    /** Encrypt with public key using RSA-OAEP-SHA256 */
    public static String encrypt(String plaintext, PublicKey publicKey) throws Exception {
        Cipher cipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        cipher.init(Cipher.ENCRYPT_MODE, publicKey);
        byte[] cipherBytes = cipher.doFinal(plaintext.getBytes("UTF-8"));
        return Base64.getEncoder().encodeToString(cipherBytes);
    }

    /** Decrypt with private key */
    public static String decrypt(String encoded, PrivateKey privateKey) throws Exception {
        Cipher cipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        cipher.init(Cipher.DECRYPT_MODE, privateKey);
        byte[] plainBytes = cipher.doFinal(Base64.getDecoder().decode(encoded));
        return new String(plainBytes, "UTF-8");
    }

    public static void main(String[] args) throws Exception {
        KeyPair keyPair   = generateKeyPair();
        String  message   = "HELLO WORLD, WELCOME TO CRYPTEX";
        String  encrypted = encrypt(message, keyPair.getPublic());

        System.out.println("Encrypted (Base64): " + encrypted.substring(0, 64) + "...");
        System.out.println("Decrypted         : " + decrypt(encrypted, keyPair.getPrivate()));
    }
}
`

const RSA_CSHARP = `\
using System;
using System.Security.Cryptography;
using System.Text;

/// <summary>
/// RSA-OAEP-2048 asymmetric encryption using .NET built-in RSA class.
/// OaepSHA256 is the recommended padding — do NOT use Pkcs1 padding.
/// For large data, use hybrid encryption: RSA encrypts an AES-256 key,
/// AES-GCM encrypts the actual payload.
/// </summary>
public static class RsaOaepExample
{
    /// <summary>Encrypt plaintext with RSA-OAEP-SHA256 using the public key.</summary>
    public static string Encrypt(string plaintext, RSA rsa)
    {
        byte[] data      = Encoding.UTF8.GetBytes(plaintext);
        byte[] encrypted = rsa.Encrypt(data, RSAEncryptionPadding.OaepSHA256);
        return Convert.ToBase64String(encrypted);
    }

    /// <summary>Decrypt RSA-OAEP-SHA256 ciphertext using the private key.</summary>
    public static string Decrypt(string encryptedBase64, RSA rsa)
    {
        byte[] data      = Convert.FromBase64String(encryptedBase64);
        byte[] decrypted = rsa.Decrypt(data, RSAEncryptionPadding.OaepSHA256);
        return Encoding.UTF8.GetString(decrypted);
    }

    public static void Main()
    {
        // Generate RSA-2048 key pair (use 4096 for long-term storage)
        using var rsa = RSA.Create(2048);

        string message   = "HELLO WORLD, WELCOME TO CRYPTEX";
        string encrypted = Encrypt(message, rsa);

        Console.WriteLine($"Encrypted (Base64): {encrypted[..Math.Min(64, encrypted.Length)]}...");
        Console.WriteLine($"Decrypted         : {Decrypt(encrypted, rsa)}");
    }
}
`

// ─────────────────────────────────────────────────────────────────────────────
// SHA-256 — Hashing only (never "encrypt" / "decrypt")
// ─────────────────────────────────────────────────────────────────────────────
const SHA256_PYTHON = `\
# SHA-256 cryptographic hashing
# hashlib is part of the Python standard library — no installation needed
import hashlib

def sha256_hash(message: str) -> str:
    """
    Compute the SHA-256 hash (digest) of a UTF-8 string.
    Returns a 64-character lowercase hex string (256 bits).

    SHA-256 is a one-way hash function — NOT encryption.
    There is no key, and the original message CANNOT be recovered from the hash.
    Use cases: integrity verification, digital signatures, blockchain, checksums.
    """
    return hashlib.sha256(message.encode("utf-8")).hexdigest()

def sha256_file(filepath: str) -> str:
    """
    Compute SHA-256 of a file in streaming chunks (safe for large files).
    """
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

def sha256_hmac(message: str, secret_key: str) -> str:
    """
    HMAC-SHA256: keyed hash for message authentication.
    Use this (not raw SHA-256) when you need to authenticate a message with a secret.
    """
    import hmac
    return hmac.new(
        secret_key.encode("utf-8"),
        message.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

# ── Example usage ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    msg   = "HELLO WORLD, WELCOME TO CRYPTEX"
    hash1 = sha256_hash(msg)
    hash2 = sha256_hash(msg + "!")   # Even 1-char difference → completely different hash

    print("SHA-256 hash :", hash1)
    print("Modified msg :", hash2)
    print("Same?        :", hash1 == hash2)   # False — avalanche effect
    print("Length       :", len(hash1), "hex chars =", len(hash1) * 4, "bits")
`

const SHA256_JAVASCRIPT = `\
// SHA-256 hashing using the Web Crypto API (built-in browser & Node.js ≥ 15)
// SHA-256 is a one-way hash function — NOT encryption. No key. Not reversible.

/** Compute SHA-256 hash of a string — returns lowercase hex string */
async function sha256(message) {
  const encoded     = new TextEncoder().encode(message);
  const hashBuffer  = await crypto.subtle.digest("SHA-256", encoded);
  const hashArray   = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

/** Verify that a message matches an expected SHA-256 hash */
async function verifySha256(message, expectedHex) {
  const actual = await sha256(message);
  // Use constant-time comparison in real code to prevent timing attacks
  return actual === expectedHex.toLowerCase();
}

// ── Example usage (paste into browser console or run with Node.js) ───────────
(async () => {
  const message = "HELLO WORLD, WELCOME TO CRYPTEX";
  const hash    = await sha256(message);

  console.log("SHA-256 :", hash);
  console.log("Length  :", hash.length, "hex chars =", hash.length * 4, "bits");

  // Avalanche effect — one character change → completely different hash
  const hash2 = await sha256(message + "!");
  console.log("Modified:", hash2);
  console.log("Same?   :", hash === hash2);     // false

  // Integrity check example
  const ok = await verifySha256(message, hash);
  console.log("Verified:", ok);                 // true
})();
`

const SHA256_JAVA = `\
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

/**
 * SHA-256 cryptographic hashing.
 * SHA-256 is a one-way hash function (NOT encryption).
 * There is no key and no way to recover the original input from the hash.
 * Uses java.security.MessageDigest (standard Java SE library).
 */
public class Sha256Example {

    /** Compute SHA-256 of a UTF-8 string — returns 64-char lowercase hex */
    public static String sha256(String message) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] hashBytes = md.digest(message.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(hashBytes);       // Java 17+
    }

    /** Verify data integrity by comparing hashes */
    public static boolean verify(String message, String expectedHex) throws Exception {
        return MessageDigest.isEqual(
            HexFormat.of().parseHex(sha256(message)),
            HexFormat.of().parseHex(expectedHex)
        );
    }

    public static void main(String[] args) throws Exception {
        String message = "HELLO WORLD, WELCOME TO CRYPTEX";
        String hash    = sha256(message);

        System.out.println("SHA-256 : " + hash);
        System.out.println("Length  : " + hash.length() + " hex chars = " + hash.length() * 4 + " bits");

        // Avalanche effect
        String hash2 = sha256(message + "!");
        System.out.println("Modified: " + hash2);
        System.out.println("Same?   : " + hash.equals(hash2));     // false

        System.out.println("Verified: " + verify(message, hash));   // true
    }
}
`

const SHA256_CSHARP = `\
using System;
using System.Security.Cryptography;
using System.Text;

/// <summary>
/// SHA-256 cryptographic hashing using .NET built-in SHA256 class.
/// SHA-256 is a one-way hash function — NOT encryption.
/// There is no key; the original data CANNOT be recovered from the hash.
/// </summary>
public static class Sha256Example
{
    /// <summary>Compute SHA-256 of a UTF-8 string. Returns 64-char lowercase hex.</summary>
    public static string Hash(string message)
    {
        byte[] data      = Encoding.UTF8.GetBytes(message);
        byte[] hashBytes = SHA256.HashData(data);              // .NET 6+ — no using block needed
        return Convert.ToHexString(hashBytes).ToLowerInvariant();
    }

    /// <summary>Verify message integrity using constant-time comparison.</summary>
    public static bool Verify(string message, string expectedHex)
    {
        byte[] actual   = SHA256.HashData(Encoding.UTF8.GetBytes(message));
        byte[] expected = Convert.FromHexString(expectedHex);
        return CryptographicOperations.FixedTimeEquals(actual, expected); // prevents timing attacks
    }

    public static void Main()
    {
        string message = "HELLO WORLD, WELCOME TO CRYPTEX";
        string hash    = Hash(message);

        Console.WriteLine($"SHA-256 : {hash}");
        Console.WriteLine($"Length  : {hash.Length} hex chars = {hash.Length * 4} bits");

        // Avalanche effect
        string hash2 = Hash(message + "!");
        Console.WriteLine($"Modified: {hash2}");
        Console.WriteLine($"Same?   : {hash == hash2}");        // False

        Console.WriteLine($"Verified: {Verify(message, hash)}"); // True
    }
}
`

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────
export const CODE_EXAMPLES: CodeExamples = {
  aes: {
    python:     AES_PYTHON,
    javascript: AES_JAVASCRIPT,
    java:       AES_JAVA,
    csharp:     AES_CSHARP,
  },
  rsa: {
    python:     RSA_PYTHON,
    javascript: RSA_JAVASCRIPT,
    java:       RSA_JAVA,
    csharp:     RSA_CSHARP,
  },
  sha256: {
    python:     SHA256_PYTHON,
    javascript: SHA256_JAVASCRIPT,
    java:       SHA256_JAVA,
    csharp:     SHA256_CSHARP,
  },
}

// ─────────────────────────────────────────────────────────────────────────────
// FROM SCRATCH — Educational implementations in TypeScript
// ⚠ NOT for production use. Timing attacks, missing hardening, BigInt limits.
// ─────────────────────────────────────────────────────────────────────────────

const AES_FROM_SCRATCH_TS = `\
/**
 * ⚠ EDUCATIONAL ONLY — NOT FOR PRODUCTION
 * AES-128 single-block implementation in TypeScript.
 * Demonstrates the 4 transformations and 10 rounds.
 * Does NOT include: GCM, padding, nonce, key derivation, or constant-time ops.
 */

// AES S-Box (SubBytes lookup table)
const SBOX: number[] = [
  0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
  0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
  0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
  0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
  0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
  0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
  0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
  0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
  0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
  0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
  0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
  0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
  0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
  0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
  0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
  0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
]

// Round constants for key expansion
const RCON: number[] = [
  0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36,
]

/** GF(2^8) multiplication by 2 */
function xtime(b: number): number {
  return b & 0x80 ? ((b << 1) ^ 0x1b) & 0xff : (b << 1) & 0xff
}

/** GF(2^8) multiplication */
function gmul(a: number, b: number): number {
  let p = 0
  for (let i = 0; i < 8; i++) {
    if (b & 1) p ^= a
    const hiBit = a & 0x80
    a = (a << 1) & 0xff
    if (hiBit) a ^= 0x1b
    b >>= 1
  }
  return p
}

/** Expand 16-byte key into 11 × 16-byte round keys */
function keyExpansion(key: Uint8Array): Uint8Array[] {
  const w: number[] = [...key]
  for (let i = 4; i < 44; i++) {
    let temp = w.slice((i - 1) * 4, i * 4)
    if (i % 4 === 0) {
      temp = [temp[1], temp[2], temp[3], temp[0]].map(b => SBOX[b])
      temp[0] ^= RCON[i / 4 - 1]
    }
    for (let j = 0; j < 4; j++) w.push(w[(i - 4) * 4 + j] ^ temp[j])
  }
  const roundKeys: Uint8Array[] = []
  for (let r = 0; r <= 10; r++) {
    roundKeys.push(new Uint8Array(w.slice(r * 16, r * 16 + 16)))
  }
  return roundKeys
}

/** Reshape flat 16-byte array into 4×4 column-major state */
function toState(block: Uint8Array): number[][] {
  const s = Array.from({ length: 4 }, () => new Array(4).fill(0))
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      s[r][c] = block[c * 4 + r]
  return s
}

/** Flatten 4×4 state to 16-byte array */
function fromState(s: number[][]): Uint8Array {
  const out = new Uint8Array(16)
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      out[c * 4 + r] = s[r][c]
  return out
}

function subBytes(s: number[][]): void {
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      s[r][c] = SBOX[s[r][c]]
}

function shiftRows(s: number[][]): void {
  for (let r = 1; r < 4; r++) {
    for (let i = 0; i < r; i++) {
      const t = s[r].shift()!
      s[r].push(t)
    }
  }
}

function mixColumns(s: number[][]): void {
  for (let c = 0; c < 4; c++) {
    const [a, b, d, e] = [s[0][c], s[1][c], s[2][c], s[3][c]]
    s[0][c] = gmul(a,2) ^ gmul(b,3) ^ d ^ e
    s[1][c] = a ^ gmul(b,2) ^ gmul(d,3) ^ e
    s[2][c] = a ^ b ^ gmul(d,2) ^ gmul(e,3)
    s[3][c] = gmul(a,3) ^ b ^ d ^ gmul(e,2)
  }
}

function addRoundKey(s: number[][], rk: Uint8Array): void {
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      s[r][c] ^= rk[c * 4 + r]
}

/**
 * AES-128 single-block encryption (educational).
 * @param block  16-byte plaintext block
 * @param key    16-byte key
 * @returns      16-byte ciphertext block
 */
export function aes128EncryptBlock(block: Uint8Array, key: Uint8Array): Uint8Array {
  if (block.length !== 16 || key.length !== 16)
    throw new Error("Block and key must be 16 bytes each")
  const roundKeys = keyExpansion(key)
  const state     = toState(block)
  addRoundKey(state, roundKeys[0])
  for (let round = 1; round <= 10; round++) {
    subBytes(state)
    shiftRows(state)
    if (round < 10) mixColumns(state)      // Final round omits MixColumns
    addRoundKey(state, roundKeys[round])
  }
  return fromState(state)
}
`

const RSA_FROM_SCRATCH_TS = `\
/**
 * ⚠ EDUCATIONAL ONLY — NOT FOR PRODUCTION
 * Textbook RSA with BigInt — no OAEP, no constant-time, tiny key size.
 * Demonstrates key generation, encryption, and decryption math.
 * Real RSA must use OAEP padding, 2048+ bit keys, and a vetted library.
 */

/** Modular exponentiation: base^exp mod mod */
function modpow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n
  base = base % mod
  while (exp > 0n) {
    if (exp % 2n === 1n) result = result * base % mod
    exp >>= 1n
    base = base * base % mod
  }
  return result
}

/** Extended Euclidean Algorithm — returns [gcd, x, y] where ax+by=gcd */
function extGcd(a: bigint, b: bigint): [bigint, bigint, bigint] {
  if (b === 0n) return [a, 1n, 0n]
  const [g, x1, y1] = extGcd(b, a % b)
  return [g, y1, x1 - (a / b) * y1]
}

/** Modular multiplicative inverse: a^-1 mod m */
function modInverse(a: bigint, m: bigint): bigint {
  const [g, x] = extGcd(a, m)
  if (g !== 1n) throw new Error("Inverse does not exist")
  return ((x % m) + m) % m
}

/** Toy RSA key generation — uses small hardcoded primes for demonstration */
export function toyRsaKeyGen() {
  // ⚠ Hardcoded small primes — for illustration ONLY
  const p   = 61n
  const q   = 53n
  const n   = p * q                        // = 3233
  const phi = (p - 1n) * (q - 1n)         // = 3120
  const e   = 17n                          // common small prime coprime with phi
  const d   = modInverse(e, phi)           // private exponent
  return {
    publicKey:  { e, n },
    privateKey: { d, n },
  }
}

/**
 * Textbook RSA encrypt: c = m^e mod n
 * @param message  number to encrypt (must be < n)
 */
export function toyRsaEncrypt(message: bigint, e: bigint, n: bigint): bigint {
  return modpow(message, e, n)
}

/**
 * Textbook RSA decrypt: m = c^d mod n
 */
export function toyRsaDecrypt(ciphertext: bigint, d: bigint, n: bigint): bigint {
  return modpow(ciphertext, d, n)
}

// ── Demo ─────────────────────────────────────────────────────────────────────
// const { publicKey, privateKey } = toyRsaKeyGen()
// const m = 42n                                       // message as number
// const c = toyRsaEncrypt(m, publicKey.e, publicKey.n)
// const r = toyRsaDecrypt(c, privateKey.d, privateKey.n)
// console.log(m === r) // true
`

const SHA256_FROM_SCRATCH_TS = `\
/**
 * ⚠ EDUCATIONAL ONLY — NOT FOR PRODUCTION
 * SHA-256 implemented from scratch in TypeScript.
 * Follows FIPS 180-4 exactly. Not optimized; not constant-time.
 * Always use crypto.subtle.digest("SHA-256", …) or a vetted library in production.
 */

// First 32 bits of fractional parts of square roots of first 8 primes
const H0 = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
])

// First 32 bits of fractional parts of cube roots of first 64 primes
const K = new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
])

function rotr32(x: number, n: number): number {
  return ((x >>> n) | (x << (32 - n))) >>> 0
}

function ch(x: number, y: number, z: number): number {
  return ((x & y) ^ (~x & z)) >>> 0
}

function maj(x: number, y: number, z: number): number {
  return ((x & y) ^ (x & z) ^ (y & z)) >>> 0
}

function sigma0(x: number): number {
  return (rotr32(x, 2) ^ rotr32(x, 13) ^ rotr32(x, 22)) >>> 0
}

function sigma1(x: number): number {
  return (rotr32(x, 6) ^ rotr32(x, 11) ^ rotr32(x, 25)) >>> 0
}

function gamma0(x: number): number {
  return (rotr32(x, 7) ^ rotr32(x, 18) ^ (x >>> 3)) >>> 0
}

function gamma1(x: number): number {
  return (rotr32(x, 17) ^ rotr32(x, 19) ^ (x >>> 10)) >>> 0
}

/**
 * SHA-256 hash — EDUCATIONAL implementation.
 * @param message  Input string (UTF-8)
 * @returns        64-character lowercase hex digest
 */
export function sha256FromScratch(message: string): string {
  // 1. Encode to bytes
  const msgBytes = new TextEncoder().encode(message)
  const bitLen   = msgBytes.length * 8

  // 2. Padding: append 0x80, then zeros, then 64-bit big-endian length
  const padded: number[] = [...msgBytes, 0x80]
  while ((padded.length % 64) !== 56) padded.push(0)
  // Append 64-bit message length (big-endian) — only lower 32 bits for simplicity
  padded.push(0, 0, 0, 0,
    (bitLen / 2**24) & 0xff,
    (bitLen / 2**16) & 0xff,
    (bitLen / 2**8)  & 0xff,
     bitLen          & 0xff)

  // 3. Process each 512-bit (64-byte) block
  const hash = new Uint32Array(H0)

  for (let i = 0; i < padded.length; i += 64) {
    const W = new Uint32Array(64)
    // Load 16 words from block (big-endian)
    for (let t = 0; t < 16; t++) {
      W[t] = ((padded[i + t*4]     << 24) |
               (padded[i + t*4 + 1] << 16) |
               (padded[i + t*4 + 2] <<  8) |
                padded[i + t*4 + 3])  >>> 0
    }
    // Message schedule expansion
    for (let t = 16; t < 64; t++) {
      W[t] = (gamma1(W[t-2]) + W[t-7] + gamma0(W[t-15]) + W[t-16]) >>> 0
    }

    // Initialize working variables
    let [a, b, c, d, e, f, g, h] = hash

    // 64 compression rounds
    for (let t = 0; t < 64; t++) {
      const T1 = (h + sigma1(e) + ch(e, f, g) + K[t] + W[t]) >>> 0
      const T2 = (sigma0(a)     + maj(a, b, c))               >>> 0
      h = g; g = f; f = e
      e = (d + T1) >>> 0
      d = c; c = b; b = a
      a = (T1 + T2) >>> 0
    }

    // Add back to hash state
    hash[0] = (hash[0] + a) >>> 0
    hash[1] = (hash[1] + b) >>> 0
    hash[2] = (hash[2] + c) >>> 0
    hash[3] = (hash[3] + d) >>> 0
    hash[4] = (hash[4] + e) >>> 0
    hash[5] = (hash[5] + f) >>> 0
    hash[6] = (hash[6] + g) >>> 0
    hash[7] = (hash[7] + h) >>> 0
  }

  // 4. Produce final hex digest
  return Array.from(hash)
    .map(w => w.toString(16).padStart(8, "0"))
    .join("")
}
`

export const FROM_SCRATCH_CODE: FromScratchCode = {
  aes: {
    label:   'AES-128 — Single Block (Educational)',
    warning: 'Educational only — not for production. Missing: GCM, nonce, padding, constant-time ops.',
    typescript: AES_FROM_SCRATCH_TS,
  },
  rsa: {
    label:   'Textbook RSA with BigInt (Educational)',
    warning: 'Educational only — not for production. Missing: OAEP, real key size, constant-time ops.',
    typescript: RSA_FROM_SCRATCH_TS,
  },
  sha256: {
    label:   'SHA-256 from Scratch (Educational)',
    warning: 'Educational only — not for production. Use crypto.subtle or a vetted library instead.',
    typescript: SHA256_FROM_SCRATCH_TS,
  },
}
