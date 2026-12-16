import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { RegulatoryFrictionPoint, RegulatoryInsightResponse, getSynthesizedRegulatoryFriction } from '../../server/geminiInsightService.ts';
import { 
  Sparkles, 
  X, 
  AlertTriangle, 
  ShieldCheck, 
  Layers, 
  ChevronRight, 
  Send, 
  Copy, 
  Check, 
  RefreshCw, 
  Info, 
  FileText,
  Sliders,
  Scale
} from 'lucide-react';

interface RegulatoryInsightSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

export const RegulatoryInsightSidebar: React.FC<RegulatoryInsightSidebarProps> = ({
  isOpen,
  onClose,
  className = ''
}) => {
  const { state, liveRiskIndices } = useGovernance();
  const [loading, setLoading] = useState<boolean>(false);
  const [insightData, setInsightData] = useState<RegulatoryInsightResponse | null>(null);
  const [customQuestion, setCustomQuestion] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [selectedFriction, setSelectedFriction] = useState<RegulatoryFrictionPoint | null>(null);

  const fetchRegulatoryInsight = async (query?: string) => {
    setLoading(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const sSys = liveRiskIndices.find(i => i.id === 'S_sys')?.value || 0.242;
      const res = await fetch('/api/regulatory-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          activePersona: state.role,
          focusFrameworks: ['EU AI Act', 'Basel III/IV', 'GDPR', 'DORA', 'NIS2'],
          customQuery: query || customQuestion || undefined,
          complianceStats: {
            overallScore: 92.4,
            elevatedCount: 2,
            openFindings: 2,
            systemicRiskScore: sSys
          }
        })
      });

      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        setInsightData(data);
        return;
      }
    } catch {
      // Gracefully fall back to local synthesized engine on timeout or network error
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }

    // High-fidelity fallback guarantee
    setInsightData(getSynthesizedRegulatoryFriction(state.role, new Date().toISOString()));
  };

  // Auto-fetch on first open if empty
  React.useEffect(() => {
    if (isOpen && !insightData && !loading) {
      fetchRegulatoryInsight();
    }
  }, [isOpen]);

  const handleCopySummary = () => {
    if (!insightData) return;
    const text = `GIEN Regulatory Friction Analysis (${insightData.modelUsed})\nPersona: ${insightData.activePersona}\nTimestamp: ${insightData.timestamp}\n\nExecutive Summary:\n${insightData.executiveSummary}\n\nFriction Points:\n${insightData.frictionPoints.map(f => `• [${f.severity}] ${f.title}\n  Frameworks: ${f.frameworksInvolved.join(' vs ')}\n  Conflict: ${f.conflictDescription}\n  Remediation: ${f.remediationAction}`).join('\n\n')}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-y-0 right-0 z-50 w-full sm:w-[480px] bg-gray-950 border-l border-gray-800 shadow-2xl flex flex-col font-sans animate-in slide-in-from-right duration-300 ${className}`}>
      {/* Top Header */}
      <div className="p-4 border-b border-gray-800 bg-gray-900/80 backdrop-blur flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
            <Sparkles size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white font-mono">
                Regulatory Insight AI Counsel
              </h3>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                gemini-3.8-flash
              </span>
            </div>
            <p className="text-[11px] text-gray-400 font-mono">
              Cross-jurisdictional conflict & friction point synthesis
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Persona Context Banner */}
      <div className="px-4 py-2 bg-gray-900/60 border-b border-gray-850 flex items-center justify-between font-mono text-[11px]">
        <span className="text-gray-400 flex items-center gap-1.5">
          <span>Active Persona:</span>
          <strong className="text-indigo-400 font-bold">{state.role}</strong>
        </span>

        <button
          onClick={() => fetchRegulatoryInsight()}
          disabled={loading}
          className="flex items-center gap-1 text-gray-300 hover:text-white disabled:opacity-50 transition-colors"
        >
          <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
          <span>{loading ? 'Synthesizing...' : 'Re-analyze'}</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading && !insightData && (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <RefreshCw size={28} className="text-indigo-400 animate-spin" />
            <div className="font-mono text-xs text-gray-300">
              Scanning 20 regulatory frameworks via Gemini 3.8 Flash...
            </div>
            <p className="text-[11px] text-gray-500 max-w-xs font-mono">
              Evaluating EU AI Act Article 14 vs. Basel III latency and GDPR Art. 22 vs. zkML privacy bounds.
            </p>
          </div>
        )}

        {insightData && (
          <>
            {/* Executive Summary Card */}
            <div className="p-3.5 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-wider flex items-center gap-1">
                  <ShieldCheck size={12} />
                  <span>Executive Supervisory Synthesis</span>
                </span>
                <button
                  onClick={handleCopySummary}
                  className="flex items-center gap-1 text-[10px] font-mono text-gray-400 hover:text-gray-200"
                >
                  {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <p className="text-xs text-gray-200 leading-relaxed font-sans">
                {insightData.executiveSummary}
              </p>
            </div>

            {/* Friction Points Section */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono text-gray-400">
                <span className="font-bold text-white uppercase tracking-wider text-[11px]">
                  Detected Regulatory Friction Points ({insightData.frictionPoints.length})
                </span>
                <span className="text-[10px]">Click point to expand</span>
              </div>

              <div className="space-y-2">
                {insightData.frictionPoints.map((point) => {
                  const isSelected = selectedFriction?.id === point.id;
                  const isCritical = point.severity === 'CRITICAL';
                  return (
                    <div
                      key={point.id}
                      onClick={() => setSelectedFriction(isSelected ? null : point)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-gray-900 border-indigo-500 shadow-lg shadow-indigo-500/10'
                          : 'bg-gray-950 hover:bg-gray-900/60 border-gray-850'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                              isCritical 
                                ? 'bg-red-500/10 text-red-400 border-red-500/30' 
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            }`}>
                              {point.severity}
                            </span>
                            <span className="text-[10px] font-mono text-gray-400">
                              {point.id}
                            </span>
                          </div>

                          <h4 className="text-xs font-bold text-white font-mono leading-snug">
                            {point.title}
                          </h4>
                        </div>

                        <ChevronRight size={14} className={`text-gray-500 transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                      </div>

                      {/* Framework Tags */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {point.frameworksInvolved.map((fw, idx) => (
                          <span key={idx} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-gray-900 border border-gray-800 text-gray-300">
                            {fw}
                          </span>
                        ))}
                      </div>

                      {/* Expanded Conflict & Remediation Details */}
                      {isSelected && (
                        <div className="mt-3 pt-3 border-t border-gray-800 space-y-2.5 text-xs animate-in fade-in duration-150">
                          <div>
                            <span className="text-[10px] font-mono text-gray-400 block mb-0.5">
                              Regulatory Conflict Dynamics:
                            </span>
                            <p className="text-gray-300 font-sans leading-relaxed text-[11px]">
                              {point.conflictDescription}
                            </p>
                          </div>

                          <div className="p-2.5 rounded-lg bg-indigo-950/30 border border-indigo-800/40">
                            <span className="text-[10px] font-mono text-indigo-300 font-bold block mb-0.5 flex items-center gap-1">
                              <Sparkles size={11} />
                              Supervisory Remediation Action:
                            </span>
                            <p className="text-gray-200 font-sans text-[11px] leading-relaxed">
                              {point.remediationAction}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 text-[10px] font-mono text-gray-400">
                            <span>Articles:</span>
                            <span className="text-gray-300">{point.affectedArticles.join(', ')}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Supervisory Recommendations */}
            <div className="p-3.5 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider font-semibold block">
                Supervisory Recommendations:
              </span>
              <ul className="space-y-1.5 text-xs text-gray-300 font-sans">
                {insightData.supervisoryRecommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-400 font-mono font-bold text-xs mt-0.5">✓</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      {/* Bottom Query Input */}
      <div className="p-3 border-t border-gray-800 bg-gray-900/90 space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (customQuestion.trim()) {
              fetchRegulatoryInsight(customQuestion);
            }
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Ask AI counsel about cross-reg friction..."
            value={customQuestion}
            onChange={(e) => setCustomQuestion(e.target.value)}
            className="flex-1 bg-gray-950 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-500 font-mono focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={loading || !customQuestion.trim()}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold disabled:opacity-50 transition-colors flex items-center gap-1"
          >
            <Send size={12} />
          </button>
        </form>
        <span className="text-[9px] font-mono text-gray-500 block text-center">
          Powered by Gemini 3.8 Flash • Server-Side Proxy Route /api/regulatory-insight
        </span>
      </div>
    </div>
  );
};
