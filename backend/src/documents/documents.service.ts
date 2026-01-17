import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { Document } from './entities/document.entity';
import { DocumentStore } from './documents.store';
import { DocumentStatus } from '../common/interfaces/processing.interface';

/**
 * DocumentsService handles document CRUD operations and file storage.
 *
 * Responsibilities:
 * - Create document records
 * - Store uploaded files
 * - Track document status
 * - Retrieve document information
 */
@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);
  private readonly uploadDir: string;

  constructor(
    private readonly store: DocumentStore,
    private readonly configService: ConfigService,
  ) {
    this.uploadDir = this.configService.get<string>('storage.uploadDir') || './uploads';
    this.ensureUploadDir();
  }

  private async ensureUploadDir(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
    } catch (error) {
      this.logger.error(`Failed to create upload directory: ${error.message}`);
    }
  }

  /**
   * Create a new document from an uploaded file
   */
  async create(file: Express.Multer.File): Promise<Document> {
    const id = randomUUID();
    const ext = path.extname(file.originalname);
    const filename = `${id}${ext}`;
    const filePath = path.join(this.uploadDir, filename);

    // Save file to disk
    await fs.writeFile(filePath, file.buffer);

    const document = new Document({
      id,
      status: DocumentStatus.PENDING,
      filePath,
      metadata: {
        filename: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        uploadedAt: new Date(),
      },
    });

    await this.store.save(document);
    this.logger.log(`Document created: ${id} (${file.originalname})`);

    return document;
  }

  /**
   * Get a document by ID
   */
  async findById(id: string): Promise<Document> {
    const document = await this.store.findById(id);
    if (!document) {
      throw new NotFoundException(`Document ${id} not found`);
    }
    return document;
  }

  /**
   * Get all documents
   */
  async findAll(): Promise<Document[]> {
    return this.store.findAll();
  }

  /**
   * Update document status
   */
  async updateStatus(
    id: string,
    status: DocumentStatus,
    error?: string,
  ): Promise<Document> {
    const document = await this.findById(id);
    document.setStatus(status, error);
    return this.store.save(document);
  }

  /**
   * Update document with extracted text
   */
  async updateTextContent(id: string, textContent: string): Promise<Document> {
    const document = await this.findById(id);
    document.textContent = textContent;
    document.updatedAt = new Date();
    return this.store.save(document);
  }

  /**
   * Delete a document and its file
   */
  async delete(id: string): Promise<void> {
    const document = await this.findById(id);

    // Delete file
    try {
      await fs.unlink(document.filePath);
    } catch (error) {
      this.logger.warn(`Failed to delete file: ${error.message}`);
    }

    await this.store.delete(id);
    this.logger.log(`Document deleted: ${id}`);
  }

  /**
   * Read file content as buffer
   */
  async readFile(id: string): Promise<Buffer> {
    const document = await this.findById(id);
    return fs.readFile(document.filePath);
  }
}
