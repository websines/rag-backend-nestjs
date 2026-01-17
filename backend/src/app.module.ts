import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ConfigModule } from './config/config.module';
import { CommonModule } from './common/common.module';
import { DocumentsModule } from './documents/documents.module';
import { EmbeddingsModule } from './embeddings/embeddings.module';
import { VectorStoreModule } from './vector-store/vector-store.module';
import { ProcessingModule } from './processing/processing.module';
import { QueueModule } from './queue/queue.module';
import { RagModule } from './rag/rag.module';
import { ExtractionModule } from './extraction/extraction.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule,
    EventEmitterModule.forRoot(),
    CommonModule,
    EmbeddingsModule,
    VectorStoreModule,
    DocumentsModule,
    ProcessingModule,
    QueueModule,
    RagModule,
    ExtractionModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
