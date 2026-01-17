"use client";

import { useState } from "react";
import { useDocuments } from "@/hooks/useDocuments";
import { DocumentCard } from "./DocumentCard";
import { DocumentUpload } from "./DocumentUpload";
import { useEventStore } from "@/stores/eventStore";
import { useEffect } from "react";

export function DocumentList() {
  const [isUploading, setIsUploading] = useState(false);
  const { documents, isLoading, error, fetchDocuments, uploadFile, deleteDoc, selectDocument, selectedDocumentId, getEvents } =
    useDocuments();
  const { getEvents: getStoreEvents } = useEventStore();

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const id = await uploadFile(file);
      if (id) {
        const interval = setInterval(() => {
          fetchDocuments();
          const events = getStoreEvents(id);
          const latestEvent = events[events.length - 1];
          if (latestEvent?.status === "completed" || latestEvent?.status === "failed") {
            clearInterval(interval);
            setIsUploading(false);
          }
        }, 1000);
      }
    } catch (err) {
      setIsUploading(false);
    }
  };

  const getStatusProgress = (docId: string) => {
    const events = getStoreEvents(docId);
    if (events.length === 0) return null;
    return events[events.length - 1];
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Documents
      </h2>
      <DocumentUpload onUpload={handleUpload} isUploading={isUploading} />
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg text-sm">
          {error}
        </div>
      )}
      {documents.length === 0 && !isLoading ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400 text-center py-8">
          No documents yet. Upload a PDF or text file to get started.
        </p>
      ) : (
        <div className="grid gap-3">
          {documents.map((doc) => {
            const progress = getStatusProgress(doc.id);
            return (
              <div key={doc.id}>
                <DocumentCard
                  document={doc}
                  onSelect={selectDocument}
                  onDelete={deleteDoc}
                  isSelected={selectedDocumentId === doc.id}
                />
                {progress && (
                  <div className="mt-2 px-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-zinc-200 dark:bg-zinc-700 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full transition-all"
                          style={{ width: `${progress.progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-zinc-600 dark:text-zinc-400 w-12 text-right">
                        {progress.progress}%
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 capitalize">
                      {progress.status}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}