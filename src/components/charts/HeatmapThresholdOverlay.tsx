import React, { useState } from 'react';
import { useGovernance, CrossSectorRisk } from '../../context/GovernanceContext.tsx';
import { 
  AlertTriangle, 
  ShieldAlert, 
  Flame, 
  X, 
  Sliders, 
  CheckCircle2, 
  ArrowRight, 
  Volume2, 
  VolumeX, 
  Zap,
  Download,
  Bell
} from 'lucide-react';

interface HeatmapThresholdOverlayProps {
  className?: string;
}

export const HeatmapThresholdOverlay: React.FC<HeatmapThresholdOverlayProps> = ({ className = '' }) => {
  const { crossSectorRisks, state } = useGovernance();
  const [criticalThreshold, setCriticalThreshold] = useState<number>(65);
  const [contagionThreshold, setContagionThreshold] = useState<number>(80);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  const [firebreakEngaged, setFirebreakEngaged] = useState<boolean>(false);
  const [audioAlert, setAudioAlert] = useState<boolean>(false);

  // Detect breached sectors
  const breachedSectors = crossSectorRisks.filter(s => 
    s.riskScore >= criticalThreshold || s.contagionVelocity >= contagionThreshold
  );

  const hasBreaches = breachedSectors.length > 0;

  const handleEngageFirebreak = () => {
    setFirebreakEngaged(true);
    setTimeout(() => setFirebreakEngaged(false), 4000);
  };

  if (!hasBreaches || isDismissed) {
    return (
      <div className={`flex items-center justify-between px-3 py-1.5 bg-gray-900/60 border border-gray-800 rounded-lg text-xs font-mono ${className}`}>
        <div className="flex items-center gap-2 text-emerald-400">
          <CheckCircle2 size={13} />
          <span>Heatmap Regulatory Threshold Guard: Nominal (Threshold: {criticalThreshold}%)</span>
        </div>
        <button
          onClick={() => setIsDismissed(false)}
          className="text-gray-400 hover:text-white text-[10px] underline"
        >
          Reset Alert Filter
        </button>
      </div>
    );
  }

  return (
    <div className={`p-4 rounded-xl border backdrop-blur-md transition-all shadow-xl font-mono text-xs ${
      firebreakEngaged
        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-100 shadow-emerald-950/40'
        : 'bg-red-950/40 border-red-500/50 text-red-100 shadow-red-950/40 animate-in fade-in duration-200'
    } ${className}`}>
      {/* Alert Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-red-500/30">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-red-500/20 text-red-400 animate-pulse">
            <Flame size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-sm">
                Systemic Risk Heatmap Threshold Breach Alert
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-bold border border-red-500/40">
                {breachedSectors.length} SECTOR{breachedSectors.length > 1 ? 'S' : ''} BREACHED
              </span>
            </div>
            <p className="text-[11px] text-red-300/80 font-sans mt-0.5">
              Sector risk intensity exceeds Basel III Pillar 2 / EU AI Act Art. 14 macroprudential limits.
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Threshold slider pill */}
          <div className="flex items-center gap-1.5 px-2 py-1 bg-black/40 rounded-lg border border-red-500/30 text-[10px]">
            <Sliders size={11} className="text-red-400" />
            <span className="text-gray-400">Ceiling:</span>
            <select
              value={criticalThreshold}
              onChange={(e) => setCriticalThreshold(Number(e.target.value))}
              className="bg-transparent text-white font-bold cursor-pointer focus:outline-none"
            >
              <option value="50">50%</option>
              <option value="60">60%</option>
              <option value="65">65% (Basel)</option>
              <option value="75">75% (Critical)</option>
            </select>
          </div>

          <button
            onClick={() => setIsDismissed(true)}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-red-900/40 transition-colors"
            title="Dismiss notification overlay"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Breached Sectors Badge Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-3">
        {breachedSectors.map((sector) => (
          <div 
            key={sector.sector}
            className="p-2.5 rounded-lg bg-black/50 border border-red-500/30 space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white text-[11px] truncate" title={sector.sector}>
                {sector.sector}
              </span>
              <span className="text-red-400 font-bold text-xs">
                {sector.riskScore}%
              </span>
            </div>

            <div className="flex justify-between text-[10px] text-gray-400">
              <span>Contagion: <strong className="text-cyan-300">{sector.contagionVelocity} ms</strong></span>
              <span>Exposure: <strong className="text-white">${(sector.exposureBln / 1000).toFixed(2)}T</strong></span>
            </div>

            <div className="text-[9px] text-red-300 font-mono">
              Breach Trigger: {sector.contagionVelocity >= contagionThreshold ? 'Contagion Velocity > 80%' : `Risk Intensity >= ${criticalThreshold}%`}
            </div>
          </div>
        ))}
      </div>

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 mt-3 border-t border-red-500/20 text-xs">
        <div className="text-[11px] text-red-300/90 flex items-center gap-1.5">
          <ShieldAlert size={13} className="text-amber-400 shrink-0" />
          <span>Statutory Invariant CI-002: Rebalancing firebreak required within 15 minutes.</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleEngageFirebreak}
            className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all flex items-center gap-1.5 ${
              firebreakEngaged
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/30'
            }`}
          >
            <Zap size={13} />
            <span>{firebreakEngaged ? 'Firebreak Engaged ✓' : 'Engage Sector Firebreak'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
