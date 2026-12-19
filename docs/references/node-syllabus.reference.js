// Extracted verbatim (data literals only) from https://nodejs-expressjs-and-mongodb-backen.vercel.app/ on 2026-12-18.
// Format per week: t=title, days=[title, topics|..., practicals|...], test=[machine test, requirements|...], qs=interview questions|...
    const raw = [
      {
        t: 'Node.js Fundamentals',
        goal: 'Understand Node.js architecture and asynchronous JavaScript programming.',
        days: [
          ['Introduction to Node.js', 'Introduction to Node.js|Browser JavaScript vs Node.js|V8 JavaScript Engine|Node.js Architecture|Node.js Installation and Setup|First Node.js Application', 'Create and execute the first Node.js application|Understand Node.js execution environment'],
          ['Node.js Architecture and Event Loop', 'Call Stack|Event Loop|Callback Queue|Microtask Queue|Thread Pool|Single-threaded vs Multi-threaded Architecture|Event Loop Execution Flow', 'Event Loop execution order examples|Predict asynchronous code output'],
          ['Asynchronous JavaScript', 'Synchronous vs Asynchronous JavaScript|Callbacks|Callback Hell|Promises|Promise Chaining|Async/Await|Error Handling', 'File reading using callbacks|Convert callback code into Promises|Refactor Promise code using Async/Await'],
          ['Node.js Core Modules', 'File System (fs)|Path Module|OS Module|Events Module|Process Object|Buffers|Streams', 'Read and write files|Create a custom logger|Implement EventEmitter'],
          ['Modules and NPM', 'CommonJS Modules|ES Modules|require() vs import|module.exports vs export|package.json|package-lock.json|NPM Commands|Environment Variables|Custom Modules', 'Create reusable custom modules|Build a Student File Management Application']
        ],
        test: ['Student File Management System using Node.js', 'Add Student|Get All Students|Get Student by ID|Update Student|Delete Student|Store student information in JSON files|Handle file system errors'],
        qs: 'What is Node.js?|Is Node.js single-threaded?|Explain the Event Loop.|Difference between synchronous and asynchronous code?|Difference between require() and import?|What is Callback Hell?|Difference between Promise and Async/Await?|What is package.json?|Difference between process.nextTick() and setImmediate()?|What are Streams and Buffers?'
      },
      {
        t: 'Express.js and REST API Development',
        goal: 'Develop RESTful APIs using Express.js with proper architecture.',
        days: [
          ['HTTP Fundamentals', 'Introduction to HTTP|HTTP Request and Response|HTTP Methods|HTTP Status Codes|Headers|Request Body|Native HTTP Module|Creating HTTP Server', 'Build a basic HTTP server without Express'],
          ['Express.js Fundamentals', 'Introduction to Express.js|Express Installation|Express Application Setup|Routing|Request and Response Objects|express.json()|express.Router()', 'Create Product Management APIs'],
          ['Request Parameters', 'Route Parameters|Query Parameters|Request Body|Request Headers|Dynamic Routing|Route Handling', 'Product Search API|Product Filter API|Product Details API'],
          ['Middleware', 'Introduction to Middleware|Application-level Middleware|Router-level Middleware|Built-in Middleware|Third-party Middleware|Custom Middleware|next() Function|Middleware Execution Flow', 'Logger Middleware|Request Validation Middleware|API Authentication Middleware'],
          ['Express Architecture', 'MVC Architecture|Routes and Controllers|Service Layer|Centralized Error Handling|Custom Error Classes|REST API Standards|HTTP Status Codes|API Versioning', 'Refactor existing APIs using Controllers, Services and Routes']
        ],
        test: ['Employee Management REST API without Database', 'Create Employee|Get All Employees|Get Employee by ID|Update Employee|Delete Employee|Search Employees|Filter by Department|Sorting|Pagination|Centralized Error Handling'],
        qs: 'What is Express.js?|What is Middleware?|Explain Middleware Execution Flow.|Difference between app.use() and app.get()?|Difference between Route Params and Query Params?|What is next()?|What is Centralized Error Handling?|Difference between PUT and PATCH?|What is REST Architecture?|What are HTTP Status Codes?'
      },
      {
        t: 'MongoDB Fundamentals and Query Operations',
        goal: 'Learn MongoDB queries and database operations.',
        days: [
          ['MongoDB Fundamentals', 'Introduction to MongoDB|SQL vs NoSQL|Database|Collection|Document|BSON vs JSON|MongoDB Architecture|MongoDB Compass|MongoDB Shell (mongosh)|MongoDB Atlas', 'Create Database|Create Collections|Insert Documents|Explore MongoDB Compass'],
          ['MongoDB CRUD Operations', 'insertOne()|insertMany()|find()|findOne()|updateOne()|updateMany()|replaceOne()|deleteOne()|deleteMany()|upsert', 'Implement CRUD operations using Product Collection'],
          ['Comparison and Logical Operators', '$eq|$ne|$gt|$gte|$lt|$lte|$in|$nin|$and|$or|$not|$nor|Nested Queries|Array Queries', 'Price Range Filtering|Category Filtering|Rating Filtering|Nested Document Filtering'],
          ['Projection, Sorting and Pagination', 'Projection|Include and Exclude Fields|Suppressing _id|Sorting Ascending and Descending|Multiple Field Sorting|skip()|limit()|$regex|$exists|$type|$elemMatch|Null vs Missing Fields', 'Product Search|Sorting|Filtering|Pagination'],
          ['MongoDB Indexing', 'Introduction to Indexes|Default _id Index|Single Field Index|Compound Index|Unique Index|Indexing Best Practices|Collection Scan|Explain Execution Stats|Query Performance Optimization', 'Create Indexes|Analyze Query Execution|Compare Indexed and Non-indexed Queries']
        ],
        test: ['Product Search and Filtering System', 'Write at least 15 MongoDB queries|Comparison Queries|Logical Queries|Nested and Array Queries|Projection Queries|Sorting Queries|Pagination Queries|Regex Search|Index Creation'],
        qs: 'Difference between SQL and MongoDB?|What is BSON?|Difference between $in and $nin?|Difference between $and and $or?|What is Projection?|Difference between Null and Missing Fields?|What is an Index?|What is a Compound Index?|What is Collection Scan?|Difference between find() and findOne()?'
      },
      {
        t: 'Mongoose and Database Relationships',
        goal: 'Integrate MongoDB with Node.js using Mongoose.',
        days: [
          ['Mongoose Fundamentals', 'Introduction to Mongoose|Mongoose Installation|MongoDB Connection|Schema|Model|Schema Types|Database Connection Handling', 'Connect Express Application with MongoDB Atlas|Create Student Schema and Model'],
          ['Mongoose Validation', 'Required|Default|Enum|Min and Max|MinLength and MaxLength|Trim|Lowercase|Unique Index|Custom Validation|Timestamps', 'Create Student Schema with Validation'],
          ['Mongoose CRUD Operations', 'create()|insertMany()|find()|findOne()|findById()|findByIdAndUpdate()|findByIdAndDelete()|select()|sort()|lean()|Query Methods', 'Build Student CRUD APIs'],
          ['MongoDB Relationships', 'Embedding vs Referencing|One-to-One Relationship|One-to-Many Relationship|Many-to-Many Relationship|ObjectId|populate()|Nested Populate', 'Student and Batch Relationship|Fetch Student with Batch Details'],
          ['Advanced Mongoose', 'Pre Middleware|Post Middleware|Instance Methods|Static Methods|Virtual Properties|Transactions|Session Management|Mongoose Aggregation', 'Create Pre-save Hook|Implement Student and Batch Relationship|Implement Transaction Example']
        ],
        test: ['Student and Batch Management APIs', 'Create Students|Create Batches|Assign Students to Batches|Fetch Batch with Students|Fetch Student with Batch Details|Update Student Details|Schema Validation|Handle Duplicate Email Errors'],
        qs: 'What is Mongoose?|Difference between MongoDB and Mongoose?|What is Schema and Model?|Difference between Embedding and Referencing?|What is populate()?|What is lean()?|Difference between save() and findByIdAndUpdate()?|What are Mongoose Middleware Hooks?|What is Virtual Property?|What are Transactions?'
      },
      {
        t: 'Authentication, Authorization and API Security',
        goal: 'Implement secure authentication and authorization systems.',
        days: [
          ['Authentication Fundamentals', 'Authentication vs Authorization|Registration and Login|Password Hashing|bcrypt|Salt|Password Verification|Secure Password Storage', 'Registration API|Login API'],
          ['JWT Authentication', 'Introduction to JWT|JWT Structure|Header, Payload and Signature|Token Generation|Token Verification|Access Tokens|Refresh Tokens|Token Expiration', 'Generate JWT|Verify JWT|Implement Token Authentication'],
          ['Authentication Middleware', 'Custom Authentication Middleware|Protected Routes|Token Verification|Invalid Token Handling|Expired Token Handling|User Identification', 'Protect Student APIs|Implement Profile API'],
          ['Role-Based Authorization', 'Role-Based Access Control|Admin Permissions|Faculty Permissions|Student Permissions|Authorization Middleware|Resource Ownership Checks', 'Admin-only APIs|Faculty-only APIs|Student-only APIs'],
          ['API Security', 'CORS|Helmet|Rate Limiting|Input Validation|MongoDB Injection Prevention|Environment Variables|Secure Cookies|Refresh Token Security', 'Secure Existing Authentication APIs']
        ],
        test: ['Role-Based Authentication System', 'Registration|Login|Password Hashing|JWT Generation|Authentication Middleware|Admin-only Routes|Faculty-only Routes|Student-only Routes|Invalid Token Handling|Proper Error Responses'],
        qs: 'What is JWT?|Difference between Authentication and Authorization?|Why do we Hash Passwords?|What is bcrypt Salt?|Difference between Access and Refresh Tokens?|What is Middleware-based Authentication?|What is RBAC?|What is CORS?|What is MongoDB Injection?|How do you protect APIs from Brute-force Login Attempts?'
      },
      {
        t: 'Advanced Backend Development',
        goal: 'Implement complex backend requirements and production-level functionality.',
        days: [
          ['Aggregation Pipeline', 'Introduction to Aggregation|Aggregation Pipeline Stages|$match|$group|$project|$sort|$limit|$skip|$count|$sum|$avg|$min|$max', 'Monthly Fee Reports|Batch-wise Revenue Reports'],
          ['Advanced Aggregation', '$lookup|$unwind|$addFields|$facet|$arrayElemAt|$switch|$setWindowFields|Aggregation Performance', 'Student and Batch Reports|Top 5 Students by Performance|Multi-collection Reports'],
          ['File Upload', 'Introduction to File Upload|Multer|Single File Upload|Multiple File Upload|File Validation|File Size Restrictions|Cloudinary Integration|Image Storage and Management', 'Student Profile Image Upload|Payment Screenshot Upload'],
          ['Email and Background Jobs', 'Nodemailer|Email Configuration|Sending Emails|OTP Verification|Email Templates|Background Jobs|Cron Jobs|Queue Fundamentals', 'Registration Confirmation Email|Fee Reminder Email|OTP Verification'],
          ['Transactions and Performance', 'MongoDB Transactions|Session Management|Atomic Operations|Duplicate Payment Prevention|Logging|Winston or Pino|Redis Fundamentals|API Caching|Performance Optimization', 'Payment Workflow|Transaction Implementation|API Response Caching']
        ],
        test: ['Institute Fee Management and Reporting APIs', 'Add Fee Payment|Maintain Payment History|Upload Payment Screenshots|Calculate Pending Fees|Generate Batch-wise Collection Reports|Generate Monthly Revenue Reports|Send Payment Confirmation Emails'],
        qs: 'What is Aggregation Pipeline?|Difference between $match and $project?|What is $lookup?|What is $unwind?|What is $facet?|What is a Database Transaction?|What is Multer?|How do you Upload Files to Cloudinary?|What is Redis Caching?|How would you Improve a Slow API?'
      },
      {
        t: 'Testing, Debugging and Production Deployment',
        goal: 'Prepare backend applications for production environments.',
        days: [
          ['Production Architecture', 'Production Project Structure|Environment Configuration|.env and .env.example|Config Management|Centralized Error Handling|Application Configuration|Development vs Production Environment', 'Refactor Existing Project'],
          ['API Testing', 'Introduction to API Testing|Postman|Jest Fundamentals|Unit Testing|Test Cases|Assertions|Mocking Fundamentals', 'Write Unit Tests for Service Functions'],
          ['Integration Testing', 'Integration Testing|Supertest|Testing Express Routes|Database Testing|Authentication Testing|Error Scenario Testing', 'Test Registration and Login APIs|Test CRUD Endpoints'],
          ['API Documentation and Debugging', 'Swagger|OpenAPI|API Documentation|Logging|Debugging Node.js|VS Code Debugger|Git Branching|Pull Requests|Code Review', 'Generate Swagger Documentation|Debug API Errors'],
          ['Backend Deployment', 'MongoDB Atlas|Deployment Preparation|Production Environment Variables|Backend Deployment|PM2|Process Management|Production Logging|Basic CI/CD Concepts|Monitoring and Backups', 'Deploy Backend Application|Connect MongoDB Atlas|Verify Production APIs']
        ],
        test: ['Production Readiness Test', 'Write Unit Tests|Write Integration Tests|Generate Swagger Documentation|Debug Intentionally Introduced Bugs|Deploy Backend Application|Submit GitHub Repository|Submit Live API URL'],
        qs: 'What is Unit Testing?|What is Integration Testing?|Difference between Jest and Supertest?|What is Swagger?|What is PM2?|Why do we use .env?|What is CI/CD?|How do you Debug Node.js Applications?|How do you Handle Production Errors?|Difference between Development and Production Environments?'
      },
      {
        t: 'Capstone Project and Interview Preparation',
        goal: 'Independently develop and demonstrate a complete backend application.',
        note: 'TUC Institute Management Backend',
        modules: true,
        days: [
          ['Authentication Module', 'Registration|Login|JWT Authentication|Role-Based Authorization|Protected Routes', ''],
          ['Student Management', 'Add Student|Update Student|Delete Student|Get All Students|Search and Filtering|Pagination', ''],
          ['Batch Management', 'Create Batch|Update Batch|Assign Students|Fetch Batch Details', ''],
          ['Machine Test Management', 'Create Machine Tests|Batch-wise Test Management|Student Test Attendance|Test Completion Status|Test Results', ''],
          ['Fee Management', 'Student Fee Structure|EMI Management|Payment History|Payment Screenshot Upload|Pending Fee Calculation', ''],
          ['Reports Module', 'Batch-wise Student Count|Monthly Fee Collection|Pending Fee Reports|Student Performance|Aggregation Reports', '']
        ],
        test: ['Final Machine Test', 'Employee Management|Product Management|Order Management|Fee Management|Attendance Management', 'Students must independently implement one backend module without copying existing code.', 'Suggested modules'],
        qs: 'Explain your Backend Project Architecture.|Explain your Authentication Flow.|How do you Handle Errors Across the Application?|How do you Design MongoDB Relationships?|How do you Optimize Database Queries?|How do you Implement Pagination?|How do you Prevent Duplicate Records?|How do you Secure File Uploads?|How do you Handle Concurrent Payment Requests?|How do you Deploy and Monitor a Node.js Application?'
      }
    ];
    const objectives = [
      'Understand Node.js architecture and asynchronous programming.',
      'Develop RESTful APIs using Express.js.',
      'Perform CRUD operations using MongoDB.',
      'Write advanced MongoDB queries and aggregation pipelines.',
      'Design database schemas using Mongoose.',
      'Implement JWT authentication and role-based authorization.',
      'Develop secure and scalable backend applications.',
      'Perform API testing and debugging.',
      'Deploy backend applications to production environments.',
      'Build real-world backend projects independently.'
    ].map((text, i) => ({ n: i + 1, text, color: cols[i % 4] }));
    const outcomes = [
      'Design Node.js and Express.js backend architecture.',
      'Develop RESTful APIs.',
      'Perform MongoDB CRUD operations.',
      'Write complex MongoDB queries.',
      'Implement Aggregation Pipelines.',
      'Design Mongoose schemas and relationships.',
      'Implement JWT Authentication and RBAC.',
      'Develop secure backend applications.',
      'Upload files and integrate email services.',
      'Write unit and integration tests.',
      'Debug and optimize APIs.',
      'Deploy backend applications to production.'
    ].map((text, i) => ({ n: i + 1, text, color: cols[i % 4] }));
