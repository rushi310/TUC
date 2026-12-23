import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'advisor-based-rag',
  title: 'Advisor-Based RAG',
  level: 'advanced',
  minutes: 15,
  summary: 'Replace hand-built retrieval with Spring AI’s QuestionAnswerAdvisor and modular RetrievalAugmentationAdvisor, add query rewriting, per-request metadata filters and empty-context handling, and read the retrieved documents back for citations.',

  definition: [
    'An advisor intercepts a `ChatClient` call before and after the model. RAG advisors retrieve documents for the user’s question and add them to the prompt automatically.',
    '`QuestionAnswerAdvisor` is the simple option; `RetrievalAugmentationAdvisor` is a modular pipeline with pluggable query transformers, retrievers, joiners and augmenters.',
  ],
  why: [
    'Advisors remove repeated retrieval and prompt code from every endpoint.',
    'The modular pipeline lets you add query rewriting, multiple retrievers or custom augmentation without rewriting the flow.',
  ],
  internals: [
    '`QuestionAnswerAdvisor.builder(vectorStore).searchRequest(...)` runs a similarity search with the user text and appends the results with a grounding template.',
    'A filter can be passed per request with `a.param(QuestionAnswerAdvisor.FILTER_EXPRESSION, "tenant == \'acme\'")`.',
    '`RetrievalAugmentationAdvisor` uses a `VectorStoreDocumentRetriever` and a `ContextualQueryAugmenter`; with `allowEmptyContext(false)` it tells the model to decline when nothing was found.',
    '`RewriteQueryTransformer` asks a model to turn vague or chatty questions into better search queries before retrieval.',
    'Retrieved documents are put into the response metadata, for example under `QuestionAnswerAdvisor.RETRIEVED_DOCUMENTS`, so you can show citations.',
  ],
  syntax: [
    {
      title: 'RAG in one line',
      level: 'beginner',
      language: 'java',
      code: `String answer = chatClient.prompt()
    .advisors(QuestionAnswerAdvisor.builder(vectorStore).build())
    .user("How long do refunds take?")
    .call().content();`,
    },
  ],
  examples: [
    {
      title: 'A default RAG advisor with search settings',
      level: 'beginner',
      language: 'java',
      filename: 'RagConfig.java',
      code: `@Configuration
public class RagConfig {
  @Bean
  ChatClient supportClient(ChatClient.Builder builder, VectorStore vectorStore) {
    return builder
        .defaultSystem("You are a support assistant for Acme. Be concise.")
        .defaultAdvisors(QuestionAnswerAdvisor.builder(vectorStore)
            .searchRequest(SearchRequest.builder().topK(4).similarityThreshold(0.55).build())
            .build())
        .build();
  }
}`,
      steps: [
        'Every call on this client retrieves up to four chunks above the threshold.',
        'Endpoints just call `prompt().user(q).call().content()`.',
      ],
    },
    {
      title: 'Per-request tenant filter and citations',
      level: 'intermediate',
      language: 'java',
      filename: 'TenantRag.java',
      code: `public CitedAnswer ask(String question, String tenantFromAuth) {
  ChatResponse response = supportClient.prompt()
      .user(question)
      .advisors(a -> a.param(QuestionAnswerAdvisor.FILTER_EXPRESSION, "tenant == '" + safe(tenantFromAuth) + "'"))
      .call()
      .chatResponse();

  @SuppressWarnings("unchecked")
  List<Document> docs = (List<Document>) response.getMetadata().get(QuestionAnswerAdvisor.RETRIEVED_DOCUMENTS);
  List<String> sources = docs.stream().map(d -> (String) d.getMetadata().get("source")).distinct().toList();
  return new CitedAnswer(response.getResult().getOutput().getText(), sources);
}`,
      steps: [
        'The tenant comes from authentication and is validated (`safe`) before it goes into the filter.',
        'The advisor applies the filter during the vector search.',
        'Retrieved documents are read from the response metadata to build citations.',
      ],
    },
    {
      title: 'A modular RAG pipeline',
      level: 'advanced',
      language: 'java',
      filename: 'ModularRag.java',
      code: `// dependency: org.springframework.ai:spring-ai-rag
Advisor rag = RetrievalAugmentationAdvisor.builder()
    .queryTransformers(RewriteQueryTransformer.builder()
        .chatClientBuilder(chatClientBuilder.build().mutate())
        .build())
    .documentRetriever(VectorStoreDocumentRetriever.builder()
        .vectorStore(vectorStore)
        .similarityThreshold(0.5)
        .topK(5)
        .build())
    .queryAugmenter(ContextualQueryAugmenter.builder()
        .allowEmptyContext(false)
        .build())
    .build();

String answer = chatClient.prompt()
    .advisors(rag)
    .user("so umm what happens with money if i send the thing back")
    .call().content();`,
      steps: [
        'The rewrite step turns the chatty question into a focused query such as “refund policy for returned items”.',
        'The retriever searches the vector store with that query.',
        'With empty context disallowed, the model is told to say it cannot answer instead of guessing.',
      ],
    },
  ],
  lineByLine: [
    { code: 'QuestionAnswerAdvisor.builder(vectorStore).build()', note: 'Retrieval plus prompt augmentation as an advisor.' },
    { code: 'a.param(QuestionAnswerAdvisor.FILTER_EXPRESSION, ...)', note: 'Metadata filter for this request only.' },
    { code: 'ContextualQueryAugmenter.builder().allowEmptyContext(false)', note: 'Decline when retrieval finds nothing.' },
  ],
  realWorld: [
    'Multi-tenant support assistants with one shared ChatClient bean.',
    'Conversational search where follow-up questions are rewritten before retrieval.',
  ],
  mistakes: [
    { mistake: 'Building the filter from a request parameter.', fix: 'Take tenant values from the authenticated principal and validate them.' },
    { mistake: 'Leaving the default threshold and topK untested.', fix: 'Tune search settings with an evaluation set.' },
    { mistake: 'Adding query rewriting without measuring it.', fix: 'Rewriting costs an extra model call; keep it only if retrieval quality improves.' },
  ],
  bestPractices: [
    'Put the RAG advisor on a dedicated ChatClient bean for the use case.',
    'Expose retrieved sources in the API response.',
    'Combine RAG advisors with memory advisors carefully and check the order.',
  ],
  interview: [
    { level: 'beginner', question: 'What does QuestionAnswerAdvisor do?', answer: 'It searches the vector store with the user’s question and adds the retrieved documents to the prompt with grounding instructions before the model is called.' },
    { level: 'beginner', question: 'How do you make every call of a ChatClient use RAG?', answer: 'Register the advisor with `defaultAdvisors(...)` on the `ChatClient.Builder`.' },
    { level: 'intermediate', question: 'How do you apply a metadata filter to one RAG request?', answer: 'Pass it as an advisor parameter, for example `a.param(QuestionAnswerAdvisor.FILTER_EXPRESSION, "tenant == \'acme\'")`.' },
    { level: 'intermediate', question: 'How do you get the documents a RAG advisor retrieved?', answer: 'Call `.chatResponse()` and read the metadata entry such as `QuestionAnswerAdvisor.RETRIEVED_DOCUMENTS`.' },
    { level: 'advanced', question: 'When would you choose RetrievalAugmentationAdvisor over QuestionAnswerAdvisor?', answer: 'When you need a modular pipeline: query rewriting or expansion, several retrievers, custom joining, or control of the empty-context behaviour.' },
    { level: 'scenario', question: 'Follow-up questions such as “and for Germany?” retrieve nothing useful. How do you fix it?', answer: 'Add a query transformer, for example compressing the conversation history into a standalone query or rewriting the question, before retrieval.' },
    { level: 'production', question: 'How do you roll out a change to RAG search settings safely?', answer: 'Evaluate the new settings offline on a labelled question set, compare quality and cost, release behind a flag or to a share of traffic, and monitor answer ratings and retrieval scores.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Advisor RAG', task: 'Convert a hand-built RAG endpoint to QuestionAnswerAdvisor.', expected: 'Same answers with less code.' },
    { level: 'intermediate', title: 'Filtered citations', task: 'Add a tenant filter and return sources from response metadata.', expected: 'Answers cite only the tenant’s documents.' },
    { level: 'advanced', title: 'Rewrite comparison', task: 'Measure retrieval hit rate with and without RewriteQueryTransformer.', expected: 'A decision backed by numbers.' },
  ],
  quiz: [
    { question: 'Which advisor is the simplest RAG option?', options: ['QuestionAnswerAdvisor', 'SimpleLoggerAdvisor', 'MessageChatMemoryAdvisor'], answer: 0, explanation: 'It retrieves and augments in one advisor.' },
    { question: 'allowEmptyContext(false) means…', options: ['Retrieval is skipped', 'The model declines when nothing is found', 'Errors are thrown'], answer: 1, explanation: 'The augmenter instructs the model not to answer without context.' },
    { question: 'RewriteQueryTransformer…', options: ['Improves the search query', 'Splits documents', 'Stores vectors'], answer: 0, explanation: 'It rewrites the question before retrieval.' },
  ],
  diagrams: [],
};
