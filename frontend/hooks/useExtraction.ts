"use client";

import { useExtractionStore } from "@/stores/extractionStore";
import { extractFromDocument, extractFromText } from "@/lib/api";
import { ExtractionResponse } from "@/types";

export function useExtraction() {
  const {
    extraction,
    isLoading,
    error,
    selectedDocumentId,
    setExtraction,
    setSelectedDocument,
    setLoading,
    setError,
    clear,
  } = useExtractionStore();

  const extractFromDoc = async (id: string) => {
    setLoading(true);
    setError(null);
    setExtraction(null);
    setSelectedDocument(id);

    try {
      const response = await extractFromDocument(id);
      if (!response.ok) {
        throw new Error("Extraction failed");
      }
      const data: ExtractionResponse = await response.json();
      setExtraction(data);
    } catch (err) {
      setError("Failed to extract entities");
    } finally {
      setLoading(false);
    }
  };

  const extractFromInputText = async (text: string) => {
    setLoading(true);
    setError(null);
    setExtraction(null);
    setSelectedDocument(null);

    try {
      const response = await extractFromText(text);
      if (!response.ok) {
        throw new Error("Extraction failed");
      }
      const data: ExtractionResponse = await response.json();
      setExtraction(data);
    } catch (err) {
      setError("Failed to extract entities");
    } finally {
      setLoading(false);
    }
  };

  return {
    extraction,
    isLoading,
    error,
    selectedDocumentId,
    extractFromDoc,
    extractFromInputText,
    clear,
  };
}