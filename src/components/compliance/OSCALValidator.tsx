import React, { useState } from 'react';
import {
  validateOscalDocument,
  formatOscalValidationJson,
  OscalValidationSummary,
} from '../../utils/oscalValidatorEngine.ts';
import {
  FileCode,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Download,
  RefreshCw,
  Lock,
  Layers,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

export type { OscalValidationSummary };

export const OSCALValidator: React.FC = () => {
  const [dragOver, setDragOver] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [summary, setSummary] = useState<OscalValidationSummary | null>(null);
  const [expandedFindings, setExpandedFindings] = useState(true);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [rawInput, setRawInput] = useState('');

  const sampleOscalJson = {
    $schema:
      'https://raw.githubusercontent.com/usnistgov/OSCAL/v1.1.2/json/schema/oscal_assessment_results_schema.json',
    'assessment-results': {
      uuid: '5bbede71-7180-45de-b925-01fafceccb6d',
      metadata: {
        title: 'GIEN Planetary Mesh OSCAL 1.1.2 Assessment Results',
        'last-modified': new Date().toISOString(),
        version: '2026.10-rev4',
        'oscal-version': '1.1.2',
        'pqc-signature': 'ML-DSA-65 (NIST FIPS 204)',
      },
      'import-ap': { href: '#catalog-sgr-028' },
      results: [
        { 'control-id': 'CD-01', title: 'Planetary Invariant Core', status: 'satisfied' },
        { 'control-id': 'CD-02', title: 'Autonomous Agent Safeguards', status: 'satisfied' },
        { 'control-id': 'CD-03', title: 'Hardware Attestation Fabric', status: 'satisfied' },
        { 'control-id': 'CD-04', title: 'Post-Quantum Audit WORM', status: 'satisfied' },
        { 'control-id': 'CD-05', title: 'zkML Algorithmic Fairness', status: 'partial' },
        { 'control-id': 'CD-06', title: 'High-Assurance RAG Governance', status: 'satisfied' },
      ],
    },
  };

  const sampleCertifiedSspJson = {
    $schema:
      'https://raw.githubusercontent.com/usnistgov/OSCAL/v1.1.2/json/schema/oscal_ssp_schema.json',
    'system-security-plan': {
      uuid: '99b24ac1-4321-4def-a123-5bbede710001',
      metadata: {
        title: 'GIEN Omni-Sentinel System Security Plan (SSP)',
        'last-modified': new Date().toISOString(),
        version: '2.4.0',
        'oscal-version': '1.1.2',
        'pqc-signature': 'ML-DSA-65 (NIST FIPS 204)',
      },
      'system-characteristics': {
        'system-name': 'GIEN Omni-Sentinel Governance Mesh',
        'security-sensitivity-level': 'high',
      },
      'control-implementation': {
        description: 'OSCAL 1.1.2 baseline implementation for CD-01 through CD-04.',
        'implemented-requirements': [
          { 'control-id': 'CD-01', description: 'Constitutional Invariant Enforcement', status: 'implemented' },
          { 'control-id': 'CD-02', description: 'AI Model Governance & Drift Containment', status: 'implemented' },
          { 'control-id': 'CD-03', description: 'Cryptographic Integrity & PQC Ledger', status: 'implemented' },
          { 'control-id': 'CD-04', description: 'Zero-Trust Enclave Attestation', status: 'implemented' },
        ],
      },
    },
  };

  const sampleInvalidSspJson = {
    'system-security-plan': {
      uuid: 'bad',
      metadata: {
        title: 'Unverified Legacy SSP Draft',
        'oscal-version': '1.0.0',
      },
      'control-implementation': {
        'implemented-requirements': [
          { 'control-id': 'CD-01', description: 'Constitutional Invariant Enforcement', status: 'implemented' },
          { 'control-id': 'CD-04', description: 'Zero-Trust Enclave Attestation', status: 'not-satisfied' },
        ],
      },
    },
  };

  const processFileContent = (content: string, fileName: string) => {
    setIsValidating(true);
    const validationResult = validateOscalDocument(content, fileName);
    setSummary(validationResult);
    setIsValidating(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const text = event.target?.result as string;
      processFileContent(text, file.name);
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    processFileContent(
      JSON.stringify(sampleOscalJson, null, 2),
      'sample-oscal-assessment-results.json'
    );
  };

  const handleLoadSspSample = () => {
    processFileContent(
      JSON.stringify(sampleCertifiedSspJson, null, 2),
      'sample-oscal-certified-ssp.json'
    );
  };

  const handleLoadInvalidSample = () => {
    processFileContent(
      JSON.stringify(sampleInvalidSspJson, null, 2),
      'unverified-legacy-ssp.json'
    );
  };

  const handleDownloadSummary = () => {
    if (!summary) return;
    const formattedJson = formatOscalValidationJson(summary);
    const blob = new Blob([formattedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OSCAL-Validation-Summary-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const sspValid = summary?.sspValidation.status === 'VALID';

  return (
    <div
      data-testid="oscal-validator-dashboard"
      className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-5 font-sans shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <FileCode size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2 flex-wrap">
              <span>OSCAL 1.1.2 Document Validator</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                NIST AI RMF SCHEMAS
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Validate OSCAL 1.1.2 assessment-results &amp; System Security Plans (SSP), compute evidence Merkle root hashes, and verify Δ_OSCAL.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadSample}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-indigo-300 border border-indigo-500/30 text-xs font-mono transition-all"
          >
            <RefreshCw size={13} className={isValidating ? 'animate-spin' : ''} />
            <span>Load Certified Sample</span>
          </button>

          <button
            type="button"
            data-testid="oscal-load-ssp-sample"
            onClick={handleLoadSspSample}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-300 border border-emerald-500/30 text-xs font-mono transition-all"
          >
            <ShieldCheck size={13} />
            <span>Validate Certified SSP</span>
          </button>

          <button
            type="button"
            data-testid="oscal-load-invalid-sample"
            onClick={handleLoadInvalidSample}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/15 hover:bg-red-600/25 text-red-300 border border-red-500/30 text-xs font-mono transition-all"
          >
            <ShieldAlert size={13} />
            <span>Test Invalid SSP</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPasteBox(!showPasteBox)}
            className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-700 text-xs font-mono"
          >
            {showPasteBox ? 'Hide JSON Input' : 'Paste Payload'}
          </button>
        </div>
      </div>

      {/* Optional Raw JSON/XML Paste Panel */}
      {showPasteBox && (
        <div className="p-4 rounded-xl bg-gray-900/70 border border-gray-800 space-y-2 font-mono text-xs">
          <label htmlFor="oscal-paste-input" className="text-gray-300 font-semibold block">
            Paste OSCAL 1.1.2 JSON or XML (assessment-results or system-security-plan)
          </label>
          <textarea
            id="oscal-paste-input"
            value={rawInput}
            onChange={e => setRawInput(e.target.value)}
            rows={5}
            placeholder='{"assessment-results": { "uuid": "...", "metadata": { "oscal-version": "1.1.2" }, "results": [...] }}'
            className="w-full bg-black border border-gray-700 rounded-lg p-2.5 text-gray-200 focus:outline-none focus:border-indigo-500"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => processFileContent(rawInput, 'pasted-oscal-payload.json')}
              disabled={!rawInput.trim() || isValidating}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 text-white font-bold"
            >
              Run Validation Engine
            </button>
          </div>
        </div>
      )}

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={e => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = evt => processFileContent(evt.target?.result as string, file.name);
            reader.readAsText(file);
          }
        }}
        className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
          dragOver
            ? 'border-indigo-500 bg-indigo-950/20'
            : 'border-gray-800 hover:border-gray-700 bg-gray-900/40'
        }`}
      >
        <input
          type="file"
          id="oscal-file-input"
          accept=".json,.xml"
          onChange={handleFileUpload}
          className="hidden"
        />
        <label htmlFor="oscal-file-input" className="cursor-pointer block space-y-2">
          <Upload size={28} className="mx-auto text-indigo-400 opacity-80" />
          <div className="text-xs font-mono text-gray-200">
            <span className="font-bold text-indigo-400 underline">Click to upload</span> or drag and drop OSCAL file
          </div>
          <p className="text-[11px] font-mono text-gray-500">
            Supports OSCAL 1.1.2 JSON/XML (System Security Plans, Assessment Results, Component Definitions)
          </p>
        </label>
      </div>

      {/* Validation Result Dashboard */}
      {summary && (
        <div className="space-y-4 pt-2 animate-in fade-in duration-300">
          {/* Prominent Green / Red SSP Validation Banner */}
          <div
            data-testid="oscal-ssp-status"
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              sspValid
                ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/30 border-red-500/45 text-red-200'
            }`}
          >
            <div className="flex items-start gap-3">
              {sspValid ? (
                <CheckCircle2 size={22} className="text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle size={22} className="text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap font-mono">
                  <span className="text-sm font-bold">
                    SSP VALIDATION STATUS: {sspValid ? 'PASS (GREEN)' : 'FAIL (RED)'}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                      sspValid
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-red-500/20 text-red-300 border-red-500/40'
                    }`}
                  >
                    {summary.documentType} • {summary.sspValidation.checksPassed}/{summary.sspValidation.checksTotal} CHECKS PASSED
                  </span>
                </div>
                <p className="text-xs font-sans opacity-90">
                  System: <strong>{summary.sspValidation.systemName}</strong> ({summary.fileName})
                </p>
                {summary.errors.length > 0 && (
                  <ul className="text-[11px] font-mono text-red-300 list-disc list-inside pt-1">
                    {summary.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1 text-[11px] font-mono shrink-0">
              {summary.sspValidation.checks.map(chk => (
                <div key={chk.id} className="flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      chk.passed ? 'bg-emerald-400' : 'bg-red-400'
                    }`}
                  />
                  <span className={chk.passed ? 'text-emerald-300' : 'text-red-300'}>
                    {chk.checkName}: {chk.passed ? 'PASS' : 'FAIL'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Score Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
            <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-[10px] text-gray-400 uppercase">Schema Integrity</span>
              <div
                className={`text-base font-bold flex items-center gap-1.5 ${
                  summary.schemaValid ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {summary.schemaValid ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                <span>{summary.schemaValid ? 'VALIDATED' : 'INVALID'}</span>
              </div>
              <span className="text-[10px] text-gray-500 font-sans">
                OSCAL v{summary.oscalVersion} ({summary.fileFormat})
              </span>
            </div>

            <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-[10px] text-gray-400 uppercase">Controls Analyzed</span>
              <div className="text-base font-bold text-white">
                {summary.compliantControlsCount} / {summary.totalControlsAnalyzed}
              </div>
              <span className="text-[10px] text-emerald-400 font-sans">
                {summary.totalControlsAnalyzed > 0
                  ? `${Math.round((summary.compliantControlsCount / summary.totalControlsAnalyzed) * 100)}% Compliance Rate`
                  : '0 Controls'}
              </span>
            </div>

            <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-[10px] text-gray-400 uppercase">Discrepancy (Δ_OSCAL)</span>
              <div
                className={`text-base font-bold ${
                  summary.deltaOscal > 0.1 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {summary.deltaOscal.toFixed(3)}
              </div>
              <span className="text-[10px] text-gray-500 font-sans">Ceiling: &lt; 0.150 statutory</span>
            </div>

            <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-[10px] text-gray-400 uppercase">PQC Signature</span>
              <div className="text-base font-bold text-indigo-400 truncate">
                {summary.pqcSignatureStatus === 'VERIFIED_ML_DSA_65' ? 'ML-DSA-65' : summary.pqcSignatureStatus}
              </div>
              <span
                className={`text-[10px] font-sans ${
                  summary.pqcSignatureStatus === 'VERIFIED_ML_DSA_65'
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {summary.pqcSignatureStatus === 'VERIFIED_ML_DSA_65'
                  ? 'NIST FIPS 204 Valid'
                  : 'Unattested / Legacy'}
              </span>
            </div>
          </div>

          {/* Evidence Bundle Merkle Root Hash & JSON Export */}
          <div className="p-3.5 bg-gray-900/70 border border-gray-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 font-mono text-xs">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <Lock size={14} className="text-indigo-400 shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0">
                <span className="text-gray-400 block sm:inline sm:mr-2">
                  Evidence Bundle Merkle Root Hash:
                </span>
                <code
                  data-testid="oscal-evidence-merkle-root"
                  className="text-emerald-400 text-[11px] break-all"
                >
                  {summary.merkleRootHash}
                </code>
              </div>
            </div>
            <button
              type="button"
              data-testid="oscal-export-json-btn"
              onClick={handleDownloadSummary}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors shrink-0 self-start md:self-auto"
            >
              <Download size={13} />
              <span>Export Validation JSON</span>
            </button>
          </div>

          {/* Control Findings List */}
          <div className="border border-gray-800 rounded-xl overflow-hidden font-mono text-xs">
            <button
              type="button"
              onClick={() => setExpandedFindings(!expandedFindings)}
              className="w-full p-3 bg-gray-900/90 flex items-center justify-between text-gray-300 font-bold hover:bg-gray-850 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Layers size={14} className="text-indigo-400" />
                <span>Validated Statutory Control Findings ({summary.findings.length})</span>
              </div>
              {expandedFindings ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>

            {expandedFindings && (
              <div className="p-3 space-y-2 bg-black/40 divide-y divide-gray-800/60">
                {summary.findings.map(finding => (
                  <div
                    key={finding.id}
                    className="pt-2 first:pt-0 flex flex-col md:flex-row md:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                            finding.status === 'PASS'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : finding.status === 'FAIL'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {finding.status}
                        </span>
                        <span className="font-bold text-white">{finding.controlId}</span>
                        <span className="text-gray-600">•</span>
                        <span className="text-gray-400">{finding.statutoryRef}</span>
                      </div>
                      <p className="text-gray-300 font-sans text-xs">{finding.message}</p>
                    </div>
                    <span className="text-[10px] text-gray-500 shrink-0 font-mono">
                      Leaf: {finding.evidenceLeafHash.slice(0, 14)}...
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
