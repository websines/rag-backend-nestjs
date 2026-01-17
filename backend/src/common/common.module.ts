import { Module, Global } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LLMService } from './services/llm.service';
import { LogsService } from './services/logs.service';
import { LogsController } from './logs.controller';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Global()
@Module({
  controllers: [LogsController],
  providers: [
    LLMService,
    LogsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
  exports: [LLMService, LogsService],
})
export class CommonModule {}
