"use client";

import { useState } from "react";
import { useDocuments } from "@/hooks/useDocuments";
import { useExtraction } from "@/hooks/useExtraction";
import { Document } from "@/types";

export function ExtractionPanel() {
  const { documents, selectedDocumentId } = useDocuments();
  const {
    extraction,
    isLoading,
    error,
    extractFromDoc,
    extractFromInputText,
  } = useExtraction();
  const [customText, setCustomText] = useState("");

  const handleExtractFromDocument = () => {
    if (selectedDocumentId) {
      extractFromDoc(selectedDocumentId);
    }
  };

  const handleExtractFromText = () => {
    if (customText.trim()) {
      extractFromInputText(customText);
    }
  };

  const completedDocuments = documents.filter((doc) => doc.status === "completed");

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Entity Extraction
      </h2>
      
      <div className="flex gap-4 mb-4">
        <button
          onClick={handleExtractFromDocument}
          disabled={!selectedDocumentId || isLoading}
          className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
        >
          Extract from Selected Document
        </button>
        <button
          onClick={handleExtractFromText}
          disabled={!customText.trim() || isLoading}
          className="flex-1 px-4 py-2 border border-purple-600 text-purple-600 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
        >
          Extract from Custom Text
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Custom Text
        </label>
        <textarea
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder="Or paste text here to extract entities..."
          className="w-full p-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          rows={4}
        />
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm">
          {error}
        </div>
      )}

      {extraction && (
        <div className="space-y-4">
          {extraction.entities.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Extracted Entities ({extraction.entities.length})
              </h3>
              <div className="grid gap-2">
                {extraction.entities.map((entity, index) => (
                  <div
                    key={index}
                    className="p-3 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 flex items-center justify-between"
                  >
                    <div>
                      <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {entity.value}
                      </span>
                      <span className="ml-2 text-xs px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded-full">
                        {entity.type}
                      </span>
                    </div>
                    {entity.confidence && (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {(entity.confidence * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {extraction.relations.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Extracted Relations ({extraction.relations.length})
              </h3>
              <div className="space-y-2">
                {extraction.relations.map((relation, index) => (
                  <div
                    key={index}
                    className="p-3 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-zinc-900 dark:text-zinc-100">
                        {relation.subject}
                      </span>
                      <span className="text-zinc-400 dark:text-zinc-500">
                        {relation.predicate}
                      </span>
                      <span className="text-zinc-900 dark:text-zinc-100">
                        {relation.object}
                      </span>
                      {relation.confidence && (
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 ml-auto">
                          {(relation.confidence * 100).toFixed(0)}%
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}