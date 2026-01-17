import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { LLMService } from '../common/services/llm.service';
import { QueryResult, EmbeddedChunk } from '../common/interfaces/processing.interface';

/**
 * RAGService handles retrieval-augmented generation queries.
 *
 * Flow:
 * 1. Embed the user's query
 * 2. Search vector store for relevant chunks
 * 3. Build context from retrieved chunks
 * 4. Generate answer using LLM with context
 */
@Injectable()
export class RagService {
  private readonly logger = new Logger(RagService.name);
  private readonly defaultTopK: number;

  constructor(
    private readonly embeddingsService: EmbeddingsService,
    private readonly vectorStoreService: VectorStoreService,
    private readonly llmService: LLMService,
    private readonly configService: ConfigService,
  ) {
    this.defaultTopK = this.configService.get<number>('rag.defaultTopK') || 7;
  }

  /**
   * Query documents and generate an answer
   */
  async query(
    question: string,
    options?: {
      documentIds?: string[];
      topK?: number;
    },
  ): Promise<QueryResult> {
    const topK = options?.topK || this.defaultTopK;

    this.logger.log(`Processing query: "${question.substring(0, 50)}..."`);

    // Step 1: Embed the query
    const queryEmbedding = await this.embeddingsService.embed(question);

    // Step 2: Retrieve relevant chunks
    const searchResults = await this.vectorStoreService.search(
      queryEmbedding,
      topK,
      options?.documentIds,
    );

    if (searchResults.length === 0) {
      return {
        answer: 'No relevant documents found to answer your question.',
        sources: [],
      };
    }

    // Step 3: Build context from chunks
    const context = this.buildContext(searchResults.map((r) => r.chunk));

    // Step 4: Generate answer with LLM
    const answer = await this.generateAnswer(question, context);

    return {
      answer,
      sources: searchResults.map((result) => ({
        chunkId: result.chunk.id,
        content: result.chunk.content,
        score: result.score,
        documentId: result.chunk.documentId,
      })),
    };
  }

  /**
   * Build context string from retrieved chunks
   */
  private buildContext(chunks: EmbeddedChunk[]): string {
    return chunks
      .map((chunk, i) => `[Source ${i + 1}]\n${chunk.content}`)
      .join('\n\n---\n\n');
  }

  /**
   * Generate answer using LLM with retrieved context
   */
  private async generateAnswer(question: string, context: string): Promise<string> {
    const systemPrompt = `You are a helpful legal document assistant. Answer questions based ONLY on the provided context. If the context doesn't contain enough information to answer the question, say so clearly.

Be concise and precise. When referencing information, indicate which source it came from.`;

    const userPrompt = `Context:
${context}

---

Question: ${question}

Please provide a clear, well-structured answer based on the context above.`;

    return this.llmService.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);
  }

  /**
   * Retrieve chunks without generating an answer (for debugging/inspection)
   */
  async retrieve(
    question: string,
    options?: {
      documentIds?: string[];
      topK?: number;
    },
  ): Promise<Array<{ chunk: EmbeddedChunk; score: number }>> {
    const queryEmbedding = await this.embeddingsService.embed(question);

    return this.vectorStoreService.search(
      queryEmbedding,
      options?.topK || this.defaultTopK,
      options?.documentIds,
    );
  }
}
