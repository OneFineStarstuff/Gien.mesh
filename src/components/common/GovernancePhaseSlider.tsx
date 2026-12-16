import React from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { GOVERNANCE_PHASES } from '../../data/mockData.ts';
import { 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Infinity as InfinityIcon, 
  Sparkles, 
  Layers, 
  Compass,
  ArrowRight
} from 'lucide-react';

interface GovernancePhaseSliderProps {
  className?: string;
  variant?: 'header' | 'compact' | 'full';
}

export const GovernancePhaseSlider: React.FC<GovernancePhaseSliderProps> = ({
  className = '',
  variant = 'header'
}) => {
  const { state, setPhase } = useGovernance();

  const currentIndex = GOVERNANCE_PHASES.findIndex(p => p.code === state.phase);
  const safeIndex = currentIndex !== -1 ? currentIndex : 0;
  const currentPhase = GOVERNANCE_PHASES[safeIndex];

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value, 10);
    if (idx >= 0 && idx < GOVERNANCE_PHASES.length) {
      setPhase(GOVERNANCE_PHASES[idx].code);
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      setPhase(GOVERNANCE_PHASES[safeIndex - 1].code);
    }
  };

  const handleNext = () => {
    if (safeIndex < GOVERNANCE_PHASES.length - 1) {
      setPhase(GOVERNANCE_PHASES[safeIndex + 1].code);
    }
  };

  return (
    <div className={`bg-gray-900 border border-gray-800 rounded-xl p-3 sm:p-4 space-y-3 font-mono text-xs ${className}`}>
      {/* Top Bar: Current Phase Badge & Step Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800/80 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Compass size={15} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-xs sm:text-sm">
                GIEN Governance Timeline Slider
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                currentPhase.code === 'Ω-GAR'
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/40 animate-pulse'
                  : currentPhase.code === 'Phase VI-δ'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
              }`}>
                {currentPhase.code} ({currentPhase.epoch})
              </span>
            </div>
            <p className="text-[11px] text-gray-400 font-sans mt-0.5 truncate max-w-md">
              {currentPhase.name} • {currentPhase.invariantsActive}
            </p>
          </div>
        </div>

        {/* Step controls */}
        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <button
            onClick={handlePrev}
            disabled={safeIndex === 0}
            className="p-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 border border-gray-850 text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Previous Governance Phase"
          >
            <ChevronLeft size={14} />
          </button>

          <span className="text-[11px] font-bold text-gray-300 px-2 py-1 bg-gray-950 rounded border border-gray-800">
            {safeIndex + 1} / {GOVERNANCE_PHASES.length}
          </span>

          <button
            onClick={handleNext}
            disabled={safeIndex === GOVERNANCE_PHASES.length - 1}
            className="p-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 border border-gray-850 text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Next Governance Phase"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Slider Track & Tick Indicators */}
      <div className="space-y-1.5 px-1">
        <div className="relative pt-1">
          <input
            type="range"
            min={0}
            max={GOVERNANCE_PHASES.length - 1}
            step={1}
            value={safeIndex}
            onChange={handleSliderChange}
            className="w-full h-2 bg-gray-950 rounded-lg appearance-none cursor-pointer accent-indigo-500 focus:outline-none"
          />
        </div>

        {/* Phase step tick pills */}
        <div className="grid grid-cols-9 gap-1 text-[9px] font-mono text-center pt-1 select-none">
          {GOVERNANCE_PHASES.map((p, idx) => {
            const isSelected = p.code === state.phase;
            return (
              <button
                key={p.code}
                onClick={() => setPhase(p.code)}
                className={`truncate py-1 px-0.5 rounded transition-all ${
                  isSelected
                    ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/20'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'
                }`}
                title={`${p.code}: ${p.name} (${p.epoch})`}
              >
                {p.code === 'Phase VI-δ' ? 'VI-δ' : p.code === 'Ω-GAR' ? 'Ω-GAR' : p.code.replace('Phase ', '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Jump Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-850 text-[10px] text-gray-400">
        <div className="flex items-center gap-1.5">
          <span className="text-gray-500">Quick Jump:</span>
          <button
            onClick={() => setPhase('Phase VI-δ')}
            className={`px-2 py-0.5 rounded border transition-colors ${
              state.phase === 'Phase VI-δ'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
            }`}
          >
            VI-δ (Baseline)
          </button>
          <button
            onClick={() => setPhase('Phase IX')}
            className={`px-2 py-0.5 rounded border transition-colors ${
              state.phase === 'Phase IX'
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40 font-bold'
                : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
            }`}
          >
            IX (Autonomous)
          </button>
          <button
            onClick={() => setPhase('Ω-GAR')}
            className={`px-2 py-0.5 rounded border transition-colors ${
              state.phase === 'Ω-GAR'
                ? 'bg-purple-500/20 text-purple-300 border-purple-500/40 font-bold'
                : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
            }`}
          >
            Ω-GAR (Dissolution)
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-gray-400 font-mono">
          <Clock size={11} className="text-indigo-400" />
          <span>Evaluation Horizon: {state.evaluationWindow}</span>
        </div>
      </div>
    </div>
  );
};
