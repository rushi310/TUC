import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'maven',
  title: 'Maven',
  level: 'intermediate',
  minutes: 30,
  summary: 'The build tool of most Java projects: `pom.xml`, dependencies and scopes, lifecycle, plugins and the wrapper.',

  definition: [
    'Maven describes a project declaratively in the file `pom.xml` and takes over compilation, testing, packaging and the download of libraries.',
    'Each artifact is uniquely identified by its coordinates: `groupId`, `artifactId` and `version`.',
  ],
  why: [
    'Without a build tool, everyone would have to collect JAR files by hand, including the JARs that these need in turn.',
    'Maven follows conventions: anyone who knows one Maven project finds their way around the next one.',
  ],
  internals: [
    'Maven loads dependencies from a repository, usually Maven Central, and stores them locally in `~/.m2/repository`.',
    'Dependencies of dependencies (transitive) are included automatically. If there are several versions, the one with the shortest path in the tree wins; with the same length, the first one declared.',
    'The lifecycle `default` consists of ordered phases. A call such as `mvn package` runs all phases before it: `validate`, `compile`, `test`, `package`.',
    'The work itself is done by goals of plugins that are bound to phases, for example `surefire:test` to `test`.',
  ],
  syntax: [
    {
      title: 'Standard directories',
      level: 'beginner',
      language: 'text',
      code: `my-app/
├── pom.xml
├── mvnw, mvnw.cmd, .mvn/wrapper/
└── src/
    ├── main/java          application code
    ├── main/resources     application.properties, templates
    └── test/java          tests`,
    },
    {
      title: 'A dependency with a scope',
      level: 'intermediate',
      language: 'xml',
      code: `<dependency>
  <groupId>org.junit.jupiter</groupId>
  <artifactId>junit-jupiter</artifactId>
  <version>\${junit.version}</version>
  <scope>test</scope>
</dependency>`,
    },
    {
      title: 'Examining the tree',
      level: 'advanced',
      language: 'bash',
      code: `./mvnw dependency:tree -Dincludes=com.fasterxml.jackson.core
./mvnw dependency:analyze
./mvnw help:effective-pom`,
    },
  ],
  examples: [
    {
      title: 'A complete small pom.xml',
      level: 'beginner',
      language: 'xml',
      filename: 'pom.xml',
      code: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>

  <groupId>com.example</groupId>
  <artifactId>greeter</artifactId>
  <version>1.0.0-SNAPSHOT</version>
  <packaging>jar</packaging>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    <junit.version>5.11.4</junit.version>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>\${junit.version}</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
</project>`,
      output: `With \`mvn package\`, the file target/greeter-1.0.0-SNAPSHOT.jar is created.`,
      steps: [
        'The first three entries are the coordinates. `SNAPSHOT` identifies a version under development that may still change.',
        '`maven.compiler.release` determines the language version and the available API of the JDK.',
        'JUnit has the scope `test`: it is available for tests but is not a runtime dependency of the application.',
      ],
    },
    {
      title: 'Phases and what they do',
      level: 'intermediate',
      language: 'bash',
      filename: 'build.sh',
      code: `./mvnw clean                     # deletes target/
./mvnw compile                   # compiles src/main/java
./mvnw test                      # additionally compiles and runs the unit tests
./mvnw package                   # additionally creates the JAR
./mvnw verify                    # additionally integration tests and checks
./mvnw install                   # additionally copies the JAR to ~/.m2/repository

./mvnw test -Dtest=GreeterTest#greets     # only one test method
./mvnw package -DskipTests                # tests are compiled but not run
./mvnw -pl shop-api -am verify            # only one module and the modules it needs`,
      output: `Each command also runs all the earlier phases of the default lifecycle.`,
      steps: [
        '`clean` belongs to its own lifecycle, so it must be stated separately.',
        'For CI, `verify` is the right choice: it checks everything without changing the local repository.',
        '`-Dmaven.test.skip=true` would not even compile the tests; `-DskipTests` finds at least compile errors.',
      ],
    },
    {
      title: 'Central versions and a plugin',
      level: 'advanced',
      language: 'xml',
      filename: 'pom.xml',
      code: `<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example</groupId>
  <artifactId>shop</artifactId>
  <version>1.0.0</version>
  <packaging>pom</packaging>

  <modules>
    <module>shop-core</module>
    <module>shop-api</module>
  </modules>

  <dependencyManagement>
    <dependencies>
      <dependency>
        <groupId>org.junit</groupId>
        <artifactId>junit-bom</artifactId>
        <version>5.11.4</version>
        <type>pom</type>
        <scope>import</scope>
      </dependency>
    </dependencies>
  </dependencyManagement>

  <build>
    <plugins>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-enforcer-plugin</artifactId>
        <version>3.5.0</version>
        <executions>
          <execution>
            <id>rules</id>
            <goals><goal>enforce</goal></goals>
            <configuration>
              <rules>
                <requireJavaVersion><version>[21,)</version></requireJavaVersion>
                <dependencyConvergence/>
              </rules>
            </configuration>
          </execution>
        </executions>
      </plugin>
    </plugins>
  </build>
</project>`,
      output: `The build stops if Java is older than 21 or if two versions of the same library collide.`,
      steps: [
        '`dependencyManagement` only determines versions. A module still has to declare the dependency, but without a version.',
        'The BOM supplies versions of all JUnit artifacts that fit together.',
        'The enforcer goal binds itself to the phase `validate` by default, so errors are shown at the very beginning.',
      ],
    },
  ],
  lineByLine: [
    { code: '<scope>provided</scope>', note: 'Needed for compilation, but supplied by the runtime environment, for example the servlet API in an external Tomcat.' },
    { code: '<scope>runtime</scope>', note: 'Not needed for compilation, only at runtime. Typical for JDBC drivers.' },
    { code: '<exclusions>', note: 'Removes a transitive dependency. Use it only if the tree really shows a conflict, and document the reason.' },
  ],
  realWorld: [
    'Every CI pipeline of a Java team calls `./mvnw verify`. Spring Boot projects are created with Maven or Gradle.',
  ],
  mistakes: [
    { mistake: 'Committing the directory `target/`.', fix: 'It belongs in `.gitignore`; it is created anew with every build.' },
    { mistake: 'Solving a `NoSuchMethodError` by guessing versions.', fix: 'Look at `dependency:tree -Dverbose` and set the correct version in `dependencyManagement`.' },
    { mistake: 'Using version ranges or `LATEST`.', fix: 'The build is then no longer repeatable; state fixed versions and update them deliberately.' },
  ],
  bestPractices: [
    'Commit the Maven Wrapper so that everyone uses the same Maven version.',
    'Manage versions centrally in `dependencyManagement` or through a BOM (bill of materials), such as that of Spring Boot.',
    'Never write passwords into the `pom.xml`. They belong in `~/.m2/settings.xml` or in environment variables.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the `pom.xml`?', answer: 'The Project Object Model: the description of a Maven project with coordinates, dependencies, properties and build configuration. Maven reads it and derives all steps from it.' },
    { level: 'beginner', question: 'What are the coordinates of an artifact?', answer: '`groupId`, `artifactId` and `version`. With them, every library is clearly identified in a repository.' },
    { level: 'intermediate', question: 'Explain the scopes `compile`, `provided`, `runtime` and `test`.', answer: '`compile` is the default and applies everywhere. `provided` is missing in the package, `runtime` is only needed when running, and `test` only for tests.' },
    { level: 'intermediate', question: 'What is the difference between `package`, `verify` and `install`?', answer: '`package` creates the JAR. `verify` also runs integration tests and checks. `install` additionally places the artifact in the local repository for other projects on the same machine.' },
    { level: 'advanced', question: 'How does Maven resolve version conflicts?', answer: 'With "nearest wins": the version with the shortest path in the dependency tree. With the same distance, the first declaration counts. `dependencyManagement` overrides this.' },
    { level: 'scenario', question: 'A build works locally, but in CI a dependency is not found. What do you check?', answer: 'Whether the artifact is only available locally through `install`, whether CI has access to the private repository, and whether the settings contain credentials. An empty local repository with `-Dmaven.repo.local` reproduces the error.' },
    { level: 'production', question: 'How do you handle a report of a vulnerability in a transitive library?', answer: 'I look in the tree to see who brings it in, raise the direct dependency or pin the secure version in `dependencyManagement`, run the tests and set up an automatic check for such reports.' },
  ],
  assignments: [
    { level: 'beginner', title: 'New project', task: 'Create a Maven project with one class and one JUnit test and run `verify`.', expected: 'The test appears in the output, and the JAR is in `target/`.' },
    { level: 'intermediate', title: 'Finding a conflict', task: 'Add two libraries that need different versions of the same artifact and examine the tree.', expected: 'You can state which version was chosen and why, and force the other one with `dependencyManagement`.' },
    { level: 'advanced', title: 'Wrapper', task: 'Add the wrapper with `mvn wrapper:wrapper` and build with `./mvnw verify`.', expected: 'The build works on a computer without Maven installed, as long as a JDK is available.' },
  ],
  quiz: [
    { question: 'Which scope does a JDBC driver usually get?', options: ['test', 'runtime', 'provided'], answer: 1, explanation: 'The code only uses the interfaces from `java.sql`; the driver is only needed when the program is running.' },
    { question: 'Which phases does `mvn package` run?', options: ['Only package', 'compile and package, without tests', 'All phases up to and including package'], answer: 2, explanation: 'A phase always includes all the earlier ones in the same lifecycle, including `test`.' },
    { question: 'What does `dependencyManagement` do?', options: ['It determines versions without adding the dependency', 'It adds all libraries to every module', 'It downloads sources'], answer: 0, explanation: 'A module must declare the dependency itself, but can omit the version.' },
  ],
  diagrams: [],
};
