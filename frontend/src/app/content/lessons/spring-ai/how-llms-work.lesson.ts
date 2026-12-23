import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'how-llms-work',
  title: 'How Large Language Models Work',
  level: 'intermediate',
  minutes: 14,
  summary: 'What a large language model actually does: predicting the next token from a probability distribution, the transformer and attention at a conceptual level, pre-training versus instruction tuning, sampling, and why models hallucinate and have a knowledge cut-off.',

  definition: [
    'A large language model (LLM) is a neural network trained on very large amounts of text to predict the next token given the tokens before it.',
    'Generating an answer means repeating that prediction: pick a token, append it to the input, and predict again until a stop condition is reached.',
  ],
  why: [
    'Knowing that an LLM predicts likely text, rather than looking facts up, explains its strengths (fluent language, reasoning patterns, code) and its weaknesses (confident mistakes).',
    'It also explains the design of AI applications: we give the model the facts it needs in the prompt (RAG), tools to act, and checks on its output.',
  ],
  internals: [
    'Text is split into tokens, each mapped to an embedding vector. The transformer processes all tokens of the input in parallel.',
    'Self-attention lets every token weigh every earlier token, so the model can connect a pronoun to its noun or a function call to its definition many lines earlier.',
    'The final layer produces a score (logit) for every token in the vocabulary; softmax turns the scores into probabilities.',
    'Pre-training on public and licensed text teaches language and knowledge. Instruction tuning and reinforcement learning from feedback teach the model to follow instructions and be helpful and safe.',
    'Knowledge is frozen at the training cut-off. The model does not know about later events, your private data or the current time unless you provide them.',
  ],
  syntax: [
    {
      title: 'The generation loop in pseudo-code',
      level: 'beginner',
      language: 'text',
      code: `tokens = tokenize(prompt)
repeat:
  probabilities = model(tokens)        # one distribution over the vocabulary
  next = sample(probabilities, temperature)
  if next == END or tokens.length == max: stop
  tokens.append(next)
return detokenize(generated part)`,
    },
  ],
  examples: [
    {
      title: 'One prediction step',
      level: 'beginner',
      language: 'text',
      code: `Input:  "The capital of France is"
Model's top next tokens:
  " Paris"   0.92
  " a"       0.03
  " the"     0.02
  " located" 0.01`,
      steps: [
        'The model does not retrieve “Paris” from a database; it predicts that “ Paris” is very likely to follow.',
        'For well-known facts the prediction is almost certain. For rare facts several tokens can look plausible, which is where hallucinations start.',
      ],
    },
    {
      title: 'Why the same prompt gives different answers',
      level: 'intermediate',
      language: 'text',
      code: `temperature 0.0 -> always the most likely token -> nearly identical answers
temperature 0.7 -> sample from a softened distribution -> varied wording
temperature 1.2 -> flatter distribution -> creative but more errors`,
      steps: [
        'Temperature divides the logits before softmax: lower values sharpen the distribution, higher values flatten it.',
        'Even at temperature 0 results can vary slightly between runs because of hardware and batching effects.',
      ],
    },
    {
      title: 'Softmax and temperature in plain Java',
      level: 'advanced',
      language: 'java',
      filename: 'Softmax.java',
      runnable: true,
      code: `public class Softmax {
  static double[] softmax(double[] logits, double temperature) {
    double[] p = new double[logits.length];
    double sum = 0;
    for (int i = 0; i < logits.length; i++) {
      p[i] = Math.exp(logits[i] / temperature);
      sum += p[i];
    }
    for (int i = 0; i < p.length; i++) p[i] /= sum;
    return p;
  }

  public static void main(String[] args) {
    String[] tokens = {"Paris", "Lyon", "Rome"};
    double[] logits = {4.0, 2.0, 1.0};
    for (double t : new double[] {0.5, 1.0, 2.0}) {
      double[] p = softmax(logits, t);
      StringBuilder line = new StringBuilder("T=" + t + ":");
      for (int i = 0; i < tokens.length; i++)
        line.append(String.format(" %s %.2f", tokens[i], p[i]));
      System.out.println(line);
    }
  }
}`,
      output: `T=0.5: Paris 0.98 Lyon 0.02 Rome 0.00
T=1.0: Paris 0.84 Lyon 0.11 Rome 0.04
T=2.0: Paris 0.63 Lyon 0.23 Rome 0.14`,
      steps: [
        'The logits are the model’s raw scores for three candidate tokens.',
        'At low temperature almost all probability goes to the top token.',
        'At higher temperature the alternatives become more likely, which adds variety and risk.',
      ],
    },
  ],
  lineByLine: [
    { code: 'p[i] = Math.exp(logits[i] / temperature);', note: 'Temperature scales the scores before they become probabilities.' },
    { code: 'p[i] /= sum;', note: 'Normalising makes the probabilities add up to 1.' },
    { code: 'next = sample(probabilities, temperature)', note: 'Generation is repeated sampling, one token at a time.' },
  ],
  realWorld: [
    'Chat assistants, code completion and summarisation all use the same next-token loop.',
    'Enterprise assistants combine the model with retrieved documents because the model alone does not know company data.',
  ],
  mistakes: [
    { mistake: 'Treating the model as a database of facts.', fix: 'Provide the relevant facts in the prompt (RAG) and ask the model to answer only from them.' },
    { mistake: 'Assuming the model knows the current date or recent events.', fix: 'Pass the date and fresh data in the prompt or through tools.' },
    { mistake: 'Expecting identical output every time.', fix: 'Use low temperature and structured output where repeatability matters, and test with several runs.' },
  ],
  bestPractices: [
    'Design the application around what the model is good at: language, reasoning over given context, and transformation.',
    'Validate model output before acting on it.',
    'Keep the knowledge cut-off in mind when choosing what to put in the prompt.',
  ],
  interview: [
    { level: 'beginner', question: 'What does a large language model predict?', answer: 'The next token given all previous tokens. An answer is produced by repeating that prediction and appending each chosen token.' },
    { level: 'beginner', question: 'What is a knowledge cut-off?', answer: 'The date after which no training data was included. The model does not know about later events unless they are given to it in the prompt or through tools.' },
    { level: 'intermediate', question: 'What does self-attention do in a transformer?', answer: 'It lets each token weigh the relevance of other tokens in the context when building its representation, so the model can use information from far earlier in the text.' },
    { level: 'intermediate', question: 'What is the difference between pre-training and instruction tuning?', answer: 'Pre-training learns language and knowledge by predicting text at scale. Instruction tuning and feedback training then teach the model to follow instructions, hold conversations and behave safely.' },
    { level: 'advanced', question: 'Why do LLMs hallucinate?', answer: 'They generate statistically plausible text. When the right answer is not strongly represented in training or the context, a fluent but wrong continuation can still have high probability.' },
    { level: 'scenario', question: 'A product manager wants the chatbot to answer questions about this week’s price changes. What do you tell them?', answer: 'The model does not know them from training. We must retrieve the current prices from our systems and put them in the prompt, or give the model a tool to look them up.' },
    { level: 'production', question: 'Your support assistant sometimes invents policy details. What changes do you make?', answer: 'Ground answers in retrieved policy documents, instruct it to say when information is missing, lower temperature, cite sources, and evaluate answers against a test set before release.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Next-token intuition', task: 'Write five prompts and predict the most likely next word, then compare with a real model at temperature 0.', expected: 'You see where predictions are certain and where they are ambiguous.' },
    { level: 'intermediate', title: 'Temperature experiment', task: 'Ask the same question 5 times at temperature 0, 0.7 and 1.2 and compare.', expected: 'A short note on variation and accuracy per temperature.' },
    { level: 'advanced', title: 'Hallucination probe', task: 'Ask about an obscure invented library, then repeat with its real documentation in the prompt.', expected: 'The grounded answer is accurate; the ungrounded one may be invented.' },
  ],
  quiz: [
    { question: 'What is an LLM trained to do?', options: ['Search the web', 'Predict the next token', 'Run SQL queries'], answer: 1, explanation: 'Everything it generates comes from repeated next-token prediction.' },
    { question: 'Lowering temperature makes output…', options: ['More random', 'More deterministic', 'Longer'], answer: 1, explanation: 'Lower temperature concentrates probability on the most likely tokens.' },
    { question: 'How does a model learn about your private documents at runtime?', options: ['It already knows them', 'You include them in the prompt', 'It reads your disk'], answer: 1, explanation: 'Private and recent data must be supplied as context, for example through RAG.' },
  ],
  diagrams: [],
};
