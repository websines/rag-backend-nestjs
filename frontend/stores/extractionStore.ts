import { create } from "zustand";
import { ExtractionResponse } from "@/types";

interface ExtractionState {
  extraction: ExtractionResponse | null;
  isLoading: boolean;
  error: string | null;
  selectedDocumentId: string | null;
  setExtraction: (extraction: ExtractionResponse | null) => void;
  setSelectedDocument: (id: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clear: () => void;
}

export const useExtractionStore = create<ExtractionState>((set) => ({
  extraction: null,
  isLoading: false,
  error: null,
  selectedDocumentId: null,
  setExtraction: (extraction) => set({ extraction }),
  setSelectedDocument: (id) => set({ selectedDocumentId: id }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clear: () =>
    set({
      extraction: null,
      isLoading: false,
      error: null,
      selectedDocumentId: null,
    }),
}));