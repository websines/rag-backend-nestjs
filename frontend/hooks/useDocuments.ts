"use client";

import { useDocumentStore } from "@/stores/documentStore";
import { useEventStore } from "@/stores/eventStore";
import { connectDocumentEvents } from "@/lib/api";
import { useCallback } from "react";

/**
 * Thin wrapper around document store + event handling
 *
 * All async actions are now in the store (Zustand pattern),
 * so these functions are stable references.
 */
export function useDocuments() {
  const store = useDocumentStore();
  const { connect, disconnect, getEvents, clearEvents } = useEventStore();

  const connectToEvents = useCallback((id: string) => {
    const eventSource = connectDocumentEvents(id);
    connect(id, eventSource);
  }, [connect]);

  const uploadFile = useCallback(async (file: File) => {
    const data = await store.uploadFile(file);
    connectToEvents(data.id);
    return data.id;
  }, [store.uploadFile, connectToEvents]);

  const deleteDoc = useCallback(async (id: string) => {
    await store.deleteDocument(id);
    disconnect(id);
    clearEvents(id);
  }, [store.deleteDocument, disconnect, clearEvents]);

  return {
    documents: store.documents,
    selectedDocumentId: store.selectedDocumentId,
    isLoading: store.isLoading,
    error: store.error,
    fetchDocuments: store.fetchDocuments,
    uploadFile,
    deleteDoc,
    selectDocument: store.selectDocument,
    getEvents,
  };
}
