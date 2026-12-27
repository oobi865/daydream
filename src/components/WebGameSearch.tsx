import { useState, type FormEvent } from 'react';
import { ExternalLink, Globe, Loader2, Search, TrendingUp, Wand2 } from 'lucide-react';
import type { WebGameSearchResponse } from '../types';

interface WebGameSearchProps {
  onBuildInspired: (prompt: string, titleHint: string) => void;
}

const POPULAR_TOPICS = [
  { label: 'Popular Right Now', query: '', popular: true },
  { label: 'Top Indie Games', query: 'most popular indie games right now', popular: false },
  { label: 'Free Browser Games', query: 'best free browser games online', popular: false },
  { label: 'Multiplayer Co-op', query: 'popular multiplayer co-op games', popular: false },
  { label: 'Mobile Arcade Hits', query: 'most popular mobile arcade games', popular: false },
  { label: 'Strategy Classics', query: 'best strategy games of all time', popular: false },
];

export function WebGameSearch({ onBuildInspired }: WebGameSearchProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<WebGameSearchResponse | null>(null);

  const runSearch = async (searchText: string, isPopular = false) => {
    const clean = searchText.trim();
    if (!isPopular && clean.length < 2) {
      setError('Enter a game name or genre to search on Google.');
      return;
    }

    setLoading(true);
    setError(null);
    if (!isPopular) setQuery(clean);

    try {
      const response = await fetch('/api/games/search-web', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean, popular: isPopular }),
      });

      const json = await response.json();
      if (!response.ok) {
        throw new Error(json?.error || 'Could not complete Google search. Please try again.');
      }
      setData(json as WebGameSearchResponse);
    } catch (err: any) {
      setError(err?.message || 'Unable to search Google right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(query, false);
  };

  return (
    <div className="space-y-8">
      {/* Search bar panel */}
      <div className="p-5 sm:p-6 bg-[#09152B] border border-sky-200/16 space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-sky-300">
            <Globe className="w-3.5 h-3.5" />
            Live Google Search
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
            Find any game or trending hit on Google
          </h2>
          <p className="text-sm text-slate-300">
            Look up any video game across PC, console, mobile, or browser—then view live sources
            or build your own playable Daydream version inspired by it.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Search any game on Google... e.g. Minecraft, Balatro, Hollow Knight, popular racing games"
              className="w-full pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-400 bg-[#050C1B] border border-sky-200/20 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:bg-blue-900/70 disabled:cursor-wait transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Search Google
              </>
            )}
          </button>
        </form>

        {/* Quick popular queries */}
        <div className="pt-2 border-t border-sky-200/10 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 mr-1">
            <TrendingUp className="w-3.5 h-3.5 text-sky-300" />
            Quick searches:
          </span>
          {POPULAR_TOPICS.map((topic) => (
            <button
              key={topic.label}
              type="button"
              disabled={loading}
              onClick={() => runSearch(topic.query, topic.popular)}
              className="px-3 py-1.5 text-xs font-medium text-sky-100 bg-[#0D1E3D] hover:bg-blue-600 border border-sky-200/16 transition-colors whitespace-nowrap"
            >
              {topic.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 text-xs text-red-200 bg-red-950/55 border border-red-400/35">
            {error}
          </div>
        )}
      </div>

      {/* Empty prompt state */}
      {!data && !loading && !error && (
        <div className="p-10 bg-[#09152B] border border-sky-200/12 text-center space-y-4">
          <p className="text-sm text-slate-300 max-w-lg mx-auto">
            Search any title by name, or load the most popular games trending on Google right now.
          </p>
          <button
            type="button"
            onClick={() => runSearch('', true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors"
          >
            <TrendingUp className="w-4 h-4" />
            Load Popular Games on Google
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-52 p-5 bg-[#09152B] border border-sky-200/12 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-3 w-28 bg-blue-900/55" />
                <div className="h-5 w-44 bg-blue-800/55" />
                <div className="h-3 w-full bg-blue-900/40" />
                <div className="h-3 w-4/5 bg-blue-900/40" />
              </div>
              <div className="h-8 w-full bg-blue-900/45" />
            </div>
          ))}
        </div>
      )}

      {/* Search results */}
      {data && !loading && (
        <div className="space-y-8">
          <div className="space-y-1.5 border-b border-sky-200/12 pb-4">
            <div className="text-xs text-sky-300">
              Google Search results for “{data.query}”
            </div>
            {data.summary && (
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-3xl">
                {data.summary}
              </p>
            )}
          </div>

          {data.results.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.results.map((game, idx) => (
                <article
                  key={`${game.title}-${idx}`}
                  className="flex flex-col justify-between p-5 bg-[#09152B] border border-sky-200/14 hover:border-sky-300/40 transition-colors gap-5"
                >
                  <div className="space-y-2.5">
                    <div className="text-xs text-sky-300/90">
                      {game.genre}
                      {game.year ? ` · ${game.year}` : ''}
                    </div>
                    <h3 className="font-display text-xl font-bold tracking-tight text-white">
                      {game.title}
                    </h3>
                    <div className="text-xs text-slate-400">
                      {game.developer} · {game.platforms}
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {game.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-sky-200/10 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onBuildInspired(game.remixPrompt, game.title)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Make Inspired Game
                    </button>

                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(game.title + ' game')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-sky-100 bg-[#0D1E3D] hover:bg-[#143063] border border-sky-200/18 transition-colors whitespace-nowrap"
                    >
                      Google
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Grounded Google Search sources */}
          {data.sources.length > 0 && (
            <div className="p-5 bg-[#071124] border border-sky-200/12 space-y-3">
              <div className="text-xs font-medium text-sky-300">
                Sources from Google Search
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {data.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-sky-200 underline decoration-sky-400/30 underline-offset-4 transition-colors max-w-xs truncate"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0 text-sky-300" />
                    <span className="truncate">{src.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
