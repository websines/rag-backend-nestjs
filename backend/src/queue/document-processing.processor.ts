import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ProcessingService } from '../processing/processing.service';
import { DOCUMENT_PROCESSING_QUEUE } from './queue.constants';

export interface DocumentJobData {
  documentId: string;
}

export interface DocumentJobProgress {
  stage: string;
  progress: number;
}

/**
 * Worker that processes document ingestion jobs from the queue.
 *
 * This processor:
 * 1. Picks up jobs from the 'document-processing' queue
 * 2. Delegates to ProcessingService for actual work
 * 3. Emits events for SSE updates
 * 4. Handles retries automatically via BullMQ
 */
@Processor(DOCUMENT_PROCESSING_QUEUE)
export class DocumentProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(DocumentProcessingProcessor.name);

  constructor(
    private readonly processingService: ProcessingService,
    private readonly eventEmitter: EventEmitter2,
  ) {
    super();
  }

  /**
   * Main job handler - processes document ingestion
   */
  async process(job: Job<DocumentJobData>): Promise<void> {
    const { documentId } = job.data;
    this.logger.log(`Processing job ${job.id} for document: ${documentId}`);

    try {
      // Emit start event
      this.emitProgress(documentId, 'processing', 0);

      // Update progress at each stage
      // The ProcessingService handles the actual work, we track progress here
      await job.updateProgress(10);
      this.emitProgress(documentId, 'extracting', 10);

      // Process the document (this updates status internally)
      await this.processingService.processDocument(documentId);

      // Final progress update
      await job.updateProgress(100);
      this.emitProgress(documentId, 'completed', 100);

      this.logger.log(`Job ${job.id} completed for document: ${documentId}`);
    } catch (error) {
      this.logger.error(`Job ${job.id} failed: ${error.message}`);
      this.emitProgress(documentId, 'failed', 0, error.message);
      throw error; // Re-throw to trigger retry
    }
  }

  /**
   * Emit progress events for SSE subscribers
   */
  private emitProgress(
    documentId: string,
    stage: string,
    progress: number,
    error?: string,
  ): void {
    this.eventEmitter.emit('document.progress', {
      documentId,
      stage,
      progress,
      error,
      timestamp: new Date().toISOString(),
    });
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<DocumentJobData>): void {
    this.logger.log(`Job ${job.id} completed successfully`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<DocumentJobData>, error: Error): void {
    this.logger.error(`Job ${job.id} failed after ${job.attemptsMade} attempts: ${error.message}`);

    // If all retries exhausted, emit final failure
    if (job.attemptsMade >= (job.opts.attempts || 3)) {
      this.eventEmitter.emit('document.failed', {
        documentId: job.data.documentId,
        error: error.message,
        attempts: job.attemptsMade,
      });
    }
  }

  @OnWorkerEvent('active')
  onActive(job: Job<DocumentJobData>): void {
    this.logger.log(`Job ${job.id} started processing (attempt ${job.attemptsMade + 1})`);
  }
}
