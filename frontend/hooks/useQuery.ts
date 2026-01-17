"use client";

import { useQueryStore } from "@/stores/queryStore";
import { queryDocuments } from "@/lib/api";
import { QueryResponse } from "@/types";

export function useQuery() {
  const {
    query,
    answer,
    sources,
    isLoading,
    error,
    topK,
    setQuery,
    setTopK,
    setAnswer,
    setSources,
    setLoading,
    setError,
    clear,
  } = useQueryStore();

  const executeQuery = async (documentIds?: string[]) => {
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setAnswer("");
    setSources([]);

    try {
      const response = await queryDocuments(query, documentIds, topK);
      if (!response.ok) {
        throw new Error("Query failed");
      }
      const data: QueryResponse = await response.json();
      setAnswer(data.answer);
      setSources(data.sources);
    } catch (err) {
      setError("Failed to execute query");
    } finally {
      setLoading(false);
    }
  };

  return {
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
  };
}