import React, { useEffect } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { 
  CheckCircle2, 
  Download, 
  FileText, 
  FileSpreadsheet, 
  ShieldCheck, 
  X, 
  Lock 
} from 'lucide-react';

export const ExportNotificationToast: React.FC = () => {
  const { exportNotifications, dismissExportToast } = useGovernance();

  // Auto-dismiss toasts after 5 seconds
  useEffect(() => {
    if (exportNotifications.length === 0) return;
    const latest = exportNotifications[0];
    const timer = setTimeout(() => {
      dismissExportToast(latest.id);
    }, 5000);
    return () => clearTimeout(timer);
  }, [exportNotifications, dismissExportToast]);

  if (exportNotifications.length === 0) return null;

  return (
    <div 
      className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full pointer-events-none no-print"
      role="region"
      aria-label="Export Notifications"
    >
      {exportNotifications.map((notif) => {
        const getFormatBadge = (fmt: string) => {
          switch (fmt) {
            case 'PDF':
              return { label: 'PDF Document', color: 'bg-red-500/15 text-red-300 border-red-500/30', icon: FileText };
            case 'CSV':
              return { label: 'Signed CSV', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', icon: FileSpreadsheet };
            case 'OSCAL':
              return { label: 'OSCAL 1.1.2', color: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30', icon: ShieldCheck };
            default:
              return { label: 'JSON Manifest', color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30', icon: Download };
          }
        };

        const badge = getFormatBadge(notif.format);
        const Icon = badge.icon;

        return (
          <div
            key={notif.id}
            className="pointer-events-auto p-4 rounded-xl bg-gray-900/95 border border-emerald-500/40 shadow-2xl shadow-emerald-950/50 backdrop-blur-md animate-in slide-in-from-bottom-3 duration-200 font-mono text-xs text-gray-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0 mt-0.5">
                  <CheckCircle2 size={16} />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-bold font-sans text-sm">
                      Regulatory Filing Exported
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-mono ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-300 font-sans leading-relaxed">
                    <strong>{notif.title}</strong> was assembled and downloaded successfully.
                  </p>
                  {notif.filename && (
                    <div className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Icon size={11} className="text-emerald-400" />
                      <span className="truncate max-w-[240px] text-gray-300">{notif.filename}</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => dismissExportToast(notif.id)}
                className="text-gray-500 hover:text-white p-1 rounded hover:bg-gray-800 transition-colors shrink-0"
                title="Dismiss"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mt-2.5 pt-2 border-t border-gray-800/80 flex items-center justify-between text-[10px] text-gray-500">
              <span className="flex items-center gap-1 text-emerald-400/90">
                <Lock size={10} />
                <span>NIST FIPS 204 ML-DSA-65 Attested</span>
              </span>
              <span>{notif.timestamp}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
