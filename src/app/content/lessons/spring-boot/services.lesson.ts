import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'services',
  title: 'Services',
  level: 'intermediate',
  minutes: 14,
  summary: 'The service layer in Spring Boot: where business rules live, how services coordinate repositories and other services, why transaction boundaries belong here, and how to keep services small and testable.',

  definition: [
    'A service is a Spring bean (`@Service`) that implements a use case: it validates business rules, loads and changes domain objects through repositories and defines the transaction for the whole operation.',
  ],
  why: [
    'Without a service layer, rules end up duplicated in controllers, scheduled jobs and message listeners, and transactions do not cover complete operations.',
  ],
  internals: [
    '`@Service` is a `@Component` stereotype; Spring creates one singleton instance, so services must be stateless or hold only thread-safe collaborators.',
    'Annotating a public service method with `@Transactional` makes all repository calls in it share one transaction and one persistence context.',
    'Constructor injection with `final` fields makes dependencies explicit and lets tests construct the service with fakes.',
  ],
  syntax: [
    {
      title: 'A use-case method',
      level: 'beginner',
      language: 'java',
      code: `@Transactional
public OrderDto placeOrder(PlaceOrder cmd) { ... }`,
    },
  ],
  examples: [
    {
      title: 'A service with business rules',
      level: 'beginner',
      language: 'java',
      filename: 'AccountService.java',
      code: `import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;

class InsufficientFunds extends RuntimeException {
    InsufficientFunds(long id) { super("Account " + id + " has insufficient funds"); }
}

@Service
class AccountService {
    private final AccountRepository accounts;
    AccountService(AccountRepository accounts) { this.accounts = accounts; }

    @Transactional
    public void transfer(long fromId, long toId, BigDecimal amount) {
        if (amount.signum() <= 0) throw new IllegalArgumentException("Amount must be positive");
        Account from = accounts.findById(fromId).orElseThrow();
        Account to = accounts.findById(toId).orElseThrow();
        if (from.getBalance().compareTo(amount) < 0) throw new InsufficientFunds(fromId);
        from.setBalance(from.getBalance().subtract(amount));
        to.setBalance(to.getBalance().add(amount));
    }
}
// balances 100 and 0; transfer(1, 2, 30) then transfer(1, 2, 500)`,
      output: `after transfer(1, 2, 30): account 1 = 70, account 2 = 30
transfer(1, 2, 500): InsufficientFunds: Account 1 has insufficient funds (no change, transaction rolled back)`,
      steps: [
        'Both balance changes happen in one transaction: either both are saved or neither is.',
        'Managed entities are saved by dirty checking at commit; no `save` call is needed.',
        'The rule about sufficient funds lives in one place, whoever calls the service.',
      ],
    },
    {
      title: 'Coordinating collaborators',
      level: 'intermediate',
      language: 'java',
      filename: 'CheckoutService.java',
      code: `import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

record OrderPlaced(long orderId, String email) { }

@Service
class CheckoutService {
    private final InventoryService inventory;
    private final OrderRepository orders;
    private final ApplicationEventPublisher events;

    CheckoutService(InventoryService inventory, OrderRepository orders, ApplicationEventPublisher events) {
        this.inventory = inventory; this.orders = orders; this.events = events;
    }

    @Transactional
    public long checkout(Cart cart) {
        cart.lines().forEach(l -> inventory.reserve(l.sku(), l.quantity()));
        Order order = orders.save(Order.from(cart));
        events.publishEvent(new OrderPlaced(order.getId(), cart.email()));
        return order.getId();
    }
}

@org.springframework.stereotype.Component
class ConfirmationMailer {
    @org.springframework.transaction.event.TransactionalEventListener
    void on(OrderPlaced e) { System.out.println("mail order " + e.orderId() + " to " + e.email()); }
}`,
      output: `checkout succeeds   -> mail order 17 to asha@example.test   (after commit)
reserve throws      -> no order, no reservation, no mail`,
      steps: [
        '`InventoryService.reserve` joins the checkout transaction because the default propagation is `REQUIRED`.',
        'The email is sent by a `@TransactionalEventListener`, which runs after commit by default, so a rolled-back order never sends mail.',
        'Events decouple side effects from the core use case.',
      ],
    },
    {
      title: 'Testing a service without Spring',
      level: 'advanced',
      language: 'java',
      filename: 'AccountServiceTest.java',
      code: `import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.math.BigDecimal;
import java.util.Optional;

class AccountServiceTest {
    AccountRepository repo = mock(AccountRepository.class);
    AccountService service = new AccountService(repo);

    @Test
    void rejectsTransferAboveBalance() {
        when(repo.findById(1L)).thenReturn(Optional.of(new Account(1L, new BigDecimal("10"))));
        when(repo.findById(2L)).thenReturn(Optional.of(new Account(2L, BigDecimal.ZERO)));

        assertThatThrownBy(() -> service.transfer(1L, 2L, new BigDecimal("50")))
            .isInstanceOf(InsufficientFunds.class)
            .hasMessage("Account 1 has insufficient funds");
    }
}`,
      output: `AccountServiceTest > rejectsTransferAboveBalance() PASSED`,
      steps: [
        'Constructor injection means the test simply calls `new` with a mock.',
        'The test checks the business rule, not the transaction; transactional behaviour is covered by an integration test.',
        'Fast unit tests like this should cover every rule branch.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Service class OrderService { private Order current; }', note: 'Services are singletons shared by all requests; mutable fields cause data races between users.' },
    { code: '@Transactional on a controller method', note: 'Transactions belong to use cases in services, not to HTTP handling.' },
  ],
  realWorld: [
    'A checkout service reserves stock, creates the order and records the payment in one transaction, and is called from the REST controller and from a retry job.',
  ],
  mistakes: [
    { mistake: 'Calling one repository per controller method and putting rules in the controller.', fix: 'Move the use case into a service.' },
    { mistake: 'A `UserService` with forty methods.', fix: 'Split services by use case or sub-domain.' },
  ],
  bestPractices: [
    'One public method per use case, named after the business action (`placeOrder`, not `save`).',
    'Services return DTOs or domain results, not HTTP types.',
    'Throw domain exceptions (`OutOfStock`) and let the web layer map them to status codes.',
  ],
  interview: [
    { level: 'beginner', question: 'What belongs in the service layer?', answer: 'Use cases: business rules, orchestration of repositories and other services, transaction boundaries, domain events and security checks on business operations, independent of HTTP or messaging.' },
    { level: 'beginner', question: 'Why must Spring services be stateless?', answer: 'They are singletons used by many threads at once; request-specific data in fields would be shared and overwritten between concurrent requests.' },
    { level: 'intermediate', question: 'Why should transaction boundaries be on service methods?', answer: 'A use case often touches several repositories; one transaction around the service method makes the whole operation atomic, and controllers or repositories alone cannot see the full operation.' },
    { level: 'intermediate', question: 'Why is constructor injection preferred in services?', answer: 'Dependencies become explicit and final, the object is never partially initialised, circular dependencies show up immediately, and tests can create the service with `new`.' },
    { level: 'advanced', question: 'How should a service report a business error to the caller?', answer: 'With a specific domain exception or a result type; the web layer maps it to a status code with `@RestControllerAdvice`, so the service stays independent of HTTP.' },
    { level: 'scenario', question: 'Sending a confirmation email inside a transactional service method sometimes emails customers about orders that were rolled back. How do you fix it?', answer: 'Publish an event and handle it with `@TransactionalEventListener` after commit, or use an outbox table written in the same transaction and a separate sender, so email is sent only for committed orders.' },
    { level: 'production', question: 'A service class has grown to 2,000 lines with many dependencies. How do you refactor it?', answer: 'Identify use cases and sub-domains, extract cohesive services around them, move rules into domain objects where they belong, keep a thin facade if callers need it, and protect the change with tests first.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Transfer', task: 'Implement a transfer service with validation and a transaction.', expected: 'A failing rule leaves both balances unchanged.' },
    { level: 'intermediate', title: 'After commit', task: 'Send a notification only after commit using an event.', expected: 'A forced rollback sends nothing.' },
    { level: 'advanced', title: 'Unit test', task: 'Test every rule of a service with mocks or fakes.', expected: 'Tests run in under a second.' },
  ],
  quiz: [
    { question: 'Where should transaction boundaries usually be?', options: ['Controllers', 'Repositories', 'Service methods'], answer: 2, explanation: 'A use case spans several repository calls.' },
    { question: 'Why avoid mutable fields in a @Service?', options: ['It is a singleton shared by threads', 'It slows startup', 'Spring forbids fields'], answer: 0, explanation: 'Concurrent requests would share the state.' },
    { question: 'When does a @TransactionalEventListener run by default?', options: ['Immediately', 'After commit', 'Before commit'], answer: 1, explanation: 'AFTER_COMMIT is the default phase.' },
  ],
  diagrams: [],
};
