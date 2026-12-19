// Extracted verbatim (data literals only) from https://javasyllabustuc.vercel.app/ on 2026-12-18.
// The site is a client-rendered bundle; this is the 'raw' curriculum array from its inline data script.
    const raw = [
      {
        title: 'Java Fundamentals', focus: 'Java fundamentals',
        short: 'Write basic programs and solve beginner problems.',
        goal: 'Become comfortable with Java syntax, program execution, and basic problem-solving.',
        note: 'Calculator operations, number checks, factorial, prime check, reverse number, and menu-driven input.',
        outcome: 'Write basic Java programs independently and explain variables, conditions, loops, methods, arrays, and strings.',
        weeks: [
          ['Java Introduction and Setup', [
            'Day 1|What Java is, common use cases, key features, Java vs JavaScript, platform independence, source code to output.',
            'Day 2|JDK, JRE, JVM, .java and .class files, bytecode, compilation vs execution, basic JVM architecture.',
            'Day 3|Install JDK and IntelliJ IDEA; JAVA_HOME and PATH; run code with javac/java; main() method, System.out.println(), comments.',
            'Day 4|Variables, declaration, initialization, local/instance/static variables, naming conventions, scope.',
            'Day 5|Primitive types (byte, short, int, long, float, double, char, boolean), reference types, literals, default values.',
            'Day 6|Implicit conversion, explicit casting, widening/narrowing, integer division, common conversion errors.',
            'Day 7|Revision: write the first program without notes, 10 MCQs and 5 small coding exercises.'
          ]],
          ['Operators and Decision Making', [
            'Day 8|Arithmetic, assignment, relational, logical, unary, increment/decrement operators, precedence.',
            'Day 9|if, if-else, else-if ladder, nested if, combining conditions.',
            'Day 10|switch, case, break, default, fall-through, introduction to switch expressions.',
            'Day 11|for, while, do-while, nested loops, infinite loops, entry- vs exit-controlled loops.',
            'Day 12|break, continue, nested-loop control, number patterns.',
            'Day 13|Practice even/odd, positive/negative, largest of three, leap year, factorial, prime, table, reverse and palindrome number.',
            'Day 14|Weekly test: 10 theory questions, 5 number programs, 2 debugging problems.'
          ]],
          ['Methods and Arrays', [
            'Day 15|Method declaration/invocation, parameters, arguments, return types, void methods, method signatures.',
            'Day 16|Method overloading, pass-by-value, variable scope, reusable methods.',
            'Day 17|One-dimensional arrays, declaration, initialization, indexing, traversal, length, default values, out-of-bounds errors.',
            'Day 18|Array sum/average, maximum/minimum, linear search, reverse, second-largest, duplicates, frequency counting.',
            'Day 19|Two-dimensional and jagged arrays, matrix traversal, row/column operations, matrix addition.',
            'Day 20|Compile-time, runtime and logical errors; breakpoints, step over/into, inspecting variables.',
            'Day 21|Weekly test; solve 10 array/method problems and split solutions into reusable methods.'
          ]],
          ['Strings and Mini Project', [
            'Day 22|String class, literals, string pool, new String(), immutability, == vs equals().',
            'Day 23|length(), charAt(), substring(), contains(), indexOf(), replace(), split(), trim(), strip(), case conversion.',
            'Day 24|StringBuilder append/insert/delete/reverse; String vs StringBuilder vs StringBuffer.',
            'Day 25|Reverse string, palindrome, vowel/word count, character frequency, remove spaces, duplicate characters.',
            'Days 26–27|Build a menu-driven Calculator and Number Utility with validation.',
            'Days 28–30|Revise, solve 20 coding problems, and complete a Month 1 mock test.'
          ]]
        ]
      },
      {
        title: 'Object-Oriented Programming (OOP)', focus: 'Object-oriented programming',
        short: 'Build class-based console applications.',
        goal: 'Understand classes, objects, and the core principles used in Java applications.',
        outcome: 'Build class-based console applications and explain encapsulation, inheritance, polymorphism, abstraction, and interfaces.',
        weeks: [
          ['Classes, Objects and Constructors', [
            'Class and object; fields and methods; object creation and reference variables.',
            'Constructors: default and parameterized; constructor overloading; this keyword.',
            'Instance initialization, object state and behavior.',
            'Practice: Student, Employee, BankAccount and Product classes; initialize data using constructors.'
          ]],
          ['Encapsulation and Inheritance', [
            'Encapsulation, private fields, getters/setters, access modifiers: private, package-private/default, protected, public.',
            'Inheritance, extends, super keyword, parent-child relationships, method overriding.',
            'final classes and methods; why Java does not support multiple inheritance through classes.',
            'Practice: Person → Student, Employee → Manager, Account → SavingsAccount.'
          ]],
          ['Polymorphism and Abstraction', [
            'Compile-time and runtime polymorphism; overloading vs overriding.',
            'Upcasting and downcasting; abstract classes and abstract methods.',
            'Interfaces, implements, default and static interface methods.',
            'Abstract class vs interface; common contracts and interchangeable implementations.',
            'Practice: payment system, shape-area calculator, notification service.'
          ]],
          ['Other OOP Concepts and Project', [
            'static variables/methods, final keyword, Object class, toString(), equals() and hashCode() introduction.',
            'Packages, imports, composition vs inheritance, association, aggregation and composition.',
            'Basic UML class diagrams and class relationships.',
            'Build Student Management System with add, display, search, update and delete operations; include course and fee details.'
          ]]
        ]
      },
      {
        title: 'Core Java Advanced', focus: 'Exceptions, collections, generics, Java 8',
        short: 'Process and transform collections of data.',
        goal: 'Handle errors, work with collections, and use modern Java programming features.',
        outcome: 'Use collections and streams to solve common data-processing and coding-interview problems.',
        weeks: [
          ['Exception Handling and Packages', [
            'Exception hierarchy; checked vs unchecked exceptions.',
            'try, catch, finally, multiple catch blocks, throw vs throws.',
            'Custom exceptions and try-with-resources.',
            'Packages, imports and access control across packages.',
            'Practice: invalid age, insufficient balance, and invalid student ID exceptions.'
          ]],
          ['Collections Framework', [
            'Collection vs Collections; List, ArrayList, LinkedList.',
            'Set, HashSet, LinkedHashSet, TreeSet; Queue and Deque.',
            'Map, HashMap, LinkedHashMap, TreeMap.',
            'Iterator and ListIterator; Comparable vs Comparator.',
            'equals() and hashCode(); practice with List and Map.'
          ]],
          ['Generics and Java 8', [
            'Generics, generic classes/methods, bounded type parameters.',
            'Wildcards: ?, ? extends, ? super.',
            'Lambda expressions and functional interfaces.',
            'Predicate, Consumer, Supplier, Function, method references.',
            'Default and static interface methods.'
          ]],
          ['Stream API and Revision', [
            'Stream creation, filter(), map(), sorted(), distinct(), limit(), collect(), reduce().',
            'findFirst(), anyMatch(), allMatch(), groupingBy().',
            'Optional and Date/Time API.',
            'Employee data processing: filter by salary, group by department, find highest salary, sort and generate statistics.'
          ]]
        ]
      },
      {
        title: 'JVM, Multithreading, SQL and JDBC', focus: 'JVM, multithreading, SQL, JDBC',
        short: 'Connect Java applications to MySQL.',
        goal: 'Learn runtime basics, database queries, and Java-to-database connectivity.',
        outcome: 'Connect Java applications to MySQL and implement database CRUD operations safely.',
        weeks: [
          ['JVM and Multithreading', [
            'JVM memory basics, stack vs heap, garbage collection overview.',
            'Thread lifecycle; Thread class and Runnable interface.',
            'Thread creation, sleep(), join(), synchronization.',
            'Race conditions, deadlocks, ExecutorService introduction.',
            'Practice: run independent tasks and identify a shared-state race condition.'
          ]],
          ['MySQL Fundamentals', [
            'Databases, tables, SQL data types, primary and foreign keys, constraints.',
            'INSERT, SELECT, UPDATE, DELETE; WHERE and ORDER BY.',
            'Aggregate functions, GROUP BY, HAVING.',
            'INNER JOIN, LEFT JOIN, RIGHT JOIN; subqueries.',
            'Indexes, transactions, commit and rollback.'
          ]],
          ['JDBC', [
            'JDBC architecture and drivers; Connection, PreparedStatement, ResultSet.',
            'CRUD operations and mapping query results to Java objects.',
            'SQL injection prevention with PreparedStatement.',
            'Transactions, rollback and resource management with try-with-resources.'
          ]],
          ['Practical Project', [
            'Build Employee Management System using Java + JDBC + MySQL.',
            'Implement employee create/update/delete, search, department records and SQL queries.',
            'Add input validation and exception handling; document setup steps.'
          ]]
        ]
      },
      {
        title: 'Hibernate/JPA and Spring Core', focus: 'Hibernate/JPA and Spring Core',
        short: 'Understand ORM and dependency injection.',
        goal: 'Understand ORM, persistence, and dependency injection.',
        outcome: 'Explain ORM and JPA mappings, and understand how Spring injects application dependencies.',
        weeks: [
          ['Maven and ORM', [
            'Maven introduction, pom.xml, dependencies and build lifecycle.',
            'ORM concepts; JDBC vs ORM; Hibernate introduction; JPA vs Hibernate.'
          ]],
          ['JPA/Hibernate', [
            'Entity classes; @Entity, @Id, @GeneratedValue, @Column.',
            'Entity lifecycle and one-to-one, one-to-many, many-to-one, many-to-many relationships.'
          ]],
          ['Persistence and Querying', [
            'EntityManager basics and repository concept.',
            'JPQL, lazy vs eager loading, cascade types, transactions.',
            'Pagination and introduction to the N+1 query problem.'
          ]],
          ['Spring Core', [
            'Spring Framework, IoC container and Dependency Injection.',
            'Beans, @Component, @Service, @Repository, @Configuration, @Bean.',
            'Constructor injection, setter injection and bean lifecycle basics.',
            'Practice: manage Student records with Hibernate/JPA and understand Spring DI.'
          ]]
        ]
      },
      {
        title: 'Spring Boot and REST APIs', focus: 'Spring Boot REST APIs',
        short: 'Create a database-backed REST API.',
        goal: 'Build a database-backed REST API with a clean layered structure.',
        outcome: 'Create REST endpoints that validate input, persist data, and return appropriate responses.',
        weeks: [
          ['Spring Boot Setup', [
            'Spring Boot introduction, project creation and structure.',
            'Maven dependencies, application.properties, startup and embedded server.',
            'Auto-configuration and profiles introduction.'
          ]],
          ['REST API', [
            'HTTP request/response, REST principles, GET, POST, PUT, PATCH, DELETE.',
            '@RestController, @RequestMapping, @GetMapping, @PostMapping, @PutMapping, @DeleteMapping.',
            'Path variables, request parameters, request body and response status.'
          ]],
          ['Database Integration', [
            'Spring Data JPA and JpaRepository.',
            'Entity, DTO, Service and Repository layers.',
            'CRUD implementation, DTO mapping, MySQL configuration and integration.'
          ]],
          ['Validation and Error Handling', [
            'Bean Validation: @Valid, @NotBlank, @Email, @Size.',
            'Custom exceptions, @ControllerAdvice, @ExceptionHandler.',
            'Consistent API response structures and status codes.',
            'Project: complete Student Management REST API with MySQL.'
          ]]
        ]
      },
      {
        title: 'Advanced Spring Boot, Testing and Security', focus: 'Advanced APIs, testing, Spring Security, JWT',
        short: 'Secure and test application endpoints.',
        goal: 'Make APIs more robust, testable, and secure.',
        outcome: 'Build and test protected endpoints with role-based permissions and token-based authentication.',
        weeks: [
          ['API Development', [
            'Pagination, sorting, searching and filtering.',
            'Entity relationships, transaction management, service-layer validation.',
            'Logging, environment configuration and safe handling of secrets.'
          ]],
          ['Testing', [
            'JUnit fundamentals and unit testing.',
            'Mockito, mocks and dependency isolation.',
            'Service testing, controller testing and integration testing basics.'
          ]],
          ['Spring Security', [
            'Authentication vs authorization; SecurityFilterChain.',
            'Password encoding and BCrypt.',
            'UserDetailsService, roles, authorities and endpoint protection.'
          ]],
          ['JWT Authentication', [
            'JWT structure, login API, token generation and validation.',
            'Authentication filters, role-based authorization and token expiration.',
            'Practical: secure Student Management API with Admin and Faculty roles.'
          ]]
        ]
      },
      {
        title: 'Real-World Capstone Project', focus: 'Capstone project',
        short: 'Build institute-management backend modules.',
        goal: 'Build the TUC Institute Management System backend in Spring Boot + MySQL; integrate with an Angular frontend at a basic level if time permits.',
        outcome: 'A working capstone backend with core institute-management modules. Prioritize correct CRUD, database design, validation and security over adding too many features.',
        weeks: [
          ['Planning and Architecture', [
            'Write requirements and define user roles.',
            'Create database schema and ER diagram.',
            'Set up project structure, Git/GitHub repository and configuration.',
            'Design entity relationships and API endpoints.'
          ]],
          ['Core Modules', [
            'Student CRUD and batch management.',
            'Faculty management and student-batch relationships.',
            'DTOs, validation, search and pagination.'
          ]],
          ['Machine Tests and Fees', [
            'Machine test scheduling and student attendance status.',
            'Test results and result categories.',
            'Fee structure, multiple EMI/payment records and payment history.',
            'Role-based access; basic payment-screenshot file upload.'
          ]],
          ['Integration and Testing', [
            'JWT authentication and Admin/Faculty permissions.',
            'API testing with Postman; unit tests and exception handling.',
            'Test file upload and data validation.',
            'Connect basic Angular screens to backend APIs if time permits.'
          ]]
        ]
      },
      {
        title: 'Project Polish and Interview Preparation', focus: 'Project polish and interview preparation',
        short: 'Demonstrate, explain, test, and debug your project.',
        goal: 'Improve reliability and prepare to demonstrate your skills honestly in interviews.',
        outcome: 'A presentable project, GitHub portfolio, stronger fundamentals and interview practice. Completing this syllabus does not itself equal 1.5 years of production experience.',
        weeks: [
          ['Project Hardening', [
            'Input validation, consistent errors and security review.',
            'Database constraints, logging and configuration/secrets management.',
            'Pagination, query performance and improved test coverage.'
          ]],
          ['Deployment and Tools', [
            'Git branching, pull requests and clean commit history.',
            'Maven build, environment variables and deployment basics.',
            'Database backup basics, API documentation with OpenAPI/Swagger.',
            'Write README with setup, configuration and API examples.'
          ]],
          ['Java Interview Preparation', [
            'OOP, strings, immutability, collections internals and HashMap basics.',
            'equals()/hashCode(), exceptions, Java 8 Streams, JVM and multithreading.',
            'Coding problems and SQL joins/query exercises.'
          ]],
          ['Spring Boot Interview Preparation', [
            'IoC/DI, bean lifecycle, auto-configuration, REST APIs and JPA/Hibernate.',
            'Transactions, exception handling, Spring Security, JWT and testing.',
            'Project architecture, debugging scenarios and mock interviews.',
            'Practice explaining trade-offs and what you personally implemented.'
          ]]
        ]
      }
    ];
    const checklist = [
      'Requirements and user roles documented',
      'Database schema / ER diagram prepared',
      'Student module: create, read, update, delete, search',
      'Batch and faculty modules',
      'Machine tests and result tracking',
      'Fees and payment history',
      'Admin/Faculty role-based permissions',
      'JWT authentication and password hashing',
      'Validation and global exception handling',
      'Pagination and sorting',
      'Unit tests for important service methods',
      'Postman collection or OpenAPI documentation',
      'GitHub README with setup instructions',
      'Configuration and secrets kept out of source control',
      'Project explained in a short demo'
    ].map((text) => ({ text }));
