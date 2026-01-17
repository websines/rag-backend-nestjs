import { Injectable, Logger } from '@nestjs/common';
import { LLMService } from '../common/services/llm.service';
import { DocumentsService } from '../documents/documents.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import {
  ExtractedEntity,
  ExtractedRelation,
} from '../common/interfaces/processing.interface';
import { ExtractionException } from '../common/exceptions/domain.exceptions';

interface ExtractionResult {
  entities: ExtractedEntity[];
  relations: ExtractedRelation[];
}

/**
 * ExtractionService handles named entity recognition and relation extraction.
 *
 * Uses the local LLM with structured prompts to extract:
 * - Legal entities (parties, courts, dates, monetary amounts, etc.)
 * - Relations between entities (represents, agrees_to, filed_against, etc.)
 */
@Injectable()
export class ExtractionService {
  private readonly logger = new Logger(ExtractionService.name);

  constructor(
    private readonly llmService: LLMService,
    private readonly documentsService: DocumentsService,
    private readonly vectorStoreService: VectorStoreService,
  ) {}

  /**
   * Extract entities and relations from a document
   */
  async extractFromDocument(documentId: string): Promise<ExtractionResult> {
    const chunks = await this.vectorStoreService.getChunksByDocument(documentId);

    if (chunks.length === 0) {
      return { entities: [], relations: [] };
    }

    const allEntities: ExtractedEntity[] = [];
    const allRelations: ExtractedRelation[] = [];

    // Process chunks - continue on individual failures to get partial results
    let failedChunks = 0;
    for (const chunk of chunks) {
      try {
        const result = await this.extractFromText(chunk.content, chunk.id);
        allEntities.push(...result.entities);
        allRelations.push(...result.relations);
      } catch (error) {
        failedChunks++;
        this.logger.warn(`Extraction failed for chunk ${chunk.id}: ${(error as Error).message}`);
        // Continue processing other chunks - partial results are better than none
      }
    }

    // If all chunks failed, throw an exception
    if (failedChunks === chunks.length) {
      throw new ExtractionException(`Extraction failed for all ${chunks.length} chunks`);
    }

    if (failedChunks > 0) {
      this.logger.warn(`Extraction completed with ${failedChunks}/${chunks.length} chunk failures`);
    }

    // Deduplicate entities
    const uniqueEntities = this.deduplicateEntities(allEntities);

    return {
      entities: uniqueEntities,
      relations: allRelations,
    };
  }

  /**
   * Extract entities and relations from a text chunk
   */
  async extractFromText(text: string, chunkId: string): Promise<ExtractionResult> {
    const systemPrompt = `You are a legal document analyzer. Extract named entities and relationships from the given text.

Return a JSON object with this exact structure:
{
  "entities": [
    {
      "type": "PERSON|ORGANIZATION|DATE|MONEY|LOCATION|COURT|CLAUSE_TYPE|LEGAL_TERM",
      "value": "the extracted value",
      "confidence": 0.0-1.0
    }
  ],
  "relations": [
    {
      "subject": "entity value",
      "predicate": "relationship type (e.g., represents, agrees_to, filed_against, is_party_to, signed_on)",
      "object": "entity value",
      "confidence": 0.0-1.0
    }
  ]
}

Focus on legal-relevant entities: parties, dates, monetary amounts, courts, legal terms, and clause types.
If no entities or relations are found, return empty arrays.
Return ONLY valid JSON, no explanation.`;

    const userPrompt = `Extract entities and relations from this legal text:

${text}`;

    try {
      const result = await this.llmService.chatWithJson<{
        entities: Array<{
          type: string;
          value: string;
          confidence?: number;
        }>;
        relations: Array<{
          subject: string;
          predicate: string;
          object: string;
          confidence?: number;
        }>;
      }>([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ]);

      return {
        entities: (result.entities || []).map((e) => ({
          type: e.type,
          value: e.value,
          confidence: e.confidence,
          source: {
            chunkId,
            startChar: 0, // Would need more sophisticated extraction for precise positions
            endChar: 0,
          },
        })),
        relations: (result.relations || []).map((r) => ({
          subject: r.subject,
          predicate: r.predicate,
          object: r.object,
          confidence: r.confidence,
          sourceChunkId: chunkId,
        })),
      };
    } catch (error) {
      this.logger.error(`Failed to extract from text: ${(error as Error).message}`);
      throw new ExtractionException('Failed to extract entities from text', error as Error);
    }
  }

  /**
   * Deduplicate entities by type and value
   */
  private deduplicateEntities(entities: ExtractedEntity[]): ExtractedEntity[] {
    const seen = new Map<string, ExtractedEntity>();

    for (const entity of entities) {
      const key = `${entity.type}:${entity.value.toLowerCase()}`;
      const existing = seen.get(key);

      if (!existing || (entity.confidence || 0) > (existing.confidence || 0)) {
        seen.set(key, entity);
      }
    }

    return Array.from(seen.values());
  }
}
