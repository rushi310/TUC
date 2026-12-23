import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'embeddings-and-semantic-search',
  title: 'Embeddings and Semantic Search',
  level: 'intermediate',
  minutes: 14,
  summary: 'Turn text into embedding vectors with Spring AI’s EmbeddingModel, measure meaning with cosine similarity, build semantic search that finds related content without matching keywords, and choose models, dimensions and batching sensibly.',

  definition: [
    'An embedding is a list of numbers (a vector) that represents the meaning of a piece of text. Texts with similar meaning get vectors that point in similar directions.',
    'Semantic search embeds the query and the documents, then returns the documents whose vectors are closest to the query vector.',
  ],
  why: [
    'Keyword search misses “how do I get my money back” when the document says “refund policy”. Embeddings match meaning, not exact words.',
    'Embeddings power retrieval for RAG, recommendations, deduplication, clustering and classification.',
  ],
  internals: [
    'An embedding model outputs a fixed number of dimensions, such as 1536 for OpenAI’s `text-embedding-3-small`.',
    'Cosine similarity is the dot product of two vectors divided by the product of their lengths; it ranges from -1 to 1, and higher means more similar.',
    'Queries and documents must be embedded with the same model; vectors from different models are not comparable.',
    'In Spring AI, `EmbeddingModel.embed(String)` returns a `float[]`, and `embedForResponse(List<String>)` embeds a batch in one call.',
    'Brute-force comparison against every document is fine for thousands of items; for millions, vector databases use approximate nearest-neighbour indexes such as HNSW.',
  ],
  syntax: [
    {
      title: 'Embedding text in Spring AI',
      level: 'beginner',
      language: 'java',
      code: `// spring.ai.openai.embedding.options.model=text-embedding-3-small
float[] vector = embeddingModel.embed("How do I get my money back?");
System.out.println(vector.length);   // 1536 for text-embedding-3-small`,
    },
  ],
  examples: [
    {
      title: 'Embedding a batch of documents',
      level: 'beginner',
      language: 'java',
      filename: 'EmbedFaq.java',
      code: `List<String> faqs = List.of(
    "Refunds are issued within 14 days of receiving the returned item.",
    "We ship to all EU countries within 3-5 working days.",
    "Orders can be cancelled until they leave the warehouse.");

EmbeddingResponse response = embeddingModel.embedForResponse(faqs);
List<float[]> vectors = response.getResults().stream().map(Embedding::getOutput).toList();`,
      steps: [
        'One request embeds several texts, which is faster and cheaper than one call each.',
        'Store each vector together with its original text and an id.',
        'Re-embed everything if you change the embedding model.',
      ],
    },
    {
      title: 'A minimal semantic search service',
      level: 'intermediate',
      language: 'java',
      filename: 'SemanticSearch.java',
      code: `@Service
public class SemanticSearch {
  private final EmbeddingModel embeddings;
  private final List<String> docs;
  private final List<float[]> vectors;

  public SemanticSearch(EmbeddingModel embeddings, FaqRepository repo) {
    this.embeddings = embeddings;
    this.docs = repo.allTexts();
    this.vectors = embeddings.embed(docs);
  }

  public List<String> search(String query, int k) {
    float[] q = embeddings.embed(query);
    return IntStream.range(0, docs.size()).boxed()
        .sorted(Comparator.comparingDouble((Integer i) -> -cosine(q, vectors.get(i))))
        .limit(k)
        .map(docs::get)
        .toList();
  }
}`,
      steps: [
        'Documents are embedded once at start-up; only the query is embedded per request.',
        'Results are sorted by cosine similarity, highest first.',
        'For larger or changing data, a vector store replaces the in-memory lists.',
      ],
    },
    {
      title: 'Cosine similarity by hand',
      level: 'advanced',
      language: 'java',
      filename: 'Cosine.java',
      runnable: true,
      code: `import java.util.*;

public class Cosine {
  static double cosine(double[] a, double[] b) {
    double dot = 0, na = 0, nb = 0;
    for (int i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }

  public static void main(String[] args) {
    // tiny 3-dimensional "embeddings"; real ones have hundreds or thousands of dimensions
    double[] query = {0.9, 0.1, 0.2};   // "I want my money back"
    Map<String, double[]> docs = new LinkedHashMap<>();
    docs.put("Refund policy", new double[] {0.8, 0.2, 0.1});
    docs.put("Shipping times", new double[] {0.1, 0.9, 0.2});
    docs.put("Cancelling an order", new double[] {0.6, 0.3, 0.5});

    docs.entrySet().stream()
        .sorted((x, y) -> Double.compare(cosine(query, y.getValue()), cosine(query, x.getValue())))
        .forEach(e -> System.out.printf("%.2f  %s%n", cosine(query, e.getValue()), e.getKey()));
  }
}`,
      output: `0.99  Refund policy
0.86  Cancelling an order
0.26  Shipping times`,
      steps: [
        'The refund document scores highest although it shares no words with the query.',
        'Cancelling is related, shipping is not.',
        'Vector databases compute the same kind of score, but with indexes that avoid comparing every vector.',
      ],
    },
  ],
  lineByLine: [
    { code: 'embeddingModel.embed("...")', note: 'Returns a float array representing the meaning of the text.' },
    { code: 'dot / (Math.sqrt(na) * Math.sqrt(nb))', note: 'Cosine similarity: direction, not length, matters.' },
    { code: 'this.vectors = embeddings.embed(docs);', note: 'Embed documents once and reuse the vectors.' },
  ],
  realWorld: [
    'Help-centre search that understands paraphrased questions.',
    'Detecting duplicate tickets and recommending similar products or articles.',
  ],
  mistakes: [
    { mistake: 'Comparing vectors made by different embedding models.', fix: 'Use one model for queries and documents; re-embed after switching.' },
    { mistake: 'Embedding whole books as one vector.', fix: 'Split into chunks so each vector represents a focused piece of text.' },
    { mistake: 'Re-embedding all documents on every request.', fix: 'Embed once, store vectors, and update only changed documents.' },
  ],
  bestPractices: [
    'Batch embedding calls and cache vectors.',
    'Store the model name with each vector so migrations are traceable.',
    'Combine semantic and keyword search when exact terms such as product codes matter.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an embedding?', answer: 'A fixed-length vector of numbers representing the meaning of text, so that similar meanings produce nearby vectors.' },
    { level: 'beginner', question: 'How is semantic search different from keyword search?', answer: 'Keyword search matches words; semantic search compares meaning using embeddings, so it finds relevant content phrased differently.' },
    { level: 'intermediate', question: 'What is cosine similarity?', answer: 'The cosine of the angle between two vectors: their dot product divided by the product of their lengths. Values near 1 mean very similar direction and meaning.' },
    { level: 'intermediate', question: 'How do you create embeddings in Spring AI?', answer: 'Inject an `EmbeddingModel` and call `embed(text)` for a `float[]`, or `embed(list)` / `embedForResponse(list)` for batches.' },
    { level: 'advanced', question: 'Why must queries and documents use the same embedding model?', answer: 'Each model defines its own vector space; coordinates from different models have no shared meaning, so similarity between them is meaningless.' },
    { level: 'scenario', question: 'Searching for the product code “XR-200” returns unrelated products. Why, and what do you do?', answer: 'Embeddings capture general meaning and handle exact codes poorly. Add keyword or exact-match search and combine the scores (hybrid search), or filter on a code field.' },
    { level: 'production', question: 'You must switch to a better embedding model for 5 million stored chunks. How do you migrate?', answer: 'Create a new collection, re-embed in batches in the background, dual-write new documents, compare quality, then switch reads and delete the old collection.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Similarity table', task: 'Embed 10 sentences and print the most similar pair.', expected: 'Pairs with similar meaning score highest.' },
    { level: 'intermediate', title: 'FAQ search', task: 'Build an in-memory semantic search over 50 FAQ entries.', expected: 'Paraphrased questions find the right answer.' },
    { level: 'advanced', title: 'Hybrid search', task: 'Combine keyword matching and embeddings and compare results on 20 queries.', expected: 'Codes and paraphrases are both handled well.' },
  ],
  quiz: [
    { question: 'What does EmbeddingModel.embed(String) return?', options: ['A String', 'A float[]', 'A Document'], answer: 1, explanation: 'It returns the vector as a float array.' },
    { question: 'Higher cosine similarity means…', options: ['Less similar', 'More similar', 'Longer text'], answer: 1, explanation: 'Values close to 1 mean similar direction.' },
    { question: 'After changing the embedding model you must…', options: ['Do nothing', 'Re-embed the documents', 'Only re-embed queries'], answer: 1, explanation: 'Old vectors are not comparable with the new model’s vectors.' },
  ],
  diagrams: [],
};
