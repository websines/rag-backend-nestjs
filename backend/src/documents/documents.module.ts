import { Module, forwardRef } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { DocumentStore } from './documents.store';
import { DocumentJobService } from './document-job.service';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [
    MulterModule.register({
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
      },
    }),
    forwardRef(() => QueueModule),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService, DocumentStore, DocumentJobService],
  exports: [DocumentsService, DocumentStore],
})
export class DocumentsModule {}
