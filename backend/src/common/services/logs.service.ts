import { Injectable } from '@nestjs/common';
import { Subject, Observable } from 'rxjs';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  type: 'request' | 'response' | 'system';
  method?: string;
  path?: string;
  statusCode?: number;
  duration?: number;
  message: string;
  error?: string;
}

/**
 * In-memory log storage with SSE streaming capability.
 * Keeps last 100 logs and broadcasts new logs to connected clients.
 */
@Injectable()
export class LogsService {
  private logs: LogEntry[] = [];
  private readonly maxLogs = 100;
  private readonly logSubject = new Subject<LogEntry>();

  /**
   * Add a log entry and broadcast to subscribers
   */
  addLog(log: LogEntry): void {
    this.logs.push(log);

    // Keep only last N logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Broadcast to SSE subscribers
    this.logSubject.next(log);
  }

  /**
   * Add a system log (not from HTTP interceptor)
   */
  addSystemLog(level: 'info' | 'warn' | 'error', message: string): void {
    this.addLog({
      id: Math.random().toString(36).substring(2, 10),
      timestamp: new Date().toISOString(),
      level,
      type: 'system',
      message,
    });
  }

  /**
   * Get recent logs
   */
  getRecentLogs(limit: number = 50): LogEntry[] {
    return this.logs.slice(-limit);
  }

  /**
   * Get observable for SSE streaming
   */
  getLogStream(): Observable<LogEntry> {
    return this.logSubject.asObservable();
  }

  /**
   * Clear all logs
   */
  clearLogs(): void {
    this.logs = [];
  }
}
