import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'building-an-mcp-server',
  title: 'Building an MCP Server',
  level: 'advanced',
  minutes: 16,
  summary: 'Build an MCP server with Spring Boot: choose the stdio or web starter, expose @Tool methods through a ToolCallbackProvider, configure name, version and transport, keep stdout clean for stdio, secure remote servers, and test the server with a client.',

  definition: [
    'A Spring AI MCP server is a Spring Boot app that publishes tools (and optionally resources and prompts) over the Model Context Protocol.',
    'Starters: `spring-ai-starter-mcp-server` for stdio, and `spring-ai-starter-mcp-server-webmvc` or `-webflux` for HTTP transports.',
    'Any `ToolCallbackProvider` bean, for example built from `@Tool` methods, is exposed to connecting clients automatically.',
  ],
  why: [
    'You can reuse existing Spring services, repositories and security for AI assistants.',
    'One server can serve IDE assistants, chat apps and agents at the same time.',
    'Spring Boot gives configuration, health checks and observability out of the box.',
  ],
  internals: [
    'The auto-configuration creates an `McpSyncServer` (or async) and registers tools from all `ToolCallbackProvider` beans.',
    '`MethodToolCallbackProvider` scans objects for `@Tool` methods and builds the JSON schemas.',
    'For stdio, the host starts the jar; stdout is the protocol channel, so the banner and console logs must be off.',
    'For HTTP, the server exposes an endpoint that clients connect to; put it behind authentication like any API.',
    'Server properties live under `spring.ai.mcp.server.*`: name, version, type (SYNC or ASYNC) and transport settings.',
  ],
  syntax: [
    {
      title: 'Exposing @Tool methods',
      level: 'beginner',
      language: 'java',
      code: `@Service
class WeatherService {
  @Tool(description = "Current weather for a city")
  String getWeather(@ToolParam(description = "City name") String city) {
    return weatherClient.current(city).summary();
  }
}

@Bean
ToolCallbackProvider weatherTools(WeatherService weather) {
  return MethodToolCallbackProvider.builder().toolObjects(weather).build();
}`,
    },
  ],
  examples: [
    {
      title: 'Dependencies and stdio configuration',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `spring:
  main:
    web-application-type: none
    banner-mode: off
  ai:
    mcp:
      server:
        name: weather-server
        version: 1.0.0
        type: SYNC
        stdio: true
logging:
  pattern.console:          # nothing on stdout
  file.name: ./logs/weather-mcp.log`,
      steps: [
        'Add the spring-ai-starter-mcp-server dependency to the pom.',
        'No web server and no banner: stdout only carries protocol messages.',
        'Logs go to a file instead of the console.',
      ],
    },
    {
      title: 'A remote server with security',
      level: 'intermediate',
      language: 'java',
      filename: 'SecurityConfig.java',
      code: `// pom: spring-ai-starter-mcp-server-webmvc + spring-boot-starter-oauth2-resource-server
@Bean
SecurityFilterChain mcpSecurity(HttpSecurity http) throws Exception {
  return http
      .authorizeHttpRequests(auth -> auth
          .requestMatchers("/actuator/health").permitAll()
          .anyRequest().authenticated())
      .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()))
      .build();
}`,
      steps: [
        'The web starter serves MCP over HTTP inside a normal Spring MVC app.',
        'Every MCP request needs a valid JWT, like any other API.',
        'Tools can read the authenticated user from the security context to apply per-user rules.',
      ],
    },
    {
      title: 'How a server dispatches requests',
      level: 'advanced',
      language: 'java',
      filename: 'McpDispatch.java',
      runnable: true,
      code: `import java.util.*;

public class McpDispatch {
  static final Map<String, String> TOOLS = new LinkedHashMap<>();
  static {
    TOOLS.put("get_weather", "Current weather for a city");
    TOOLS.put("get_forecast", "Three-day forecast for a city");
  }

  static String handle(String method, String toolName) {
    return switch (method) {
      case "tools/list" -> "tools: " + TOOLS.keySet();
      case "tools/call" -> TOOLS.containsKey(toolName)
          ? "result: " + toolName + " ok"
          : "error -32602: unknown tool " + toolName;
      default -> "error -32601: method not found " + method;
    };
  }

  public static void main(String[] args) {
    System.out.println(handle("tools/list", null));
    System.out.println(handle("tools/call", "get_weather"));
    System.out.println(handle("tools/call", "send_email"));
    System.out.println(handle("files/delete", null));
  }
}`,
      output: `tools: [get_weather, get_forecast]
result: get_weather ok
error -32602: unknown tool send_email
error -32601: method not found files/delete`,
      steps: [
        'tools/list returns exactly the registered tools.',
        'Unknown tools get the JSON-RPC "invalid params" code, unknown methods "method not found".',
        'Spring AI’s MCP server does this routing; you only write the tool methods.',
      ],
    },
  ],
  lineByLine: [
    { code: 'MethodToolCallbackProvider.builder().toolObjects(weather)', note: 'Publishes every @Tool method of the service.' },
    { code: 'web-application-type: none', note: 'A stdio server needs no HTTP server.' },
    { code: 'banner-mode: off', note: 'The banner would corrupt the stdout protocol stream.' },
    { code: '.oauth2ResourceServer(oauth -> oauth.jwt(...))', note: 'Requires a token for remote MCP access.' },
  ],
  realWorld: [
    'A ticket-system server that lets assistants search and comment on tickets.',
    'A database server exposing a few safe, parameterised queries.',
    'An internal documentation server that searches the company wiki.',
  ],
  mistakes: [
    { mistake: 'Printing logs or the Spring banner to stdout in a stdio server.', fix: 'Turn off the banner and console logging; log to a file.' },
    { mistake: 'Exposing a remote MCP endpoint without authentication.', fix: 'Secure it with Spring Security and OAuth like any API.' },
    { mistake: 'Publishing broad tools such as "run any SQL".', fix: 'Offer narrow tools with validated parameters.' },
    { mistake: 'Huge tool results.', fix: 'Paginate or summarise results to save the client’s context.' },
  ],
  bestPractices: [
    'Version the server and keep tool names stable.',
    'Write descriptions that say what a tool does and when to use it.',
    'Add health checks, metrics and logs for each tool call.',
    'Test with an MCP client before connecting it to assistants.',
  ],
  interview: [
    { level: 'beginner', question: 'Which Spring AI starter do you use for an MCP server over stdio?', answer: '`spring-ai-starter-mcp-server`; for HTTP transports use the webmvc or webflux variants.' },
    { level: 'beginner', question: 'How do you publish @Tool methods from a Spring MCP server?', answer: 'Register a ToolCallbackProvider bean, for example built with MethodToolCallbackProvider from the services that contain the @Tool methods.' },
    { level: 'intermediate', question: 'Why must a stdio MCP server keep stdout clean?', answer: 'stdout carries the JSON-RPC protocol messages; any banner or log line there corrupts the stream and breaks the client.' },
    { level: 'intermediate', question: 'When would you build a remote MCP server instead of a stdio server?', answer: 'When many users or applications share it, when it needs central data access or secrets, or when it must run on a server instead of the user’s machine.' },
    { level: 'advanced', question: 'How do you secure a remote Spring AI MCP server?', answer: 'Put it behind Spring Security with OAuth or JWT authentication, authorise per tool and per user inside the tools, use HTTPS, rate-limit and audit calls.' },
    { level: 'scenario', question: 'Your MCP server works in tests but the IDE says it cannot parse messages. What do you check first?', answer: 'Whether anything is written to stdout besides protocol messages, such as the Spring banner, console logs or System.out calls.' },
    { level: 'production', question: 'What should you monitor on an MCP server?', answer: 'Calls per tool, latency, error rates, result sizes, authentication failures and which clients and users call which tools.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Weather server', task: 'Build a stdio MCP server with one weather tool.', expected: 'A host lists and calls the tool.' },
    { level: 'intermediate', title: 'Remote server', task: 'Switch to the webmvc starter and require a JWT.', expected: 'Calls without a token fail with 401.' },
    { level: 'advanced', title: 'Wrap an existing service', task: 'Expose three read-only methods of an existing Spring service as tools with tests.', expected: 'Tests call the tools through an MCP client.' },
  ],
  quiz: [
    { question: 'Which bean type publishes tools on a Spring AI MCP server?', options: ['ToolCallbackProvider', 'RestTemplate', 'DataSource'], answer: 0, explanation: 'The auto-configuration registers tools from these beans.' },
    { question: 'Why disable the banner for stdio?', options: ['It is slow', 'It would corrupt the protocol stream', 'It is a security risk'], answer: 1, explanation: 'stdout must carry only protocol messages.' },
    { question: 'A remote MCP server should be…', options: ['Open to anyone', 'Authenticated like any API', 'Only on port 80'], answer: 1, explanation: 'Tools can expose data and actions.' },
  ],
  diagrams: [],
};
