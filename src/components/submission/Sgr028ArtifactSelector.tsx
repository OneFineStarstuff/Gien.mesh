import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  FileCheck2,
  Fingerprint,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { PqcSigningAlgorithm } from '../../utils/cryptoSigner.ts';
import {
  SGR028_MERKLE_CATALOG,
  SGR028_OSCAL_CATALOG,
  SGR028_PROOF_CATALOG,
  Sgr028VerificationResult,
  SignedSgr028FilingJson,
  verifySignedSgr028Filing,
} from '../../utils/sgr028PackageBuilder.ts';

export interface Sgr028ArtifactSelectorProps {
  selectedOscalIds: string[];
  selectedMerkleIds: string[];
  selectedProofIds: string[];
  pqcAlgorithm: PqcSigningAlgorithm;
  onToggleOscal: (id: string) => void;
  onToggleMerkle: (id: string) => void;
  onToggleProof: (id: string) => void;
  onSelectAllCategory: (category: 'OSCAL' | 'MERKLE' | 'PROOF', selectAll: boolean) => void;
  onChangeAlgorithm: (alg: PqcSigningAlgorithm) => void;
  filingPreview: SignedSgr028FilingJson;
  onDownloadSignedFiling: () => void;
  downloadedJson: boolean;
}

export const Sgr028ArtifactSelector: React.FC<Sgr028ArtifactSelectorProps> = ({
  selectedOscalIds,
  selectedMerkleIds,
  selectedProofIds,
  pqcAlgorithm,
  onToggleOscal,
  onToggleMerkle,
  onToggleProof,
  onSelectAllCategory,
  onChangeAlgorithm,
  filingPreview,
  onDownloadSignedFiling,
  downloadedJson,
}) => {
  const [activeBucket, setActiveBucket] = useState<'OSCAL' | 'MERKLE' | 'PROOF'>('OSCAL');
  const [verificationResult, setVerificationResult] = useState<Sgr028VerificationResult | null>(
    null
  );

  const totalSelected = filingPreview.cryptographicSeal.selectedArtifactCount;
  const hasSelection = totalSelected > 0;

  const handleVerifyPreview = () => {
    setVerificationResult(verifySignedSgr028Filing(filingPreview));
  };

  return (
    <section
      data-testid="sgr028-artifact-selector"
      aria-label="SGR-028 Cryptographic Artefact & Proof Selector"
      className="bg-gray-900/95 border border-cyan-500/30 rounded-xl p-5 space-y-4 font-mono text-xs no-print shadow-xl"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Fingerprint size={17} className="text-cyan-400" />
            <h2 className="text-sm lg:text-base font-bold text-white font-sans">
              Interactive SGR-028 Evidence, Merkle &amp; Architectural Proof Selector
            </h2>
            <span
              data-testid="sgr028-selected-total"
              className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold tabular-nums"
            >
              {totalSelected} Artefacts Sealed
            </span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">
            Select OSCAL 1.1.2 assessment results, Merkle-anchored WORM blocks, and zkML / TLA+ / RTEE architectural proofs to assemble a signed single-file SGR-028 JSON filing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="sgr028-pqc-alg-select" className="text-[11px] text-gray-400">
            PQC Seal:
          </label>
          <select
            id="sgr028-pqc-alg-select"
            data-testid="sgr028-algorithm-select"
            value={pqcAlgorithm}
            onChange={(e) => {
              setVerificationResult(null);
              onChangeAlgorithm(e.target.value as PqcSigningAlgorithm);
            }}
            className="bg-black border border-gray-700 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="ML-DSA-65">ML-DSA-65 (NIST FIPS 204)</option>
            <option value="ML-DSA-87">ML-DSA-87 (FIPS 204 Cat-5)</option>
            <option value="SLH-DSA-SHA2-128s">SLH-DSA-SHA2-128s (FIPS 205)</option>
          </select>

          <button
            type="button"
            data-testid="sgr028-verify-btn"
            onClick={handleVerifyPreview}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-indigo-300 border border-indigo-500/40 font-bold transition-colors"
          >
            <ShieldCheck size={14} />
            <span>Verify Seal</span>
          </button>

          <button
            type="button"
            data-testid="sgr028-export-json-btn"
            disabled={!hasSelection}
            onClick={onDownloadSignedFiling}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold transition-all ${
              hasSelection
                ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-600/20'
                : 'bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed'
            }`}
          >
            <Download size={14} />
            <span>{downloadedJson ? 'SGR-028 JSON Exported ✓' : 'Export Signed SGR-028 JSON'}</span>
          </button>
        </div>
      </div>

      {/* Category Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="SGR-028 artefact categories"
          className="flex flex-wrap items-center gap-1.5 bg-black/60 p-1 rounded-xl border border-gray-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeBucket === 'OSCAL'}
            data-testid="sgr028-tab-oscal"
            onClick={() => setActiveBucket('OSCAL')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-colors ${
              activeBucket === 'OSCAL'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <FileCheck2 size={13} />
            <span>OSCAL 1.1.2 Results ({selectedOscalIds.length}/{SGR028_OSCAL_CATALOG.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeBucket === 'MERKLE'}
            data-testid="sgr028-tab-merkle"
            onClick={() => setActiveBucket('MERKLE')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-colors ${
              activeBucket === 'MERKLE'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Lock size={13} />
            <span>Merkle Artefacts ({selectedMerkleIds.length}/{SGR028_MERKLE_CATALOG.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeBucket === 'PROOF'}
            data-testid="sgr028-tab-proof"
            onClick={() => setActiveBucket('PROOF')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-colors ${
              activeBucket === 'PROOF'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Cpu size={13} />
            <span>Architectural Proofs ({selectedProofIds.length}/{SGR028_PROOF_CATALOG.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => {
              setVerificationResult(null);
              onSelectAllCategory(activeBucket, true);
            }}
            className="px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-cyan-300 border border-gray-700"
          >
            Select All in Category
          </button>
          <button
            type="button"
            onClick={() => {
              setVerificationResult(null);
              onSelectAllCategory(activeBucket, false);
            }}
            className="px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700"
          >
            Clear Category
          </button>
        </div>
      </div>

      {/* Category Checkboxes */}
      {activeBucket === 'OSCAL' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
          {SGR028_OSCAL_CATALOG.map((item) => {
            const checked = selectedOscalIds.includes(item.id);
            return (
              <label
                key={item.id}
                className={`p-3 rounded-lg border cursor-pointer flex items-start gap-2.5 transition-colors ${
                  checked
                    ? 'bg-indigo-950/25 border-indigo-500/50 text-white'
                    : 'bg-black/40 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  data-testid={`sgr028-checkbox-${item.id}`}
                  onChange={() => {
                    setVerificationResult(null);
                    onToggleOscal(item.id);
                  }}
                  className="mt-0.5 rounded accent-cyan-500"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-indigo-300 truncate">{item.controlId}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        item.severity === 'CRITICAL'
                          ? 'bg-red-500/15 text-red-300'
                          : item.severity === 'MAJOR'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {item.severity}
                    </span>
                  </div>
                  <div className="font-sans text-xs font-medium text-gray-200 truncate">
                    {item.title}
                  </div>
                  <div className="text-[10px] text-gray-500 truncate">{item.framework}</div>
                </div>
              </label>
            );
          })}
        </div>
      )}

      {activeBucket === 'MERKLE' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
          {SGR028_MERKLE_CATALOG.map((item) => {
            const checked = selectedMerkleIds.includes(item.id);
            return (
              <label
                key={item.id}
                className={`p-3 rounded-lg border cursor-pointer flex items-start gap-2.5 transition-colors ${
                  checked
                    ? 'bg-cyan-950/20 border-cyan-500/50 text-white'
                    : 'bg-black/40 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  data-testid={`sgr028-checkbox-${item.id}`}
                  onChange={() => {
                    setVerificationResult(null);
                    onToggleMerkle(item.id);
                  }}
                  className="mt-0.5 rounded accent-cyan-500"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-cyan-300">
                      #{item.blockHeight} • {item.id}
                    </span>
                    <span className="text-[10px] text-emerald-400">{item.operationType}</span>
                  </div>
                  <div className="font-sans text-xs font-medium text-gray-200 truncate">
                    {item.title}
                  </div>
                  <div className="text-[10px] text-gray-500 truncate">
                    Leaf: {item.merkleLeafHash.slice(0, 26)}...
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      )}

      {activeBucket === 'PROOF' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
          {SGR028_PROOF_CATALOG.map((item) => {
            const checked = selectedProofIds.includes(item.id);
            return (
              <label
                key={item.id}
                className={`p-3 rounded-lg border cursor-pointer flex items-start gap-2.5 transition-colors ${
                  checked
                    ? 'bg-emerald-950/20 border-emerald-500/50 text-white'
                    : 'bg-black/40 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  data-testid={`sgr028-checkbox-${item.id}`}
                  onChange={() => {
                    setVerificationResult(null);
                    onToggleProof(item.id);
                  }}
                  className="mt-0.5 rounded accent-cyan-500"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-300">{item.id}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-300">
                      {item.system}
                    </span>
                  </div>
                  <div className="font-sans text-xs font-medium text-gray-200 truncate">
                    {item.title}
                  </div>
                  <div className="text-[10px] text-gray-500 truncate">
                    Commit: {item.commitmentHash.slice(0, 26)}...
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      )}

      {/* Live SGR-028 Cryptographic Seal Telemetry */}
      {!hasSelection ? (
        <div
          role="alert"
          data-testid="sgr028-empty-warning"
          className="p-3 rounded-lg bg-red-950/35 border border-red-500/40 text-red-200 flex items-center gap-2"
        >
          <ShieldAlert size={15} className="text-red-400 shrink-0" />
          <span>
            Select at least one OSCAL assessment result, Merkle-anchored artefact, or architectural proof before exporting an SGR-028 filing.
          </span>
        </div>
      ) : (
        <div className="p-3 rounded-lg bg-black/75 border border-gray-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
          <div className="min-w-0">
            <div className="text-gray-500">Recomputed Merkle Root (SHA3)</div>
            <div
              data-testid="sgr028-live-merkle-root"
              className="text-emerald-400 font-bold truncate"
              title={filingPreview.cryptographicSeal.merkleRootSha3}
            >
              {filingPreview.cryptographicSeal.merkleRootSha3}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-gray-500">Payload Digest (SHA3)</div>
            <div
              data-testid="sgr028-live-payload-digest"
              className="text-cyan-300 font-bold truncate"
              title={filingPreview.cryptographicSeal.payloadDigestSha3}
            >
              {filingPreview.cryptographicSeal.payloadDigestSha3}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-gray-500">{pqcAlgorithm} Filing Signature</div>
            <div
              data-testid="sgr028-live-pqc-signature"
              className="text-indigo-300 font-bold truncate"
              title={filingPreview.cryptographicSeal.pqcSignature}
            >
              {filingPreview.cryptographicSeal.pqcSignature}
            </div>
          </div>
        </div>
      )}

      {verificationResult && (
        <div
          role="status"
          data-testid="sgr028-verification-result"
          className={`p-3 rounded-lg border flex items-center gap-2 text-[11px] ${
            verificationResult.valid
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/30 border-red-500/40 text-red-200'
          }`}
        >
          {verificationResult.valid ? (
            <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
          ) : (
            <ShieldAlert size={15} className="text-red-400 shrink-0" />
          )}
          <span>
            <strong>{verificationResult.status}:</strong> {verificationResult.reason}
          </span>
        </div>
      )}
    </section>
  );
};
