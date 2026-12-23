import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'text-generation-and-structured-output',
  title: 'Text Generation and Structured Output',
  level: 'intermediate',
  minutes: 15,
  summary: 'Generate text from Java with the official OpenAI Java SDK and with Spring AI, then get reliable structured output by mapping model responses to Java records with JSON schemas, validating the result and handling refusals and truncation.',

  definition: [
    'Text generation sends messages to a chat model and receives generated text. In plain Java you can use the official OpenAI Java SDK; in Spring Boot you usually use Spring AI’s `ChatClient`.',
    'Structured output asks the model to answer in JSON that matches a schema, so the application receives typed data, such as a Java record, instead of free text.',
  ],
  why: [
    'Applications need data they can store and act on: categories, extracted fields, scores. Parsing free text with regular expressions is fragile.',
    'Schema-constrained output from providers that support it greatly reduces malformed responses, and records give compile-time types.',
  ],
  internals: [
    'OpenAI Java SDK: `OpenAIOkHttpClient.fromEnv()` reads `OPENAI_API_KEY`; requests are built with `ChatCompletionCreateParams.builder()`.',
    'The SDK’s `responseFormat(MyRecord.class)` derives a JSON schema from the class and converts the response back into the class.',
    'Spring AI’s `.call().entity(MyRecord.class)` uses a `BeanOutputConverter`: it adds format instructions with a JSON schema and converts the reply; with supporting models it can use native structured output.',
    'Even with schemas, validate values in code (ranges, allowed values, required business rules) because a schema guarantees shape, not truth.',
  ],
  syntax: [
    {
      title: 'Plain text with the OpenAI Java SDK',
      level: 'beginner',
      language: 'java',
      code: `OpenAIClient client = OpenAIOkHttpClient.fromEnv();   // uses OPENAI_API_KEY

ChatCompletionCreateParams params = ChatCompletionCreateParams.builder()
    .model(ChatModel.GPT_4O_MINI)
    .addSystemMessage("You write short product descriptions.")
    .addUserMessage("Describe a waterproof hiking backpack in two sentences.")
    .maxCompletionTokens(200)
    .build();

ChatCompletion completion = client.chat().completions().create(params);
completion.choices().get(0).message().content().ifPresent(System.out::println);`,
    },
  ],
  examples: [
    {
      title: 'Typed output with the OpenAI Java SDK',
      level: 'beginner',
      language: 'java',
      filename: 'ExtractInvoice.java',
      code: `public record Invoice(String supplier, String invoiceNumber, double total, String currency) {}

StructuredChatCompletionCreateParams<Invoice> params = ChatCompletionCreateParams.builder()
    .model(ChatModel.GPT_4O_MINI)
    .addSystemMessage("Extract invoice fields. Use null when a field is missing.")
    .addUserMessage(invoiceText)
    .responseFormat(Invoice.class)
    .build();

Invoice invoice = client.chat().completions().create(params).choices().stream()
    .flatMap(choice -> choice.message().content().stream())
    .findFirst()
    .orElseThrow();`,
      steps: [
        '`responseFormat(Invoice.class)` sends a JSON schema derived from the record.',
        'The response content is already converted to `Invoice`.',
        'Missing content (for example a refusal) results in an empty stream, which you should handle.',
      ],
    },
    {
      title: 'The same with Spring AI ChatClient',
      level: 'intermediate',
      language: 'java',
      filename: 'ReviewAnalyzer.java',
      code: `public record ReviewAnalysis(String sentiment, int rating, List<String> topics) {}

@Service
public class ReviewAnalyzer {
  private final ChatClient chatClient;

  public ReviewAnalyzer(ChatClient.Builder builder) {
    this.chatClient = builder
        .defaultSystem("Analyse product reviews. sentiment is POSITIVE, NEGATIVE or MIXED; rating is 1-5.")
        .build();
  }

  public ReviewAnalysis analyse(String review) {
    return chatClient.prompt()
        .user(review)
        .call()
        .entity(ReviewAnalysis.class);
  }

  public List<ReviewAnalysis> analyseAll(String reviews) {
    return chatClient.prompt().user(reviews).call()
        .entity(new ParameterizedTypeReference<List<ReviewAnalysis>>() {});
  }
}`,
      steps: [
        'Spring Boot auto-configures a `ChatClient.Builder` for the model starter on the classpath.',
        '`.entity(ReviewAnalysis.class)` adds a schema and converts the reply to the record.',
        'Generic types such as lists use `ParameterizedTypeReference`.',
      ],
    },
    {
      title: 'Validating structured output before using it',
      level: 'advanced',
      language: 'java',
      filename: 'ValidateOutput.java',
      runnable: true,
      code: `import java.util.*;

public class ValidateOutput {
  record ReviewAnalysis(String sentiment, int rating, List<String> topics) {}

  static List<String> validate(ReviewAnalysis r) {
    List<String> errors = new ArrayList<>();
    if (!Set.of("POSITIVE", "NEGATIVE", "MIXED").contains(r.sentiment())) errors.add("sentiment " + r.sentiment());
    if (r.rating() < 1 || r.rating() > 5) errors.add("rating " + r.rating());
    if (r.topics() == null || r.topics().isEmpty()) errors.add("no topics");
    return errors;
  }

  public static void main(String[] args) {
    List<ReviewAnalysis> fromModel = List.of(
        new ReviewAnalysis("POSITIVE", 5, List.of("delivery")),
        new ReviewAnalysis("HAPPY", 9, List.of()));
    for (ReviewAnalysis r : fromModel) {
      List<String> errors = validate(r);
      System.out.println(errors.isEmpty() ? "valid: " + r : "rejected: " + errors);
    }
  }
}`,
      output: `valid: ReviewAnalysis[sentiment=POSITIVE, rating=5, topics=[delivery]]
rejected: [sentiment HAPPY, rating 9, no topics]`,
      steps: [
        'The JSON had the right shape in both cases, so conversion succeeded.',
        'Business validation catches values outside the allowed set and range.',
        'On rejection, retry once with the errors in the prompt or fall back to a safe default.',
      ],
    },
  ],
  lineByLine: [
    { code: 'OpenAIOkHttpClient.fromEnv()', note: 'Creates the client from environment variables; no key in code.' },
    { code: '.responseFormat(Invoice.class)', note: 'Requests JSON matching the record’s schema.' },
    { code: '.call().entity(ReviewAnalysis.class)', note: 'Spring AI converts the reply into the record.' },
  ],
  realWorld: [
    'Extracting fields from invoices, emails and support tickets into database rows.',
    'Classifying and scoring content for moderation or routing queues.',
  ],
  mistakes: [
    { mistake: 'Parsing free-text answers with regular expressions.', fix: 'Use structured output mapped to a record.' },
    { mistake: 'Trusting values because the JSON parsed.', fix: 'Validate ranges, enums and business rules in code.' },
    { mistake: 'Hard-coding the API key.', fix: 'Read it from `OPENAI_API_KEY` or a secret store.' },
  ],
  bestPractices: [
    'Keep record fields simple and well named; field names act as instructions.',
    'Describe allowed values in the system prompt or use enums.',
    'Log failed conversions with the raw response for debugging, without sensitive data.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you create a client with the official OpenAI Java SDK?', answer: '`OpenAIOkHttpClient.fromEnv()` creates a client that reads `OPENAI_API_KEY` and other settings from the environment; you then call `client.chat().completions().create(params)`.' },
    { level: 'beginner', question: 'What is structured output?', answer: 'Asking the model to return data that matches a JSON schema so the application gets typed fields instead of free text.' },
    { level: 'intermediate', question: 'What does ChatClient’s entity() method do?', answer: 'It adds format instructions with a JSON schema derived from the target type and converts the model’s JSON reply into that Java type using a `BeanOutputConverter`.' },
    { level: 'intermediate', question: 'How do you return a list of records from Spring AI?', answer: 'Pass a `ParameterizedTypeReference<List<MyRecord>>` to `.entity(...)` so the generic type is preserved.' },
    { level: 'advanced', question: 'Why still validate structured output that matches the schema?', answer: 'A schema guarantees the shape, not correctness. Values can be out of range, hallucinated or inconsistent with business rules, so code must check them.' },
    { level: 'scenario', question: 'Extraction works in testing but fails on long documents with a conversion error. What might be happening?', answer: 'The answer is cut off by the output token limit, leaving incomplete JSON. Check the finish reason, raise the limit or split the document into smaller pieces.' },
    { level: 'production', question: 'How do you handle a model refusal or a failed conversion in a production extraction pipeline?', answer: 'Detect empty or invalid content, retry once with the validation errors, and if it still fails send the item to a review queue with the raw response, rather than storing bad data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First completion', task: 'Call a chat model with the OpenAI Java SDK and print the answer.', expected: 'The key comes from the environment and the answer prints.' },
    { level: 'intermediate', title: 'Typed extraction', task: 'Extract name, email and intent from support emails into a record with Spring AI.', expected: 'A list of records for 10 sample emails.' },
    { level: 'advanced', title: 'Validation and retry', task: 'Add validation and one corrective retry to the extractor.', expected: 'Invalid outputs are fixed or routed to review.' },
  ],
  quiz: [
    { question: 'Which call maps a Spring AI reply to a record?', options: ['.content()', '.entity(MyRecord.class)', '.stream()'], answer: 1, explanation: '`entity` converts the reply into the given type.' },
    { question: 'Where should the API key come from?', options: ['Source code', 'An environment variable or secret store', 'The prompt'], answer: 1, explanation: 'Secrets must not be in code or prompts.' },
    { question: 'A schema guarantees…', options: ['Correct facts', 'The response shape', 'Low cost'], answer: 1, explanation: 'It controls structure; values still need validation.' },
  ],
  diagrams: [],
};
