import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'agents-vs-workflows',
  title: 'Agents vs Workflows',
  level: 'intermediate',
  minutes: 14,
  summary: 'Tell workflows (code decides the steps) from agents (the model decides the steps), learn the common workflow patterns — chaining, routing, parallelisation, orchestrator-workers, evaluator-optimiser — and choose the simplest design that solves the problem.',

  definition: [
    'A workflow is a fixed path written in code: the model fills in steps, but your code decides the order.',
    'An agent is a loop in which the model chooses the next action, usually a tool call, until it decides the goal is reached.',
    'Both use the same building blocks: prompts, tools, memory and retrieval.',
  ],
  why: [
    'Workflows are predictable, cheaper and easier to test; agents handle open-ended tasks that cannot be scripted.',
    'Choosing an agent when a workflow suffices adds cost, latency and failure modes.',
    'Most production systems are workflows with a few model-driven steps.',
  ],
  internals: [
    'Prompt chaining: the output of one call is the input of the next, with checks between steps.',
    'Routing: a classifier sends each input to a specialised prompt, model or handler.',
    'Parallelisation: independent sub-tasks run at the same time and the results are combined.',
    'Orchestrator-workers: one model splits a task and delegates parts; evaluator-optimiser: one model drafts and another critiques until a bar is met.',
    'An agent adds autonomy: the number and order of steps is not known in advance.',
  ],
  syntax: [
    {
      title: 'Prompt chaining in Spring AI',
      level: 'beginner',
      language: 'java',
      code: `String outline = chatClient.prompt()
    .user("Outline a blog post about " + topic)
    .call().content();

String draft = chatClient.prompt()
    .user("Write the post from this outline:\\n" + outline)
    .call().content();`,
    },
  ],
  examples: [
    {
      title: 'Routing with structured output',
      level: 'beginner',
      language: 'java',
      filename: 'TicketRouter.java',
      code: `enum Route { BILLING, TECHNICAL, GENERAL }
record Classification(Route route, String reason) {}

Classification c = chatClient.prompt()
    .system("Classify the support ticket.")
    .user(ticket)
    .call()
    .entity(Classification.class);

return switch (c.route()) {
  case BILLING -> billingService.handle(ticket);
  case TECHNICAL -> techService.handle(ticket);
  case GENERAL -> faqService.answer(ticket);
};`,
      steps: [
        'The model only classifies; code decides what happens next.',
        'Structured output makes the route type-safe.',
      ],
    },
    {
      title: 'Evaluator-optimiser loop',
      level: 'intermediate',
      language: 'java',
      filename: 'RefineLoop.java',
      code: `record Review(boolean approved, String feedback) {}

String draft = writer.prompt().user(task).call().content();
for (int round = 0; round < 3; round++) {
  Review review = reviewer.prompt()
      .user("Task: " + task + "\\nDraft:\\n" + draft)
      .call().entity(Review.class);
  if (review.approved()) break;
  draft = writer.prompt()
      .user("Improve the draft using this feedback:\\n" + review.feedback() + "\\n\\n" + draft)
      .call().content();
}`,
      steps: [
        'A reviewer model checks the draft against the task.',
        'The loop is bounded to three rounds to control cost.',
      ],
    },
    {
      title: 'A deterministic router',
      level: 'advanced',
      language: 'java',
      filename: 'Router.java',
      runnable: true,
      code: `import java.util.*;

public class Router {
  static String classify(String ticket) {
    String t = ticket.toLowerCase();
    if (t.contains("refund") || t.contains("charge")) return "billing";
    if (t.contains("error") || t.contains("crash")) return "technical";
    return "general";
  }

  public static void main(String[] args) {
    List<String> tickets = List.of(
        "I was charged twice",
        "App crash on login",
        "Do you ship to Nepal?",
        "Refund for order 77");
    Map<String, Integer> counts = new TreeMap<>();
    for (String ticket : tickets) {
      String route = classify(ticket);
      counts.merge(route, 1, Integer::sum);
      System.out.println(route + " <- " + ticket);
    }
    System.out.println(counts);
  }
}`,
      output: `billing <- I was charged twice
technical <- App crash on login
general <- Do you ship to Nepal?
billing <- Refund for order 77
{billing=2, general=1, technical=1}`,
      steps: [
        'Simple rules handle the obvious cases with no model call at all.',
        'In production, a model classifies only what the rules cannot.',
        'Counting routes gives the data to decide where specialised handling pays off.',
      ],
    },
  ],
  lineByLine: [
    { code: '.entity(Classification.class)', note: 'Turns the model’s answer into a typed route.' },
    { code: 'switch (c.route())', note: 'Code, not the model, decides the next step: a workflow.' },
    { code: 'for (int round = 0; round < 3; round++)', note: 'Every loop involving a model needs a bound.' },
  ],
  realWorld: [
    'Ticket triage that routes to billing, technical or FAQ handlers.',
    'Content pipelines: outline, draft, review, publish.',
    'Coding agents that explore a repository with tools until tests pass.',
  ],
  mistakes: [
    { mistake: 'Building an autonomous agent for a fixed three-step process.', fix: 'Write a workflow; add autonomy only where steps cannot be known in advance.' },
    { mistake: 'Chaining calls without checking intermediate output.', fix: 'Validate each step and stop early on bad output.' },
    { mistake: 'Unbounded refine loops.', fix: 'Limit rounds and tokens.' },
  ],
  bestPractices: [
    'Start with a single call, then a workflow, and use an agent only when needed.',
    'Measure quality, cost and latency before adding complexity.',
    'Use structured output at decision points.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the main difference between an AI workflow and an AI agent?', answer: 'In a workflow, code decides the sequence of steps; in an agent, the model decides the next step in a loop until it judges the goal is met.' },
    { level: 'beginner', question: 'What is prompt chaining?', answer: 'Splitting a task into steps where each model call uses the previous output, often with validation in between.' },
    { level: 'intermediate', question: 'When is routing a good workflow pattern?', answer: 'When inputs fall into distinct categories that are handled better by specialised prompts, models or code paths.' },
    { level: 'intermediate', question: 'What is the evaluator-optimiser pattern?', answer: 'One model produces a draft and another evaluates it against criteria, feeding back until it is approved or a round limit is reached.' },
    { level: 'advanced', question: 'What do you give up when you replace a workflow with an agent?', answer: 'Predictability, easy testing and stable cost and latency; in return you gain flexibility for tasks whose steps are not known in advance.' },
    { level: 'scenario', question: 'A product manager wants "an agent" to summarise each new support ticket and tag it. How do you design it?', answer: 'As a workflow: one structured-output call for summary and tags, validated in code. No agent loop is needed because the steps are fixed.' },
    { level: 'production', question: 'How do you decide, with data, whether to add more autonomy?', answer: 'Build an evaluation set, measure the simpler design, and add agent steps only if they improve quality enough to justify the extra cost, latency and risk.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Chain', task: 'Build an outline-then-draft chain.', expected: 'The draft follows the outline.' },
    { level: 'intermediate', title: 'Router', task: 'Route tickets with structured output into three handlers.', expected: 'Each ticket reaches the right handler.' },
    { level: 'advanced', title: 'Refine loop', task: 'Add a reviewer that approves or returns feedback, with a three-round limit.', expected: 'Drafts improve and the loop always ends.' },
  ],
  quiz: [
    { question: 'Who decides the next step in a workflow?', options: ['The model', 'Your code', 'The user'], answer: 1, explanation: 'Workflows follow paths defined in code.' },
    { question: 'Which pattern sends inputs to specialised handlers?', options: ['Routing', 'Chaining', 'Memory'], answer: 0, explanation: 'Routing classifies and dispatches.' },
    { question: 'What should you try first?', options: ['A multi-agent system', 'The simplest design that works', 'Fine-tuning'], answer: 1, explanation: 'Add complexity only when it measurably helps.' },
  ],
  diagrams: [],
};
