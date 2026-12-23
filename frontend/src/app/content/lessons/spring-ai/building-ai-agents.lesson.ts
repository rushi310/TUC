import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'building-ai-agents',
  title: 'Building AI Agents',
  level: 'advanced',
  minutes: 17,
  summary: 'Build an agent with Spring AI: a goal-focused system prompt, a small set of tools, memory for the conversation, and hard limits on steps, tokens and time so the loop of plan, act and observe always ends safely.',

  definition: [
    'An agent is a model in a loop: it reads the goal and history, chooses an action (usually a tool call), observes the result, and repeats until it answers.',
    'The parts are a system prompt that defines the role and rules, tools for acting, memory for context, and stop conditions.',
    'In Spring AI, a ChatClient with tools already runs this loop; you add the goal, limits and observability.',
  ],
  why: [
    'Some tasks need a variable number of steps, such as researching a question or fixing a failing build.',
    'Agents can recover from surprises by choosing a different tool after an error.',
    'Clear limits turn an open-ended loop into a dependable service.',
  ],
  internals: [
    'Each iteration sends the full context: system prompt, history, tool definitions and previous tool results, so cost grows with every step.',
    'The model stops calling tools when it believes it can answer; your code must also stop it when limits are hit.',
    'Tool results should be short and structured so the context does not fill with noise.',
    'Memory advisors keep the conversation across user turns; the tool loop itself is held within one request.',
    'Planning can be implicit (the model decides step by step) or explicit (ask for a plan first, then execute it).',
  ],
  syntax: [
    {
      title: 'An agent client',
      level: 'beginner',
      language: 'java',
      code: `ChatClient agent = builder
    .defaultSystem("""
        You are a research assistant for our engineering wiki.
        Use the tools to find facts. Cite page titles. If you cannot find
        an answer in five searches, say so instead of guessing.
        """)
    .defaultTools(wikiTools)
    .defaultAdvisors(MessageChatMemoryAdvisor.builder(memory).build())
    .build();`,
    },
  ],
  examples: [
    {
      title: 'Research tools for the agent',
      level: 'beginner',
      language: 'java',
      filename: 'WikiTools.java',
      code: `@Component
class WikiTools {
  @Tool(description = "Search wiki pages; returns up to 5 titles with one-line snippets")
  List<Hit> searchWiki(@ToolParam(description = "Search keywords") String query) {
    return wiki.search(query, 5);
  }

  @Tool(description = "Read a wiki page by exact title; returns at most 2000 characters")
  String readPage(@ToolParam(description = "Exact page title from searchWiki") String title) {
    String page = wiki.read(title);
    return page.substring(0, Math.min(2000, page.length()));
  }
}`,
      steps: [
        'Search returns small results so the agent can decide what to read.',
        'Reading is capped so one page cannot fill the context.',
      ],
    },
    {
      title: 'Enforcing a step limit with a tool wrapper',
      level: 'intermediate',
      language: 'java',
      filename: 'StepLimitTools.java',
      code: `class CountingToolCallback implements ToolCallback {
  private final ToolCallback delegate;
  private final AtomicInteger calls;
  private final int max;

  CountingToolCallback(ToolCallback delegate, AtomicInteger calls, int max) {
    this.delegate = delegate; this.calls = calls; this.max = max;
  }

  @Override public ToolDefinition getToolDefinition() { return delegate.getToolDefinition(); }

  @Override public String call(String input) {
    if (calls.incrementAndGet() > max) {
      return "Step limit reached. Answer with what you have found so far.";
    }
    return delegate.call(input);
  }
}`,
      steps: [
        'Every tool is wrapped so all calls share one counter per request.',
        'Past the limit the agent is told to answer instead of continuing.',
      ],
    },
    {
      title: 'Step and token budgets',
      level: 'advanced',
      language: 'java',
      filename: 'BudgetedAgent.java',
      runnable: true,
      code: `import java.util.*;

public class BudgetedAgent {
  record Step(String action, int tokens) {}

  public static void main(String[] args) {
    List<Step> plan = List.of(
        new Step("search_docs", 1200),
        new Step("read_page", 3000),
        new Step("read_page", 2800),
        new Step("search_docs", 1100),
        new Step("answer", 900));
    int budget = 8000, used = 0, steps = 0, maxSteps = 6;
    for (Step step : plan) {
      if (steps == maxSteps || used + step.tokens() > budget) {
        System.out.println("stop before " + step.action() + ": budget " + used + "/" + budget);
        return;
      }
      used += step.tokens();
      steps++;
      System.out.println(steps + ". " + step.action() + " (" + used + " tokens)");
    }
    System.out.println("done in " + steps + " steps");
  }
}`,
      output: `1. search_docs (1200 tokens)
2. read_page (4200 tokens)
3. read_page (7000 tokens)
stop before search_docs: budget 7000/8000`,
      steps: [
        'Each step adds its token cost to a running total.',
        'The fourth step would exceed the budget, so the loop stops before it runs.',
        'A real agent would then ask the model for its best answer with the facts gathered so far.',
      ],
    },
  ],
  lineByLine: [
    { code: '.defaultSystem("""...""")', note: 'Role, rules and a stop condition in plain language.' },
    { code: '.defaultTools(wikiTools)', note: 'The actions the agent may take, and nothing else.' },
    { code: 'calls.incrementAndGet() > max', note: 'A hard limit in code, not only in the prompt.' },
    { code: 'used + step.tokens() > budget', note: 'Checks the budget before spending it.' },
  ],
  realWorld: [
    'Research assistants that search internal docs and cite sources.',
    'On-call helpers that query logs and metrics to suggest a cause.',
    'Coding agents that edit files and run tests until they pass.',
  ],
  mistakes: [
    { mistake: 'Relying only on the prompt to stop the agent.', fix: 'Add limits in code: steps, tokens and wall-clock time.' },
    { mistake: 'Tools that return huge payloads.', fix: 'Truncate, paginate and summarise tool output.' },
    { mistake: 'Giving the agent write tools by default.', fix: 'Start read-only; add write tools with approval steps.' },
    { mistake: 'No record of what the agent did.', fix: 'Log every step with tool, arguments, result size and tokens.' },
  ],
  bestPractices: [
    'Write the system prompt as a job description: goal, tools, rules, when to stop.',
    'Keep the tool set small and tool names distinct.',
    'Test with an evaluation set of real tasks and track success rate and cost.',
    'Return partial answers gracefully when limits are reached.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the four main parts of an AI agent?', answer: 'A model with a goal-defining system prompt, tools to act, memory for context, and stop conditions that end the loop.' },
    { level: 'beginner', question: 'Why must an agent loop have a step limit?', answer: 'The model may keep calling tools without converging, which costs money and time; a limit guarantees the loop ends.' },
    { level: 'intermediate', question: 'Why does the cost of each agent step grow as the task goes on?', answer: 'Every iteration resends the system prompt, history, tool definitions and all earlier tool results, so input tokens accumulate.' },
    { level: 'intermediate', question: 'How should agent tools shape their output?', answer: 'Short, structured and relevant, with truncation or pagination, so the context stays focused and cheap.' },
    { level: 'advanced', question: 'What is the difference between implicit and explicit planning in an agent?', answer: 'Implicit planning lets the model decide one step at a time; explicit planning asks for a plan first and then executes or revises it, which is easier to review and constrain.' },
    { level: 'scenario', question: 'Your research agent sometimes loops for 40 steps on hard questions. What do you change?', answer: 'Add a hard step and token budget in code, tell the agent to answer with partial findings when the budget is reached, improve tool descriptions and search quality, and measure the change on an evaluation set.' },
    { level: 'production', question: 'What do you monitor for an agent in production?', answer: 'Task success rate, steps per task, tokens and cost per task, latency, tool error rates, limit hits and samples of full traces for review.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read-only agent', task: 'Build an agent with search and read tools over a small document set.', expected: 'It answers with cited titles.' },
    { level: 'intermediate', title: 'Limits', task: 'Add a step limit and a token budget per request.', expected: 'Hard questions end with a partial answer instead of running on.' },
    { level: 'advanced', title: 'Evaluate', task: 'Create 20 tasks and measure success rate, steps and cost.', expected: 'A table comparing two prompt versions.' },
  ],
  quiz: [
    { question: 'What reliably stops an agent loop?', options: ['A polite prompt', 'Limits enforced in code', 'A larger model'], answer: 1, explanation: 'Prompts guide; code guarantees.' },
    { question: 'Why truncate tool results?', options: ['To save context and cost', 'Because JSON is slow', 'It is required by Java'], answer: 0, explanation: 'Every result is resent on later steps.' },
    { question: 'Which tools should a new agent get first?', options: ['Delete and update tools', 'Read-only tools', 'Every tool available'], answer: 1, explanation: 'Add risky tools later with approval.' },
  ],
  diagrams: [],
};
