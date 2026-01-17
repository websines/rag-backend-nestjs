# Document RAG Backend - Design Document

## Overview

A backend system for processing documents using Retrieval-Augmented Generation (RAG). Users upload files (PDFs, text), which are processed through a pipeline that extracts text, chunks it, generates embeddings, and stores them in a vector database. The system supports semantic search queries and entity extraction.

---

## Technology Stack

| Component | Technology | Rationale |
|-----------|------------|-----------|
| **Framework** | Nest.js (TypeScript) | Modular architecture, dependency injection, enterprise patterns |
| **Vector Database** | ChromaDB | Persistent, easy local development, good JS support |
| **LLM** | OpenAI-compatible API (local or cloud) | Works with LM Studio, Ollama, OpenAI, or any compatible provider |
| **Embeddings** | OpenAI-compatible API (local or cloud) | Flexible deployment, same interface for local/cloud |
| **Text Splitting** | LangChain TextSplitters | Battle-tested, configurable chunking strategies |
| **PDF Parsing** | pdf-parse | Lightweight, pure JavaScript |
| **API Documentation** | Swagger/OpenAPI | Auto-generated, interactive docs |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              Client                                      │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         Nest.js Application                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │
│  │  Documents  │  │  Processing │  │     RAG     │  │  Extraction │    │
│  │  Controller │  │   Service   │  │   Service   │  │   Service   │    │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘    │
│         │                │                │                │            │
│         ▼                ▼                ▼                ▼            │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                      Shared Services                             │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │   │
│  │  │  Embeddings  │  │  VectorStore │  │     LLM      │           │   │
│  │  │   Service    │  │   Service    │  │   Service    │           │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘           │   │
│  └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
         │                      │                      │
         ▼                      ▼                      ▼
┌─────────────┐        ┌─────────────┐        ┌─────────────┐
│  Local LLM  │        │  ChromaDB   │        │ File System │
│  (Embeddings│        │  (Vectors)  │        │  (Uploads)  │
│  + Chat)    │        │             │        │             │
└─────────────┘        └─────────────┘        └─────────────┘
```

---

## Module Structure

```
src/
├── common/
│   ├── interfaces/          # Shared TypeScript interfaces
│   │   └── processing.interface.ts
│   ├── services/
│   │   └── llm.service.ts   # LLM chat completions
│   └── common.module.ts
├── config/
│   ├── configuration.ts     # Environment configuration
│   └── config.module.ts
├── documents/
│   ├── dto/                 # Request/Response DTOs
│   ├── entities/            # Document entity
│   ├── documents.controller.ts  # Includes SSE endpoint
│   ├── documents.service.ts
│   ├── documents.store.ts   # In-memory document store
│   └── documents.module.ts
├── embeddings/
│   ├── embeddings.service.ts
│   └── embeddings.module.ts
├── vector-store/
│   ├── vector-store.service.ts  # ChromaDB + in-memory fallback
│   └── vector-store.module.ts
├── queue/                       # BullMQ job queue
│   ├── queue.constants.ts       # Queue name constants
│   ├── queue.module.ts          # BullMQ configuration
│   ├── document-processing.processor.ts  # Job worker
│   └── document-events.service.ts  # SSE event bridge
├── processing/
│   ├── processing.service.ts    # Pipeline orchestration
│   └── processing.module.ts
├── rag/
│   ├── dto/
│   ├── rag.controller.ts
│   ├── rag.service.ts
│   └── rag.module.ts
├── extraction/
│   ├── dto/
│   ├── extraction.controller.ts
│   ├── extraction.service.ts
│   └── extraction.module.ts
├── health.controller.ts
├── app.module.ts
└── main.ts
```

---

## API Specification

### Base URL
```
http://localhost:3000
```

### Swagger Documentation
```
http://localhost:3000/api
```

---

### Documents API

#### Upload Document
```http
POST /documents/upload
Content-Type: multipart/form-data
```

**Request Body:**
| Field | Type | Description |
|-------|------|-------------|
| `file` | File | PDF or text file (max 10MB) |

**Response:** `201 Created`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "pending",
  "metadata": {
    "filename": "contract.pdf",
    "mimeType": "application/pdf",
    "size": 245678,
    "uploadedAt": "2026-01-17T12:00:00.000Z"
  },
  "createdAt": "2026-01-17T12:00:00.000Z",
  "updatedAt": "2026-01-17T12:00:00.000Z"
}
```

**Status Flow:**
```
pending → processing → chunking → embedding → completed
                                           ↘ failed
```

---

#### List Documents
```http
GET /documents
```

**Response:** `200 OK`
```json
{
  "documents": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "status": "completed",
      "metadata": { ... },
      "createdAt": "2026-01-17T12:00:00.000Z",
      "updatedAt": "2026-01-17T12:00:05.000Z"
    }
  ],
  "total": 1
}
```

---

#### Get Document
```http
GET /documents/:id
```

**Response:** `200 OK`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "metadata": {
    "filename": "contract.pdf",
    "mimeType": "application/pdf",
    "size": 245678,
    "uploadedAt": "2026-01-17T12:00:00.000Z"
  },
  "createdAt": "2026-01-17T12:00:00.000Z",
  "updatedAt": "2026-01-17T12:00:05.000Z"
}
```

**Error Response:** `404 Not Found`
```json
{
  "statusCode": 404,
  "message": "Document 550e8400-... not found"
}
```

---

#### Delete Document
```http
DELETE /documents/:id
```

**Response:** `204 No Content`

---

### RAG API

#### Query Documents
```http
POST /rag/query
Content-Type: application/json
```

**Request Body:**
```json
{
  "question": "What are the termination clauses in this contract?",
  "documentIds": ["550e8400-..."],  // optional: limit to specific docs
  "topK": 5                          // optional: number of chunks to retrieve
}
```

**Response:** `200 OK`
```json
{
  "answer": "Based on the contract, there are two termination clauses: (1) Either party may terminate with 30 days written notice [Source 1], and (2) Immediate termination is permitted in case of material breach [Source 2].",
  "sources": [
    {
      "chunkId": "chunk-uuid-1",
      "content": "Section 8.1: Either party may terminate this agreement by providing thirty (30) days written notice...",
      "score": 0.89,
      "documentId": "550e8400-..."
    },
    {
      "chunkId": "chunk-uuid-2",
      "content": "Section 8.2: Notwithstanding the foregoing, either party may terminate immediately upon material breach...",
      "score": 0.85,
      "documentId": "550e8400-..."
    }
  ]
}
```

---

### Extraction API

#### Extract from Document
```http
GET /extraction/document/:id
```

**Response:** `200 OK`
```json
{
  "entities": [
    {
      "type": "ORGANIZATION",
      "value": "Acme Corporation",
      "confidence": 0.95
    },
    {
      "type": "PERSON",
      "value": "John Smith",
      "confidence": 0.92
    },
    {
      "type": "DATE",
      "value": "January 1, 2026",
      "confidence": 0.98
    },
    {
      "type": "MONEY",
      "value": "$50,000",
      "confidence": 0.97
    }
  ],
  "relations": [
    {
      "subject": "Acme Corporation",
      "predicate": "agrees_to_pay",
      "object": "$50,000",
      "confidence": 0.88
    },
    {
      "subject": "John Smith",
      "predicate": "represents",
      "object": "Acme Corporation",
      "confidence": 0.85
    }
  ]
}
```

---

#### Extract from Text
```http
POST /extraction/text
Content-Type: application/json
```

**Request Body:**
```json
{
  "text": "This Agreement is entered into by Acme Corporation and Beta Inc. on January 15, 2026..."
}
```

**Response:** `200 OK`
```json
{
  "entities": [...],
  "relations": [...]
}
```

---

### Health API

#### Health Check
```http
GET /health
```

**Response:** `200 OK`
```json
{
  "status": "ok",
  "timestamp": "2026-01-17T12:00:00.000Z",
  "services": {
    "embedding": "healthy",
    "llm": "healthy",
    "vectorStore": {
      "status": "healthy",
      "backend": "chromadb",
      "chunkCount": 150
    }
  }
}
```

---

## Domain Modeling

This section describes the core domain concepts, their relationships, and the reasoning behind the model design.

### Bounded Contexts

The system is organized into distinct bounded contexts, each with clear responsibilities:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            BOUNDED CONTEXTS                                  │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐
│   DOCUMENT MGMT     │  │     PROCESSING      │  │     RETRIEVAL       │
│   ───────────────   │  │   ───────────────   │  │   ───────────────   │
│                     │  │                     │  │                     │
│  • Upload files     │  │  • Text extraction  │  │  • Semantic search  │
│  • Store metadata   │──│  • Chunking         │──│  • Context building │
│  • Track lifecycle  │  │  • Embedding gen    │  │  • Answer synthesis │
│  • Delete documents │  │  • Vector storage   │  │  • Source citation  │
│                     │  │                     │  │                     │
│  Owner: Documents   │  │  Owner: Processing  │  │  Owner: RAG         │
│          Module     │  │          Module     │  │       Module        │
└─────────────────────┘  └─────────────────────┘  └─────────────────────┘
          │                        │                        │
          └────────────────────────┼────────────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │      SHARED KERNEL          │
                    │   ────────────────────      │
                    │  • Embeddings Service       │
                    │  • Vector Store Service     │
                    │  • LLM Service              │
                    │                             │
                    │  Owner: Common Module       │
                    └─────────────────────────────┘
```

**Why Bounded Contexts?**
- Each context can evolve independently (e.g., swap ChromaDB for Pinecone without touching document management)
- Clear ownership makes it obvious where to add new features
- Shared kernel contains only truly shared infrastructure, not domain logic

---

### Aggregate: Document

The **Document** is the central aggregate in the system. It represents a user-uploaded file and its processing lifecycle.

```
┌─────────────────────────────────────────────────────────────────┐
│                    DOCUMENT AGGREGATE                            │
│                    (Aggregate Root)                              │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Document                                                        │
│  ─────────                                                       │
│  id: UUID                    ← Identity (immutable)             │
│  status: DocumentStatus      ← Lifecycle state                  │
│  metadata: DocumentMetadata  ← Value object                     │
│  filePath: string           ← Reference to binary               │
│  textContent?: string       ← Extracted text (populated later)  │
│  error?: string             ← Failure reason if status=failed   │
│  createdAt: Date                                                │
│  updatedAt: Date                                                │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │  DocumentMetadata (Value Object)                            ││
│  │  ─────────────────────────────                              ││
│  │  filename: string         ← Original filename               ││
│  │  mimeType: string         ← application/pdf, text/plain     ││
│  │  size: number             ← Bytes                           ││
│  │  uploadedAt: Date         ← When user uploaded              ││
│  │  pageCount?: number       ← PDF-specific                    ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
           │
           │ Generates (1:N, eventually consistent)
           ▼
┌─────────────────────────────────────────────────────────────────┐
│  TextChunk                                                       │
│  ─────────                                                       │
│  id: UUID                                                        │
│  documentId: UUID            ← Back-reference to aggregate      │
│  content: string             ← The actual text                  │
│  embedding: number[]         ← Vector representation            │
│  metadata: ChunkMetadata     ← Value object                     │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │  ChunkMetadata (Value Object)                               ││
│  │  ──────────────────────────                                 ││
│  │  chunkIndex: number       ← Position in document            ││
│  │  startChar: number        ← Character offset                ││
│  │  endChar: number          ← Character offset                ││
│  │  pageNumber?: number      ← PDF page if available           ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

**Why Document as Aggregate Root?**
- All operations go through the Document: upload, process, query, delete
- Chunks are meaningless without their parent document
- Status is the single source of truth for document lifecycle
- Deleting a document cascades to its chunks (consistency boundary)

**Why Separate Chunks from Document?**
- Chunks are stored in a vector database (ChromaDB), not with the document
- This is an **eventually consistent** relationship: upload returns before chunks exist
- The trade-off is speed (fast upload) vs. consistency (chunks arrive later)

---

### Value Objects

Value objects are immutable and compared by their attributes, not identity.

| Value Object | Attributes | Why It's a Value Object |
|--------------|------------|-------------------------|
| `DocumentMetadata` | filename, mimeType, size, uploadedAt | Describes the file, never changes after upload |
| `ChunkMetadata` | chunkIndex, startChar, endChar | Position info, derived from text splitting |
| `ExtractedEntity` | type, value, confidence, source | NER result, immutable once extracted |
| `ExtractedRelation` | subject, predicate, object | Knowledge graph triple, immutable |
| `SourceChunk` | chunkId, content, score | Search result, ephemeral |

---

### Entity Relationships

```
┌─────────────────────────────────────────────────────────────────┐
│                    ENTITY RELATIONSHIP DIAGRAM                   │
└─────────────────────────────────────────────────────────────────┘

    ┌──────────────┐
    │   Document   │
    │──────────────│
    │ id (PK)      │
    │ status       │───────────────────────────────────┐
    │ metadata     │                                   │
    │ filePath     │                                   │
    │ textContent  │                                   │
    │ error?       │                                   │
    └──────┬───────┘                                   │
           │                                           │
           │ 1:N (eventually consistent)               │
           ▼                                           │
    ┌──────────────┐                                   │
    │  TextChunk   │                                   │
    │──────────────│                                   │
    │ id (PK)      │                                   │
    │ documentId   │◄──────────────────────────────────┤
    │   (FK)       │                                   │
    │ content      │                                   │
    │ embedding[]  │ ← Stored in ChromaDB              │
    │ chunkIndex   │                                   │
    └──────┬───────┘                                   │
           │                                           │
           │ 1:N (derived via LLM extraction)          │
           ▼                                           │
    ┌──────────────┐      ┌──────────────┐            │
    │   Entity     │      │   Relation   │            │
    │──────────────│      │──────────────│            │
    │ type         │      │ subject      │            │
    │ value        │◄────►│ predicate    │            │
    │ confidence   │      │ object       │            │
    │ sourceChunk  │      │ sourceChunk  │────────────┘
    └──────────────┘      └──────────────┘
```

---

### Storage Distribution

| Entity | Storage | Why This Choice |
|--------|---------|-----------------|
| Document | In-memory (DocumentStore) | **Speed**: Metadata is small and frequently accessed. **Trade-off**: Lost on restart (would use PostgreSQL in production). |
| TextChunk | ChromaDB | **Requirement**: Vector similarity search needs specialized storage. ChromaDB handles embedding indexing efficiently. |
| Embeddings | ChromaDB (with chunks) | **Colocation**: Keeping embeddings with their text in ChromaDB avoids joins during search. |
| Entities/Relations | Document record | **Simplicity**: Derived data, only needed when viewing a specific document. No need for separate storage. |
| Files | Local filesystem | **Simplicity**: Binary storage. In production, would use S3 with presigned URLs. |

---

### Document Status State Machine

The document lifecycle is modeled as a finite state machine:

```
                    ┌─────────────────────────────────────────┐
                    │           RETRY LOOP                    │
                    │         (max 3 attempts)                │
                    ▼                                         │
              ┌──────────┐                                    │
  Upload ───► │ pending  │                                    │
              └────┬─────┘                                    │
                   │ Worker picks up job from Redis           │
                   ▼                                          │
              ┌──────────┐                                    │
              │processing│ ← Text extraction (pdf-parse)      │
              └────┬─────┘                                    │
                   │ Text extracted successfully              │
                   ▼                                          │
              ┌──────────┐                                    │
              │ chunking │ ← RecursiveCharacterTextSplitter   │
              └────┬─────┘                                    │
                   │ Chunks created                           │
                   ▼                                          │
              ┌──────────┐                                    │
              │embedding │ ← Batch embedding via LLM API      │
              └────┬─────┘                                    │
                   │                                          │
          ┌────────┴────────┐                                 │
          │                 │                                 │
          ▼                 ▼                                 │
    ┌──────────┐      ┌──────────┐                           │
    │completed │      │  failed  │ ────────────────────────────┘
    └──────────┘      └──────────┘
         │                 │
    [Queryable]       [Inspect & Retry]
```

**State Transition Rules:**

| From | To | Trigger | Side Effects |
|------|----|---------|--------------|
| *(initial)* | `pending` | File uploaded | Document created, file saved to disk |
| `pending` | `processing` | Worker dequeues job | None |
| `processing` | `chunking` | Text extracted | `textContent` populated |
| `chunking` | `embedding` | Chunks created | Chunks in memory, not yet persisted |
| `embedding` | `completed` | Vectors stored | Chunks persisted to ChromaDB |
| *(any)* | `failed` | Error after 3 retries | `error` field populated, job in dead letter queue |

**Why Explicit Status States?**
- **Observability**: Frontend can show progress (10% → 50% → 100%)
- **Debuggability**: Know exactly where processing failed
- **Idempotency**: Can safely retry from any state
- **Alternative considered**: Boolean `isProcessed` flag — rejected because it hides the "where" of failures

---

### Domain Events

The system uses domain events for cross-module communication:

| Event | Emitted By | Consumed By | Purpose |
|-------|------------|-------------|---------|
| `document.created` | DocumentsService | Worker (via BullMQ) | Trigger processing |
| `document.progress` | ProcessingService | SSE endpoint | Real-time UI updates |
| `document.completed` | ProcessingService | (Future: webhooks) | Notify external systems |
| `document.failed` | ProcessingService | (Future: alerting) | Trigger alerts |

**Why Events Instead of Direct Calls?**
- **Decoupling**: Processing module doesn't know about SSE implementation
- **Extensibility**: Can add webhooks, alerting without changing processing code
- **Testability**: Can test processing without standing up SSE infrastructure

### Document Entity
```typescript
interface Document {
  id: string;                    // UUID
  status: DocumentStatus;        // pending | processing | chunking | embedding | completed | failed
  metadata: {
    filename: string;
    mimeType: string;
    size: number;
    uploadedAt: Date;
    pageCount?: number;
  };
  filePath: string;              // Local storage path
  textContent?: string;          // Extracted text
  entities?: ExtractedEntity[];  // NER results
  relations?: ExtractedRelation[];
  error?: string;                // Error message if failed
  createdAt: Date;
  updatedAt: Date;
}
```

### Text Chunk
```typescript
interface TextChunk {
  id: string;                    // UUID
  documentId: string;            // Parent document
  content: string;               // Chunk text
  metadata: {
    chunkIndex: number;
    startChar: number;
    endChar: number;
    pageNumber?: number;
  };
}

interface EmbeddedChunk extends TextChunk {
  embedding: number[];           // Vector embedding
}
```

### Extracted Entity
```typescript
interface ExtractedEntity {
  type: string;                  // PERSON, ORGANIZATION, DATE, MONEY, etc.
  value: string;
  confidence?: number;
  source: {
    chunkId: string;
    startChar: number;
    endChar: number;
  };
}
```

### Extracted Relation
```typescript
interface ExtractedRelation {
  subject: string;
  predicate: string;             // represents, agrees_to, filed_against, etc.
  object: string;
  confidence?: number;
  sourceChunkId: string;
}
```

---

## Processing Pipeline

### Document Ingestion Flow

```
1. Upload Request
   └─→ DocumentsController.upload()
       └─→ Validate file (size, type)
       └─→ Save to disk
       └─→ Create Document record (status: pending)
       └─→ Trigger async processing

2. Processing (async)
   └─→ ProcessingService.processDocument()
       │
       ├─→ Stage 1: Text Extraction
       │   └─→ pdf-parse for PDFs
       │   └─→ Direct read for text files
       │   └─→ Update document.textContent
       │
       ├─→ Stage 2: Chunking
       │   └─→ RecursiveCharacterTextSplitter
       │   └─→ chunkSize: 1000, overlap: 200
       │   └─→ Generate chunk metadata
       │
       ├─→ Stage 3: Embedding
       │   └─→ Batch embed all chunks
       │   └─→ EmbeddingsService.embedBatch()
       │
       └─→ Stage 4: Storage
           └─→ VectorStoreService.addChunks()
           └─→ Update status: completed
```

### Query Flow

```
1. Query Request
   └─→ RagController.query()
       └─→ RagService.query()
           │
           ├─→ Embed query text
           │   └─→ EmbeddingsService.embed()
           │
           ├─→ Vector similarity search
           │   └─→ VectorStoreService.search()
           │   └─→ Return top-K chunks with scores
           │
           ├─→ Build context from chunks
           │   └─→ Format: [Source 1]\n{content}\n---\n[Source 2]...
           │
           └─→ Generate answer
               └─→ LLMService.chat()
               └─→ System prompt: legal assistant
               └─→ Return answer + sources
```

---

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
| `LLM_BASE_URL` | `http://127.0.0.1:1234/v1` | LLM endpoint (local or cloud) |
| `LLM_API_KEY` | *(empty)* | API key for LLM provider (optional for local) |
| `LLM_MODEL` | `your model name` | Chat model name |
| `LLM_MAX_TOKENS` | `2048` | Max response tokens |
| `LLM_TEMPERATURE` | `0.7` | Generation temperature |
| `EMBEDDING_BASE_URL` | `http://127.0.0.1:1234/v1` | Embedding endpoint (local or cloud) |
| `EMBEDDING_API_KEY` | *(empty)* | API key for embedding provider (optional for local) |
| `EMBEDDING_MODEL` | `your embedding model` | Embedding model name |
| `EMBEDDING_DIMENSIONS` | `1024` | Vector dimensions |
| `CHUNK_SIZE` | `1000` | Characters per chunk |
| `CHUNK_OVERLAP` | `200` | Overlap between chunks |
| `MAX_FILE_SIZE` | `10485760` | Max upload size (10MB) |
| `UPLOAD_DIR` | `./uploads` | File storage path |
| `CHROMA_URL` | `http://localhost:8000` | ChromaDB endpoint |

---

## Key Design Decisions

Each decision includes the context, the decision made, alternatives considered, and the rationale.

---

### 1. Controller-Service-Store Layering

**Context:** Need a clear architecture pattern for organizing code.

**Decision:** Three-layer architecture with strict responsibilities:

| Layer | Responsibility | What It Does NOT Do |
|-------|----------------|---------------------|
| **Controller** | HTTP handling, validation, response formatting | Business logic, data access |
| **Service** | Business logic, orchestration | HTTP concerns, direct DB access |
| **Store** | Data persistence abstraction | Business rules, HTTP concerns |

**Alternatives Considered:**

| Alternative | Why Rejected |
|-------------|--------------|
| Fat controllers | Hard to test, business logic scattered |
| Repository pattern | Over-engineered for in-memory store |
| CQRS | Unnecessary complexity for this scale |

**Why This Choice:**
- Nest.js idiom — developers expect this pattern
- Controllers can be replaced (e.g., GraphQL) without touching business logic
- Services can be tested without HTTP infrastructure
- Stores can be swapped (in-memory → PostgreSQL) without changing services

**Code Example:**
```typescript
// Controller: HTTP concerns only
@Post('upload')
async upload(@UploadedFile() file) {
  const doc = await this.documentsService.create(file);  // Delegates
  return this.toResponseDto(doc);                         // Formats
}

// Service: Business logic
async create(file: Express.Multer.File): Promise<Document> {
  const document = this.buildDocument(file);
  await this.store.save(document);                        // Delegates
  await this.jobService.scheduleProcessing(document.id);  // Orchestrates
  return document;
}

// Store: Persistence only
async save(document: Document): Promise<void> {
  this.documents.set(document.id, document);
}
```

---

### 2. Async Processing with Job Queue

**Context:** Document processing (text extraction, chunking, embedding) takes 5-30 seconds. Users shouldn't wait.

**Decision:** Upload returns immediately (202 Accepted), processing happens asynchronously via BullMQ job queue.

```
User Request                    System Response
    │                               │
    ▼                               │
[Upload PDF] ──────────────────► [202 Accepted]
                                    │
                                    ▼
                              [Job Queued in Redis]
                                    │
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
              [Worker 1]      [Worker 2]      [Worker N]
                    │
                    ▼
              [Process Document]
                    │
                    ▼
              [Emit Progress Events]
                    │
                    ▼
              [SSE to Frontend]
```

**Alternatives Considered:**

| Alternative | Why Rejected |
|-------------|--------------|
| Synchronous processing | 30s timeout, bad UX, can't scale |
| Background thread (no queue) | No persistence, no retry, no scaling |
| AWS Lambda | Vendor lock-in, cold start latency |

**Why BullMQ Specifically:**
- **Persistence**: Jobs survive server restarts (stored in Redis)
- **Retry with backoff**: Failed jobs retry 3x with exponential delay
- **Dead letter queue**: Failed jobs preserved for debugging
- **Concurrency control**: Can limit concurrent embeddings (rate limiting)
- **Priority queues**: Could prioritize paid users (future)

**Trade-offs:**
- (+) Fast upload response
- (+) Horizontal scaling (add more workers)
- (+) Resilient to failures
- (-) Eventually consistent (document not immediately queryable)
- (-) Requires Redis infrastructure

---

### 3. Server-Sent Events for Real-Time Updates

**Context:** Frontend needs to show processing progress without polling.

**Decision:** SSE endpoint at `/documents/:id/events` streams status updates.

```
Frontend                          Backend
   │                                 │
   │  GET /documents/abc/events      │
   │ ──────────────────────────────► │
   │                                 │
   │  event: status                  │
   │  data: {"status":"processing"}  │
   │ ◄────────────────────────────── │
   │                                 │
   │  event: status                  │
   │  data: {"status":"chunking"}    │
   │ ◄────────────────────────────── │
   │                                 │
   │  event: status                  │
   │  data: {"status":"completed"}   │
   │ ◄────────────────────────────── │
   │                                 │
   │  [Connection closed]            │
```

**Alternatives Considered:**

| Alternative | Why Rejected |
|-------------|--------------|
| Polling | Wasteful (40 requests/min), not real-time |
| WebSockets | Bidirectional overkill, more complex |
| GraphQL Subscriptions | Requires GraphQL, over-engineered |

**Why SSE:**
- **Simple**: Native browser support, no library needed
- **Unidirectional**: Server pushes to client (matches use case)
- **Auto-reconnect**: Browser handles reconnection
- **HTTP-friendly**: Works through proxies and load balancers

**Implementation Pattern:**
```typescript
// Worker emits domain event
this.eventEmitter.emit('document.progress', { documentId, status });

// SSE service subscribes and forwards to clients
@Sse(':id/events')
streamEvents(@Param('id') id: string): Observable<MessageEvent> {
  return this.eventsService.getProgressStream(id);
}
```

---

### 4. OpenAI-Compatible API Abstraction

**Context:** Need LLM and embedding capabilities, but don't want vendor lock-in.

**Decision:** Use OpenAI SDK with configurable base URL, supporting any OpenAI-compatible provider.

```
┌─────────────────────────────────────────────────────────────┐
│                    LLM SERVICE                               │
│  ─────────────────────────────────                          │
│  Uses OpenAI SDK with configurable:                         │
│  • baseUrl: LLM_BASE_URL env var                           │
│  • apiKey: LLM_API_KEY env var (optional for local)        │
│  • model: LLM_MODEL env var                                │
└───────────────────────┬─────────────────────────────────────┘
                        │
        ┌───────────────┼───────────────┬───────────────┐
        ▼               ▼               ▼               ▼
┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐
│  LM Studio    │ │    Ollama     │ │    OpenAI     │ │   Azure AI    │
│  (local)      │ │  (local)      │ │  (cloud)      │ │  (cloud)      │
└───────────────┘ └───────────────┘ └───────────────┘ └───────────────┘
```

**Why This Approach:**
- **Development**: Use local models (free, no API key, works offline)
- **Production**: Swap to OpenAI/Azure with env var change
- **Testing**: Can mock the service easily
- **Future-proof**: New providers just need env var update

**Alternatives Considered:**

| Alternative | Why Rejected |
|-------------|--------------|
| Direct OpenAI SDK | Vendor lock-in |
| LangChain abstraction | Heavy dependency, over-abstracted |
| Custom interface | Reinventing the wheel |

---

### 5. Graceful Degradation Strategy

**Context:** External dependencies (ChromaDB, LLM API) can fail. System should remain usable where possible.

**Decision:** Tiered fallback strategy:

| Dependency | Failure Mode | Fallback | User Impact |
|------------|--------------|----------|-------------|
| ChromaDB | Connection refused | In-memory storage | Data lost on restart, but works |
| LLM API | Timeout/error | Return error message | Query fails, upload still works |
| Embedding API | Timeout/error | Processing fails | Document stuck, retry later |
| Redis | Connection refused | App fails to start | Service unavailable |

**Why This Strategy:**
- **Partial availability > total outage**: Better to upload documents even if queries fail
- **Development friendly**: Can run without ChromaDB locally
- **Transparent failures**: Health endpoint reports which services are degraded

**Implementation:**
```typescript
// VectorStoreService initialization
async onModuleInit() {
  try {
    await this.connectToChroma();
  } catch (error) {
    this.logger.warn('ChromaDB unavailable, using ephemeral mode');
    this.useEphemeralMode();  // Fallback
  }
}

// Health endpoint reports degraded state
@Get('health')
getHealth() {
  return {
    vectorStore: this.vectorStore.isConnected() ? 'healthy' : 'degraded',
    llm: await this.llm.healthCheck(),
  };
}
```

---

### 6. Infrastructure Abstraction from Controllers

**Context:** Controller was directly using BullMQ `@InjectQueue`, coupling HTTP layer to infrastructure.

**Decision:** Created `DocumentJobService` to wrap queue operations.

```
BEFORE (coupling):                 AFTER (abstraction):
┌─────────────────┐                ┌─────────────────┐
│   Controller    │                │   Controller    │
│   ───────────   │                │   ───────────   │
│  @InjectQueue() │ ← BAD          │  JobService     │ ← GOOD
│  queue.add()    │                │  .schedule()    │
└────────┬────────┘                └────────┬────────┘
         │                                  │
         ▼                                  ▼
┌─────────────────┐                ┌─────────────────┐
│    BullMQ       │                │  JobService     │
│                 │                │   ───────────   │
│                 │                │  @InjectQueue() │
│                 │                │  queue.add()    │
│                 │                └────────┬────────┘
│                 │                         │
│                 │                         ▼
│                 │                ┌─────────────────┐
└─────────────────┘                │    BullMQ       │
                                   └─────────────────┘
```

**Why This Matters:**
- **Testability**: Can mock `JobService` in controller tests
- **Flexibility**: Can swap BullMQ for AWS SQS without touching controllers
- **Single Responsibility**: Controller handles HTTP, service handles infrastructure
- **Nest.js Principle**: Controllers should only depend on services

---

## Running the Application

### Prerequisites
- Node.js 20+
- Bun (package manager)
- ChromaDB (optional, falls back to in-memory)
- LLM provider with OpenAI-compatible API (local: LM Studio, Ollama; or cloud: OpenAI, etc.)

### Installation
```bash
cd backend
bun install
```

### Development
```bash
# Start ChromaDB
chroma run --path ./chroma

# Start the server
bun run start:dev
```

### Production Build
```bash
bun run build
bun run start:prod
```

### API Documentation
Open `http://localhost:3000/api` for interactive Swagger docs.

---

## Job Queue Architecture (BullMQ)

The system uses BullMQ with Redis for robust async document processing.

### Queue Flow

```
Upload Request
     │
     ▼
┌─────────────────┐
│ DocumentsController │──→ Returns 202 Accepted
│   queue.add()    │        { id, status: 'pending', jobId }
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Redis Queue    │  ← Jobs persisted, survive restarts
│ 'document-processing' │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ DocumentProcessingProcessor │
│   (Worker)      │
│                 │──→ Emits events via EventEmitter2
│  Calls ProcessingService    │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
 Success   Failure
    │         │
    ▼         ▼
Completed  Retry (3x)
           └→ Dead Letter
```

### Job Configuration

| Setting | Value | Description |
|---------|-------|-------------|
| Attempts | 3 | Retries before failure |
| Backoff | Exponential (1s base) | 1s → 5s → 30s delays |
| Remove on Complete | 1 hour / 100 jobs | Cleanup policy |
| Remove on Fail | 24 hours | Keep failed jobs for debugging |

### Server-Sent Events (SSE)

Real-time processing updates via `GET /documents/:id/events`:

```
Client connects to SSE endpoint
         │
         ▼
┌─────────────────┐
│ DocumentEventsService │
│  (Subject/Observable) │
└────────┬────────┘
         │
    Events from Worker
         │
         ▼
event: status
data: {"status":"processing","progress":10}

event: status
data: {"status":"chunking","progress":50}

event: status
data: {"status":"completed","progress":100}
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `REDIS_HOST` | `localhost` | Redis server host |
| `REDIS_PORT` | `6379` | Redis server port |

### Monitoring Jobs

```bash
# Check queue in Redis
redis-cli KEYS "bull:*"

# View pending jobs
redis-cli LRANGE "bull:document-processing:wait" 0 -1

# View active jobs
redis-cli SMEMBERS "bull:document-processing:active"
```

---

## Operational Notes

This section describes how this system would be operated in a real environment, what visibility is needed when things go wrong, and how to keep the system understandable for future engineers.

### Operating in Production

**Deployment Model:**
- The backend runs as a single Node.js process, horizontally scalable behind a load balancer
- Redis (for BullMQ) runs as a managed service (e.g., AWS ElastiCache, Upstash)
- ChromaDB runs as a separate service, or replaced with a managed vector DB (Pinecone, Weaviate)
- File uploads would move from local filesystem to S3/GCS with presigned URLs

**Scaling Considerations:**
```
                   Load Balancer
                        │
         ┌──────────────┼──────────────┐
         ▼              ▼              ▼
    ┌─────────┐    ┌─────────┐    ┌─────────┐
    │ API Pod │    │ API Pod │    │ API Pod │   ← Stateless, scale horizontally
    └────┬────┘    └────┬────┘    └────┬────┘
         │              │              │
         └──────────────┼──────────────┘
                        │
         ┌──────────────┼──────────────┐
         ▼              ▼              ▼
    ┌─────────┐    ┌─────────┐    ┌─────────┐
    │ Worker  │    │ Worker  │    │ Worker  │   ← Scale based on queue depth
    └─────────┘    └─────────┘    └─────────┘
         │              │              │
         └──────────────┼──────────────┘
                        ▼
              ┌─────────────────┐
              │  Redis (Queue)  │   ← Managed service
              └─────────────────┘
```

- **API Pods**: Stateless, handle uploads and queries, scale based on request rate
- **Worker Pods**: Process documents from queue, scale based on queue depth
- **Bottleneck**: LLM/embedding API calls (rate limits, latency)

### Visibility When Things Go Wrong

**What to Monitor:**

| Metric | Why | Alert Threshold |
|--------|-----|-----------------|
| Queue depth | Jobs backing up | > 100 pending jobs |
| Job failure rate | Processing errors | > 5% failure rate |
| Job duration P95 | Processing slowdown | > 60s for embedding stage |
| LLM API latency | External dependency | > 5s response time |
| LLM API error rate | Service degradation | > 1% error rate |
| ChromaDB query latency | Search performance | > 500ms P95 |
| Memory usage | Leak detection | > 80% of limit |

**Structured Logging:**

Every significant operation should log with consistent fields:

```json
{
  "timestamp": "2026-01-17T12:00:00.000Z",
  "level": "info",
  "service": "document-processor",
  "traceId": "abc123",
  "documentId": "550e8400-...",
  "stage": "embedding",
  "duration_ms": 1234,
  "chunk_count": 45,
  "message": "Embedding stage completed"
}
```

Key log points:
- Job started (with documentId, filename)
- Each stage transition (processing → chunking → embedding)
- External API calls (LLM, embedding) with duration
- Job completed or failed (with error details)
- Retry attempts

**Debugging Failed Jobs:**

1. Check BullMQ dead-letter queue for failed jobs
2. Look up `documentId` in logs to trace the failure point
3. Check `document.error` field for stored error message
4. Retry via BullMQ admin UI or `queue.retry(jobId)`

### Keeping the System Understandable

**Code Organization Principles:**

1. **Module = Bounded Context**: Each Nest.js module owns a specific domain
   - `documents/` owns upload, storage, lifecycle
   - `processing/` owns the pipeline orchestration
   - `rag/` owns query and retrieval
   - `queue/` owns job scheduling and workers

2. **Service = Business Logic**: Services contain the "what", not the "how"
   - `ProcessingService.processDocument()` orchestrates stages
   - It delegates to `EmbeddingsService`, `VectorStoreService`
   - Easy to understand the flow by reading one file

3. **Clear Boundaries**: Dependencies flow inward
   ```
   Controller → Service → External Services
                    ↓
                  Store
   ```

**Documentation Strategy:**

| Doc | Purpose | Audience |
|-----|---------|----------|
| `DESIGN.md` | Architecture decisions, data models, API specs | New engineers, architects |
| `README.md` | Quick start, how to run | Anyone |
| Swagger `/api` | Interactive API exploration | Frontend devs, integrators |
| Code comments | Non-obvious implementation details | Future maintainers |

**Onboarding a New Engineer:**

1. Read `DESIGN.md` for the big picture (30 min)
2. Run the system locally, upload a document, make a query (15 min)
3. Trace a request through the code: upload → queue → worker → ChromaDB (30 min)
4. Read the processing pipeline in `ProcessingService` (15 min)

**Preventing Complexity Creep:**

- **Single Responsibility**: Each service does one thing well
- **No Hidden State**: Document status is the source of truth, not worker memory
- **Explicit Over Implicit**: Status transitions are explicit, not derived
- **Tests as Documentation**: Integration tests show how components interact

---

## Future Improvements

1. **Database Integration**: Replace in-memory document store with PostgreSQL/MongoDB
2. ~~**Queue System**: Use Bull/BullMQ for processing jobs with retry logic~~ ✅ Implemented
3. ~~**Streaming Responses**: SSE for real-time processing updates~~ ✅ Implemented
4. **Authentication**: JWT-based auth for multi-tenant support
5. **Caching**: Redis for embedding cache and query results
6. **Monitoring**: Prometheus metrics, structured logging
7. **Semantic Chunking**: Upgrade to Chonkie or semantic-chunking for better retrieval
