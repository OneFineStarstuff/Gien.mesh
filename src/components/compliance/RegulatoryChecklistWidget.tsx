import React, { useMemo, useState } from 'react';
import {
  REGULATORY_MILESTONES,
  computeChecklistProgress,
} from '../../utils/regulatoryChecklist.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { ProgressBar } from '../common/ProgressBar.tsx';
import { CheckSquare, Square, RotateCcw, ClipboardCheck } from 'lucide-react';

const CHECKLIST_FRAMEWORKS = [
  { id: 'ALL', label: 'All Loaded Frameworks' },
  { id: 'EU_AI_ACT', label: 'EU AI Act' },
  { id: 'NIST_AI_RMF', label: 'NIST AI RMF 1.0' },
  { id: 'BASEL_IV', label: 'Basel III / IV FRTB' },
  { id: 'DORA', label: 'DORA (Digital Resilience)' },
  { id: 'CFE_1_0', label: 'CFE-1.0 & SGR-028' },
];

export const RegulatoryChecklistWidget: React.FC = () => {
  const {
    completedChecklistIds,
    toggleChecklistMilestone,
    resetFrameworkChecklist,
    state,
    logStakeholderActivity,
  } = useGovernance();

  const [selectedFramework, setSelectedFramework] = useState<string>('EU_AI_ACT');

  const visibleMilestones = useMemo(() => {
    if (selectedFramework === 'ALL') return REGULATORY_MILESTONES;
    return REGULATORY_MILESTONES.filter(m => m.frameworkId === selectedFramework);
  }, [selectedFramework]);

  const progress = useMemo(
    () => computeChecklistProgress(REGULATORY_MILESTONES, completedChecklistIds, selectedFramework),
    [completedChecklistIds, selectedFramework]
  );

  const handleToggle = (milestoneId: string, title: string) => {
    const wasCompleted = completedChecklistIds.includes(milestoneId);
    toggleChecklistMilestone(milestoneId);
    logStakeholderActivity({
      role: state.role,
      delegateName: `${state.role} Delegate`,
      institutionCode: 'GIEN-CHECKLIST-GATE',
      action: 'PROFILE_SAVED',
      details: `${wasCompleted ? 'Unchecked' : 'Verified'} regulatory milestone ${milestoneId}: ${title}`,
      previousValue: wasCompleted ? 'COMPLETED' : 'PENDING',
      newValue: wasCompleted ? 'PENDING' : 'COMPLETED',
    });
  };

  return (
    <section
      aria-label="Regulatory Compliance Checklist Widget"
      className="bg-gray-900/95 border border-gray-800 rounded-xl p-5 space-y-4 shadow-xl"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <ClipboardCheck size={18} />
          </div>
          <div>
            <h3 className="text-sm lg:text-base font-bold text-white font-mono">
              RegulatoryChecklistWidget — Framework Milestone Verification
            </h3>
            <p className="text-xs text-gray-400 font-mono">
              Toggle regulatory milestones for the active framework; progress persists automatically in GovernanceContext.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="checklist-framework-select" className="text-xs font-mono text-gray-400">
            Framework:
          </label>
          <select
            id="checklist-framework-select"
            value={selectedFramework}
            onChange={(e) => setSelectedFramework(e.target.value)}
            className="bg-gray-950 border border-gray-800 text-gray-200 text-xs font-mono rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {CHECKLIST_FRAMEWORKS.map(fw => (
              <option key={fw.id} value={fw.id}>
                {fw.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => resetFrameworkChecklist(selectedFramework)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-700 text-xs font-mono transition-colors"
            title="Reset framework milestones to default statutory state"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Progress Meter */}
      <div className="p-3 rounded-lg bg-gray-950 border border-gray-800">
        <ProgressBar
          label={`${CHECKLIST_FRAMEWORKS.find(f => f.id === selectedFramework)?.label || selectedFramework} Milestone Completion`}
          value={progress.percentage}
          color={progress.percentage === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}
          subtext={`${progress.completed} of ${progress.total} milestones attested`}
        />
      </div>

      {/* Milestones List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visibleMilestones.map(m => {
          const isChecked = completedChecklistIds.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleToggle(m.id, m.title)}
              aria-pressed={isChecked}
              className={`text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                isChecked
                  ? 'bg-emerald-950/20 border-emerald-500/40 hover:border-emerald-400/60'
                  : 'bg-gray-950 border-gray-800 hover:border-indigo-500/50'
              }`}
            >
              <span className="mt-0.5 shrink-0">
                {isChecked ? (
                  <CheckSquare size={18} className="text-emerald-400" />
                ) : (
                  <Square size={18} className="text-gray-500" />
                )}
              </span>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  <span className="px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold">
                    {m.controlCode}
                  </span>
                  <span className="text-gray-400">{m.frameworkName}</span>
                  <span className="text-cyan-400 text-[10px]">{m.oscalRef}</span>
                </div>
                <div className={`text-xs font-bold ${isChecked ? 'text-emerald-200' : 'text-white'}`}>
                  {m.title}
                </div>
                <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
                  {m.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
