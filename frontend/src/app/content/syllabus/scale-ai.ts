import { DomainSyllabus } from '../../core/models/curriculum.models';
import { m, t } from './builder';

/** Industry additions after Spring Security: scaling Spring backends, then Generative AI with Spring AI. */

export const MICROSERVICES: DomainSyllabus = {
  id: 'microservices',
  intro:
    'A single Spring Boot service eventually meets limits: slow repeated reads, traffic spikes, teams that need to deploy independently and work that should happen asynchronously. This domain covers the three tools that address those limits in most Java shops: Redis for caching and distributed rate limiting, Spring Cloud for building and connecting microservices, and Kafka for event-driven communication.',
  audience: 'Java developers who can build and secure a Spring Boot REST API.',
  prerequisites: ['Spring Boot', 'Spring Security', 'REST API design'],
  outcomes: [
    'Cache Spring Boot data in Redis with correct eviction and expiry',
    'Implement a rate limiter that works across many instances',
    'Split a system into services with discovery, a gateway and OpenFeign clients',
    'Protect calls with retries, timeouts and circuit breakers',
    'Publish and consume Kafka events with idempotent consumers',
  ],
  modules: [
    m(1, 'Caching with Redis', { level: 'intermediate', hours: 8, pre: ['Spring Boot'], out: ['Cache reads in Redis and keep the cache correct', 'Rate-limit across instances'] }, [
      t('Redis Integration with Spring Boot', 'Redis data types|Lettuce and RedisTemplate|Serialization|Connection settings', { id: 'redis-integration' }),
      t('Caching and Cache Eviction', '@Cacheable, @CachePut, @CacheEvict|TTL|Cache-aside|Stampede and stale data', { id: 'caching-and-cache-eviction' }),
      t('Distributed Rate Limiting', 'Token bucket|Fixed and sliding windows|Atomic Lua scripts|429 responses', { id: 'distributed-rate-limiting', level: 'advanced' }),
    ]),
    m(2, 'Microservices with Spring Cloud', { level: 'advanced', hours: 14, pre: ['Spring Boot', 'REST API design'], out: ['Design service boundaries', 'Connect services through discovery, a gateway and Feign', 'Make calls resilient'] }, [
      t('Microservices Fundamentals', 'Monolith vs microservices|Bounded contexts|Database per service|Costs of distribution', { id: 'microservices-fundamentals' }),
      t('Service Discovery with Eureka', 'Eureka server|Client registration|Heartbeats|Client-side load balancing', { id: 'service-discovery-eureka' }),
      t('Spring Cloud Gateway', 'Routes, predicates, filters|lb:// URIs|Central auth|Gateway rate limiting', { id: 'spring-cloud-gateway' }),
      t('Inter-service Communication with OpenFeign', '@FeignClient|Timeouts|Error decoding|Propagating headers', { id: 'openfeign' }),
      t('Resilience4j - Retries, Rate Limiting and Circuit Breakers', 'Retry with backoff|Circuit breaker states|RateLimiter and Bulkhead|Fallbacks', { id: 'resilience4j' }),
    ]),
    m(3, 'Event-Driven Applications', { level: 'advanced', hours: 10, pre: ['Microservices Fundamentals'], out: ['Explain Kafka topics, partitions and consumer groups', 'Build reliable producers and consumers'] }, [
      t('Kafka Fundamentals', 'Topics and partitions|Offsets|Brokers and replication|Consumer groups', { id: 'kafka-fundamentals' }),
      t('Producers and Consumers', 'KafkaTemplate|@KafkaListener|acks and idempotence|Retries and dead-letter topics', { id: 'kafka-producers-and-consumers' }),
      t('Event-Driven Communication', 'Events vs commands|Choreography and sagas|Transactional outbox|Idempotent consumers', { id: 'event-driven-communication' }),
    ]),
  ],
};

export const SPRING_AI: DomainSyllabus = {
  id: 'spring-ai',
  intro:
    'Large language models are now a normal backend dependency. This domain teaches how they work and what they cost, how to call them from Java with the OpenAI Java SDK and Spring AI, and how to build the patterns production teams use: structured output, streaming, embeddings and vector search, retrieval-augmented generation, conversation memory, advisors, tool calling, agents and the Model Context Protocol. Every lesson treats the model as an unreliable remote service that needs validation, limits and observability.',
  audience: 'Java developers who can build a Spring Boot REST API.',
  prerequisites: ['Spring Boot', 'REST API design', 'JSON'],
  outcomes: [
    'Explain tokens, context windows, sampling and cost',
    'Call LLMs from Java with the OpenAI Java SDK and Spring AI ChatClient',
    'Build semantic search and RAG on a vector store with tenant isolation',
    'Add memory, advisors and tools to a chat application',
    'Build agents and MCP servers with approvals, limits and tracing',
  ],
  modules: [
    m(1, 'Generative AI Fundamentals', { level: 'beginner', hours: 5, pre: ['Java basics'], out: ['Explain how LLMs produce text', 'Estimate token cost', 'Use messages and model controls'] }, [
      t('How Large Language Models Work', 'Next-token prediction|Transformers and attention|Training vs inference|Hallucination', { id: 'how-llms-work' }),
      t('Tokens, Context Windows and Cost', 'Tokenization|Context limits|Input and output pricing|Estimating cost', { id: 'tokens-context-and-cost' }),
      t('Prompts, Messages and Model Controls', 'System, user, assistant roles|Temperature and top-p|Max tokens|Stop sequences', { id: 'prompts-messages-and-controls' }),
    ]),
    m(2, 'OpenAI Java SDK & Spring AI', { level: 'intermediate', hours: 12, pre: ['Spring Boot'], out: ['Generate text and typed output from Java', 'Stream responses', 'Use ChatClient and multimodal models'] }, [
      t('Text Generation and Structured Output', 'OpenAI Java SDK client|Chat completions|JSON schema output|Validating results', { id: 'text-generation-and-structured-output' }),
      t('Streaming Responses and Tool Calling', 'Server-sent chunks|Flux streaming|Tool definitions|Tool call loop', { id: 'streaming-and-tool-calling' }),
      t('Spring AI Architecture and ChatClient', 'ChatModel abstraction|ChatClient fluent API|Starters and properties|Switching providers', { id: 'spring-ai-chatclient' }),
      t('Multimodal AI and Image Generation', 'Image input|ImageModel|Media types|Cost and safety', { id: 'multimodal-and-image-generation' }),
      t('AI-powered Background Removal and Video Captioning', 'Segmentation pipelines|Speech-to-text|Subtitle formats|Async jobs', { id: 'background-removal-and-video-captioning', level: 'advanced' }),
    ]),
    m(3, 'Embeddings & Vector Databases', { level: 'intermediate', hours: 8, pre: ['Text Generation and Structured Output'], out: ['Build semantic search', 'Store and filter vectors per tenant'] }, [
      t('Embeddings and Semantic Search', 'Embedding vectors|Cosine similarity|EmbeddingModel|Semantic vs keyword search', { id: 'embeddings-and-semantic-search' }),
      t('VectorStore and Qdrant', 'VectorStore API|Qdrant collections|Similarity search|Indexing', { id: 'vectorstore-and-qdrant' }),
      t('Metadata Filtering and Tenant Isolation', 'Document metadata|Filter expressions|Per-tenant filters|Leak prevention', { id: 'metadata-filtering-and-tenant-isolation', level: 'advanced' }),
    ]),
    m(4, 'Retrieval-Augmented Generation (RAG)', { level: 'advanced', hours: 12, pre: ['Embeddings and Semantic Search'], out: ['Ingest documents for RAG', 'Build RAG by hand and with advisors', 'Evaluate and guard RAG answers'] }, [
      t('RAG Architecture and Document Ingestion', 'Retrieve, augment, generate|Document readers|Chunking|Ingestion pipelines', { id: 'rag-architecture-and-ingestion' }),
      t('Building RAG from Scratch', 'Retrieval|Prompt stuffing|Citations|No-answer handling', { id: 'rag-from-scratch' }),
      t('Advisor-based RAG with Spring AI', 'QuestionAnswerAdvisor|RetrievalAugmentationAdvisor|Search thresholds|Query transformation', { id: 'advisor-based-rag' }),
      t('RAG Evaluation and Guardrails', 'Retrieval metrics|Faithfulness|Golden datasets|Input and output guardrails', { id: 'rag-evaluation-and-guardrails' }),
    ]),
    m(5, 'Memory & Advisors', { level: 'advanced', hours: 8, pre: ['Spring AI Architecture and ChatClient'], out: ['Keep conversation state safely', 'Write custom advisors'] }, [
      t('Conversation Memory', 'Stateless models|Message windows|Conversation ids|Summarisation', { id: 'conversation-memory' }),
      t('Adding a Memory Layer', 'ChatMemory|ChatMemoryRepository|JDBC persistence|Retention', { id: 'adding-a-memory-layer' }),
      t('Spring AI Advisors', 'Advisor chain|Ordering|Built-in advisors|Advisor parameters', { id: 'spring-ai-advisors' }),
      t('Building Custom Advisors', 'CallAdvisor and StreamAdvisor|Request and response changes|Logging and redaction|Testing advisors', { id: 'building-custom-advisors' }),
    ]),
    m(6, 'Tool Calling & AI Agents', { level: 'advanced', hours: 16, pre: ['Spring AI Advisors'], out: ['Expose Java methods as tools', 'Build agents and workflows', 'Run tools safely with approvals, limits and tracing'] }, [
      t('Tool Calling with LLMs', '@Tool and @ToolParam|Tool schemas|Execution loop|Return values', { id: 'tool-calling-with-llms' }),
      t('Tool Calling with Claude', 'Anthropic Java SDK|tool_use and tool_result|Tool runner|Spring AI Anthropic', { id: 'tool-calling-with-claude' }),
      t('Agents vs Workflows', 'Prompt chaining|Routing|Parallelisation|When to use an agent', { id: 'agents-vs-workflows' }),
      t('Building AI Agents', 'Agent loop|Planning|Stop conditions|State', { id: 'building-ai-agents' }),
      t('Multi-agent Systems and Hand-offs', 'Orchestrator and workers|Hand-off context|Specialised agents|Cost control', { id: 'multi-agent-systems' }),
      t('Human Approval and Safe Tool Execution', 'Risk levels|Approval gates|Least privilege|Prompt injection', { id: 'human-approval-and-safe-tools' }),
      t('Failures, Retries and Timeouts', 'Rate limits and 5xx|Backoff with jitter|Timeouts and budgets|Fallback models', { id: 'failures-retries-and-timeouts' }),
      t('Observability, Tracing and Evaluation', 'Micrometer observations|Token metrics|Traces of agent steps|Offline evaluation', { id: 'observability-tracing-and-evaluation' }),
    ]),
    m(7, 'Model Context Protocol (MCP)', { level: 'advanced', hours: 8, pre: ['Tool Calling with LLMs'], out: ['Explain MCP hosts, clients and servers', 'Build and consume MCP servers in Spring'] }, [
      t('MCP Fundamentals', 'Hosts, clients, servers|Tools, resources, prompts|stdio and HTTP transports|JSON-RPC', { id: 'mcp-fundamentals' }),
      t('Building an MCP Server', 'Spring AI MCP server starter|Tool callbacks|Transport config|Securing servers', { id: 'building-an-mcp-server' }),
      t('MCP Clients and Tool Discovery', 'MCP client starter|initialize and tools/list|Connections|Change notifications', { id: 'mcp-clients-and-tool-discovery' }),
      t('Consuming MCP Tools', 'ToolCallbackProvider|ChatClient with MCP tools|Filtering tools|Trusting servers', { id: 'consuming-mcp-tools' }),
    ]),
  ],
};
