"use client";

import { useState } from "react";
import { DocumentList } from "@/components/DocumentList";
import { QueryPanel } from "@/components/QueryPanel";
import { ExtractionPanel } from "@/components/ExtractionPanel";
import { TabNavigation } from "@/components/TabNavigation";
import { useDocuments } from "@/hooks/useDocuments";

export function Dashboard() {
  const [activeTab, setActiveTab] = useState("documents");
  const { selectedDocumentId } = useDocuments();

  const tabs = [
    { id: "documents", label: "Documents" },
    { id: "query", label: "Query" },
    { id: "extraction", label: "Extraction" },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <header className="bg-white dark:bg-black border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Legal Document RAG
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Upload, query, and extract entities from legal documents
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <TabNavigation tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

        <div className="mt-6">
          {activeTab === "documents" && <DocumentList />}
          {activeTab === "query" && (
            <div className={selectedDocumentId ? "" : "opacity-50 pointer-events-none"}>
              {!selectedDocumentId && (
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4 p-4 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                  Select a document from the Documents tab to query
                </p>
              )}
              <QueryPanel />
            </div>
          )}
          {activeTab === "extraction" && (
            <div className={selectedDocumentId ? "" : "opacity-50 pointer-events-none"}>
              {!selectedDocumentId && (
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4 p-4 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                  Select a document from the Documents tab to extract entities, or use custom text
                </p>
              )}
              <ExtractionPanel />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}