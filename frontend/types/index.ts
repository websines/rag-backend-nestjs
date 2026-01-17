export interface Document {
  id: string;
  status: "pending" | "processing" | "chunking" | "embedding" | "completed" | "failed";
  metadata: {
    filename: string;
    mimeType: string;
    size: number;
    uploadedAt: string;
    pageCount?: number;
  };
  createdAt: string;
  updatedAt: string;
  error?: string;
}

export interface DocumentsResponse {
  documents: Document[];
  total: number;
}

export interface UploadResponse {
  id: string;
  status: string;
  metadata: {
    filename: string;
    mimeType: string;
    size: number;
    uploadedAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SourceChunk {
  chunkId: string;
  content: string;
  score: number;
  documentId: string;
}

export interface QueryResponse {
  answer: string;
  sources: SourceChunk[];
}

export interface ExtractedEntity {
  type: string;
  value: string;
  confidence?: number;
}

export interface ExtractedRelation {
  subject: string;
  predicate: string;
  object: string;
  confidence?: number;
}

export interface ExtractionResponse {
  entities: ExtractedEntity[];
  relations: ExtractedRelation[];
}

export interface ProcessingEvent {
  status: string;
  progress: number;
}

export interface DocumentUploadProps {
  onUpload: (file: File) => void;
  isUploading: boolean;
}