/**
 * Pure-JS RS256 (RSA PKCS#1 v1.5 + SHA-256) JWT signing fallback.
 * Used only when `crypto.subtle` is unavailable (e.g. accessing the dev server
 * from a mobile browser over a non-HTTPS LAN IP where Web Crypto is disabled).
 */

const SHA256_DER_PREFIX = new Uint8Array([
  0x30, 0x31, 0x30, 0x0d, 0x06, 0x09, 0x60, 0x86,
  0x48, 0x01, 0x65, 0x03, 0x04, 0x02, 0x01, 0x05,
  0x00, 0x04, 0x20,
]);

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const rotr = (x, n) => (x >>> n) | (x << (32 - n));

const sha256 = (data) => {
  const bitLen = data.length * 8;
  const padLen = ((data.length + 9 + 63) >> 6) << 6;
  const padded = new Uint8Array(padLen);
  padded.set(data);
  padded[data.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < padLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
};

const base64UrlEncode = (bytes) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const pemToDer = (pem) => {
  const b64 = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  if (!b64) {
    throw new Error('Empty PEM key.');
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const readDerElement = (bytes, offset) => {
  if (offset >= bytes.length) {
    throw new Error('Unexpected end of DER data.');
  }
  const tag = bytes[offset++];
  let length = bytes[offset++];
  if (length & 0x80) {
    const numBytes = length & 0x7f;
    if (numBytes === 0 || numBytes > 4 || offset + numBytes > bytes.length) {
      throw new Error('Invalid DER length.');
    }
    length = 0;
    for (let i = 0; i < numBytes; i++) {
      length = (length << 8) | bytes[offset++];
    }
  }
  if (offset + length > bytes.length) {
    throw new Error('DER element exceeds buffer.');
  }
  return {
    tag,
    value: bytes.subarray(offset, offset + length),
    nextOffset: offset + length,
  };
};

const bytesToBigInt = (bytes) => {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex ? BigInt(`0x${hex}`) : 0n;
};

const bigIntToBytes = (value, length) => {
  const hex = value.toString(16).padStart(length * 2, '0');
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
};

const extractRsaPrivateKeyFromPkcs8 = (pem) => {
  const der = pemToDer(pem);
  const pkcs8Seq = readDerElement(der, 0);
  if (pkcs8Seq.tag !== 0x30) throw new Error('Invalid PKCS#8 container.');

  let pos = 0;
  const version = readDerElement(pkcs8Seq.value, pos);
  pos = version.nextOffset;
  const algId = readDerElement(pkcs8Seq.value, pos);
  pos = algId.nextOffset;
  const privKeyOctet = readDerElement(pkcs8Seq.value, pos);
  if (privKeyOctet.tag !== 0x04) throw new Error('Missing PKCS#8 private key octet string.');

  const rsaSeq = readDerElement(privKeyOctet.value, 0);
  if (rsaSeq.tag !== 0x30) throw new Error('Invalid RSA private key structure.');

  let rPos = 0;
  const rsaVer = readDerElement(rsaSeq.value, rPos);
  rPos = rsaVer.nextOffset;
  const modulusEl = readDerElement(rsaSeq.value, rPos);
  rPos = modulusEl.nextOffset;
  const pubExpEl = readDerElement(rsaSeq.value, rPos);
  rPos = pubExpEl.nextOffset;
  const privExpEl = readDerElement(rsaSeq.value, rPos);

  if (modulusEl.tag !== 0x02 || privExpEl.tag !== 0x02) {
    throw new Error('Invalid RSA key integers.');
  }

  const n = bytesToBigInt(modulusEl.value);
  const d = bytesToBigInt(privExpEl.value);

  // Determine exact modulus byte length (ignoring leading ASN.1 sign byte 0x00)
  let modBytes = modulusEl.value;
  if (modBytes.length > 1 && modBytes[0] === 0x00) {
    modBytes = modBytes.subarray(1);
  }

  return { n, d, keyByteLength: modBytes.length };
};

const modPow = (base, exp, mod) => {
  let result = 1n;
  let b = base % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod;
    e >>= 1n;
    b = (b * b) % mod;
  }
  return result;
};

/**
 * Signs a JWT with RS256 using pure JS (BigInt + SHA-256) when Web Crypto is unavailable.
 * @param {Object} payload
 * @param {string} pemPrivateKey
 * @returns {string}
 */
export const signJwtRs256Fallback = (payload, pemPrivateKey) => {
  const encoder = new TextEncoder();
  const headerB64 = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const payloadB64 = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const hash = sha256(encoder.encode(signingInput));
  const { n, d, keyByteLength } = extractRsaPrivateKeyFromPkcs8(pemPrivateKey);

  const digestInfoLen = SHA256_DER_PREFIX.length + hash.length;
  const psLen = keyByteLength - digestInfoLen - 3;
  if (psLen < 8) {
    throw new Error('RSA key size is too small for RS256.');
  }

  const em = new Uint8Array(keyByteLength);
  em[0] = 0x00;
  em[1] = 0x01;
  em.fill(0xff, 2, 2 + psLen);
  em[2 + psLen] = 0x00;
  em.set(SHA256_DER_PREFIX, 3 + psLen);
  em.set(hash, 3 + psLen + SHA256_DER_PREFIX.length);

  const sigInt = modPow(bytesToBigInt(em), d, n);
  const sigBytes = bigIntToBytes(sigInt, keyByteLength);
  return `${signingInput}.${base64UrlEncode(sigBytes)}`;
};
