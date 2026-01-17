import { Controller, Get, Sse, MessageEvent, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Observable, map } from 'rxjs';
import { LogsService, LogEntry } from './services/logs.service';

@ApiTags('logs')
@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  /**
   * Get recent logs
   */
  @Get()
  @ApiOperation({ summary: 'Get recent logs' })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of recent log entries' })
  getRecentLogs(): { logs: LogEntry[] } {
    return { logs: this.logsService.getRecentLogs(50) };
  }

  /**
   * Stream logs via SSE
   */
  @Sse('stream')
  @ApiOperation({ summary: 'Stream logs in real-time (SSE)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Server-Sent Events stream of logs' })
  streamLogs(): Observable<MessageEvent> {
    return this.logsService.getLogStream().pipe(
      map((log) => ({
        data: log,
        type: 'log',
      })),
    );
  }

  /**
   * Clear all logs
   */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Clear all logs' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  clearLogs(): void {
    this.logsService.clearLogs();
  }
}
