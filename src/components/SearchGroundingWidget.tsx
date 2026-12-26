import React, { useState } from 'react';
import { Search, Sparkles, Globe, ExternalLink, Loader2 } from 'lucide-react';

export const SearchGroundingWidget: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ text: string; sources: any[] } | null>(null);

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/search-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery }),
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      setResult({ text: 'Failed to fetch live search grounding data.', sources: [] });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 my-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
          <Globe className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            Live Google Search Grounding
            <span className="text-[10px] bg-blue-100/80 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Gemini 3.5 Flash</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Query real-time university admission deadlines, scholarship portals, and visa updates.</p>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="e.g. Fulbright scholarship deadline 2026 or Oxford computer science admissions requirement"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(query)}
            className="w-full bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl pl-10 pr-4 py-3 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
          />
        </div>
        <button
          onClick={() => handleSearch(query)}
          disabled={loading || !query.trim()}
          className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Search Live
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 self-center">Popular:</span>
        {[
          'Fulbright US Student Program deadline',
          'Chevening Scholarship requirements UK',
          'HEC Overseas scholarship Pakistan',
          'SAT test dates 2026 international'
        ].map((preset, idx) => (
          <button
            key={idx}
            onClick={() => {
              setQuery(preset);
              handleSearch(preset);
            }}
            className="text-xs px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 hover:text-blue-700 text-slate-700 dark:text-slate-300 font-medium transition-all cursor-pointer"
          >
            {preset}
          </button>
        ))}
      </div>

      {result && (
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-4 animate-fadeIn">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">Grounded Search Results</h4>
          <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap font-normal">
            {result.text}
          </div>
          {result.sources && result.sources.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase">Verified Sources</p>
              <div className="flex flex-wrap gap-2">
                {result.sources.map((src: any, idx: number) => {
                  const web = src.web;
                  if (!web) return null;
                  return (
                    <a
                      key={idx}
                      href={web.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1.5 transition-all shadow-2xs"
                    >
                      <ExternalLink className="w-3 h-3" />
                      {web.title || web.uri}
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
