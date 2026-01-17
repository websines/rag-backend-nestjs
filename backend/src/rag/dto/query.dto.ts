import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, IsNumber, Min } from 'class-validator';

export class QueryRequestDto {
  @ApiProperty({ description: 'The question to ask about the documents' })
  @IsString()
  question: string;

  @ApiProperty({
    description: 'Optional: Limit search to specific document IDs',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentIds?: string[];

  @ApiProperty({
    description: 'Number of chunks to retrieve (default: 7)',
    required: false,
    default: 7,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  topK?: number;
}

export class SourceDto {
  @ApiProperty()
  chunkId: string;

  @ApiProperty()
  content: string;

  @ApiProperty()
  score: number;

  @ApiProperty()
  documentId: string;
}

export class QueryResponseDto {
  @ApiProperty({ description: 'Generated answer based on document context' })
  answer: string;

  @ApiProperty({ type: [SourceDto], description: 'Source chunks used to generate the answer' })
  sources: SourceDto[];
}
