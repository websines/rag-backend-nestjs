"use client";

import { useQuery } from "@/hooks/useQuery";
import { SourceChunk } from "@/types";

export function QueryPanel() {
  const {
    query,
    answer,
    sources,
    isLoading,
    error,
    topK,
    setQuery,
    setTopK,
    executeQuery,
    clear,
  } = useQuery();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeQuery();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Query Documents
      </h2>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Your Question
          </label>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a question about your documents..."
            className="w-full p-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
          />
        </div>
        <div className="flex items-center gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Top K Results
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              className="w-20 p-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="mt-5 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? "Searching..." : "Search"}
          </button>
          <button
            type="button"
            onClick={clear}
            className="mt-5 px-6 py-2 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
          >
            Clear
          </button>
        </div>
      </form>
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm">
          {error}
        </div>
      )}
      {answer && (
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Answer
            </h3>
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-zinc-800 dark:text-zinc-200 leading-relaxed">
              {answer}
            </div>
          </div>
          {sources.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Sources
              </h3>
              <div className="space-y-3">
                {sources.map((source, index) => (
                  <SourceCard key={source.chunkId} source={source} index={index} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SourceCard({ source, index }: { source: SourceChunk; index: number }) {
  return (
    <div className="p-3 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Source {index + 1}
        </span>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          Score: {(source.score * 100).toFixed(0)}%
        </span>
      </div>
      <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
        {source.content}
      </p>
    </div>
  );
}