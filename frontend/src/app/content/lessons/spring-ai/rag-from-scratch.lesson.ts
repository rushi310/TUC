import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'rag-from-scratch',
  title: 'RAG from Scratch',
  level: 'intermediate',
  minutes: 15,
  summary: 'Build the query side of RAG by hand in Spring Boot — retrieve chunks with a similarity search, assemble a grounded prompt with numbered sources, call ChatClient and return an answer with citations — so you understand exactly what the advisors automate later.',

  definition: [
    'RAG at query time is three steps: retrieve the most relevant chunks for the question, augment the prompt with those chunks, and generate the answer.',
    'Building it by hand means calling `vectorStore.similaritySearch`, formatting the context yourself, and sending it with `ChatClient`.',
  ],
  why: [
    'Writing the steps yourself shows what goes into the prompt, which makes debugging bad answers much easier.',
    'Manual control is useful when you need custom ranking, formatting or citation logic.',
  ],
  internals: [
    'The grounded prompt tells the model to answer only from the context and to say it does not know when the answer is missing.',
    'Numbering the chunks (`[1]`, `[2]`) lets the model cite sources, which you map back to document metadata.',
    'If retrieval returns nothing above the threshold, skip the model call and return a fixed “I could not find this” answer.',
    'Context tokens add cost and latency, so limit top-K and chunk size.',
  ],
  syntax: [
    {
      title: 'Retrieve, augment, generate',
      level: 'beginner',
      language: 'java',
      code: `List<Document> docs = vectorStore.similaritySearch(
    SearchRequest.builder().query(question).topK(4).similarityThreshold(0.5).build());

String context = docs.stream().map(Document::getText).collect(Collectors.joining("\\n---\\n"));

String answer = chatClient.prompt()
    .system("Answer only from the context. If it is not there, say you do not know.")
    .user(u -> u.text("Context:\\n{context}\\n\\nQuestion: {question}")
        .param("context", context).param("question", question))
    .call().content();`,
    },
  ],
  examples: [
    {
      title: 'A RAG endpoint',
      level: 'beginner',
      language: 'java',
      filename: 'AskController.java',
      code: `@RestController
public class AskController {
  private final ChatClient chat;
  private final VectorStore vectorStore;

  public AskController(ChatClient.Builder builder, VectorStore vectorStore) {
    this.chat = builder.build();
    this.vectorStore = vectorStore;
  }

  @GetMapping("/ask")
  public String ask(@RequestParam String q) {
    List<Document> docs = vectorStore.similaritySearch(
        SearchRequest.builder().query(q).topK(4).similarityThreshold(0.5).build());
    if (docs.isEmpty()) return "I could not find this in the documentation.";

    String context = docs.stream().map(Document::getText).collect(Collectors.joining("\\n---\\n"));
    return chat.prompt()
        .system("Answer only from the context. If it is not there, say you do not know.")
        .user("Context:\\n" + context + "\\n\\nQuestion: " + q)
        .call().content();
  }
}`,
      steps: [
        'Retrieval runs first; with no relevant chunks the model is not called at all.',
        'The system message restricts the model to the supplied context.',
        'The user message contains the context and the question.',
      ],
    },
    {
      title: 'Answers with citations',
      level: 'intermediate',
      language: 'java',
      filename: 'CitedAnswer.java',
      code: `record Source(int n, String file, Object page) {}
record CitedAnswer(String answer, List<Source> sources) {}

public CitedAnswer ask(String q) {
  List<Document> docs = vectorStore.similaritySearch(SearchRequest.builder().query(q).topK(4).build());
  StringBuilder context = new StringBuilder();
  List<Source> sources = new ArrayList<>();
  for (int i = 0; i < docs.size(); i++) {
    Document d = docs.get(i);
    context.append("[").append(i + 1).append("] ").append(d.getText()).append("\\n");
    sources.add(new Source(i + 1, (String) d.getMetadata().get("source"), d.getMetadata().get("page_number")));
  }
  String answer = chat.prompt()
      .system("Answer from the numbered context and cite sources like [1]. Say you do not know if unsure.")
      .user("Context:\\n" + context + "\\nQuestion: " + q)
      .call().content();
  return new CitedAnswer(answer, sources);
}`,
      steps: [
        'Each chunk is numbered in the prompt.',
        'The model cites numbers; the API returns the matching file and page so the UI can link them.',
        'Users can check the source, which builds trust and exposes mistakes.',
      ],
    },
    {
      title: 'Prompt assembly without a model',
      level: 'advanced',
      language: 'java',
      filename: 'MiniRag.java',
      runnable: true,
      code: `import java.util.*;

public class MiniRag {
  record Scored(String text, long score) {}

  // stand-in for vector similarity: count shared words longer than 3 letters
  static long score(String query, String doc) {
    Set<String> docWords = new HashSet<>(Arrays.asList(doc.toLowerCase().split("[^a-z0-9]+")));
    return Arrays.stream(query.toLowerCase().split("[^a-z0-9]+"))
        .filter(w -> w.length() > 3).filter(docWords::contains).count();
  }

  public static void main(String[] args) {
    List<String> docs = List.of(
        "Refunds are issued within 14 days of receiving the returned item.",
        "Orders ship to EU countries within 3-5 working days.",
        "Gift cards cannot be refunded or exchanged for cash.");
    String question = "how many days until refunds are issued";

    List<Scored> top = docs.stream().map(d -> new Scored(d, score(question, d)))
        .filter(s -> s.score() > 0)
        .sorted(Comparator.comparingLong(Scored::score).reversed())
        .limit(2).toList();

    System.out.println("Answer using only the context. If the answer is not in the context, say you do not know.");
    System.out.println("Context:");
    for (int i = 0; i < top.size(); i++) System.out.println("[" + (i + 1) + "] " + top.get(i).text());
    System.out.println("Question: " + question);
  }
}`,
      output: `Answer using only the context. If the answer is not in the context, say you do not know.
Context:
[1] Refunds are issued within 14 days of receiving the returned item.
[2] Orders ship to EU countries within 3-5 working days.
Question: how many days until refunds are issued`,
      steps: [
        'Retrieval ranks the refund chunk first; the gift card chunk scores zero and is excluded.',
        'This printed text is exactly what would be sent to the model.',
        'In Spring AI the word-overlap score is replaced by vector similarity from the vector store.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (docs.isEmpty()) return "I could not find this..."', note: 'No context means no model call and no invented answer.' },
    { code: '"[" + (i + 1) + "] "', note: 'Numbered chunks enable citations.' },
    { code: '.system("Answer only from the context...")', note: 'Grounding instruction that reduces hallucination.' },
  ],
  realWorld: [
    'Documentation assistants that link to the page each answer came from.',
    'Internal search that summarises policy passages with citations.',
  ],
  mistakes: [
    { mistake: 'Calling the model even when nothing relevant was retrieved.', fix: 'Return a fixed fallback answer when retrieval is empty.' },
    { mistake: 'Concatenating user input into the template without separation.', fix: 'Use template parameters and clear section labels for context and question.' },
    { mistake: 'Retrieving 20 chunks “to be safe”.', fix: 'Keep top-K small and tune it; extra chunks add noise and cost.' },
  ],
  bestPractices: [
    'Log retrieved chunk ids with each answer for debugging.',
    'Return sources to the client and show them in the UI.',
    'Keep the grounding instruction in the system message.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the three query-time steps of RAG?', answer: 'Retrieve relevant chunks, augment the prompt with them, and generate the answer with the model.' },
    { level: 'beginner', question: 'Why tell the model to say it does not know?', answer: 'Without that instruction it may answer from general knowledge or invent facts when the context lacks the answer.' },
    { level: 'intermediate', question: 'How do you add citations to a hand-built RAG answer?', answer: 'Number each chunk in the prompt, ask the model to cite the numbers, and return a list mapping numbers to source metadata such as file and page.' },
    { level: 'intermediate', question: 'What should happen when retrieval returns no documents?', answer: 'Skip the model call and return a clear fallback message, optionally logging the question as a content gap.' },
    { level: 'advanced', question: 'Why build RAG by hand before using advisors?', answer: 'It shows exactly what goes into the prompt, so you can debug retrieval and prompt problems and customise ranking, formatting or citations when the defaults are not enough.' },
    { level: 'scenario', question: 'Answers are correct but users cannot verify them and do not trust the bot. What do you change?', answer: 'Return numbered sources with file names and pages, show them as links in the UI, and instruct the model to cite them inline.' },
    { level: 'production', question: 'A RAG endpoint costs too much per question. Where do you look?', answer: 'Prompt size: reduce top-K and chunk length, raise the similarity threshold, cache answers for frequent questions, and use a smaller model where quality allows.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Ask endpoint', task: 'Build /ask with manual retrieval and a grounded prompt.', expected: 'Answers come from your documents.' },
    { level: 'intermediate', title: 'Citations', task: 'Return answers with numbered sources and pages.', expected: 'Each answer lists its sources.' },
    { level: 'advanced', title: 'Empty context', task: 'Log unanswered questions to find documentation gaps.', expected: 'A report of questions with no relevant chunks.' },
  ],
  quiz: [
    { question: 'Which call retrieves chunks?', options: ['vectorStore.similaritySearch', 'chatClient.call', 'embeddingModel.embed only'], answer: 0, explanation: 'Similarity search returns the nearest documents.' },
    { question: 'With no retrieved chunks the service should…', options: ['Let the model guess', 'Return a fallback answer', 'Retry forever'], answer: 1, explanation: 'Avoid ungrounded answers.' },
    { question: 'Numbering chunks enables…', options: ['Citations', 'Streaming', 'Embedding'], answer: 0, explanation: 'The model can refer to sources by number.' },
  ],
  diagrams: [],
};
