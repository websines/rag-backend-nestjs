import { create } from "zustand";
import { Document, UploadResponse } from "@/types";
import {
  getDocuments,
  uploadDocument,
  deleteDocument as deleteDocumentApi,
  connectDocumentEvents,
} from "@/lib/api";

interface DocumentState {
  documents: Document[];
  selectedDocumentId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchDocuments: () => Promise<void>;
  uploadFile: (file: File) => Promise<UploadResponse>;
  deleteDocument: (id: string) => Promise<void>;
  selectDocument: (id: string | null) => void;
  addDocument: (document: Document) => void;
  updateDocument: (id: string, updates: Partial<Document>) => void;
  subscribeToEvents: (documentId: string) => void;
  unsubscribeFromEvents: (documentId: string) => void;
}

// Track active SSE connections
const eventSources: Map<string, EventSource> = new Map();

export const useDocumentStore = create<DocumentState>((set, get) => ({
  documents: [],
  selectedDocumentId: null,
  isLoading: false,
  error: null,

  fetchDocuments: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await getDocuments();
      const data = await response.json();
      set({ documents: data.documents });

      // Subscribe to SSE for any documents still processing
      const processingStatuses = ["pending", "processing", "chunking", "embedding"];
      data.documents.forEach((doc: Document) => {
        if (processingStatuses.includes(doc.status)) {
          get().subscribeToEvents(doc.id);
        }
      });
    } catch (err) {
      set({ error: "Failed to fetch documents" });
    } finally {
      set({ isLoading: false });
    }
  },

  uploadFile: async (file: File) => {
    set({ isLoading: true, error: null });
    try {
      const response = await uploadDocument(file);
      if (!response.ok) {
        throw new Error("Upload failed");
      }
      const data: UploadResponse = await response.json();
      set((state) => ({ documents: [data as Document, ...state.documents] }));
      // Subscribe to real-time status updates via SSE
      get().subscribeToEvents(data.id);
      return data;
    } catch (err) {
      set({ error: "Failed to upload document" });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  deleteDocument: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      // Close any active SSE connection
      get().unsubscribeFromEvents(id);
      await deleteDocumentApi(id);
      set((state) => ({
        documents: state.documents.filter((doc) => doc.id !== id),
        selectedDocumentId:
          state.selectedDocumentId === id ? null : state.selectedDocumentId,
      }));
    } catch (err) {
      set({ error: "Failed to delete document" });
    } finally {
      set({ isLoading: false });
    }
  },

  selectDocument: (id) => set({ selectedDocumentId: id }),

  addDocument: (document) =>
    set((state) => ({ documents: [document, ...state.documents] })),

  updateDocument: (id, updates) =>
    set((state) => ({
      documents: state.documents.map((doc) =>
        doc.id === id ? { ...doc, ...updates } : doc
      ),
    })),

  subscribeToEvents: (documentId: string) => {
    // Don't subscribe if already connected
    if (eventSources.has(documentId)) return;

    const eventSource = connectDocumentEvents(documentId);

    eventSource.addEventListener("status", (event) => {
      try {
        const data = JSON.parse(event.data);
        get().updateDocument(documentId, { status: data.status });

        // Close connection when processing is complete
        if (data.status === "completed" || data.status === "failed") {
          get().unsubscribeFromEvents(documentId);
        }
      } catch (err) {
        console.error("SSE parse error:", err);
      }
    });

    eventSource.onerror = () => {
      console.error("SSE connection error for document:", documentId);
      get().unsubscribeFromEvents(documentId);
    };

    eventSources.set(documentId, eventSource);
  },

  unsubscribeFromEvents: (documentId: string) => {
    const eventSource = eventSources.get(documentId);
    if (eventSource) {
      eventSource.close();
      eventSources.delete(documentId);
    }
  },
}));