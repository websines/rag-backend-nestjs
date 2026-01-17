import { Module, forwardRef } from '@nestjs/common';
import { ProcessingService } from './processing.service';
import { DocumentsModule } from '../documents/documents.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { VectorStoreModule } from '../vector-store/vector-store.module';

@Module({
  imports: [
    forwardRef(() => DocumentsModule),
    EmbeddingsModule,
    VectorStoreModule,
  ],
  providers: [ProcessingService],
  exports: [ProcessingService],
})
export class ProcessingModule {}
