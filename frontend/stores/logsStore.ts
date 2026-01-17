import { create } from "zustand";
import { API_BASE_URL } from "@/lib/api";

export interface LogEntry {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error";
  type: "request" | "response" | "system";
  method?: string;
  path?: string;
  statusCode?: number;
  duration?: number;
  message: string;
  error?: string;
}

interface LogsState {
  logs: LogEntry[];
  isConnected: boolean;
  isVisible: boolean;

  // Actions
  addLog: (log: LogEntry) => void;
  clearLogs: () => void;
  setVisible: (visible: boolean) => void;
  toggleVisible: () => void;
  connect: () => void;
  disconnect: () => void;
}

let eventSource: EventSource | null = null;

export const useLogsStore = create<LogsState>((set, get) => ({
  logs: [],
  isConnected: false,
  isVisible: false,

  addLog: (log: LogEntry) => {
    set((state) => ({
      logs: [...state.logs.slice(-99), log], // Keep last 100 logs
    }));
  },

  clearLogs: () => {
    set({ logs: [] });
  },

  setVisible: (visible: boolean) => {
    set({ isVisible: visible });
    // Auto-connect when panel is shown
    if (visible && !get().isConnected) {
      get().connect();
    }
  },

  toggleVisible: () => {
    const newVisible = !get().isVisible;
    get().setVisible(newVisible);
  },

  connect: () => {
    if (eventSource) return;

    // Fetch recent logs first
    fetch(`${API_BASE_URL}/logs`)
      .then((res) => res.json())
      .then((data) => {
        if (data.logs) {
          set({ logs: data.logs });
        }
      })
      .catch(console.error);

    // Connect to SSE stream
    eventSource = new EventSource(`${API_BASE_URL}/logs/stream`);

    eventSource.addEventListener("log", (event) => {
      try {
        const log = JSON.parse(event.data) as LogEntry;
        get().addLog(log);
      } catch (err) {
        console.error("Failed to parse log:", err);
      }
    });

    eventSource.onopen = () => {
      set({ isConnected: true });
    };

    eventSource.onerror = () => {
      set({ isConnected: false });
      // Reconnect after 3 seconds
      setTimeout(() => {
        if (get().isVisible) {
          get().disconnect();
          get().connect();
        }
      }, 3000);
    };
  },

  disconnect: () => {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
    set({ isConnected: false });
  },
}));
