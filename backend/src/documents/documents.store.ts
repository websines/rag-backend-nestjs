import { Injectable } from '@nestjs/common';
import { Document } from './entities/document.entity';

/**
 * In-memory document store.
 *
 * This can be replaced with a proper database repository (TypeORM, Prisma, etc.)
 * by implementing the same interface.
 */
@Injectable()
export class DocumentStore {
  private documents: Map<string, Document> = new Map();

  async save(document: Document): Promise<Document> {
    document.updatedAt = new Date();
    this.documents.set(document.id, document);
    return document;
  }

  async findById(id: string): Promise<Document | null> {
    return this.documents.get(id) || null;
  }

  async findAll(): Promise<Document[]> {
    return Array.from(this.documents.values());
  }

  async delete(id: string): Promise<boolean> {
    return this.documents.delete(id);
  }

  async exists(id: string): Promise<boolean> {
    return this.documents.has(id);
  }
}
