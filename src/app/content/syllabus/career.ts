import { DomainSyllabus } from '../../core/models/curriculum.models';
import { m, t } from './builder';

const PROJECT_SECTIONS =
  'Requirements|Architecture|Folder structure|Database schema|API specification|Component design|Implementation steps|Testing|Deployment|Architecture diagram';

export const PROJECTS: DomainSyllabus = {
  id: 'projects',
  intro:
    'Projects turn knowledge into evidence. Each project has requirements, architecture, folder structure, database schema, API specification, component design, implementation steps, tests, deployment and an architecture diagram. Includes both TUC capstones: the Institute Management System in Spring Boot + MySQL and in Node.js + MongoDB.',
  audience: 'Learners building a portfolio for full-stack roles.',
  prerequisites: ['The domains listed on each project'],
  outcomes: [
    'Plan a project from requirements to deployment',
    'Build and deploy a portfolio of beginner to advanced projects',
    'Explain your architecture, trade-offs and personal contributions in interviews',
  ],
  modules: [
    m(1, 'Beginner Projects', { level: 'beginner', hours: 30, pre: ['HTML', 'CSS', 'JavaScript'], out: ['Ship static and simple interactive projects'] }, [
      t('Portfolio Website', PROJECT_SECTIONS),
      t('Responsive Landing Page', PROJECT_SECTIONS),
      t('JavaScript Calculator', PROJECT_SECTIONS),
      t('Todo Application', PROJECT_SECTIONS),
      t('Basic REST API', PROJECT_SECTIONS),
    ]),
    m(2, 'Intermediate Projects', { level: 'intermediate', hours: 60, pre: ['Angular', 'Spring Boot or Express.js'], out: ['Build full CRUD applications with authentication'] }, [
      t('Angular Product Management Application', PROJECT_SECTIONS),
      t('Authentication Application', PROJECT_SECTIONS),
      t('Employee Management System', PROJECT_SECTIONS),
      t('MongoDB CRUD Application', PROJECT_SECTIONS),
      t('Spring Boot REST API', PROJECT_SECTIONS),
      t('Node.js Backend Application', PROJECT_SECTIONS),
    ]),
    m(3, 'TUC Capstones', { level: 'advanced', hours: 80, pre: ['Java full-stack or MEAN path'], out: ['Deliver the institute-management capstone'], src: ['TUC Java · Month 8 (Capstone)', 'TUC Java · Month 9, Week 1 (Project hardening)', 'TUC Backend · Week 8 (Capstone)'] }, [
      t(
        'TUC Institute Management System (Spring Boot + MySQL)',
        'Requirements and user roles documented|Database schema / ER diagram|Student CRUD and search|Batch and faculty modules|Machine tests and result tracking|Fees, EMI and payment history|Admin/Faculty role-based permissions|JWT authentication and password hashing|Validation and global exception handling|Pagination and sorting|Unit tests for service methods|Postman collection or OpenAPI documentation|GitHub README with setup instructions|Secrets kept out of source control|Short project demo|Basic Angular screens if time permits',
        { id: 'tuc-ims-spring-boot' },
      ),
      t(
        'TUC Institute Management Backend (Node.js + MongoDB)',
        'Authentication module: registration, login, JWT, RBAC, protected routes|Student management: CRUD, search, filtering, pagination|Batch management: create, update, assign students, details|Machine test management: batch-wise tests, attendance, completion, results|Fee management: fee structure, EMI, payment history, screenshot upload, pending fees|Reports: batch-wise counts, monthly collection, pending fees, performance aggregation|Schedule: design → auth → batches/tests → results/fees → reports/uploads/email → testing/docs → presentation',
        { id: 'tuc-ims-node' },
      ),
      t('Final Machine Test', 'Independently implement one module without copying existing code|Suggested: Employee, Product, Order, Fee or Attendance management'),
    ]),
    m(4, 'Advanced Projects', { level: 'advanced', hours: 120, pre: ['A complete learning path', 'System Design foundations'], out: ['Build production-style systems'] }, [
      t('E-commerce Application', PROJECT_SECTIONS),
      t('Learning Management System', PROJECT_SECTIONS),
      t('Employee Management Platform', PROJECT_SECTIONS),
      t('Real-time Chat Application', PROJECT_SECTIONS),
      t('Admin Dashboard', PROJECT_SECTIONS),
      t('Microservices-based Application', PROJECT_SECTIONS),
    ]),
  ],
};

const LEVELS = 'Beginner|Intermediate|Advanced|3–5 years experience|Production-level scenarios';

export const INTERVIEW: DomainSyllabus = {
  id: 'interview',
  intro:
    'Interview preparation organised by technology and level. Every lesson on the platform also ends with its own interview questions; this domain collects them into banks, adds the weekly interview questions from the TUC syllabi, and covers scenario-based, production and project-explanation rounds.',
  audience: 'Learners preparing for full-stack, Angular, Java or Node.js interviews.',
  prerequisites: ['Complete the related domain before its question bank'],
  outcomes: [
    'Answer fundamentals precisely in simple English',
    'Handle scenario and production questions with structured reasoning',
    'Explain your projects, trade-offs and contributions honestly',
  ],
  modules: [
    m(1, 'Frontend Interviews', { level: 'intermediate', hours: 20, out: ['Answer frontend questions at every level'] }, [
      t('HTML Interview Questions', LEVELS),
      t('CSS Interview Questions', LEVELS),
      t('JavaScript Interview Questions', LEVELS),
      t('TypeScript Interview Questions', LEVELS),
      t('Angular 22 Interview Questions', LEVELS, { id: 'angular-interview-questions' }),
    ]),
    m(2, 'Java Interviews', { level: 'intermediate', hours: 20, out: ['Answer Java and Spring questions'], src: ['TUC Java · Month 9, Weeks 3–4'] }, [
      t('Java Interview Questions', 'OOP, strings and immutability|Collections internals and HashMap|equals()/hashCode()|Exceptions|Java 8 streams|JVM and multithreading|Coding problems|' + LEVELS),
      t('Spring Boot Interview Questions', 'IoC/DI and bean lifecycle|Auto-configuration|REST APIs and JPA/Hibernate|Transactions|Exception handling|Spring Security and JWT|Testing|Project architecture and debugging scenarios|' + LEVELS),
    ]),
    m(3, 'Node.js Backend Interviews', { level: 'intermediate', hours: 16, out: ['Answer the TUC weekly interview questions and beyond'], src: ['TUC Backend · Weeks 1–8 interview questions'] }, [
      t('Node.js Interview Questions', 'Is Node.js single-threaded?|Explain the event loop|process.nextTick() vs setImmediate()|require() vs import|Streams and buffers|' + LEVELS),
      t('Express Interview Questions', 'What is middleware?|Middleware execution flow|app.use() vs app.get()|Route vs query params|What is next()?|Centralized error handling|PUT vs PATCH|' + LEVELS),
      t('MongoDB Interview Questions', 'SQL vs MongoDB|BSON|$in vs $nin|Projection|Null vs missing fields|Compound index|Collection scan|Embedding vs referencing|populate() and lean()|Aggregation, $lookup, $unwind, $facet|Transactions|' + LEVELS),
    ]),
    m(4, 'Cross-cutting Interviews', { level: 'advanced', hours: 20, out: ['Handle design and scenario rounds'] }, [
      t('REST API Interview Questions', LEVELS),
      t('SQL Interview Questions', 'Joins and query exercises|' + LEVELS),
      t('Git Interview Questions', LEVELS),
      t('System Design Interview Questions', LEVELS),
      t('Full-stack Scenario-based Questions', 'Explain your backend architecture|Explain your authentication flow|Handling errors across the application|Optimising slow APIs and queries|Preventing duplicate records and concurrent payments|Securing file uploads|Deploying and monitoring'),
      t('Project Storytelling', 'Explaining what you personally implemented|Trade-offs you made|Debugging stories|Honest framing of experience'),
    ]),
  ],
};
