import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers,
  Network,
  Play,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CONSTELLATION_WALKTHROUGH_STEPS,
  ConstellationWalkthroughAction,
  clampWalkthroughStep,
} from '../../utils/riskConstellationWalkthrough.ts';

interface RiskConstellationWalkthroughModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyAction: (action: ConstellationWalkthroughAction) => void;
}

export const RiskConstellationWalkthroughModal: React.FC<
  RiskConstellationWalkthroughModalProps
> = ({ isOpen, onClose, onApplyAction }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [appliedStepId, setAppliedStepId] = useState<string | null>(null);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    setStepIndex(0);
    setAppliedStepId(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  if (!isOpen) return null;

  const step = CONSTELLATION_WALKTHROUGH_STEPS[clampWalkthroughStep(stepIndex)];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === CONSTELLATION_WALKTHROUGH_STEPS.length - 1;

  const handleApplyLiveAction = () => {
    onApplyAction(step.action);
    setAppliedStepId(step.id);
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-black/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="constellation-walkthrough-title"
      data-testid="constellation-walkthrough-modal"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-gray-900 border border-cyan-500/40 rounded-2xl shadow-2xl p-5 sm:p-6 space-y-5 font-sans"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-800 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 shrink-0">
              <Compass size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold">
                  {step.badge}
                </span>
                <span className="text-[10px] font-mono text-gray-400">
                  {step.audienceTag}
                </span>
              </div>
              <h2
                id="constellation-walkthrough-title"
                className="text-lg font-bold text-white tracking-tight mt-1"
              >
                Risk Constellation Guided Walkthrough
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-constellation-walkthrough-btn"
            onClick={onClose}
            aria-label="Close Risk Constellation walkthrough"
            className="p-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 hover:text-white border border-gray-800 transition-colors shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Step Navigation Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CONSTELLATION_WALKTHROUGH_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`px-2.5 py-2 rounded-lg border text-left font-mono transition-all ${
                idx === stepIndex
                  ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-sm'
                  : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-700'
              }`}
            >
              <span className="text-[9px] text-cyan-400 font-bold block">
                0{s.stepNumber}
              </span>
              <span className="text-[11px] font-semibold line-clamp-1">
                {s.visualHint === 'TOPOLOGY'
                  ? 'Node Anatomy'
                  : s.visualHint === 'CONTAGION'
                  ? 'Contagion (r)'
                  : s.visualHint === 'CLUSTERING'
                  ? 'Domain Clusters'
                  : 'Drag & Drivers'}
              </span>
            </button>
          ))}
        </div>

        {/* Visual Step Schematic + Explanations */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          {/* Left: Visual Interactive Diagram Card */}
          <div className="md:col-span-5 bg-gray-950 border border-gray-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300">
              <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
                {step.visualHint === 'CONTAGION' ? (
                  <Network size={13} />
                ) : step.visualHint === 'CLUSTERING' ? (
                  <Layers size={13} />
                ) : (
                  <SlidersHorizontal size={13} />
                )}
                Visual Key
              </span>
              <span className="text-gray-500">
                {stepIndex + 1} / {CONSTELLATION_WALKTHROUGH_STEPS.length}
              </span>
            </div>

            {/* Clean SVG Schematic tailored to the active walkthrough step */}
            <svg
              viewBox="0 0 240 165"
              className="w-full h-40 rounded-lg bg-gray-900/70 border border-gray-800/80"
              role="img"
              aria-label={`Diagram illustrating ${step.title}`}
            >
              {step.visualHint === 'CLUSTERING' && (
                <>
                  <circle
                    cx="75"
                    cy="82"
                    r="54"
                    fill="#38bdf8"
                    fillOpacity="0.08"
                    stroke="#38bdf8"
                    strokeDasharray="4 3"
                  />
                  <text x="75" y="22" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontFamily="monospace">
                    AI &amp; Agent Containment
                  </text>
                  <circle
                    cx="172"
                    cy="82"
                    r="48"
                    fill="#34d399"
                    fillOpacity="0.08"
                    stroke="#34d399"
                    strokeDasharray="4 3"
                  />
                  <text x="172" y="28" textAnchor="middle" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                    PQC Enclaves
                  </text>
                </>
              )}

              {/* Edges */}
              <line
                x1="65"
                y1="62"
                x2="165"
                y2="56"
                stroke="#38bdf8"
                strokeWidth={step.visualHint === 'CONTAGION' ? 3 : 2}
              />
              <line
                x1="65"
                y1="62"
                x2="112"
                y2="126"
                stroke="#38bdf8"
                strokeWidth="2.2"
              />
              <line
                x1="165"
                y1="56"
                x2="178"
                y2="126"
                stroke="#475569"
                strokeWidth="1.8"
                strokeDasharray="4 3"
              />

              {step.visualHint === 'CONTAGION' && (
                <g>
                  <rect x="94" y="42" width="44" height="16" rx="4" fill="#082f49" stroke="#38bdf8" />
                  <text x="116" y="53" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="bold" fontFamily="monospace">
                    r=0.91
                  </text>
                  <rect x="52" y="92" width="42" height="15" rx="4" fill="#082f49" stroke="#38bdf8" />
                  <text x="73" y="102" textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                    r=0.79
                  </text>
                </g>
              )}

              {/* Nodes */}
              <g>
                <circle cx="65" cy="62" r="21" fill="#d97706" stroke="#fcd34d" strokeWidth="2" />
                <text x="65" y="65" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" fontFamily="monospace">
                  Δ_drift
                </text>
              </g>
              <g>
                <circle cx="165" cy="56" r="20" fill="#4f46e5" stroke="#ffffff" strokeWidth="2.5" />
                <text x="165" y="59" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                  p(doom)
                </text>
              </g>
              <g>
                <circle cx="112" cy="126" r="18" fill="#4f46e5" stroke="#a5b4fc" strokeWidth="2" />
                <text x="112" y="129" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                  S_sys
                </text>
              </g>
              <g>
                <circle cx="178" cy="126" r="17" fill="#0f766e" stroke="#2dd4bf" strokeWidth="2" />
                <text x="178" y="129" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                  CD-04
                </text>
              </g>
            </svg>

            <button
              type="button"
              data-testid="walkthrough-apply-action-btn"
              onClick={handleApplyLiveAction}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/50 text-cyan-200 text-xs font-mono font-bold transition-colors"
            >
              <Play size={12} />
              <span>{step.action.label}</span>
            </button>

            {appliedStepId === step.id && (
              <div
                data-testid="walkthrough-action-applied"
                className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-300 bg-emerald-950/35 border border-emerald-500/35 px-2.5 py-1.5 rounded-lg"
              >
                <CheckCircle2 size={13} className="shrink-0 text-emerald-400" />
                <span>Applied live state to Risk Constellation graph.</span>
              </div>
            )}
          </div>

          {/* Right: Detailed Narrative & Key Takeaways */}
          <div className="md:col-span-7 bg-gray-950 border border-gray-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles size={16} className="text-cyan-400 shrink-0" />
                <span>{step.title}</span>
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">{step.summary}</p>

              <div className="space-y-2 pt-1">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-300 block">
                  Supervisory &amp; Operational Capabilities
                </span>
                <ul className="space-y-2">
                  {step.highlights.map(item => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-gray-300 bg-gray-900/75 border border-gray-800/90 rounded-lg p-2.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="text-[11px] font-mono text-gray-400 pt-2 border-t border-gray-800 flex items-center justify-between">
              <span>Interactive tip: Try clicking &ldquo;Apply&rdquo; then dragging nodes.</span>
              <span className="text-cyan-400 font-bold">D3 v7 Force</span>
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-800">
          <button
            type="button"
            onClick={() => setStepIndex(prev => clampWalkthroughStep(prev - 1))}
            disabled={isFirst}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-800 text-xs font-mono font-semibold disabled:opacity-40 transition-colors"
          >
            <ChevronLeft size={14} />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-1.5">
            {CONSTELLATION_WALKTHROUGH_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to walkthrough step ${idx + 1}`}
                onClick={() => setStepIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex ? 'w-6 bg-cyan-400' : 'w-2 bg-gray-700 hover:bg-gray-500'
                }`}
              />
            ))}
          </div>

          {isLast ? (
            <button
              type="button"
              data-testid="finish-constellation-walkthrough-btn"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-colors"
            >
              <CheckCircle2 size={14} />
              <span>Finish Tour</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="next-constellation-walkthrough-btn"
              onClick={() => setStepIndex(prev => clampWalkthroughStep(prev + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-colors"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
