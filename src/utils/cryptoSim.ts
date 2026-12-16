/**
 * Pure logic utility for cryptographic mock signatures, Merkle root simulations,
 * and compliance risk aggregations in the GIEN Governance mesh.
 */

export function computeSimulatedMerkleRoot(hashes: string[]): string {
  if (hashes.length === 0) {
    return '0x0000000000000000000000000000000000000000000000000000000000000000';
  }
  let currentLayer = hashes.map(h => h.startsWith('0x') ? h.slice(2) : h);
  
  while (currentLayer.length > 1) {
    const nextLayer: string[] = [];
    for (let i = 0; i < currentLayer.length; i += 2) {
      const left = currentLayer[i];
      const right = i + 1 < currentLayer.length ? currentLayer[i + 1] : left;
      // deterministic pseudo-hash combination
      let combined = 0;
      for (let j = 0; j < Math.min(left.length, right.length); j++) {
        combined = ((combined << 5) - combined + left.charCodeAt(j) + right.charCodeAt(j)) >>> 0;
      }
      const hex = combined.toString(16).padStart(8, '0');
      nextLayer.push(hex.repeat(8).slice(0, 64));
    }
    currentLayer = nextLayer;
  }
  return '0x' + currentLayer[0].padStart(64, '0').slice(0, 64);
}

export function calculateComplianceScore(compliant: number, partial: number, total: number): number {
  if (total <= 0) return 100;
  // Compliant = 1.0, Partial = 0.5
  const weighted = compliant * 1.0 + partial * 0.5;
  return Math.round((weighted / total) * 100);
}

export function evaluateSystemicRiskThreshold(
  sSys: number, 
  gSri: number, 
  pDoomKernel: number
): { isAlert: boolean; level: 'NOMINAL' | 'ELEVATED' | 'CRITICAL' } {
  if (pDoomKernel >= 0.0001 || sSys >= 0.50 || gSri >= 0.60) {
    return { isAlert: true, level: 'CRITICAL' };
  }
  if (sSys >= 0.35 || gSri >= 0.40 || pDoomKernel >= 0.00005) {
    return { isAlert: true, level: 'ELEVATED' };
  }
  return { isAlert: false, level: 'NOMINAL' };
}

export function formatPqcSignature(sigHex: string, truncateLength = 16): string {
  if (!sigHex) return 'SIG-NIL';
  if (sigHex.length <= truncateLength * 2 + 3) return sigHex;
  return `${sigHex.slice(0, truncateLength)}...${sigHex.slice(-truncateLength)}`;
}

export function runOscalValidation(oscalDoc: { metadata?: { title?: string }; controls?: unknown[] }): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (!oscalDoc.metadata || !oscalDoc.metadata.title) {
    errors.push('Missing required OSCAL metadata.title');
  }
  if (!oscalDoc.controls || !Array.isArray(oscalDoc.controls) || oscalDoc.controls.length === 0) {
    errors.push('OSCAL controls array must be populated with at least one control');
  }
  return {
    isValid: errors.length === 0,
    errors,
  };
}
