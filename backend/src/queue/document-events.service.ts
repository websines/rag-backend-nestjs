import { Injectable } from '@nestjs/common';
import { Subject, Observable, filter } from 'rxjs';
import { OnEvent } from '@nestjs/event-emitter';

export interface DocumentProgressEvent {
  documentId: string;
  stage: string;
  progress: number;
  error?: string;
  timestamp: string;
}

/**
 * Service that bridges BullMQ events to SSE streams.
 *
 * This uses a Subject (hot observable) to:
 * 1. Receive events from the processor via @OnEvent
 * 2. Expose filtered observables for specific documents
 * 3. Allow SSE endpoints to subscribe to real-time updates
 */
@Injectable()
export class DocumentEventsService {
  private readonly progressSubject = new Subject<DocumentProgressEvent>();

  /**
   * Handle progress events from the processor
   */
  @OnEvent('document.progress')
  handleProgress(event: DocumentProgressEvent): void {
    this.progressSubject.next(event);
  }

  /**
   * Handle failure events from the processor
   */
  @OnEvent('document.failed')
  handleFailed(event: { documentId: string; error: string; attempts: number }): void {
    this.progressSubject.next({
      documentId: event.documentId,
      stage: 'failed',
      progress: 0,
      error: event.error,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Get an observable for a specific document's progress
   * Used by SSE endpoints to stream updates to clients
   */
  getProgressStream(documentId: string): Observable<DocumentProgressEvent> {
    return this.progressSubject.asObservable().pipe(
      filter((event) => event.documentId === documentId),
    );
  }

  /**
   * Get all progress events (for admin/monitoring)
   */
  getAllProgressStream(): Observable<DocumentProgressEvent> {
    return this.progressSubject.asObservable();
  }
}
