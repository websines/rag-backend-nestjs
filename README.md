# Document Processing System

A backend system for uploading files and processing them with OpenAI, built with Nest.js. Includes a React/Next.js frontend for demonstration.

---

## Quick Navigation

| Document | Description |
|----------|-------------|
| **[backend/DESIGN.md](./backend/DESIGN.md)** | System design, domain modeling, API specs, operational notes |
| **[backend/README.md](./backend/README.md)** | Backend quick start and API reference |
| **[frontend/README.md](./frontend/README.md)** | Frontend setup |

---

## Assessment Mapping

| Assessment Part | Location |
|-----------------|----------|
| **Part 1: System Design** | `backend/DESIGN.md` → System Architecture, API Specification, Processing Pipeline |
| **Part 2: Domain Modeling** | `backend/DESIGN.md` → Data Models (Entity Relationships, State Machine, Storage Distribution) |
| **Part 3: Implementation** | `backend/src/` → Nest.js modules with DI, queue separation, SSE |
| **Part 4: Operational Notes** | `backend/DESIGN.md` → Operational Notes section |

---

## Architecture Overview

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│    Frontend     │      │     Backend     │      │   External      │
│   (Next.js)     │ ───► │   (Nest.js)     │ ───► │   Services      │
└─────────────────┘      └────────┬────────┘      └─────────────────┘
                                  │                       │
                         ┌────────┴────────┐              │
                         ▼                 ▼              │
                   ┌──────────┐      ┌──────────┐        │
                   │  Redis   │      │ ChromaDB │        │
                   │ (Queue)  │      │ (Vectors)│        │
                   └──────────┘      └──────────┘        │
                                                         │
                                           ┌─────────────┴─────────────┐
                                           ▼                           ▼
                                    ┌──────────────┐           ┌──────────────┐
                                    │  LLM API     │           │ Embedding    │
                                    │ (OpenAI-     │           │ API          │
                                    │  compatible) │           │              │
                                    └──────────────┘           └──────────────┘
```

**Key Components:**

- **API Layer**: Handles uploads, queries, SSE for real-time updates
- **Job Queue (BullMQ)**: Async document processing with retries
- **Processing Pipeline**: Text extraction → Chunking → Embedding → Storage
- **Vector Store (ChromaDB)**: Semantic search over document chunks
- **LLM Integration**: OpenAI-compatible API for chat and embeddings

---

## Running Locally

### Prerequisites

- Node.js 20+ or Bun
- Redis (for job queue)
- ChromaDB (optional, falls back to in-memory)
- LLM with OpenAI-compatible API (LM Studio, Ollama, or OpenAI)

### 1. Start Dependencies

```bash
# Redis
redis-server

# ChromaDB - install via cli (optional)
chroma run --path ./chroma

# LLM (e.g., LM Studio on port 1234)
```

### 2. Start Backend

```bash
cd backend
bun install
bun run start:dev
# API at http://localhost:3000
# Swagger at http://localhost:3000/api
```

### 3. Start Frontend (optional)

```bash
cd frontend
bun install
bun dev
# UI at http://localhost:3001
```

---

## Key Design Decisions

### 1. Async Processing with Job Queue

Documents are processed asynchronously via BullMQ. This provides:
- Fast upload response (202 Accepted)
- Automatic retries with exponential backoff
- Dead-letter queue for failed jobs
- Scalable workers independent of API pods

### 2. Real-Time Updates via SSE

Instead of polling, clients subscribe to Server-Sent Events for status updates:
```
GET /documents/:id/events
```
The worker emits events as processing progresses, and SSE streams them to connected clients.

### 3. OpenAI-Compatible API

The system works with any OpenAI-compatible LLM provider:
- Local: LM Studio, Ollama, vLLM
- Cloud: OpenAI, Azure OpenAI, Anthropic (via adapter)

Just change `LLM_BASE_URL` and `EMBEDDING_BASE_URL` environment variables.

### 4. Separation of Orchestration and Business Logic

- **Controller**: HTTP handling, validation
- **Service**: Business logic orchestration
- **Queue Processor**: Job execution (calls same services)
- **External Services**: LLM, embeddings, vector store

This makes it easy to test, modify, or replace any layer.

---

## Code Structure

```
backend/
├── src/
│   ├── documents/           # Upload, storage, SSE endpoint
│   │   ├── documents.controller.ts
│   │   ├── documents.service.ts
│   │   └── documents.store.ts
│   ├── processing/          # Pipeline orchestration
│   │   └── processing.service.ts
│   ├── queue/               # BullMQ job queue
│   │   ├── queue.module.ts
│   │   ├── document-processing.processor.ts
│   │   └── document-events.service.ts
│   ├── rag/                 # Query and retrieval
│   │   ├── rag.controller.ts
│   │   └── rag.service.ts
│   ├── embeddings/          # Vector generation
│   ├── vector-store/        # ChromaDB integration
│   ├── extraction/          # Entity extraction (NER)
│   └── common/              # Shared LLM service
├── DESIGN.md                # Full system design document
└── README.md                # Quick start

frontend/
├── app/                     # Next.js app router
├── components/              # React components
├── stores/                  # Zustand state management
└── lib/                     # API client
```

---

## Assumptions Made

1. **Single-tenant**: No authentication/authorization (would add JWT for multi-tenant)
2. **Local file storage**: Files stored on disk (would use S3 in production)
3. **In-memory document store**: Metadata stored in memory (would use PostgreSQL)
4. **OpenAI-compatible LLM**: Assumes LLM provider follows OpenAI API spec

---

## What I Would Add Next

1. **Persistent storage**: PostgreSQL for documents, S3 for files
2. **Authentication**: JWT-based auth with tenant isolation
3. **Observability**: Prometheus metrics, structured logging with trace IDs
4. **Rate limiting**: Protect against abuse
5. **Semantic chunking**: Better chunk boundaries for improved retrieval

---

## Contact

Built for the Document Processing Assessment.
# rag-backend-nestjs
