import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'tokens-context-and-cost',
  title: 'Tokens, Context Windows and Cost',
  level: 'intermediate',
  minutes: 13,
  summary: 'Understand tokens as the unit of model input and output, how context windows limit what a model can see, how providers bill input and output tokens, and practical ways to estimate, measure and reduce cost and latency in Spring AI applications.',

  definition: [
    'A token is a piece of text produced by the model’s tokenizer: often a word, part of a word, a number fragment or a punctuation mark. In English one token is roughly four characters on average.',
    'The context window is the maximum number of tokens the model can handle in one request, counting the system prompt, history, documents, tool definitions and the generated answer.',
  ],
  why: [
    'Providers bill per token, usually with a higher price for output tokens than input tokens, so prompt size directly drives cost.',
    'Latency grows with output length, and everything you want the model to consider must fit in the context window.',
  ],
  internals: [
    'Each model family has its own tokenizer, so the same text can be a different number of tokens on different models.',
    'Code, non-English text and long numbers usually take more tokens per character than plain English prose.',
    'A response reports usage: prompt (input) tokens and completion (output) tokens. In Spring AI it is available as `chatResponse.getMetadata().getUsage()`.',
    'Many providers support prompt caching: a repeated prefix such as a long system prompt is billed at a reduced rate when it is sent again soon.',
    'A larger context does not guarantee better answers; relevant facts buried in a very long prompt can be missed, so retrieval of the most relevant parts still matters.',
  ],
  syntax: [
    {
      title: 'Reading token usage in Spring AI',
      level: 'beginner',
      language: 'java',
      code: `ChatResponse response = chatClient.prompt()
    .user("Summarise our refund policy in two sentences.")
    .call()
    .chatResponse();

Usage usage = response.getMetadata().getUsage();
log.info("input={} output={} total={}",
    usage.getPromptTokens(), usage.getCompletionTokens(), usage.getTotalTokens());`,
    },
  ],
  examples: [
    {
      title: 'Capping output length',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `spring:
  ai:
    openai:
      api-key: \${OPENAI_API_KEY}
      chat:
        options:
          model: gpt-4o-mini
          max-tokens: 400
          temperature: 0.2`,
      steps: [
        '`max-tokens` caps the generated answer, which bounds cost and latency.',
        'If the cap is too low the answer is cut off; check the finish reason for a length stop.',
        'The API key comes from an environment variable and is never committed.',
      ],
    },
    {
      title: 'Where the tokens of a RAG request go',
      level: 'intermediate',
      language: 'text',
      code: `system prompt and rules          600 tokens
tool definitions (4 tools)       900 tokens
conversation history (last 10) 2,400 tokens
retrieved documents (5 chunks) 3,000 tokens
user question                     60 tokens
------------------------------------------
input                          6,960 tokens
answer                           350 tokens`,
      steps: [
        'The user’s question is a tiny part of the input; history and documents dominate.',
        'Trimming history, retrieving fewer but better chunks and shortening tool descriptions cut cost the most.',
        'A stable system prompt and tool block at the start of the request are good candidates for prompt caching.',
      ],
    },
    {
      title: 'Estimating monthly cost',
      level: 'advanced',
      language: 'java',
      filename: 'CostEstimate.java',
      runnable: true,
      code: `public class CostEstimate {
  public static void main(String[] args) {
    // example prices in dollars per million tokens: check your provider's current price list
    double inputPrice = 2.50, outputPrice = 10.00;
    long requestsPerDay = 20_000;
    long inputTokens = 7_000, outputTokens = 350;

    double perRequest = inputTokens * inputPrice / 1_000_000 + outputTokens * outputPrice / 1_000_000;
    double perMonth = perRequest * requestsPerDay * 30;
    System.out.printf("per request: $%.4f%n", perRequest);
    System.out.printf("per month:   $%,.0f%n", perMonth);

    long trimmedInput = 3_500; // half the history and chunks
    double trimmed = (trimmedInput * inputPrice + outputTokens * outputPrice) / 1_000_000 * requestsPerDay * 30;
    System.out.printf("trimmed:     $%,.0f%n", trimmed);
  }
}`,
      output: `per request: $0.0210
per month:   $12,600
trimmed:     $7,350`,
      steps: [
        'Cost per request is input tokens times the input price plus output tokens times the output price.',
        'Multiplying by traffic shows the monthly bill.',
        'Halving the input tokens saves far more than shortening a 350-token answer would.',
      ],
    },
  ],
  lineByLine: [
    { code: 'response.getMetadata().getUsage()', note: 'Actual token counts reported by the provider for this call.' },
    { code: 'max-tokens: 400', note: 'Upper bound on generated tokens.' },
    { code: 'inputTokens * inputPrice / 1_000_000', note: 'Prices are quoted per million tokens.' },
  ],
  realWorld: [
    'Teams log token usage per feature and per customer to find expensive prompts and to bill usage.',
    'Long system prompts and tool definitions are cached by the provider to cut repeated cost.',
  ],
  mistakes: [
    { mistake: 'Sending the entire conversation history forever.', fix: 'Keep a window of recent messages or summarise older ones.' },
    { mistake: 'Estimating tokens as words.', fix: 'Measure with the provider’s usage data or tokenizer; code and other languages use more tokens.' },
    { mistake: 'Using the largest model for every request.', fix: 'Route simple tasks to a smaller, cheaper model and measure quality.' },
  ],
  bestPractices: [
    'Record input and output tokens for every call with a feature label.',
    'Set `max-tokens` deliberately and handle length-truncated answers.',
    'Put stable content (system prompt, tool definitions) first so prompt caching can apply.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a token in the context of LLMs?', answer: 'A unit of text produced by the model’s tokenizer, such as a word, part of a word or punctuation. Models read, generate and bill in tokens.' },
    { level: 'beginner', question: 'What counts toward the context window?', answer: 'Everything in the request plus the generated output: system prompt, history, retrieved documents, tool definitions, the user message and the answer.' },
    { level: 'intermediate', question: 'Why are output tokens often more expensive and slower than input tokens?', answer: 'Input tokens are processed in parallel, but output tokens are generated one at a time, each needing a full forward pass, so they cost more compute and time.' },
    { level: 'intermediate', question: 'How do you read token usage in Spring AI?', answer: 'Call `.call().chatResponse()` and read `getMetadata().getUsage()`, which gives prompt, completion and total tokens.' },
    { level: 'advanced', question: 'Why is a very large context window not a replacement for retrieval?', answer: 'Long prompts cost more, are slower, and models can overlook relevant details in large amounts of text. Retrieving the most relevant chunks keeps prompts focused and cheaper.' },
    { level: 'scenario', question: 'Your AI feature’s bill tripled after a release but traffic is flat. What do you check?', answer: 'Token usage per request: a larger system prompt, more retrieved chunks, unbounded history, extra tools, a bigger model, or a retry loop. Compare logged usage before and after the release.' },
    { level: 'production', question: 'How would you put a cost guardrail on a public AI endpoint?', answer: 'Limit input size, cap `max-tokens`, rate-limit per user, track spend per tenant with budgets and alerts, and fall back to a smaller model or refuse when a budget is exhausted.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Measure usage', task: 'Log prompt and completion tokens for three different prompts.', expected: 'A table of token counts and their cost at current prices.' },
    { level: 'intermediate', title: 'Trim a prompt', task: 'Reduce a RAG prompt’s tokens by 40% without hurting answer quality on 10 test questions.', expected: 'Before and after token counts and quality scores.' },
    { level: 'advanced', title: 'Budget guard', task: 'Build a per-user daily token budget enforced before calling the model.', expected: 'Requests beyond the budget get a clear error and the spend is recorded.' },
  ],
  quiz: [
    { question: 'Roughly how many characters is one English token on average?', options: ['1', '4', '20'], answer: 1, explanation: 'About four characters of English text per token is a common rule of thumb.' },
    { question: 'Which usually costs more per token?', options: ['Input', 'Output', 'They are always equal'], answer: 1, explanation: 'Generated output is typically priced higher.' },
    { question: 'What is the biggest token cost in a typical RAG request?', options: ['The user question', 'History and retrieved documents', 'The model name'], answer: 1, explanation: 'Context such as documents and history dominates input size.' },
  ],
  diagrams: [],
};
