import {
  DocumentStatus,
  DocumentMetadata,
  ExtractedEntity,
  ExtractedRelation,
} from '../../common/interfaces/processing.interface';

/**
 * Document entity representing an uploaded file and its processing state.
 *
 * In a production system, this would be a database entity.
 * For this implementation, we use it with an in-memory store.
 */
export class Document {
  id: string;
  status: DocumentStatus;
  metadata: DocumentMetadata;
  filePath: string;
  textContent?: string;
  entities?: ExtractedEntity[];
  relations?: ExtractedRelation[];
  error?: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<Document>) {
    Object.assign(this, partial);
    this.createdAt = this.createdAt || new Date();
    this.updatedAt = new Date();
  }

  /**
   * Update status and timestamp
   */
  setStatus(status: DocumentStatus, error?: string): void {
    this.status = status;
    this.error = error;
    this.updatedAt = new Date();
  }

  /**
   * Check if document is ready for querying
   */
  isReady(): boolean {
    return this.status === DocumentStatus.COMPLETED;
  }

  /**
   * Check if document processing failed
   */
  isFailed(): boolean {
    return this.status === DocumentStatus.FAILED;
  }
}
