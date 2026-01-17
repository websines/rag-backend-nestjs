import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request } from 'express';
import { LogsService, LogEntry } from '../services/logs.service';

/**
 * Logging interceptor that captures all HTTP requests and responses.
 * Logs are stored in memory and can be streamed to the frontend via SSE.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  constructor(private readonly logsService: LogsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, url, body } = request;
    const startTime = Date.now();
    const traceId = this.generateTraceId();

    // Log request
    const requestLog: LogEntry = {
      id: traceId,
      timestamp: new Date().toISOString(),
      level: 'info',
      type: 'request',
      method,
      path: url,
      message: `→ ${method} ${url}`,
    };
    this.logsService.addLog(requestLog);
    this.logger.log(`→ ${method} ${url} [${traceId}]`);

    return next.handle().pipe(
      tap((response) => {
        const duration = Date.now() - startTime;
        const statusCode = context.switchToHttp().getResponse().statusCode;

        const responseLog: LogEntry = {
          id: `${traceId}-res`,
          timestamp: new Date().toISOString(),
          level: 'info',
          type: 'response',
          method,
          path: url,
          statusCode,
          duration,
          message: `← ${method} ${url} ${statusCode} ${duration}ms`,
        };
        this.logsService.addLog(responseLog);
        this.logger.log(`← ${method} ${url} ${statusCode} ${duration}ms [${traceId}]`);
      }),
      catchError((error) => {
        const duration = Date.now() - startTime;
        const statusCode = error.status || 500;

        const errorLog: LogEntry = {
          id: `${traceId}-err`,
          timestamp: new Date().toISOString(),
          level: 'error',
          type: 'response',
          method,
          path: url,
          statusCode,
          duration,
          message: `✗ ${method} ${url} ${statusCode} ${duration}ms - ${error.message}`,
          error: error.message,
        };
        this.logsService.addLog(errorLog);
        this.logger.error(`✗ ${method} ${url} ${statusCode} ${duration}ms [${traceId}]`);

        throw error;
      }),
    );
  }

  private generateTraceId(): string {
    return Math.random().toString(36).substring(2, 10);
  }
}
