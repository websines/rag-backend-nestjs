import { create } from "zustand";
import { Document, ProcessingEvent } from "@/types";

interface EventState {
  events: Map<string, ProcessingEvent[]>;
  activeConnections: Set<string>;
  connect: (documentId: string, eventSource: EventSource) => void;
  disconnect: (documentId: string) => void;
  addEvent: (documentId: string, event: ProcessingEvent) => void;
  getEvents: (documentId: string) => ProcessingEvent[];
  clearEvents: (documentId: string) => void;
}

export const useEventStore = create<EventState>((set, get) => ({
  events: new Map(),
  activeConnections: new Set(),
  connect: (documentId, eventSource) => {
    const { activeConnections, disconnect } = get();
    
    if (activeConnections.has(documentId)) {
      disconnect(documentId);
    }

    eventSource.onmessage = (e) => {
      const data = JSON.parse(e.data);
      get().addEvent(documentId, data);
    };

    eventSource.onerror = () => {
      disconnect(documentId);
    };

    eventSource.onopen = () => {
      set((state) => ({
        activeConnections: new Set(state.activeConnections).add(documentId),
      }));
    };
  },
  disconnect: (documentId) => {
    set((state) => {
      const newConnections = new Set(state.activeConnections);
      newConnections.delete(documentId);
      return { activeConnections: newConnections };
    });
  },
  addEvent: (documentId, event) =>
    set((state) => {
      const newEvents = new Map(state.events);
      const docEvents = newEvents.get(documentId) || [];
      newEvents.set(documentId, [...docEvents, event]);
      return { events: newEvents };
    }),
  getEvents: (documentId) => get().events.get(documentId) || [],
  clearEvents: (documentId) =>
    set((state) => {
      const newEvents = new Map(state.events);
      newEvents.delete(documentId);
      return { events: newEvents };
    }),
}));