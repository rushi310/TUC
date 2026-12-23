import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'spring-ai-chatclient',
  title: 'Spring AI and the ChatClient API',
  level: 'intermediate',
  minutes: 15,
  summary: 'Set up Spring AI in a Spring Boot project with the BOM and a model starter, configure providers through properties, and use the fluent ChatClient API with defaults, options, multiple models and testing strategies.',

  definition: [
    'Spring AI is the Spring project for building AI applications. It offers portable APIs for chat, embeddings, images, audio, vector stores, tools and memory over many providers.',
    '`ChatClient` is its fluent, high-level API for chat models: build a prompt, call or stream it, and get text, a `ChatResponse` or a Java entity.',
  ],
  why: [
    'Switching between OpenAI, Anthropic, Ollama or Azure OpenAI is mostly a matter of dependencies and properties, not code rewrites.',
    'It fits Spring Boot conventions: auto-configuration, properties, dependency injection, Micrometer observability and testability.',
  ],
  internals: [
    'Versions are managed with the `spring-ai-bom`; each provider has a starter such as `spring-ai-starter-model-openai` or `spring-ai-starter-model-anthropic`.',
    'A starter auto-configures a `ChatModel` bean and a prototype `ChatClient.Builder`, configured by `spring.ai.<provider>.*` properties.',
    '`ChatClient.Builder` can set defaults: `defaultSystem`, `defaultOptions`, `defaultTools` and `defaultAdvisors`, which apply to every prompt from that client.',
    'Per request you can override system text, options, tools and advisors; `.call()` is blocking and `.stream()` is reactive.',
  ],
  syntax: [
    {
      title: 'Dependencies',
      level: 'beginner',
      language: 'xml',
      filename: 'pom.xml',
      code: `<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>org.springframework.ai</groupId>
      <artifactId>spring-ai-bom</artifactId>
      <version>1.0.0</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>

<dependencies>
  <dependency>
    <groupId>org.springframework.ai</groupId>
    <artifactId>spring-ai-starter-model-openai</artifactId>
  </dependency>
</dependencies>`,
    },
  ],
  examples: [
    {
      title: 'Configuration and a first endpoint',
      level: 'beginner',
      language: 'java',
      filename: 'ChatController.java',
      code: `// application.properties
// spring.ai.openai.api-key=\${OPENAI_API_KEY}
// spring.ai.openai.chat.options.model=gpt-4o-mini

@RestController
public class ChatController {
  private final ChatClient chatClient;

  public ChatController(ChatClient.Builder builder) {
    this.chatClient = builder.build();
  }

  @GetMapping("/api/ask")
  public String ask(@RequestParam String q) {
    return chatClient.prompt().user(q).call().content();
  }
}`,
      steps: [
        'The starter creates the model and the builder from properties.',
        'The key is read from an environment variable through property placeholders.',
        '`call().content()` returns the answer text.',
      ],
    },
    {
      title: 'Defaults and per-request overrides',
      level: 'intermediate',
      language: 'java',
      filename: 'AiConfig.java',
      code: `@Configuration
public class AiConfig {
  @Bean
  ChatClient supportClient(ChatClient.Builder builder, OrderTools orderTools) {
    return builder
        .defaultSystem("You are the support assistant for {company}. Be brief and polite.")
        .defaultOptions(OpenAiChatOptions.builder().temperature(0.3).build())
        .defaultTools(orderTools)
        .build();
  }
}

String reply = supportClient.prompt()
    .system(s -> s.param("company", "Northwind Books"))
    .user(question)
    .options(OpenAiChatOptions.builder().maxTokens(250).build())
    .call()
    .content();`,
      steps: [
        'Defaults hold the system prompt, options and tools shared by all requests.',
        'Template parameters in the default system text are filled per request.',
        'Per-request options are merged with the defaults.',
      ],
    },
    {
      title: 'Two providers in one application',
      level: 'advanced',
      language: 'java',
      filename: 'MultiModelConfig.java',
      code: `// both starters on the classpath; disable automatic ChatClient.Builder creation:
// spring.ai.chat.client.enabled=false

@Configuration
public class MultiModelConfig {
  @Bean
  ChatClient openAiClient(OpenAiChatModel model) {
    return ChatClient.create(model);
  }

  @Bean
  ChatClient anthropicClient(AnthropicChatModel model) {
    return ChatClient.builder(model)
        .defaultSystem("You review code changes carefully.")
        .build();
  }
}

// in a test, mock the low-level model instead of calling a paid API
ChatModel fake = prompt -> new ChatResponse(List.of(new Generation(new AssistantMessage("stub answer"))));`,
      steps: [
        'With several models, create clients explicitly from each `ChatModel` bean.',
        'Different tasks can go to different providers or model sizes.',
        'Unit tests use a stub or mock `ChatModel`; reserve real calls for a small set of integration or evaluation tests.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ChatClient.Builder builder', note: 'Auto-configured per injection point by the model starter.' },
    { code: '.defaultTools(orderTools)', note: 'Every prompt from this client can use these tools.' },
    { code: 'ChatClient.create(model)', note: 'Build a client from a specific model when there are several.' },
  ],
  realWorld: [
    'Spring Boot services adding summarisation, extraction or chat with a few lines of configuration.',
    'Routing cheap tasks to small models and difficult ones to larger models.',
  ],
  mistakes: [
    { mistake: 'Creating a new `ChatClient` for every request with repeated configuration.', fix: 'Build configured clients once as beans and reuse them.' },
    { mistake: 'Calling real models in every unit test.', fix: 'Stub the `ChatModel`; keep live tests few and separate.' },
    { mistake: 'Mixing Spring AI milestone and release versions.', fix: 'Manage all modules with one `spring-ai-bom` version.' },
  ],
  bestPractices: [
    'One `ChatClient` bean per use case with its own defaults.',
    'Keep provider-specific options in configuration where possible.',
    'Enable Spring AI observations to track latency and token usage.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Spring AI?', answer: 'A Spring project providing portable abstractions for AI models and related infrastructure, such as chat, embeddings, vector stores, tools and memory, with Spring Boot auto-configuration.' },
    { level: 'beginner', question: 'What does the ChatClient fluent API look like?', answer: '`chatClient.prompt().system(...).user(...).call().content()` builds a prompt, calls the model and returns the text; `.stream()` returns a reactive stream.' },
    { level: 'intermediate', question: 'What is the difference between ChatModel and ChatClient?', answer: '`ChatModel` is the low-level provider interface taking a `Prompt`. `ChatClient` is a fluent layer on top that adds defaults, advisors, tools and entity conversion.' },
    { level: 'intermediate', question: 'What can you configure as defaults on ChatClient.Builder?', answer: 'System text, user text, options, tools and advisors, applied to every request made with the resulting client.' },
    { level: 'advanced', question: 'How do you use two different model providers in one Spring AI application?', answer: 'Add both starters, disable automatic builder creation if needed, and create separate `ChatClient` beans from each provider’s `ChatModel`.' },
    { level: 'scenario', question: 'Your team wants to move from OpenAI to Anthropic. What changes?', answer: 'Swap the starter dependency and properties, adjust provider-specific options, then rerun the evaluation suite because prompts may behave differently on the new model.' },
    { level: 'production', question: 'How do you test Spring AI code without high costs or flaky results?', answer: 'Unit-test with a stubbed `ChatModel`, test prompt quality with a small curated evaluation set run on demand or nightly, and assert on structure and key facts rather than exact wording.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hello Spring AI', task: 'Create a Spring Boot app with the OpenAI starter and an /ask endpoint.', expected: 'The endpoint returns model answers.' },
    { level: 'intermediate', title: 'Configured clients', task: 'Define two ChatClient beans with different system prompts and options.', expected: 'Each endpoint behaves according to its client.' },
    { level: 'advanced', title: 'Testable service', task: 'Write unit tests for an AI service with a stub ChatModel.', expected: 'Tests run offline and deterministically.' },
  ],
  quiz: [
    { question: 'What manages Spring AI module versions?', options: ['spring-ai-bom', 'spring-boot-starter-web', 'Maven wrapper'], answer: 0, explanation: 'The BOM aligns all Spring AI artifact versions.' },
    { question: 'Which call returns a reactive stream?', options: ['.call()', '.stream()', '.entity()'], answer: 1, explanation: '`stream()` returns a Flux-based response.' },
    { question: 'Where do shared system prompts belong?', options: ['defaultSystem on the builder', 'Each controller method', 'The API key'], answer: 0, explanation: 'Defaults avoid repeating configuration.' },
  ],
  diagrams: [],
};
