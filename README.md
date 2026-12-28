# BIP39-tool

Interactive, client-side educational tool to learn how BIP39 mnemonics, BIP32 keys, HD derivation trees, and BIP85 child entropy work under the hood.

Built strictly for learning and demonstration purposes. Do not use generated keys or addresses with real funds.

## Getting Started

### Prerequisites

- Node.js
- npm

### Clone and Run

```bash
git clone https://github.com/BitPolito/BIP39-tool.git
cd BIP39-tool
npm install
npm run dev
```

Other scripts:

- `npm run preview` - preview the production build locally
- `npm test` - run Node test suite (`node --test`)
- `npm run lint` - run `oxlint`

## Stack & Dependencies

- **Build & Tooling**: Vite 8, TypeScript 6, Tailwind CSS 4 (`@tailwindcss/vite`), `vite-plugin-singlefile`, `oxlint`
- **UI**: React 19, `react-qr-code`, `@fontsource/plus-jakarta-sans`, `@fontsource/jetbrains-mono`
- **Bitcoin**: `@scure/bip39`, `@scure/bip32`, `@scure/btc-signer`, `@scure/base`, `@noble/hashes`

## Offline Build

```bash
npm run build
```

Runs `tsc -b && vite build`. Via `vite-plugin-singlefile`, Vite bundles and inlines all JS, CSS, fonts, and assets into a single standalone `dist/index.html` that can be opened and used completely offline.

## BIP39 Tool

Educational workspace covering mnemonic generation, seed derivation, and step-by-step HD key inspection:

- **Mnemonics**: Generate 12-word (128-bit) or 24-word (256-bit) phrases, import/validate custom phrases, translate across all 10 BIP39 wordlists (English, Japanese, Spanish, Simplified/Traditional Chinese, French, Italian, Korean, Czech, Portuguese), and apply an optional BIP39 passphrase.
- **Seed & Root**: Inspect the derived 512-bit BIP39 seed (hex) and BIP32 root key.
- **HD Derivation Tree**: Step through depth 0 to 4 (`m / purpose' / coin_type' / account' / change`) with private key (hex), WIF, chain code, `xprv`, `xpub`, and public key at each node.
- **Standards & Coins**: Supports `BIP44` (Legacy), `BIP84` (SegWit), and `BIP86` (Taproot) for Bitcoin Mainnet (`0'`), Bitcoin Regtest (`1'`), with selectable account, change (`0`/`1`), address index offset, and QR code preview.
- **BIP85**: Derive deterministic child entropy (`BIP39`, `WIF`, `HEX`, `XPRV`) from the BIP32 root key.
- **Safety & UI**: Privacy mask (hides secrets and intermediate keys), explicit cache/memory wipe.

## Entropy Visualizer

Interactive workspace for generating physical entropy, inspecting bias, and tracing step-by-step BIP39 mnemonic derivation:

- **Physical Entropy Sources**:
  - **Coins**: Record coin flips (`H`/`T` or `0`/`1`) with an optional Von Neumann extractor to remove physical bias (`HT` -> `0`, `TH` -> `1`, discarding `HH`/`TT`).
  - **D6 Dice**: Record 6-sided dice rolls (`1`-`6`) using `SHA-256` hashing (~50 rolls for 128 bits, ~100 for 256 bits), `Modulo 2` (odd/even), or `Rejection Sampling` (`1`-`4` mapped to 2 bits, discarding `5` and `6`).
  - **Entropy Jar**: Record token draws from an urn model using Hexadecimal (`0-F`, 4 bits/draw), Binary (`0`/`1`, 1 bit/draw), or Decimal (`0-9`, hashed via `SHA-256`) tokens.
  - **Photo**: Paste a `SHA-256` hex hash or hex string, or drop a local image file (PNG/JPEG) to compute its hash client-side with low-entropy visual detection.
- **Bit Stream & Bias Inspection**: View and directly edit the resulting binary entropy stream, monitor 0/1 bit balance, load demo sample batches, or wipe entropy state.
- **Step-by-Step BIP39 Conversion**: Target 12-word (128-bit) or 24-word (256-bit) phrases and inspect raw entropy (`ENT`), `SHA-256` checksum (`CS`), 11-bit chunk splitting, and English BIP39 wordlist lookup.
