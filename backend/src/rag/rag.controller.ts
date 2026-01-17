import { Controller, Post, Body, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RagService } from './rag.service';
import { QueryRequestDto, QueryResponseDto } from './dto/query.dto';

@ApiTags('rag')
@Controller('rag')
export class RagController {
  constructor(private readonly ragService: RagService) {}

  @Post('query')
  @ApiOperation({ summary: 'Query documents using RAG' })
  @ApiResponse({ status: HttpStatus.OK, type: QueryResponseDto })
  async query(@Body() dto: QueryRequestDto): Promise<QueryResponseDto> {
    return this.ragService.query(dto.question, {
      documentIds: dto.documentIds,
      topK: dto.topK,
    });
  }
}
