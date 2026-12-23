import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'rag-architecture-and-ingestion',
  title: 'RAG Architecture and Document Ingestion',
  level: 'intermediate',
  minutes: 16,
  summary: 'Understand Retrieval-Augmented Generation end to end, then build the ingestion side in Spring AI: read PDFs and office files with document readers, split them into overlapping chunks with TokenTextSplitter, enrich metadata and load the chunks into a vector store.',

  definition: [
    'Retrieval-Augmented Generation (RAG) answers a question by first retrieving relevant passages from your own documents and then asking the model to answer using those passages as context.',
    'RAG has two pipelines: ingestion (read, split, embed, store), which runs ahead of time, and retrieval plus generation, which runs on every question.',
  ],
  why: [
    'Models do not know your private, recent or changing data. RAG supplies it at question time without retraining.',
    'Answers can cite their sources, and updating knowledge means re-ingesting a document, not fine-tuning a model.',
  ],
  internals: [
    'Spring AI models ingestion as ETL: a `DocumentReader` extracts, a `DocumentTransformer` such as `TokenTextSplitter` transforms, and a `DocumentWriter` such as `VectorStore` loads.',
    '`TikaDocumentReader` reads PDF, Word, PowerPoint, HTML and more; `PagePdfDocumentReader` reads PDFs page by page; `TextReader` and `JsonReader` handle simpler formats.',
    'Chunks must be small enough to be focused and fit several into the prompt, and large enough to keep meaning: typically a few hundred tokens with some overlap.',
    'Overlap repeats the end of one chunk at the start of the next so sentences that cross a boundary are not lost.',
    'Every chunk should carry metadata such as source, page, section, tenant and ingestion time for filtering, citations and re-ingestion.',
  ],
  syntax: [
    {
      title: 'An ingestion pipeline',
      level: 'beginner',
      language: 'java',
      code: `// dependency: org.springframework.ai:spring-ai-tika-document-reader
List<Document> pages = new TikaDocumentReader(new FileSystemResource("handbook.pdf")).get();
List<Document> chunks = new TokenTextSplitter().apply(pages);
vectorStore.add(chunks);`,
    },
  ],
  examples: [
    {
      title: 'Ingesting a folder with metadata',
      level: 'beginner',
      language: 'java',
      filename: 'FolderIngestion.java',
      code: `@Service
public class FolderIngestion {
  private final VectorStore vectorStore;
  private final TokenTextSplitter splitter = new TokenTextSplitter(500, 200, 10, 10000, true);

  public FolderIngestion(VectorStore vectorStore) { this.vectorStore = vectorStore; }

  public int ingest(Path folder, String tenant) throws IOException {
    int total = 0;
    try (var files = Files.list(folder)) {
      for (Path file : files.toList()) {
        List<Document> docs = new TikaDocumentReader(new FileSystemResource(file)).get();
        docs.forEach(d -> d.getMetadata().putAll(Map.of(
            "source", file.getFileName().toString(), "tenant", tenant)));
        List<Document> chunks = splitter.apply(docs);
        vectorStore.add(chunks);
        total += chunks.size();
      }
    }
    return total;
  }
}`,
      steps: [
        'Each file is read into documents by Tika, whatever its format.',
        'Metadata is attached before splitting, so every chunk inherits source and tenant.',
        'The splitter targets about 500 tokens per chunk.',
      ],
    },
    {
      title: 'PDFs page by page for citations',
      level: 'intermediate',
      language: 'java',
      filename: 'PdfIngestion.java',
      code: `// dependency: org.springframework.ai:spring-ai-pdf-document-reader
var reader = new PagePdfDocumentReader(new FileSystemResource("policy.pdf"),
    PdfDocumentReaderConfig.builder()
        .withPagesPerDocument(1)
        .withPageTopMargin(40)      // skip running headers
        .build());

List<Document> chunks = new TokenTextSplitter().apply(reader.get());
// each chunk keeps "page_number" and "file_name" metadata for "see page 4" citations
vectorStore.add(chunks);`,
      steps: [
        'One document per page keeps page numbers in metadata.',
        'Margins drop repeated headers that would pollute every chunk.',
        'Answers can then cite the page each passage came from.',
      ],
    },
    {
      title: 'Chunking with overlap',
      level: 'advanced',
      language: 'java',
      filename: 'Chunker.java',
      runnable: true,
      code: `import java.util.*;

public class Chunker {
  static List<String> chunk(String text, int size, int overlap) {
    String[] words = text.split(" ");
    List<String> chunks = new ArrayList<>();
    int step = size - overlap;
    for (int start = 0; start < words.length; start += step) {
      int end = Math.min(start + size, words.length);
      chunks.add(String.join(" ", Arrays.copyOfRange(words, start, end)));
      if (end == words.length) break;
    }
    return chunks;
  }

  public static void main(String[] args) {
    String text = "Spring AI reads documents splits them into chunks embeds each chunk and stores vectors for retrieval";
    List<String> chunks = chunk(text, 6, 2);
    for (int i = 0; i < chunks.size(); i++) {
      System.out.println("chunk " + (i + 1) + ": " + chunks.get(i));
    }
  }
}`,
      output: `chunk 1: Spring AI reads documents splits them
chunk 2: splits them into chunks embeds each
chunk 3: embeds each chunk and stores vectors
chunk 4: stores vectors for retrieval`,
      steps: [
        'Each chunk holds six words and repeats the last two words of the previous chunk.',
        'Real splitters count tokens instead of words and prefer to break at sentence or paragraph boundaries.',
        'Overlap costs some storage but protects ideas that span a boundary.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new TikaDocumentReader(resource).get()', note: 'Extracts text from almost any document format.' },
    { code: 'new TokenTextSplitter().apply(docs)', note: 'Splits documents into token-sized chunks that keep metadata.' },
    { code: 'vectorStore.add(chunks)', note: 'Embeds and stores the chunks.' },
  ],
  realWorld: [
    'HR and IT assistants answering from policy handbooks.',
    'Support bots grounded in product manuals and past tickets.',
  ],
  mistakes: [
    { mistake: 'Embedding entire documents without splitting.', fix: 'Split into focused chunks so retrieval returns precise passages.' },
    { mistake: 'Dropping source and page metadata.', fix: 'Keep metadata on every chunk for citations, filters and re-ingestion.' },
    { mistake: 'Ingesting scanned PDFs that contain no text layer.', fix: 'Run OCR first and check that extracted text is not empty.' },
  ],
  bestPractices: [
    'Run ingestion as a background job, not inside a user request.',
    'Clean boilerplate such as headers, footers and navigation before splitting.',
    'Track which document versions are indexed so you can re-ingest changed files only.',
  ],
  interview: [
    { level: 'beginner', question: 'What does Retrieval-Augmented Generation mean?', answer: 'Retrieving relevant passages from your own data and giving them to the model as context so it answers from that information.' },
    { level: 'beginner', question: 'What are the two pipelines in a RAG system?', answer: 'Ingestion, which reads, splits, embeds and stores documents ahead of time, and query time, which retrieves relevant chunks and generates an answer.' },
    { level: 'intermediate', question: 'Which Spring AI classes form an ingestion pipeline?', answer: 'A `DocumentReader` such as `TikaDocumentReader` or `PagePdfDocumentReader`, a transformer such as `TokenTextSplitter`, and a writer, usually the `VectorStore`.' },
    { level: 'intermediate', question: 'Why do chunks overlap?', answer: 'So that sentences or ideas crossing a chunk boundary still appear complete in at least one chunk.' },
    { level: 'advanced', question: 'How do you choose a chunk size for RAG?', answer: 'Balance focus against context: small chunks retrieve precisely but lose surrounding meaning; large ones carry more context but dilute similarity and use more prompt tokens. Start around 300–800 tokens and tune with an evaluation set.' },
    { level: 'scenario', question: 'The bot cannot answer anything from a set of uploaded contracts, though other documents work. What do you check?', answer: 'Whether the PDFs are scans without a text layer, so extraction produced empty text. Check chunk counts and text, then add OCR to ingestion.' },
    { level: 'production', question: 'How do you keep a RAG index in sync with documents that change daily?', answer: 'Detect changes with hashes or timestamps, delete old chunks by source, re-ingest changed files with deterministic ids, run it as a scheduled job, and record versions in metadata.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Ingest a PDF', task: 'Read a PDF with Tika, split it and store the chunks.', expected: 'The vector store contains chunks with source metadata.' },
    { level: 'intermediate', title: 'Page citations', task: 'Ingest page by page and show the page number with each search result.', expected: 'Results show file name and page.' },
    { level: 'advanced', title: 'Incremental ingestion', task: 'Re-ingest only files whose content hash changed.', expected: 'Unchanged files are skipped and changed files are replaced.' },
  ],
  quiz: [
    { question: 'Which class reads many document formats?', options: ['TikaDocumentReader', 'TokenTextSplitter', 'ChatClient'], answer: 0, explanation: 'Apache Tika extracts text from many formats.' },
    { question: 'What does TokenTextSplitter do?', options: ['Embeds text', 'Splits documents into chunks', 'Stores vectors'], answer: 1, explanation: 'It is a document transformer that splits by tokens.' },
    { question: 'Why attach metadata before splitting?', options: ['So every chunk inherits it', 'To speed up embedding', 'It is required by Tika'], answer: 0, explanation: 'Chunks copy metadata from their parent document.' },
  ],
  diagrams: [],
};
