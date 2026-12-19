import React, { useMemo, useState } from 'react';
import {
  FileCode2,
  ShieldCheck,
  Download,
  CheckCircle2,
  Lock,
  Copy,
  Check,
} from 'lucide-react';
import { ControlDomain, RiskIndexItem, Role } from '../../types/index.ts';
import { PqcSigningAlgorithm } from '../../utils/cryptoSigner.ts';
import { Oscal123RegoScanReport } from '../../utils/oscal123RegoScanner.ts';
import {
  buildOscal123CryptographicDossier,
  downloadOscal123Dossier,
} from '../../utils/oscal123DossierExporter.ts';

interface Oscal123AutomatedExporterProps {
  filingRef: string;
  evaluationWindow: string;
  phase: string;
  role: Role;
  signerName: string;
  institutionCode?: string;
  defaultAlgorithm: PqcSigningAlgorithm;
  riskIndices: RiskIndexItem[];
  controlDomains: ControlDomain[];
  oscal123Report: Oscal123RegoScanReport;
  onExported?: (filename: string, pqcAlgorithm: PqcSigningAlgorithm, digest: string) => void;
}

export const Oscal123AutomatedExporter: React.FC<Oscal123AutomatedExporterProps> = ({
  filingRef,
  evaluationWindow,
  phase,
  role,
  signerName,
  institutionCode,
  defaultAlgorithm,
  riskIndices,
  controlDomains,
  oscal123Report,
  onExported,
}) => {
  const [signingAlg, setSigningAlg] = useState<PqcSigningAlgorithm>(defaultAlgorithm);
  const [includeSspAttestation, setIncludeSspAttestation] = useState(true);
  const [includeRegoPolicyProof, setIncludeRegoPolicyProof] = useState(true);
  const [lastDownloadedFile, setLastDownloadedFile] = useState<string | null>(null);
  const [copiedDigest, setCopiedDigest] = useState(false);

  const liveDossier = useMemo(
    () =>
      buildOscal123CryptographicDossier({
        filingRef,
        evaluationWindow,
        phase,
        role,
        signerName,
        institutionCode,
        pqcAlgorithm: signingAlg,
        includeSspAttestation,
        includeRegoPolicyProof,
        riskIndices,
        controlDomains,
        oscal123Report,
      }),
    [
      filingRef,
      evaluationWindow,
      phase,
      role,
      signerName,
      institutionCode,
      signingAlg,
      includeSspAttestation,
      includeRegoPolicyProof,
      riskIndices,
      controlDomains,
      oscal123Report,
    ]
  );

  const handleInstantExport = () => {
    const filename = downloadOscal123Dossier(liveDossier);
    setLastDownloadedFile(filename);
    onExported?.(filename, signingAlg, liveDossier.sha3Digest);
  };

  const handleCopyDigest = () => {
    navigator.clipboard?.writeText(
      `${liveDossier.pqcSignature}\nSHA3-512: ${liveDossier.sha3Digest}`
    );
    setCopiedDigest(true);
    window.setTimeout(() => setCopiedDigest(false), 2000);
  };

  return (
    <div
      data-testid="oscal123-automated-exporter"
      className="p-5 bg-gray-900 border border-cyan-500/35 rounded-xl space-y-4 no-print font-mono text-xs shadow-lg"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <FileCode2 size={17} className="text-cyan-400" />
            <h3 className="text-sm font-bold text-white font-sans">
              OSCAL 1.2.3 Automated Cryptographic Dossier Exporter
            </h3>
            <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 text-[10px] font-bold">
              NIST OSCAL v1.2.3 + PQC
            </span>
          </div>
          <p className="text-[11px] text-gray-400 font-sans mt-1">
            Instantly compiles NIST OSCAL 1.2.3 Assessment Results, optional System Security Plan attestation, and OPA-Rego policy proofs into a SHA3-512 / FIPS 204–205 sealed download.
          </p>
        </div>

        <button
          type="button"
          data-testid="oscal123-instant-export-btn"
          onClick={handleInstantExport}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition-colors shadow-md shadow-cyan-600/20 shrink-0"
        >
          <Download size={14} />
          <span>Export OSCAL 1.2.3 Dossier</span>
        </button>
      </div>

      {/* Export Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3 rounded-lg bg-gray-950 border border-gray-800 space-y-1.5">
          <label htmlFor="oscal123-pqc-alg" className="text-[10px] text-gray-400 uppercase block">
            PQC Signature Primitive
          </label>
          <select
            id="oscal123-pqc-alg"
            data-testid="oscal123-pqc-select"
            value={signingAlg}
            onChange={e => setSigningAlg(e.target.value as PqcSigningAlgorithm)}
            className="w-full bg-black border border-gray-700 rounded px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="ML-DSA-65">ML-DSA-65 (NIST FIPS 204)</option>
            <option value="ML-DSA-87">ML-DSA-87 (NIST FIPS 204 High)</option>
            <option value="SLH-DSA-SHA2-128s">SLH-DSA-SHA2-128s (NIST FIPS 205)</option>
          </select>
        </div>

        <label className="p-3 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <span className="text-white font-bold block">Include SSP Attestation</span>
            <span className="text-[10px] text-gray-400">RTEE &amp; boundary metadata</span>
          </div>
          <input
            type="checkbox"
            checked={includeSspAttestation}
            onChange={e => setIncludeSspAttestation(e.target.checked)}
            className="accent-cyan-500 h-4 w-4"
          />
        </label>

        <label className="p-3 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between gap-2 cursor-pointer">
          <div>
            <span className="text-white font-bold block">Include OPA-Rego Proof</span>
            <span className="text-[10px] text-gray-400">Policy evaluation digest</span>
          </div>
          <input
            type="checkbox"
            checked={includeRegoPolicyProof}
            onChange={e => setIncludeRegoPolicyProof(e.target.checked)}
            className="accent-cyan-500 h-4 w-4"
          />
        </label>
      </div>

      {/* Live Cryptographic Envelope Preview */}
      <div className="p-3.5 rounded-lg bg-gray-950 border border-gray-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <Lock size={13} />
            <span>Cryptographic Envelope Ready ({liveDossier.controlCount} Controls · {liveDossier.compliantRatePct}% Compliant)</span>
          </div>
          <button
            type="button"
            onClick={handleCopyDigest}
            className="flex items-center gap-1 px-2 py-1 rounded bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-700 text-[10px]"
          >
            {copiedDigest ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
            <span>{copiedDigest ? 'Signature Copied' : 'Copy Seal'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
          <div className="truncate text-gray-400">
            SHA3-512 Digest:{' '}
            <span className="text-cyan-300">{liveDossier.sha3Digest.slice(0, 34)}...</span>
          </div>
          <div className="truncate text-gray-400">
            PQC Seal:{' '}
            <span className="text-indigo-300">{liveDossier.pqcSignature.slice(0, 38)}...</span>
          </div>
        </div>
      </div>

      {lastDownloadedFile && (
        <div
          data-testid="oscal123-export-status"
          role="status"
          className="p-3 rounded-lg bg-emerald-950/35 border border-emerald-500/40 text-emerald-200 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
            <span>
              OSCAL 1.2.3 cryptographic dossier exported: <strong>{lastDownloadedFile}</strong>
            </span>
          </div>
          <span className="text-[10px] text-emerald-300 flex items-center gap-1 shrink-0">
            <ShieldCheck size={12} /> {signingAlg} Sealed
          </span>
        </div>
      )}
    </div>
  );
};
