import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'streaming-and-tool-calling',
  title: 'Streaming Responses and Tool Calling',
  level: 'intermediate',
  minutes: 15,
  summary: 'Stream model output token by token to the browser with Spring AI and server-sent events, stream with the OpenAI Java SDK, and give models tools they can call, with Spring AI’s @Tool annotation running your Java methods and returning results to the model.',

  definition: [
    'Streaming returns the answer in small chunks as they are generated instead of waiting for the whole response, so users see text appear immediately.',
    'Tool calling (function calling) lets the model request that your application run a function, such as looking up an order, and then use the result in its answer.',
  ],
  why: [
    'A long answer can take many seconds; streaming makes the first words appear in well under a second, which feels far faster.',
    'Tools connect the model to live data and actions it cannot know or do on its own, while your code keeps control of what actually runs.',
  ],
  internals: [
    'Spring AI: `.stream().content()` returns a `Flux<String>` of text chunks; a WebFlux or MVC controller can return it as `text/event-stream`.',
    'OpenAI Java SDK: `client.chat().completions().createStreaming(params)` returns a `StreamResponse<ChatCompletionChunk>` to iterate and close.',
    'With tools, the request includes each tool’s name, description and JSON input schema. The model replies with a tool call instead of text, the application runs it and sends back the result, and the model continues.',
    'Spring AI’s `@Tool` and `@ToolParam` annotations generate the schema from a Java method; `ChatClient` runs the loop of calling tools and sending results automatically.',
  ],
  syntax: [
    {
      title: 'Streaming with ChatClient',
      level: 'beginner',
      language: 'java',
      code: `@GetMapping(value = "/api/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
public Flux<String> stream(@RequestParam String message) {
  return chatClient.prompt()
      .user(message)
      .stream()
      .content();
}`,
    },
  ],
  examples: [
    {
      title: 'Streaming with the OpenAI Java SDK',
      level: 'beginner',
      language: 'java',
      filename: 'StreamDemo.java',
      code: `OpenAIClient client = OpenAIOkHttpClient.fromEnv();
ChatCompletionCreateParams params = ChatCompletionCreateParams.builder()
    .model(ChatModel.GPT_4O_MINI)
    .addUserMessage("Explain backpressure in three sentences.")
    .build();

try (StreamResponse<ChatCompletionChunk> stream = client.chat().completions().createStreaming(params)) {
  stream.stream()
      .flatMap(chunk -> chunk.choices().stream())
      .flatMap(choice -> choice.delta().content().stream())
      .forEach(System.out::print);
}`,
      steps: [
        'Each chunk carries a small delta of text.',
        'The try-with-resources block closes the HTTP connection when done.',
        'Printing deltas as they arrive shows the answer being written live.',
      ],
    },
    {
      title: 'Giving the model a tool with @Tool',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderTools.java',
      code: `@Component
public class OrderTools {
  private final OrderService orders;

  public OrderTools(OrderService orders) { this.orders = orders; }

  @Tool(description = "Get the current status and expected delivery date of an order")
  public OrderStatus getOrderStatus(@ToolParam(description = "Order id such as ORD-1042") String orderId) {
    return orders.statusFor(orderId, CurrentUser.id());   // ownership is checked here, not by the model
  }
}

String answer = chatClient.prompt()
    .system("You are a support assistant. Use tools for order data.")
    .user("Where is my order ORD-1042?")
    .tools(orderTools)
    .call()
    .content();`,
      output: `Your order ORD-1042 has shipped and is expected on 27 December.`,
      steps: [
        'Spring AI turns the method into a tool definition with a JSON schema for `orderId`.',
        'The model asks for `getOrderStatus("ORD-1042")`; Spring AI calls the method and sends the result back.',
        'The model then writes the final answer from the real data.',
        'Authorisation happens in the service, because the model can be tricked into asking for someone else’s order.',
      ],
    },
    {
      title: 'Assembling streamed chunks',
      level: 'advanced',
      language: 'java',
      filename: 'StreamAssembly.java',
      runnable: true,
      code: `import java.util.*;

public class StreamAssembly {
  public static void main(String[] args) {
    // server-sent event lines as a browser would receive them
    List<String> events = List.of(
        "data: Back", "data: pressure lets", "data:  a slow consumer",
        "data:  control the", "data:  rate of a fast producer.", "data: [DONE]");

    StringBuilder answer = new StringBuilder();
    int chunks = 0;
    for (String line : events) {
      String data = line.substring("data: ".length());
      if (data.equals("[DONE]")) break;
      answer.append(data);
      chunks++;
    }
    System.out.println("chunks: " + chunks);
    System.out.println(answer);
  }
}`,
      output: `chunks: 5
Backpressure lets a slow consumer control the rate of a fast producer.`,
      steps: [
        'Each event carries a fragment; fragments can split words, so append them exactly as received.',
        'A terminator event marks the end of the stream.',
        'In the browser, `EventSource` or `fetch` with a stream reader appends fragments to the page.',
      ],
    },
  ],
  lineByLine: [
    { code: '.stream().content()', note: 'A Flux of text chunks instead of one string.' },
    { code: '@Tool(description = "...")', note: 'The description tells the model when to use the tool.' },
    { code: '.tools(orderTools)', note: 'Makes the annotated methods available for this request.' },
  ],
  realWorld: [
    'Chat interfaces that render answers as they stream.',
    'Support assistants calling order, billing and shipping tools.',
  ],
  mistakes: [
    { mistake: 'Buffering the whole stream on the server before sending it.', fix: 'Return the Flux or write events as chunks arrive.' },
    { mistake: 'Letting tools trust IDs supplied by the model.', fix: 'Check permissions against the authenticated user inside the tool.' },
    { mistake: 'Vague tool descriptions.', fix: 'Describe what the tool does, when to use it and the parameter format.' },
  ],
  bestPractices: [
    'Stream user-facing answers; use non-streaming calls for structured background work.',
    'Keep tools small, specific and safe to call repeatedly.',
    'Return concise, structured tool results to save tokens.',
  ],
  interview: [
    { level: 'beginner', question: 'Why stream LLM responses?', answer: 'Users see the first words almost immediately instead of waiting for the whole answer, which improves perceived speed.' },
    { level: 'beginner', question: 'What is tool calling?', answer: 'The model asks the application to run a named function with arguments, the application runs it and returns the result, and the model uses it to answer.' },
    { level: 'intermediate', question: 'How do you stream a response in Spring AI?', answer: 'Use `chatClient.prompt().user(...).stream().content()` to get a `Flux<String>` and return it from a controller producing `text/event-stream`.' },
    { level: 'intermediate', question: 'How does Spring AI turn a Java method into a tool?', answer: 'Annotate it with `@Tool` and its parameters with `@ToolParam`; Spring AI builds a JSON schema from the signature and calls the method when the model requests it.' },
    { level: 'advanced', question: 'Who executes a tool call, the model or the application?', answer: 'The application. The model only returns the tool name and arguments; your code decides whether and how to run it and sends back the result.' },
    { level: 'scenario', question: 'A user tricks the assistant into fetching another customer’s order through a tool. How do you fix it?', answer: 'Enforce ownership in the tool or service using the authenticated user from the security context, never relying on IDs or claims from the model.' },
    { level: 'production', question: 'Streaming works locally but arrives in one burst behind the production proxy. What do you check?', answer: 'Proxy or load balancer buffering and compression on `text/event-stream` responses. Disable buffering for that route, set suitable timeouts and send periodic events if needed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Stream to the console', task: 'Stream an answer with the OpenAI Java SDK.', expected: 'Text appears progressively.' },
    { level: 'intermediate', title: 'SSE endpoint', task: 'Expose a Spring AI streaming endpoint and render it in a web page.', expected: 'The answer appears word by word in the browser.' },
    { level: 'advanced', title: 'Safe tools', task: 'Add order and refund-eligibility tools with ownership checks and tests.', expected: 'Cross-user requests are refused even if the model asks.' },
  ],
  quiz: [
    { question: 'What does `.stream().content()` return?', options: ['String', 'Flux<String>', 'List<String>'], answer: 1, explanation: 'A reactive stream of text chunks.' },
    { question: 'Who runs a tool?', options: ['The model provider', 'Your application', 'The browser'], answer: 1, explanation: 'The model only requests it.' },
    { question: 'Where should permission checks for tools live?', options: ['In the prompt', 'In application code', 'Nowhere'], answer: 1, explanation: 'Only code can enforce them reliably.' },
  ],
  diagrams: [],
};
