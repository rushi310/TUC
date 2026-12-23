import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'multi-agent-systems',
  title: 'Multi-Agent Systems',
  level: 'advanced',
  minutes: 16,
  summary: 'Split work across several specialised agents: an orchestrator that delegates, workers with their own prompts and tools, parallel execution with virtual threads, clean hand-offs through structured messages, and the cost and coordination trade-offs to weigh first.',

  definition: [
    'A multi-agent system uses several model-driven components, each with its own role, prompt and tools, that cooperate on a task.',
    'The most common shape is orchestrator-workers: one agent plans and delegates, specialised workers do the parts, and the orchestrator combines the results.',
    'Other shapes include pipelines (agent A hands to agent B) and peer review (one agent critiques another).',
  ],
  why: [
    'Specialised prompts and smaller tool sets per agent improve focus and tool choice.',
    'Independent sub-tasks can run in parallel, cutting wall-clock time.',
    'Each worker’s context stays small because it only sees its part of the task.',
  ],
  internals: [
    'Agents communicate through messages you design; structured records are safer than free text between agents.',
    'Each worker call is a full model request, so total tokens are roughly the sum of all agents’ contexts.',
    'In Spring AI each agent can be a separate ChatClient bean with its own system prompt, tools and advisors.',
    'Parallel workers fit Java virtual threads well because model calls are I/O-bound.',
    'Failures must be handled per worker so one failure does not lose all the other results.',
  ],
  syntax: [
    {
      title: 'One ChatClient per role',
      level: 'beginner',
      language: 'java',
      code: `@Bean ChatClient researcher(ChatClient.Builder b, SearchTools tools) {
  return b.defaultSystem("You find facts and cite sources.").defaultTools(tools).build();
}

@Bean ChatClient writer(ChatClient.Builder b) {
  return b.defaultSystem("You write clear summaries from given facts only.").build();
}`,
    },
  ],
  examples: [
    {
      title: 'Orchestrator producing a typed plan',
      level: 'beginner',
      language: 'java',
      filename: 'Planner.java',
      code: `record SubTask(String worker, String instruction) {}
record Plan(List<SubTask> tasks) {}

Plan plan = orchestrator.prompt()
    .system("Split the request into sub-tasks for: researcher, analyst, writer.")
    .user(request)
    .call()
    .entity(Plan.class);`,
      steps: [
        'The orchestrator returns a structured plan instead of prose.',
        'Code validates that each worker name exists before dispatching.',
      ],
    },
    {
      title: 'Running workers in parallel',
      level: 'intermediate',
      language: 'java',
      filename: 'Dispatcher.java',
      code: `Map<String, ChatClient> workers = Map.of("researcher", researcher, "analyst", analyst);

try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
  List<Future<String>> futures = plan.tasks().stream()
      .filter(t -> workers.containsKey(t.worker()))
      .map(t -> pool.submit(() -> workers.get(t.worker())
          .prompt().user(t.instruction()).call().content()))
      .toList();

  List<String> results = new ArrayList<>();
  for (Future<String> f : futures) {
    try { results.add(f.get(60, TimeUnit.SECONDS)); }
    catch (Exception e) { results.add("worker failed: " + e.getMessage()); }
  }
  return writer.prompt().user("Combine these findings:\\n" + String.join("\\n", results)).call().content();
}`,
      steps: [
        'Unknown worker names from the plan are ignored rather than trusted.',
        'Each worker has its own timeout and failure message.',
        'The writer combines partial results even if one worker failed.',
      ],
    },
    {
      title: 'Fan-out and merge',
      level: 'advanced',
      language: 'java',
      filename: 'Orchestrator.java',
      runnable: true,
      code: `import java.util.*;
import java.util.concurrent.*;

public class Orchestrator {
  static String worker(String role, String task) {
    return switch (role) {
      case "researcher" -> "found 3 sources on " + task;
      case "analyst" -> "risk score 0.2 for " + task;
      default -> "summary ready for " + task;
    };
  }

  public static void main(String[] args) throws Exception {
    String task = "vendor X";
    List<String> roles = List.of("researcher", "analyst", "writer");
    try (ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor()) {
      List<Future<String>> results = new ArrayList<>();
      for (String role : roles) results.add(pool.submit(() -> worker(role, task)));
      for (int i = 0; i < roles.size(); i++) {
        System.out.println(roles.get(i) + ": " + results.get(i).get());
      }
    }
    System.out.println("orchestrator merged " + roles.size() + " results");
  }
}`,
      output: `researcher: found 3 sources on vendor X
analyst: risk score 0.2 for vendor X
writer: summary ready for vendor X
orchestrator merged 3 results`,
      steps: [
        'Workers run concurrently on virtual threads.',
        'Results are read in plan order, so the output is stable whichever worker finishes first.',
        'In a real system each worker would be a ChatClient call.',
      ],
    },
  ],
  lineByLine: [
    { code: '.entity(Plan.class)', note: 'A typed plan is the contract between orchestrator and code.' },
    { code: 'Executors.newVirtualThreadPerTaskExecutor()', note: 'Cheap threads for many concurrent model calls.' },
    { code: 'f.get(60, TimeUnit.SECONDS)', note: 'A per-worker timeout keeps one slow agent from blocking all.' },
  ],
  realWorld: [
    'Due-diligence assistants with research, risk and summary agents.',
    'Deep research tools that search many sources in parallel.',
    'Code review bots with separate security, performance and style reviewers.',
  ],
  mistakes: [
    { mistake: 'Using several agents where one prompt would do.', fix: 'Prove that a single agent or a workflow falls short first.' },
    { mistake: 'Passing free text between agents and parsing it.', fix: 'Use structured output records as messages.' },
    { mistake: 'Letting the orchestrator invent worker names that code executes blindly.', fix: 'Validate plans against a fixed list of workers.' },
    { mistake: 'Ignoring total cost.', fix: 'Track tokens per agent and per task.' },
  ],
  bestPractices: [
    'Give each agent one clear responsibility and a minimal tool set.',
    'Run independent workers in parallel with timeouts.',
    'Trace the whole task with one trace id across all agents.',
    'Evaluate end results, not only individual agents.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the orchestrator-workers pattern?', answer: 'One agent breaks a task into parts and delegates them to specialised worker agents, then combines their results.' },
    { level: 'beginner', question: 'Why might several specialised agents beat one general agent?', answer: 'Each has a focused prompt, fewer tools and a smaller context, which improves accuracy, and independent parts can run in parallel.' },
    { level: 'intermediate', question: 'How should agents pass information to each other?', answer: 'Through structured messages, such as typed records from structured output, validated by code between steps.' },
    { level: 'intermediate', question: 'Why do Java virtual threads suit parallel agent workers?', answer: 'Model calls are I/O-bound waits, and virtual threads make it cheap to run many blocking calls at once without a large thread pool.' },
    { level: 'advanced', question: 'What are the main costs of a multi-agent design?', answer: 'More tokens because each agent has its own context, more latency for sequential hand-offs, harder debugging and new failure modes in coordination.' },
    { level: 'scenario', question: 'One of five research workers times out. What should the system do?', answer: 'Record the failure, continue with the other four results, tell the combining agent which part is missing, and surface a partial-result flag to the user.' },
    { level: 'production', question: 'How do you debug a wrong answer from a multi-agent system?', answer: 'Use a single trace across all agents with each prompt, tool call, output and token count, then find the first step whose output was wrong.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Two roles', task: 'Create researcher and writer ChatClients and chain them.', expected: 'The writer uses only the researcher’s facts.' },
    { level: 'intermediate', title: 'Parallel workers', task: 'Run three workers in parallel with timeouts.', expected: 'A slow worker does not block the others.' },
    { level: 'advanced', title: 'Compare designs', task: 'Compare a single agent with an orchestrator-workers design on 15 tasks.', expected: 'A report on quality, cost and latency.' },
  ],
  quiz: [
    { question: 'What does an orchestrator do?', options: ['Splits and delegates work', 'Stores vectors', 'Renders the UI'], answer: 0, explanation: 'It plans, delegates and combines.' },
    { question: 'Messages between agents should be…', options: ['Free text', 'Structured and validated', 'Hidden'], answer: 1, explanation: 'Structure makes hand-offs reliable.' },
    { question: 'A main drawback of multi-agent systems is…', options: ['Lower token usage', 'Higher cost and complexity', 'No parallelism'], answer: 1, explanation: 'Each agent adds its own context and coordination.' },
  ],
  diagrams: [],
};
