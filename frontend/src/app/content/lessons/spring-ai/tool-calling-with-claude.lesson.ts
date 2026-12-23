import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'tool-calling-with-claude',
  title: 'Tool Calling with Claude',
  level: 'advanced',
  minutes: 16,
  summary: 'Call Claude directly with the Anthropic Java SDK: define tools with JSON schemas, read tool_use blocks, return tool_result blocks with matching ids, loop on stop_reason, and decide when to use the SDK instead of Spring AI.',

  definition: [
    'Claude receives tool definitions (name, description, `input_schema`) with a Messages API request.',
    'When it wants a tool, the response has `stop_reason` "tool_use" and one or more `tool_use` content blocks, each with an `id`, `name` and `input`.',
    'Your application runs the tools and sends a user message containing `tool_result` blocks whose `tool_use_id` matches each call; the loop ends when `stop_reason` is "end_turn".',
  ],
  why: [
    'The official SDK gives full access to Claude features as soon as they ship, such as adaptive thinking and server tools.',
    'A manual loop shows exactly what Spring AI automates, which helps when debugging.',
    'Some services need fine control: parallel tool execution, custom limits, or streaming tool input.',
  ],
  internals: [
    'The assistant turn with the `tool_use` blocks must be added to the conversation unchanged before the `tool_result` message.',
    'Claude can request several tools in one turn; return all results in one user message.',
    'Set `is_error: true` on a tool_result to tell Claude a tool failed so it can recover or explain.',
    'With adaptive thinking (`thinking: {type: "adaptive"}`) Claude decides how much to reason between tool calls.',
    'Spring AI’s Anthropic starter wraps the same API, so `@Tool` methods work with Claude too.',
  ],
  syntax: [
    {
      title: 'Request with a tool (raw JSON)',
      level: 'beginner',
      language: 'json',
      code: `{
  "model": "claude-opus-5-5",
  "max_tokens": 16000,
  "thinking": { "type": "adaptive" },
  "tools": [{
    "name": "get_order_status",
    "description": "Look up the shipping status of an order by its order number",
    "input_schema": {
      "type": "object",
      "properties": { "order_id": { "type": "string" } },
      "required": ["order_id"]
    }
  }],
  "messages": [{ "role": "user", "content": "Where is order 5521?" }]
}`,
    },
  ],
  examples: [
    {
      title: 'Defining the tool with the Java SDK',
      level: 'beginner',
      language: 'java',
      filename: 'OrderTool.java',
      code: `AnthropicClient client = AnthropicOkHttpClient.fromEnv();

Tool orderTool = Tool.builder()
    .name("get_order_status")
    .description("Look up the shipping status of an order by its order number")
    .inputSchema(Tool.InputSchema.builder()
        .properties(Tool.InputSchema.Properties.builder()
            .putAdditionalProperty("order_id", JsonValue.from(Map.of("type", "string")))
            .build())
        .required(List.of("order_id"))
        .build())
    .build();`,
      steps: [
        '`fromEnv()` reads the API key from the environment; never hard-code it.',
        'The schema tells Claude which arguments are required and their types.',
      ],
    },
    {
      title: 'The manual tool loop',
      level: 'intermediate',
      language: 'java',
      filename: 'ClaudeToolLoop.java',
      code: `MessageCreateParams.Builder params = MessageCreateParams.builder()
    .model("claude-opus-5-5")
    .maxTokens(16000L)
    .addTool(orderTool)
    .addUserMessage("Where is order 5521?");

for (int i = 0; i < 10; i++) {
  Message response = client.messages().create(params.build());
  params.addMessage(response.toParam());               // keep the assistant turn unchanged

  boolean toolUse = response.stopReason().map(r -> r.equals(StopReason.TOOL_USE)).orElse(false);
  if (!toolUse) {
    response.content().forEach(b -> b.text().ifPresent(t -> System.out.println(t.text())));
    break;
  }

  List<ContentBlockParam> results = new ArrayList<>();
  for (ContentBlock block : response.content()) {
    block.toolUse().ifPresent(call -> results.add(ContentBlockParam.ofToolResult(
        ToolResultBlockParam.builder()
            .toolUseId(call.id())
            .content(orders.statusFor(call._input()))
            .build())));
  }
  params.addMessage(MessageParam.ofUserOfContentBlockParams(results));
}`,
      steps: [
        'Each response is appended so Claude sees its own tool requests.',
        'Every `tool_use` id gets a `tool_result` with the same id, all in one user message.',
        'The loop has a hard limit so a confused model cannot run forever.',
      ],
    },
    {
      title: 'The loop logic, offline',
      level: 'advanced',
      language: 'java',
      filename: 'ToolLoop.java',
      runnable: true,
      code: `import java.util.*;

public class ToolLoop {
  record Turn(String stopReason, String toolName, String text) {}

  // Scripted replies stand in for the API so the loop runs offline.
  static final Deque<Turn> SCRIPT = new ArrayDeque<>(List.of(
      new Turn("tool_use", "get_order_status", null),
      new Turn("tool_use", "get_delivery_eta", null),
      new Turn("end_turn", null, "Order 5521 shipped and arrives Friday.")));

  static String runTool(String name) {
    return switch (name) {
      case "get_order_status" -> "shipped";
      case "get_delivery_eta" -> "Friday";
      default -> "unknown tool";
    };
  }

  public static void main(String[] args) {
    int maxIterations = 5;
    for (int i = 1; i <= maxIterations; i++) {
      Turn turn = SCRIPT.poll();
      if (turn.stopReason().equals("end_turn")) {
        System.out.println("final: " + turn.text());
        System.out.println("model calls: " + i);
        return;
      }
      String result = runTool(turn.toolName());
      System.out.println("call " + i + ": " + turn.toolName() + " -> " + result);
    }
    System.out.println("stopped: iteration limit");
  }
}`,
      output: `call 1: get_order_status -> shipped
call 2: get_delivery_eta -> Friday
final: Order 5521 shipped and arrives Friday.
model calls: 3`,
      steps: [
        'Two tool rounds plus the final answer make three model calls.',
        'The loop is driven only by the stop reason, exactly like the real API.',
        'The iteration limit is the safety net if the model never reaches end_turn.',
      ],
    },
  ],
  lineByLine: [
    { code: 'response.stopReason()', note: '"tool_use" means run tools and continue; "end_turn" means the answer is final.' },
    { code: 'params.addMessage(response.toParam())', note: 'Adds the assistant turn, including tool_use blocks, to the history.' },
    { code: '.toolUseId(call.id())', note: 'Links each result to the call that requested it.' },
    { code: 'MessageParam.ofUserOfContentBlockParams(results)', note: 'Tool results are sent in a user message.' },
  ],
  realWorld: [
    'Support agents built directly on the Messages API with custom retry and audit rules.',
    'Batch jobs that let Claude query internal services while classifying documents.',
  ],
  mistakes: [
    { mistake: 'Dropping the assistant message before sending tool results.', fix: 'Append the full assistant turn first; tool results must follow their tool_use blocks.' },
    { mistake: 'Sending results for parallel calls in separate messages.', fix: 'Return all tool_result blocks for one turn together.' },
    { mistake: 'Looping without a limit.', fix: 'Cap iterations and stop with a clear message.' },
    { mistake: 'Hiding tool failures.', fix: 'Return a tool_result with is_error true and a short reason.' },
  ],
  bestPractices: [
    'Use claude-opus-5-5 with adaptive thinking for multi-step tool use.',
    'Let Claude choose tools itself; describe tools well instead of forcing a choice.',
    'Use streaming for long outputs to avoid request timeouts.',
    'Prefer Spring AI when you want provider portability; use the SDK when you need provider-specific features.',
  ],
  interview: [
    { level: 'beginner', question: 'Which stop_reason tells you Claude wants a tool to be run?', answer: '"tool_use". The response then contains tool_use blocks with an id, the tool name and its input.' },
    { level: 'beginner', question: 'How is a tool result linked to Claude’s request?', answer: 'The tool_result block carries a tool_use_id equal to the id of the tool_use block it answers.' },
    { level: 'intermediate', question: 'Why must the assistant message with tool_use blocks stay in the conversation?', answer: 'Claude needs to see its own request next to the result; tool_result blocks without the matching tool_use are rejected.' },
    { level: 'intermediate', question: 'How do you handle several tool_use blocks in one Claude response?', answer: 'Run them (in parallel if independent) and send all tool_result blocks together in one user message.' },
    { level: 'advanced', question: 'How do you report a failed tool to Claude?', answer: 'Return a tool_result with is_error set to true and a short message, so Claude can retry differently or explain the failure.' },
    { level: 'scenario', question: 'Your team needs Claude’s newest features the day they ship but other services use Spring AI. What do you choose?', answer: 'Use the Anthropic Java SDK in the service that needs the new features and keep Spring AI elsewhere; both call the same API, so behaviour stays consistent.' },
    { level: 'production', question: 'Which safeguards belong in a production Claude tool loop?', answer: 'An iteration limit, timeouts and retries on the client, validation of every tool input, error results instead of crashes, logging of each call and token usage, and approval for risky tools.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First tool', task: 'Define a weather tool and print the tool_use block Claude returns.', expected: 'The block shows the tool name and a city argument.' },
    { level: 'intermediate', title: 'Complete loop', task: 'Implement the loop with an iteration limit and return results by id.', expected: 'Claude answers using the tool result.' },
    { level: 'advanced', title: 'Error handling', task: 'Make one tool fail and return is_error true.', expected: 'Claude explains the failure or tries another approach.' },
  ],
  quiz: [
    { question: 'Which field links a result to a request?', options: ['tool_use_id', 'name', 'stop_reason'], answer: 0, explanation: 'It must equal the tool_use block’s id.' },
    { question: 'The loop ends when stop_reason is…', options: ['tool_use', 'end_turn', 'max_iterations'], answer: 1, explanation: 'end_turn means Claude has finished.' },
    { question: 'Tool results are sent in which role?', options: ['system', 'user', 'tool'], answer: 1, explanation: 'In the Messages API, tool_result blocks go in a user message.' },
  ],
  diagrams: [],
};
