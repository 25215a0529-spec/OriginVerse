import { useState, useEffect } from 'react';
import KnowledgeGraph from './KnowledgeGraph';

const SUGGESTIONS = ['Internet', 'Democracy', 'Robot', 'Printing press'];

function App() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [recent, setRecent] = useState([]);
  const [filter, setFilter] = useState('');
  const [trail, setTrail] = useState([]);
  const [showGraph, setShowGraph] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadRecent = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/discoveries');
      if (res.ok) {
        const data = await res.json();
        setRecent(data);
      }
    } catch {
      // Silently ignore if backend is temporarily offline
    }
  };

  useEffect(() => {
    loadRecent();
  }, []);

  const addToTrail = (title, fromTrailIndex = null) => {
    setTrail((prev) => {
      if (fromTrailIndex !== null) {
        return prev.slice(0, fromTrailIndex + 1);
      }
      if (prev[prev.length - 1]?.toLowerCase() === title.toLowerCase()) {
        return prev;
      }
      const existingIndex = prev.findIndex((t) => t.toLowerCase() === title.toLowerCase());
      if (existingIndex !== -1) {
        return prev.slice(0, existingIndex + 1);
      }
      return [...prev, title];
    });
  };

  const runSearch = async (term, fromTrailIndex = null) => {
    const trimmed = term.trim();
    if (!trimmed) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch(`http://localhost:5000/api/search?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not find that topic.');
      } else {
        setResult(data);
        addToTrail(data.title, fromTrailIndex);
        loadRecent();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setError('Could not connect to the backend server. Make sure server.js is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e, id, title) => {
    e.stopPropagation();
    try {
      const res = await fetch(`http://localhost:5000/api/discoveries/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setRecent((prev) => prev.filter((item) => item._id !== id));
        if (result?._id === id) {
          setResult(null);
        }
        setTrail((prev) => prev.filter((t) => t.toLowerCase() !== title.toLowerCase()));
      }
    } catch {
      setError('Could not delete that discovery.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch(query);
  };

  const filteredRecent = recent.filter(
    (item) =>
      item.title.toLowerCase().includes(filter.toLowerCase()) ||
      item.description?.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-16">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <span className="inline-block text-xs font-semibold tracking-[0.25em] uppercase text-indigo-400 mb-3">
            Knowledge Discovery Platform
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white mb-3">
            ORIGINVERSE
          </h1>
          <p className="text-slate-400 text-lg">
            Discover where everything begins.
          </p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a word, invention, idea or concept..."
            className="flex-1 px-4 py-3.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 transition-all duration-200 hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-semibold transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-lg hover:shadow-indigo-500/30 active:translate-y-0 active:scale-100 cursor-pointer"
          >
            {loading ? 'Tracing origin...' : 'Search'}
          </button>
        </form>

        {/* Quick Suggestions */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          <span className="text-xs text-slate-500 mr-1">Try:</span>
          {SUGGESTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setQuery(item);
                runSearch(item);
              }}
              className="px-3 py-1 text-xs rounded-full bg-slate-900 border border-slate-800 text-slate-300 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 hover:border-indigo-500 hover:text-white hover:shadow-md hover:shadow-indigo-500/20 cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>

        {/* Breadcrumb Journey Trail */}
        {trail.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mb-8 px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800/80 transition-all duration-200 hover:border-slate-700">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-2">
              Journey:
            </span>
            {trail.map((step, idx) => {
              const isCurrent = idx === trail.length - 1;
              return (
                <div key={`${step}-${idx}`} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => {
                      setQuery(step);
                      runSearch(step, idx);
                    }}
                    className={`text-xs px-2.5 py-1 rounded-md transition-all duration-200 ease-out ${
                      isCurrent
                        ? 'bg-indigo-600/20 text-indigo-300 font-semibold border border-indigo-500/30 cursor-default'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800 hover:-translate-y-0.5 hover:scale-105 hover:shadow-sm hover:shadow-indigo-500/20 cursor-pointer'
                    }`}
                  >
                    {step}
                  </button>
                  {!isCurrent && <span className="text-slate-600 text-xs">→</span>}
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => setTrail([])}
              className="ml-auto text-[11px] text-slate-500 hover:text-red-400 transition-all duration-200 hover:scale-105 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}

        {/* Knowledge Graph Toggle */}
        {recent.length > 0 && (
          <div className="flex justify-center mb-6">
            <button
              type="button"
              onClick={() => setShowGraph((prev) => !prev)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full border transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 hover:shadow-lg hover:shadow-indigo-500/25 cursor-pointer ${
                showGraph
                  ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-indigo-500 hover:text-white'
              }`}
            >
              {showGraph ? 'Hide Knowledge Graph' : `View Knowledge Graph (${recent.length} topics)`}
            </button>
          </div>
        )}

        {/* Interactive Knowledge Graph */}
        {showGraph && (
          <KnowledgeGraph
            discoveries={recent}
            activeTitle={result?.title}
            onSelectTopic={(topic) => {
              setQuery(topic);
              runSearch(topic);
            }}
          />
        )}

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-900 text-red-200 text-sm mb-6">
            {error}
          </div>
        )}

        {/* Result Card */}
        {result && (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 sm:p-8 shadow-2xl mb-12 space-y-8 transition-all duration-300 ease-out hover:border-indigo-500/40 hover:shadow-indigo-500/10">
            {/* Overview */}
            <div className="flex flex-col-reverse sm:flex-row gap-6 items-start">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 mb-1">
                  <h2 className="text-2xl font-bold text-white">
                    {result.title}
                  </h2>
                  {result.originYear && (
                    <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 transition-all duration-200 hover:scale-105 hover:bg-indigo-500/30">
                      Earliest key date: {result.originYear}
                    </span>
                  )}
                </div>
                <p className="text-sm text-indigo-300 italic mb-4">
                  {result.description}
                </p>
                <p className="text-slate-300 leading-relaxed mb-5">
                  {result.extract}
                </p>
                {result.sourceUrl && (
                  <a
                    href={result.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition-all duration-200 hover:translate-x-1"
                  >
                    Read full source on Wikipedia →
                  </a>
                )}
              </div>

              {result.thumbnail && (
                <img
                  src={result.thumbnail}
                  alt={result.title}
                  className="w-full sm:w-44 h-44 rounded-xl object-cover border border-slate-800 shrink-0 transition-all duration-300 ease-out hover:scale-105 hover:shadow-xl hover:shadow-indigo-500/20 hover:border-indigo-500/50"
                />
              )}
            </div>

            {/* Word Origin / Etymology */}
            {result.etymology && (
              <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-900/50 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.01] hover:border-indigo-500/60 hover:bg-indigo-950/50 hover:shadow-lg hover:shadow-indigo-500/15">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-400 mb-2">
                  Etymology &amp; Word Origin
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {result.etymology}
                </p>
              </div>
            )}

            {/* Origin Timeline */}
            {result.timeline && result.timeline.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-5">
                  Origin Timeline
                </h3>
                <div className="relative border-l border-slate-800 ml-2 pl-6 space-y-5">
                  {result.timeline.map((item, idx) => (
                    <div
                      key={`${item.year}-${idx}`}
                      className="group relative p-3 -ml-3 rounded-xl transition-all duration-200 ease-out hover:bg-slate-800/50 hover:translate-x-1.5 hover:shadow-md hover:shadow-indigo-500/10"
                    >
                      <span className="absolute -left-[19px] top-4 w-3 h-3 rounded-full bg-indigo-500 ring-4 ring-slate-900 transition-all duration-200 group-hover:scale-125 group-hover:bg-indigo-400" />
                      <div className="text-xs font-bold text-indigo-400 mb-1">
                        {item.year}
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {item.event}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Related Concepts / Rabbit Hole */}
            {result.related && result.related.length > 0 && (
              <div className="pt-4 border-t border-slate-800">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">
                  Explore Connected Concepts
                </h3>
                <div className="flex flex-wrap gap-2">
                  {result.related.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => {
                        setQuery(topic);
                        runSearch(topic);
                      }}
                      className="px-3.5 py-1.5 text-xs font-medium rounded-full bg-slate-800/80 border border-slate-700 text-slate-200 transition-all duration-200 ease-out hover:-translate-y-1 hover:scale-105 hover:bg-indigo-600 hover:border-indigo-400 hover:text-white hover:shadow-lg hover:shadow-indigo-500/30 active:translate-y-0 active:scale-100 cursor-pointer"
                    >
                      {topic} →
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Recent Discoveries from MongoDB */}
        {recent.length > 0 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                Recent Discoveries ({filteredRecent.length})
              </h3>
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter saved topics..."
                className="sm:w-56 px-3 py-1.5 text-xs rounded-lg bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-500 transition-all duration-200 hover:border-slate-600 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {filteredRecent.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No saved discoveries match "{filter}".
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredRecent.map((item) => (
                  <div
                    key={item._id || item.title}
                    onClick={() => {
                      setQuery(item.title);
                      setResult(item);
                      addToTrail(item.title);
                      setError('');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group relative flex items-center gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-left transition-all duration-200 ease-out hover:-translate-y-1.5 hover:scale-[1.02] hover:bg-slate-900 hover:border-indigo-500 hover:shadow-xl hover:shadow-indigo-500/20 hover:z-10 cursor-pointer"
                  >
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-800 transition-transform duration-200 group-hover:scale-110"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-slate-800 flex items-center justify-center text-indigo-400 font-bold shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white">
                        {item.title.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 pr-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {item.title}
                        </span>
                        {item.originYear && (
                          <span className="text-[10px] font-semibold text-indigo-400 shrink-0">
                            {item.originYear}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {item.description}
                      </div>
                    </div>
                    {item._id && (
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, item._id, item.title)}
                        title="Delete discovery"
                        className="absolute top-2.5 right-2.5 w-6 h-6 rounded-md flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-red-950/50 transition-all duration-200 hover:scale-125 cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;