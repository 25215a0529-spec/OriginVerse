import { useState, useEffect } from 'react';

const SUGGESTIONS = ['Internet', 'Democracy', 'Robot', 'Printing press'];

function App() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [recent, setRecent] = useState([]);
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

  const runSearch = async (term) => {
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
        loadRecent();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setError('Could not connect to the backend server. Make sure server.js is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch(query);
  };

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
            className="flex-1 px-4 py-3.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-semibold transition cursor-pointer"
          >
            {loading ? 'Tracing origin...' : 'Search'}
          </button>
        </form>

        {/* Quick Suggestions */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          <span className="text-xs text-slate-500 mr-1">Try:</span>
          {SUGGESTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setQuery(item);
                runSearch(item);
              }}
              className="px-3 py-1 text-xs rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:border-indigo-500 hover:text-white transition cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-900 text-red-200 text-sm mb-6">
            {error}
          </div>
        )}

        {/* Result Card */}
        {result && (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 sm:p-8 shadow-2xl mb-12 space-y-8">
            {/* Overview */}
            <div className="flex flex-col-reverse sm:flex-row gap-6 items-start">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 mb-1">
                  <h2 className="text-2xl font-bold text-white">
                    {result.title}
                  </h2>
                  {result.originYear && (
                    <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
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
                    className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition"
                  >
                    Read full source on Wikipedia →
                  </a>
                )}
              </div>

              {result.thumbnail && (
                <img
                  src={result.thumbnail}
                  alt={result.title}
                  className="w-full sm:w-44 h-44 rounded-xl object-cover border border-slate-800 shrink-0"
                />
              )}
            </div>

            {/* Word Origin / Etymology */}
            {result.etymology && (
              <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-900/50">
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
                    <div key={`${item.year}-${idx}`} className="relative">
                      <span className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-indigo-500 ring-4 ring-slate-900" />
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
                      className="px-3.5 py-1.5 text-xs font-medium rounded-full bg-slate-800/80 border border-slate-700 text-slate-200 hover:bg-indigo-600 hover:border-indigo-500 hover:text-white transition cursor-pointer"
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
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-4">
              Recent Discoveries
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recent.map((item) => (
                <button
                  key={item._id || item.title}
                  type="button"
                  onClick={() => {
                    setQuery(item.title);
                    setResult(item);
                    setError('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-indigo-500 text-left transition cursor-pointer"
                >
                  {item.thumbnail ? (
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-800"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-slate-800 flex items-center justify-center text-indigo-400 font-bold shrink-0">
                      {item.title.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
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
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;