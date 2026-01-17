import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { EmbeddingsService } from './embeddings/embeddings.service';
import { LLMService } from './common/services/llm.service';
import { VectorStoreService } from './vector-store/vector-store.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly embeddingsService: EmbeddingsService,
    private readonly llmService: LLMService,
    private readonly vectorStoreService: VectorStoreService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Health check' })
  async check() {
    const [embeddingHealth, llmHealth] = await Promise.all([
      this.embeddingsService.healthCheck().catch(() => false),
      this.llmService.healthCheck().catch(() => false),
    ]);

    const chunkCount = await this.vectorStoreService.getChunkCount();

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        embedding: embeddingHealth ? 'healthy' : 'unhealthy',
        llm: llmHealth ? 'healthy' : 'unhealthy',
        vectorStore: {
          status: 'healthy',
          backend: this.vectorStoreService.getStorageMode(),
          chunkCount,
        },
      },
    };
  }
}
