import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChromaClient, Collection } from 'chromadb';
import { EmbeddedChunk } from '../common/interfaces/processing.interface';
import {
  VectorStoreException,
  VectorStoreUnavailableException,
} from '../common/exceptions/domain.exceptions';

/**
 * ChromaDB vector store for similarity search.
 *
 * Supports two modes:
 * 1. Ephemeral (in-memory): No server needed, data lost on restart
 * 2. Server mode: Connect to running ChromaDB server for persistence
 *
 * Set CHROMA_URL env var to use server mode, otherwise uses ephemeral.
 */
@Injectable()
export class VectorStoreService implements OnModuleInit {
  private readonly logger = new Logger(VectorStoreService.name);
  private client: ChromaClient | null = null;
  private collection: Collection | null = null;
  private readonly collectionName = 'legal_documents';
  private isEphemeral = true;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    try {
      const chromaUrl = this.configService.get<string>('CHROMA_URL');

      if (chromaUrl) {
        // Server mode - connect to running ChromaDB
        // Parse URL to extract host and port
        const url = new URL(chromaUrl);
        this.client = new ChromaClient({
          host: url.hostname,
          port: parseInt(url.port || '8000', 10),
          ssl: url.protocol === 'https:',
        });
        this.isEphemeral = false;
        this.logger.log(`Connecting to ChromaDB server at ${chromaUrl}`);
      } else {
        // Ephemeral mode - in-memory, no server needed
        this.client = new ChromaClient();
        this.isEphemeral = true;
        this.logger.log('Using ephemeral (in-memory) ChromaDB');
      }

      // Get or create collection
      this.collection = await this.client.getOrCreateCollection({
        name: this.collectionName,
      });

      const count = await this.collection.count();
      this.logger.log(`ChromaDB collection "${this.collectionName}" ready with ${count} chunks`);
    } catch (error) {
      this.logger.error(`Failed to initialize ChromaDB: ${(error as Error).message}`);
      this.collection = null;
    }
  }

  /**
   * Add chunks to the vector store
   */
  async addChunks(chunks: EmbeddedChunk[]): Promise<void> {
    if (!this.collection || chunks.length === 0) return;

    try {
      // Use upsert to avoid duplicates
      await this.collection.upsert({
        ids: chunks.map((c) => c.id),
        embeddings: chunks.map((c) => c.embedding),
        documents: chunks.map((c) => c.content),
        metadatas: chunks.map((c) => ({
          documentId: c.documentId,
          chunkIndex: c.metadata.chunkIndex,
          startChar: c.metadata.startChar,
          endChar: c.metadata.endChar,
        })),
      });

      this.logger.log(`Added ${chunks.length} chunks to ChromaDB`);
    } catch (error) {
      this.logger.error(`Failed to add chunks: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Search for similar chunks using query embeddings
   * @throws VectorStoreUnavailableException if collection is not initialized
   * @throws VectorStoreException if search operation fails
   */
  async search(
    queryEmbedding: number[],
    topK: number = 5,
    documentIds?: string[],
  ): Promise<Array<{ chunk: EmbeddedChunk; score: number }>> {
    if (!this.collection) {
      throw new VectorStoreUnavailableException();
    }

    try {
      const whereFilter = documentIds?.length
        ? { documentId: { $in: documentIds } }
        : undefined;

      const results = await this.collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: topK,
        where: whereFilter,
        include: ['documents', 'metadatas', 'distances', 'embeddings'],
      });

      if (!results.ids?.[0]?.length) {
        return [];
      }

      return results.ids[0].map((id, i) => {
        const metadata = results.metadatas?.[0]?.[i] || {};
        const distance = results.distances?.[0]?.[i] || 0;

        return {
          chunk: {
            id: id as string,
            documentId: (metadata.documentId as string) || '',
            content: (results.documents?.[0]?.[i] as string) || '',
            embedding: (results.embeddings?.[0]?.[i] as number[]) || [],
            metadata: {
              chunkIndex: (metadata.chunkIndex as number) || 0,
              startChar: (metadata.startChar as number) || 0,
              endChar: (metadata.endChar as number) || 0,
            },
          },
          // ChromaDB returns L2 distance, convert to similarity score
          // Smaller distance = more similar, so we use 1/(1+distance)
          score: 1 / (1 + distance),
        };
      });
    } catch (error) {
      this.logger.error(`Search failed: ${(error as Error).message}`);
      throw new VectorStoreException('Failed to search vector store', error as Error);
    }
  }

  /**
   * Get all chunks for a document
   * @throws VectorStoreUnavailableException if collection is not initialized
   * @throws VectorStoreException if retrieval fails
   */
  async getChunksByDocument(documentId: string): Promise<EmbeddedChunk[]> {
    if (!this.collection) {
      throw new VectorStoreUnavailableException();
    }

    try {
      const results = await this.collection.get({
        where: { documentId },
        include: ['documents', 'metadatas', 'embeddings'],
      });

      return results.ids.map((id, i) => {
        const metadata = results.metadatas?.[i] || {};
        return {
          id: id as string,
          documentId,
          content: (results.documents?.[i] as string) || '',
          embedding: (results.embeddings?.[i] as number[]) || [],
          metadata: {
            chunkIndex: (metadata.chunkIndex as number) || 0,
            startChar: (metadata.startChar as number) || 0,
            endChar: (metadata.endChar as number) || 0,
          },
        };
      });
    } catch (error) {
      this.logger.error(`Failed to get chunks: ${(error as Error).message}`);
      throw new VectorStoreException('Failed to retrieve chunks', error as Error);
    }
  }

  /**
   * Delete all chunks for a document
   * @throws VectorStoreException if deletion fails (logged but not blocking for document deletion)
   */
  async deleteByDocument(documentId: string): Promise<void> {
    if (!this.collection) {
      this.logger.warn(`Vector store unavailable, skipping chunk deletion for ${documentId}`);
      return;
    }

    try {
      await this.collection.delete({
        where: { documentId },
      });
      this.logger.log(`Deleted chunks for document ${documentId}`);
    } catch (error) {
      this.logger.error(`Failed to delete chunks: ${(error as Error).message}`);
      // For deletion, we log but don't throw - document deletion should still succeed
      // Orphaned chunks can be cleaned up later
    }
  }

  /**
   * Get total chunk count
   */
  async getChunkCount(): Promise<number> {
    if (!this.collection) return 0;
    return this.collection.count();
  }

  /**
   * Check if ChromaDB is connected
   */
  isConnected(): boolean {
    return this.collection !== null;
  }

  /**
   * Get storage mode
   */
  getStorageMode(): string {
    if (!this.collection) return 'disconnected';
    return this.isEphemeral ? 'ephemeral' : 'server';
  }
}
