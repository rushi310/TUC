import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'adding-a-memory-layer',
  title: 'Adding a Memory Layer',
  level: 'intermediate',
  minutes: 14,
  summary: 'Add memory to a Spring AI app with MessageChatMemoryAdvisor, persist conversations in a database with the JDBC chat memory repository, pass conversation ids per request, and keep history within a token budget.',

  definition: [
    'A memory layer stores conversations and automatically adds history to each request.',
    'In Spring AI it is a `ChatMemory` bean plus a memory advisor such as `MessageChatMemoryAdvisor`, optionally backed by a persistent `ChatMemoryRepository`.',
  ],
  why: [
    'The advisor removes repeated load-and-save code from every endpoint.',
    'A database-backed repository keeps conversations across restarts and multiple instances.',
  ],
  internals: [
    '`MessageChatMemoryAdvisor` loads the conversation’s messages before the call and saves the new user and assistant messages after it.',
    '`PromptChatMemoryAdvisor` adds history as text in the system prompt instead of as separate messages; `VectorStoreChatMemoryAdvisor` retrieves relevant past messages.',
    'The conversation id is passed per request with `.advisors(a -> a.param(ChatMemory.CONVERSATION_ID, id))`.',
    'The JDBC starter (`spring-ai-starter-model-chat-memory-repository-jdbc`) provides `JdbcChatMemoryRepository` for PostgreSQL, MySQL and others, and can create its table.',
  ],
  syntax: [
    {
      title: 'Memory advisor on a ChatClient',
      level: 'beginner',
      language: 'java',
      code: `ChatClient chat = builder
    .defaultAdvisors(MessageChatMemoryAdvisor.builder(chatMemory).build())
    .build();

String reply = chat.prompt()
    .user(text)
    .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
    .call().content();`,
    },
  ],
  examples: [
    {
      title: 'Persistent memory with JDBC',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `# dependency: org.springframework.ai:spring-ai-starter-model-chat-memory-repository-jdbc
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/chat
    username: chat
    password: \${DB_PASSWORD}
  ai:
    chat:
      memory:
        repository:
          jdbc:
            initialize-schema: always`,
      steps: [
        'The starter auto-configures a `JdbcChatMemoryRepository` for the data source.',
        'The schema is created on start-up; in production manage it with Flyway or Liquibase instead.',
        'The password comes from an environment variable, not the file.',
      ],
    },
    {
      title: 'A chat service with persistent memory',
      level: 'intermediate',
      language: 'java',
      filename: 'MemoryChatService.java',
      code: `@Service
public class MemoryChatService {
  private final ChatClient chat;

  public MemoryChatService(ChatClient.Builder builder, JdbcChatMemoryRepository repository) {
    ChatMemory memory = MessageWindowChatMemory.builder()
        .chatMemoryRepository(repository)
        .maxMessages(20)
        .build();
    this.chat = builder
        .defaultSystem("You are a friendly cooking assistant.")
        .defaultAdvisors(MessageChatMemoryAdvisor.builder(memory).build())
        .build();
  }

  public String reply(String conversationId, String text) {
    return chat.prompt()
        .user(text)
        .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
        .call().content();
  }
}`,
      steps: [
        'Messages are stored in the database through the JDBC repository.',
        'The window keeps the last 20 messages for each conversation.',
        'Restarting the app or switching instances keeps the conversation.',
      ],
    },
    {
      title: 'Trimming history to a token budget',
      level: 'advanced',
      language: 'java',
      filename: 'TokenBudget.java',
      runnable: true,
      code: `import java.util.*;

public class TokenBudget {
  record Msg(String role, String text) {
    int tokens() { return text.split(" ").length; }   // rough stand-in for a tokenizer
  }

  public static void main(String[] args) {
    Msg system = new Msg("system", "You are a helpful tutor.");
    List<Msg> history = List.of(
        new Msg("user", "Explain Java records please"),
        new Msg("assistant", "Records are compact immutable data classes"),
        new Msg("user", "Show an example"),
        new Msg("assistant", "record Point(int x, int y) {}"),
        new Msg("user", "Now compare with Lombok"));

    int budget = 15;
    int used = system.tokens();
    Deque<Msg> kept = new ArrayDeque<>();
    for (int i = history.size() - 1; i >= 0; i--) {      // newest first
      Msg m = history.get(i);
      if (used + m.tokens() > budget) break;
      used += m.tokens();
      kept.addFirst(m);
    }
    kept.addFirst(system);

    System.out.println("kept " + kept.size() + " of " + (history.size() + 1) + " messages, " + used + " tokens");
    kept.forEach(m -> System.out.println(m.role() + ": " + m.text()));
  }
}`,
      output: `kept 3 of 6 messages, 15 tokens
system: You are a helpful tutor.
assistant: record Point(int x, int y) {}
user: Now compare with Lombok`,
      steps: [
        'The system message is always kept.',
        'Messages are added from newest to oldest until the budget is full.',
        'A budget in tokens controls cost more precisely than a fixed message count.',
      ],
    },
  ],
  lineByLine: [
    { code: 'MessageChatMemoryAdvisor.builder(memory).build()', note: 'Loads and saves history around every call.' },
    { code: 'a.param(ChatMemory.CONVERSATION_ID, id)', note: 'Selects which conversation to use.' },
    { code: 'initialize-schema: always', note: 'Creates the chat memory table on start-up.' },
  ],
  realWorld: [
    'Customer chat widgets where conversations resume after a page reload.',
    'Assistants running on several Kubernetes pods sharing one memory database.',
  ],
  mistakes: [
    { mistake: 'Forgetting to pass the conversation id.', fix: 'Always set `ChatMemory.CONVERSATION_ID`; otherwise a default id is shared.' },
    { mistake: 'Using in-memory storage behind a load balancer.', fix: 'Use a shared persistent repository.' },
    { mistake: 'Storing conversations forever.', fix: 'Add retention and deletion to meet privacy requirements.' },
  ],
  bestPractices: [
    'Keep memory and RAG advisors on the same client in a deliberate order.',
    'Index the conversation id column for fast lookups.',
    'Let users delete their conversation history.',
  ],
  interview: [
    { level: 'beginner', question: 'What does MessageChatMemoryAdvisor do?', answer: 'It adds the stored conversation history to each request and saves the new user and assistant messages after the response.' },
    { level: 'beginner', question: 'How do you tell the memory advisor which conversation to use?', answer: 'Pass the id as an advisor parameter: `.advisors(a -> a.param(ChatMemory.CONVERSATION_ID, id))`.' },
    { level: 'intermediate', question: 'How do you persist Spring AI chat memory in a relational database?', answer: 'Add the JDBC chat memory repository starter, configure the data source, and build `MessageWindowChatMemory` with the `JdbcChatMemoryRepository`.' },
    { level: 'intermediate', question: 'How does PromptChatMemoryAdvisor differ from MessageChatMemoryAdvisor?', answer: 'It injects history as text inside the system prompt instead of sending it as separate chat messages.' },
    { level: 'advanced', question: 'Why trim chat history by tokens instead of message count?', answer: 'Messages vary widely in length; a token budget bounds cost and context use precisely while keeping as many recent messages as fit.' },
    { level: 'scenario', question: 'Users say the bot forgets everything after a deployment. What happened?', answer: 'Memory was stored in process with the default in-memory repository and was lost on restart. Switch to a persistent repository.' },
    { level: 'production', question: 'What privacy concerns come with stored chat memory?', answer: 'Conversations may hold personal data, so you need retention limits, deletion on request, encryption at rest, access control and care when logging.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Add the advisor', task: 'Add MessageChatMemoryAdvisor to an existing chat endpoint.', expected: 'Follow-up questions work.' },
    { level: 'intermediate', title: 'JDBC memory', task: 'Persist memory in PostgreSQL and restart the app mid-conversation.', expected: 'The conversation continues.' },
    { level: 'advanced', title: 'Token budget', task: 'Implement a custom ChatMemory that trims to a token budget.', expected: 'History never exceeds the budget.' },
  ],
  quiz: [
    { question: 'Which constant selects the conversation?', options: ['ChatMemory.CONVERSATION_ID', 'ChatClient.SESSION', 'Advisor.ID'], answer: 0, explanation: 'It is passed as an advisor parameter.' },
    { question: 'Which repository survives restarts?', options: ['InMemoryChatMemoryRepository', 'JdbcChatMemoryRepository', 'Neither'], answer: 1, explanation: 'JDBC stores messages in a database.' },
    { question: 'A token budget limits…', options: ['Cost and context size', 'Model temperature', 'Embedding size'], answer: 0, explanation: 'It caps the tokens sent as history.' },
  ],
  diagrams: [],
};
