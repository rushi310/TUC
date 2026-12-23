import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'conversation-memory',
  title: 'Conversation Memory',
  level: 'intermediate',
  minutes: 13,
  summary: 'Understand why LLM APIs are stateless, how chat history is resent on every call, and how Spring AI’s ChatMemory, MessageWindowChatMemory and conversation ids keep multi-turn chats coherent while bounding token cost.',

  definition: [
    'Chat models are stateless: each request contains everything the model sees. “Memory” means your application stores earlier messages and sends the relevant ones again.',
    'Spring AI’s `ChatMemory` stores messages per conversation id; `MessageWindowChatMemory` keeps only the most recent N messages.',
  ],
  why: [
    'Without memory, “What did I just ask?” or “make it shorter” cannot work because the model never saw the earlier turn.',
    'Unbounded history grows cost and latency on every turn and eventually exceeds the context window.',
  ],
  internals: [
    'A conversation id (for example a chat session UUID) separates histories so users never see each other’s messages.',
    '`MessageWindowChatMemory.builder().maxMessages(10).build()` keeps the last ten messages and always preserves system messages.',
    'The default repository is in memory (`InMemoryChatMemoryRepository`); production apps use a persistent repository such as JDBC, Cassandra or Neo4j.',
    'Window memory forgets old facts; summary memory or vector-store memory keeps important information beyond the window.',
  ],
  syntax: [
    {
      title: 'Configuring window memory',
      level: 'beginner',
      language: 'java',
      code: `@Bean
ChatMemory chatMemory(ChatMemoryRepository repository) {
  return MessageWindowChatMemory.builder()
      .chatMemoryRepository(repository)
      .maxMessages(10)
      .build();
}`,
    },
  ],
  examples: [
    {
      title: 'Memory managed by hand',
      level: 'beginner',
      language: 'java',
      filename: 'ManualMemory.java',
      code: `public String chat(String conversationId, String userText) {
  chatMemory.add(conversationId, new UserMessage(userText));

  List<Message> history = chatMemory.get(conversationId);
  String reply = chatClient.prompt().messages(history).call().content();

  chatMemory.add(conversationId, new AssistantMessage(reply));
  return reply;
}`,
      steps: [
        'The new user message is stored, then the whole window is sent.',
        'The reply is stored too, so the next turn includes it.',
        'Advisors automate exactly this, covered in the next lesson.',
      ],
    },
    {
      title: 'Separate conversations per user session',
      level: 'intermediate',
      language: 'java',
      filename: 'ChatController.java',
      code: `@PostMapping("/chat")
public String chat(@RequestBody String text, HttpSession session, Principal user) {
  // tie the conversation to the authenticated user so ids cannot be guessed or shared
  String conversationId = user.getName() + ":" + session.getId();
  return chatService.chat(conversationId, text);
}

@DeleteMapping("/chat")
public void reset(HttpSession session, Principal user) {
  chatMemory.clear(user.getName() + ":" + session.getId());
}`,
      steps: [
        'The id combines the user and the session, so histories never mix.',
        'A reset endpoint clears memory when the user starts a new topic.',
      ],
    },
    {
      title: 'What a sliding window forgets',
      level: 'advanced',
      language: 'java',
      filename: 'WindowMemory.java',
      runnable: true,
      code: `import java.util.*;

public class WindowMemory {
  static final int MAX = 4;
  static final Deque<String> window = new ArrayDeque<>();
  static int total = 0;

  static void add(String message) {
    window.addLast(message);
    total++;
    if (window.size() > MAX) window.removeFirst();
  }

  public static void main(String[] args) {
    add("user: Hi, my name is Asha");
    add("assistant: Hello! How can I help?");
    add("user: I like Java");
    add("assistant: Great choice");
    add("user: What is my name?");

    System.out.println("window (" + window.size() + " of " + total + " messages):");
    window.forEach(System.out::println);
    System.out.println("name still in memory: " + window.stream().anyMatch(m -> m.contains("Asha")));
  }
}`,
      output: `window (4 of 5 messages):
assistant: Hello! How can I help?
user: I like Java
assistant: Great choice
user: What is my name?
name still in memory: false`,
      steps: [
        'The window keeps the four newest messages, so the first one is dropped.',
        'The model can no longer answer “What is my name?” correctly.',
        'Keep important facts in a summary, a user profile or long-term memory instead of relying on the window.',
      ],
    },
  ],
  lineByLine: [
    { code: 'MessageWindowChatMemory.builder().maxMessages(10)', note: 'Keeps the ten newest messages per conversation.' },
    { code: 'chatMemory.get(conversationId)', note: 'Loads the history for one conversation only.' },
    { code: 'chatMemory.clear(id)', note: 'Starts a fresh conversation.' },
  ],
  realWorld: [
    'Support chats that remember the order number mentioned three turns ago.',
    'Coding assistants that refine an answer across several follow-ups.',
  ],
  mistakes: [
    { mistake: 'Using one shared conversation id for all users.', fix: 'Derive the id from the authenticated user and session.' },
    { mistake: 'Keeping the entire history forever.', fix: 'Use a window, summaries or a token budget.' },
    { mistake: 'Assuming the model remembers between requests.', fix: 'Remember that the API is stateless; send history every time.' },
  ],
  bestPractices: [
    'Choose window size from token budget, not habit.',
    'Offer a “new chat” action that clears memory.',
    'Apply retention rules to stored conversations because they may contain personal data.',
  ],
  interview: [
    { level: 'beginner', question: 'Do chat model APIs remember previous requests?', answer: 'No. They are stateless; the application must send earlier messages again with every request.' },
    { level: 'beginner', question: 'What is a conversation id used for in Spring AI memory?', answer: 'To store and load the history of one conversation separately from all others.' },
    { level: 'intermediate', question: 'What does MessageWindowChatMemory do?', answer: 'It keeps the most recent N messages of each conversation, dropping older ones while preserving system messages.' },
    { level: 'intermediate', question: 'Why limit conversation history?', answer: 'Every resent message costs input tokens and latency, and long histories eventually exceed the context window.' },
    { level: 'advanced', question: 'How can a chatbot remember important facts beyond its message window?', answer: 'Summarise older turns into a running summary, store facts in a user profile, or use vector-store memory that retrieves relevant past messages.' },
    { level: 'scenario', question: 'A user sees fragments of another customer’s conversation in replies. What is the likely cause?', answer: 'Conversation ids are shared or predictable, for example a constant or taken from the request. Derive them from the authenticated user and session and test isolation.' },
    { level: 'production', question: 'Why is in-memory chat memory unsuitable for a scaled production service?', answer: 'It is lost on restart and not shared across instances, so users lose context when routed to another node. Use a persistent shared repository.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Manual memory', task: 'Build a two-turn chat that remembers the first answer.', expected: 'Follow-up questions work.' },
    { level: 'intermediate', title: 'Per-user memory', task: 'Isolate histories by user and session and add a reset endpoint.', expected: 'Two users never share context.' },
    { level: 'advanced', title: 'Window tuning', task: 'Measure tokens per turn with windows of 4, 10 and 20 messages.', expected: 'A cost and quality comparison.' },
  ],
  quiz: [
    { question: 'Chat model APIs are…', options: ['Stateful', 'Stateless', 'Stateful only with streaming'], answer: 1, explanation: 'History must be resent each call.' },
    { question: 'MessageWindowChatMemory keeps…', options: ['All messages', 'The newest N messages', 'Only system messages'], answer: 1, explanation: 'It is a sliding window.' },
    { question: 'Conversation ids should be derived from…', options: ['A constant', 'The authenticated user and session', 'The model name'], answer: 1, explanation: 'That keeps histories isolated.' },
  ],
  diagrams: [],
};
