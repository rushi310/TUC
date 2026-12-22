import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'spring-boot-fundamentals',
  title: 'Spring Boot Fundamentals',
  level: 'intermediate',
  minutes: 16,
  summary: 'What Spring Boot adds on top of Spring: opinionated defaults, starters, auto-configuration, an embedded server and a single executable jar, plus how a project is created, laid out and started.',

  definition: [
    'Spring Boot is a layer over the Spring Framework that configures an application from the libraries on its classpath and runs it as a standalone process with an embedded web server.',
  ],
  why: [
    'Plain Spring needs a lot of explicit configuration and an external servlet container; Boot removes that setup so a team can go from an empty folder to a running, production-ready service in minutes.',
  ],
  internals: [
    '`SpringApplication.run` creates the `ApplicationContext`, loads `application.properties`/`yaml` and environment variables, applies auto-configuration, starts the embedded Tomcat and publishes `ApplicationReadyEvent`.',
    'The build plugin repackages the application into a fat jar containing dependencies and a launcher, so `java -jar app.jar` is enough to run it.',
    'Spring Boot 3 requires Java 17 or later and uses Jakarta EE 9+ (`jakarta.*` packages) instead of `javax.*`.',
  ],
  syntax: [
    {
      title: 'The main class',
      level: 'beginner',
      language: 'java',
      code: `@SpringBootApplication
public class OrdersApplication {
    public static void main(String[] args) { SpringApplication.run(OrdersApplication.class, args); }
}`,
    },
  ],
  examples: [
    {
      title: 'A first web application',
      level: 'beginner',
      language: 'java',
      filename: 'src/main/java/com/example/hello/HelloApplication.java',
      code: `package com.example.hello;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@SpringBootApplication
public class HelloApplication {
    public static void main(String[] args) {
        SpringApplication.run(HelloApplication.class, args);
    }
}

@RestController
class HelloController {
    @GetMapping("/hello")
    String hello(@RequestParam(defaultValue = "world") String name) {
        return "Hello, " + name + "!";
    }
}`,
      output: `$ ./mvnw spring-boot:run
... Tomcat started on port 8080 (http) with context path '/'
... Started HelloApplication in 1.4 seconds
$ curl "localhost:8080/hello?name=Asha"
Hello, Asha!`,
      steps: [
        'Generate the project at start.spring.io with the "Spring Web" dependency, Java 21 and Maven.',
        '`@SpringBootApplication` turns on component scanning, so `HelloController` in the same package is found.',
        '`spring-boot:run` starts the embedded Tomcat; no server installation is needed. Startup time varies.',
      ],
    },
    {
      title: 'Project structure',
      level: 'intermediate',
      language: 'text',
      filename: 'project layout',
      code: `orders-service/
├── pom.xml                         build file, parent spring-boot-starter-parent
├── mvnw, mvnw.cmd, .mvn/           Maven wrapper: same Maven version for everyone
├── src/main/java/com/example/orders/
│   ├── OrdersApplication.java      main class in the root package
│   ├── order/                      feature package: controller, service, repository, entity
│   └── config/                     configuration classes
├── src/main/resources/
│   ├── application.yml             configuration
│   ├── db/migration/               Flyway scripts
│   └── static/, templates/         web assets (only for server-rendered apps)
└── src/test/java/com/example/orders/
    └── OrdersApplicationTests.java context-loads test`,
      output: `$ ./mvnw package
[INFO] BUILD SUCCESS
$ ls target/*.jar
target/orders-service-0.0.1-SNAPSHOT.jar`,
      steps: [
        'Packages under `com.example.orders` are scanned because the main class sits at that root.',
        'Grouping by feature (`order/`) keeps related classes together as the application grows.',
        '`mvnw package` runs the tests and builds the executable jar in `target/`.',
      ],
    },
    {
      title: 'Running the jar and reacting to startup',
      level: 'advanced',
      language: 'java',
      filename: 'StartupReport.java',
      code: `package com.example.orders.config;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
class StartupReport {
    private final Environment env;
    StartupReport(Environment env) { this.env = env; }

    @EventListener(ApplicationReadyEvent.class)
    void ready() {
        System.out.println("orders-service ready on port " + env.getProperty("local.server.port")
            + " with profiles " + java.util.Arrays.toString(env.getActiveProfiles()));
    }
}`,
      output: `$ java -jar target/orders-service-0.0.1-SNAPSHOT.jar --server.port=9090 --spring.profiles.active=dev
... Tomcat started on port 9090 (http)
orders-service ready on port 9090 with profiles [dev]`,
      steps: [
        'Command-line arguments override properties from files, so one jar runs in every environment.',
        '`ApplicationReadyEvent` fires after the server has started, the right moment for warm-up work.',
        '`local.server.port` holds the real port, also useful when `server.port=0` picks a random one in tests.',
      ],
    },
  ],
  lineByLine: [
    { code: 'import javax.persistence.Entity;', note: 'Spring Boot 3 uses Jakarta: `jakarta.persistence.Entity`.' },
    { code: 'Main class in com.example, controllers in org.example.web', note: 'The controllers are outside the scanned packages and never registered.' },
  ],
  realWorld: [
    'A team creates an orders service with Spring Initializr, adds the web and JPA starters and deploys the jar into a container image the same day.',
  ],
  mistakes: [
    { mistake: 'Adding version numbers to every starter.', fix: 'The parent POM or BOM manages compatible versions.' },
    { mistake: 'Deploying a WAR to an external Tomcat out of habit.', fix: 'The executable jar with an embedded server is simpler to run and to containerise.' },
  ],
  bestPractices: [
    'Put the main class in the root package so component scanning covers every sub-package.',
    'Let the Boot BOM manage dependency versions; override a version only when you must.',
    'Generate projects with Spring Initializr instead of copying old build files.',
  ],
  interview: [
    { level: 'beginner', question: 'What problems does Spring Boot solve compared with plain Spring?', answer: 'It removes most manual configuration through auto-configuration and starters, manages compatible dependency versions, embeds the web server and packages everything as one runnable jar with production features like health checks.' },
    { level: 'beginner', question: 'What does `@SpringBootApplication` combine?', answer: '`@SpringBootConfiguration` (a `@Configuration`), `@EnableAutoConfiguration` and `@ComponentScan` of the package of the annotated class and its sub-packages.' },
    { level: 'intermediate', question: 'What happens when `SpringApplication.run` is called?', answer: 'It determines the application type, prepares the `Environment` from property sources, creates the application context, applies auto-configuration, refreshes the context creating beans, starts the embedded server, runs `CommandLineRunner`s and publishes `ApplicationReadyEvent`.' },
    { level: 'intermediate', question: 'Why is an embedded server useful?', answer: 'The application controls its server version and configuration, runs anywhere Java runs with `java -jar`, and fits container images and cloud platforms without installing and managing a separate application server.' },
    { level: 'advanced', question: 'How does an executable Spring Boot jar load its dependencies?', answer: 'The Boot Maven or Gradle plugin repackages the jar with dependencies in `BOOT-INF/lib` and classes in `BOOT-INF/classes`; a launcher class set as `Main-Class` creates a class loader for these nested jars and then calls the real main class.' },
    { level: 'scenario', question: 'A new controller returns 404 although the code looks correct. What do you check first?', answer: 'Whether the controller\'s package is inside the main class\'s package so component scanning finds it, whether it is annotated `@RestController`, and the startup log or `/actuator/mappings` to see if the mapping was registered.' },
    { level: 'production', question: 'The service starts slowly in production. How do you investigate?', answer: 'Use the startup actuator endpoint or `BufferingApplicationStartup` to see which beans take long, check for slow network calls in constructors, database migrations and connection checks, and consider lazy initialisation only where it is safe.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hello service', task: 'Create a project with Initializr and add a `/hello` endpoint with a name parameter.', expected: 'curl returns a greeting with the name.' },
    { level: 'intermediate', title: 'Package and run', task: 'Build the jar and run it on port 9090 with a command-line argument.', expected: 'The application answers on port 9090.' },
    { level: 'advanced', title: 'Startup hook', task: 'Log the active profiles and port when the application is ready.', expected: 'One log line appears after Tomcat starts.' },
  ],
  quiz: [
    { question: 'Where should the main class be placed?', options: ['In any package', 'In the root package of the application', 'In a separate module'], answer: 1, explanation: 'Component scanning starts from its package.' },
    { question: 'Which namespace does Spring Boot 3 use for persistence annotations?', options: ['javax', 'org.hibernate', 'jakarta'], answer: 2, explanation: 'Boot 3 moved to Jakarta EE.' },
    { question: 'What does `java -jar app.jar` need to run a Boot web app?', options: ['Only a Java runtime', 'An installed Tomcat', 'A WAR deployment'], answer: 0, explanation: 'The server is embedded in the jar.' },
  ],
  diagrams: ['spring-boot-lifecycle'],
};
