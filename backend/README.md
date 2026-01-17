# Document RAG Backend

A Nest.js backend for processing documents with Retrieval-Augmented Generation (RAG), entity extraction, and semantic search.

## Quick Start

```bash
# Install dependencies
bun install

# Start the server (development)
bun run start:dev

# Server runs at http://localhost:3000
# Swagger docs at http://localhost:3000/api
```

## Requirements

- **Node.js** 20+ / Bun
- **Local LLM** with OpenAI-compatible API (LM Studio, Ollama, etc.)
  - Chat model at `http://127.0.0.1:1234/v1/chat/completions`
  - Embedding model at `http://127.0.0.1:1234/v1/embeddings`
- **ChromaDB** (optional) at `http://localhost:8000`

### Running ChromaDB

```bash
docker run -p 8000:8000 chromadb/chroma
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/documents/upload` | Upload a PDF/text file |
| `GET` | `/documents` | List all documents |
| `GET` | `/documents/:id` | Get document by ID |
| `DELETE` | `/documents/:id` | Delete a document |
| `POST` | `/rag/query` | Query documents with RAG |
| `GET` | `/extraction/document/:id` | Extract entities from document |
| `POST` | `/extraction/text` | Extract entities from raw text |
| `GET` | `/health` | Service health check |

## Example Usage

### Upload a Document

```bash
curl -X POST http://localhost:3000/documents/upload \
  -F "file=@contract.pdf"
```

### Query Documents

```bash
curl -X POST http://localhost:3000/rag/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the payment terms?"}'
```

### Extract Entities

```bash
curl http://localhost:3000/extraction/document/{document-id}
```

## Project Structure

```
src/
├── documents/      # Document upload & management
├── processing/     # Pipeline orchestration
├── embeddings/     # Vector embedding generation
├── vector-store/   # ChromaDB integration
├── rag/            # Query & retrieval
├── extraction/     # Entity & relation extraction
└── common/         # Shared services (LLM)
```

## Configuration

Environment variables (with defaults):

```env
PORT=3000
LLM_BASE_URL=http://127.0.0.1:1234/v1
LLM_MODEL=granite-tiny
EMBEDDING_BASE_URL=http://127.0.0.1:1234/v1
EMBEDDING_MODEL=text-embedding-model
CHROMA_URL=http://localhost:8000
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
```

## Documentation

- **[DESIGN.md](./DESIGN.md)** - Full system design, API specs, and architecture
- **Swagger UI** - Interactive API docs at `/api`

## Tech Stack

- **Nest.js** - Framework
- **ChromaDB** - Vector database
- **LangChain** - Text splitting
- **OpenAI SDK** - LLM/Embedding interface
- **pdf-parse** - PDF text extraction

---

Built for the Document Processing Assessment
