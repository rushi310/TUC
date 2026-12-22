import { DomainSyllabus } from '../../core/models/curriculum.models';
import { m, t } from './builder';

/**
 * Built from the TUC Java Developer 9-Month Syllabus (https://javasyllabustuc.vercel.app/),
 * extracted verbatim in docs/references/java-syllabus.reference.js.
 * Every reference week is mapped through `src` tags; topics not in the reference are industry additions.
 */

export const CORE_JAVA: DomainSyllabus = {
  id: 'core-java',
  intro:
    'Core Java takes you from your first program to confident object-oriented and functional Java. It follows Months 1–3 of the TUC Java syllabus day by day and adds the modern Java features (records, sealed types, pattern matching) that current codebases use. Recommended JDK: 25 for practice; learn Java 8 features and recognise Java 17/21 projects.',
  audience: 'Beginners with no prior Java knowledge. Plan 2–3 hours a day: concept, hands-on coding, exercises, revision.',
  prerequisites: ['No prior Java knowledge required'],
  outcomes: [
    'Write Java programs independently and explain variables, conditions, loops, methods, arrays and strings',
    'Build class-based console applications using encapsulation, inheritance, polymorphism, abstraction and interfaces',
    'Use collections and streams to solve data-processing and coding-interview problems',
    'Explain HashMap internals, equals()/hashCode() and immutability in interviews',
  ],
  modules: [
    m(1, 'Java Introduction and Setup', { level: 'beginner', hours: 14, out: ['Install the JDK and run programs with javac/java', 'Explain JDK, JRE, JVM and bytecode'], src: ['TUC Java · Month 1, Week 1 (Days 1–7)'] }, [
      t('Introduction to Java', 'What Java is|Common use cases|Key features|Java vs JavaScript|Platform independence|Source code to output'),
      t('JDK, JRE and JVM', '.java and .class files|Bytecode|Compilation vs execution|Basic JVM architecture', { id: 'jdk-jre-jvm' }),
      t('Setup and First Program', 'Install JDK and IntelliJ IDEA|JAVA_HOME and PATH|Run code with javac/java|main() method|System.out.println()|Comments'),
      t('Variables', 'Declaration and initialization|Local, instance and static variables|Naming conventions|Scope'),
      t('Data Types', 'Primitive types: byte, short, int, long, float, double, char, boolean|Reference types|Literals|Default values'),
      t('Type Casting', 'Implicit conversion|Explicit casting|Widening and narrowing|Integer division|Common conversion errors'),
      t('Week 1 Revision', 'Write the first program without notes|10 MCQs|5 small coding exercises'),
    ]),
    m(2, 'Operators and Decision Making', { level: 'beginner', hours: 14, pre: ['Java Introduction and Setup'], out: ['Solve beginner number problems with conditions and loops'], src: ['TUC Java · Month 1, Week 2 (Days 8–14)'] }, [
      t('Operators', 'Arithmetic and assignment|Relational and logical|Unary, increment and decrement|Operator precedence'),
      t('Conditional Statements', 'if and if-else|else-if ladder|Nested if|Combining conditions'),
      t('Switch Statements and Expressions', 'switch, case, break, default|Fall-through|Switch expressions and arrow labels|yield'),
      t('Loops', 'for, while, do-while|Nested loops|Infinite loops|Entry- vs exit-controlled loops'),
      t('break and continue', 'Loop control|Nested-loop control|Labelled break|Number patterns'),
      t('Number Programs', 'Even/odd and positive/negative|Largest of three|Leap year|Factorial and prime|Multiplication table|Reverse and palindrome number'),
      t('Week 2 Test', '10 theory questions|5 number programs|2 debugging problems'),
    ]),
    m(3, 'Methods and Arrays', { level: 'beginner', hours: 14, pre: ['Operators and Decision Making'], out: ['Write reusable methods and solve array problems', 'Debug with breakpoints'], src: ['TUC Java · Month 1, Week 3 (Days 15–21)'] }, [
      t('Methods', 'Declaration and invocation|Parameters and arguments|Return types and void|Method signatures'),
      t('Method Overloading and Pass-by-Value', 'Overloading rules|Java is always pass-by-value|Passing references|Variable scope|Reusable methods'),
      t('Arrays', 'One-dimensional arrays|Declaration and initialization|Indexing and traversal|length|Default values|ArrayIndexOutOfBoundsException'),
      t('Array Problems', 'Sum and average|Maximum and minimum|Linear search|Reverse|Second largest|Duplicates and frequency counting'),
      t('Two-Dimensional and Jagged Arrays', 'Matrix traversal|Row and column operations|Matrix addition|Jagged arrays'),
      t('Debugging Java Programs', 'Compile-time, runtime and logical errors|Breakpoints|Step over and step into|Inspecting variables', { id: 'debugging' }),
      t('Week 3 Test', 'Solve 10 array/method problems|Split solutions into reusable methods'),
    ]),
    m(4, 'Strings and Month 1 Project', { level: 'beginner', hours: 16, pre: ['Methods and Arrays'], out: ['Manipulate strings efficiently', 'Ship a menu-driven console project'], src: ['TUC Java · Month 1, Week 4 (Days 22–30)'] }, [
      t('Strings', 'String class and literals|String pool|new String()|Immutability|== vs equals()'),
      t('String Methods', 'length(), charAt(), substring()|contains(), indexOf(), replace()|split(), trim(), strip()|Case conversion'),
      t('StringBuilder and StringBuffer', 'append, insert, delete, reverse|String vs StringBuilder vs StringBuffer|Thread safety and performance'),
      t('String Problems', 'Reverse string and palindrome|Vowel and word count|Character frequency|Remove spaces|Duplicate characters'),
      t('Mini Project: Calculator and Number Utility', 'Menu-driven program with Scanner|Input validation|Reusable methods', { id: 'mini-project-calculator' }),
      t('Month 1 Revision and Mock Test', 'Solve 20 coding problems|Month 1 mock test'),
    ]),
    m(5, 'Classes, Objects and Constructors', { level: 'beginner', hours: 10, pre: ['Strings and Month 1 Project'], out: ['Model real entities as classes'], src: ['TUC Java · Month 2, Week 1'] }, [
      t('Classes and Objects', 'Class vs object|Fields and methods|Object creation|Reference variables'),
      t('Constructors', 'Default and parameterized constructors|Constructor overloading|Constructor chaining with this()'),
      t('this Keyword', 'Referring to current object|Resolving shadowing|Passing this', { id: 'this-keyword' }),
      t('Object State and Behavior', 'Instance initialization|Initializer blocks|Practice: Student, Employee, BankAccount and Product classes'),
    ]),
    m(6, 'Encapsulation and Inheritance', { level: 'beginner', hours: 10, pre: ['Classes, Objects and Constructors'], out: ['Protect object state and reuse behaviour through inheritance'], src: ['TUC Java · Month 2, Week 2'] }, [
      t('Encapsulation', 'Private fields|Getters and setters|Validation in setters|Immutable classes'),
      t('Access Modifiers', 'private|package-private (default)|protected|public'),
      t('Inheritance', 'extends|Parent-child relationships|super keyword|Constructor execution order|Why no multiple inheritance through classes'),
      t('Method Overriding', 'Rules of overriding|@Override|Covariant return types'),
      t('final Keyword', 'final variables, methods and classes'),
      t('Inheritance Practice', 'Person → Student|Employee → Manager|Account → SavingsAccount'),
    ]),
    m(7, 'Polymorphism and Abstraction', { level: 'intermediate', hours: 10, pre: ['Encapsulation and Inheritance'], out: ['Program to interfaces with interchangeable implementations'], src: ['TUC Java · Month 2, Week 3'] }, [
      t('Polymorphism', 'Compile-time polymorphism|Runtime polymorphism and dynamic dispatch|Overloading vs overriding'),
      t('Upcasting and Downcasting', 'Implicit upcasting|Explicit downcasting|instanceof and pattern matching'),
      t('Abstraction', 'Abstract classes|Abstract methods|Template methods'),
      t('Interfaces', 'implements|Default and static interface methods|Multiple interfaces|Functional interfaces preview'),
      t('Abstract Class vs Interface', 'State vs contract|Common contracts|Choosing between them'),
      t('Polymorphism Practice', 'Payment system|Shape-area calculator|Notification service'),
    ]),
    m(8, 'Other OOP Concepts and Project', { level: 'intermediate', hours: 12, pre: ['Polymorphism and Abstraction'], out: ['Build the Student Management System console project'], src: ['TUC Java · Month 2, Week 4'] }, [
      t('static Members', 'static variables|static methods|static blocks|static vs instance'),
      t('Object Class', 'toString()|equals() and hashCode() introduction|getClass()'),
      t('Packages and Imports', 'Package naming|import and static import|Access across packages'),
      t('Composition vs Inheritance', 'Association|Aggregation|Composition|Favour composition'),
      t('UML Class Diagrams', 'Classes and relationships|Multiplicity|Reading UML'),
      t('Project: Student Management System', 'Add, display, search, update, delete|Course and fee details|Layered console design', { id: 'student-management-system' }),
    ]),
    m(9, 'Exception Handling', { level: 'intermediate', hours: 8, pre: ['Other OOP Concepts and Project'], out: ['Handle and design exceptions correctly'], src: ['TUC Java · Month 3, Week 1'] }, [
      t('Exception Hierarchy', 'Throwable, Error, Exception|Checked vs unchecked|RuntimeException'),
      t('try, catch and finally', 'Multiple catch blocks|Multi-catch|finally semantics'),
      t('throw vs throws', 'Throwing exceptions|Declaring exceptions|Exception propagation'),
      t('Custom Exceptions', 'Designing exception classes|Practice: invalid age, insufficient balance, invalid student ID'),
      t('try-with-resources', 'AutoCloseable|Suppressed exceptions'),
    ]),
    m(10, 'Collections Framework', { level: 'intermediate', hours: 14, pre: ['Exception Handling'], out: ['Choose the right collection and explain its internals'], src: ['TUC Java · Month 3, Week 2', 'TUC Java · Month 9, Week 3 (collections internals)'] }, [
      t('Collection vs Collections', 'Collection interface hierarchy|Collections utility class'),
      t('List, ArrayList and LinkedList', 'Dynamic arrays vs linked nodes|Complexity|When to use each', { id: 'list' }),
      t('Set, HashSet, LinkedHashSet and TreeSet', 'Uniqueness|Ordering|Sorted sets', { id: 'set' }),
      t('Queue and Deque', 'Queue operations|ArrayDeque|PriorityQueue'),
      t('Map, HashMap, LinkedHashMap and TreeMap', 'Key-value storage|Ordering guarantees|Navigable maps', { id: 'map' }),
      t('HashMap Internals', 'Buckets and hashing|Index calculation|Collisions|Treeification (Java 8+)|Load factor and resizing', { level: 'advanced' }),
      t('Iterator and ListIterator', 'Iteration protocol|Fail-fast iterators|ConcurrentModificationException'),
      t('Comparable vs Comparator', 'Natural ordering|Custom comparators|Comparator.comparing chains'),
      t('equals() and hashCode()', 'The contract|Breaking HashMap with bad hashCode|Records generate both', { id: 'equals-and-hashcode' }),
    ]),
    m(11, 'Generics', { level: 'intermediate', hours: 6, pre: ['Collections Framework'], out: ['Write type-safe reusable classes and methods'], src: ['TUC Java · Month 3, Week 3'] }, [
      t('Generic Classes and Methods', 'Type parameters|Generic methods|Type inference and diamond'),
      t('Bounded Type Parameters', '<T extends Number>|Multiple bounds'),
      t('Wildcards', '?|? extends (producer)|? super (consumer)|PECS'),
      t('Type Erasure', 'What remains at runtime|Limitations of generics'),
    ]),
    m(12, 'Java 8 and Functional Programming', { level: 'intermediate', hours: 14, pre: ['Generics'], out: ['Process and transform collections with lambdas and streams'], src: ['TUC Java · Month 3, Week 3', 'TUC Java · Month 3, Week 4'] }, [
      t('Lambda Expressions', 'Syntax|Effectively final captures|Lambdas vs anonymous classes'),
      t('Functional Interfaces', '@FunctionalInterface|Predicate, Consumer, Supplier, Function|BiFunction and UnaryOperator'),
      t('Method References', 'Static, instance, arbitrary-object and constructor references'),
      t('Default and Static Interface Methods', 'Evolving interfaces|Diamond conflicts'),
      t('Stream API', 'Stream creation|filter(), map(), sorted(), distinct(), limit()|collect() and reduce()|findFirst(), anyMatch(), allMatch()|groupingBy()|Lazy evaluation'),
      t('Optional', 'Avoiding null|map, orElse, orElseThrow|Misuses of Optional'),
      t('Date and Time API', 'LocalDate, LocalDateTime, ZonedDateTime|Duration and Period|Formatting'),
      t('Employee Data Processing', 'Filter by salary|Group by department|Find highest salary|Sort and generate statistics'),
    ]),
    m(13, 'Modern Java (17–25)', { level: 'advanced', hours: 6, pre: ['Java 8 and Functional Programming'], out: ['Read and write modern Java idioms'], src: ['Industry addition: version guidance from TUC Java syllabus'] }, [
      t('var and Text Blocks', 'Local variable type inference|Multi-line strings'),
      t('Records', 'Immutable data carriers|Compact constructors|Records vs Lombok'),
      t('Sealed Classes', 'permits|Exhaustive hierarchies'),
      t('Pattern Matching', 'instanceof patterns|Switch patterns|Record patterns'),
      t('Enums', 'Enum constants|Fields and methods|EnumMap and EnumSet'),
    ]),
  ],
};

export const ADVANCED_JAVA: DomainSyllabus = {
  id: 'advanced-java',
  intro:
    'Advanced Java explains what happens under the hood — the JVM, memory and garbage collection, class loading — and how to write correct concurrent code. It finishes with reflection, annotations, I/O, design patterns and SOLID, the foundations Spring is built on.',
  audience: 'Learners who have finished Core Java and want interview-grade understanding of runtime and concurrency.',
  prerequisites: ['Core Java (all modules)'],
  outcomes: [
    'Explain JVM architecture, memory areas and garbage collection',
    'Write thread-safe code with synchronization, executors and CompletableFuture',
    'Use reflection and annotations the way frameworks do',
    'Apply SOLID and common design patterns in real code',
  ],
  modules: [
    m(1, 'JVM and Memory', { level: 'advanced', hours: 10, pre: ['Core Java'], out: ['Describe how the JVM loads, verifies and executes code', 'Diagnose memory problems'], src: ['TUC Java · Month 4, Week 1', 'TUC Java · Month 1, Day 2'] }, [
      t('JVM Architecture', 'Class loader subsystem|Runtime data areas|Execution engine: interpreter and JIT|Native interface', { level: 'advanced' }),
      t('JRE and JDK', 'What each contains|Tools in the JDK|Choosing a distribution'),
      t('Memory Management', 'Heap and its generations|Metaspace|Object allocation|OutOfMemoryError types'),
      t('Stack and Heap', 'Stack frames and local variables|Objects on the heap|StackOverflowError'),
      t('Garbage Collection', 'Reachability and GC roots|Generational collection|G1, ZGC and Parallel GC|GC tuning basics'),
      t('Class Loading', 'Loading, linking, initialization|Bootstrap, platform and application loaders|Parent delegation'),
    ]),
    m(2, 'Multithreading', { level: 'advanced', hours: 12, pre: ['JVM and Memory'], out: ['Create and coordinate threads safely'], src: ['TUC Java · Month 4, Week 1'] }, [
      t('Multithreading', 'Process vs thread|Thread lifecycle|Thread class and Runnable|sleep() and join()'),
      t('Synchronization', 'synchronized methods and blocks|Intrinsic locks|volatile|Happens-before'),
      t('Race Conditions and Deadlocks', 'Shared-state race conditions|Deadlock conditions|Avoiding deadlocks|Practice: identify a race condition'),
      t('Inter-thread Communication', 'wait(), notify(), notifyAll()|Producer–consumer'),
    ]),
    m(3, 'Concurrency Utilities', { level: 'advanced', hours: 10, pre: ['Multithreading'], out: ['Use high-level concurrency APIs'], src: ['TUC Java · Month 4, Week 1 (ExecutorService introduction)'] }, [
      t('Concurrency', 'java.util.concurrent overview|Locks and ReentrantLock|Atomic variables|Concurrent collections'),
      t('ExecutorService', 'Thread pools|submit vs execute|Future|Shutting down executors'),
      t('CompletableFuture', 'supplyAsync|thenApply, thenCompose, thenCombine|Error handling|allOf and anyOf'),
      t('Virtual Threads', 'Project Loom|When virtual threads help|Pinning pitfalls'),
    ]),
    m(4, 'Reflection, Annotations and I/O', { level: 'advanced', hours: 10, pre: ['Concurrency Utilities'], out: ['Understand framework mechanics and file I/O'] }, [
      t('Reflection', 'Class objects|Inspecting fields and methods|Invoking methods|Costs and risks'),
      t('Annotations', 'Built-in annotations|Retention and target|Custom annotations|Processing at runtime'),
      t('File Handling', 'java.io vs java.nio|Files and Path|Reading and writing text|Buffered I/O'),
      t('Serialization', 'Serializable|serialVersionUID|transient|Security risks|JSON alternatives'),
    ]),
    m(5, 'Build Tools', { level: 'intermediate', hours: 4, pre: ['Core Java'], out: ['Build projects with Maven'], src: ['TUC Java · Month 5, Week 1', 'TUC Java · Month 9, Week 2'] }, [
      t('Maven', 'pom.xml|Dependencies and scopes|Build lifecycle|Plugins|Maven wrapper'),
    ]),
    m(6, 'Design and Clean Code', { level: 'advanced', hours: 10, pre: ['Core Java'], out: ['Write maintainable, well-designed Java'] }, [
      t('SOLID Principles', 'Single responsibility|Open/closed|Liskov substitution|Interface segregation|Dependency inversion'),
      t('Design Patterns', 'Singleton|Factory and Builder|Strategy|Observer|Decorator|Template method|DAO and Repository'),
      t('Clean Code', 'Naming|Small methods|Avoiding side effects|Refactoring|Code review checklist'),
      t('Advanced Java Concepts', 'Immutability|Inner, nested and anonymous classes|Memory leaks in Java|Performance profiling'),
    ]),
  ],
};

export const JDBC: DomainSyllabus = {
  id: 'jdbc',
  intro:
    'JDBC is the standard API for talking to relational databases from Java. Every ORM — Hibernate, Spring Data JPA — is built on it. You will write safe, transactional data-access code and build the Employee Management System from the TUC syllabus.',
  audience: 'Core Java learners who have practised basic SQL.',
  prerequisites: ['Core Java: Exception Handling and Collections', 'SQL & Databases: queries and joins'],
  outcomes: [
    'Connect Java applications to MySQL/PostgreSQL',
    'Implement CRUD safely with PreparedStatement',
    'Manage transactions and resources correctly',
    'Explain connection pooling and the DAO pattern',
  ],
  modules: [
    m(1, 'JDBC Fundamentals', { level: 'intermediate', hours: 8, pre: ['SQL & Databases'], out: ['Execute queries from Java'], src: ['TUC Java · Month 4, Week 3'] }, [
      t('Database Connectivity', 'JDBC architecture|Driver manager|Connection URLs'),
      t('JDBC Drivers', 'Driver types|Adding the MySQL/PostgreSQL driver with Maven', { id: 'drivers' }),
      t('Connection', 'DriverManager.getConnection|Closing connections|Configuration'),
      t('Statement', 'executeQuery vs executeUpdate|Why Statement is unsafe with user input'),
      t('PreparedStatement', 'Placeholders|Setting parameters|Precompilation|SQL injection prevention'),
      t('ResultSet', 'Cursor navigation|Reading columns|Mapping rows to Java objects'),
    ]),
    m(2, 'Reliable Data Access', { level: 'intermediate', hours: 8, pre: ['JDBC Fundamentals'], out: ['Write transactional, leak-free data access'], src: ['TUC Java · Month 4, Week 3'] }, [
      t('CRUD with JDBC', 'Insert, select, update, delete|Generated keys|Batch updates', { id: 'crud' }),
      t('Transactions', 'Auto-commit|commit and rollback|Savepoints|Isolation levels from JDBC'),
      t('Resource Management', 'try-with-resources for Connection, Statement, ResultSet|Avoiding leaks'),
      t('Connection Pooling', 'Why pools exist|HikariCP|Pool sizing'),
      t('DAO Pattern', 'Separating data access|DAO interfaces and implementations|Towards repositories'),
    ]),
    m(3, 'Project: Employee Management System', { level: 'intermediate', hours: 12, pre: ['Reliable Data Access'], out: ['Ship a JDBC + MySQL console application'], src: ['TUC Java · Month 4, Week 4'] }, [
      t('Employee Management System', 'Employee create/update/delete|Search|Department records|SQL queries|Input validation and exception handling|Documented setup steps', { id: 'employee-management-system' }),
    ]),
  ],
};
