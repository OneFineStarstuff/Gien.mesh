import React, { useState, useMemo } from 'react';
import { RefreshCw, ShieldCheck, AlertTriangle, AlertOctagon, Sliders } from 'lucide-react';
import { CONTROL_DOMAINS } from '../../data/mockData.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { stepRiskIndices } from '../../utils/telemetrySimulationEngine.ts';
import { fetchSystemicRiskTelemetrySnapshot } from '../../services/TelemetryService.ts';
import {
  STAKEHOLDER_ROLE_PROFILES,
  StakeholderImpactCell,
  computeStakeholderImpactMatrix,
  summarizeStakeholderImpact,
} from '../../utils/stakeholderImpactEngine.ts';
import { RiskIndexItem } from '../../types/index.ts';

export const StakeholderImpactHeatmap: React.FC = () => {
  const { state, liveRiskIndices, preferences } = useGovernance();

  const [domainGroup, setDomainGroup] = useState<'ALL' | 'CORE' | 'SECURITY' | 'GOVERNANCE'>('ALL');
  const [engineRiskIndices, setEngineRiskIndices] = useState<RiskIndexItem[] | null>(null);
  const [syncSource, setSyncSource] = useState<string>('Live Simulation Stream');
  const [lastSyncedUtc, setLastSyncedUtc] = useState<string>(() =>
    new Date().toISOString().slice(11, 19) + ' UTC'
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [selectedCellKey, setSelectedCellKey] = useState<string>('CD-04::ENGINEER');

  const activeIndices = engineRiskIndices ?? liveRiskIndices;

  const filteredDomains = useMemo(() => {
    return CONTROL_DOMAINS.filter(cd => {
      if (domainGroup === 'ALL') return true;
      if (domainGroup === 'CORE') return ['CD-01', 'CD-02', 'CD-03'].includes(cd.id);
      if (domainGroup === 'SECURITY') return ['CD-04', 'CD-05', 'CD-06'].includes(cd.id);
      return ['CD-07', 'CD-08', 'CD-09', 'CD-10'].includes(cd.id);
    });
  }, [domainGroup]);

  const cells = useMemo(() => {
    return computeStakeholderImpactMatrix({
      controlDomains: filteredDomains,
      riskIndices: activeIndices,
      thresholdSensitivity: preferences.thresholdSensitivity,
    });
  }, [filteredDomains, activeIndices, preferences.thresholdSensitivity]);

  const summary = useMemo(() => summarizeStakeholderImpact(cells), [cells]);

  const selectedCell: StakeholderImpactCell | undefined =
    cells.find(c => `${c.domainId}::${c.role}` === selectedCellKey) || cells[0];

  const handleSyncFromSimulationEngine = async () => {
    setIsSyncing(true);
    try {
      const snapshot = await fetchSystemicRiskTelemetrySnapshot(activeIndices);
      const stepped = stepRiskIndices(snapshot.riskIndices);
      setEngineRiskIndices(stepped);
      setSyncSource(
        snapshot.source === 'MOCK_API_ENDPOINT'
          ? 'Telemetry API + Simulation Engine'
          : 'Deterministic Simulation Engine'
      );
      setLastSyncedUtc(snapshot.timestampUtc);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <section
      data-testid="stakeholder-impact-heatmap"
      aria-label="Stakeholder Impact Heatmap"
      className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-4 font-sans shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div>
          <h3 className="text-base lg:text-lg font-bold text-white tracking-tight">
            Stakeholder Impact Heatmap
          </h3>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Organizational risk-tolerance utilization across GIEN Control Domains 01–10 · Regime: {preferences.thresholdSensitivity} · Source: {syncSource} ({lastSyncedUtc})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-lg p-1 text-xs font-mono">
            {(['ALL', 'CORE', 'SECURITY', 'GOVERNANCE'] as const).map(grp => (
              <button
                key={grp}
                type="button"
                onClick={() => setDomainGroup(grp)}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  domainGroup === grp
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {grp === 'ALL' ? 'All 10 Domains' : grp}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="sync-stakeholder-heatmap-btn"
            onClick={handleSyncFromSimulationEngine}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
            <span>{isSyncing ? 'Syncing Engine...' : 'Sync Engine Telemetry'}</span>
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
        <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
          <div className="text-[11px] text-gray-400">Within Tolerance</div>
          <div className="text-xl font-bold text-emerald-400 tabular-nums mt-0.5">
            {summary.withinCount} <span className="text-xs font-normal text-gray-400">/ {summary.totalCells} cells</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
          <div className="text-[11px] text-gray-400">Approaching Ceiling</div>
          <div className="text-xl font-bold text-amber-400 tabular-nums mt-0.5">
            {summary.approachingCount}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
          <div className="text-[11px] text-gray-400">Exceeds Tolerance</div>
          <div className="text-xl font-bold text-red-400 tabular-nums mt-0.5">
            {summary.exceedsCount}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-gray-900 border border-gray-800">
          <div className="text-[11px] text-gray-400">Avg Tolerance Utilization</div>
          <div className="text-xl font-bold text-cyan-300 tabular-nums mt-0.5">
            {summary.avgUtilizationPct}%
          </div>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto bg-gray-900 border border-gray-800 rounded-xl">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="bg-gray-950 border-b border-gray-800 text-gray-400 text-[11px]">
              <th className="p-3 min-w-[230px]">GIEN Control Domain</th>
              {STAKEHOLDER_ROLE_PROFILES.map(profile => {
                const isActiveRole = state.role === profile.role;
                return (
                  <th
                    key={profile.role}
                    className={`p-3 text-center min-w-[130px] ${
                      isActiveRole ? 'text-indigo-300 bg-indigo-950/25' : ''
                    }`}
                  >
                    <div className="font-bold">{profile.shortLabel}</div>
                    <div className="text-[10px] text-gray-500 font-normal">
                      {isActiveRole ? 'Active Role' : profile.organizationScope.split('/')[0]}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/70">
            {filteredDomains.map(domain => {
              const rowCells = cells.filter(c => c.domainId === domain.id);
              return (
                <tr key={domain.id} className="hover:bg-gray-850/40">
                  <td className="p-3">
                    <div className="font-bold text-white">
                      {domain.id} · {domain.name}
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Score {domain.score}% · {domain.openFindings} findings
                    </div>
                  </td>

                  {rowCells.map(cell => {
                    const key = `${cell.domainId}::${cell.role}`;
                    const isSelected = selectedCell && `${selectedCell.domainId}::${selectedCell.role}` === key;

                    const cellStyles =
                      cell.impactStatus === 'EXCEEDS_TOLERANCE'
                        ? 'bg-red-950/50 text-red-200 border-red-500/40'
                        : cell.impactStatus === 'APPROACHING_LIMIT'
                        ? 'bg-amber-950/40 text-amber-200 border-amber-500/40'
                        : 'bg-emerald-950/35 text-emerald-200 border-emerald-500/35';

                    return (
                      <td key={key} className="p-2 text-center">
                        <button
                          type="button"
                          data-testid={`impact-cell-${cell.domainId}-${cell.role}`}
                          aria-label={`${cell.domainId} for ${cell.roleLabel}: ${cell.utilizationPct}% tolerance utilization (${cell.impactStatus.replace('_', ' ')})`}
                          onClick={() => setSelectedCellKey(key)}
                          className={`w-full px-2.5 py-2 rounded-lg border text-center transition-all ${cellStyles} ${
                            isSelected ? 'ring-2 ring-indigo-400' : 'hover:brightness-110'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1 font-bold tabular-nums text-xs">
                            {cell.impactStatus === 'EXCEEDS_TOLERANCE' ? (
                              <AlertOctagon size={12} className="text-red-400 shrink-0" />
                            ) : cell.impactStatus === 'APPROACHING_LIMIT' ? (
                              <AlertTriangle size={12} className="text-amber-400 shrink-0" />
                            ) : (
                              <ShieldCheck size={12} className="text-emerald-400 shrink-0" />
                            )}
                            <span>{cell.utilizationPct}%</span>
                          </div>
                          <div className="text-[10px] opacity-80 tabular-nums mt-0.5">
                            {cell.domainRiskPressure} / {cell.toleranceCeiling}
                          </div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Selected Cell Inspector */}
      {selectedCell && (
        <div
          data-testid="stakeholder-impact-inspector"
          className="p-4 rounded-xl bg-gray-900 border border-gray-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs font-mono"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-white font-bold">
              <Sliders size={14} className="text-indigo-400" />
              <span>
                {selectedCell.domainId} ({selectedCell.domainName}) × {selectedCell.roleLabel}
              </span>
              <span className="text-gray-400 font-normal">
                · Driver: {selectedCell.telemetryDriverLabel}
              </span>
            </div>
            <p className="text-gray-300 font-sans text-xs">
              {selectedCell.impactStatus === 'EXCEEDS_TOLERANCE'
                ? `Risk pressure (${selectedCell.domainRiskPressure}) exceeds ${selectedCell.roleLabel} tolerance ceiling (${selectedCell.toleranceCeiling}) by ${Math.abs(selectedCell.headroomPoints)} pts. Immediate remediation gating recommended.`
                : selectedCell.impactStatus === 'APPROACHING_LIMIT'
                ? `Tolerance headroom narrowed to ${selectedCell.headroomPoints} pts (${selectedCell.utilizationPct}% utilized). Monitor drift and enclave telemetry.`
                : `Healthy margin: ${selectedCell.headroomPoints} pts remaining below ${selectedCell.roleLabel} organizational ceiling.`}
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0 tabular-nums">
            <div>
              <div className="text-[10px] text-gray-400">Risk Pressure</div>
              <div className="text-base font-bold text-white">{selectedCell.domainRiskPressure}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400">Ceiling</div>
              <div className="text-base font-bold text-indigo-300">{selectedCell.toleranceCeiling}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400">Headroom</div>
              <div
                className={`text-base font-bold ${
                  selectedCell.headroomPoints < 0
                    ? 'text-red-400'
                    : selectedCell.headroomPoints <= 8
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {selectedCell.headroomPoints >= 0 ? `+${selectedCell.headroomPoints}` : selectedCell.headroomPoints}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
