import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require('pdf-parse');
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { DocumentsService } from '../documents/documents.service';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import {
  DocumentStatus,
  TextChunk,
  EmbeddedChunk,
} from '../common/interfaces/processing.interface';

/**
 * ProcessingService orchestrates the document processing pipeline.
 *
 * Pipeline stages:
 * 1. Extract text from PDF
 * 2. Split text into chunks
 * 3. Generate embeddings for each chunk
 * 4. Store chunks in vector store
 *
 * This service handles orchestration only - actual work is delegated to
 * specialized services (separation of concerns).
 */
@Injectable()
export class ProcessingService {
  private readonly logger = new Logger(ProcessingService.name);
  private readonly chunkSize: number;
  private readonly chunkOverlap: number;

  constructor(
    private readonly documentsService: DocumentsService,
    private readonly embeddingsService: EmbeddingsService,
    private readonly vectorStoreService: VectorStoreService,
    private readonly configService: ConfigService,
  ) {
    this.chunkSize = this.configService.get<number>('processing.chunkSize') || 1000;
    this.chunkOverlap = this.configService.get<number>('processing.chunkOverlap') || 200;
  }

  /**
   * Process a document through the full pipeline
   */
  async processDocument(documentId: string): Promise<void> {
    this.logger.log(`Starting processing for document: ${documentId}`);

    try {
      // Stage 1: Extract text
      await this.documentsService.updateStatus(documentId, DocumentStatus.PROCESSING);
      const text = await this.extractText(documentId);
      await this.documentsService.updateTextContent(documentId, text);

      // Stage 2: Chunk text
      await this.documentsService.updateStatus(documentId, DocumentStatus.CHUNKING);
      const chunks = await this.chunkText(documentId, text);
      this.logger.log(`Created ${chunks.length} chunks for document ${documentId}`);

      // Stage 3: Generate embeddings
      await this.documentsService.updateStatus(documentId, DocumentStatus.EMBEDDING);
      const embeddedChunks = await this.embedChunks(chunks);

      // Stage 4: Store in vector store
      await this.vectorStoreService.addChunks(embeddedChunks);

      // Done
      await this.documentsService.updateStatus(documentId, DocumentStatus.COMPLETED);
      this.logger.log(`Processing completed for document: ${documentId}`);
    } catch (error) {
      this.logger.error(`Processing failed for document ${documentId}: ${error.message}`);
      await this.documentsService.updateStatus(
        documentId,
        DocumentStatus.FAILED,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Extract text content from a PDF document
   */
  private async extractText(documentId: string): Promise<string> {
    const buffer = await this.documentsService.readFile(documentId);
    const document = await this.documentsService.findById(documentId);

    // Check if it's a PDF
    if (document.metadata.mimeType === 'application/pdf') {
      const pdfData = await pdfParse(buffer);
      return pdfData.text;
    }

    // Plain text
    return buffer.toString('utf-8');
  }

  /**
   * Split text into chunks using recursive character splitter
   */
  private async chunkText(documentId: string, text: string): Promise<TextChunk[]> {
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: this.chunkSize,
      chunkOverlap: this.chunkOverlap,
      separators: ['\n\n', '\n', '. ', ' ', ''],
    });

    const docs = await splitter.createDocuments([text]);

    return docs.map((doc, index) => ({
      id: randomUUID(),
      documentId,
      content: doc.pageContent,
      metadata: {
        chunkIndex: index,
        startChar: doc.metadata.loc?.start || 0,
        endChar: doc.metadata.loc?.end || doc.pageContent.length,
      },
    }));
  }

  /**
   * Generate embeddings for chunks
   */
  private async embedChunks(chunks: TextChunk[]): Promise<EmbeddedChunk[]> {
    const texts = chunks.map((chunk) => chunk.content);

    // Batch embed for efficiency
    const embeddings = await this.embeddingsService.embedBatch(texts);

    return chunks.map((chunk, index) => ({
      ...chunk,
      embedding: embeddings[index],
    }));
  }

  /**
   * Get processing statistics
   */
  async getStats(): Promise<{ totalChunks: number }> {
    return {
      totalChunks: await this.vectorStoreService.getChunkCount(),
    };
  }
}
