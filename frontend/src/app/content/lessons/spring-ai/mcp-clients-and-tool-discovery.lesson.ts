import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'mcp-clients-and-tool-discovery',
  title: 'MCP Clients and Tool Discovery',
  level: 'advanced',
  minutes: 15,
  summary: 'Connect a Spring AI application to MCP servers: configure stdio and HTTP connections, let the client discover tools at startup, avoid name collisions between servers, filter which tools the model may see, and react to tool list changes.',

  definition: [
    'An MCP client holds one connection to one server; a host application can run many clients at once.',
    'Spring AI’s `spring-ai-starter-mcp-client` creates clients from configuration and turns discovered tools into ToolCallbacks.',
    'Tool discovery means asking each server for its tools (`tools/list`) at runtime instead of hard-coding them.',
  ],
  why: [
    'New server capabilities appear without changing your application code.',
    'One application can combine tools from several systems, such as GitHub, Jira and an internal API.',
    'Central configuration makes it clear which servers an application may use.',
  ],
  internals: [
    'Connections are configured under `spring.ai.mcp.client.stdio.connections.*` (command and args) or `spring.ai.mcp.client.sse.connections.*` / streamable HTTP connections (url).',
    'At startup each client performs `initialize` and `tools/list`; the results become ToolCallbacks exposed through a ToolCallbackProvider bean.',
    'Two servers may both offer a tool called "search", so tool names are prefixed or filtered to stay unique.',
    'Servers can send `notifications/tools/list_changed`; the client then lists tools again.',
    'Clients can also read resources and prompts, and may offer sampling so servers can ask the host’s model for completions.',
  ],
  syntax: [
    {
      title: 'Client connections',
      level: 'beginner',
      language: 'yaml',
      code: `spring:
  ai:
    mcp:
      client:
        type: SYNC
        request-timeout: 30s
        stdio:
          connections:
            weather:
              command: java
              args: ["-jar", "weather-mcp-server.jar"]
        sse:
          connections:
            tickets:
              url: https://mcp.tickets.internal`,
    },
  ],
  examples: [
    {
      title: 'Giving discovered tools to a ChatClient',
      level: 'beginner',
      language: 'java',
      filename: 'AssistantConfig.java',
      code: `@Bean
ChatClient assistant(ChatClient.Builder builder, ToolCallbackProvider mcpTools) {
  return builder
      .defaultSystem("You help engineers with weather and tickets.")
      .defaultToolCallbacks(mcpTools)
      .build();
}`,
      steps: [
        'The provider holds the tools discovered from all configured servers.',
        'The ChatClient offers them to the model exactly like local @Tool methods.',
      ],
    },
    {
      title: 'Allowing only selected tools',
      level: 'intermediate',
      language: 'java',
      filename: 'FilteredTools.java',
      code: `@Bean
ChatClient safeAssistant(ChatClient.Builder builder, ToolCallbackProvider mcpTools) {
  Set<String> allowed = Set.of("tickets_search", "tickets_get", "weather_get_weather");
  ToolCallback[] selected = Arrays.stream(mcpTools.getToolCallbacks())
      .filter(cb -> allowed.stream().anyMatch(a -> cb.getToolDefinition().name().endsWith(a)))
      .toArray(ToolCallback[]::new);
  return builder.defaultToolCallbacks(selected).build();
}`,
      steps: [
        'Servers may offer more tools than this assistant should use.',
        'An allowlist keeps write and delete tools away from the model.',
        'Log the tools that were filtered out so changes on the server are noticed.',
      ],
    },
    {
      title: 'Namespacing and filtering discovered tools',
      level: 'advanced',
      language: 'java',
      filename: 'ToolDiscovery.java',
      runnable: true,
      code: `import java.util.*;

public class ToolDiscovery {
  public static void main(String[] args) {
    Map<String, List<String>> servers = new LinkedHashMap<>();
    servers.put("github", List.of("search", "create_issue", "delete_repo"));
    servers.put("jira", List.of("search", "create_issue"));
    Set<String> allowed = Set.of("github_search", "github_create_issue", "jira_search");

    List<String> exposed = new ArrayList<>();
    List<String> hidden = new ArrayList<>();
    for (var entry : servers.entrySet()) {
      for (String tool : entry.getValue()) {
        String name = entry.getKey() + "_" + tool;
        if (allowed.contains(name)) exposed.add(name); else hidden.add(name);
      }
    }
    System.out.println("discovered: " + (exposed.size() + hidden.size()));
    System.out.println("exposed: " + exposed);
    System.out.println("hidden: " + hidden);
  }
}`,
      output: `discovered: 5
exposed: [github_search, github_create_issue, jira_search]
hidden: [github_delete_repo, jira_create_issue]`,
      steps: [
        'Both servers have "search" and "create_issue"; prefixes make each name unique.',
        'The allowlist hides the destructive delete_repo tool.',
        'The model sees three tools, not five.',
      ],
    },
  ],
  lineByLine: [
    { code: 'stdio.connections.weather.command: java', note: 'The client starts the server process itself.' },
    { code: 'sse.connections.tickets.url', note: 'Connects to a remote server over HTTP.' },
    { code: '.defaultToolCallbacks(mcpTools)', note: 'Registers all discovered tools on the client.' },
    { code: 'allowed.contains(name)', note: 'Only approved tools reach the model.' },
  ],
  realWorld: [
    'Engineering assistants combining GitHub, CI and incident tools.',
    'Support apps using a CRM server and a knowledge base server.',
    'Internal agents that pick up new tools when a platform team updates its server.',
  ],
  mistakes: [
    { mistake: 'Exposing every discovered tool to the model.', fix: 'Filter with an allowlist per assistant.' },
    { mistake: 'Ignoring name collisions between servers.', fix: 'Use prefixed tool names and check for duplicates at startup.' },
    { mistake: 'No timeout for MCP requests.', fix: 'Set request-timeout and handle unavailable servers.' },
    { mistake: 'Hard-coding secrets in the connection config.', fix: 'Pass credentials through environment variables or a secret store.' },
  ],
  bestPractices: [
    'Keep the list of connected servers in configuration and review it like dependencies.',
    'Start the application even if an optional server is down, and log it clearly.',
    'Record which server and tool handled each call.',
  ],
  interview: [
    { level: 'beginner', question: 'What does tool discovery mean in MCP?', answer: 'The client asks each server for its tools at runtime with tools/list, instead of hard-coding them in the application.' },
    { level: 'beginner', question: 'How does a Spring AI app connect to a local MCP server?', answer: 'With the MCP client starter and a stdio connection in configuration that gives the command and arguments to start the server.' },
    { level: 'intermediate', question: 'How do MCP tools reach a Spring AI ChatClient?', answer: 'The client starter exposes discovered tools as a ToolCallbackProvider bean, which you register with defaultToolCallbacks or per request.' },
    { level: 'intermediate', question: 'Why can two MCP servers cause tool name collisions?', answer: 'Both may offer tools with the same name, such as search; the model needs unique names, so tools are prefixed or filtered.' },
    { level: 'advanced', question: 'What happens when an MCP server changes its tool list while connected?', answer: 'It sends a tools list_changed notification and the client lists the tools again, so the available set updates at runtime.' },
    { level: 'scenario', question: 'A server you depend on adds a delete_project tool. How do you stop your assistant from using it?', answer: 'Use an explicit allowlist when registering MCP tools so new tools are hidden until reviewed, and alert when new tools appear.' },
    { level: 'production', question: 'How should an MCP client behave when one of several servers is unavailable at startup?', answer: 'Start with the tools that are available, log and alert on the missing server, retry the connection, and make the assistant aware that some capabilities are missing.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Connect', task: 'Connect to your weather MCP server over stdio and print the discovered tools.', expected: 'The tool names and descriptions are printed.' },
    { level: 'intermediate', title: 'Two servers', task: 'Connect two servers and use both in one ChatClient.', expected: 'The model uses tools from both servers in one answer.' },
    { level: 'advanced', title: 'Allowlist', task: 'Add an allowlist and an alert for newly discovered tools.', expected: 'New tools are hidden and logged.' },
  ],
  quiz: [
    { question: 'Which call discovers tools?', options: ['tools/list', 'tools/call', 'resources/read'], answer: 0, explanation: 'tools/list returns the server’s tools.' },
    { question: 'Why prefix tool names?', options: ['To avoid collisions between servers', 'To make them shorter', 'Java requires it'], answer: 0, explanation: 'Each tool name must be unique for the model.' },
    { question: 'Which tools should an assistant see?', options: ['All discovered tools', 'Only allowlisted tools', 'None'], answer: 1, explanation: 'Least privilege applies to MCP tools too.' },
  ],
  diagrams: [],
};
