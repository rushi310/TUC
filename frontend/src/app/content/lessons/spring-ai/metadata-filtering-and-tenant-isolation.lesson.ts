import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'metadata-filtering-and-tenant-isolation',
  title: 'Metadata Filtering and Tenant Isolation',
  level: 'advanced',
  minutes: 15,
  summary: 'Combine vector similarity with metadata filters in Spring AI using filter expressions and the FilterExpressionBuilder, isolate tenants and enforce document permissions in retrieval, and index payload fields in Qdrant for fast filtered search.',

  definition: [
    'Metadata filtering restricts a similarity search to documents whose metadata matches conditions, such as `category == \'billing\'` or `year >= 2025`.',
    'Tenant isolation guarantees that a search for one customer organisation never returns another organisation’s documents.',
  ],
  why: [
    'In a multi-tenant SaaS product, retrieval that leaks another tenant’s data into a prompt is a serious security incident.',
    'Filters also improve relevance: searching only the current product version or language gives better context.',
  ],
  internals: [
    'Spring AI supports a portable filter syntax: `SearchRequest.builder().filterExpression("tenant == \'acme\' && year >= 2025")`, translated to each store’s native filter.',
    '`FilterExpressionBuilder` builds the same expressions in code: `b.and(b.eq("tenant", t), b.gte("year", 2025)).build()`, which avoids string concatenation.',
    'Operators include `==`, `!=`, `<`, `<=`, `>`, `>=`, `in`, `nin`, `&&`, `||` and `NOT`.',
    'The tenant filter must come from the authenticated user on the server, never from the request body or the model.',
    'In Qdrant, create payload indexes on filtered fields such as `tenant` so filtered search stays fast. Very strict isolation may use one collection per tenant instead.',
  ],
  syntax: [
    {
      title: 'A filtered search',
      level: 'beginner',
      language: 'java',
      code: `List<Document> results = vectorStore.similaritySearch(SearchRequest.builder()
    .query("How long do refunds take?")
    .topK(5)
    .filterExpression("tenant == 'acme' && category in ['billing', 'returns']")
    .build());`,
    },
  ],
  examples: [
    {
      title: 'Storing tenant metadata at ingestion',
      level: 'beginner',
      language: 'java',
      filename: 'TenantIngestion.java',
      code: `public void ingest(String tenantId, String source, List<String> chunks) {
  List<Document> docs = new ArrayList<>();
  for (int i = 0; i < chunks.size(); i++) {
    docs.add(new Document(chunks.get(i), Map.of(
        "tenant", tenantId,
        "source", source,
        "chunk", i,
        "visibility", "internal")));
  }
  vectorStore.add(docs);
}`,
      steps: [
        'Every chunk carries the tenant id and other fields needed for filtering.',
        'Forgetting the tenant field on ingestion makes isolation impossible later, so validate it.',
      ],
    },
    {
      title: 'A tenant-safe retrieval service',
      level: 'intermediate',
      language: 'java',
      filename: 'TenantSearch.java',
      code: `@Service
public class TenantSearch {
  private final VectorStore vectorStore;

  public TenantSearch(VectorStore vectorStore) { this.vectorStore = vectorStore; }

  public List<Document> search(String question, Authentication auth) {
    String tenant = ((TenantUser) auth.getPrincipal()).tenantId();   // from the session, not the request
    var b = new FilterExpressionBuilder();
    var filter = b.and(b.eq("tenant", tenant), b.in("visibility", "internal", "public")).build();

    return vectorStore.similaritySearch(SearchRequest.builder()
        .query(question)
        .topK(5)
        .similarityThreshold(0.5)
        .filterExpression(filter)
        .build());
  }
}`,
      steps: [
        'The tenant id comes from the authenticated principal.',
        'The builder creates the expression safely, without concatenating user input into a filter string.',
        'All retrieval for that user goes through this service, so no code path forgets the filter.',
      ],
    },
    {
      title: 'Why the filter is applied inside the search',
      level: 'advanced',
      language: 'java',
      filename: 'FilterOrder.java',
      runnable: true,
      code: `import java.util.*;

public class FilterOrder {
  record Doc(String tenant, String text, double score) {}

  public static void main(String[] args) {
    List<Doc> all = List.of(
        new Doc("globex", "Globex refund rules", 0.95),
        new Doc("globex", "Globex return form", 0.93),
        new Doc("acme", "Acme refund policy", 0.88),
        new Doc("acme", "Acme shipping", 0.40));

    // wrong: take top 2 first, then filter -> acme user gets nothing
    List<Doc> postFiltered = all.stream()
        .sorted(Comparator.comparingDouble(Doc::score).reversed())
        .limit(2).filter(d -> d.tenant().equals("acme")).toList();
    System.out.println("filter after topK:  " + postFiltered.size() + " results");

    // right: filter inside the search, then take top 2
    List<Doc> preFiltered = all.stream()
        .filter(d -> d.tenant().equals("acme"))
        .sorted(Comparator.comparingDouble(Doc::score).reversed())
        .limit(2).toList();
    preFiltered.forEach(d -> System.out.println("filter inside search: " + d.text() + " " + d.score()));
  }
}`,
      output: `filter after topK:  0 results
filter inside search: Acme refund policy 0.88
filter inside search: Acme shipping 0.4`,
      steps: [
        'Filtering results after taking the top K can leave the user with nothing, or tempt code to show other tenants’ results.',
        'Passing the filter to the vector store applies it during the search, so the top K are the best matches within the tenant.',
        'A similarity threshold would then drop the weak shipping match.',
      ],
    },
  ],
  lineByLine: [
    { code: '"tenant == \'acme\' && category in [...]"', note: 'Portable filter syntax translated for each store.' },
    { code: 'b.and(b.eq("tenant", tenant), ...)', note: 'Building filters in code avoids injection through strings.' },
    { code: 'auth.getPrincipal()', note: 'Tenant identity comes from authentication.' },
  ],
  realWorld: [
    'SaaS help desks where each customer has a private knowledge base.',
    'Enterprise search that respects department or document permissions.',
  ],
  mistakes: [
    { mistake: 'Reading the tenant id from a request parameter.', fix: 'Derive it from the authenticated user on the server.' },
    { mistake: 'Filtering results in Java after the similarity search.', fix: 'Pass the filter to the vector store so it applies during the search.' },
    { mistake: 'No index on the tenant payload field.', fix: 'Create a payload index for fields used in filters.' },
  ],
  bestPractices: [
    'Centralise retrieval in one service that always applies the tenant filter.',
    'Write tests that prove one tenant cannot retrieve another tenant’s documents.',
    'Consider separate collections for tenants with strict regulatory requirements.',
  ],
  interview: [
    { level: 'beginner', question: 'What is metadata filtering in vector search?', answer: 'Restricting a similarity search to documents whose metadata matches given conditions, such as a category, tenant or date.' },
    { level: 'beginner', question: 'What does tenant isolation mean for a RAG system?', answer: 'Each customer organisation can only retrieve its own documents, so no other tenant’s data can reach its prompts or answers.' },
    { level: 'intermediate', question: 'How do you express a filter in Spring AI?', answer: 'With `filterExpression` on `SearchRequest`, either as a portable string such as `"tenant == \'acme\'"` or built with `FilterExpressionBuilder`.' },
    { level: 'intermediate', question: 'Why prefer FilterExpressionBuilder over string filters with user input?', answer: 'It builds an expression tree from values, avoiding injection and quoting bugs that come from concatenating strings.' },
    { level: 'advanced', question: 'Why must the filter be applied inside the vector search rather than afterwards?', answer: 'Post-filtering the top K can leave few or no results for the user and depends on code remembering to filter. Pre-filtering finds the best matches within the allowed set.' },
    { level: 'scenario', question: 'A penetration tester changes a tenantId field in the chat request and sees another company’s documents. How do you fix it?', answer: 'Stop accepting the tenant from the request; derive it from the authenticated session, apply it in a central retrieval service, and add tests for cross-tenant access.' },
    { level: 'production', question: 'Filtered searches in Qdrant become slow as data grows. What do you do?', answer: 'Create payload indexes on the filtered fields, check that filters are selective, consider per-tenant collections for large tenants, and monitor latency per query type.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Category filter', task: 'Search only billing documents with a filter expression.', expected: 'Only billing results are returned.' },
    { level: 'intermediate', title: 'Tenant service', task: 'Build retrieval that takes the tenant from Spring Security.', expected: 'Users only see their tenant’s documents.' },
    { level: 'advanced', title: 'Isolation tests', task: 'Write integration tests with Testcontainers Qdrant proving cross-tenant isolation.', expected: 'Tests fail if the filter is removed.' },
  ],
  quiz: [
    { question: 'Where should the tenant id come from?', options: ['Request body', 'Authenticated user', 'The model’s answer'], answer: 1, explanation: 'Only server-side identity is trustworthy.' },
    { question: 'Which keeps filtered search fast in Qdrant?', options: ['Payload indexes', 'Higher temperature', 'Larger chunks'], answer: 0, explanation: 'Indexes on payload fields speed up filters.' },
    { question: 'Filtering after taking the top K can…', options: ['Return too few results', 'Improve isolation', 'Lower cost'], answer: 0, explanation: 'The best matches may all belong to other tenants.' },
  ],
  diagrams: [],
};
