/**
 * Core interfaces for the document processing pipeline.
 * These define the contracts between modules.
 */

export enum DocumentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  CHUNKING = 'chunking',
  EMBEDDING = 'embedding',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum JobType {
  INGEST = 'ingest',
  EXTRACT_ENTITIES = 'extract_entities',
  QUERY = 'query',
}

export interface DocumentMetadata {
  filename: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
  pageCount?: number;
}

export interface TextChunk {
  id: string;
  documentId: string;
  content: string;
  metadata: ChunkMetadata;
}

export interface ChunkMetadata {
  pageNumber?: number;
  chunkIndex: number;
  startChar: number;
  endChar: number;
}

export interface EmbeddedChunk extends TextChunk {
  embedding: number[];
}

export interface ProcessingJob {
  id: string;
  documentId: string;
  type: JobType;
  status: DocumentStatus;
  createdAt: Date;
  updatedAt: Date;
  error?: string;
  progress?: number;
}

export interface ExtractedEntity {
  type: string;
  value: string;
  confidence?: number;
  source: {
    chunkId: string;
    startChar: number;
    endChar: number;
  };
}

export interface ExtractedRelation {
  subject: string;
  predicate: string;
  object: string;
  confidence?: number;
  sourceChunkId: string;
}

export interface QueryResult {
  answer: string;
  sources: Array<{
    chunkId: string;
    content: string;
    score: number;
    documentId: string;
  }>;
  entities?: ExtractedEntity[];
}
