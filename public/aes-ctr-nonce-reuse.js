(() => {
  'use strict';

  const STAGE_NAMES = [
    'Plaintext Input',
    'Encryption Setup',
    'AES-CTR Encryption',
    'Attacker Interception',
    'XOR Cryptanalysis',
    'Plaintext Recovery',
    'Security Explanation',
  ];

  const FLOW_STATUS = [
    'Stage 1: Preparing UTF-8 plaintexts P1 and P2...',
    'Stage 2: Reusing the identical AES Key and 12-byte Nonce for both messages...',
    'Stage 3: Web Crypto AES-CTR generates the exact same Keystream (KS) twice...',
    'Stage 4: Passive attacker intercepts C1 and C2 without knowing Key K...',
    'Stage 5: Computing C1 ⊕ C2 cancels KS ⊕ KS = 0, exposing P1 ⊕ P2...',
    'Stage 6: XORing Known P1 against (C1 ⊕ C2) reveals Message 2 byte by byte...',
    'Stage 7: Attack complete — review security impact and mitigations.',
  ];

  const PRESETS = {
    bank: {
      p1: 'Transfer $1,000 to Alice immediately.',
      p2: 'Launch code: OMEGA-7492-ALPHA at dawn!',
    },
    utf8: {
      p1: 'Auth Token: user=elena; role=admin ✓',
      p2: 'Café budget: 9,450€ — approved ☕🔒',
    },
    diffLen: {
      p1: 'Short header: OK',
      p2: 'Confidential payload: Transfer approved for Account #994810-Z!',
    },
  };

  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: false });

  const state = {
    currentStage: 1,
    keyBits: 128,
    keyBytes: null,
    cryptoKey: null,
    nonceBytes: null,
    p1Text: '',
    p2Text: '',
    p1Bytes: new Uint8Array(0),
    p2Bytes: new Uint8Array(0),
    c1Bytes: new Uint8Array(0),
    c2Bytes: new Uint8Array(0),
    keystreamBytes: new Uint8Array(0),
    xorCipherBytes: new Uint8Array(0),
    xorPlainBytes: new Uint8Array(0),
    knownP1Text: '',
    knownP1EditedManually: false,
    knownP1Bytes: new Uint8Array(0),
    recoveredBytes: new Uint8Array(0),
    isPlaying: false,
    playTimerId: null,
    recoveryAnimTimerId: null,
    recoverySweepIdx: -1,
    cryptoReady: false,
    useSubtle: false,
  };

  const dom = {};

  function qs(id) {
    return document.getElementById(id);
  }

  function toHex(bytes, spaced = false) {
    const parts = Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase());
    return spaced ? parts.join(' ') : parts.join('');
  }

  function byteToDisplayChar(b) {
    if (b >= 0x20 && b <= 0x7e) {
      return String.fromCharCode(b);
    }
    if (b === 0x0a) return '↵';
    if (b === 0x09) return '⇥';
    return '·';
  }

  /**
   * Constructs the 16-byte AES-CTR initial counter block:
   * 12-byte Nonce || 4-byte Big-Endian Counter (starting at 0).
   * Matches aes_ctr.py: counter_block = nonce + (i // 16).to_bytes(4, "big")
   */
  function buildCounterBlock(nonceBytes, blockIndex = 0) {
    const block = new Uint8Array(16);
    block.set(nonceBytes, 0);
    const view = new DataView(block.buffer);
    view.setUint32(12, blockIndex >>> 0, false); // big-endian 32-bit counter
    return block;
  }

  function xorUint8Arrays(a, b, length) {
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      out[i] = a[i] ^ b[i];
    }
    return out;
  }

  function clearChildren(el) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  // Compact FIPS-197 AES-128/256 CTR fallback (only used if SubtleCrypto is unavailable on file://)
  const AES_SBOX = new Uint8Array([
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
  ]);
  const AES_RCON = [0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36,0x6c,0xd8,0xab,0x4d];

  function xtime(x) {
    return ((x << 1) ^ (x & 0x80 ? 0x1b : 0)) & 0xff;
  }

  function expandAesKey(key) {
    const nk = key.length >> 2;
    const nr = nk + 6;
    const w = new Uint8Array(4 * 4 * (nr + 1));
    w.set(key);
    let rc = 0;
    for (let i = nk; i < 4 * (nr + 1); i++) {
      let t0 = w[4 * (i - 1)];
      let t1 = w[4 * (i - 1) + 1];
      let t2 = w[4 * (i - 1) + 2];
      let t3 = w[4 * (i - 1) + 3];
      if (i % nk === 0) {
        const tmp = AES_SBOX[t1] ^ AES_RCON[rc++];
        t1 = AES_SBOX[t2];
        t2 = AES_SBOX[t3];
        t3 = AES_SBOX[t0];
        t0 = tmp;
      } else if (nk > 6 && i % nk === 4) {
        t0 = AES_SBOX[t0]; t1 = AES_SBOX[t1]; t2 = AES_SBOX[t2]; t3 = AES_SBOX[t3];
      }
      w[4 * i] = w[4 * (i - nk)] ^ t0;
      w[4 * i + 1] = w[4 * (i - nk) + 1] ^ t1;
      w[4 * i + 2] = w[4 * (i - nk) + 2] ^ t2;
      w[4 * i + 3] = w[4 * (i - nk) + 3] ^ t3;
    }
    return { w, nr };
  }

  function encryptAesBlock(block, expanded) {
    const { w, nr } = expanded;
    const s = new Uint8Array(block);
    for (let i = 0; i < 16; i++) s[i] ^= w[i];
    for (let rnd = 1; rnd <= nr; rnd++) {
      for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
      let t = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = t;
      t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
      t = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = t;
      if (rnd < nr) {
        for (let c = 0; c < 4; c++) {
          const o = c * 4;
          const a0 = s[o], a1 = s[o + 1], a2 = s[o + 2], a3 = s[o + 3];
          const u = a0 ^ a1 ^ a2 ^ a3;
          s[o] ^= u ^ xtime(a0 ^ a1);
          s[o + 1] ^= u ^ xtime(a1 ^ a2);
          s[o + 2] ^= u ^ xtime(a2 ^ a3);
          s[o + 3] ^= u ^ xtime(a3 ^ a0);
        }
      }
      const ko = rnd * 16;
      for (let i = 0; i < 16; i++) s[i] ^= w[ko + i];
    }
    return s;
  }

  function aesCtrPureJs(plainBytes, keyBytes, nonceBytes) {
    const expanded = expandAesKey(keyBytes);
    const out = new Uint8Array(plainBytes.length);
    const totalBlocks = Math.ceil(plainBytes.length / 16);
    for (let b = 0; b < totalBlocks; b++) {
      const cb = buildCounterBlock(nonceBytes, b);
      const ks = encryptAesBlock(cb, expanded);
      const start = b * 16;
      const end = Math.min(plainBytes.length, start + 16);
      for (let i = start; i < end; i++) {
        out[i] = plainBytes[i] ^ ks[i - start];
      }
    }
    return out;
  }

  function getRandomBytes(len) {
    const buf = new Uint8Array(len);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(buf);
    } else {
      for (let i = 0; i < len; i++) buf[i] = Math.floor(Math.random() * 256);
    }
    return buf;
  }

  async function generateKeyAndNonce() {
    if (!state.cryptoReady) return;
    const keyByteLen = state.keyBits / 8;
    state.keyBytes = getRandomBytes(keyByteLen);
    state.nonceBytes = getRandomBytes(12);
    if (state.useSubtle) {
      state.cryptoKey = await window.crypto.subtle.importKey(
        'raw',
        state.keyBytes,
        { name: 'AES-CTR' },
        false,
        ['encrypt', 'decrypt']
      );
    } else {
      state.cryptoKey = { pureJs: true };
    }
  }

  async function encryptWithCtr(plainBytes) {
    if (!state.cryptoReady || !state.keyBytes || !state.nonceBytes || plainBytes.length === 0) {
      return new Uint8Array(0);
    }
    if (!state.useSubtle) {
      return aesCtrPureJs(plainBytes, state.keyBytes, state.nonceBytes);
    }
    const counterBlock = buildCounterBlock(state.nonceBytes, 0);
    const encryptedBuffer = await window.crypto.subtle.encrypt(
      {
        name: 'AES-CTR',
        counter: counterBlock,
        length: 32,
      },
      state.cryptoKey,
      plainBytes
    );
    return new Uint8Array(encryptedBuffer);
  }

  async function recomputeAll() {
    state.p1Text = dom.msg1Input.value;
    state.p2Text = dom.msg2Input.value;
    state.p1Bytes = encoder.encode(state.p1Text);
    state.p2Bytes = encoder.encode(state.p2Text);

    if (!state.knownP1EditedManually) {
      dom.knownP1Input.value = state.p1Text;
    }
    state.knownP1Text = dom.knownP1Input.value;
    state.knownP1Bytes = encoder.encode(state.knownP1Text);

    if (state.cryptoReady && state.cryptoKey && state.nonceBytes) {
      const maxLen = Math.max(state.p1Bytes.length, state.p2Bytes.length);
      const zeros = new Uint8Array(maxLen);
      state.keystreamBytes = maxLen > 0 ? await encryptWithCtr(zeros) : new Uint8Array(0);
      state.c1Bytes = await encryptWithCtr(state.p1Bytes);
      state.c2Bytes = await encryptWithCtr(state.p2Bytes);
    } else {
      state.keystreamBytes = new Uint8Array(0);
      state.c1Bytes = new Uint8Array(0);
      state.c2Bytes = new Uint8Array(0);
    }

    const overlapLen = Math.min(state.c1Bytes.length, state.c2Bytes.length);
    state.xorCipherBytes = xorUint8Arrays(state.c1Bytes, state.c2Bytes, overlapLen);
    state.xorPlainBytes = xorUint8Arrays(state.p1Bytes, state.p2Bytes, overlapLen);

    const recoverableLen = Math.min(overlapLen, state.knownP1Bytes.length);
    state.recoveredBytes = xorUint8Arrays(state.xorCipherBytes, state.knownP1Bytes, recoverableLen);

    renderAll();
  }

  function renderStage1() {
    const b1 = state.p1Bytes.length;
    const b2 = state.p2Bytes.length;
    const blk1 = Math.ceil(b1 / 16);
    const blk2 = Math.ceil(b2 / 16);

    dom.p1Stats.textContent = `${b1} bytes • ${blk1} block${blk1 === 1 ? '' : 's'}`;
    dom.p2Stats.textContent = `${b2} bytes • ${blk2} block${blk2 === 1 ? '' : 's'}`;
    dom.p1HexPreview.textContent = b1 > 0 ? toHex(state.p1Bytes, true) : '(empty input)';
    dom.p2HexPreview.textContent = b2 > 0 ? toHex(state.p2Bytes, true) : '(empty input)';

    dom.flowLenSub.textContent = `${b1} B & ${b2} B UTF-8`;

    if (b1 === 0 || b2 === 0) {
      dom.lengthNotice.textContent = 'Enter at least 1 character in both Message 1 and Message 2 to run AES-CTR encryption.';
    } else if (b1 !== b2) {
      const minLen = Math.min(b1, b2);
      dom.lengthNotice.textContent =
        `Different message lengths detected (${b1} B vs ${b2} B). Keystream reuse compromises the overlapping ${minLen} bytes; remaining ${Math.abs(b1 - b2)} trailing bytes remain unpaired.`;
    } else {
      dom.lengthNotice.textContent =
        `Both messages are ${b1} UTF-8 bytes (${blk1} CTR block${blk1 === 1 ? '' : 's'}). No padding is added in CTR mode.`;
    }
  }

  function renderStage2() {
    if (!state.keyBytes || !state.nonceBytes) return;
    const keyHex = toHex(state.keyBytes);
    const nonceHex = toHex(state.nonceBytes);

    dom.keyBitsLabel.textContent = `${state.keyBits}-BIT / ${state.keyBytes.length} BYTES`;
    dom.keyHex.textContent = keyHex;
    dom.nonceHex.textContent = nonceHex;
    dom.anatomyNonce.textContent = nonceHex;
    dom.setupK1.textContent = keyHex;
    dom.setupK2.textContent = keyHex;
    dom.setupN1.textContent = nonceHex;
    dom.setupN2.textContent = nonceHex;
  }

  function renderByteMatrix(container, rows, maxBytes = 24) {
    clearChildren(container);
    const maxLen = Math.max(...rows.map((r) => r.bytes.length), 0);
    if (maxLen === 0) {
      container.textContent = 'No bytes to display.';
      return;
    }
    const count = Math.min(maxLen, maxBytes);
    const table = document.createElement('table');
    table.className = 'ctrnr-matrix-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    const corner = document.createElement('th');
    corner.textContent = 'Byte i';
    headRow.appendChild(corner);

    for (let i = 0; i < count; i++) {
      const th = document.createElement('th');
      th.textContent = String(i).padStart(2, '0');
      th.style.textAlign = 'center';
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    rows.forEach((rowDef) => {
      const tr = document.createElement('tr');
      const labelCell = document.createElement('th');
      labelCell.textContent = rowDef.label;
      tr.appendChild(labelCell);

      for (let i = 0; i < count; i++) {
        const td = document.createElement('td');
        if (i < rowDef.bytes.length) {
          td.className = `ctrnr-cell ${rowDef.cellClass || ''}`;
          td.textContent = rowDef.bytes[i].toString(16).padStart(2, '0').toUpperCase();
        } else {
          td.className = 'ctrnr-cell ctrnr-cell-empty';
          td.textContent = '—';
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    container.appendChild(table);
  }

  function renderStage3() {
    const maxLen = Math.max(state.p1Bytes.length, state.p2Bytes.length);
    const totalBlocks = Math.ceil(maxLen / 16);

    if (state.nonceBytes && totalBlocks > 0) {
      const blocksText = [];
      for (let b = 0; b < totalBlocks; b++) {
        const cb = buildCounterBlock(state.nonceBytes, b);
        blocksText.push(`B${b}: ${toHex(cb)}`);
      }
      dom.counterBlocksList.textContent = blocksText.join('  |  ');
    } else {
      dom.counterBlocksList.textContent = '—';
    }

    dom.keystreamHex.textContent = state.keystreamBytes.length > 0 ? toHex(state.keystreamBytes, true) : '—';
    dom.c1Len.textContent = `${state.c1Bytes.length} bytes`;
    dom.c2Len.textContent = `${state.c2Bytes.length} bytes`;
    dom.c1Hex.textContent = state.c1Bytes.length > 0 ? toHex(state.c1Bytes, true) : '—';
    dom.c2Hex.textContent = state.c2Bytes.length > 0 ? toHex(state.c2Bytes, true) : '—';

    renderByteMatrix(dom.encryptMatrix, [
      { label: 'P1 (Msg 1)', bytes: state.p1Bytes },
      { label: 'KS (Shared)', bytes: state.keystreamBytes, cellClass: 'ctrnr-cell-ks' },
      { label: 'C1 = P1⊕KS', bytes: state.c1Bytes },
      { label: 'P2 (Msg 2)', bytes: state.p2Bytes },
      { label: 'KS (Reused!)', bytes: state.keystreamBytes, cellClass: 'ctrnr-cell-ks' },
      { label: 'C2 = P2⊕KS', bytes: state.c2Bytes },
    ]);
  }

  function renderStage4() {
    dom.attackerC1Bytes.textContent = String(state.c1Bytes.length);
    dom.attackerC2Bytes.textContent = String(state.c2Bytes.length);
    dom.interceptC1.textContent = state.c1Bytes.length > 0 ? toHex(state.c1Bytes, true) : '—';
    dom.interceptC2.textContent = state.c2Bytes.length > 0 ? toHex(state.c2Bytes, true) : '—';
  }

  function renderStage5() {
    const overlapLen = state.xorCipherBytes.length;
    dom.overlapCount.textContent = String(overlapLen);
    dom.xorC1C2Hex.textContent = overlapLen > 0 ? toHex(state.xorCipherBytes, true) : '—';
    dom.xorP1P2Hex.textContent = overlapLen > 0 ? toHex(state.xorPlainBytes, true) : '—';

    let matches = overlapLen > 0;
    for (let i = 0; i < overlapLen; i++) {
      if (state.xorCipherBytes[i] !== state.xorPlainBytes[i]) {
        matches = false;
        break;
      }
    }

    if (overlapLen === 0) {
      dom.xorMatchBadge.textContent = 'Enter non-empty messages in Stage 1 to compute C1 ⊕ C2.';
    } else if (matches) {
      dom.xorMatchBadge.textContent =
        `✓ Mathematically Verified: C1[i] ⊕ C2[i] === P1[i] ⊕ P2[i] across all ${overlapLen} overlapping bytes (KS cancelled!).`;
    } else {
      dom.xorMatchBadge.textContent = 'Verification mismatch.';
    }

    const maxLen = Math.max(state.c1Bytes.length, state.c2Bytes.length);
    dom.xorLengthNote.textContent =
      maxLen > overlapLen
        ? `${overlapLen} overlapping bytes analysed • ${maxLen - overlapLen} trailing bytes outside overlap`
        : `All ${overlapLen} bytes overlap`;

    renderByteMatrix(dom.xorMatrix, [
      { label: 'C1', bytes: state.c1Bytes },
      { label: 'C2', bytes: state.c2Bytes },
      { label: 'C1 ⊕ C2', bytes: state.xorCipherBytes, cellClass: 'ctrnr-cell-xor' },
      { label: 'P1 ⊕ P2', bytes: state.xorPlainBytes, cellClass: 'ctrnr-cell-xor' },
    ]);
  }

  function renderStage6(sweepLimit = null) {
    const totalP2 = state.p2Bytes.length;
    const recoveredCount = state.recoveredBytes.length;
    const activeLimit = sweepLimit === null ? recoveredCount : Math.min(sweepLimit, recoveredCount);

    dom.recoveryStats.textContent = `${activeLimit} / ${totalP2} bytes of Message 2 recovered`;
    dom.flowRecoverSub.textContent = totalP2 > 0 ? `${recoveredCount}/${totalP2} B Exposed` : 'Reveals P2';

    // Render UTF-8 decoded prefix + masked unknown remainder
    clearChildren(dom.recoveredTextOutput);
    if (totalP2 === 0) {
      dom.recoveredTextOutput.textContent = '(Message 2 is empty)';
    } else {
      const recoveredSlice = state.recoveredBytes.slice(0, activeLimit);
      const decodedKnown = activeLimit > 0 ? decoder.decode(recoveredSlice) : '';
      const spanKnown = document.createElement('span');
      spanKnown.className = 'ctrnr-rec-known';
      spanKnown.textContent = decodedKnown;

      const unknownCount = Math.max(0, totalP2 - activeLimit);
      const spanUnknown = document.createElement('span');
      spanUnknown.className = 'ctrnr-rec-unknown';
      spanUnknown.textContent = unknownCount > 0 ? '░'.repeat(Math.min(unknownCount, 48)) + (unknownCount > 48 ? '…' : '') : '';

      dom.recoveredTextOutput.appendChild(spanKnown);
      dom.recoveredTextOutput.appendChild(spanUnknown);
    }

    // Render byte-by-byte recovery tiles
    clearChildren(dom.recoveryGrid);
    const tileTotal = totalP2;
    for (let i = 0; i < tileTotal; i++) {
      const tile = document.createElement('div');
      const isRecovered = i < activeLimit;
      const isSweeping = sweepLimit !== null && i === activeLimit - 1;
      tile.className = `ctrnr-rec-tile ${isRecovered ? 'is-recovered' : 'is-unknown'} ${isSweeping ? 'is-sweeping' : ''}`;

      const idxEl = document.createElement('div');
      idxEl.className = 'ctrnr-tile-idx';
      idxEl.textContent = `#${i}`;

      const charEl = document.createElement('div');
      charEl.className = 'ctrnr-tile-char';
      const hexEl = document.createElement('div');
      hexEl.className = 'ctrnr-tile-hex';

      if (isRecovered) {
        const b = state.recoveredBytes[i];
        charEl.textContent = byteToDisplayChar(b);
        hexEl.textContent = `0x${b.toString(16).padStart(2, '0').toUpperCase()}`;
      } else {
        charEl.textContent = '?';
        hexEl.textContent = i >= state.xorCipherBytes.length ? 'NO OVERLAP' : 'UNKNOWN';
      }

      tile.appendChild(idxEl);
      tile.appendChild(charEl);
      tile.appendChild(hexEl);
      dom.recoveryGrid.appendChild(tile);
    }

    if (sweepLimit === null) {
      dom.recoveryAnimStatus.textContent =
        recoveredCount === totalP2 && totalP2 > 0
          ? '100% of Message 2 bytes recovered'
          : `${recoveredCount} bytes recovered, ${Math.max(0, totalP2 - recoveredCount)} unknown`;
    }
  }

  function stopRecoveryAnimation() {
    if (state.recoveryAnimTimerId !== null) {
      window.clearInterval(state.recoveryAnimTimerId);
      state.recoveryAnimTimerId = null;
    }
  }

  function startRecoveryAnimation() {
    stopRecoveryAnimation();
    const total = state.recoveredBytes.length;
    if (total === 0) {
      renderStage6(0);
      return;
    }
    state.recoverySweepIdx = 0;
    dom.recoveryAnimStatus.textContent = 'Recovering bytes via XOR...';
    renderStage6(0);

    const stepMs = Math.max(28, Math.min(90, Math.floor(1800 / total)));
    state.recoveryAnimTimerId = window.setInterval(() => {
      state.recoverySweepIdx += 1;
      renderStage6(state.recoverySweepIdx);
      if (state.recoverySweepIdx >= total) {
        stopRecoveryAnimation();
        state.recoverySweepIdx = -1;
        renderStage6(null);
      }
    }, stepMs);
  }

  function updateStageUI() {
    const stage = state.currentStage;
    dom.stageCounter.textContent = `STAGE ${stage} OF ${STAGE_NAMES.length}`;
    dom.stageActiveName.textContent = STAGE_NAMES[stage - 1];
    dom.progressFill.style.width = `${(stage / STAGE_NAMES.length) * 100}%`;
    dom.flowStatusText.textContent = FLOW_STATUS[stage - 1];

    dom.stepPills.forEach((pill) => {
      const s = Number(pill.dataset.stage);
      pill.classList.toggle('is-active', s === stage);
      pill.classList.toggle('is-done', s < stage);
    });

    dom.stagePanels.forEach((panel) => {
      const s = Number(panel.dataset.stagePanel);
      panel.classList.toggle('is-visible', s === stage);
    });

    dom.flowNodes.forEach((node) => {
      const s = Number(node.dataset.flowStage);
      node.classList.toggle('is-current', s === stage);
      node.classList.toggle('is-visited', s < stage);
    });

    dom.flowWires.forEach((wire) => {
      const parts = String(wire.dataset.flowWire).split('-').map(Number);
      wire.classList.toggle('is-active', stage >= parts[1]);
    });

    dom.btnPrev.disabled = stage <= 1;
    dom.btnNext.disabled = stage >= STAGE_NAMES.length;

    if (stage === 6) {
      startRecoveryAnimation();
    } else {
      stopRecoveryAnimation();
      renderStage6(null);
    }
  }

  function renderAll() {
    renderStage1();
    renderStage2();
    renderStage3();
    renderStage4();
    renderStage5();
    if (state.currentStage !== 6) {
      renderStage6(null);
    }
    updateStageUI();
  }

  function pausePlayback() {
    state.isPlaying = false;
    if (state.playTimerId !== null) {
      window.clearInterval(state.playTimerId);
      state.playTimerId = null;
    }
    dom.btnPlay.disabled = false;
    dom.btnPause.disabled = true;
  }

  function startPlayback() {
    if (state.isPlaying) return;
    if (state.currentStage >= STAGE_NAMES.length) {
      state.currentStage = 1;
      updateStageUI();
    }
    state.isPlaying = true;
    dom.btnPlay.disabled = true;
    dom.btnPause.disabled = false;

    state.playTimerId = window.setInterval(() => {
      if (state.currentStage < STAGE_NAMES.length) {
        state.currentStage += 1;
        updateStageUI();
      } else {
        pausePlayback();
      }
    }, 3200);
  }

  function goToStage(stageNum) {
    const clamped = Math.max(1, Math.min(STAGE_NAMES.length, stageNum));
    state.currentStage = clamped;
    updateStageUI();
  }

  function bindEvents() {
    dom.btnPlay.addEventListener('click', startPlayback);
    dom.btnPause.addEventListener('click', pausePlayback);

    dom.btnNext.addEventListener('click', () => {
      pausePlayback();
      goToStage(state.currentStage + 1);
    });

    dom.btnPrev.addEventListener('click', () => {
      pausePlayback();
      goToStage(state.currentStage - 1);
    });

    dom.btnRestart.addEventListener('click', () => {
      pausePlayback();
      state.knownP1EditedManually = false;
      recomputeAll().then(() => goToStage(1));
    });

    dom.stepPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        pausePlayback();
        goToStage(Number(pill.dataset.stage));
      });
    });

    dom.msg1Input.addEventListener('input', () => {
      recomputeAll();
    });

    dom.msg2Input.addEventListener('input', () => {
      recomputeAll();
    });

    dom.knownP1Input.addEventListener('input', () => {
      state.knownP1EditedManually = true;
      recomputeAll().then(() => {
        if (state.currentStage === 6) {
          stopRecoveryAnimation();
          renderStage6(null);
        }
      });
    });

    dom.presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        const preset = PRESETS[key];
        if (!preset) return;
        dom.msg1Input.value = preset.p1;
        dom.msg2Input.value = preset.p2;
        state.knownP1EditedManually = false;
        recomputeAll();
      });
    });

    dom.keyBitsButtons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const bits = Number(btn.dataset.keybits);
        if (![128, 256].includes(bits) || bits === state.keyBits) return;
        state.keyBits = bits;
        dom.keyBitsButtons.forEach((b) => b.classList.toggle('is-selected', Number(b.dataset.keybits) === bits));
        await generateKeyAndNonce();
        await recomputeAll();
      });
    });

    dom.btnRegenParams.addEventListener('click', async () => {
      await generateKeyAndNonce();
      await recomputeAll();
    });

    dom.btnAnimateRecovery.addEventListener('click', () => {
      startRecoveryAnimation();
    });

    dom.presetFullP1.addEventListener('click', () => {
      state.knownP1EditedManually = true;
      dom.knownP1Input.value = dom.msg1Input.value;
      recomputeAll().then(startRecoveryAnimation);
    });

    dom.presetPartialP1.addEventListener('click', () => {
      state.knownP1EditedManually = true;
      const bytes = encoder.encode(dom.msg1Input.value).slice(0, 14);
      dom.knownP1Input.value = decoder.decode(bytes);
      recomputeAll().then(startRecoveryAnimation);
    });

    dom.presetWrongP1.addEventListener('click', () => {
      state.knownP1EditedManually = true;
      dom.knownP1Input.value = 'WRONG_PLAINTEXT_GUESS_000000';
      recomputeAll().then(startRecoveryAnimation);
    });
  }

  function cacheDom() {
    dom.cryptoStatus = qs('ctrnrCryptoStatus');
    dom.contextError = qs('ctrnrContextError');
    dom.contextErrorText = qs('ctrnrContextErrorText');
    dom.stageCounter = qs('ctrnrStageCounter');
    dom.stageActiveName = qs('ctrnrStageActiveName');
    dom.progressFill = qs('ctrnrProgressFill');
    dom.flowStatusText = qs('ctrnrFlowStatusText');
    dom.flowLenSub = qs('ctrnrFlowLenSub');
    dom.flowRecoverSub = qs('ctrnrFlowRecoverSub');

    dom.btnPlay = qs('ctrnrBtnPlay');
    dom.btnPause = qs('ctrnrBtnPause');
    dom.btnPrev = qs('ctrnrBtnPrev');
    dom.btnNext = qs('ctrnrBtnNext');
    dom.btnRestart = qs('ctrnrBtnRestart');

    dom.stepPills = Array.from(document.querySelectorAll('.ctrnr-step-pill'));
    dom.stagePanels = Array.from(document.querySelectorAll('[data-stage-panel]'));
    dom.flowNodes = Array.from(document.querySelectorAll('[data-flow-stage]'));
    dom.flowWires = Array.from(document.querySelectorAll('[data-flow-wire]'));

    dom.msg1Input = qs('ctrnrMsg1Input');
    dom.msg2Input = qs('ctrnrMsg2Input');
    dom.p1Stats = qs('ctrnrP1Stats');
    dom.p2Stats = qs('ctrnrP2Stats');
    dom.p1HexPreview = qs('ctrnrP1HexPreview');
    dom.p2HexPreview = qs('ctrnrP2HexPreview');
    dom.lengthNotice = qs('ctrnrLengthNotice');
    dom.presetButtons = Array.from(document.querySelectorAll('[data-preset]'));

    dom.keyBitsButtons = Array.from(document.querySelectorAll('[data-keybits]'));
    dom.btnRegenParams = qs('ctrnrBtnRegenParams');
    dom.keyBitsLabel = qs('ctrnrKeyBitsLabel');
    dom.keyHex = qs('ctrnrKeyHex');
    dom.nonceHex = qs('ctrnrNonceHex');
    dom.anatomyNonce = qs('ctrnrAnatomyNonce');
    dom.setupK1 = qs('ctrnrSetupK1');
    dom.setupK2 = qs('ctrnrSetupK2');
    dom.setupN1 = qs('ctrnrSetupN1');
    dom.setupN2 = qs('ctrnrSetupN2');

    dom.counterBlocksList = qs('ctrnrCounterBlocksList');
    dom.keystreamHex = qs('ctrnrKeystreamHex');
    dom.c1Len = qs('ctrnrC1Len');
    dom.c2Len = qs('ctrnrC2Len');
    dom.c1Hex = qs('ctrnrC1Hex');
    dom.c2Hex = qs('ctrnrC2Hex');
    dom.encryptMatrix = qs('ctrnrEncryptMatrix');

    dom.attackerC1Bytes = qs('ctrnrAttackerC1Bytes');
    dom.attackerC2Bytes = qs('ctrnrAttackerC2Bytes');
    dom.interceptC1 = qs('ctrnrInterceptC1');
    dom.interceptC2 = qs('ctrnrInterceptC2');

    dom.overlapCount = qs('ctrnrOverlapCount');
    dom.xorC1C2Hex = qs('ctrnrXorC1C2Hex');
    dom.xorP1P2Hex = qs('ctrnrXorP1P2Hex');
    dom.xorMatchBadge = qs('ctrnrXorMatchBadge');
    dom.xorLengthNote = qs('ctrnrXorLengthNote');
    dom.xorMatrix = qs('ctrnrXorMatrix');

    dom.knownP1Input = qs('ctrnrKnownP1Input');
    dom.btnAnimateRecovery = qs('ctrnrBtnAnimateRecovery');
    dom.presetFullP1 = qs('ctrnrPresetFullP1');
    dom.presetPartialP1 = qs('ctrnrPresetPartialP1');
    dom.presetWrongP1 = qs('ctrnrPresetWrongP1');
    dom.recoveryStats = qs('ctrnrRecoveryStats');
    dom.recoveredTextOutput = qs('ctrnrRecoveredTextOutput');
    dom.recoveryAnimStatus = qs('ctrnrRecoveryAnimStatus');
    dom.recoveryGrid = qs('ctrnrRecoveryGrid');
  }

  function setupEmbedMode() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('embed') !== '1') return;

    document.body.classList.add('ctrnr-is-embedded');
    const postHeight = () => {
      if (window.parent && window.parent !== window) {
        const height = Math.max(
          document.documentElement.scrollHeight,
          document.body ? document.body.scrollHeight : 0
        );
        window.parent.postMessage({ type: 'ctrnr-resize', height }, window.location.origin);
      }
    };

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(postHeight);
      ro.observe(document.body);
    }
    window.addEventListener('resize', postHeight);
    window.setTimeout(postHeight, 120);
  }

  async function init() {
    setupEmbedMode();
    cacheDom();
    bindEvents();

    const hasSubtle =
      typeof window !== 'undefined' &&
      window.crypto &&
      window.crypto.subtle &&
      typeof window.crypto.getRandomValues === 'function';

    try {
      state.useSubtle = Boolean(hasSubtle);
      state.cryptoReady = true;
      await generateKeyAndNonce();
      dom.cryptoStatus.textContent = state.useSubtle
        ? 'Web Crypto AES-CTR Active'
        : 'AES-CTR Engine Active (Offline Mode)';
      await recomputeAll();
    } catch (err) {
      if (state.useSubtle) {
        state.useSubtle = false;
        state.cryptoReady = true;
        await generateKeyAndNonce();
        dom.cryptoStatus.textContent = 'AES-CTR Engine Active (Offline Mode)';
        await recomputeAll();
      } else {
        state.cryptoReady = false;
        dom.cryptoStatus.classList.add('is-error');
        dom.cryptoStatus.textContent = 'Crypto Engine Error';
        dom.contextError.classList.remove('ctrnr-hidden');
        dom.contextErrorText.textContent =
          err instanceof Error ? err.message : 'Unable to initialize AES-CTR.';
        await recomputeAll();
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
