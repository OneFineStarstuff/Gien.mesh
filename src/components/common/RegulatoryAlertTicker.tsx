import React, { useState, useEffect, useRef } from 'react';
import { 
  fetchRegulatorySearchGrounding, 
  GroundedRegulatoryUpdate, 
  SearchGroundingResult, 
  STATIC_FALLBACK_UPDATES 
} from '../../services/googleSearchGrounding.ts';
import { 
  Globe2, 
  Sparkles, 
  ExternalLink, 
  ChevronRight, 
  ChevronLeft, 
  Pause, 
  Play, 
  RefreshCw, 
  ShieldCheck, 
  AlertCircle 
} from 'lucide-react';

export interface RegulatoryAlertTickerProps {
  className?: string;
  autoPlayIntervalMs?: number;
  refreshIntervalMs?: number;
}

export const HOURLY_REFRESH_MS = 60 * 60 * 1000;

export const RegulatoryAlertTicker: React.FC<RegulatoryAlertTickerProps> = ({
  className = '',
  autoPlayIntervalMs = 7000,
  refreshIntervalMs = HOURLY_REFRESH_MS,
}) => {
  const [updates, setUpdates] = useState<GroundedRegulatoryUpdate[]>(STATIC_FALLBACK_UPDATES);
  const [groundingQueries, setGroundingQueries] = useState<string[]>([
    'EU AI Act compliance',
    'DORA operational resilience',
    'Global AI governance',
  ]);
  const [lastUpdatedUtc, setLastUpdatedUtc] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [activeModalItem, setActiveModalItem] = useState<GroundedRegulatoryUpdate | null>(null);
  const isMountedRef = useRef(true);

  const loadUpdates = async () => {
    setIsLoading(true);
    try {
      const result = await fetchRegulatorySearchGrounding(
        'EU AI Act compliance DORA digital operational resilience global AI governance 2026'
      );
      if (!isMountedRef.current) return;
      if (result && result.updates && result.updates.length > 0) {
        setUpdates(result.updates);
        if (result.groundingSearchQueries?.length) {
          setGroundingQueries(result.groundingSearchQueries);
        }
        if (result.lastUpdatedUtc) {
          setLastUpdatedUtc(result.lastUpdatedUtc);
        }
      }
    } catch {
      // Keep static fallback
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    void loadUpdates();
    const hourlyTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void loadUpdates();
    }, refreshIntervalMs);
    return () => {
      isMountedRef.current = false;
      clearInterval(hourlyTimer);
    };
  }, [refreshIntervalMs]);

  // Auto-advance ticker (paused when detail modal is open or tab is hidden)
  useEffect(() => {
    if (!isPlaying || updates.length <= 1 || activeModalItem !== null) return;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setCurrentIndex(prev => (prev + 1) % updates.length);
    }, autoPlayIntervalMs);
    return () => clearInterval(interval);
  }, [isPlaying, updates.length, autoPlayIntervalMs, activeModalItem]);

  const currentItem = updates[currentIndex] || updates[0];

  return (
    <div
      data-testid="regulatory-news-ticker"
      className={`bg-gray-900/90 border border-gray-800 rounded-xl p-2.5 sm:px-4 font-mono text-xs flex items-center justify-between gap-3 shadow-lg ${className}`}
    >
      {/* Left Badge */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-bold text-[10px] uppercase tracking-wider">
          <Sparkles size={11} className="text-cyan-400 animate-pulse" />
          <span>Regulatory News Wire</span>
        </span>
        <span className="hidden md:inline text-gray-500">|</span>
      </div>

      {/* Main Ticker Content */}
      <div className="flex-1 min-w-0 flex items-center gap-2 overflow-hidden">
        <span className="text-[10px] px-1.5 py-0.2 rounded bg-gray-800 text-gray-300 border border-gray-750 shrink-0 font-semibold">
          {currentItem.frameworkTag}
        </span>
        <span className="text-[10px] text-cyan-400 font-medium shrink-0 hidden sm:inline">
          [{currentItem.jurisdiction}]
        </span>

        <button
          type="button"
          onClick={() => setActiveModalItem(currentItem)}
          className="text-left text-gray-200 text-xs truncate cursor-pointer hover:text-indigo-300 transition-colors font-sans font-medium flex-1"
          title="Click to view grounded regulatory briefing details"
        >
          {currentItem.title}
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1.5 shrink-0 text-gray-400">
        <span className="text-[10px] text-gray-400 hidden xl:inline tabular-nums" title={lastUpdatedUtc || undefined}>
          1h sync · {currentIndex + 1}/{updates.length}
        </span>

        <button
          type="button"
          onClick={() => setCurrentIndex(prev => (prev - 1 + updates.length) % updates.length)}
          aria-label="Previous regulatory update"
          className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
          title="Previous update"
        >
          <ChevronLeft size={14} />
        </button>

        <button
          type="button"
          onClick={() => setIsPlaying(!isPlaying)}
          aria-label={isPlaying ? 'Pause regulatory ticker' : 'Resume regulatory ticker'}
          className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
          title={isPlaying ? 'Pause ticker' : 'Resume ticker'}
        >
          {isPlaying ? <Pause size={12} /> : <Play size={12} className="text-emerald-400" />}
        </button>

        <button
          type="button"
          onClick={() => setCurrentIndex(prev => (prev + 1) % updates.length)}
          aria-label="Next regulatory update"
          className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
          title="Next update"
        >
          <ChevronRight size={14} />
        </button>

        <button
          type="button"
          onClick={() => { void loadUpdates(); }}
          disabled={isLoading}
          aria-label="Refresh regulatory news feed"
          className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
          title="Refresh regulatory wire from Gemini search grounding"
        >
          <RefreshCw size={12} className={isLoading ? 'animate-spin text-indigo-400' : ''} />
        </button>
      </div>

      {/* Modal Detail Dialog */}
      {activeModalItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeModalItem.title}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div className="bg-gray-950 border border-indigo-500/40 rounded-2xl w-full max-w-lg p-5 space-y-4 shadow-2xl font-sans text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-gray-800 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold uppercase">
                    {activeModalItem.frameworkTag}
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400">
                    {activeModalItem.jurisdiction}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white tracking-tight">
                  {activeModalItem.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close regulatory briefing dialog"
                onClick={() => setActiveModalItem(null)}
                className="text-gray-400 hover:text-white text-xs font-mono p-1 rounded"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs font-sans text-gray-300 leading-relaxed">
              <p>{activeModalItem.summary}</p>
            </div>

            {groundingQueries.length > 0 && (
              <div className="p-2.5 rounded-lg bg-gray-900/70 border border-gray-800 space-y-1">
                <span className="text-[10px] font-mono text-gray-400 uppercase font-bold block">
                  Gemini Search Grounding Queries
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {groundingQueries.map((q) => (
                    <span
                      key={q}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-black border border-gray-800 text-cyan-300"
                    >
                      {q}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-gray-800/80 flex items-center justify-between text-[11px] font-mono text-gray-400">
              <span>Source: <strong className="text-white">{activeModalItem.source}</strong></span>
              {activeModalItem.url && (
                <a
                  href={activeModalItem.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 hover:underline"
                >
                  <span>Official Bulletin</span>
                  <ExternalLink size={11} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const RegulatoryNewsTicker = RegulatoryAlertTicker;
