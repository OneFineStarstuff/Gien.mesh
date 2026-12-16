import React, { useState, useMemo } from 'react';
import { 
  DETAILED_PHASES, 
  COMPARISON_ATTRIBUTES, 
  QUICK_COMPARISON_PRESETS,
  DetailedPhaseSpecification,
  PhaseComparisonAttribute 
} from '../../data/phaseComparisonData.ts';
import { GOVERNANCE_PHASES } from '../../data/mockData.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { 
  ArrowLeftRight, 
  Filter, 
  Sparkles, 
  Layers, 
  Scale, 
  Lock, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Search,
  ChevronRight,
  Eye,
  Info,
  Clock,
  Radio,
  FileText
} from 'lucide-react';

export const PhaseComparisonGrid: React.FC = () => {
  const [phaseACode, setPhaseACode] = useState<string>('Phase VI-δ');
  const [phaseBCode, setPhaseBCode] = useState<string>('Ω-GAR');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'GOVERNANCE_POLICY' | 'ARCHITECTURAL_CONSTRAINTS'>('ALL');
  const [highlightDifferences, setHighlightDifferences] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAttributeForModal, setSelectedAttributeForModal] = useState<PhaseComparisonAttribute | null>(null);

  const phaseA: DetailedPhaseSpecification = DETAILED_PHASES[phaseACode] || DETAILED_PHASES['Phase VI-δ'];
  const phaseB: DetailedPhaseSpecification = DETAILED_PHASES[phaseBCode] || DETAILED_PHASES['Ω-GAR'];

  const allPhaseCodes = Object.keys(DETAILED_PHASES);

  const handleSwapPhases = () => {
    const temp = phaseACode;
    setPhaseACode(phaseBCode);
    setPhaseBCode(temp);
  };

  const handleSelectPreset = (pA: string, pB: string) => {
    setPhaseACode(pA);
    setPhaseBCode(pB);
  };

  // Helper to extract attribute value for a phase
  const getAttributeValue = (phase: DetailedPhaseSpecification, attributeId: string): string => {
    if (attributeId in phase.governancePolicy) {
      return (phase.governancePolicy as any)[attributeId];
    }
    if (attributeId in phase.architecturalConstraints) {
      return (phase.architecturalConstraints as any)[attributeId];
    }
    return 'N/A';
  };

  // Detect type of difference
  const getDifferenceType = (valA: string, valB: string, attrId: string) => {
    if (valA === valB) return { isDiff: false, label: 'IDENTICAL', badgeColor: 'bg-gray-800 text-gray-400 border-gray-700' };
    
    if (valB.toLowerCase().includes('dissolv') || valB.toLowerCase().includes('transcend')) {
      return { isDiff: true, label: 'DISSOLVED / TRANSCENDED', badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40' };
    }
    if (attrId.includes('Invariants') || attrId.includes('cryptographic')) {
      return { isDiff: true, label: 'HARDENED / EXPANDED', badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' };
    }
    if (attrId.includes('supervisory') || attrId.includes('human')) {
      return { isDiff: true, label: 'AUTONOMOUS HANDOFF', badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
    }
    return { isDiff: true, label: 'TRANSFORMED', badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' };
  };

  // Filtered attributes
  const filteredAttributes = useMemo(() => {
    return COMPARISON_ATTRIBUTES.filter(attr => {
      const matchesCategory = selectedCategory === 'ALL' || attr.category === selectedCategory;
      const matchesSearch = 
        attr.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        attr.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getAttributeValue(phaseA, attr.id).toLowerCase().includes(searchQuery.toLowerCase()) ||
        getAttributeValue(phaseB, attr.id).toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery, phaseA, phaseB]);

  // Export comparison as formatted JSON / Markdown
  const handleExportComparison = () => {
    const report = {
      title: `GIEN Long-Horizon Phase Comparison: ${phaseA.code} vs ${phaseB.code}`,
      timestamp: new Date().toISOString(),
      phaseA: {
        code: phaseA.code,
        name: phaseA.name,
        epoch: phaseA.epoch,
        metrics: phaseA.metrics,
      },
      phaseB: {
        code: phaseB.code,
        name: phaseB.name,
        epoch: phaseB.epoch,
        metrics: phaseB.metrics,
      },
      differences: COMPARISON_ATTRIBUTES.map(attr => ({
        dimension: attr.name,
        category: attr.categoryLabel,
        phaseA_value: getAttributeValue(phaseA, attr.id),
        phaseB_value: getAttributeValue(phaseB, attr.id),
        diffType: getDifferenceType(getAttributeValue(phaseA, attr.id), getAttributeValue(phaseB, attr.id), attr.id).label
      }))
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GIEN-Phase-Comparison-${phaseA.code}-vs-${phaseB.code}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Control Bar: Selectors & Quick Presets */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 lg:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-gray-800">
          <div>
            <h3 className="text-base font-bold text-white font-mono flex items-center gap-2">
              <Layers size={17} className="text-indigo-400" />
              Side-by-Side Architectural & Policy Comparison
            </h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Select any two GIEN phases to compare constitutional invariants, supervisory enforcement, and physical architectural limits.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setHighlightDifferences(!highlightDifferences)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-all ${
                highlightDifferences
                  ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/50'
                  : 'bg-gray-800 text-gray-400 border-gray-700'
              }`}
            >
              <Sparkles size={13} className={highlightDifferences ? 'text-indigo-400 animate-pulse' : ''} />
              <span>{highlightDifferences ? 'Highlight Diff: ON' : 'Highlight Diff: OFF'}</span>
            </button>

            <button
              onClick={handleExportComparison}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 text-xs font-mono transition-all"
            >
              <Download size={13} />
              <span>Export Diff</span>
            </button>
          </div>
        </div>

        {/* Phase Selectors Row */}
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
          {/* Phase A Dropdown */}
          <div className="md:col-span-5 bg-gray-950 p-3 rounded-xl border border-gray-800 space-y-1.5">
            <label className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">
              Baseline Phase (A)
            </label>
            <select
              value={phaseACode}
              onChange={(e) => setPhaseACode(e.target.value)}
              className="w-full bg-gray-900 text-white font-mono text-xs rounded-lg p-2 border border-gray-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              {allPhaseCodes.map(code => (
                <option key={code} value={code}>
                  {code}: {DETAILED_PHASES[code].name} ({DETAILED_PHASES[code].epoch})
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <div className="md:col-span-1 flex justify-center">
            <button
              onClick={handleSwapPhases}
              className="p-2.5 rounded-xl bg-gray-800 hover:bg-indigo-600 text-gray-300 hover:text-white border border-gray-700 transition-all hover:scale-105"
              title="Swap Phase A and Phase B"
            >
              <ArrowLeftRight size={16} />
            </button>
          </div>

          {/* Phase B Dropdown */}
          <div className="md:col-span-5 bg-gray-950 p-3 rounded-xl border border-gray-800 space-y-1.5">
            <label className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">
              Target Phase (B)
            </label>
            <select
              value={phaseBCode}
              onChange={(e) => setPhaseBCode(e.target.value)}
              className="w-full bg-gray-900 text-white font-mono text-xs rounded-lg p-2 border border-gray-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              {allPhaseCodes.map(code => (
                <option key={code} value={code}>
                  {code}: {DETAILED_PHASES[code].name} ({DETAILED_PHASES[code].epoch})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Comparison Presets */}
        <div className="pt-2 border-t border-gray-800/80">
          <div className="text-[10px] font-mono text-gray-400 uppercase tracking-wider mb-2">
            Quick Comparison Presets:
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_COMPARISON_PRESETS.map(preset => {
              const isCurrentPreset = phaseACode === preset.phaseA && phaseBCode === preset.phaseB;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset.phaseA, preset.phaseB)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
                    isCurrentPreset
                      ? 'bg-indigo-600 text-white border-indigo-500 font-bold'
                      : 'bg-gray-950 text-gray-400 border-gray-800 hover:border-gray-700 hover:text-gray-200'
                  }`}
                  title={preset.description}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Side-by-Side Hero Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Phase A Hero */}
        <div className="bg-gray-900 border border-indigo-900/40 rounded-xl p-5 space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 font-bold">
              PHASE A // {phaseA.epoch}
            </span>
            {phaseA.isCurrent && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                CURRENT OPERATIONAL BASELINE
              </span>
            )}
          </div>
          <div>
            <h4 className="text-lg font-bold text-white font-mono">{phaseA.code}: {phaseA.name}</h4>
            <p className="text-xs text-indigo-300 font-mono mt-0.5">{phaseA.theme}</p>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed font-sans">
            {phaseA.summary}
          </p>

          {/* Mini Metric Bars */}
          <div className="pt-2 border-t border-gray-800/80 space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between items-center text-gray-400">
              <span>Autonomous Stewardship</span>
              <span className="text-indigo-400 font-bold">{phaseA.metrics.autonomousStewardship}%</span>
            </div>
            <div className="w-full bg-gray-950 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${phaseA.metrics.autonomousStewardship}%` }} 
              />
            </div>

            <div className="flex justify-between items-center text-gray-400 pt-1">
              <span>Cryptographic Resilience</span>
              <span className="text-cyan-400 font-bold">{phaseA.metrics.cryptographicResilience}%</span>
            </div>
            <div className="w-full bg-gray-950 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-cyan-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${phaseA.metrics.cryptographicResilience}%` }} 
              />
            </div>
          </div>
        </div>

        {/* Phase B Hero */}
        <div className="bg-gray-900 border border-purple-900/40 rounded-xl p-5 space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30 font-bold">
              PHASE B // {phaseB.epoch}
            </span>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
              phaseB.status === 'ETERNAL_DISSOLUTION'
                ? 'bg-purple-500/20 text-purple-300 border-purple-500/50'
                : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
            }`}>
              {phaseB.status === 'ETERNAL_DISSOLUTION' ? 'DISSOLUTION ARC' : 'PROJECTED EPOCH'}
            </span>
          </div>
          <div>
            <h4 className="text-lg font-bold text-white font-mono">{phaseB.code}: {phaseB.name}</h4>
            <p className="text-xs text-purple-300 font-mono mt-0.5">{phaseB.theme}</p>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed font-sans">
            {phaseB.summary}
          </p>

          {/* Mini Metric Bars */}
          <div className="pt-2 border-t border-gray-800/80 space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between items-center text-gray-400">
              <span>Autonomous Stewardship</span>
              <span className="text-purple-400 font-bold">
                {phaseB.metrics.autonomousStewardship}% 
                <span className="text-emerald-400 text-[10px] ml-1">
                  ({phaseB.metrics.autonomousStewardship >= phaseA.metrics.autonomousStewardship ? '+' : ''}{phaseB.metrics.autonomousStewardship - phaseA.metrics.autonomousStewardship}%)
                </span>
              </span>
            </div>
            <div className="w-full bg-gray-950 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-purple-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${phaseB.metrics.autonomousStewardship}%` }} 
              />
            </div>

            <div className="flex justify-between items-center text-gray-400 pt-1">
              <span>Cryptographic Resilience</span>
              <span className="text-cyan-400 font-bold">
                {phaseB.metrics.cryptographicResilience}%
                <span className="text-emerald-400 text-[10px] ml-1">
                  ({phaseB.metrics.cryptographicResilience >= phaseA.metrics.cryptographicResilience ? '+' : ''}{phaseB.metrics.cryptographicResilience - phaseA.metrics.cryptographicResilience}%)
                </span>
              </span>
            </div>
            <div className="w-full bg-gray-950 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-cyan-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${phaseB.metrics.cryptographicResilience}%` }} 
              />
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Grid Table Header with Filters */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gray-950/70">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 bg-gray-900 p-1 rounded-lg border border-gray-800 font-mono text-xs">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-md font-bold transition-all ${
                selectedCategory === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              All Dimensions ({COMPARISON_ATTRIBUTES.length})
            </button>
            <button
              onClick={() => setSelectedCategory('GOVERNANCE_POLICY')}
              className={`px-3 py-1.5 rounded-md font-bold transition-all ${
                selectedCategory === 'GOVERNANCE_POLICY'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Governance Policy (7)
            </button>
            <button
              onClick={() => setSelectedCategory('ARCHITECTURAL_CONSTRAINTS')}
              className={`px-3 py-1.5 rounded-md font-bold transition-all ${
                selectedCategory === 'ARCHITECTURAL_CONSTRAINTS'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Architectural Constraints (8)
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-64">
            <Search size={14} className="absolute left-3 top-2.5 text-gray-500" />
            <input
              type="text"
              placeholder="Filter attributes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 font-mono focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* The Comparison Grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-sans text-xs">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-950 text-[11px] font-mono text-gray-400">
                <th className="py-3 px-4 w-1/4">Policy & Constraint Dimension</th>
                <th className="py-3 px-4 w-3/8 text-indigo-300 font-bold bg-indigo-950/20 border-r border-gray-800">
                  {phaseA.code} Baseline
                </th>
                <th className="py-3 px-4 w-3/8 text-purple-300 font-bold bg-purple-950/20">
                  {phaseB.code} Comparison
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/80">
              {filteredAttributes.map((attr) => {
                const valA = getAttributeValue(phaseA, attr.id);
                const valB = getAttributeValue(phaseB, attr.id);
                const diff = getDifferenceType(valA, valB, attr.id);
                const isHighlightActive = highlightDifferences && diff.isDiff;

                return (
                  <tr 
                    key={attr.id}
                    onClick={() => setSelectedAttributeForModal(attr)}
                    className={`transition-colors cursor-pointer group ${
                      isHighlightActive 
                        ? 'bg-indigo-950/10 hover:bg-indigo-950/20' 
                        : 'hover:bg-gray-850/50'
                    }`}
                  >
                    {/* Dimension Name Column */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-bold text-white font-mono text-xs flex items-center gap-1.5">
                            <span>{attr.name}</span>
                          </div>
                          <span className="text-[10px] font-mono text-gray-400 block mt-0.5">
                            {attr.categoryLabel}
                          </span>
                          <p className="text-[11px] text-gray-400 mt-1 line-clamp-2">
                            {attr.description}
                          </p>
                        </div>
                      </div>

                      {/* Diff Badge */}
                      {highlightDifferences && (
                        <div className="mt-2">
                          <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border inline-block ${diff.badgeColor}`}>
                            {diff.label}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Phase A Value */}
                    <td className="py-3.5 px-4 align-top border-r border-gray-800/80 bg-gray-950/40 text-gray-300 font-sans leading-relaxed">
                      <div className="p-2 rounded-lg bg-gray-900/60 border border-gray-850">
                        {valA}
                      </div>
                    </td>

                    {/* Phase B Value */}
                    <td className={`py-3.5 px-4 align-top font-sans leading-relaxed ${
                      isHighlightActive ? 'bg-purple-950/15 text-white font-medium' : 'text-gray-300'
                    }`}>
                      <div className={`p-2 rounded-lg border ${
                        isHighlightActive 
                          ? 'bg-purple-900/20 border-purple-500/40 shadow-sm' 
                          : 'bg-gray-900/60 border-gray-850'
                      }`}>
                        {valB}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="p-3 bg-gray-950 border-t border-gray-800 text-xs font-mono text-gray-400 flex items-center justify-between">
          <span>
            Displaying <strong className="text-white">{filteredAttributes.length}</strong> dimensions
          </span>
          <span className="text-gray-400 text-[11px]">
            Click any row to inspect deep-dive comparative rationale
          </span>
        </div>
      </div>

      {/* Detailed Attribute Deep-Dive Modal */}
      {selectedAttributeForModal && (
        <AttributeDetailModal
          attribute={selectedAttributeForModal}
          phaseA={phaseA}
          phaseB={phaseB}
          valA={getAttributeValue(phaseA, selectedAttributeForModal.id)}
          valB={getAttributeValue(phaseB, selectedAttributeForModal.id)}
          onClose={() => setSelectedAttributeForModal(null)}
        />
      )}
    </div>
  );
};

interface AttributeDetailModalProps {
  attribute: PhaseComparisonAttribute;
  phaseA: DetailedPhaseSpecification;
  phaseB: DetailedPhaseSpecification;
  valA: string;
  valB: string;
  onClose: () => void;
}

const AttributeDetailModal: React.FC<AttributeDetailModalProps> = ({
  attribute,
  phaseA,
  phaseB,
  valA,
  valB,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div>
            <span className="text-[10px] font-mono text-indigo-400 font-semibold uppercase tracking-wider">
              {attribute.categoryLabel} Deep Dive
            </span>
            <h3 className="text-lg font-bold text-white font-mono">{attribute.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <p className="text-xs text-gray-300 font-sans leading-relaxed">
          {attribute.description}
        </p>

        <div className="space-y-4">
          {/* Phase A Box */}
          <div className="p-4 rounded-xl bg-gray-950 border border-indigo-900/50 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-mono font-bold text-indigo-400">
                {phaseA.code} ({phaseA.epoch})
              </span>
              <span className="text-[10px] font-mono text-gray-400">Baseline Specification</span>
            </div>
            <p className="text-xs text-gray-200 font-mono leading-relaxed bg-gray-900 p-3 rounded-lg border border-gray-800">
              {valA}
            </p>
          </div>

          {/* Phase B Box */}
          <div className="p-4 rounded-xl bg-gray-950 border border-purple-900/50 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-mono font-bold text-purple-400">
                {phaseB.code} ({phaseB.epoch})
              </span>
              <span className="text-[10px] font-mono text-gray-400">Target Specification</span>
            </div>
            <p className="text-xs text-gray-200 font-mono leading-relaxed bg-gray-900 p-3 rounded-lg border border-gray-800">
              {valB}
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-colors"
          >
            Close Deep Dive
          </button>
        </div>
      </div>
    </div>
  );
};
