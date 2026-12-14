# CryptEx — Three Algorithms. One Mystery.

> **Interactive Cryptographic Educational Platform**  
> Real-time state visualizations, step-by-step mathematical execution, synchronized narration, attack demonstrations, and algorithm comparisons for **AES**, **RSA**, and **SHA-256**.

---

## Overview

CryptEx is an educational cryptographic exploration suite designed to help students, developers, and security enthusiasts intuitively understand how fundamental cryptographic algorithms operate under the hood:

* **AES (Advanced Encryption Standard)**: 128, 192, and 256-bit symmetric block cipher with step-by-step state matrix transformations (SubBytes, ShiftRows, MixColumns, AddRoundKey) and progressive sub-step calculations.
* **RSA (Rivest–Shamir–Adleman)**: Asymmetric public-key cryptography featuring prime generation ($p, q$), modulus calculation ($n = p \times q$), Euler's totient ($\phi(n)$), Extended Euclidean modular inverse ($d$), and bit-by-bit Square-and-Multiply modular exponentiation.
* **SHA-256 (Secure Hash Algorithm 256)**: Cryptographic one-way hashing with NIST FIPS 180-4 padding, 512-bit message schedule expansion ($W_0 \dots W_{63}$), 64 full compression rounds, Davies-Meyer feed-forward state updates, and interactive avalanche effect testing.

---

## Features

* **High-Fidelity Visualizations**: Watch matrices mutate, bits shift, and mathematical operations compute in real time rather than viewing static slideshows.
* **Synchronized Narration**: Integrated voice narrator explaining each operation as it occurs, with strict once-only narration rules to prevent repetitive speech.
* **Full-Screen Execution Mode**: Expand the visualization to fill the screen with zero distractions; navigate via keyboard shortcuts (`Q` or `Esc`).
* **Interactive Attack Simulations**: Hands-on demonstrations of Frequency Analysis, Brute-Force vs. Salted Hashing, Timing Attacks, and Length Extension vulnerabilities.
* **Comprehensive Code Library**: Reference implementations in Python, TypeScript, and Java with line-by-line pedagogical commentary.
* **Standalone Single-File Distribution**: In addition to standard dev server hosting, CryptEx builds into a self-contained single-file HTML bundle (`CRYPTEX.html`) that runs completely offline in any web browser without needing Node.js or a web server.

---

## Project Structure

```text
├── AES_Algorithm.py              # Reference Python AES-128/192/256 implementation
├── CRYPTEX.html                  # Standalone inlined single-file application build
├── index.html                    # Web application HTML entrypoint
├── open_html.bat                 # One-click shortcut to launch CRYPTEX.html
├── start.bat                     # Quick launcher for local dev server
├── package.json                  # Dependencies and build scripts
├── vite.config.ts                # Vite build configuration (singlefile enabled)
├── tailwind.config.ts            # Cyberpunk theme color and font definitions
├── src/
│   ├── algorithms/
│   │   ├── aes.ts                # AES encryption/decryption engine & step generator
│   │   ├── rsa.ts                # RSA math, keygen, and square-and-multiply engine
│   │   └── sha256.ts             # NIST FIPS 180-4 SHA-256 hash & 64-round generator
│   ├── visualizations/
│   │   ├── AESVisualization.tsx  # Unified AES interactive state matrix visualizer
│   │   ├── RSAVisualization.tsx  # Interactive RSA mathematical process visualizer
│   │   └── SHA256Visualization.tsx# Interactive SHA-256 64-round visualizer
│   ├── pages/
│   │   ├── Home.tsx              # Cyberpunk landing hero & algorithm selection
│   │   ├── HowItWorks.tsx        # Conceptual guide & visual workflow diagrams
│   │   ├── Visualization.tsx     # Primary interactive stepper & voice sync engine
│   │   ├── Attacks.tsx           # Cryptanalysis & attack simulations
│   │   ├── Code.tsx              # Polyglot reference code & implementation tabs
│   │   ├── Compare.tsx           # AES vs RSA vs SHA-256 side-by-side matrix
│   │   ├── Analysis.tsx          # Mathematical deep-dives & performance analysis
│   │   └── Team.tsx              # Project contributors & cryptographic roadmap
│   ├── components/               # UI components, layout, and canvas animations
│   ├── styles/globals.css        # Core design tokens and Tailwind v4 configuration
│   └── test/                     # Unit test suites for all cryptographic algorithms
```

---

## Quick Start

### Option 1: Standalone Offline Access (No Installation Required)
Simply double-click **`open_html.bat`** (or open **`CRYPTEX.html`** in any modern web browser). Everything is self-contained.

### Option 2: Run Development Server

#### Prerequisites
* [Node.js](https://nodejs.org/) (version 18 or higher recommended)
* [npm](https://www.npmjs.com/)

#### Installation & Startup
```bash
# Install dependencies
npm install

# Start local Vite development server
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Building and Testing

```bash
# Run automated test suites (20/20 algorithm verification tests)
npm test

# Build single-file production bundle into CRYPTEX.html and dist/
npm run build

# Run Oxlint linter
npm run lint
```

### Python Implementation Verification
```bash
python -m py_compile AES_Algorithm.py
python AES_Algorithm.py
```

---

## Cryptographic Guarantees & Constraints

* **Preserved Algorithms**: The reference Python backend (`AES_Algorithm.py`) and Web Crypto implementations strictly follow established NIST standards and verified test vectors.
* **Zero External Network Dependencies**: Web Crypto API and HTML5 Web Speech Synthesis run entirely in-browser without sending user plaintexts or keys to any remote servers.

---

## License

MIT License. Educational and academic use permitted.
