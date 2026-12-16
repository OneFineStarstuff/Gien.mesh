import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileCode2,
  KeyRound,
  Lock,
  Radio,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  AssembledXmlSubmissionPackage,
  BundledDispatchReceipt,
  SUBMISSION_DOCUMENT_CATALOG,
  SubmissionDocumentCategory,
} from '../../utils/xmlSubmissionPackager.ts';

export interface XmlBundledDispatchPanelProps {
  selectedDocumentIds: string[];
  onToggleDocument: (id: string) => void;
  onSelectAllDocuments: (selectAll: boolean) => void;
  xmlPackage: AssembledXmlSubmissionPackage;
  dispatchReceipt: BundledDispatchReceipt | null;
  isDispatching: boolean;
  onTriggerBundledDispatch: () => void;
  onDownloadXml: () => void;
  onCopyXml: () => void;
  copiedXml: boolean;
  downloadedXml: boolean;
  focusDispatch?: boolean;
}

const CATEGORY_BADGE_STYLES: Record<SubmissionDocumentCategory, string> = {
  COMPLIANCE_MATRIX: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  RISK_REPORT: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  ATTESTATION_LOG: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

export const XmlBundledDispatchPanel: React.FC<XmlBundledDispatchPanelProps> = ({
  selectedDocumentIds,
  onToggleDocument,
  onSelectAllDocuments,
  xmlPackage,
  dispatchReceipt,
  isDispatching,
  onTriggerBundledDispatch,
  onDownloadXml,
  onCopyXml,
  copiedXml,
  downloadedXml,
  focusDispatch = false,
}) => {
  const [showFullXml, setShowFullXml] = useState<boolean>(true);
  const [downloadedReceipt, setDownloadedReceipt] = useState<boolean>(false);

  const hasDocuments = selectedDocumentIds.length > 0;

  const handleDownloadDispatchReceipt = () => {
    if (!dispatchReceipt) return;
    const blob = new Blob([JSON.stringify(dispatchReceipt, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${dispatchReceipt.dispatchId}-PQC-Receipt.json`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadedReceipt(true);
    setTimeout(() => setDownloadedReceipt(false), 2500);
  };

  return (
    <section
      data-testid="xml-bundled-dispatch-panel"
      aria-label="XML Package Assembly & PQC Bundled Dispatch Console"
      className={`rounded-xl border p-5 space-y-5 font-mono text-xs no-print shadow-xl ${
        focusDispatch
          ? 'bg-gray-900 border-indigo-500/60 ring-1 ring-indigo-500/30'
          : 'bg-gray-900/95 border-indigo-500/30'
      }`}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <FileCode2 size={17} className="text-indigo-400 shrink-0" />
            <h2 className="text-sm lg:text-base font-bold text-white font-sans">
              XML Submission Package Assembly &amp; PQC-Signed Bundled Dispatch
            </h2>
            <span
              data-testid="xml-selected-doc-count"
              className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold tabular-nums"
            >
              {selectedDocumentIds.length}/{SUBMISSION_DOCUMENT_CATALOG.length} Docs Selected
            </span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1 font-sans">
            Select Compliance Matrices, Risk Reports, and Attestation Logs to assemble an XML envelope (
            <code className="text-indigo-300">&lt;title&gt;</code>,{' '}
            <code className="text-cyan-300">&lt;abstract&gt;</code>,{' '}
            <code className="text-emerald-300">&lt;content&gt;</code>) and simulate a PQC-signed Bundled Dispatch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="xml-copy-btn"
            disabled={!hasDocuments}
            onClick={onCopyXml}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-white border border-gray-700 transition-colors"
          >
            {copiedXml ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            <span>{copiedXml ? 'Copied XML' : 'Copy XML'}</span>
          </button>

          <button
            type="button"
            data-testid="xml-download-btn"
            disabled={!hasDocuments}
            onClick={onDownloadXml}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-cyan-300 border border-cyan-500/40 font-bold transition-colors"
          >
            {downloadedXml ? (
              <Check size={13} className="text-emerald-400" />
            ) : (
              <Download size={13} />
            )}
            <span>{downloadedXml ? 'XML Downloaded ✓' : 'Download .XML'}</span>
          </button>

          <button
            type="button"
            data-testid="bundled-dispatch-btn"
            disabled={!hasDocuments || isDispatching}
            onClick={onTriggerBundledDispatch}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 disabled:text-gray-500 text-white font-bold transition-all shadow-lg shadow-indigo-600/20"
          >
            {isDispatching ? (
              <>
                <RotateCcw size={13} className="animate-spin" />
                <span>Encapsulating PQC Envelope...</span>
              </>
            ) : (
              <>
                <Send size={13} />
                <span>Simulate PQC Bundled Dispatch</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Selectable Governance Documents */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider">
            Core Governance Documents (Compliance Matrices • Risk Reports • Attestation Logs)
          </span>
          <div className="flex items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => onSelectAllDocuments(true)}
              className="px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-indigo-300 border border-gray-700"
            >
              Select All Docs
            </button>
            <button
              type="button"
              onClick={() => onSelectAllDocuments(false)}
              className="px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700"
            >
              Clear Docs
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {SUBMISSION_DOCUMENT_CATALOG.map((doc) => {
            const checked = selectedDocumentIds.includes(doc.id);
            return (
              <label
                key={doc.id}
                className={`p-3 rounded-lg border cursor-pointer flex items-start gap-2.5 transition-colors ${
                  checked
                    ? 'bg-indigo-950/25 border-indigo-500/50 text-white'
                    : 'bg-black/40 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  data-testid={`xml-doc-checkbox-${doc.id}`}
                  onChange={() => onToggleDocument(doc.id)}
                  className="mt-0.5 rounded accent-indigo-500"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${
                        CATEGORY_BADGE_STYLES[doc.category]
                      }`}
                    >
                      {doc.categoryLabel}
                    </span>
                    <span className="text-[10px] text-gray-500">{doc.id}</span>
                  </div>
                  <div className="font-sans text-xs font-semibold text-gray-100 leading-snug">
                    {doc.title}
                  </div>
                  <div className="text-[10px] text-gray-400 font-sans line-clamp-2">
                    {doc.summary}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* XML Envelope Preview (<title>, <abstract>, <content>) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] text-gray-300">
            <Code2 size={14} className="text-cyan-400" />
            <span className="font-bold">Assembled XML Payload Preview</span>
            <span className="text-gray-500 tabular-nums">
              ({xmlPackage.xmlByteLength.toLocaleString()} bytes • {xmlPackage.pqcAlgorithm})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowFullXml((prev) => !prev)}
            className="text-[11px] text-indigo-300 hover:text-indigo-200 underline"
          >
            {showFullXml ? 'Collapse XML Source' : 'Expand XML Source'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 p-3 rounded-lg bg-black/75 border border-gray-800 text-[11px]">
          <div className="min-w-0">
            <div className="text-gray-500">XML Package Digest (SHA3)</div>
            <div
              data-testid="xml-payload-digest"
              className="text-cyan-300 font-bold truncate"
              title={xmlPackage.xmlDigestSha3}
            >
              {xmlPackage.xmlDigestSha3}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-gray-500">Anchored Merkle Root</div>
            <div
              data-testid="xml-merkle-root"
              className="text-emerald-400 font-bold truncate"
              title={xmlPackage.merkleRootSha3}
            >
              {xmlPackage.merkleRootSha3}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-gray-500">{xmlPackage.pqcAlgorithm} Envelope Signature</div>
            <div
              data-testid="xml-pqc-signature"
              className="text-indigo-300 font-bold truncate"
              title={xmlPackage.pqcSignature}
            >
              {xmlPackage.pqcSignature}
            </div>
          </div>
        </div>

        {showFullXml && (
          <pre
            data-testid="xml-package-preview"
            className="max-h-64 overflow-auto p-3.5 rounded-xl bg-black border border-gray-800 text-[11px] leading-relaxed text-emerald-300/95 font-mono select-all"
          >
            {xmlPackage.xmlPayload}
          </pre>
        )}
      </div>

      {/* PQC-Signed Bundled Dispatch Receipt Telemetry */}
      {dispatchReceipt && (
        <div
          data-testid="bundled-dispatch-receipt"
          className="rounded-xl bg-emerald-950/20 border border-emerald-500/40 p-4 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-500/20 pb-2.5">
            <div className="flex items-center gap-2 text-emerald-300 font-bold">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              <span className="font-sans text-sm text-white">
                PQC Bundled Dispatch Confirmed — {dispatchReceipt.dispatchId}
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]">
                {dispatchReceipt.collegeNodesReached}/{dispatchReceipt.totalCollegeAuthorities} NODES ACK
              </span>
            </div>
            <button
              type="button"
              data-testid="download-dispatch-receipt-btn"
              onClick={handleDownloadDispatchReceipt}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 text-emerald-300 border border-emerald-500/30 text-[11px]"
            >
              {downloadedReceipt ? <Check size={12} /> : <Download size={12} />}
              <span>{downloadedReceipt ? 'Receipt Saved ✓' : 'Export Receipt JSON'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
            <div className="p-2.5 rounded bg-black/70 border border-gray-800 space-y-0.5">
              <div className="text-gray-500 flex items-center gap-1">
                <KeyRound size={11} className="text-cyan-400" />
                <span>Key Encapsulation</span>
              </div>
              <div className="text-cyan-300 font-bold">
                {dispatchReceipt.kemAlgorithm} ({dispatchReceipt.kemStandard})
              </div>
              <div className="text-[10px] text-gray-500 truncate" title={dispatchReceipt.kemCiphertextDigest}>
                CT: {dispatchReceipt.kemCiphertextDigest}
              </div>
            </div>

            <div className="p-2.5 rounded bg-black/70 border border-gray-800 space-y-0.5">
              <div className="text-gray-500 flex items-center gap-1">
                <ShieldCheck size={11} className="text-indigo-400" />
                <span>Envelope Signature</span>
              </div>
              <div className="text-indigo-300 font-bold">{dispatchReceipt.signingStandard}</div>
              <div className="text-[10px] text-gray-500 truncate" title={dispatchReceipt.pqcSignature}>
                {dispatchReceipt.pqcSignature}
              </div>
            </div>

            <div className="p-2.5 rounded bg-black/70 border border-gray-800 space-y-0.5">
              <div className="text-gray-500 flex items-center gap-1">
                <Lock size={11} className="text-emerald-400" />
                <span>WORM Ledger Anchor</span>
              </div>
              <div className="text-emerald-300 font-bold tabular-nums">
                Block #{dispatchReceipt.wormAnchorBlock.toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-500 truncate" title={dispatchReceipt.merkleRootSha3}>
                Root: {dispatchReceipt.merkleRootSha3}
              </div>
            </div>

            <div className="p-2.5 rounded bg-black/70 border border-gray-800 space-y-0.5">
              <div className="text-gray-500 flex items-center gap-1">
                <Radio size={11} className="text-amber-400" />
                <span>Bundled Payload</span>
              </div>
              <div className="text-white font-bold tabular-nums">
                {dispatchReceipt.documentCount} Docs • {dispatchReceipt.xmlByteLength.toLocaleString()} B
              </div>
              <div className="text-[10px] text-gray-500">{dispatchReceipt.dispatchedAtUtc}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 text-[10px] uppercase">
                  <th className="py-1.5 pr-3">Supervisory Relay</th>
                  <th className="py-1.5 pr-3">Jurisdiction</th>
                  <th className="py-1.5 pr-3">KEM</th>
                  <th className="py-1.5 pr-3">Latency</th>
                  <th className="py-1.5 pr-3">Receipt Hash</th>
                  <th className="py-1.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {dispatchReceipt.nodeReceipts.map((node) => (
                  <tr key={node.authorityCode} className="text-gray-300">
                    <td className="py-1.5 pr-3 font-bold text-white whitespace-nowrap">
                      {node.authorityCode}
                    </td>
                    <td className="py-1.5 pr-3 font-sans text-gray-300">{node.jurisdiction}</td>
                    <td className="py-1.5 pr-3 text-cyan-300 whitespace-nowrap">{node.kemProtocol}</td>
                    <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">{node.latencyMs} ms</td>
                    <td className="py-1.5 pr-3 text-gray-500 truncate max-w-[160px]">
                      {node.receiptHash}
                    </td>
                    <td className="py-1.5 text-right text-emerald-400 font-bold whitespace-nowrap">
                      {node.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
