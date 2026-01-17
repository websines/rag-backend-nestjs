import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Custom domain exceptions for better error handling and clarity.
 */

export class VectorStoreException extends HttpException {
  constructor(message: string, cause?: Error) {
    super(
      {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        error: 'Vector Store Error',
        message,
        cause: cause?.message,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class VectorStoreUnavailableException extends VectorStoreException {
  constructor() {
    super('Vector store is not available. Please try again later.');
  }
}

export class EmbeddingException extends HttpException {
  constructor(message: string, cause?: Error) {
    super(
      {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        error: 'Embedding Service Error',
        message,
        cause: cause?.message,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class LLMException extends HttpException {
  constructor(message: string, cause?: Error) {
    super(
      {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        error: 'LLM Service Error',
        message,
        cause: cause?.message,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ProcessingException extends HttpException {
  constructor(message: string, documentId?: string, cause?: Error) {
    super(
      {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        error: 'Processing Error',
        message,
        documentId,
        cause: cause?.message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class ExtractionException extends HttpException {
  constructor(message: string, cause?: Error) {
    super(
      {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        error: 'Extraction Error',
        message,
        cause: cause?.message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
