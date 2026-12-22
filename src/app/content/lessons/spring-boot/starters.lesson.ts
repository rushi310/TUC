import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'starters',
  title: 'Starters',
  level: 'intermediate',
  minutes: 14,
  summary: 'Spring Boot starters as curated dependency sets: what the web, data-jpa, validation and security starters bring, how dependency management keeps versions compatible, and how to inspect and trim the dependency tree.',

  definition: [
    'A starter is a dependency descriptor such as `spring-boot-starter-web` that pulls in a consistent set of libraries for one capability; it contains no code itself.',
    'Dependency management through `spring-boot-starter-parent` or the `spring-boot-dependencies` BOM fixes versions of hundreds of libraries tested together.',
  ],
  why: [
    'Choosing and aligning library versions by hand leads to conflicts and runtime errors such as `NoSuchMethodError`; starters and the BOM remove that work.',
  ],
  internals: [
    'Adding a starter puts libraries on the classpath, which in turn triggers matching auto-configuration.',
    '`starter-web` brings Spring MVC, Jackson, Tomcat and validation is separate (`starter-validation`) since Boot 2.3.',
    '`starter-security` secures every endpoint by default as soon as it is added.',
  ],
  syntax: [
    {
      title: 'Swapping Tomcat for Jetty',
      level: 'advanced',
      language: 'xml',
      code: `<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-web</artifactId>
  <exclusions>
    <exclusion><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-tomcat</artifactId></exclusion>
  </exclusions>
</dependency>
<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-jetty</artifactId></dependency>`,
    },
  ],
  examples: [
    {
      title: 'A typical REST service pom',
      level: 'beginner',
      language: 'xml',
      filename: 'pom.xml',
      code: `<parent>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-parent</artifactId>
  <version>3.5.0</version>
</parent>
<properties><java.version>21</java.version></properties>
<dependencies>
  <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId></dependency>
  <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-data-jpa</artifactId></dependency>
  <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-validation</artifactId></dependency>
  <dependency><groupId>org.postgresql</groupId><artifactId>postgresql</artifactId><scope>runtime</scope></dependency>
  <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-test</artifactId><scope>test</scope></dependency>
</dependencies>`,
      output: `$ ./mvnw -q dependency:tree -Dincludes=org.postgresql,com.zaxxer
[INFO] +- org.springframework.boot:spring-boot-starter-data-jpa:jar:3.5.0:compile
[INFO] |  \\- com.zaxxer:HikariCP:jar:6.3.0:compile
[INFO] \\- org.postgresql:postgresql:jar:42.7.5:runtime`,
      steps: [
        'No dependency except the parent has a version: the parent manages them.',
        'The JPA starter brings HikariCP and Hibernate; the driver is `runtime` because code only uses JDBC interfaces.',
        'Exact versions depend on the Boot version you choose; the output shows the idea, not fixed numbers.',
      ],
    },
    {
      title: 'Using the BOM without the parent',
      level: 'intermediate',
      language: 'xml',
      filename: 'pom.xml',
      code: `<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-dependencies</artifactId>
      <version>3.5.0</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>`,
      output: `Starters can now be declared without versions, while the project keeps its own company parent POM.`,
      steps: [
        'Organisations often have their own parent POM; importing the BOM gives the same version management.',
        'Without the Boot parent, plugin configuration such as `spring-boot-maven-plugin` executions must be set up explicitly.',
        'Gradle uses the `org.springframework.boot` and `io.spring.dependency-management` plugins or a platform dependency.',
      ],
    },
    {
      title: 'Investigating a version conflict',
      level: 'advanced',
      language: 'text',
      filename: 'terminal',
      code: `$ ./mvnw dependency:tree -Dverbose -Dincludes=com.fasterxml.jackson.core`,
      output: `[INFO] +- org.springframework.boot:spring-boot-starter-web:jar:3.5.0:compile
[INFO] |  \\- com.fasterxml.jackson.core:jackson-databind:jar:2.19.0:compile
[INFO] \\- com.acme:legacy-client:jar:1.4:compile
[INFO]    \\- (com.fasterxml.jackson.core:jackson-databind:jar:2.9.10:compile - omitted for conflict with 2.19.0)`,
      steps: [
        'A third-party library asked for an old Jackson version; Maven chose the managed one.',
        'If `legacy-client` really needs 2.9 APIs, it fails at runtime with `NoSuchMethodError`; upgrade or replace the library rather than downgrading Jackson.',
        'Version numbers here are illustrative; read your own tree.',
      ],
    },
  ],
  lineByLine: [
    { code: '<artifactId>spring-boot-starter-web</artifactId><version>2.7.0</version>', note: 'Mixing Boot versions breaks compatibility. Remove the version.' },
    { code: 'Adding spring-boot-starter-security to try it out', note: 'Every endpoint immediately requires authentication.' },
  ],
  realWorld: [
    'A REST service uses `web`, `data-jpa`, `validation`, `security` and `actuator` starters plus the PostgreSQL driver and Flyway.',
  ],
  mistakes: [
    { mistake: 'Expecting validation annotations to work with only `starter-web`.', fix: 'Add `spring-boot-starter-validation`.' },
    { mistake: 'Downgrading a managed library to silence a conflict.', fix: 'Fix the library that needs the old version.' },
  ],
  bestPractices: [
    'Add only the starters you use and check `dependency:tree` after adding one.',
    'Override a managed version with a property such as `<postgresql.version>` only to fix a known bug or vulnerability.',
    'Use `starter-test` in test scope; it includes JUnit 5, AssertJ, Mockito and Spring Test.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a Spring Boot starter?', answer: 'A dependency descriptor that groups the libraries for one capability, such as web or JPA, with compatible versions, so one dependency gives a working set and triggers the matching auto-configuration.' },
    { level: 'beginner', question: 'What is the role of `spring-boot-starter-parent`?', answer: 'It imports the Boot dependency BOM for version management and configures plugins, Java version, resource filtering and encoding defaults.' },
    { level: 'intermediate', question: 'How can you use Boot\'s dependency management without its parent POM?', answer: 'Import `spring-boot-dependencies` with type `pom` and scope `import` in `dependencyManagement`, then configure the Boot Maven plugin yourself.' },
    { level: 'intermediate', question: 'Which starters would you choose for a secured REST API with a relational database?', answer: '`starter-web`, `starter-data-jpa`, `starter-validation`, `starter-security`, `starter-actuator`, a JDBC driver such as PostgreSQL in runtime scope, Flyway, and `starter-test` in test scope.' },
    { level: 'advanced', question: 'How do you override a version managed by Boot and when is it justified?', answer: 'Set the corresponding property, such as `<jackson-bom.version>`, or declare the version explicitly. It is justified for a security fix or a bug fix not yet in a Boot release, and should be removed after the next Boot upgrade.' },
    { level: 'scenario', question: 'After adding a library, the application fails with `NoSuchMethodError`. What do you do?', answer: 'Inspect `dependency:tree -Dverbose` to find two versions of the same library, see which one wins, and align them, usually by upgrading the library that depends on the older version.' },
    { level: 'production', question: 'A security scan reports a vulnerable transitive dependency in production. How do you respond?', answer: 'Check whether the vulnerable code path is used, upgrade Spring Boot to a patch release that includes the fix, or override that one managed version temporarily, rebuild, test and document the override for removal later.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Starter inventory', task: 'List what `starter-web` brings with `dependency:tree`.', expected: 'Tomcat, Spring MVC and Jackson appear.' },
    { level: 'intermediate', title: 'Jetty swap', task: 'Replace Tomcat with Jetty and confirm in the startup log.', expected: 'The log shows Jetty started.' },
    { level: 'advanced', title: 'BOM import', task: 'Convert a project from the Boot parent to a BOM import.', expected: 'The build and tests still pass.' },
  ],
  quiz: [
    { question: 'Why do starters in a Boot project usually have no version?', options: ['Versions are optional in Maven', 'The Boot BOM manages them', 'They are always latest'], answer: 1, explanation: 'Versions come from dependency management.' },
    { question: 'Which starter is needed for `@Valid` with Bean Validation?', options: ['starter-web', 'starter-json', 'starter-validation'], answer: 2, explanation: 'It brings Hibernate Validator.' },
    { question: 'What happens right after adding starter-security?', options: ['Nothing until configured', 'All endpoints require authentication', 'Only actuator is secured'], answer: 1, explanation: 'Boot applies a secure default.' },
  ],
  diagrams: ['spring-boot-lifecycle'],
};
