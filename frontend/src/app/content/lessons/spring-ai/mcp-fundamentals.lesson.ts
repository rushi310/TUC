import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'mcp-fundamentals',
  title: 'MCP Fundamentals',
  level: 'intermediate',
  minutes: 14,
  summary: 'Understand the Model Context Protocol: hosts, clients and servers, the tools, resources and prompts a server offers, JSON-RPC messages such as initialize, tools/list and tools/call, the stdio and Streamable HTTP transports, and why a standard protocol beats one-off integrations.',

  definition: [
    'The Model Context Protocol (MCP) is an open standard for connecting AI applications to tools and data through a common interface.',
    'A host (such as an IDE, a desktop assistant or your Spring app) runs one MCP client per connected server; each server exposes capabilities.',
    'Servers offer three main primitives: tools (actions the model can call), resources (data the application can read) and prompts (reusable templates).',
  ],
  why: [
    'Without a standard, every assistant needs a custom integration for every tool: M × N work. MCP turns it into M + N.',
    'One MCP server, for example for your ticket system, works with any MCP-capable host.',
    'Tools are discovered at runtime, so servers can add capabilities without changing the client.',
  ],
  internals: [
    'Messages are JSON-RPC 2.0: requests with an id and method, responses with a result or error, and notifications without an id.',
    'A session starts with `initialize`, in which client and server agree on the protocol version and capabilities.',
    'Clients call `tools/list` to discover tools (name, description, input schema) and `tools/call` to run one.',
    'Transports: stdio for local servers started as a child process, and Streamable HTTP for remote servers (older servers use HTTP with SSE).',
    'Servers can notify clients that their tool list changed (`notifications/tools/list_changed`); clients can offer features such as sampling and roots to servers.',
  ],
  syntax: [
    {
      title: 'A tools/call exchange',
      level: 'beginner',
      language: 'jsonc',
      code: `{
  // request from client to server
  "request": { "jsonrpc": "2.0", "id": 3, "method": "tools/call",
    "params": { "name": "get_weather", "arguments": { "city": "Pune" } } },

  // response from server (same id)
  "response": { "jsonrpc": "2.0", "id": 3,
    "result": { "content": [{ "type": "text", "text": "Pune: 31C, clear" }], "isError": false } }
}`,
    },
  ],
  examples: [
    {
      title: 'A tool as listed by tools/list',
      level: 'beginner',
      language: 'json',
      filename: 'tools-list-result.json',
      code: `{
  "tools": [{
    "name": "get_weather",
    "description": "Current weather for a city",
    "inputSchema": {
      "type": "object",
      "properties": { "city": { "type": "string", "description": "City name" } },
      "required": ["city"]
    }
  }]
}`,
      steps: [
        'The client passes these definitions to the model as available tools.',
        'The schema has the same role as the JSON schema Spring AI generates for @Tool methods.',
      ],
    },
    {
      title: 'Configuring a host to start a stdio server',
      level: 'intermediate',
      language: 'json',
      filename: 'mcp-servers.json',
      code: `{
  "mcpServers": {
    "weather": {
      "command": "java",
      "args": ["-jar", "weather-mcp-server.jar"]
    }
  }
}`,
      steps: [
        'The host starts the server as a child process and talks over stdin and stdout.',
        'Many hosts use a file of this shape; Spring AI clients use equivalent properties.',
      ],
    },
    {
      title: 'Building JSON-RPC messages',
      level: 'advanced',
      language: 'java',
      filename: 'JsonRpc.java',
      runnable: true,
      code: `public class JsonRpc {
  static int nextId = 1;

  static String q(String s) { return '"' + s + '"'; }

  static String request(String method, String params) {
    return "{" + q("jsonrpc") + ":" + q("2.0") + "," + q("id") + ":" + (nextId++)
        + "," + q("method") + ":" + q(method) + "," + q("params") + ":" + params + "}";
  }

  public static void main(String[] args) {
    System.out.println(request("initialize", "{" + q("protocolVersion") + ":" + q("2025-06-18") + "}"));
    System.out.println(request("tools/list", "{}"));
    String call = "{" + q("name") + ":" + q("get_weather") + ","
        + q("arguments") + ":{" + q("city") + ":" + q("Pune") + "}}";
    System.out.println(request("tools/call", call));
  }
}`,
      output: `{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}
{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_weather","arguments":{"city":"Pune"}}}`,
      steps: [
        'Every session begins with initialize.',
        'Ids increase so each response can be matched to its request.',
        'Real code uses the MCP Java SDK or Spring AI, which build and parse these messages for you.',
      ],
    },
  ],
  lineByLine: [
    { code: '"method": "tools/call"', note: 'Asks the server to run a tool.' },
    { code: '"id": 3', note: 'Matches the response to the request.' },
    { code: '"isError": false', note: 'Tool failures are reported inside the result so the model can react.' },
    { code: '"command": "java"', note: 'A stdio server is a local process the host starts.' },
  ],
  realWorld: [
    'IDE assistants that use MCP servers for GitHub, databases and documentation.',
    'Company servers exposing internal ticket, CRM or HR systems to approved assistants.',
    'Desktop assistants connecting to local files through a filesystem server.',
  ],
  mistakes: [
    { mistake: 'Confusing MCP with a model API.', fix: 'MCP connects applications to tools and data; the model is called separately.' },
    { mistake: 'Writing logs to stdout in a stdio server.', fix: 'stdout carries protocol messages; log to stderr or a file.' },
    { mistake: 'Installing untrusted MCP servers.', fix: 'Treat servers like any dependency: review, pin versions and limit permissions.' },
  ],
  bestPractices: [
    'Use stdio for local, single-user servers and Streamable HTTP for shared remote servers.',
    'Describe tools precisely; the model chooses based on the description.',
    'Secure remote servers with authentication, such as OAuth.',
  ],
  interview: [
    { level: 'beginner', question: 'What problem does the Model Context Protocol solve?', answer: 'It standardises how AI applications connect to tools and data, so one server works with many hosts instead of building a custom integration for each pair.' },
    { level: 'beginner', question: 'What are the three main primitives an MCP server can offer?', answer: 'Tools that the model can call, resources that the application can read, and prompts that serve as reusable templates.' },
    { level: 'intermediate', question: 'What is the role of the initialize message in MCP?', answer: 'It starts the session: client and server agree on a protocol version and exchange their capabilities before any other request.' },
    { level: 'intermediate', question: 'Which transports does MCP define, and when is each used?', answer: 'stdio for local servers started as child processes, and Streamable HTTP for remote servers shared by many clients; older servers may use HTTP with SSE.' },
    { level: 'advanced', question: 'Which message format does MCP use, and how are responses matched to requests?', answer: 'JSON-RPC 2.0; each request has an id that the response repeats, while notifications have no id and expect no response.' },
    { level: 'scenario', question: 'Three teams each wrote a custom Jira integration for their assistants. How would MCP help?', answer: 'Build one Jira MCP server with well-described tools and let every MCP-capable assistant connect to it, removing duplicate integration code.' },
    { level: 'production', question: 'What security concerns come with connecting third-party MCP servers?', answer: 'They can run code and expose data, and their tool descriptions or results can carry prompt injection, so review them, pin versions, restrict permissions and require approval for risky tools.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read the protocol', task: 'Write the initialize, tools/list and tools/call messages for a weather server by hand.', expected: 'Valid JSON-RPC messages with matching ids.' },
    { level: 'intermediate', title: 'Try a server', task: 'Connect an MCP-capable host to a reference server and list its tools.', expected: 'The tool list appears in the host.' },
    { level: 'advanced', title: 'Threat model', task: 'Write a short threat model for adding a third-party MCP server to your assistant.', expected: 'Risks with a mitigation for each.' },
  ],
  quiz: [
    { question: 'Which method discovers a server’s tools?', options: ['tools/list', 'tools/find', 'initialize'], answer: 0, explanation: 'tools/list returns names, descriptions and schemas.' },
    { question: 'MCP messages use…', options: ['GraphQL', 'JSON-RPC 2.0', 'SOAP'], answer: 1, explanation: 'Requests, responses and notifications follow JSON-RPC.' },
    { question: 'Where must a stdio server not write logs?', options: ['stderr', 'A log file', 'stdout'], answer: 2, explanation: 'stdout carries the protocol messages.' },
  ],
  diagrams: [],
};
