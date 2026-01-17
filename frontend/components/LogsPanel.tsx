"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLogsStore, LogEntry } from "@/stores/logsStore";
import clsx from "clsx";

export function LogsPanel() {
  const { logs, isConnected, isVisible, toggleVisible, clearLogs, disconnect } =
    useLogsStore();
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (isVisible) {
      logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, isVisible]);

  // Cleanup on unmount
  useEffect(() => {
    return () => disconnect();
  }, [disconnect]);

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={toggleVisible}
        className={clsx(
          "fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg transition-all",
          isVisible
            ? "bg-[var(--accent)] text-white"
            : "bg-white border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
        )}
      >
        <svg
          className="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
          />
        </svg>
        <span className="text-sm font-medium">Logs</span>
        {isConnected && (
          <span className="w-2 h-2 rounded-full bg-[var(--success)] animate-pulse" />
        )}
      </button>

      {/* Logs Panel */}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-16 right-4 z-40 w-[500px] max-h-[400px] bg-[#1e1e1e] rounded-xl shadow-2xl border border-[#333] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2 bg-[#252525] border-b border-[#333]">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-white">
                  Server Logs
                </span>
                <span
                  className={clsx(
                    "text-xs px-1.5 py-0.5 rounded",
                    isConnected
                      ? "bg-green-500/20 text-green-400"
                      : "bg-red-500/20 text-red-400"
                  )}
                >
                  {isConnected ? "Connected" : "Disconnected"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={clearLogs}
                  className="p-1.5 rounded hover:bg-[#333] text-[#888] hover:text-white transition-colors"
                  title="Clear logs"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
                <button
                  onClick={toggleVisible}
                  className="p-1.5 rounded hover:bg-[#333] text-[#888] hover:text-white transition-colors"
                  title="Close"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Logs List */}
            <div className="overflow-y-auto max-h-[340px] p-2 font-mono text-xs">
              {logs.length === 0 ? (
                <div className="text-center py-8 text-[#666]">
                  No logs yet. Make a request to see logs here.
                </div>
              ) : (
                logs.map((log) => <LogLine key={log.id} log={log} />)
              )}
              <div ref={logsEndRef} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function LogLine({ log }: { log: LogEntry }) {
  const time = new Date(log.timestamp).toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const levelColors = {
    info: "text-blue-400",
    warn: "text-yellow-400",
    error: "text-red-400",
  };

  const statusColors = (code?: number) => {
    if (!code) return "";
    if (code >= 500) return "text-red-400";
    if (code >= 400) return "text-yellow-400";
    if (code >= 300) return "text-cyan-400";
    if (code >= 200) return "text-green-400";
    return "text-gray-400";
  };

  return (
    <div className="flex items-start gap-2 py-1 px-2 hover:bg-[#252525] rounded group">
      <span className="text-[#666] shrink-0">{time}</span>
      <span className={clsx("shrink-0 uppercase w-12", levelColors[log.level])}>
        {log.level}
      </span>
      <span className="text-[#ccc] break-all">
        {log.type === "response" && log.statusCode && (
          <span className={clsx("mr-1", statusColors(log.statusCode))}>
            [{log.statusCode}]
          </span>
        )}
        {log.message}
        {log.duration && (
          <span className="text-[#666] ml-1">({log.duration}ms)</span>
        )}
      </span>
    </div>
  );
}
