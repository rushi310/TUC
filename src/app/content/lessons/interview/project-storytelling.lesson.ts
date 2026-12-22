import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'project-storytelling',
  title: 'Project Storytelling',
  level: 'beginner',
  minutes: 60,
  summary: 'Project storytelling guide for interviews: presenting a project in sixty seconds, answering "tell me about your project" with the STAR structure, explaining architecture and your own contribution, discussing challenges, trade-offs and failures, and handling deep follow-up questions honestly.',

  definition: [
    'This lesson teaches how to talk about the projects on your resume so interviewers see what you built, why you made each decision and what you learned, using structures that keep answers short, specific and believable.',
  ],
  why: [
    'Most interviews begin with your projects, and the follow-up questions are chosen from what you say; a clear, honest story steers the interview towards topics you know well, while a vague one invites questions you cannot answer.',
  ],
  internals: [
    'Structure: a sixty-second pitch covers the problem, users, stack, your role and one measurable result; STAR (Situation, Task, Action, Result) structures stories about specific challenges, with most of the time spent on your actions.',
    'Content: name concrete decisions and their reasons, numbers such as response times or users, what you would change now and what you personally did versus the team; interviewers test claims by asking how something works internally.',
    'Honesty: only claim what you can explain and defend; saying "I did not implement that part, but I understand it works like this" earns more trust than a confident answer that falls apart under one follow-up question.',
  ],
  syntax: [
    {
      title: 'Preparation sheet for each project',
      level: 'beginner',
      language: 'text',
      code: `Project:          name, one-line purpose, live link or repository
Users and problem: who uses it and what was hard for them before
Stack and why:    each major choice with one reason (Angular for ..., MongoDB because ...)
My role:          features and components I built myself
Architecture:     a diagram I can draw in one minute
Numbers:          users, data size, response times, test coverage, before/after improvements
Challenge:        one STAR story
Trade-off:        one decision with its downside
Failure:          one mistake and what I changed afterwards
Next steps:       what I would improve with more time`,
    },
  ],
  examples: [
    {
      title: 'A sixty-second project pitch',
      level: 'beginner',
      language: 'text',
      filename: 'pitch.txt',
      code: `"I built a course-learning platform for students preparing for full-stack interviews.
The problem was that learners kept their progress in spreadsheets and lost track of weak topics.
It is an Angular 22 front end with an Express and MongoDB API. I built the authentication flow,
the progress tracking API and the dashboard. Progress is stored per user, and the dashboard shows
weak topics from quiz results. About 40 classmates used it for six weeks, and the API answers
most requests in under 100 milliseconds. The part I am proudest of is moving progress from
localStorage to the server without losing anyone's data."`,
      output: `Why it works (and the follow-ups it invites)
- Problem and users first, then stack, then personal contribution and a measured result.
- Every claim can be explained: expect "how does the authentication work?",
  "how did you measure 100 ms?" and "how did the migration avoid data loss?".
- Ending on one highlight steers the next question to a topic you prepared.`,
      steps: [
        'Practise aloud with a timer; most people need several attempts to fit the problem, stack, role and result into sixty seconds.',
        'Replace the numbers with your own real ones; if you have no usage numbers, use measurable facts such as test count or page load time.',
        'Prepare a short answer for every follow-up listed in the output before the interview.',
      ],
    },
    {
      title: 'A STAR answer about a technical challenge',
      level: 'intermediate',
      language: 'text',
      filename: 'star-challenge.txt',
      code: `Question: "Tell me about a difficult bug you fixed."

Situation: In our e-commerce capstone, the order history page took about 6 seconds with 500 orders.
Task:      I owned the orders API and had to bring the page under one second before the demo.
Action:    I logged the queries and found one query per order to load its items, an N+1 problem
           with JPA lazy loading. I rewrote the repository method with a JOIN FETCH, added an index
           on orders(customer_id, created_at) and added pagination of 20 orders per page.
Result:    The page loaded in about 300 milliseconds, the query count dropped from 501 to 2,
           and I added a test that fails if the query count for the page goes above 3.`,
      output: `What makes this a strong answer
- About 60% of the answer is the Action, in the first person and with specific techniques.
- The result is measured and includes a prevention step, not only the fix.
- Likely follow-ups: "Why not EAGER loading?", "How did you count queries?", "Why that index order?"`,
      steps: [
        'STAR keeps the story short: one or two sentences for Situation and Task, most of the time on Action, then a measurable Result.',
        'Use "I" for your own work; interviewers are assessing you, not the team, but credit others honestly when asked.',
        'Choose challenges that connect to the role, such as performance or data integrity for back-end roles.',
      ],
    },
    {
      title: 'Discussing a trade-off and a failure honestly',
      level: 'advanced',
      language: 'text',
      filename: 'tradeoff-failure.txt',
      code: `Question: "What would you do differently if you built it again?"

Trade-off: "I stored refresh tokens in an HttpOnly cookie and kept the access token in memory.
That protects tokens from JavaScript, but it means the API and front end need correct CORS and
SameSite settings, and every page reload needs a refresh call. For our single domain that was
worth it; for a public API used by mobile apps I would use a different flow."

Failure: "Early on I deployed without database indexes and the search endpoint slowed down as
data grew. I only noticed when a classmate complained. Since then I add indexes with the schema,
check slow queries with explain before release and set up an alert on API response times."

Deep follow-up: "How would it scale to 100,000 users?"
"I have not run it at that scale, so this is my plan rather than experience: the API is stateless,
so I would run several instances behind a load balancer, cache course content in Redis, move quiz
statistics to a background job and watch the database with slow query logs before sharding anything."`,
      output: `Signals the interviewer hears
- You understand that every design choice has a cost and you can name it.
- You take responsibility for a mistake and show the habit it created.
- You separate experience from plans ("I have not run it at that scale"), which builds trust.`,
      steps: [
        'Prepare one trade-off and one failure per project before the interview; they are asked in most experienced-level rounds.',
        'Never invent scale or results; interviewers probe numbers, and an honest plan is better than an unbelievable claim.',
        'End each answer with what you learned or would change, which shows growth.',
      ],
    },
  ],
  lineByLine: [
    { code: '"The problem was ... so I built ... which resulted in ..."', note: 'a one-sentence template that links problem, action and result' },
    { code: '"I chose X over Y because ..., and the downside was ..."', note: 'the shape of a good trade-off answer' },
    { code: '"I have not done that in production, but my approach would be ..."', note: 'an honest way to answer beyond your experience' },
  ],
  realWorld: [
    'At TUC every learner presents a capstone project from the Projects domain, such as the fullstack course platform or the e-commerce API, in mock interviews; these examples use that kind of project so you can adapt them to your own.',
  ],
  mistakes: [
    { mistake: 'Listing technologies instead of explaining the problem solved', fix: 'Start with users and the problem, then mention only the technologies that matter to the story.' },
    { mistake: 'Saying "we" for everything', fix: 'Use "I" for your own work and be clear about what teammates did.' },
    { mistake: 'Claiming features or numbers you cannot explain', fix: 'Mention only what you can defend under follow-up questions, and measure numbers before quoting them.' },
  ],
  bestPractices: [
    'Lead with the problem and the user, not the technology list.',
    'Quantify results and name your own contribution.',
    'Prepare one challenge, one trade-off and one failure story for each project.',
  ],
  interview: [
    { level: 'beginner', question: 'Tell me about your project.', answer: 'Give a sixty-second answer covering the problem and users, the main architecture and stack, what you personally built and one measured result, then stop and let the interviewer choose a deep dive.' },
    { level: 'beginner', question: 'Why did you choose this technology stack?', answer: 'Name the requirement behind each choice, such as SEO needing server rendering or flexible documents suiting MongoDB, and mention an alternative you considered and why you did not use it.' },
    { level: 'intermediate', question: 'What was your role in the project?', answer: 'Describe the features, components or services you designed and implemented yourself, the decisions you made and how you worked with others, separating your work from the team\'s.' },
    { level: 'intermediate', question: 'What was the most challenging part?', answer: 'Tell a STAR story with a specific technical problem, how you investigated it, what you changed and a measurable result, ideally ending with how you prevented it from recurring.' },
    { level: 'advanced', question: 'How did you test the project?', answer: 'Describe the levels used, such as unit tests for services, API tests for endpoints and end-to-end tests for key journeys, what they caught and what remained manual.' },
    { level: 'scenario', question: 'What would you improve if you had more time?', answer: 'Name two or three concrete improvements with reasons, such as adding caching for slow pages or better monitoring, which shows you can evaluate your own work critically.' },
    { level: 'production', question: 'How did you handle security in your project?', answer: 'Explain password hashing, how tokens or sessions are stored, input validation, authorization checks on every resource and how secrets are kept out of the repository.' },
    { level: 'advanced', question: 'Tell me about a mistake you made in this project.', answer: 'Choose a real, technical mistake, explain its impact honestly, describe how you fixed it and the habit or safeguard you adopted so it does not happen again.' },
    { level: 'advanced', question: 'How would your project handle ten times more users?', answer: 'Identify the first bottleneck from measurements or reasoning, then describe steps in order such as indexing, caching, horizontal scaling of stateless servers and background jobs, without claiming experience you lack.' },
    { level: 'scenario', question: 'The interviewer asks about a part of your project you did not build. How do you answer?', answer: 'Say honestly that a teammate built it, explain what you understand about how it works and how your part integrated with it, instead of pretending you wrote it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Write your pitches', task: 'Write a sixty-second pitch for each project on your resume and record yourself saying them.', expected: 'Each recording is under seventy seconds and mentions problem, stack, role and a result.' },
    { level: 'intermediate', title: 'Build a story bank', task: 'Write STAR stories for a challenge, a trade-off, a failure and a teamwork situation from your projects.', expected: 'Each story fits in two minutes and includes a measurable or observable result.' },
    { level: 'advanced', title: 'Mock deep dive', task: 'Ask a friend or mentor to question you for fifteen minutes on one project, asking "how" and "why" after every answer.', expected: 'You answer every follow-up honestly and list the topics you need to revise.' },
  ],
  quiz: [
    { question: 'Which part of a STAR answer should take the most time?', options: ['Situation', 'Task', 'Action', 'Result'], answer: 2, explanation: 'Interviewers assess what you did, so the Action deserves the most detail.' },
    { question: 'How should you answer a question about a feature a teammate built?', options: ['Claim it to sound stronger', 'Refuse to discuss it', 'Say a teammate built it and explain how your work connected to it', 'Change the subject'], answer: 2, explanation: 'Honesty plus understanding of the integration builds trust and still shows knowledge.' },
    { question: 'What makes a project result convincing?', options: ['A long list of technologies', 'A measured outcome such as response time or users served', 'Using the word scalable', 'Mentioning many team members'], answer: 1, explanation: 'Specific numbers you can explain show real impact and invite good follow-ups.' },
  ],
  diagrams: [],
};
