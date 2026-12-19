import { DomainSyllabus } from '../../core/models/curriculum.models';
import { m, t } from './builder';

/**
 * Built from the TUC Backend Curriculum — Node.js, Express.js and MongoDB (8 weeks)
 * (https://nodejs-expressjs-and-mongodb-backen.vercel.app/), extracted verbatim in
 * docs/references/node-syllabus.reference.js. Every day, practical and machine test is mapped via `src`.
 */

export const NODEJS: DomainSyllabus = {
  id: 'nodejs',
  intro:
    'Node.js runs JavaScript outside the browser on top of V8 and libuv. This track follows Week 1 of the TUC backend curriculum — architecture, the event loop, async patterns, core modules and npm — then goes further into streams, processes, worker threads, clustering, debugging and deployment.',
  audience: 'JavaScript developers starting backend development.',
  prerequisites: ['JavaScript: functions, closures, promises and async/await'],
  outcomes: [
    'Explain Node.js architecture and predict event-loop execution order',
    'Use core modules (fs, path, events, streams, buffers) confidently',
    'Structure code with CommonJS and ES modules and manage packages with npm',
    'Scale, debug, secure and deploy Node.js processes',
  ],
  modules: [
    m(1, 'Introduction to Node.js', { level: 'beginner', hours: 5, out: ['Create and execute the first Node.js application', 'Understand the Node.js execution environment'], src: ['TUC Backend · Week 1, Day 1'] }, [
      t('Node.js Introduction', 'Introduction to Node.js|Browser JavaScript vs Node.js|Node.js installation and setup|First Node.js application|REPL'),
      t('V8 Engine', 'V8 JavaScript engine|JIT compilation|Heap and garbage collection in V8'),
      t('Node Architecture', 'Node.js architecture|V8 + libuv + bindings|Single-threaded vs multi-threaded architecture', { id: 'node-architecture' }),
    ]),
    m(2, 'Event Loop and Asynchronous JavaScript', { level: 'intermediate', hours: 10, pre: ['Introduction to Node.js'], out: ['Predict asynchronous code output', 'Refactor callbacks to promises and async/await'], src: ['TUC Backend · Week 1, Day 2', 'TUC Backend · Week 1, Day 3'] }, [
      t('Libuv', 'Event demultiplexing|Thread pool|Which operations use the pool'),
      t('Event Loop', 'Call stack|Event loop phases: timers, poll, check, close|Callback queue|Microtask queue|process.nextTick vs setImmediate|Event loop execution flow', { level: 'advanced' }),
      t('Non-blocking I/O', 'How Node handles thousands of connections|I/O vs CPU-bound work'),
      t('Blocking vs Non-blocking Code', 'Synchronous vs asynchronous APIs|Blocking the event loop|Measuring event loop lag'),
      t('Callbacks', 'Error-first callbacks|Callback hell|Practical: file reading using callbacks'),
      t('Promises', 'Promise chaining|util.promisify|fs/promises|Practical: convert callback code into Promises'),
      t('Async/Await', 'async functions|Error handling with try/catch|Parallel execution|Practical: refactor Promise code using async/await'),
      t('Error Handling', 'Operational vs programmer errors|uncaughtException and unhandledRejection|Graceful shutdown'),
    ]),
    m(3, 'Core Modules', { level: 'intermediate', hours: 10, pre: ['Event Loop and Asynchronous JavaScript'], out: ['Read and write files', 'Create a custom logger', 'Implement EventEmitter'], src: ['TUC Backend · Week 1, Day 4'] }, [
      t('Core Modules', 'Built-in module catalogue|node: prefix'),
      t('fs', 'Sync, callback and promise APIs|Reading and writing files|Directories|Watching files', { id: 'fs' }),
      t('path', 'join, resolve, basename, extname|Cross-platform paths', { id: 'path' }),
      t('os', 'CPU, memory and platform info', { id: 'os' }),
      t('events', 'EventEmitter|on, once, emit|Custom emitters|Error events', { id: 'events' }),
      t('Event Emitters', 'Extending EventEmitter|Memory leak warnings|Practical: implement EventEmitter'),
      t('Process and Environment Variables', 'process object|process.env|argv and exit codes|.env files and --env-file'),
      t('Buffers', 'Binary data|Encodings|Buffer allocation'),
      t('Streams', 'Readable, writable, duplex, transform|pipe and pipeline|Backpressure|Processing large files'),
      t('File Handling', 'Practical: read and write files|Practical: create a custom logger'),
      t('crypto', 'Hashing|Random values|HMAC|Why not to roll your own crypto', { id: 'crypto' }),
      t('url', 'URL and URLSearchParams', { id: 'url' }),
    ]),
    m(4, 'Modules and npm', { level: 'beginner', hours: 6, pre: ['Core Modules'], out: ['Create reusable custom modules', 'Build a Student File Management Application'], src: ['TUC Backend · Week 1, Day 5'] }, [
      t('Modules', 'Custom modules|Module caching|Module resolution'),
      t('CommonJS', 'require()|module.exports vs exports'),
      t('ES Modules', 'import and export|"type": "module"|require() vs import|Interop'),
      t('npm', 'npm install, run, ci|Semantic versioning|npx|Publishing basics'),
      t('package.json', 'Fields|scripts|dependencies vs devDependencies|engines'),
      t('package-lock.json', 'Deterministic installs|npm ci|Lockfile in version control'),
      t('Week 1 Machine Test: Student File Management System', 'Add student|Get all students|Get student by ID|Update student|Delete student|Store student information in JSON files|Handle file system errors', { id: 'week-1-machine-test' }),
    ]),
    m(5, 'HTTP in Node.js', { level: 'intermediate', hours: 5, pre: ['Modules and npm'], out: ['Build a basic HTTP server without Express'], src: ['TUC Backend · Week 2, Day 1'] }, [
      t('http', 'Native HTTP module|Creating an HTTP server|Request and response objects|Reading request bodies', { id: 'http' }),
      t('https', 'TLS certificates|HTTPS server|Making outbound requests', { id: 'https' }),
      t('HTTP Server', 'Status codes and headers|Serving JSON|Serving static files'),
      t('Routing', 'Manual routing by method and URL|Why frameworks exist'),
      t('Middleware Concepts', 'Request pipeline idea|Composing handlers'),
    ]),
    m(6, 'Scaling and Operations', { level: 'advanced', hours: 12, pre: ['HTTP in Node.js'], out: ['Use all CPU cores, debug and deploy Node services'], src: ['TUC Backend · Week 7, Days 4–5'] }, [
      t('Child Processes', 'spawn, exec, fork|IPC'),
      t('Worker Threads', 'CPU-bound work|Message passing|SharedArrayBuffer'),
      t('Clustering', 'cluster module|Load distribution|PM2 cluster mode'),
      t('Node.js Performance', 'Profiling|Event loop utilisation|Memory leaks and heap snapshots', { id: 'performance' }),
      t('Node.js Security', 'Dependency auditing|Input validation|Secrets handling|Permission model', { id: 'security' }),
      t('Debugging', 'Debugging Node.js|--inspect|VS Code debugger|Logging strategies'),
      t('Node.js Testing', 'node:test runner|Jest and Vitest|Mocking modules', { id: 'testing' }),
      t('Node.js Deployment', 'PM2 and process management|Production environment variables|Docker images|Monitoring and backups', { id: 'deployment' }),
    ]),
  ],
};

export const EXPRESSJS: DomainSyllabus = {
  id: 'expressjs',
  intro:
    'Express.js is the minimal, middleware-based web framework that most Node.js APIs are built on. This track covers Weeks 2, 5, 6 and 7 of the TUC backend curriculum: routing, middleware, MVC architecture, authentication, security, uploads, email, testing and production structure.',
  audience: 'Node.js developers building REST APIs.',
  prerequisites: ['Node.js: modules, async/await and the http module', 'REST API fundamentals'],
  outcomes: [
    'Develop RESTful APIs using Express.js with routes, controllers and services',
    'Write and order middleware, including centralized error handling',
    'Implement JWT authentication, refresh tokens and role-based authorization',
    'Secure, test, document and deploy Express applications',
  ],
  modules: [
    m(1, 'Express Fundamentals', { level: 'beginner', hours: 8, pre: ['Node.js'], out: ['Create Product Management APIs', 'Build Product Search, Filter and Details APIs'], src: ['TUC Backend · Week 2, Day 2', 'TUC Backend · Week 2, Day 3'] }, [
      t('Express Introduction', 'Introduction to Express.js|Express installation|Why Express over raw http'),
      t('Application Setup', 'Express application setup|express.json()|Project layout|Nodemon / --watch'),
      t('Routing', 'app.get/post/put/patch/delete|express.Router()|Dynamic routing|Route handling'),
      t('Route Parameters', 'req.params|Optional parameters|Validation of params'),
      t('Query Parameters', 'req.query|Search, filter and pagination parameters'),
      t('Request and Response Objects', 'req.body, req.headers|res.status, res.json, res.send|Response helpers'),
    ]),
    m(2, 'Middleware', { level: 'intermediate', hours: 8, pre: ['Express Fundamentals'], out: ['Logger, request validation and API authentication middleware'], src: ['TUC Backend · Week 2, Day 4'] }, [
      t('Middleware', 'Introduction to middleware|Application-level middleware|Router-level middleware|next() function|Middleware execution flow', { level: 'intermediate' }),
      t('Built-in Middleware', 'express.json|express.urlencoded|express.static'),
      t('Custom Middleware', 'Logger middleware|Request validation middleware|API authentication middleware'),
      t('Third-party Middleware', 'morgan|cors|helmet|compression|cookie-parser'),
      t('Error-handling Middleware', '(err, req, res, next) signature|Async errors in Express 5|Centralized error handling|Custom error classes'),
    ]),
    m(3, 'Express Architecture', { level: 'intermediate', hours: 8, pre: ['Middleware'], out: ['Refactor APIs using controllers, services and routes'], src: ['TUC Backend · Week 2, Day 5'] }, [
      t('Controllers', 'Routes and controllers|Thin controllers'),
      t('Services', 'Service layer|Business rules|Testability'),
      t('Route Organization', 'MVC architecture|Feature folders|Router composition'),
      t('REST API Architecture', 'REST API standards|HTTP status codes|Consistent response shapes'),
      t('API Versioning', '/v1 URL versioning|Header versioning|Deprecation'),
      t('CRUD', 'CRUD endpoints|In-memory repositories|Moving to a database'),
      t('Week 2 Machine Test: Employee Management REST API', 'Create, get all, get by ID, update, delete employee|Search employees|Filter by department|Sorting|Pagination|Centralized error handling', { id: 'week-2-machine-test' }),
    ]),
    m(4, 'Authentication and Authorization', { level: 'advanced', hours: 12, pre: ['Express Architecture', 'MongoDB: Mongoose'], out: ['Build a role-based authentication system'], src: ['TUC Backend · Week 5, Days 1–4'] }, [
      t('Authentication', 'Authentication vs authorization|Registration and login|Password hashing with bcrypt|Salt|Password verification|Secure password storage'),
      t('JWT', 'JWT structure: header, payload, signature|Token generation and verification|Access tokens|Token expiration', { level: 'intermediate' }),
      t('Refresh Tokens', 'Refresh flow|Rotation|Storing refresh tokens securely|Revocation'),
      t('Authentication Middleware', 'Protected routes|Invalid and expired token handling|User identification|Practical: profile API'),
      t('Authorization', 'Role-based access control|Admin, Faculty and Student permissions|Authorization middleware|Resource ownership checks'),
      t('Cookies', 'Setting cookies|HttpOnly, Secure, SameSite|Cookie-based auth'),
      t('Week 5 Machine Test: Role-Based Authentication System', 'Registration|Login|Password hashing|JWT generation|Authentication middleware|Admin-only, Faculty-only and Student-only routes|Invalid token handling|Proper error responses', { id: 'week-5-machine-test' }),
    ]),
    m(5, 'API Security', { level: 'advanced', hours: 6, pre: ['Authentication and Authorization'], out: ['Secure existing authentication APIs'], src: ['TUC Backend · Week 5, Day 5'] }, [
      t('CORS', 'Same-origin policy|cors middleware configuration|Credentials and preflight'),
      t('Helmet', 'Security headers|Content-Security-Policy'),
      t('Rate Limiting', 'express-rate-limit|Brute-force login protection|Distributed rate limits'),
      t('Validation', 'Input validation with zod/Joi/express-validator|Sanitization|MongoDB injection prevention'),
      t('Secure Configuration', 'Environment variables|Secure cookies|Refresh token security'),
    ]),
    m(6, 'Production Features', { level: 'advanced', hours: 10, pre: ['API Security'], out: ['Uploads, email, background jobs and caching'], src: ['TUC Backend · Week 6, Days 3–5'] }, [
      t('File Uploads', 'Multer|Single and multiple file upload|File validation and size restrictions|Cloudinary integration|Image storage and management|Practical: profile image and payment screenshot upload'),
      t('Email and Background Jobs', 'Nodemailer|Email configuration and templates|OTP verification|Background jobs|Cron jobs|Queue fundamentals'),
      t('Pagination', 'skip/limit pagination|Cursor pagination|Page metadata'),
      t('Filtering', 'Whitelisted filters|Building queries safely'),
      t('Sorting', 'Sort parameters|Stable sorting'),
      t('Logging', 'Winston or Pino|Request logging|Production logging'),
      t('Caching', 'Redis fundamentals|API response caching|Cache invalidation'),
    ]),
    m(7, 'Testing and Production Architecture', { level: 'advanced', hours: 12, pre: ['Production Features'], out: ['Production-ready, tested, documented backend'], src: ['TUC Backend · Week 7, Days 1–4'] }, [
      t('Production Architecture', 'Production project structure|.env and .env.example|Config management|Development vs production environment'),
      t('Express Testing', 'Postman|Jest fundamentals|Unit testing service functions|Supertest integration tests|Testing auth and error scenarios', { id: 'testing' }),
      t('API Documentation', 'Swagger|OpenAPI|swagger-ui-express'),
      t('Week 7 Machine Test: Production Readiness', 'Write unit and integration tests|Generate Swagger documentation|Debug intentionally introduced bugs|Deploy backend application|Submit GitHub repository and live API URL', { id: 'week-7-machine-test' }),
    ]),
  ],
};

export const MONGODB: DomainSyllabus = {
  id: 'mongodb',
  intro:
    'MongoDB is a document database. This track covers Weeks 3, 4 and 6 of the TUC backend curriculum: documents and BSON, CRUD and query operators, indexes and explain plans, Mongoose schemas and relationships, aggregation pipelines and transactions — plus replication, sharding and operations.',
  audience: 'Backend developers using Node.js and Express.',
  prerequisites: ['JavaScript objects and async/await', 'Express.js fundamentals (for Mongoose modules)'],
  outcomes: [
    'Perform CRUD and write complex queries with operators',
    'Design schemas: embedding vs referencing',
    'Use indexes and explain plans to optimise queries',
    'Build aggregation reports and transactional workflows with Mongoose',
  ],
  modules: [
    m(1, 'MongoDB Fundamentals', { level: 'beginner', hours: 6, out: ['Create databases and collections, insert documents, explore Compass'], src: ['TUC Backend · Week 3, Day 1'] }, [
      t('Database Fundamentals', 'What a database is|Data models|OLTP vs OLAP'),
      t('SQL vs NoSQL', 'Relational vs document model|Schema flexibility|When to choose each'),
      t('MongoDB Architecture', 'mongod|Storage engine (WiredTiger)|MongoDB Compass|MongoDB Shell (mongosh)'),
      t('Databases, Collections and Documents', 'Database|Collection|Document|_id and ObjectId', { id: 'documents' }),
      t('BSON', 'BSON vs JSON|BSON types: ObjectId, Date, Decimal128'),
      t('MongoDB Atlas', 'Creating a cluster|Network access and users|Connection strings'),
    ]),
    m(2, 'CRUD and Query Operators', { level: 'beginner', hours: 12, pre: ['MongoDB Fundamentals'], out: ['Implement CRUD using a Product collection', 'Filter by price, category, rating and nested fields'], src: ['TUC Backend · Week 3, Day 2', 'TUC Backend · Week 3, Day 3', 'TUC Backend · Week 3, Day 4'] }, [
      t('CRUD', 'insertOne(), insertMany()|find(), findOne()|updateOne(), updateMany(), replaceOne()|deleteOne(), deleteMany()|upsert'),
      t('Query Operators', '$eq, $ne, $gt, $gte, $lt, $lte|$in, $nin|$and, $or, $not, $nor|Nested queries|Array queries|$regex, $exists, $type, $elemMatch|Null vs missing fields'),
      t('Update Operators', '$set, $unset, $inc|$push, $pull, $addToSet|Array update operators'),
      t('Projection', 'Include and exclude fields|Suppressing _id'),
      t('Sorting', 'Ascending and descending|Multiple-field sorting'),
      t('Pagination with skip and limit', 'skip()|limit()|Range-based pagination', { id: 'pagination' }),
    ]),
    m(3, 'Indexing', { level: 'intermediate', hours: 6, pre: ['CRUD and Query Operators'], out: ['Create indexes and compare indexed vs non-indexed queries'], src: ['TUC Backend · Week 3, Day 5'] }, [
      t('Indexes', 'Introduction to indexes|Default _id index|Single field index|Unique index|Collection scan|explain() execution stats'),
      t('Compound Indexes', 'Field order and the ESR rule|Covered queries'),
      t('Text Indexes', 'Text search|Weights|Atlas Search comparison'),
      t('Indexing Best Practices', 'Query performance optimization|Index cost on writes'),
      t('Week 3 Machine Test: Product Search and Filtering', 'At least 15 queries|Comparison and logical queries|Nested and array queries|Projection, sorting and pagination|Regex search|Index creation', { id: 'week-3-machine-test' }),
    ]),
    m(4, 'Mongoose', { level: 'intermediate', hours: 12, pre: ['Indexing', 'Express Fundamentals'], out: ['Connect Express to Atlas', 'Build Student CRUD APIs with validation'], src: ['TUC Backend · Week 4, Days 1–3'] }, [
      t('Mongoose', 'Introduction to Mongoose|Installation|MongoDB vs Mongoose'),
      t('Connection Management', 'MongoDB connection|Database connection handling|Connection pool|Reconnects'),
      t('Schemas', 'Schema|Schema types|Timestamps'),
      t('Models', 'Model|Query methods'),
      t('Mongoose Validation', 'required, default, enum|min/max, minLength/maxLength|trim, lowercase|Unique index|Custom validation', { id: 'validation' }),
      t('Mongoose CRUD', 'create(), insertMany()|find(), findOne(), findById()|findByIdAndUpdate(), findByIdAndDelete()|select(), sort(), lean()'),
    ]),
    m(5, 'Schema Design and Relationships', { level: 'intermediate', hours: 10, pre: ['Mongoose'], out: ['Student and Batch relationships with populate()'], src: ['TUC Backend · Week 4, Days 4–5'] }, [
      t('Schema Design', 'Design around access patterns|Document size limits|Schema versioning'),
      t('Embedding vs Referencing', 'Trade-offs|Unbounded arrays|Hybrid approaches'),
      t('Relationships', 'One-to-one|One-to-many|Many-to-many|ObjectId references'),
      t('Population', 'populate()|Nested populate|Populate vs $lookup'),
      t('Mongoose Middleware', 'Pre and post middleware|Pre-save hook|Instance and static methods|Virtual properties', { id: 'middleware' }),
      t('Week 4 Machine Test: Student and Batch Management APIs', 'Create students and batches|Assign students to batches|Fetch batch with students|Fetch student with batch details|Schema validation|Handle duplicate email errors', { id: 'week-4-machine-test' }),
    ]),
    m(6, 'Aggregation', { level: 'advanced', hours: 10, pre: ['Schema Design and Relationships'], out: ['Monthly fee, batch revenue and top-student reports'], src: ['TUC Backend · Week 6, Days 1–2'] }, [
      t('Aggregation Pipeline', 'Pipeline stages|$match, $group, $project|$sort, $limit, $skip, $count|$sum, $avg, $min, $max', { level: 'intermediate' }),
      t('Lookup', '$lookup|Pipeline lookups|Multi-collection reports'),
      t('Unwind', '$unwind|preserveNullAndEmptyArrays'),
      t('Group', '$group accumulators|Grouping by date parts'),
      t('Advanced Aggregation', '$addFields|$facet|$arrayElemAt|$switch|$setWindowFields|Aggregation performance'),
      t('Mongoose Aggregation', 'Model.aggregate|Casting ObjectIds'),
    ]),
    m(7, 'Transactions and Operations', { level: 'advanced', hours: 10, pre: ['Aggregation'], out: ['Payment workflows with transactions', 'Understand replication and sharding'], src: ['TUC Backend · Week 4, Day 5', 'TUC Backend · Week 6, Day 5'] }, [
      t('Transactions', 'MongoDB transactions|Session management|Atomic single-document operations|Duplicate payment prevention'),
      t('Replication', 'Replica sets|Primary and secondaries|Read preference and write concern|Elections'),
      t('Sharding', 'Shard keys|Chunks and balancing|Choosing a shard key'),
      t('Backup and Restore', 'mongodump and mongorestore|Atlas backups|Point-in-time recovery'),
      t('MongoDB Performance Optimization', 'Profiler|Index usage|Schema adjustments|Connection pooling', { id: 'performance-optimization' }),
      t('Week 6 Machine Test: Institute Fee Management and Reporting', 'Add fee payment|Maintain payment history|Upload payment screenshots|Calculate pending fees|Batch-wise and monthly revenue reports|Payment confirmation emails', { id: 'week-6-machine-test' }),
    ]),
  ],
};
