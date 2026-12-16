import React, { useState, useMemo } from 'react';
import { FileJson, FileText, Copy, Check, Download } from 'lucide-react';
import { ControlDomain, RiskIndexItem, Role } from '../../types/index.ts';
import { PqcSigningAlgorithm } from '../../utils/cryptoSigner.ts';
import {
  RegulatoryExportFormat,
  buildRegulatoryJsonLd,
  buildPdfReadyStructuredExport,
  downloadJsonLdFile,
  exportRegulatoryStructuredPdf,
} from '../../utils/regulatoryFormatExporter.ts';

export interface RegulatoryFormatExporterProps {
  filingRef: string;
  packageType: string;
  targetAudience: string;
  evaluationWindow: string;
  phase: string;
  role: Role;
  signerName: string;
  institutionCode?: string;
  pqcAlgorithm: PqcSigningAlgorithm;
  riskIndices: RiskIndexItem[];
  controlDomains: ControlDomain[];
  selectedDocumentIds: string[];
  includedSections: Record<string, boolean>;
  onExportSuccess?: (title: string, format: 'JSON' | 'PDF', filename: string) => void;
}

export const RegulatoryFormatExporter: React.FC<RegulatoryFormatExporterProps> = ({
  filingRef,
  packageType,
  targetAudience,
  evaluationWindow,
  phase,
  role,
  signerName,
  institutionCode,
  pqcAlgorithm,
  riskIndices,
  controlDomains,
  selectedDocumentIds,
  includedSections,
  onExportSuccess,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<RegulatoryExportFormat>('JSON_LD');
  const [copied, setCopied] = useState(false);
  const [actionStatus, setActionStatus] = useState<string | null>(null);

  const dossierInput = useMemo(
    () => ({
      filingRef,
      packageType,
      targetAudience,
      evaluationWindow,
      phase,
      role,
      signerName,
      institutionCode,
      pqcAlgorithm,
      riskIndices,
      controlDomains,
      selectedDocumentIds,
      includedSections,
    }),
    [
      filingRef,
      packageType,
      targetAudience,
      evaluationWindow,
      phase,
      role,
      signerName,
      institutionCode,
      pqcAlgorithm,
      riskIndices,
      controlDomains,
      selectedDocumentIds,
      includedSections,
    ]
  );

  const jsonLdExport = useMemo(() => buildRegulatoryJsonLd(dossierInput), [dossierInput]);
  const pdfReadyExport = useMemo(() => buildPdfReadyStructuredExport(dossierInput), [dossierInput]);

  const activePreviewText =
    selectedFormat === 'JSON_LD' ? jsonLdExport.jsonLdString : pdfReadyExport.structuredXmlPreview;

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(activePreviewText).catch(() => {
        // Fallback when Clipboard API permission is restricted in sandboxed contexts
      });
    }
    setCopied(true);
    setActionStatus(
      selectedFormat === 'JSON_LD'
        ? 'JSON-LD regulatory payload copied to clipboard.'
        : 'PDF-ready <title>/<abstract>/<content> structure copied to clipboard.'
    );
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = () => {
    if (selectedFormat === 'JSON_LD') {
      const filename = downloadJsonLdFile(jsonLdExport);
      setActionStatus(`Downloaded JSON-LD dossier (${filename}).`);
      onExportSuccess?.('JSON-LD Regulatory Dossier', 'JSON', filename);
    } else {
      const filename = exportRegulatoryStructuredPdf(pdfReadyExport);
      setActionStatus(`Exported PDF-ready structured dossier (${filename}).`);
      onExportSuccess?.('PDF-Ready Structured Dossier', 'PDF', filename);
    }
  };

  return (
    <div
      data-testid="regulatory-format-exporter"
      className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4 no-print"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-gray-800">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileJson size={16} className="text-cyan-400 shrink-0" aria-hidden="true" />
            <span>Export to Regulatory Format</span>
          </h3>
          <p className="text-xs text-gray-400 font-sans mt-0.5">
            Converts live GIEN dossier state into standardized JSON-LD or PDF-ready output using the required &lt;title&gt;, &lt;abstract&gt;, and &lt;content&gt; schema.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Regulatory Export Format"
            className="flex items-center bg-gray-900 border border-gray-800 rounded-lg p-0.5 text-xs font-mono"
          >
            <button
              type="button"
              data-testid="export-format-jsonld-btn"
              onClick={() => setSelectedFormat('JSON_LD')}
              aria-pressed={selectedFormat === 'JSON_LD'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedFormat === 'JSON_LD'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileJson size={13} aria-hidden="true" />
              <span>JSON-LD</span>
            </button>

            <button
              type="button"
              data-testid="export-format-pdfready-btn"
              onClick={() => setSelectedFormat('PDF_READY')}
              aria-pressed={selectedFormat === 'PDF_READY'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedFormat === 'PDF_READY'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileText size={13} aria-hidden="true" />
              <span>PDF-Ready</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="regulatory-export-copy-btn"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-700 text-xs font-mono transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check size={13} className="text-emerald-400" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            <span>{copied ? 'Copied' : 'Copy Schema'}</span>
          </button>

          <button
            type="button"
            data-testid="regulatory-export-download-btn"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Download size={13} aria-hidden="true" />
            <span>
              {selectedFormat === 'JSON_LD' ? 'Download .jsonld' : 'Export PDF-Ready'}
            </span>
          </button>
        </div>
      </div>

      {/* Status feedback */}
      {actionStatus && (
        <div
          role="status"
          data-testid="regulatory-export-status"
          className="px-3 py-2 rounded-lg bg-emerald-950/35 border border-emerald-500/40 text-emerald-200 text-xs font-mono"
        >
          {actionStatus}
        </div>
      )}

      {/* Structured Schema Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
        <div className="p-3 rounded-lg bg-gray-900 border border-gray-800">
          <div className="text-gray-400 text-[11px]">&lt;title&gt;</div>
          <div className="text-white font-semibold mt-1 line-clamp-2">{jsonLdExport.titleTag}</div>
        </div>
        <div className="p-3 rounded-lg bg-gray-900 border border-gray-800">
          <div className="text-gray-400 text-[11px]">&lt;abstract&gt;</div>
          <div className="text-gray-300 mt-1 line-clamp-2 font-sans">{jsonLdExport.abstractTag}</div>
        </div>
        <div className="p-3 rounded-lg bg-gray-900 border border-gray-800">
          <div className="text-gray-400 text-[11px]">Cryptographic Seal ({pqcAlgorithm})</div>
          <div className="text-emerald-400 mt-1 truncate">
            {selectedFormat === 'JSON_LD' ? jsonLdExport.sha3Digest : pdfReadyExport.sha3Digest}
          </div>
        </div>
      </div>

      {/* Live Preview */}
      <pre
        data-testid="regulatory-export-preview"
        className="max-h-64 overflow-auto rounded-lg bg-black border border-gray-800 p-3.5 font-mono text-[11px] text-cyan-200 leading-relaxed whitespace-pre-wrap"
      >
        {activePreviewText}
      </pre>
    </div>
  );
};
