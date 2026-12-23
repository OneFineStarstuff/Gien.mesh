/**
 * Pure TypeScript RFC 2104 HMAC-SHA256 signer & constant-time verifier
 * for the Webhook Integration interactive test payload builder.
 *
 * Uses FIPS 180-4 SHA-256 so verification works identically across browsers,
 * insecure localhost contexts, Node.js, and Vitest without external dependencies.
 */

export type WebhookTestEventType =
  | 'SYSTEMIC_RISK_THRESHOLD_BREACH'
  | 'AGENT_DRIFT_CONTAINMENT'
  | 'COMPLIANCE_MATRIX_ALERT'
  | 'PQC_LEDGER_ANOMALY';

export interface WebhookTestPayloadConfig {
  eventType: WebhookTestEventType;
  provider: string;
  endpointName: string;
  severity: 'CRITICAL' | 'WARNING';
  riskId: string;
  measuredValue: string;
  thresholdLimit: string;
  summaryMessage: string;
  signingKeyId: string;
  timestampUtc?: string;
}

export interface HmacVerificationResult {
  valid: boolean;
  expectedSignatureHex: string;
  expectedHeader: string;
  providedSignatureHex: string;
  canonicalSignedMessage: string;
  reason: string;
}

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

function rotr(value: number, shift: number): number {
  return (value >>> shift) | (value << (32 - shift));
}

function sha256Bytes(message: Uint8Array): Uint8Array {
  const bitLen = message.length * 8;
  const paddedLen = Math.ceil((message.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(message);
  padded[message.length] = 0x80;

  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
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
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Computes RFC 2104 HMAC-SHA256 hex digest for an arbitrary UTF-8 secret and message.
 */
export function computeHmacSha256Hex(secret: string, message: string): string {
  const encoder = new TextEncoder();
  const blockSize = 64;
  let keyBytes: Uint8Array = encoder.encode(secret);
  if (keyBytes.length > blockSize) {
    keyBytes = sha256Bytes(keyBytes);
  }
  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(keyBytes);

  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = paddedKey[i] ^ 0x5c;
    iKeyPad[i] = paddedKey[i] ^ 0x36;
  }

  const msgBytes = encoder.encode(message);
  const innerInput = new Uint8Array(blockSize + msgBytes.length);
  innerInput.set(iKeyPad, 0);
  innerInput.set(msgBytes, blockSize);
  const innerHash = sha256Bytes(innerInput);

  const outerInput = new Uint8Array(blockSize + innerHash.length);
  outerInput.set(oKeyPad, 0);
  outerInput.set(innerHash, blockSize);
  return bytesToHex(sha256Bytes(outerInput));
}

/**
 * Constant-time hex equality helper to prevent timing-channel differences.
 */
export function timingSafeHexEqual(a: string, b: string): boolean {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  if (left.length !== right.length || left.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < left.length; i++) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeSignatureHeader(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.toLowerCase().startsWith('sha256=')) {
    return trimmed.slice(7).trim().toLowerCase();
  }
  return trimmed.toLowerCase();
}

export function buildCanonicalSignedMessage(timestampUtc: string, rawJsonBody: string): string {
  return `${timestampUtc}.${rawJsonBody}`;
}

export function buildWebhookTestPayload(config: WebhookTestPayloadConfig): Record<string, unknown> {
  const timestampUtc = config.timestampUtc || new Date().toISOString();
  return {
    schema: 'gien.sentinel.webhook.v2',
    eventType: config.eventType,
    timestampUtc,
    target: {
      endpointName: config.endpointName,
      provider: config.provider,
    },
    alert: {
      severity: config.severity,
      riskId: config.riskId.trim() || 'S_sys',
      measuredValue: config.measuredValue.trim() || '0.382',
      thresholdLimit: config.thresholdLimit.trim() || '0.350',
      summary: config.summaryMessage.trim() || 'Synthetic webhook verification alert payload.',
    },
    attestation: {
      signingKeyId: config.signingKeyId,
      signatureScheme: 'HMAC-SHA256',
      mode: 'INTERACTIVE_SANDBOX_VERIFICATION',
    },
  };
}

export function verifyWebhookHmacSignature(params: {
  secret: string;
  timestampUtc: string;
  rawJsonBody: string;
  providedHeaderOrHex: string;
}): HmacVerificationResult {
  const canonicalSignedMessage = buildCanonicalSignedMessage(
    params.timestampUtc.trim(),
    params.rawJsonBody
  );

  if (!params.secret) {
    return {
      valid: false,
      expectedSignatureHex: '',
      expectedHeader: '',
      providedSignatureHex: normalizeSignatureHeader(params.providedHeaderOrHex),
      canonicalSignedMessage,
      reason: 'Enter a test signing secret before verifying the HMAC-SHA256 signature.',
    };
  }

  try {
    JSON.parse(params.rawJsonBody);
  } catch {
    return {
      valid: false,
      expectedSignatureHex: '',
      expectedHeader: '',
      providedSignatureHex: normalizeSignatureHeader(params.providedHeaderOrHex),
      canonicalSignedMessage,
      reason: 'Payload body is not valid JSON. Fix syntax before verification.',
    };
  }

  const expectedSignatureHex = computeHmacSha256Hex(params.secret, canonicalSignedMessage);
  const expectedHeader = `sha256=${expectedSignatureHex}`;
  const providedSignatureHex = normalizeSignatureHeader(params.providedHeaderOrHex);

  if (!providedSignatureHex) {
    return {
      valid: false,
      expectedSignatureHex,
      expectedHeader,
      providedSignatureHex,
      canonicalSignedMessage,
      reason: 'No signature header provided to verify.',
    };
  }

  const valid = timingSafeHexEqual(expectedSignatureHex, providedSignatureHex);
  return {
    valid,
    expectedSignatureHex,
    expectedHeader,
    providedSignatureHex,
    canonicalSignedMessage,
    reason: valid
      ? 'HMAC-SHA256 signature verified (constant-time match against timestamp + exact JSON body).'
      : 'Signature mismatch — payload body, timestamp, or test secret was altered.',
  };
}
