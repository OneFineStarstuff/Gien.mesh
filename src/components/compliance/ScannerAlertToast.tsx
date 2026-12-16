import React, { useEffect } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { ShieldAlert, AlertTriangle, X, History, Radar } from 'lucide-react';

export const ScannerAlertToast: React.FC = () => {
  const { scannerAlerts, dismissScannerAlert, setNotificationHistoryOpen } = useGovernance();

  useEffect(() => {
    if (scannerAlerts.length === 0) return;
    const latest = scannerAlerts[0];
    const timer = setTimeout(() => {
      dismissScannerAlert(latest.id);
    }, 8500);
    return () => clearTimeout(timer);
  }, [scannerAlerts, dismissScannerAlert]);

  if (scannerAlerts.length === 0) return null;

  return (
    <div
      className="fixed top-20 right-5 z-[9998] flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full pointer-events-none no-print"
      role="region"
      aria-label="Compliance Scanner Policy & Regression Alerts"
    >
      {scannerAlerts.map(alert => {
        const isCritical = alert.severity === 'CRITICAL' || alert.severity === 'REGRESSION';
        return (
          <div
            key={alert.id}
            role="alert"
            className={`pointer-events-auto p-4 rounded-xl border backdrop-blur-md shadow-2xl transition-all animate-in slide-in-from-top-3 duration-200 ${
              isCritical
                ? 'bg-red-950/95 border-red-500/60 text-red-100 shadow-red-950/60'
                : 'bg-amber-950/95 border-amber-500/60 text-amber-100 shadow-amber-950/60'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`p-2 rounded-lg border shrink-0 mt-0.5 ${
                    isCritical
                      ? 'bg-red-500/20 text-red-300 border-red-500/40 animate-pulse'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {isCritical ? <ShieldAlert size={16} /> : <AlertTriangle size={16} />}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-white leading-tight">
                      {alert.title}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold uppercase border ${
                        isCritical
                          ? 'bg-red-500/25 text-red-200 border-red-400/50'
                          : 'bg-amber-500/25 text-amber-200 border-amber-400/50'
                      }`}
                    >
                      {alert.severity}
                    </span>
                  </div>
                  <p className="text-xs text-gray-200 font-sans leading-relaxed">
                    {alert.message}
                  </p>
                  {alert.ruleOrControlIds.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {alert.ruleOrControlIds.map(id => (
                        <span
                          key={id}
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 text-red-200 border border-white/15"
                        >
                          {id}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => dismissScannerAlert(alert.id)}
                className="text-gray-300 hover:text-white p-1 rounded hover:bg-white/10 transition-colors shrink-0"
                title="Dismiss Scanner Alert"
                aria-label="Dismiss Scanner Alert"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mt-2.5 pt-2 border-t border-white/15 flex items-center justify-between text-[10px] font-mono text-gray-300">
              <span className="flex items-center gap-1 truncate max-w-[210px]">
                <Radar size={11} className="text-cyan-300 shrink-0" />
                <span>{alert.citation}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  dismissScannerAlert(alert.id);
                  setNotificationHistoryOpen(true);
                }}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
              >
                <History size={11} />
                <span>Audit Log</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
