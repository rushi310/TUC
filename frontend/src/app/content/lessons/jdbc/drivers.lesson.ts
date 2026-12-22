import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'drivers',
  title: 'JDBC Drivers',
  level: 'intermediate',
  minutes: 15,
  summary: 'The four driver types, adding the PostgreSQL and MySQL driver with Maven, and what to look out for with versions.',

  definition: [
    'A JDBC driver translates the calls of the JDBC API into the protocol of a particular database.',
    'Historically, there are four types. Today, type 4 is used almost exclusively: pure Java that talks directly to the database.',
  ],
  why: [
    'The driver determines which database versions, data types and security mechanisms work. Many "database errors" are actually driver questions.',
  ],
  internals: [
    'Type 1: bridge to ODBC, removed from the JDK with Java 8. Type 2: native library of the manufacturer. Type 3: through an intermediate server. Type 4: directly over the network, in pure Java.',
    'The JAR contains the file `META-INF/services/java.sql.Driver` with the name of the driver class. This is how it is found.',
    'The driver is only needed at runtime, therefore the Maven scope `runtime` is appropriate.',
  ],
  syntax: [
    {
      title: 'PostgreSQL',
      level: 'beginner',
      language: 'xml',
      code: `<dependency>
  <groupId>org.postgresql</groupId>
  <artifactId>postgresql</artifactId>
  <version>42.7.7</version>
  <scope>runtime</scope>
</dependency>`,
    },
    {
      title: 'MySQL',
      level: 'intermediate',
      language: 'xml',
      code: `<dependency>
  <groupId>com.mysql</groupId>
  <artifactId>mysql-connector-j</artifactId>
  <version>9.3.0</version>
  <scope>runtime</scope>
</dependency>`,
    },
    {
      title: 'Listing the registered drivers',
      level: 'advanced',
      language: 'java',
      code: `DriverManager.drivers().forEach(d ->
    System.out.println(d.getClass().getName() + " " + d.getMajorVersion() + "." + d.getMinorVersion()));`,
    },
  ],
  examples: [
    {
      title: 'Project with a driver',
      level: 'beginner',
      language: 'xml',
      filename: 'pom.xml',
      code: `<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example</groupId>
  <artifactId>jdbc-demo</artifactId>
  <version>1.0.0</version>
  <properties>
    <maven.compiler.release>21</maven.compiler.release>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
      <version>42.7.7</version>
      <scope>runtime</scope>
    </dependency>
  </dependencies>
</project>`,
      output: `The driver is on the classpath when running, but cannot be imported in your code.`,
      steps: [
        '`runtime` prevents anyone from accidentally using `org.postgresql` classes directly.',
        'The version is an example. Look for the current one on Maven Central before you start.',
        'With Spring Boot as the parent, the line `<version>` is omitted.',
      ],
    },
    {
      title: 'Starting a database and checking the driver',
      level: 'intermediate',
      language: 'bash',
      filename: 'start-db.sh',
      code: `docker run --name shop-db -d -p 5432:5432 \\
  -e POSTGRES_DB=shop -e POSTGRES_USER=shop -e POSTGRES_PASSWORD="$DB_PASSWORD" \\
  postgres:17

docker exec shop-db pg_isready -U shop          # wait until the server is ready
./mvnw dependency:tree -Dincludes=org.postgresql`,
      output: `/var/run/postgresql:5432 - accepting connections
[INFO] \\- org.postgresql:postgresql:jar:42.7.7:runtime`,
      steps: [
        'The password comes from the environment variable `DB_PASSWORD` of your shell.',
        '`pg_isready` shows when the database accepts connections.',
        'The tree confirms the version and the scope of the driver.',
      ],
    },
    {
      title: 'How a driver is found',
      level: 'advanced',
      language: 'java',
      filename: 'DriverLookup.java',
      code: `import java.nio.file.*;
import java.net.*;
import java.sql.Driver;
import java.util.*;

public class DriverLookup {
    public static void main(String[] args) throws Exception {
        // Simulates a driver JAR: a directory with an entry for the ServiceLoader.
        Path jar = Files.createTempDirectory("driver");
        Path services = Files.createDirectories(jar.resolve("META-INF/services"));
        Path entry = Files.writeString(services.resolve("java.sql.Driver"), "com.example.MissingDriver\\n");

        try (URLClassLoader loader = new URLClassLoader(new URL[] {jar.toUri().toURL()})) {
            System.out.println("entry: " + Files.readString(entry).strip());
            Iterator<Driver> drivers = ServiceLoader.load(Driver.class, loader).iterator();
            try {
                while (drivers.hasNext()) System.out.println(drivers.next());
            } catch (ServiceConfigurationError e) {
                System.out.println("announced, but the class is missing");
            }
        }
        for (Path p : List.of(entry, services, services.getParent(), jar)) Files.delete(p);
    }
}`,
      output: `entry: com.example.MissingDriver
announced, but the class is missing`,
      runnable: true,
      steps: [
        'The text file in the JAR names the driver class. `DriverManager` uses the same mechanism.',
        'When building a "fat JAR", such files can overwrite each other. Then a driver is present but is not found.',
        'With the Maven Shade Plugin, the `ServicesResourceTransformer` merges them. Spring Boot JARs do not have this problem, because the libraries remain separate.',
      ],
    },
  ],
  lineByLine: [
    { code: '<groupId>mysql</groupId><artifactId>mysql-connector-java</artifactId>', note: 'The old coordinates. Since 8.0.31, the artifact is called `com.mysql:mysql-connector-j`.' },
  ],
  realWorld: [
    'With Spring Boot, you only state the driver without a version, since the version is managed by the BOM.',
  ],
  mistakes: [
    { mistake: 'Copying the JAR into the project by hand.', fix: 'Declare it as a dependency, so that the version is traceable.' },
    { mistake: 'Setting the scope `test` for the driver.', fix: 'The application then starts in the IDE in some cases, but not in production; use `runtime`.' },
    { mistake: 'Using H2 in tests and PostgreSQL in production.', fix: 'Syntax and locking differ; use the same database with Testcontainers.' },
  ],
  bestPractices: [
    'Keep the driver up to date; security problems are corrected there too.',
    'Test with the same database as in production, for example with Testcontainers, and not with H2 as a substitute.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a JDBC driver?', answer: 'A library that implements the interfaces of `java.sql` for one particular database and speaks its network protocol.' },
    { level: 'beginner', question: 'Which driver type is usual today?', answer: 'Type 4: entirely written in Java, without native libraries. It works on any operating system and only needs one JAR.' },
    { level: 'intermediate', question: 'Name the four driver types.', answer: 'Type 1 is the ODBC bridge, type 2 uses native libraries, type 3 an intermediate server, and type 4 speaks directly with the database in pure Java.' },
    { level: 'intermediate', question: 'Why does the driver get the scope `runtime`?', answer: 'The code only uses interfaces from the JDK. The scope keeps driver classes out of the compile classpath and prevents a dependency on one manufacturer.' },
    { level: 'advanced', question: 'How does the JVM find the driver without `Class.forName`?', answer: 'Through the `ServiceLoader`: the JAR contains the file `META-INF/services/java.sql.Driver` with the class name, and `DriverManager` loads it on first use.' },
    { level: 'scenario', question: 'A fat JAR contains two drivers, but only one works. What has happened?', answer: 'Both bring a file with the same name under `META-INF/services`, and one has overwritten the other during packaging. I have the files merged during the build.' },
    { level: 'production', question: 'A database upgrade is due. What do you check concerning the driver?', answer: 'I check the compatibility table of the manufacturer, update the driver first, test login methods, time zones and data types against the new version, and keep the old driver version ready for going back.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Adding a driver', task: 'Add the driver of your database to a Maven project and list it with `DriverManager.drivers()`.', expected: 'Class name and version appear without `Class.forName`.' },
    { level: 'intermediate', title: 'Two databases', task: 'Connect to two different databases in one program.', expected: 'Each connection reports its own product name, and the code is the same apart from the URL.' },
    { level: 'advanced', title: 'Testcontainers', task: 'Write a test that starts PostgreSQL in a container and runs `SELECT 1`.', expected: 'The test passes on any computer with Docker, without an installed database.' },
  ],
  quiz: [
    { question: 'Which driver type is written entirely in Java and connects directly?', options: ['Type 1', 'Type 2', 'Type 4'], answer: 2, explanation: 'Type 4 speaks the protocol of the database itself.' },
    { question: 'Where is the entry that announces the driver?', options: ['META-INF/services/java.sql.Driver', 'pom.xml', 'java.security'], answer: 0, explanation: 'The `ServiceLoader` reads this file from the driver JAR.' },
    { question: 'What does the Maven scope `runtime` do?', options: ['The library is missing in the package', 'The library is not available during compilation, but is when running', 'It only applies to tests'], answer: 1, explanation: 'This suits drivers, whose classes should not be used directly.' },
  ],
  diagrams: [],
};
