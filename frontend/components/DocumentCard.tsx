"use client";

import { Document } from "@/types";

interface DocumentCardProps {
  document: Document;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  isSelected: boolean;
}

const statusColors: Record<Document["status"], string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  chunking: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  embedding: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  failed: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

const statusLabels: Record<Document["status"], string> = {
  pending: "Pending",
  processing: "Processing",
  chunking: "Chunking",
  embedding: "Embedding",
  completed: "Completed",
  failed: "Failed",
};

export function DocumentCard({ document, onSelect, onDelete, isSelected }: DocumentCardProps) {
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div
      className={`p-4 rounded-lg border transition-all cursor-pointer ${
        isSelected
          ? "border-blue-500 bg-blue-50 dark:bg-blue-900/10 dark:border-blue-400"
          : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
      }`}
      onClick={() => onSelect(document.id)}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate flex-1 mr-2">
          {document.metadata.filename}
        </h3>
        <span
          className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${statusColors[document.status]}`}
        >
          {statusLabels[document.status]}
        </span>
      </div>
      <div className="text-xs text-zinc-500 dark:text-zinc-400 space-y-1">
        <div className="flex justify-between">
          <span>Size: {formatSize(document.metadata.size)}</span>
          <span>Type: {document.metadata.mimeType}</span>
        </div>
        <div>{formatDate(document.createdAt)}</div>
        {document.error && (
          <p className="text-red-600 dark:text-red-400">{document.error}</p>
        )}
      </div>
      <button
        className="mt-3 text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(document.id);
        }}
      >
        Delete
      </button>
    </div>
  );
}