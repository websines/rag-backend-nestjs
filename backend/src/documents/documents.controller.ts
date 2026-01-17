import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  HttpStatus,
  Sse,
  MessageEvent,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { Observable, map, finalize } from 'rxjs';
import { DocumentsService } from './documents.service';
import { DocumentJobService } from './document-job.service';
import { DocumentEventsService } from '../queue/document-events.service';
import { DocumentResponseDto, DocumentListResponseDto } from './dto/document-response.dto';

@ApiTags('documents')
@Controller('documents')
export class DocumentsController {
  constructor(
    private readonly documentsService: DocumentsService,
    private readonly documentJobService: DocumentJobService,
    private readonly documentEventsService: DocumentEventsService,
  ) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload a document for processing' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.ACCEPTED,
    type: DocumentResponseDto,
    description: 'Document accepted for processing',
  })
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({ fileType: /(pdf|text\/plain|application\/pdf)/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ): Promise<DocumentResponseDto> {
    // Create document record
    const document = await this.documentsService.create(file);

    // Schedule async processing via job service
    const { jobId } = await this.documentJobService.scheduleProcessing(document.id);

    // Return 202 Accepted with document info and job reference
    return {
      ...this.toResponseDto(document),
      jobId,
    };
  }

  @Get()
  @ApiOperation({ summary: 'List all documents' })
  @ApiResponse({ status: HttpStatus.OK, type: DocumentListResponseDto })
  async findAll(): Promise<DocumentListResponseDto> {
    const documents = await this.documentsService.findAll();
    return {
      documents: documents.map((doc) => this.toResponseDto(doc)),
      total: documents.length,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document by ID' })
  @ApiResponse({ status: HttpStatus.OK, type: DocumentResponseDto })
  async findOne(@Param('id') id: string): Promise<DocumentResponseDto> {
    const document = await this.documentsService.findById(id);
    return this.toResponseDto(document);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a document' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  async delete(@Param('id') id: string): Promise<void> {
    await this.documentsService.delete(id);
  }

  /**
   * SSE endpoint for real-time processing updates
   *
   * Clients connect and receive push notifications as the document
   * progresses through processing stages.
   *
   * Events:
   * - { stage: 'processing', progress: 10 }
   * - { stage: 'extracting', progress: 25 }
   * - { stage: 'chunking', progress: 50 }
   * - { stage: 'embedding', progress: 75 }
   * - { stage: 'completed', progress: 100 }
   * - { stage: 'failed', progress: 0, error: '...' }
   */
  @Sse(':id/events')
  @ApiOperation({ summary: 'Stream processing events for a document (SSE)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Server-Sent Events stream for document processing updates',
  })
  streamEvents(@Param('id') documentId: string): Observable<MessageEvent> {
    return this.documentEventsService.getProgressStream(documentId).pipe(
      map((event) => ({
        data: {
          status: event.stage,
          progress: event.progress,
          error: event.error,
          timestamp: event.timestamp,
        },
        type: 'status',
      })),
      finalize(() => {
        // Connection closed - cleanup if needed
      }),
    );
  }

  private toResponseDto(document: any): DocumentResponseDto {
    return {
      id: document.id,
      status: document.status,
      metadata: document.metadata,
      error: document.error,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
  }
}
