import React, { useState } from 'react';
import { Copy, Check, Shield } from 'lucide-react';
import { WatermarkConfig } from '../../types/index.ts';
import { CLEARANCE_LABELS, ROLES_CONFIG } from '../../utils/rbac.ts';

interface TaggedDocumentProps {
  title: string;
  abstract: string;
  content: React.ReactNode;
  filingRef?: string;
  classification?: string;
  pqcSignature?: string;
  className?: string;
  watermark?: WatermarkConfig;
}

export const TaggedDocument: React.FC<TaggedDocumentProps> = ({
  title,
  abstract,
  content,
  filingRef = 'SGR-028-CFE-2026-07-001',
  classification = 'SGR-TREATY-GRADE // REGULATOR DISPATCH',
  pqcSignature = 'ML-DSA-65::0x9923bb10ef88fa88021c3b4a56789012a4c891ef012bc4',
  className = '',
  watermark,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyRaw = () => {
    let contentString = '';
    if (typeof content === 'string') {
      contentString = content;
    } else {
      contentString = `[Document Content rendered via Structured UI component]\nRef: ${filingRef}\nTitle: ${title}\nAbstract: ${abstract}`;
    }
    const rawXml = `<document classification="${classification}" ref="${filingRef}">
  <title>${title}</title>
  <abstract>
    ${abstract}
  </abstract>
  <content>
${contentString}
  </content>
  <pqc_signature algorithm="ML-DSA-65">${pqcSignature}</pqc_signature>
</document>`;
    navigator.clipboard?.writeText(rawXml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const roleDisplay = watermark
    ? ROLES_CONFIG[watermark.role]?.name || watermark.role
    : '';
  const clearanceDisplay = watermark
    ? CLEARANCE_LABELS[watermark.clearanceLevel] || watermark.clearanceLevel
    : '';
  const watermarkText = watermark
    ? `${roleDisplay} • ${clearanceDisplay}${watermark.customTag ? ` • ${watermark.customTag}` : ''}`
    : '';

  return (
    <div
      className={`print-document relative bg-gray-950 border border-gray-800 rounded-xl overflow-hidden shadow-2xl ${className}`}
    >
      {/* Digital Watermark Overlay (visible in preview and PDF print) */}
      {watermark?.enabled && (
        <div
          data-testid="pdf-digital-watermark"
          aria-label={`Digital PDF Watermark: ${watermarkText}`}
          className="print-watermark pointer-events-none absolute inset-0 z-20 overflow-hidden select-none flex items-center justify-center"
          style={{ opacity: Math.min(0.45, Math.max(0.05, watermark.opacity)) }}
        >
          {watermark.style === 'TILED_GRID' ? (
            <div className="grid grid-cols-2 gap-12 -rotate-24 scale-125 w-[140%]">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="text-center font-mono border border-indigo-400/40 rounded-lg px-4 py-2 text-indigo-300 bg-indigo-950/10"
                >
                  <div className="text-[11px] font-bold tracking-widest uppercase">
                    {roleDisplay}
                  </div>
                  <div className="text-[10px] tracking-wider uppercase mt-0.5">
                    CLEARANCE: {clearanceDisplay}
                  </div>
                  {watermark.customTag && (
                    <div className="text-[9px] opacity-80 mt-0.5">{watermark.customTag}</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="-rotate-24 border-2 border-indigo-400/50 rounded-2xl px-8 py-4 text-center font-mono text-indigo-300 bg-indigo-950/10 max-w-xl">
              <div className="text-sm sm:text-base font-bold tracking-widest uppercase">
                {roleDisplay}
              </div>
              <div className="text-xs sm:text-sm font-semibold tracking-wider uppercase mt-1">
                CLEARANCE: {clearanceDisplay}
              </div>
              <div className="text-[10px] mt-1 tracking-wide uppercase">
                {watermark.delegateName ? `${watermark.delegateName} • ` : ''}
                {watermark.institutionCode || filingRef}
                {watermark.customTag ? ` • ${watermark.customTag}` : ''}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Header bar styled like an institutional transmission terminal */}
      <div className="relative z-10 bg-gray-900 border-b border-gray-800 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <Shield size={14} className="text-indigo-400 shrink-0" />
          <span className="text-[11px] font-mono font-semibold text-gray-300 tracking-wider truncate">
            {classification}
          </span>
          <span className="text-gray-600">|</span>
          <span className="text-[11px] font-mono text-indigo-400 font-bold shrink-0">{filingRef}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyRaw}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white text-[11px] font-mono transition-colors"
            title="Copy structured XML fragment"
          >
            {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
            <span>{copied ? 'Copied XML' : 'Copy XML'}</span>
          </button>
        </div>
      </div>

      {/* Structured Document Body displaying <title>, <abstract>, and <content> tags explicitly */}
      <div className="relative z-10 p-6 space-y-5 font-mono text-sm bg-gradient-to-b from-gray-950 via-gray-900/50 to-gray-950">
        {/* Title Tag */}
        <div className="relative pl-3 border-l-2 border-indigo-500/40">
          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 select-none">
            <span>&lt;title&gt;</span>
          </div>
          <h2 className="text-lg lg:text-xl font-bold font-sans text-white my-1 tracking-tight">
            {title}
          </h2>
          <div className="text-xs font-bold text-indigo-400 select-none">
            <span>&lt;/title&gt;</span>
          </div>
        </div>

        {/* Abstract Tag */}
        <div className="relative pl-3 border-l-2 border-cyan-500/40 bg-cyan-950/10 p-3 rounded-r-lg">
          <div className="text-xs font-bold text-cyan-400 select-none">
            <span>&lt;abstract&gt;</span>
          </div>
          <p className="text-xs lg:text-sm font-sans text-gray-300 leading-relaxed my-1.5 italic">
            {abstract}
          </p>
          <div className="text-xs font-bold text-cyan-400 select-none">
            <span>&lt;/abstract&gt;</span>
          </div>
        </div>

        {/* Content Tag */}
        <div className="relative pl-3 border-l-2 border-emerald-500/40">
          <div className="text-xs font-bold text-emerald-400 select-none mb-2">
            <span>&lt;content&gt;</span>
          </div>
          <div className="text-gray-200 font-sans leading-relaxed text-sm my-2">
            {content}
          </div>
          <div className="text-xs font-bold text-emerald-400 select-none mt-2">
            <span>&lt;/content&gt;</span>
          </div>
        </div>

        {/* Signature & Seal Footer */}
        <div className="pt-4 border-t border-gray-800/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[11px] text-gray-500 font-mono">
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 font-semibold">PQC Anchor:</span>
            <span className="text-indigo-400 truncate max-w-xs">{pqcSignature}</span>
          </div>
          <div className="text-emerald-400 flex items-center gap-1 font-semibold">
            <span>WORM Merkle Root Sealed</span> ✓
          </div>
        </div>
      </div>
    </div>
  );
};
