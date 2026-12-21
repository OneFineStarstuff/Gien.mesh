import React, { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  Globe2,
  RefreshCw,
  Search,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import {
  fetchRegulatorySearchGrounding,
  SearchGroundingResult,
} from '../../services/googleSearchGrounding.ts';

const PRESET_QUERIES = [
  {
    id: 'eu-ai-act',
    label: 'EU AI Act',
    query: 'EU AI Act Regulation (EU) 2024/1689 Annex IV high-risk compliance updates',
  },
  {
    id: 'nist-ai-rmf',
    label: 'NIST AI RMF',
    query: 'NIST AI RMF AI 600-1 SP 800-218A generative AI security updates',
  },
  {
    id: 'nist-pqc',
    label: 'NIST PQC FIPS',
    query: 'NIST FIPS 203 FIPS 204 FIPS 205 ML-DSA-65 post-quantum cryptography guidance',
  },
  {
    id: 'dora-tlpt',
    label: 'DORA & TLPT',
    query: 'DORA Regulation (EU) 2022/2554 TLPT ICT third-party risk technical standards',
  },
] as const;

export const RegulatorySearchGroundingPanel: React.FC = () => {
  const [activePreset, setActivePreset] = useState<string>('eu-ai-act');
  const [queryInput, setQueryInput] = useState<string>(PRESET_QUERIES[0].query);
  const [result, setResult] = useState<SearchGroundingResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runSearch = useCallback(async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchRegulatorySearchGrounding(trimmed);
      setResult(data);
    } catch {
      setErrorMsg('Unable to refresh regulatory search grounding feed right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runSearch(PRESET_QUERIES[0].query);
  }, [runSearch]);

  const handlePresetClick = (presetId: string, queryText: string) => {
    setActivePreset(presetId);
    setQueryInput(queryText);
    void runSearch(queryText);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActivePreset('custom');
    void runSearch(queryInput);
  };

  const isLiveGrounded = result?.sourceMode === 'GEMINI_SEARCH_GROUNDING';

  return (
    <section
      data-testid="regulatory-search-grounding-panel"
      aria-label="Real-Time Regulatory Search Grounding Panel"
      className="bg-gray-900/90 border border-gray-800 rounded-xl overflow-hidden shadow-xl"
    >
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-gray-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Globe2 size={17} className="text-cyan-400 shrink-0" />
            <h2 className="text-base font-bold text-white tracking-tight">
              Regulatory Search Grounding (NIST &amp; EU AI Act)
            </h2>
            <span
              data-testid="grounding-source-mode-badge"
              className={`text-[10px] font-mono px-2 py-0.5 rounded border inline-flex items-center gap-1 uppercase font-bold ${
                isLiveGrounded
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
              }`}
            >
              {isLiveGrounded ? (
                <>
                  <Sparkles size={10} />
                  <span>Google Search Grounded</span>
                </>
              ) : (
                <>
                  <BookOpen size={10} />
                  <span>Curated Corpus Fallback</span>
                </>
              )}
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono">
            Fetch authoritative NIST AI RMF, PQC FIPS, EU AI Act, and DORA updates with clickable source citations via server-side Google Search grounding.
          </p>
        </div>

        <button
          type="button"
          data-testid="grounding-refresh-btn"
          onClick={() => void runSearch(queryInput)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 disabled:opacity-50 text-indigo-200 border border-indigo-500/40 text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>{loading ? 'Fetching…' : 'Refresh Feed'}</span>
        </button>
      </div>

      {/* Query Bar & Preset Chips */}
      <div className="p-4 sm:px-5 bg-gray-950/60 border-b border-gray-800/80 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_QUERIES.map(preset => (
            <button
              key={preset.id}
              type="button"
              data-testid={`grounding-preset-${preset.id}`}
              onClick={() => handlePresetClick(preset.id, preset.query)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap ${
                activePreset === preset.id
                  ? 'bg-cyan-600 text-white border-cyan-400'
                  : 'bg-gray-900 text-gray-300 border-gray-800 hover:border-cyan-500/40'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              data-testid="grounding-query-input"
              value={queryInput}
              onChange={e => setQueryInput(e.target.value)}
              placeholder="Search NIST AI RMF, EU AI Act, DORA, ISO/IEC 42001…"
              className="w-full bg-gray-900 border border-gray-800 focus:border-cyan-500/60 rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white placeholder-gray-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Search Updates
          </button>
        </form>
      </div>

      {/* Results List */}
      <div className="p-4 sm:p-5 space-y-3">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-950/30 border border-red-500/40 text-xs font-mono text-red-200">
            {errorMsg}
          </div>
        )}

        {loading && !result ? (
          <div className="py-8 text-center text-xs font-mono text-gray-400">
            Querying authoritative NIST &amp; EU AI Act regulatory updates…
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(result?.updates || []).map((item, idx) => (
              <article
                key={`${item.title}-${idx}`}
                data-testid="grounding-update-card"
                className="p-4 rounded-xl bg-gray-950 border border-gray-800 hover:border-cyan-500/40 transition-colors flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-semibold">
                      {item.frameworkTag}
                    </span>
                    <span className="text-gray-400">{item.timestamp} · {item.jurisdiction}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-800/80 flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-gray-400 truncate">{item.source}</span>
                  {item.url && /^https?:\/\//i.test(item.url) && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-semibold shrink-0"
                    >
                      <span>Source</span>
                      <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {result?.lastUpdatedUtc && (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-gray-500">
            <span>Last updated: {result.lastUpdatedUtc}</span>
            <span>
              Queries: {(result.groundingSearchQueries || []).slice(0, 2).join(' · ')}
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
