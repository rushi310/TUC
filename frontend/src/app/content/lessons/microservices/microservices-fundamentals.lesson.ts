import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'microservices-fundamentals',
  title: 'Microservices Fundamentals',
  level: 'advanced',
  minutes: 15,
  summary: 'What microservices are and when they pay off: bounded contexts, database per service, synchronous and asynchronous communication, independent deployment, and the real costs of distribution such as network failure, data consistency and operational overhead.',

  definition: [
    'A microservice architecture splits one application into small services that each own one business capability and its data, run in their own process and are deployed independently.',
    'Services talk over the network, synchronously through HTTP or gRPC, or asynchronously through a message broker such as Kafka.',
  ],
  why: [
    'Independent services let separate teams change, deploy and scale their part without coordinating one large release.',
    'The trade is complexity: every call can fail, data is spread across databases and debugging needs tracing. A modular monolith is often the better start.',
  ],
  internals: [
    'Boundaries follow bounded contexts from domain-driven design, for example Orders, Payments, Catalog. Splitting by technical layer creates chatty services.',
    'Database per service means no other service reads your tables. Others use your API or your events, which keeps schemas free to change.',
    'Cross-service operations cannot use one ACID transaction, so they use sagas and eventual consistency.',
    'Supporting infrastructure appears quickly: service discovery, an API gateway, central configuration, tracing, and resilience patterns.',
  ],
  syntax: [
    {
      title: 'A typical layout',
      level: 'beginner',
      language: 'text',
      code: `client -> api-gateway -> order-service   -> orders DB
                      -> catalog-service -> catalog DB
          order-service --(OrderPlaced event)--> kafka --> notification-service`,
    },
  ],
  examples: [
    {
      title: 'One service, one capability, one database',
      level: 'beginner',
      language: 'yaml',
      filename: 'order-service/application.yml',
      code: `spring:
  application:
    name: order-service
  datasource:
    url: jdbc:postgresql://orders-db:5432/orders
server:
  port: 8081`,
      steps: [
        '`spring.application.name` is the identity the service uses for discovery and tracing.',
        'The datasource points at a database only this service uses.',
        'Catalog data the order service needs is fetched through the catalog API or copied from catalog events.',
      ],
    },
    {
      title: 'Calling another service instead of its tables',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderService.java',
      code: `@Service
public class OrderService {
  private final CatalogClient catalog;     // HTTP client for catalog-service
  private final OrderRepository orders;    // this service's own table

  public OrderService(CatalogClient catalog, OrderRepository orders) {
    this.catalog = catalog;
    this.orders = orders;
  }

  public Order place(long productId, int quantity) {
    ProductView product = catalog.product(productId);   // network call
    if (!product.available()) throw new IllegalStateException("Out of stock");
    return orders.save(new Order(productId, quantity, product.price()));
  }
}`,
      steps: [
        'The order service never joins against catalog tables; it asks the owner.',
        'The price is copied into the order, because the order must keep the price that applied at purchase time.',
        'The network call can fail or be slow, which is why later lessons add timeouts and circuit breakers.',
      ],
    },
    {
      title: 'Why distributed calls need care',
      level: 'advanced',
      language: 'java',
      filename: 'Availability.java',
      runnable: true,
      code: `public class Availability {
  public static void main(String[] args) {
    double perService = 0.999; // 99.9% each
    int[] chains = {1, 3, 5, 10};
    for (int n : chains) {
      double combined = Math.pow(perService, n);
      double minutesDownPerMonth = (1 - combined) * 30 * 24 * 60;
      System.out.printf("%2d services in a chain: %.2f%% up, about %.0f min down per month%n",
          n, combined * 100, minutesDownPerMonth);
    }
  }
}`,
      output: ` 1 services in a chain: 99.90% up, about 43 min down per month
 3 services in a chain: 99.70% up, about 129 min down per month
 5 services in a chain: 99.50% up, about 216 min down per month
10 services in a chain: 99.00% up, about 430 min down per month`,
      steps: [
        'When a request needs every service in a chain, availabilities multiply.',
        'Ten services that are each 99.9% available give a request path that is only about 99% available.',
        'This is why designs avoid long synchronous chains and add caching, fallbacks and asynchronous events.',
      ],
    },
  ],
  lineByLine: [
    { code: 'spring.application.name: order-service', note: 'The logical name other services and the gateway use.' },
    { code: 'ProductView product = catalog.product(productId)', note: 'Data owned by another service is read through its API.' },
    { code: 'Math.pow(perService, n)', note: 'Serial dependencies multiply their failure probabilities.' },
  ],
  realWorld: [
    'E-commerce platforms with separate catalog, cart, order, payment and shipping services owned by different teams.',
    'Companies that start as a modular monolith and extract a service only when a part needs different scaling or release speed.',
  ],
  mistakes: [
    { mistake: 'Several services sharing one database schema.', fix: 'Give each service its own schema and share data through APIs or events.' },
    { mistake: 'Splitting into many tiny services on day one.', fix: 'Start with a modular monolith with clear module boundaries and extract services when there is a measured reason.' },
    { mistake: 'Long chains of synchronous calls for one user request.', fix: 'Reduce chain depth, cache, and move non-urgent work to events.' },
  ],
  bestPractices: [
    'Draw boundaries around business capabilities, not technical layers.',
    'Make every service independently deployable with its own pipeline.',
    'Add tracing, central logs and health checks before the second service goes live.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a microservice?', answer: 'A small, independently deployable service that owns one business capability and its own data and communicates with other services over the network.' },
    { level: 'beginner', question: 'What are the main advantages of microservices over a monolith?', answer: 'Independent deployment, independent scaling, team autonomy, fault isolation and freedom to choose technology per service.' },
    { level: 'intermediate', question: 'Why should each microservice own its own database?', answer: 'Shared tables couple services: a schema change in one breaks others and they can no longer deploy independently. Owning data keeps the contract at the API or event level.' },
    { level: 'intermediate', question: 'What is a modular monolith and why is it often recommended first?', answer: 'One deployable application split into modules with strict boundaries. It gives clean design without network calls and distributed data, and modules can be extracted later.' },
    { level: 'advanced', question: 'How do you keep data consistent across services without distributed transactions?', answer: 'Use sagas: a sequence of local transactions connected by events or commands, with compensating actions to undo earlier steps when a later step fails. The system becomes eventually consistent.' },
    { level: 'scenario', question: 'A team proposes splitting a 5-developer CRUD app into 12 microservices. What do you advise?', answer: 'Probably not. The team is too small to run 12 pipelines and on-call rotations, and there is no scaling need. Recommend a modular monolith and revisit when a module has a real reason to be separate.' },
    { level: 'production', question: 'A checkout request touches six services and is slow at peak. How do you find the cause?', answer: 'Use distributed tracing to see the time spent in each hop, check for sequential calls that could run in parallel or be cached, and look at per-service latency percentiles and saturation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find the boundaries', task: 'List the bounded contexts of an online course platform and the data each owns.', expected: 'No data is owned by two contexts.' },
    { level: 'intermediate', title: 'Split one module', task: 'Extract catalog from a monolith into its own Spring Boot service with its own database.', expected: 'The monolith reads catalog data only through the new API.' },
    { level: 'advanced', title: 'Availability budget', task: 'Model the availability of your checkout path and propose two changes that remove synchronous hops.', expected: 'A before and after calculation with the reasoning.' },
  ],
  quiz: [
    { question: 'What should microservice boundaries follow?', options: ['Database tables', 'Business capabilities', 'Programming languages'], answer: 1, explanation: 'Boundaries around business capabilities keep related changes inside one service.' },
    { question: 'What replaces a cross-service ACID transaction?', options: ['A saga', 'A bigger database', 'A shared cache'], answer: 0, explanation: 'A saga chains local transactions with compensating steps.' },
    { question: 'Five services at 99.9% each in a chain give roughly…', options: ['99.9%', '99.5%', '95%'], answer: 1, explanation: '0.999 to the power 5 is about 0.995.' },
  ],
  diagrams: [],
};
