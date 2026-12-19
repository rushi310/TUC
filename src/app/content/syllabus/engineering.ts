import { DomainSyllabus } from '../../core/models/curriculum.models';
import { m, t } from './builder';

export const GIT: DomainSyllabus = {
  id: 'git',
  intro:
    'Git is how every team ships code. You will learn the mental model — snapshots, commits as a graph, refs — so that branching, rebasing and recovery stop being scary, then the GitHub workflow of pull requests, reviews and Actions.',
  audience: 'Everyone. Start this alongside your first programming domain.',
  prerequisites: ['Basic terminal usage'],
  outcomes: [
    'Explain the working directory, staging area and repository',
    'Branch, merge, rebase and resolve conflicts confidently',
    'Recover from mistakes with reset, revert and reflog',
    'Collaborate through pull requests, reviews and CI',
  ],
  modules: [
    m(1, 'Git Fundamentals', { level: 'beginner', hours: 6, out: ['Track and commit changes'], src: ['TUC Java · Month 9, Week 2'] }, [
      t('Git Fundamentals', 'Version control|Snapshots vs diffs|Installing and configuring Git'),
      t('Repository', 'git init and git clone|.git directory|.gitignore'),
      t('Working Directory', 'Tracked and untracked files|git status'),
      t('Staging', 'git add|Partial staging|git diff vs git diff --staged'),
      t('Commit', 'git commit|Writing good messages|git log and git show|Amending'),
    ]),
    m(2, 'Branching and Integration', { level: 'intermediate', hours: 8, pre: ['Git Fundamentals'], out: ['Work on branches and integrate safely'] }, [
      t('Branching', 'Branches as pointers|HEAD|git switch|Branch naming'),
      t('Merging', 'Fast-forward vs three-way merge|Merge commits|--no-ff'),
      t('Merge Conflicts', 'Why conflicts happen|Reading conflict markers|Resolving and continuing'),
      t('Rebasing', 'Rewriting history|Rebase vs merge|Interactive rebase concepts|Golden rule of rebasing'),
      t('Cherry-pick', 'Applying single commits|Hotfix backports'),
      t('Stash', 'Saving work in progress|stash pop vs apply'),
    ]),
    m(3, 'Undoing Changes', { level: 'intermediate', hours: 4, pre: ['Branching and Integration'], out: ['Recover from any mistake'] }, [
      t('Revert', 'Safe undo on shared branches'),
      t('Reset', '--soft, --mixed, --hard|Moving HEAD|Dangers on shared history'),
      t('Reflog and Recovery', 'Finding lost commits|Restoring files with git restore'),
    ]),
    m(4, 'Remotes and GitHub', { level: 'intermediate', hours: 8, pre: ['Undoing Changes'], out: ['Collaborate through GitHub'], src: ['TUC Java · Month 9, Week 2', 'TUC Backend · Week 7, Day 4'] }, [
      t('Remote Repositories', 'origin and upstream|Tracking branches|Forks'),
      t('Fetch', 'Updating remote-tracking branches'),
      t('Pull', 'fetch + merge vs fetch + rebase'),
      t('Push', 'Pushing branches|--force-with-lease'),
      t('Pull Requests', 'Opening PRs|Descriptions|Draft PRs|Linking issues'),
      t('Code Reviews', 'Reviewing effectively|Responding to feedback'),
      t('Branch Protection', 'Required reviews and checks|CODEOWNERS'),
      t('Conventional Commits', 'feat, fix, chore…|Semantic release'),
      t('GitHub Actions', 'Workflows, jobs and steps|Triggers|Running tests on PRs'),
      t('Team Collaboration', 'GitHub flow vs Git flow|Trunk-based development|Release tagging'),
      t('Real-world Git Scenarios', 'Committed to the wrong branch|Leaked a secret|Broken main|Large conflicts'),
    ]),
  ],
};

export const SYSTEM_DESIGN: DomainSyllabus = {
  id: 'system-design',
  intro:
    'System design is how software scales beyond one server. Each concept is taught with an animated diagram showing requests moving through the system, then combined in complete case studies with architecture, data flow, database and API design, trade-offs and scaling strategies.',
  audience: 'Developers preparing for mid-level and senior interviews, or designing real systems.',
  prerequisites: ['REST APIs', 'SQL & Databases', 'Backend Development fundamentals'],
  outcomes: [
    'Estimate capacity and identify bottlenecks',
    'Apply caching, replication, sharding and queues appropriately',
    'Reason about consistency, availability and failure',
    'Present complete HLD and LLD designs with trade-offs',
  ],
  modules: [
    m(1, 'Foundations', { level: 'intermediate', hours: 8, pre: ['REST APIs'], out: ['Quantify performance and capacity'] }, [
      t('Request Lifecycle', 'DNS, TCP/TLS, load balancer, app server, cache, database|Where time is spent', { level: 'intermediate' }),
      t('Latency', 'Latency numbers every engineer should know|p50 vs p99|Tail latency'),
      t('Throughput', 'Requests per second|Little’s law|Bottlenecks'),
      t('Capacity Estimation', 'Back-of-the-envelope maths|Storage, bandwidth and QPS estimates'),
    ]),
    m(2, 'Scaling the Application Tier', { level: 'intermediate', hours: 10, pre: ['Foundations'], out: ['Scale stateless services horizontally'] }, [
      t('Vertical Scaling', 'Bigger machines|Limits'),
      t('Horizontal Scaling', 'More machines|Statelessness requirement'),
      t('Load Balancing', 'L4 vs L7|Round robin, least connections, consistent hashing|Health checks|Sticky sessions'),
      t('Caching', 'Where to cache|Cache-aside|Eviction policies|Invalidation'),
      t('CDN', 'Edge caching|Static vs dynamic content|Cache keys'),
      t('Stateless Services', 'Externalising sessions|JWT vs server sessions'),
    ]),
    m(3, 'Scaling the Data Tier', { level: 'advanced', hours: 12, pre: ['Scaling the Application Tier'], out: ['Choose and scale databases'] }, [
      t('SQL vs NoSQL', 'Data models|Consistency guarantees|Choosing by access pattern'),
      t('Database Indexes', 'B-trees and LSM trees|Read vs write cost'),
      t('Replication', 'Leader-follower|Multi-leader|Replication lag|Read replicas'),
      t('Sharding', 'Range, hash and directory sharding|Hot spots|Resharding'),
      t('Consistent Hashing', 'Hash ring|Virtual nodes|Minimal remapping'),
      t('CAP Theorem', 'Consistency, availability, partition tolerance|PACELC'),
      t('Transactions in Distributed Systems', 'ACID vs BASE|Isolation anomalies', { id: 'transactions' }),
    ]),
    m(4, 'Asynchronous and Real-time Systems', { level: 'advanced', hours: 10, pre: ['Scaling the Data Tier'], out: ['Decouple systems with messaging'] }, [
      t('Message Queues', 'Producers and consumers|Delivery guarantees|Dead-letter queues'),
      t('Pub/Sub', 'Topics and subscriptions|Fan-out'),
      t('Event-driven Architecture', 'Events vs commands|Event sourcing|CQRS'),
      t('WebSockets at Scale', 'Connection servers|Pub/sub backplane', { id: 'websockets' }),
      t('Batch and Stream Processing', 'MapReduce idea|Kafka Streams/Flink concepts|Lambda vs Kappa'),
    ]),
    m(5, 'Reliability', { level: 'advanced', hours: 8, pre: ['Asynchronous and Real-time Systems'], out: ['Design for failure'] }, [
      t('Rate Limiting', 'Token bucket|Sliding window|Distributed limits'),
      t('Retries', 'Exponential backoff with jitter|Idempotency keys'),
      t('Circuit Breakers', 'Closed, open, half-open|Bulkheads|Timeouts'),
      t('Observability', 'Logs, metrics, traces|SLIs, SLOs, error budgets'),
    ]),
    m(6, 'Distributed Architecture', { level: 'advanced', hours: 8, pre: ['Reliability'], out: ['Reason about service-based systems'] }, [
      t('Monolith vs Microservices', 'Modular monolith|When to split'),
      t('Service Discovery', 'Client vs server-side discovery|DNS-based discovery'),
      t('Distributed Transactions', 'Two-phase commit|Why it is avoided'),
      t('Sagas', 'Choreography vs orchestration|Compensating actions'),
      t('Security in System Design', 'Authentication|Authorization|Encryption in transit and at rest', { id: 'security' }),
      t('Testing and CI/CD for Systems', 'Testing distributed systems|Progressive delivery', { id: 'testing-and-ci-cd' }),
    ]),
    m(7, 'Design Process', { level: 'advanced', hours: 6, pre: ['Distributed Architecture'], out: ['Run a structured design interview'] }, [
      t('HLD', 'Requirements → estimates → API → data model → architecture → deep dives'),
      t('LLD', 'Class design|Design patterns|Concurrency in LLD|Parking lot and similar exercises'),
    ]),
    m(8, 'Case Studies', { level: 'advanced', hours: 20, pre: ['Design Process'], out: ['Present complete designs with trade-offs'] }, [
      t('URL Shortener', 'Requirements and estimates|Key generation|Redirect path|Caching|Analytics'),
      t('E-commerce Application', 'Catalog, cart, checkout, payments|Inventory consistency|Order saga'),
      t('Chat Application', 'WebSocket gateways|Message storage|Delivery receipts|Presence'),
      t('Social Media Feed', 'Fan-out on write vs read|Ranking|Celebrity problem'),
      t('Notification System', 'Channels: push, email, SMS|Templates|Rate limits and preferences'),
      t('Video Streaming Platform', 'Upload and transcoding pipeline|Adaptive bitrate|CDN delivery'),
      t('Food Delivery Platform', 'Geo-indexing|Dispatch and matching|Real-time tracking'),
    ]),
  ],
};

export const MICROSERVICES: DomainSyllabus = {
  id: 'microservices',
  intro:
    'Microservices split a system into independently deployable services. That buys team autonomy and independent scaling at the cost of distributed-systems complexity. This track teaches when the trade is worth it and how to build services that stay reliable.',
  audience: 'Backend developers comfortable with Spring Boot or Express and Docker.',
  prerequisites: ['Spring Boot or Express.js', 'Docker fundamentals', 'System Design foundations'],
  outcomes: [
    'Define service boundaries with domain-driven design',
    'Choose synchronous vs asynchronous communication',
    'Implement gateways, discovery, sagas and resilience patterns',
    'Observe and deploy services independently',
  ],
  modules: [
    m(1, 'Microservices Fundamentals', { level: 'advanced', hours: 8, pre: ['System Design'], out: ['Decide when and how to split'] }, [
      t('Microservices Architecture', 'Characteristics|Monolith vs microservices|Modular monolith first', { level: 'advanced' }),
      t('Domain-driven Design', 'Bounded contexts|Aggregates|Context mapping'),
      t('Database per Service', 'Data ownership|Shared database anti-pattern'),
    ]),
    m(2, 'Communication', { level: 'advanced', hours: 8, pre: ['Microservices Fundamentals'], out: ['Connect services reliably'] }, [
      t('Synchronous Communication', 'REST and gRPC|Timeouts and retries'),
      t('Asynchronous Messaging', 'Kafka and RabbitMQ|Event schemas|Outbox pattern'),
      t('API Gateway', 'Routing|Auth at the edge|Spring Cloud Gateway'),
      t('Service Discovery', 'Eureka|Kubernetes DNS'),
    ]),
    m(3, 'Resilience and Data Consistency', { level: 'advanced', hours: 8, pre: ['Communication'], out: ['Keep data consistent across services'] }, [
      t('Saga Pattern', 'Orchestration vs choreography|Compensations'),
      t('Resilience Patterns', 'Circuit breaker with Resilience4j|Bulkheads|Fallbacks'),
      t('Configuration and Secrets', 'Spring Cloud Config|Vault'),
    ]),
    m(4, 'Operating Microservices', { level: 'advanced', hours: 8, pre: ['Resilience and Data Consistency'], out: ['Observe and deploy services'] }, [
      t('Distributed Tracing', 'OpenTelemetry|Trace context propagation'),
      t('Centralised Logging and Metrics', 'ELK/Loki|Prometheus and Grafana'),
      t('Containerised Deployment', 'One service per container|Kubernetes deployments|Blue-green and canary'),
    ]),
  ],
};

export const TESTING: DomainSyllabus = {
  id: 'testing',
  intro:
    'Tests let teams change code without fear. You will learn what to test at each level, how to isolate dependencies with mocks, stubs and spies, and how to test Angular, Node.js/Express and Spring Boot applications with the tools those ecosystems use.',
  audience: 'All developers; complete alongside your framework domain.',
  prerequisites: ['JavaScript or Java fundamentals'],
  outcomes: [
    'Choose the right test type for each risk',
    'Write fast, isolated unit tests with test doubles',
    'Integration-test APIs and databases',
    'Automate E2E tests and run everything in CI',
  ],
  modules: [
    m(1, 'Testing Fundamentals', { level: 'beginner', hours: 6, out: ['Write meaningful unit tests'] }, [
      t('Unit Testing', 'Arrange-act-assert|What makes a good unit test|Test naming'),
      t('Integration Testing', 'Testing components together|Databases in tests|Testcontainers'),
      t('E2E Testing', 'User-journey tests|Flakiness and how to avoid it'),
      t('Test-driven Development', 'Red-green-refactor|When TDD helps'),
    ]),
    m(2, 'Test Doubles', { level: 'intermediate', hours: 4, pre: ['Testing Fundamentals'], out: ['Isolate code under test'] }, [
      t('Mocking', 'Mocks and verification|Over-mocking'),
      t('Stubbing', 'Canned responses|Fakes vs stubs'),
      t('Spies', 'Observing calls without replacing behaviour'),
    ]),
    m(3, 'JavaScript Testing Tools', { level: 'intermediate', hours: 8, pre: ['Test Doubles'], out: ['Test Angular and Node.js code'], src: ['TUC Backend · Week 7, Days 2–3'] }, [
      t('Jest', 'Matchers|Mocks|Async tests|Coverage'),
      t('Vitest', 'Vitest with Angular 22|Jest-compatible API|Watch mode'),
      t('Jasmine', 'Specs and spies|Legacy Angular tests'),
      t('Karma', 'Browser runner|Migration away from Karma'),
      t('Supertest', 'Testing Express routes|Auth and error scenarios'),
      t('Angular Component Testing', 'TestBed|Signal inputs in tests|Component harnesses'),
      t('Playwright', 'Cross-browser E2E|Locators and auto-waiting|Tracing'),
    ]),
    m(4, 'Java and API Testing', { level: 'intermediate', hours: 8, pre: ['Test Doubles'], out: ['Test Spring Boot services and APIs'], src: ['TUC Java · Month 7, Week 2'] }, [
      t('JUnit 5', 'Annotations and lifecycle|Parameterized tests|Assertions'),
      t('Mockito', '@Mock and @InjectMocks|Stubbing and verification|Argument captors'),
      t('Spring Boot Testing', 'Test slices|MockMvc|@SpringBootTest'),
      t('Postman Testing', 'Test scripts|Collections in CI with Newman'),
      t('API Testing', 'Contract testing|Schema validation'),
    ]),
  ],
};

export const DEVOPS: DomainSyllabus = {
  id: 'devops',
  intro:
    'DevOps closes the gap between writing code and running it. You will containerise applications, automate builds and deployments, run them on Kubernetes and AWS, and keep them healthy with monitoring and logging.',
  audience: 'Developers who want to deploy and operate what they build.',
  prerequisites: ['Git & GitHub', 'One backend framework'],
  outcomes: [
    'Work productively on Linux servers',
    'Build CI/CD pipelines with GitHub Actions',
    'Containerise and orchestrate applications',
    'Deploy to AWS behind Nginx with monitoring',
  ],
  modules: [
    m(1, 'Linux Foundations', { level: 'beginner', hours: 6, out: ['Navigate and administer Linux servers'] }, [
      t('Linux Fundamentals', 'Filesystem hierarchy|Users, groups and permissions|Processes and services|Package managers'),
      t('Terminal Commands', 'Navigation and files|grep, find, less|Pipes and redirection|SSH'),
      t('Environment Variables', 'export and .bashrc|.env files|Secrets in production'),
    ]),
    m(2, 'Continuous Integration and Delivery', { level: 'intermediate', hours: 8, pre: ['Linux Foundations'], out: ['Automate testing and deployment'], src: ['TUC Backend · Week 7, Day 5'] }, [
      t('CI/CD', 'Continuous integration|Continuous delivery vs deployment|Pipeline stages', { level: 'intermediate' }),
      t('GitHub Actions', 'Workflows for Angular, Node and Spring Boot|Caching dependencies|Secrets|Deploy jobs'),
    ]),
    m(3, 'Containers', { level: 'intermediate', hours: 10, pre: ['Continuous Integration and Delivery'], out: ['Containerise full-stack applications'] }, [
      t('Docker', 'Containers vs VMs|Images and layers|Docker architecture: client, daemon, registry', { level: 'intermediate' }),
      t('Dockerfile', 'Instructions|Multi-stage builds|Small, secure images|.dockerignore'),
      t('Docker Compose', 'Multi-container apps|Angular + API + database stack'),
      t('Container Networking', 'Bridge networks|Service names as hosts|Port publishing'),
      t('Volumes', 'Named volumes|Bind mounts|Persisting database data'),
    ]),
    m(4, 'Kubernetes', { level: 'advanced', hours: 10, pre: ['Containers'], out: ['Deploy workloads on Kubernetes'] }, [
      t('Kubernetes Fundamentals', 'Control plane and nodes|kubectl|Declarative manifests'),
      t('Pods', 'Pod lifecycle|Probes|Resources'),
      t('Deployments', 'ReplicaSets|Rolling updates|Rollbacks'),
      t('Services', 'ClusterIP, NodePort, LoadBalancer|Ingress'),
      t('ConfigMaps', 'Configuration injection'),
      t('Secrets', 'Kubernetes secrets|External secret stores'),
    ]),
    m(5, 'Cloud and Production', { level: 'advanced', hours: 12, pre: ['Containers'], out: ['Deploy and run applications on AWS'], src: ['TUC Backend · Week 7, Day 5', 'TUC Java · Month 9, Week 2'] }, [
      t('AWS Fundamentals', 'Regions and availability zones|Shared responsibility|Free tier and billing alarms'),
      t('EC2', 'Instances and AMIs|Security groups|Key pairs'),
      t('S3', 'Buckets and objects|Static website hosting|Pre-signed URLs'),
      t('IAM', 'Users, roles and policies|Least privilege'),
      t('RDS', 'Managed databases|Backups and Multi-AZ'),
      t('Cloud Deployment', 'Deploying Angular, Spring Boot and Node.js|Managed platforms vs VMs'),
      t('Nginx', 'Serving static files|Configuration basics|TLS with Let’s Encrypt'),
      t('Reverse Proxy', 'Proxying to Node/Spring|Load balancing|Headers'),
      t('Monitoring', 'Health checks|Metrics and dashboards|Alerting'),
      t('Logging', 'Centralised logs|Log retention'),
      t('Production Deployment', 'Release checklist|Zero-downtime deploys|Rollback plans|Backups'),
    ]),
  ],
};
