"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDocumentStore } from "@/stores/documentStore";
import { Document } from "@/types";
import clsx from "clsx";

export function DocumentSidebar() {
  const {
    documents,
    selectedDocumentId,
    isLoading,
    uploadFile,
    deleteDocument,
    selectDocument,
  } = useDocumentStore();

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(async (file: File) => {
    if (!file) return;
    setIsUploading(true);
    try {
      await uploadFile(file);
    } finally {
      setIsUploading(false);
    }
  }, [uploadFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.type === "application/pdf" || file.type === "text/plain")) {
      handleUpload(file);
    }
  }, [handleUpload]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleUpload(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [handleUpload]);

  return (
    <div className="h-full flex flex-col bg-[var(--background-secondary)]">
      {/* Header */}
      <div className="p-5 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent)] flex items-center justify-center shadow-sm">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <div>
            <h1 className="font-semibold text-[var(--text-primary)]">Document RAG</h1>
            <p className="text-xs text-[var(--text-tertiary)]">
              {documents.length} document{documents.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="p-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt"
          onChange={handleFileSelect}
          className="hidden"
        />
        <motion.div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
          onDrop={handleDrop}
          onClick={() => !isUploading && fileInputRef.current?.click()}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className={clsx(
            "relative border-2 border-dashed rounded-xl p-5 cursor-pointer transition-all duration-200",
            isDragging
              ? "border-[var(--accent)] bg-[var(--accent-subtle)]"
              : "border-[var(--border)] hover:border-[var(--accent-light)] hover:bg-[var(--surface)]"
          )}
        >
          <div className="flex flex-col items-center gap-2 text-center">
            {isUploading ? (
              <>
                <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
                <span className="text-sm text-[var(--text-secondary)]">Uploading...</span>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-[var(--surface)] flex items-center justify-center">
                  <svg className="w-6 h-6 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Drop PDF or click to upload
                  </p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                    PDF or TXT, max 10MB
                  </p>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        <AnimatePresence mode="popLayout">
          {documents.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <div className="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center bg-[var(--surface)]">
                <svg className="w-7 h-7 text-[var(--text-tertiary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
                </svg>
              </div>
              <p className="text-sm text-[var(--text-tertiary)]">
                No documents yet
              </p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">
                Upload a file to get started
              </p>
            </motion.div>
          ) : (
            <div className="space-y-1.5">
              {documents.map((doc, index) => (
                <DocumentItem
                  key={doc.id}
                  document={doc}
                  isSelected={selectedDocumentId === doc.id}
                  onSelect={() => selectDocument(selectedDocumentId === doc.id ? null : doc.id)}
                  onDelete={() => deleteDocument(doc.id)}
                  index={index}
                />
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function DocumentItem({
  document,
  isSelected,
  onSelect,
  onDelete,
  index,
}: {
  document: Document;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  index: number;
}) {
  const [showDelete, setShowDelete] = useState(false);

  const statusConfig = {
    pending: { color: "var(--text-tertiary)", bg: "var(--surface)", label: "Pending", pulse: false },
    processing: { color: "var(--accent)", bg: "var(--accent-subtle)", label: "Processing", pulse: true },
    chunking: { color: "var(--accent)", bg: "var(--accent-subtle)", label: "Chunking", pulse: true },
    embedding: { color: "var(--warning)", bg: "var(--warning-bg)", label: "Embedding", pulse: true },
    completed: { color: "var(--success)", bg: "var(--success-bg)", label: "Ready", pulse: false },
    failed: { color: "var(--error)", bg: "var(--error-bg)", label: "Failed", pulse: false },
  };

  const status = statusConfig[document.status];
  const isProcessing = ["processing", "chunking", "embedding", "pending"].includes(document.status);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      onMouseEnter={() => setShowDelete(true)}
      onMouseLeave={() => setShowDelete(false)}
      onClick={onSelect}
      className={clsx(
        "group relative p-3 rounded-xl cursor-pointer transition-all duration-150",
        isSelected
          ? "bg-[var(--accent-subtle)] shadow-sm"
          : "hover:bg-[var(--surface)]"
      )}
    >
      <div className="flex items-start gap-3">
        {/* File Icon */}
        <div
          className={clsx(
            "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors",
            isSelected ? "bg-[var(--accent)]" : "bg-[var(--surface)]"
          )}
        >
          <svg
            className={clsx("w-5 h-5", isSelected ? "text-white" : "text-[var(--text-tertiary)]")}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={clsx(
            "text-sm font-medium truncate",
            isSelected ? "text-[var(--accent-hover)]" : "text-[var(--text-primary)]"
          )}>
            {document.metadata.filename}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={clsx("w-1.5 h-1.5 rounded-full", status.pulse && "status-pulse")}
              style={{ background: status.color }}
            />
            <span className="text-xs text-[var(--text-tertiary)]">
              {status.label}
            </span>
            <span className="text-xs text-[var(--text-tertiary)]">
              {formatFileSize(document.metadata.size)}
            </span>
          </div>
        </div>

        {/* Delete Button */}
        <AnimatePresence>
          {showDelete && document.status === "completed" && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-white shadow-sm border border-[var(--border)] hover:bg-[var(--error-bg)] hover:border-[var(--error)] transition-colors"
            >
              <svg className="w-3.5 h-3.5 text-[var(--text-tertiary)] hover:text-[var(--error)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Processing Progress */}
      {isProcessing && (
        <div className="mt-2.5 ml-13">
          <div className="h-1.5 rounded-full overflow-hidden bg-[var(--border)]">
            <motion.div
              className="h-full rounded-full"
              style={{ background: status.color }}
              initial={{ width: "0%" }}
              animate={{
                width: document.status === "pending" ? "15%"
                  : document.status === "processing" ? "40%"
                  : document.status === "chunking" ? "65%"
                  : "85%"
              }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
