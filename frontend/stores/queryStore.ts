import { create } from "zustand";
import { QueryResponse } from "@/types";

interface QueryState {
  query: string;
  answer: string;
  sources: QueryResponse["sources"];
  isLoading: boolean;
  error: string | null;
  topK: number;
  setQuery: (query: string) => void;
  setTopK: (topK: number) => void;
  setAnswer: (answer: string) => void;
  setSources: (sources: QueryResponse["sources"]) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  clear: () => void;
}

export const useQueryStore = create<QueryState>((set) => ({
  query: "",
  answer: "",
  sources: [],
  isLoading: false,
  error: null,
  topK: 5,
  setQuery: (query) => set({ query }),
  setTopK: (topK) => set({ topK }),
  setAnswer: (answer) => set({ answer }),
  setSources: (sources) => set({ sources }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clear: () =>
    set({
      query: "",
      answer: "",
      sources: [],
      isLoading: false,
      error: null,
    }),
}));