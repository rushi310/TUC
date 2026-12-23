import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'spring-ai-advisors',
  title: 'Spring AI Advisors',
  level: 'intermediate',
  minutes: 13,
  summary: 'Learn the Spring AI advisor chain: how advisors wrap ChatClient calls like servlet filters, which built-in advisors exist for logging, memory, RAG and safety, how getOrder decides execution order, and how to pass parameters to advisors per request.',

  definition: [
    'Advisors are interceptors around `ChatClient` calls. Each can change the request before the model and the response after it, then pass control to the next advisor.',
    'Built-in advisors include `SimpleLoggerAdvisor`, `MessageChatMemoryAdvisor`, `PromptChatMemoryAdvisor`, `QuestionAnswerAdvisor` and `SafeGuardAdvisor`.',
  ],
  why: [
    'Cross-cutting concerns such as logging, memory, retrieval and safety stay out of business code.',
    'The same advisors can be reused across endpoints and combined in a predictable order.',
  ],
  internals: [
    'Advisors form a chain, like servlet filters: requests flow through advisors in ascending `getOrder()` order, and responses flow back in reverse.',
    'Lower order values run earlier on the request; `Ordered.HIGHEST_PRECEDENCE` runs first.',
    'Advisors share a context map; parameters such as the conversation id are set with `.advisors(a -> a.param(key, value))`.',
    '`SimpleLoggerAdvisor` logs requests and responses at DEBUG level for `org.springframework.ai.chat.client.advisor`.',
    'Advisors registered with `defaultAdvisors` apply to every call; those passed with `.advisors(...)` apply to one call.',
  ],
  syntax: [
    {
      title: 'Combining built-in advisors',
      level: 'beginner',
      language: 'java',
      code: `ChatClient chat = builder
    .defaultAdvisors(
        new SimpleLoggerAdvisor(),
        MessageChatMemoryAdvisor.builder(chatMemory).build(),
        QuestionAnswerAdvisor.builder(vectorStore).build())
    .build();`,
    },
  ],
  examples: [
    {
      title: 'Seeing what the model receives',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `logging:
  level:
    org.springframework.ai.chat.client.advisor: DEBUG`,
      steps: [
        'With `SimpleLoggerAdvisor` registered, the full request and response are logged.',
        'This shows the memory and RAG context that other advisors added.',
        'Do not enable it in production if prompts contain personal data.',
      ],
    },
    {
      title: 'Per-request advisor parameters',
      level: 'intermediate',
      language: 'java',
      filename: 'AdvisorParams.java',
      code: `String answer = chat.prompt()
    .user(question)
    .advisors(a -> a
        .param(ChatMemory.CONVERSATION_ID, conversationId)
        .param(QuestionAnswerAdvisor.FILTER_EXPRESSION, "tenant == 'acme'"))
    .call().content();`,
      steps: [
        'One call sets parameters for both the memory advisor and the RAG advisor.',
        'Default advisors are configured once; parameters change per request.',
      ],
    },
    {
      title: 'How the chain orders advisors',
      level: 'advanced',
      language: 'java',
      filename: 'AdvisorChain.java',
      runnable: true,
      code: `import java.util.*;

public class AdvisorChain {
  record Advisor(String name, int order) {}

  static String call(List<Advisor> chain, int i, String request) {
    if (i == chain.size()) {
      System.out.println("  model receives: " + request);
      return "answer";
    }
    Advisor a = chain.get(i);
    System.out.println("before " + a.name());
    String response = call(chain, i + 1, request + " +" + a.name());
    System.out.println("after  " + a.name());
    return response;
  }

  public static void main(String[] args) {
    List<Advisor> advisors = new ArrayList<>(List.of(
        new Advisor("Logger", 300), new Advisor("Memory", 100), new Advisor("Rag", 200)));
    advisors.sort(Comparator.comparingInt(Advisor::order));
    call(advisors, 0, "question");
  }
}`,
      output: `before Memory
before Rag
before Logger
  model receives: question +Memory +Rag +Logger
after  Logger
after  Rag
after  Memory`,
      steps: [
        'Advisors are sorted by order: lowest first on the way in.',
        'Responses unwind in reverse, like nested filters.',
        'Here the logger runs last before the model, so it logs the request after memory and RAG have changed it.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new SimpleLoggerAdvisor()', note: 'Logs request and response for debugging.' },
    { code: 'a.param(ChatMemory.CONVERSATION_ID, id)', note: 'Passes a value to advisors for this call.' },
    { code: 'advisors.sort(Comparator.comparingInt(Advisor::order))', note: 'Lower order runs earlier on the request path.' },
  ],
  realWorld: [
    'A shared ChatClient bean with logging, memory and RAG advisors for all chat endpoints.',
    'Safety advisors that block requests before they reach a paid model.',
  ],
  mistakes: [
    { mistake: 'Ignoring advisor order.', fix: 'Check `getOrder()` values; a logger running first will not see context added later.' },
    { mistake: 'Logging full prompts in production.', fix: 'Log metadata such as token counts, or redact sensitive data first.' },
    { mistake: 'Putting per-user values into default advisors.', fix: 'Pass per-request values as advisor parameters.' },
  ],
  bestPractices: [
    'Use default advisors for policies that apply to every call.',
    'Put safety checks at the highest precedence.',
    'Keep each advisor focused on one concern.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an advisor in Spring AI?', answer: 'An interceptor around `ChatClient` calls that can modify the request before the model and the response after it.' },
    { level: 'beginner', question: 'Name three built-in Spring AI advisors.', answer: '`SimpleLoggerAdvisor`, `MessageChatMemoryAdvisor` and `QuestionAnswerAdvisor`; others include `PromptChatMemoryAdvisor` and `SafeGuardAdvisor`.' },
    { level: 'intermediate', question: 'How is advisor execution order decided?', answer: 'By `getOrder()`: lower values run earlier on the request and later on the response, like nested filters.' },
    { level: 'intermediate', question: 'What is the difference between defaultAdvisors and advisors on a prompt?', answer: '`defaultAdvisors` on the builder apply to every call of that client; `.advisors(...)` on a prompt adds advisors or parameters for that call only.' },
    { level: 'advanced', question: 'Why might a logging advisor not show RAG context?', answer: 'If its order is lower than the RAG advisor’s, it runs before retrieval and logs the request before context is added.' },
    { level: 'scenario', question: 'A team copies the same retrieval and logging code into ten controllers. What do you suggest?', answer: 'Move the concerns into advisors registered as defaults on a shared `ChatClient` bean, with per-request values passed as advisor parameters.' },
    { level: 'production', question: 'What should production advisors log?', answer: 'Request ids, model, token usage, latency, retrieved document ids and errors, with prompts and responses redacted or excluded when they may contain personal data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Logger', task: 'Add SimpleLoggerAdvisor and inspect the request.', expected: 'The full prompt appears in DEBUG logs.' },
    { level: 'intermediate', title: 'Three advisors', task: 'Combine memory, RAG and logging on one client.', expected: 'Logs show memory and context in the request.' },
    { level: 'advanced', title: 'Order experiment', task: 'Change advisor orders and document how logs change.', expected: 'A short report on ordering effects.' },
  ],
  quiz: [
    { question: 'Lower getOrder values run…', options: ['Earlier on the request', 'Later on the request', 'Randomly'], answer: 0, explanation: 'Ascending order on the way in.' },
    { question: 'Which advisor logs prompts?', options: ['SimpleLoggerAdvisor', 'SafeGuardAdvisor', 'QuestionAnswerAdvisor'], answer: 0, explanation: 'It logs at DEBUG level.' },
    { question: 'Per-request values go in…', options: ['defaultSystem', 'Advisor parameters', 'application.yml'], answer: 1, explanation: 'Use `.advisors(a -> a.param(...))`.' },
  ],
  diagrams: [],
};
