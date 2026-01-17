import { Controller, Post, Get, Body, Param, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ExtractionService } from './extraction.service';
import {
  ExtractionResponseDto,
  ExtractTextRequestDto,
} from './dto/extraction.dto';

@ApiTags('extraction')
@Controller('extraction')
export class ExtractionController {
  constructor(private readonly extractionService: ExtractionService) {}

  @Get('document/:id')
  @ApiOperation({ summary: 'Extract entities and relations from a document' })
  @ApiResponse({ status: HttpStatus.OK, type: ExtractionResponseDto })
  async extractFromDocument(
    @Param('id') documentId: string,
  ): Promise<ExtractionResponseDto> {
    return this.extractionService.extractFromDocument(documentId);
  }

  @Post('text')
  @ApiOperation({ summary: 'Extract entities and relations from raw text' })
  @ApiResponse({ status: HttpStatus.OK, type: ExtractionResponseDto })
  async extractFromText(
    @Body() dto: ExtractTextRequestDto,
  ): Promise<ExtractionResponseDto> {
    const result = await this.extractionService.extractFromText(
      dto.text,
      'direct-input',
    );
    return {
      entities: result.entities.map((e) => ({
        type: e.type,
        value: e.value,
        confidence: e.confidence,
      })),
      relations: result.relations.map((r) => ({
        subject: r.subject,
        predicate: r.predicate,
        object: r.object,
        confidence: r.confidence,
      })),
    };
  }
}
