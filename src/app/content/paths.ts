import { LearningPath } from '../core/models/curriculum.models';

/** Shared foundation steps referenced by both paths — content is never duplicated, only referenced. */
const FOUNDATIONS: LearningPath['steps'] = [
  { domainId: 'html', note: 'Semantic, accessible markup' },
  { domainId: 'css', note: 'Layout, responsive design, architecture' },
  { domainId: 'javascript', note: 'The language, async and the event loop' },
  { domainId: 'typescript', note: 'Static types used across Angular' },
  { domainId: 'git', note: 'Start early and use it for every exercise' },
  { domainId: 'angular', note: 'Modern Angular 22 frontend' },
];

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'mean',
    title: 'MEAN Stack',
    tagline: 'MongoDB · Express · Angular · Node.js',
    description:
      'One language end to end. After the shared frontend foundations you build Node.js and Express APIs on MongoDB following the 8-week TUC backend curriculum, then deploy.',
    steps: [
      ...FOUNDATIONS,
      { domainId: 'nodejs', note: 'TUC Backend Week 1 and beyond' },
      { domainId: 'expressjs', note: 'TUC Backend Weeks 2, 5, 6, 7' },
      { domainId: 'mongodb', note: 'TUC Backend Weeks 3, 4, 6' },
      { domainId: 'rest-api', note: 'HTTP and API design in depth' },
      { domainId: 'testing', note: 'Vitest, Jest, Supertest, Playwright' },
      { domainId: 'devops', note: 'Docker, CI/CD and deployment' },
      { domainId: 'projects', note: 'TUC Institute Management Backend capstone' },
    ],
  },
  {
    id: 'java-full-stack',
    title: 'Java Full Stack',
    tagline: 'Angular · Spring Boot · PostgreSQL/MySQL',
    description:
      'Enterprise full stack. After the shared frontend foundations you follow the 9-month TUC Java syllabus through Core Java, JDBC, Hibernate, Spring Boot and Spring Security, then deploy.',
    steps: [
      ...FOUNDATIONS,
      { domainId: 'core-java', note: 'TUC Java Months 1–3' },
      { domainId: 'advanced-java', note: 'JVM, concurrency, design (Month 4)' },
      { domainId: 'sql', note: 'MySQL/PostgreSQL (Month 4, Week 2)' },
      { domainId: 'jdbc', note: 'Month 4, Weeks 3–4' },
      { domainId: 'hibernate-jpa', note: 'Month 5' },
      { domainId: 'spring', note: 'Spring Core (Month 5, Week 4)' },
      { domainId: 'spring-boot', note: 'Months 6–7' },
      { domainId: 'spring-security', note: 'Month 7, Weeks 3–4' },
      { domainId: 'rest-api', note: 'HTTP and API design in depth' },
      { domainId: 'devops', note: 'Docker, CI/CD and deployment' },
      { domainId: 'projects', note: 'TUC Institute Management System capstone (Month 8)' },
      { domainId: 'interview', note: 'Month 9 interview preparation' },
    ],
  },
];
