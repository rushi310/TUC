import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'design-patterns',
  title: 'Design Patterns',
  level: 'advanced',
  minutes: 45,
  summary: 'Proven solutions with names: singleton, factory, builder, strategy, observer, decorator, template method, DAO and repository, in modern Java.',

  definition: [
    'A design pattern describes a recurring problem and a tried and tested structure for solving it. It is not finished code but a template.',
    'The catalogue of the "Gang of Four" (1994) divides 23 patterns into creational, structural and behavioural ones.',
  ],
  why: [
    'With the name, a whole idea can be conveyed: "this is a decorator around the repository" replaces a long explanation.',
    'Frameworks are full of them. Anyone who knows the patterns understands Spring, Hibernate and the JDK faster.',
  ],
  internals: [
    'Creation: singleton, factory, builder. They decide who creates an object and how.',
    'Structure: decorator, adapter, proxy. They assemble objects without changing them.',
    'Behaviour: strategy, observer, template method. They distribute tasks among objects.',
    'Lambdas shorten many patterns: a strategy is often just a `Function`, an observer a `Consumer`.',
  ],
  syntax: [
    {
      title: 'Singleton as an enum',
      level: 'beginner',
      language: 'java',
      code: `enum AppClock { INSTANCE; long now() { return System.currentTimeMillis(); } }`,
    },
    {
      title: 'Factory method',
      level: 'intermediate',
      language: 'java',
      code: `sealed interface Payment permits Card, Invoice {
    static Payment of(String type) {
        return switch (type) {
            case "card" -> new Card();
            case "invoice" -> new Invoice();
            default -> throw new IllegalArgumentException("unknown payment type: " + type);
        };
    }
}`,
    },
    {
      title: 'Decorator with a lambda',
      level: 'advanced',
      language: 'java',
      code: `static <T, R> Function<T, R> timed(Function<T, R> inner) {
    return input -> { long start = System.nanoTime(); try { return inner.apply(input); } finally { log(System.nanoTime() - start); } };
}`,
    },
  ],
  examples: [
    {
      title: 'Factory and builder',
      level: 'beginner',
      language: 'java',
      filename: 'CreationPatterns.java',
      code: `import java.util.*;

public class CreationPatterns {
    interface Notifier { String send(String text); }

    static Notifier notifierFor(String channel) {           // factory: the caller does not know the classes
        return switch (channel) {
            case "mail" -> text -> "MAIL " + text;
            case "sms" -> text -> "SMS " + (text.length() > 10 ? text.substring(0, 10) : text);
            default -> throw new IllegalArgumentException("unknown channel " + channel);
        };
    }

    static final class Pizza {
        private final String size; private final List<String> toppings; private final boolean extraCheese;
        private Pizza(Builder b) { size = b.size; toppings = List.copyOf(b.toppings); extraCheese = b.extraCheese; }
        static Builder size(String size) { return new Builder(size); }
        @Override public String toString() { return size + " " + toppings + (extraCheese ? " + cheese" : ""); }

        static final class Builder {
            private final String size; private final List<String> toppings = new ArrayList<>(); private boolean extraCheese;
            private Builder(String size) { this.size = Objects.requireNonNull(size); }
            Builder topping(String t) { toppings.add(t); return this; }
            Builder extraCheese() { extraCheese = true; return this; }
            Pizza build() {
                if (toppings.size() > 3) throw new IllegalStateException("at most 3 toppings");
                return new Pizza(this);
            }
        }
    }

    public static void main(String[] args) {
        System.out.println(notifierFor("mail").send("your order is ready"));
        System.out.println(notifierFor("sms").send("your order is ready"));
        System.out.println(Pizza.size("large").topping("olives").topping("onion").extraCheese().build());
        System.out.println(Pizza.size("small").build());
        try {
            Pizza.size("small").topping("a").topping("b").topping("c").topping("d").build();
        } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `MAIL your order is ready
SMS your order
large [olives, onion] + cheese
small []
at most 3 toppings`,
      runnable: true,
      steps: [
        'The factory is the only place that knows the variants. The calling code only sees `Notifier`.',
        'The builder makes optional details readable and checks everything together in `build()`.',
        'The finished object is immutable; `List.copyOf` separates it from the builder.',
        'With few mandatory fields, a record with a constructor is shorter and better.',
      ],
    },
    {
      title: 'Strategy, observer, template method',
      level: 'intermediate',
      language: 'java',
      filename: 'BehaviourPatterns.java',
      code: `import java.util.*;
import java.util.function.*;

public class BehaviourPatterns {
    /** Strategy: the way the price is calculated can be exchanged. */
    static class Checkout {
        private final IntUnaryOperator discount;
        private final List<Consumer<String>> listeners = new ArrayList<>();      // observers
        Checkout(IntUnaryOperator discount) { this.discount = discount; }
        Runnable onPaid(Consumer<String> listener) {
            listeners.add(listener);
            return () -> listeners.remove(listener);                            // for unsubscribing
        }
        int pay(String order, int price) {
            int total = discount.applyAsInt(price);
            List.copyOf(listeners).forEach(l -> l.accept(order));
            return total;
        }
    }

    /** Template method: the sequence is fixed, individual steps are open. */
    static abstract class Importer {
        final int run(String input) {
            int n = 0;
            for (String row : split(input)) if (isValid(row)) { store(row); n++; }
            return n;
        }
        protected abstract String[] split(String input);
        protected boolean isValid(String row) { return !row.isBlank(); }         // hook with a default
        protected void store(String row) { System.out.println("  store " + row.strip()); }
    }
    static class CsvImporter extends Importer {
        protected String[] split(String input) { return input.split(","); }
    }

    public static void main(String[] args) {
        Checkout checkout = new Checkout(price -> price - price / 10);
        checkout.onPaid(o -> System.out.println("mail for " + o));
        Runnable unsubscribe = checkout.onPaid(o -> System.out.println("stock for " + o));
        System.out.println(checkout.pay("A1", 200));
        unsubscribe.run();
        System.out.println(checkout.pay("A2", 50));
        System.out.println("imported " + new CsvImporter().run("pen, ,book"));
    }
}`,
      output: `mail for A1
stock for A1
180
mail for A2
45
  store pen
  store book
imported 2`,
      runnable: true,
      steps: [
        'The strategy is a lambda. A class of its own is only worthwhile if it has a state or several methods.',
        '`Checkout` does not know who is listening. The returned `Runnable` makes unsubscribing easy and prevents memory leaks.',
        '`run` is `final`: subclasses fill in steps but cannot change the order.',
      ],
    },
    {
      title: 'Repository with a caching decorator',
      level: 'advanced',
      language: 'java',
      filename: 'RepositoryDecorator.java',
      code: `import java.util.*;

public class RepositoryDecorator {
    record Product(long id, String name, int cents) { }

    /** Repository: behaves like a collection of domain objects, without any SQL visible. */
    interface ProductRepository {
        Optional<Product> findById(long id);
        void save(Product product);
    }

    static class SlowRepository implements ProductRepository {
        private final Map<Long, Product> rows = new HashMap<>();
        public Optional<Product> findById(long id) {
            System.out.println("  database query for " + id);
            return Optional.ofNullable(rows.get(id));
        }
        public void save(Product p) { rows.put(p.id(), p); }
    }

    /** Decorator: the same interface, additional behaviour, the inner object remains unchanged. */
    static class CachingRepository implements ProductRepository {
        private final ProductRepository inner;
        private final Map<Long, Product> cache = new HashMap<>();
        CachingRepository(ProductRepository inner) { this.inner = inner; }
        public Optional<Product> findById(long id) {
            Product cached = cache.get(id);
            if (cached != null) return Optional.of(cached);
            Optional<Product> found = inner.findById(id);
            found.ifPresent(p -> cache.put(id, p));
            return found;
        }
        public void save(Product p) { inner.save(p); cache.remove(p.id()); }
    }

    static int priceOf(ProductRepository repository, long id) {
        return repository.findById(id).map(Product::cents).orElseThrow(() -> new NoSuchElementException("product " + id));
    }

    public static void main(String[] args) {
        ProductRepository products = new CachingRepository(new SlowRepository());
        products.save(new Product(1, "pen", 150));
        System.out.println(priceOf(products, 1));
        System.out.println(priceOf(products, 1));
        products.save(new Product(1, "pen", 175));
        System.out.println(priceOf(products, 1));
        try { priceOf(products, 9); } catch (NoSuchElementException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `  database query for 1
150
150
  database query for 1
175
  database query for 9
product 9`,
      runnable: true,
      steps: [
        'The second query is answered from the cache. `priceOf` notices nothing of this.',
        'Saving removes the entry, so the new price is read afterwards.',
        'A DAO is close to a table and to SQL, while a repository speaks the language of the domain. In small projects, both often coincide.',
        'This cache is neither limited nor thread-safe; in production, a library such as Caffeine takes over the task.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private static Config instance; static Config get() { if (instance == null) instance = new Config(); return instance; }', note: 'Not thread-safe: two threads can create two objects. Use an enum or a static nested holder class.' },
  ],
  realWorld: [
    '`BufferedReader(new FileReader(...))` is a decorator, `Comparator` a strategy, `List.of` a factory method, `HttpRequest.newBuilder()` a builder.',
  ],
  mistakes: [
    { mistake: 'Using singletons as global variables.', fix: 'Pass the object in the constructor; otherwise the dependency is invisible, and tests influence each other.' },
    { mistake: 'Observers that are never unsubscribed.', fix: 'The sender holds them in memory forever. Offer unsubscribing and use it.' },
    { mistake: 'A factory that only calls `new` for a single class.', fix: 'Leave it out until there is a second variant or the creation becomes complicated.' },
  ],
  bestPractices: [
    'Start with the problem, not the pattern. Simple code without a pattern is often better.',
    'Let the container create singletons (in Spring, every bean is one by default) instead of building global access yourself.',
    'Prefer composition: strategy rather than template method if both are possible.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a design pattern?', answer: 'A named, tried and tested solution structure for a recurring design problem. It gives a common vocabulary, but has to be adapted to the specific case.' },
    { level: 'beginner', question: 'How do you implement a thread-safe singleton in Java?', answer: 'Most simply as an enum with one value, which is also safe against reflection and serialization. Alternatively with a static nested class that is only loaded on first access.' },
    { level: 'intermediate', question: 'When is a builder worthwhile?', answer: 'With many, partly optional values, or if a check across several fields is needed. With three mandatory fields, a record is clearer.' },
    { level: 'intermediate', question: 'What is the difference between strategy and template method?', answer: 'Strategy exchanges the behaviour through composition, even at runtime. Template method determines the sequence in a superclass and leaves steps to subclasses, so it is fixed by inheritance.' },
    { level: 'advanced', question: 'What distinguishes decorator and proxy?', answer: 'Both wrap an object with the same interface. The decorator adds behaviour and can be stacked; the proxy controls access, for example with lazy loading, security or transactions. The boundary is fluid.' },
    { level: 'scenario', question: 'Orders are to trigger mail, statistics and stock updates, and more is to be added. Which pattern do you choose?', answer: 'Observer, that is, an event `OrderPaid` with several recipients. I clarify whether errors of a recipient may affect the order, and for reliability I choose a queue or an outbox.' },
    { level: 'production', question: 'A shared singleton with a `HashMap` as a cache causes a growing heap and sometimes wrong values. What is wrong?', answer: '`HashMap` is not thread-safe and the cache has no limit. I use a bounded cache with expiry, such as Caffeine, inject it as a bean, and monitor hit rate and size.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Interchangeable sorting', task: 'Build a product list whose sorting can be chosen by name ("price", "name", "newest") from a map of strategies.', expected: 'A new sorting is one more entry; an unknown name leads to a clear message.' },
    { level: 'intermediate', title: 'Stacked decorators', task: 'Put a logging and a retry decorator around the repository.', expected: 'The order can be exchanged, and a test shows how the number of log entries changes with it.' },
    { level: 'advanced', title: 'Recognising patterns', task: 'Find one example each in the JDK for factory method, builder, decorator, strategy and observer.', expected: 'For each example, you state the class, the pattern and the advantage for the caller.' },
  ],
  quiz: [
    { question: 'Which pattern is `new BufferedReader(new InputStreamReader(in))`?', options: ['Factory', 'Decorator', 'Observer'], answer: 1, explanation: 'Each wrapper offers the interface of a reader and adds a capability.' },
    { question: 'What is the simplest safe singleton in Java?', options: ['An enum with one value', 'A static field with a check for null', 'A class with a public constructor'], answer: 0, explanation: 'The JVM guarantees that enum values are created exactly once.' },
    { question: 'Which pattern fixes the sequence of an algorithm in a superclass?', options: ['Strategy', 'Builder', 'Template method'], answer: 2, explanation: 'The `final` method contains the sequence; subclasses fill in the individual steps.' },
  ],
  diagrams: [],
};
