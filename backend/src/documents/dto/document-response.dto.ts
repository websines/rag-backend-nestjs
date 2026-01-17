import { ApiProperty } from '@nestjs/swagger';
import { DocumentStatus } from '../../common/interfaces/processing.interface';

export class DocumentMetadataDto {
  @ApiProperty()
  filename: string;

  @ApiProperty()
  mimeType: string;

  @ApiProperty()
  size: number;

  @ApiProperty()
  uploadedAt: Date;

  @ApiProperty({ required: false })
  pageCount?: number;
}

export class DocumentResponseDto {
  @ApiProperty({ description: 'Document ID' })
  id: string;

  @ApiProperty({ enum: DocumentStatus, description: 'Processing status' })
  status: DocumentStatus;

  @ApiProperty({ description: 'Document metadata', type: DocumentMetadataDto })
  metadata: DocumentMetadataDto;

  @ApiProperty({ description: 'Error message if processing failed', required: false })
  error?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;

  @ApiProperty({ description: 'Processing job ID (for queue tracking)', required: false })
  jobId?: string;
}

export class DocumentListResponseDto {
  @ApiProperty({ type: [DocumentResponseDto] })
  documents: DocumentResponseDto[];

  @ApiProperty()
  total: number;
}
