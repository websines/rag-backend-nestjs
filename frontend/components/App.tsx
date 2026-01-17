"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { DocumentSidebar } from "./DocumentSidebar";
import { ChatInterface } from "./ChatInterface";
import { LogsPanel } from "./LogsPanel";
import { useDocumentStore } from "@/stores/documentStore";

export function App() {
  const [mounted, setMounted] = useState(false);
  const { fetchDocuments } = useDocumentStore();

  useEffect(() => {
    setMounted(true);
    fetchDocuments();
  }, [fetchDocuments]);

  if (!mounted) {
    return (
      <div className="h-screen flex items-center justify-center" style={{ background: "var(--background)" }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          <span className="text-[var(--text-secondary)] text-sm">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden" style={{ background: "var(--background)" }}>
      {/* Document Sidebar */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="w-80 flex-shrink-0 border-r flex flex-col"
        style={{
          background: "var(--background-secondary)",
          borderColor: "var(--border)"
        }}
      >
        <DocumentSidebar />
      </motion.aside>

      {/* Main Chat Area */}
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex-1 flex flex-col min-w-0"
      >
        <ChatInterface />
      </motion.main>

      {/* Logs Panel (floating) */}
      <LogsPanel />
    </div>
  );
}
