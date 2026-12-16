import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, AlertTriangle, Lock, KeyRound, FileCheck } from 'lucide-react';
import { PqcLedgerTelemetry } from '../../utils/telemetrySimulationEngine.ts';

export interface ZkVerificationBadgeProps {
  telemetry: PqcLedgerTelemetry;
}

export const ZkVerificationBadge: React.FC<ZkVerificationBadgeProps> = ({ telemetry }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isHealthy = telemetry.pqcSignatureValid && telemetry.integrityPct >= 99.9;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
      setOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={handleBlur}
    >
      <button
        type="button"
        data-testid="zk-verification-badge"
        aria-expanded={open}
        aria-label={`zk-Verification PQC Merkle-DAG Integrity: ${isHealthy ? 'VERIFIED' : 'ALERT'} (${telemetry.integrityPct.toFixed(2)}%)`}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono font-semibold whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
          isHealthy
            ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40 hover:bg-emerald-950/70'
            : 'bg-red-950/40 text-red-300 border-red-500/40 hover:bg-red-950/70'
        }`}
      >
        {isHealthy ? (
          <ShieldCheck size={14} className="text-emerald-400 shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle size={14} className="text-red-400 shrink-0" aria-hidden="true" />
        )}
        <span>zk-Verification: {isHealthy ? 'VERIFIED' : 'ALERT'}</span>
        <span className="text-gray-400 tabular-nums">
          {telemetry.integrityPct.toFixed(telemetry.integrityPct === 100 ? 1 : 2)}%
        </span>
      </button>

      {open && (
        <div
          role="tooltip"
          data-testid="zk-verification-popover"
          className="absolute left-0 top-full mt-2 z-50 w-80 sm:w-96 rounded-xl bg-gray-950 border border-indigo-500/40 shadow-2xl p-4 text-xs font-mono text-gray-200 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-800">
            <div className="flex items-center gap-1.5 text-white font-bold">
              <Lock size={14} className="text-indigo-400 shrink-0" aria-hidden="true" />
              <span>PQC Merkle-DAG Ledger Attestation</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                isHealthy
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-red-500/15 text-red-300 border-red-500/30'
              }`}
            >
              {isHealthy ? 'INTEGRITY INTACT' : 'CHECK REQUIRED'}
            </span>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-800">
              <span className="flex items-center gap-1.5 text-gray-300">
                <KeyRound size={12} className="text-cyan-400 shrink-0" aria-hidden="true" />
                <span>NIST FIPS 203 (ML-KEM-768)</span>
              </span>
              <span className="text-emerald-400 font-bold">VERIFIED</span>
            </div>

            <div className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-800">
              <span className="flex items-center gap-1.5 text-gray-300">
                <FileCheck size={12} className="text-indigo-400 shrink-0" aria-hidden="true" />
                <span>NIST FIPS 204 (ML-DSA-65)</span>
              </span>
              <span className={telemetry.pqcSignatureValid ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {telemetry.pqcSignatureValid ? 'VERIFIED' : 'INVALID'}
              </span>
            </div>

            <div className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-800">
              <span className="flex items-center gap-1.5 text-gray-300">
                <ShieldCheck size={12} className="text-purple-400 shrink-0" aria-hidden="true" />
                <span>NIST FIPS 205 (SLH-DSA-128s)</span>
              </span>
              <span className="text-emerald-400 font-bold">VERIFIED</span>
            </div>
          </div>

          <div className="space-y-1 pt-1 border-t border-gray-800 text-[11px] text-gray-400 tabular-nums">
            <div className="flex justify-between gap-2">
              <span>Block Height:</span>
              <span className="text-white font-semibold">#{telemetry.blockHeight.toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Last WORM Seal:</span>
              <span className="text-cyan-300">{telemetry.lastSealUtc}</span>
            </div>
            <div>
              <span className="block text-gray-500">Merkle Root:</span>
              <span className="text-emerald-300 break-all">{telemetry.merkleRoot}</span>
            </div>
          </div>

          <p className="text-[10px] text-amber-300/90 font-sans leading-snug pt-1 border-t border-gray-800">
            Simulated cryptographic status placeholder for supervisory validation; not connected to live HSM hardware.
          </p>
        </div>
      )}
    </div>
  );
};
