import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue, Job } from 'bullmq';
import { DOCUMENT_PROCESSING_QUEUE } from '../queue/queue.constants';

export interface DocumentJobResult {
  jobId: string;
}

/**
 * Abstracts job queue operations from the controller layer.
 *
 * This service encapsulates BullMQ infrastructure, allowing:
 * - Controllers to remain infrastructure-agnostic
 * - Easy testing with mock implementations
 * - Future queue provider swaps without controller changes
 */
@Injectable()
export class DocumentJobService {
  constructor(
    @InjectQueue(DOCUMENT_PROCESSING_QUEUE)
    private readonly queue: Queue,
  ) {}

  /**
   * Schedule a document for async processing
   */
  async scheduleProcessing(documentId: string): Promise<DocumentJobResult> {
    const job = await this.queue.add('ingest', { documentId });
    return { jobId: job.id as string };
  }

  /**
   * Get job status by ID
   */
  async getJobStatus(jobId: string): Promise<string | null> {
    const job = await this.queue.getJob(jobId);
    if (!job) return null;
    return await job.getState();
  }

  /**
   * Retry a failed job
   */
  async retryJob(jobId: string): Promise<void> {
    const job = await this.queue.getJob(jobId);
    if (job) {
      await job.retry();
    }
  }
}
