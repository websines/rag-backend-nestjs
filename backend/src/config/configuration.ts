/**
 * Application configuration.
 * Uses environment variables with sensible defaults for local development.
 */

export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),

  // LLM configuration (OpenAI-compatible API)
  llm: {
    baseUrl: process.env.LLM_BASE_URL || 'http://127.0.0.1:1234/v1',
    apiKey: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || 'granite-tiny',
    maxTokens: parseInt(process.env.LLM_MAX_TOKENS || '2048', 10),
    temperature: parseFloat(process.env.LLM_TEMPERATURE || '0.7'),
  },

  // Embedding model configuration
  embedding: {
    baseUrl: process.env.EMBEDDING_BASE_URL || 'http://127.0.0.1:1234/v1',
    apiKey: process.env.EMBEDDING_API_KEY || '',
    model: process.env.EMBEDDING_MODEL || 'qwen-embedding',
    dimensions: parseInt(process.env.EMBEDDING_DIMENSIONS || '1024', 10),
  },

  // Document processing settings
  processing: {
    chunkSize: parseInt(process.env.CHUNK_SIZE || '1000', 10),
    chunkOverlap: parseInt(process.env.CHUNK_OVERLAP || '200', 10),
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB
  },

  // RAG query settings
  rag: {
    defaultTopK: parseInt(process.env.RAG_DEFAULT_TOP_K || '7', 10),
  },

  // Storage paths
  storage: {
    uploadDir: process.env.UPLOAD_DIR || './uploads',
  },

  // Redis configuration (for BullMQ job queue)
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },
});
