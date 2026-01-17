import { ApiProperty } from '@nestjs/swagger';

export class ExtractedEntityDto {
  @ApiProperty({ description: 'Entity type (PERSON, ORGANIZATION, DATE, etc.)' })
  type: string;

  @ApiProperty({ description: 'Extracted value' })
  value: string;

  @ApiProperty({ description: 'Confidence score', required: false })
  confidence?: number;
}

export class ExtractedRelationDto {
  @ApiProperty({ description: 'Subject entity' })
  subject: string;

  @ApiProperty({ description: 'Relationship type' })
  predicate: string;

  @ApiProperty({ description: 'Object entity' })
  object: string;

  @ApiProperty({ description: 'Confidence score', required: false })
  confidence?: number;
}

export class ExtractionResponseDto {
  @ApiProperty({ type: [ExtractedEntityDto] })
  entities: ExtractedEntityDto[];

  @ApiProperty({ type: [ExtractedRelationDto] })
  relations: ExtractedRelationDto[];
}

export class ExtractTextRequestDto {
  @ApiProperty({ description: 'Text to extract entities from' })
  text: string;
}
