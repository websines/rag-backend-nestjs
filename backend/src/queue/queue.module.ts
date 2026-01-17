import { Module, forwardRef } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DocumentProcessingProcessor } from './document-processing.processor';
import { DocumentEventsService } from './document-events.service';
import { ProcessingModule } from '../processing/processing.module';
import { DOCUMENT_PROCESSING_QUEUE } from './queue.constants';

export { DOCUMENT_PROCESSING_QUEUE } from './queue.constants';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('redis.host'),
          port: configService.get<number>('redis.port'),
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue({
      name: DOCUMENT_PROCESSING_QUEUE,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000, // 1s, 5s, 30s with exponential
        },
        removeOnComplete: {
          age: 3600, // Keep completed jobs for 1 hour
          count: 100, // Keep last 100 completed jobs
        },
        removeOnFail: {
          age: 86400, // Keep failed jobs for 24 hours
        },
      },
    }),
    forwardRef(() => ProcessingModule),
  ],
  providers: [DocumentProcessingProcessor, DocumentEventsService],
  exports: [BullModule, DocumentEventsService],
})
export class QueueModule {}
