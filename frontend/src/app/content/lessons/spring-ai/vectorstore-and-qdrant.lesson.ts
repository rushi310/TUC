import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'vectorstore-and-qdrant',
  title: 'VectorStore and Qdrant',
  level: 'intermediate',
  minutes: 15,
  summary: 'Use Spring AI’s portable VectorStore API to add, search and delete documents, run Qdrant as the vector database with Docker and the Spring Boot starter, and understand collections, distance metrics, HNSW indexes and top-K with similarity thresholds.',

  definition: [
    'A vector database stores embeddings with their text and metadata and finds the nearest vectors to a query quickly.',
    'Spring AI’s `VectorStore` interface hides the database: `add(documents)` embeds and stores them, `similaritySearch(request)` returns the closest documents, and `delete(ids)` removes them.',
  ],
  why: [
    'In-memory search does not survive restarts or scale to millions of chunks; a vector database persists data and indexes it for fast approximate search.',
    'Coding against `VectorStore` lets you move between Qdrant, PGVector, Redis, Elasticsearch and others with configuration changes.',
  ],
  internals: [
    'A Spring AI `Document` has an id, text and a metadata map. `add` calls the configured `EmbeddingModel` to create vectors automatically.',
    'Qdrant organises points (vector, payload and id) in collections; each collection has a vector size and a distance metric such as cosine.',
    'Qdrant uses an HNSW graph index for approximate nearest-neighbour search: very fast, with a small chance of missing the true nearest vector.',
    '`SearchRequest` sets the query, `topK` (how many results) and `similarityThreshold` (minimum score), plus optional metadata filters.',
    'The Spring AI Qdrant starter connects over gRPC, by default port 6334, and can create the collection on start-up when `initialize-schema` is true.',
  ],
  syntax: [
    {
      title: 'Running Qdrant and configuring Spring AI',
      level: 'beginner',
      language: 'yaml',
      code: `# docker run -p 6333:6333 -p 6334:6334 -v qdrant_data:/qdrant/storage qdrant/qdrant
# dependency: org.springframework.ai:spring-ai-starter-vector-store-qdrant
spring:
  ai:
    openai:
      api-key: \${OPENAI_API_KEY}
    vectorstore:
      qdrant:
        host: localhost
        port: 6334
        collection-name: knowledge_base
        initialize-schema: true`,
    },
  ],
  examples: [
    {
      title: 'Adding documents',
      level: 'beginner',
      language: 'java',
      filename: 'KnowledgeLoader.java',
      code: `@Component
public class KnowledgeLoader {
  private final VectorStore vectorStore;

  public KnowledgeLoader(VectorStore vectorStore) { this.vectorStore = vectorStore; }

  public void load() {
    vectorStore.add(List.of(
        new Document("Refunds are issued within 14 days of receiving the item.",
            Map.of("source", "refund-policy.md", "category", "billing")),
        new Document("Orders ship to EU countries within 3-5 working days.",
            Map.of("source", "shipping.md", "category", "shipping"))));
  }
}`,
      steps: [
        '`add` embeds each document with the configured embedding model and writes it to Qdrant.',
        'Metadata is stored as the Qdrant payload and can be used for filtering and citations.',
        'Ids are generated if you do not set them; set stable ids if you will update or delete documents later.',
      ],
    },
    {
      title: 'Searching with top-K and a threshold',
      level: 'intermediate',
      language: 'java',
      filename: 'KnowledgeSearch.java',
      code: `public List<Document> find(String question) {
  return vectorStore.similaritySearch(SearchRequest.builder()
      .query(question)
      .topK(4)
      .similarityThreshold(0.6)
      .build());
}

// each result has text, metadata and a score
for (Document d : find("Can I get my money back?")) {
  System.out.printf("%.2f %s (%s)%n", d.getScore(), d.getText(), d.getMetadata().get("source"));
}`,
      output: `0.83 Refunds are issued within 14 days of receiving the item. (refund-policy.md)`,
      steps: [
        'The query is embedded and the four nearest documents are requested.',
        'Results below the threshold are dropped, so unrelated text is not returned.',
        'Tune topK and the threshold on real questions; the right values depend on the model and data.',
      ],
    },
    {
      title: 'Updating a document by stable id',
      level: 'advanced',
      language: 'java',
      filename: 'UpsertDemo.java',
      runnable: true,
      code: `import java.nio.charset.StandardCharsets;
import java.util.*;

public class UpsertDemo {
  // stable id derived from the source and chunk number, like a content-addressed key
  static String idFor(String source, int chunk) {
    return UUID.nameUUIDFromBytes((source + "#" + chunk).getBytes(StandardCharsets.UTF_8)).toString();
  }

  public static void main(String[] args) {
    Map<String, String> store = new LinkedHashMap<>();
    store.put(idFor("refund-policy.md", 0), "Refunds within 30 days.");
    store.put(idFor("refund-policy.md", 0), "Refunds within 14 days.");  // re-ingest replaces, not duplicates
    store.put(idFor("shipping.md", 0), "EU shipping 3-5 days.");
    System.out.println("documents: " + store.size());
    System.out.println("same id on re-run: " + idFor("refund-policy.md", 0).equals(idFor("refund-policy.md", 0)));
    store.values().forEach(System.out::println);
  }
}`,
      output: `documents: 2
same id on re-run: true
Refunds within 14 days.
EU shipping 3-5 days.`,
      steps: [
        'Random ids would create duplicates each time a file is re-ingested.',
        'A name-based UUID from source and chunk number is stable, so re-ingesting overwrites the old point.',
        'Qdrant requires point ids to be UUIDs or unsigned integers, which name-based UUIDs satisfy.',
      ],
    },
  ],
  lineByLine: [
    { code: 'vectorStore.add(List.of(new Document(...)))', note: 'Embeds and stores documents in one call.' },
    { code: '.topK(4).similarityThreshold(0.6)', note: 'At most four results, each at least 0.6 similar.' },
    { code: 'UUID.nameUUIDFromBytes(...)', note: 'Deterministic ids make re-ingestion idempotent.' },
  ],
  realWorld: [
    'Company knowledge bases searched by internal assistants.',
    'Product catalogues with semantic search and recommendations.',
  ],
  mistakes: [
    { mistake: 'Using random ids and re-ingesting the same files repeatedly.', fix: 'Use deterministic ids or delete by source before re-adding.' },
    { mistake: 'Creating the collection with a vector size different from the embedding model.', fix: 'Match the collection dimension to the model, or let Spring AI initialise the schema.' },
    { mistake: 'Returning results without a threshold.', fix: 'Use a tuned similarity threshold so weak matches are excluded.' },
  ],
  bestPractices: [
    'Store source, title and section metadata for citations and filters.',
    'Persist Qdrant data on a volume and back it up.',
    'Measure search quality with real questions before tuning parameters.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a vector database?', answer: 'A database that stores vectors with their data and metadata and quickly finds the vectors nearest to a query vector.' },
    { level: 'beginner', question: 'What does Spring AI’s VectorStore.add do?', answer: 'It embeds each `Document` with the configured embedding model and stores the vector, text and metadata in the underlying database.' },
    { level: 'intermediate', question: 'What do topK and similarityThreshold control?', answer: '`topK` is the maximum number of results; `similarityThreshold` drops results whose similarity score is below the given value.' },
    { level: 'intermediate', question: 'What is a Qdrant collection?', answer: 'A named set of points sharing the same vector size and distance metric, similar to a table, with an index for nearest-neighbour search.' },
    { level: 'advanced', question: 'What is HNSW and what trade-off does it make?', answer: 'Hierarchical Navigable Small World is a graph index for approximate nearest-neighbour search. It is much faster than comparing every vector, at the cost of occasionally missing the exact nearest neighbour.' },
    { level: 'scenario', question: 'After a nightly re-ingestion job, search returns the same paragraph three times. What went wrong?', answer: 'Documents were added with new random ids each night, creating duplicates. Use deterministic ids per source and chunk, or delete old chunks for a source before adding new ones.' },
    { level: 'production', question: 'How do you run Qdrant reliably in production?', answer: 'Persistent storage, snapshots or backups, replication across nodes, monitoring of memory and latency, payload indexes on filtered fields, and secured access with API keys and TLS.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Run Qdrant', task: 'Start Qdrant in Docker and connect a Spring AI app with the starter.', expected: 'The collection appears in the Qdrant dashboard.' },
    { level: 'intermediate', title: 'Load and search', task: 'Load 100 documents with metadata and expose a search endpoint.', expected: 'Results include scores and sources.' },
    { level: 'advanced', title: 'Idempotent ingestion', task: 'Make re-ingesting a folder update documents without duplicates.', expected: 'The point count stays stable across runs.' },
  ],
  quiz: [
    { question: 'Which call stores documents in Spring AI?', options: ['vectorStore.add', 'vectorStore.save', 'vectorStore.insertAll'], answer: 0, explanation: '`add` embeds and stores documents.' },
    { question: 'Which port does the Spring AI Qdrant starter use by default?', options: ['6333 (REST)', '6334 (gRPC)', '5432'], answer: 1, explanation: 'The starter uses the gRPC port.' },
    { question: 'What prevents duplicates on re-ingestion?', options: ['Random ids', 'Deterministic ids', 'A larger topK'], answer: 1, explanation: 'Stable ids overwrite existing points.' },
  ],
  diagrams: [],
};
