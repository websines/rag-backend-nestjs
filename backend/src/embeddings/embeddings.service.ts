import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

/**
 * EmbeddingsService handles vector embedding generation using a local model.
 *
 * Uses OpenAI-compatible API, so it works with LM Studio, Ollama, or any
 * local inference server that exposes the /v1/embeddings endpoint.
 */
@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);
  private readonly client: OpenAI;
  private readonly model: string;
  private readonly dimensions: number;

  constructor(private readonly configService: ConfigService) {
    const baseUrl = this.configService.get<string>('embedding.baseUrl');
    const apiKey = this.configService.get<string>('embedding.apiKey');
    this.model = this.configService.get<string>('embedding.model') || 'qwen3-0.6b';
    this.dimensions = this.configService.get<number>('embedding.dimensions') || 1024;

    this.client = new OpenAI({
      baseURL: baseUrl,
      apiKey: apiKey || 'not-needed',
    });

    this.logger.log(`Initialized with model: ${this.model} at ${baseUrl}`);
  }

  /**
   * Generate embedding for a single text
   */
  async embed(text: string): Promise<number[]> {
    try {
      const response = await this.client.embeddings.create({
        model: this.model,
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      this.logger.error(`Failed to generate embedding: ${error.message}`);
      throw error;
    }
  }

  /**
   * Generate embeddings for multiple texts (batch)
   */
  async embedBatch(texts: string[]): Promise<number[][]> {
    try {
      const response = await this.client.embeddings.create({
        model: this.model,
        input: texts,
      });

      // Sort by index to ensure order matches input
      return response.data
        .sort((a, b) => a.index - b.index)
        .map((item) => item.embedding);
    } catch (error) {
      this.logger.error(`Failed to generate batch embeddings: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get the dimensionality of embeddings from this model
   */
  getDimensions(): number {
    return this.dimensions;
  }

  /**
   * Health check for the embedding service
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.embed('health check');
      return true;
    } catch {
      return false;
    }
  }
}
