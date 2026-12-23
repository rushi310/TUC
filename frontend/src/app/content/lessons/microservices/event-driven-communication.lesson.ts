import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'event-driven-communication',
  title: 'Event-Driven Communication',
  level: 'advanced',
  minutes: 17,
  summary: 'Design services that communicate through events: events versus commands, choreography and orchestration, sagas with compensating actions, the transactional outbox for reliable publishing, idempotent consumers, schema evolution and eventual consistency.',

  definition: [
    'In event-driven communication a service publishes an event, a fact that something happened such as `OrderPlaced`, and other services react to it without the publisher knowing who they are.',
    'A command asks a specific service to do something (`ChargePayment`); an event announces a completed fact. Events are named in the past tense.',
  ],
  why: [
    'Publishers and consumers can be deployed, scaled and taken down independently, and new consumers can be added without changing the publisher.',
    'The price is eventual consistency: for a short time different services hold different views, and the user experience must allow for that.',
  ],
  internals: [
    'Choreography: each service listens and reacts, with no central coordinator. Orchestration: one service sends commands and tracks a workflow’s state.',
    'A saga is a sequence of local transactions. If a later step fails, earlier steps are undone with compensating actions, such as releasing reserved stock.',
    'The dual-write problem: saving to the database and publishing to Kafka are two systems, and one can fail after the other succeeds.',
    'The transactional outbox fixes it: write the event to an `outbox` table in the same transaction as the business change, and let a relay (a poller or CDC tool such as Debezium) publish it.',
  ],
  syntax: [
    {
      title: 'An event contract',
      level: 'beginner',
      language: 'json',
      code: `{
  "eventId": "6c1f8e0a-0b7e-4b7f-9e55-2a7c4b1d9f01",
  "type": "OrderPlaced",
  "version": 1,
  "occurredAt": "2026-12-23T10:15:00Z",
  "data": { "orderId": "order-7", "customerId": "c-19", "amount": 2998 }
}`,
    },
  ],
  examples: [
    {
      title: 'Choreographed order flow',
      level: 'beginner',
      language: 'text',
      code: `order-service      -> OrderPlaced
inventory-service  <- OrderPlaced     -> StockReserved | StockRejected
payment-service    <- StockReserved   -> PaymentCompleted | PaymentFailed
order-service      <- PaymentCompleted -> order CONFIRMED
inventory-service  <- PaymentFailed   -> release stock (compensation)
order-service      <- PaymentFailed   -> order CANCELLED`,
      steps: [
        'No service calls another directly; each reacts to the events it cares about.',
        'When payment fails, inventory compensates by releasing the reserved stock.',
        'Choreography suits short flows; with many steps an orchestrator makes the flow easier to follow.',
      ],
    },
    {
      title: 'Transactional outbox',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderService.java',
      code: `@Service
public class OrderService {
  private final OrderRepository orders;
  private final OutboxRepository outbox;
  private final ObjectMapper json;

  // constructor omitted

  @Transactional
  public Order place(PlaceOrder cmd) throws JsonProcessingException {
    Order order = orders.save(Order.from(cmd));
    outbox.save(new OutboxEvent(UUID.randomUUID(), "OrderPlaced", order.getId(),
        json.writeValueAsString(new OrderPlaced(order.getId(), order.getAmount()))));
    return order;   // both rows commit together, or neither does
  }
}

@Component
public class OutboxRelay {
  // repository, template and constructor omitted

  @Scheduled(fixedDelay = 500)
  @Transactional
  public void publish() {
    for (OutboxEvent e : outbox.findTop100ByPublishedFalseOrderByCreatedAt()) {
      kafka.send("orders", e.aggregateId(), e.payload()).join();
      e.markPublished();
    }
  }
}`,
      steps: [
        'The order and its event are saved in one database transaction, so an event is never lost or invented.',
        'The relay publishes unpublished rows and marks them; a crash after sending but before marking republishes, so consumers must be idempotent.',
        'Change data capture tools can replace the poller by reading the database log.',
      ],
    },
    {
      title: 'A saga with compensation',
      level: 'advanced',
      language: 'java',
      filename: 'Saga.java',
      runnable: true,
      code: `import java.util.*;

public class Saga {
  record Step(String name, boolean succeeds, String compensation) {}

  static void run(List<Step> steps) {
    Deque<Step> done = new ArrayDeque<>();
    for (Step s : steps) {
      if (s.succeeds()) {
        System.out.println("OK   " + s.name());
        done.push(s);
      } else {
        System.out.println("FAIL " + s.name());
        while (!done.isEmpty()) System.out.println("UNDO " + done.pop().compensation());
        System.out.println("saga cancelled");
        return;
      }
    }
    System.out.println("saga completed");
  }

  public static void main(String[] args) {
    run(List.of(
        new Step("create order (PENDING)", true, "cancel order"),
        new Step("reserve stock", true, "release stock"),
        new Step("charge card", false, "refund card"),
        new Step("schedule shipment", true, "cancel shipment")));
  }
}`,
      output: `OK   create order (PENDING)
OK   reserve stock
FAIL charge card
UNDO release stock
UNDO cancel order
saga cancelled`,
      steps: [
        'Each successful step is pushed onto a stack together with how to undo it.',
        'When the card charge fails, completed steps are compensated in reverse order.',
        'Compensation is a new business action, such as a refund or a cancellation, not a database rollback.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Transactional ... outbox.save(...)', note: 'The event row commits atomically with the business change.' },
    { code: 'kafka.send(...).join(); e.markPublished();', note: 'Publish first, then mark; a crash in between causes a harmless duplicate.' },
    { code: 'done.pop().compensation()', note: 'Undo completed steps in reverse order.' },
  ],
  realWorld: [
    'Order, inventory, payment and shipping services coordinated by events in online shops.',
    'Banking systems that publish account events through an outbox for audit and downstream ledgers.',
  ],
  mistakes: [
    { mistake: 'Saving to the database and then calling `kafka.send` in the same method, assuming both succeed.', fix: 'Use a transactional outbox so the event is written in the same transaction.' },
    { mistake: 'Putting entire entities or internal fields into events.', fix: 'Publish a deliberate contract with only the facts consumers need, plus id, type and version.' },
    { mistake: 'Breaking event schemas without warning.', fix: 'Evolve schemas compatibly: add optional fields, version events, and keep old consumers working.' },
  ],
  bestPractices: [
    'Name events as past-tense facts and include a unique id and timestamp.',
    'Make every consumer idempotent.',
    'Show users pending states such as “Payment processing” instead of pretending the system is instantly consistent.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between an event and a command?', answer: 'An event states a fact that already happened and can have many consumers. A command asks one specific service to perform an action and may be rejected.' },
    { level: 'beginner', question: 'What does eventual consistency mean?', answer: 'After a change, other services may briefly hold old data, but if no new changes occur they all converge to the same state.' },
    { level: 'intermediate', question: 'What is the difference between choreography and orchestration in sagas?', answer: 'In choreography each service reacts to events with no coordinator. In orchestration a central orchestrator sends commands and tracks the saga state, which is easier to follow for long flows.' },
    { level: 'intermediate', question: 'What is a compensating action?', answer: 'A business operation that semantically undoes an earlier completed step, such as refunding a payment or releasing reserved stock, because a distributed rollback is not possible.' },
    { level: 'advanced', question: 'What is the dual-write problem and how does the transactional outbox solve it?', answer: 'Writing to a database and a broker are two separate operations, so one can succeed while the other fails. The outbox stores the event in the same database transaction and a relay publishes it later.' },
    { level: 'scenario', question: 'Customers occasionally get confirmation emails for orders that do not exist. What is likely wrong?', answer: 'The event is published before or outside the database transaction, and the transaction then rolls back. Move publishing to an outbox written in the same transaction.' },
    { level: 'production', question: 'You need to add a required field to a widely consumed event. How do you roll it out?', answer: 'Add it as optional first or in a new version, update consumers to handle both, deploy producers that send it, and only then make it required or retire the old version.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Event catalogue', task: 'Define the events and their payloads for an order flow.', expected: 'Past-tense names with id, type, version and minimal data.' },
    { level: 'intermediate', title: 'Outbox', task: 'Implement the outbox table and relay for order creation.', expected: 'Killing the app between save and publish loses no events.' },
    { level: 'advanced', title: 'Saga', task: 'Build a choreographed saga across order, inventory and payment with compensation.', expected: 'A failed payment releases stock and cancels the order.' },
  ],
  quiz: [
    { question: 'Which name is an event?', options: ['ChargeCard', 'CardCharged', 'ChargeCardNow'], answer: 1, explanation: 'Events are facts in the past tense.' },
    { question: 'What solves the dual-write problem?', options: ['Transactional outbox', 'Bigger timeout', 'Two-phase commit in the browser'], answer: 0, explanation: 'The outbox writes the event in the same transaction as the business data.' },
    { question: 'How are completed saga steps undone?', options: ['Database rollback', 'Compensating actions', 'They cannot be'], answer: 1, explanation: 'Each step has a business-level compensation.' },
  ],
  diagrams: [],
};
