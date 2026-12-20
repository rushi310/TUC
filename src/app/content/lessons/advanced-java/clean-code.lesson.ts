import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'clean-code',
  title: 'Clean Code',
  level: 'advanced',
  minutes: 30,
  summary: 'Readable code: good names, small methods, no hidden side effects, safe refactoring and a checklist for reviews.',

  definition: [
    'Clean code is code whose purpose a colleague understands quickly and can change with confidence.',
    'Refactoring means improving the structure without changing the visible behaviour.',
  ],
  why: [
    'Code is read far more often than written. Every minute of puzzling occurs again for each reader.',
    'Errors hide in long methods, misleading names and side effects that nobody expects.',
  ],
  internals: [
    'A name answers why something exists, what it does and how it is used. If it needs a comment, the name is not good enough.',
    'A method should work at one level of abstraction: either it describes the sequence or it does the detailed work.',
    'Separating commands and queries: a method either changes something or returns something. `getTotal()` must not save anything.',
    'Refactoring in small steps with tests after each step keeps the risk low.',
  ],
  syntax: [
    {
      title: 'Names',
      level: 'beginner',
      language: 'java',
      code: `int d;                              // what is it?
int daysUntilExpiry;                // clear
boolean isActive, hasDiscount;      // a question with yes or no
List<Order> openOrders;             // plural for collections`,
    },
    {
      title: 'Guard clause',
      level: 'intermediate',
      language: 'java',
      code: `Receipt pay(Order order) {
    if (order.isPaid()) throw new IllegalStateException("already paid");
    if (order.isEmpty()) throw new IllegalArgumentException("no items");
    return charge(order);            // the normal case is not nested
}`,
    },
    {
      title: 'Record instead of a parameter list',
      level: 'advanced',
      language: 'java',
      code: `void createUser(String first, String last, String street, String city, boolean admin, boolean mail) { }   // before
void createUser(Name name, Address address, Set<Role> roles) { }                                        // after`,
    },
  ],
  examples: [
    {
      title: 'From puzzle to sentence',
      level: 'beginner',
      language: 'java',
      filename: 'ReadableDiscount.java',
      code: `public class ReadableDiscount {
    // Before
    static double calc(double a, int t, boolean f) {
        if (t == 1) { if (a > 100) { return a * 0.9; } else { return a; } }
        else { if (f) { return a * 0.8; } else { return a; } }
    }

    // After
    enum CustomerType { REGULAR, BUSINESS }
    private static final double BULK_LIMIT = 100;
    private static final double BULK_FACTOR = 0.9;
    private static final double CONTRACT_FACTOR = 0.8;

    static double discountedPrice(double price, CustomerType type, boolean hasContract) {
        boolean getsDiscount = switch (type) {
            case REGULAR -> price > BULK_LIMIT;
            case BUSINESS -> hasContract;
        };
        if (!getsDiscount) return price;
        return price * (type == CustomerType.REGULAR ? BULK_FACTOR : CONTRACT_FACTOR);
    }

    public static void main(String[] args) {
        double[] prices = {50, 100, 200};
        boolean same = true;
        for (double p : prices) {
            for (boolean contract : new boolean[] {true, false}) {
                same &= calc(p, 1, contract) == discountedPrice(p, CustomerType.REGULAR, contract);
                same &= calc(p, 2, contract) == discountedPrice(p, CustomerType.BUSINESS, contract);
            }
        }
        System.out.println("same behaviour: " + same);
        System.out.println(discountedPrice(200, CustomerType.REGULAR, false));
        System.out.println(discountedPrice(50, CustomerType.BUSINESS, true));
    }
}`,
      output: `same behaviour: true
180.0
40.0`,
      runnable: true,
      steps: [
        'Names replace the guessing: `t == 1` becomes `CustomerType.REGULAR`.',
        'The loop compares both versions for all combinations, including the limit of 100. This is how you secure a refactoring.',
        'For real amounts of money, use `BigDecimal` or whole cents; here only readability is at issue.',
      ],
    },
    {
      title: 'Extracting methods and separating side effects',
      level: 'intermediate',
      language: 'java',
      filename: 'SideEffects.java',
      code: `import java.util.*;

public class SideEffects {
    record Item(String name, int cents, int quantity) { }

    /** Before: the name promises a question, but the method changes the list and prints. */
    static int getTotalBad(List<Item> items) {
        items.removeIf(i -> i.quantity() == 0);
        int sum = 0;
        for (Item i : items) sum += i.cents() * i.quantity();
        System.out.println("log: total calculated");
        return sum;
    }

    /** After: two pure functions, and the sequence is in one place. */
    static List<Item> withoutEmpty(List<Item> items) { return items.stream().filter(i -> i.quantity() > 0).toList(); }
    static int total(List<Item> items) { return items.stream().mapToInt(i -> i.cents() * i.quantity()).sum(); }
    static String summary(List<Item> items) {
        List<Item> ordered = withoutEmpty(items);
        return ordered.size() + " items, " + total(ordered) + " cents";
    }

    public static void main(String[] args) {
        List<Item> cart = new ArrayList<>(List.of(new Item("pen", 150, 2), new Item("bag", 4000, 0)));
        System.out.println(summary(cart) + ", cart still has " + cart.size());
        System.out.println(getTotalBad(cart) + ", cart now has " + cart.size());
        try {
            getTotalBad(List.of(new Item("pen", 150, 1), new Item("bag", 1, 0)));
        } catch (UnsupportedOperationException e) {
            System.out.println("surprise with an immutable list");
        }
    }
}`,
      output: `1 items, 300 cents, cart still has 2
log: total calculated
300, cart now has 1
surprise with an immutable list`,
      runnable: true,
      steps: [
        'The bad version delivers the right sum, but changes the shopping cart of the caller.',
        'Pure functions can be tested without preparation and combined at will.',
        'The error with the immutable list appears far from its cause, namely in a method called `getTotal`.',
      ],
    },
    {
      title: 'Refactoring with a safety net',
      level: 'advanced',
      language: 'java',
      filename: 'SafeRefactoring.java',
      code: `import java.util.*;
import java.util.function.*;

public class SafeRefactoring {
    // Legacy code: one method, many levels
    static String legacy(String input) {
        String r = "";
        if (input != null) {
            String[] parts = input.split(";");
            for (int i = 0; i < parts.length; i++) {
                String p = parts[i].trim();
                if (p.length() > 0) {
                    if (r.length() > 0) r = r + ",";
                    if (p.contains("@")) r = r + p.toLowerCase(); else r = r + "?" + p;
                }
            }
        }
        return r;
    }

    // Step by step: name, extract, simplify
    static String normaliseRecipients(String input) {
        if (input == null) return "";
        StringJoiner result = new StringJoiner(",");
        for (String part : input.split(";")) {
            String recipient = part.trim();
            if (!recipient.isEmpty()) result.add(normalise(recipient));
        }
        return result.toString();
    }
    private static String normalise(String recipient) {
        return isAddress(recipient) ? recipient.toLowerCase(Locale.ROOT) : "?" + recipient;
    }
    private static boolean isAddress(String text) { return text.contains("@"); }

    public static void main(String[] args) {
        // Characterisation tests: record what the code does today, including curious cases.
        String[] cases = {null, "", ";;", "A@x.org", " a@x.org ; Bob;;C@y.org", "x;"};
        int differences = 0;
        for (String c : cases) {
            String before = legacy(c), after = normaliseRecipients(c);
            if (!before.equals(after)) { differences++; System.out.println("DIFFERENT for " + c); }
        }
        System.out.println(cases.length + " cases, " + differences + " differences");
        System.out.println(normaliseRecipients(" a@x.org ; Bob;;C@y.org"));
    }
}`,
      output: `6 cases, 0 differences
a@x.org,?Bob,c@y.org`,
      runnable: true,
      steps: [
        'Characterisation tests record the actual behaviour, not the desired one. Only then is it safe to change the structure.',
        'Each small method has a name that says what its content means.',
        '`Locale.ROOT` is a deliberate correction: on a Turkish system, `toLowerCase()` turns `I` into a different letter. Such changes of behaviour belong in a separate commit.',
      ],
    },
  ],
  lineByLine: [
    { code: '// increase i by one', note: 'A comment that repeats the code becomes wrong with the next change. Leave it out.' },
    { code: 'catch (Exception e) { }', note: 'Swallowing an exception hides the cause. Handle it, pass it on, or justify in a comment why it can be ignored.' },
  ],
  realWorld: [
    'A team agrees on a formatter and static analysis in the pipeline, so that reviews are about content and not about brackets.',
  ],
  mistakes: [
    { mistake: 'Doing refactoring and a new feature in one commit.', fix: 'Separate them; otherwise nobody can check whether the behaviour has remained the same.' },
    { mistake: 'Abbreviations such as `usrMgrSvc`.', fix: 'Write out the words; the editor completes them anyway.' },
    { mistake: 'Extracting every two lines into a method that is only understandable with the caller.', fix: 'Extract if the name adds something or the part is used again.' },
  ],
  bestPractices: [
    'Use guard clauses at the beginning instead of nested `if` blocks.',
    'Replace magic numbers with constants or enums, and several parameters that belong together with a record.',
    'Comments explain why, not what. Delete code that has been commented out; Git still knows it.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes a good name for a variable?', answer: 'It states the meaning and, if necessary, the unit: `timeoutMillis` instead of `t`. The larger the area of validity, the more precise the name must be.' },
    { level: 'beginner', question: 'How long should a method be?', answer: 'There is no fixed number. It should do one task at one level of abstraction. If I need sections with comments, I extract them as methods with these names.' },
    { level: 'intermediate', question: 'What is a side effect, and why is it problematic?', answer: 'A change beyond the return value, for example to a parameter, a field or a file. It is problematic if the name does not suggest it, because callers then rely on false assumptions.' },
    { level: 'intermediate', question: 'When are comments useful?', answer: 'When they explain the reason: a legal rule, a workaround with a ticket, a surprising decision. For public APIs, Javadoc describes the contract.' },
    { level: 'advanced', question: 'How do you refactor code without tests?', answer: 'First characterisation tests that record the current behaviour, then small steps with the automatic refactorings of the IDE, running the tests after each step and committing often.' },
    { level: 'scenario', question: 'In a review, you see a correct but 300-line method that is needed today. How do you react?', answer: 'I distinguish between blocking and desirable. I ask for tests for the risky parts, suggest two or three concrete extractions, and agree on a follow-up task instead of holding up the release.' },
    { level: 'production', question: 'After a "harmless clean-up", wrong invoices were produced. What do you change in the procedure?', answer: 'I restore the state, write a test for the case, and separate structural changes from changes of behaviour from now on. For calculations, I compare old and new with real data before switching.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Renaming', task: 'Take an old class of your own and improve ten names without any other change.', expected: 'The tests remain green, and a second person can explain the purpose of the class without asking.' },
    { level: 'intermediate', title: 'Flattening nesting', task: 'Rebuild a method with four levels of `if` using guard clauses.', expected: 'The normal case is at the lowest indentation, and all previous cases still give the same result.' },
    { level: 'advanced', title: 'Review checklist', task: 'Write a checklist with at most ten questions for your team and apply it to a pull request.', expected: 'It covers names, error handling, tests, security and side effects, and every comment in the review refers to a concrete line.' },
  ],
  quiz: [
    { question: 'What characterises refactoring?', options: ['The behaviour remains, the structure improves', 'New features are added', 'The code becomes faster'], answer: 0, explanation: 'As soon as the visible behaviour changes, it is no longer pure refactoring.' },
    { question: 'Which method name does not fit a method that also saves data?', options: ['saveOrder', 'getOrder', 'placeOrder'], answer: 1, explanation: '`get` promises a pure query; saving would be a hidden side effect.' },
    { question: 'What should come first when refactoring unknown code?', options: ['Renaming everything', 'A new architecture', 'Tests that record the current behaviour'], answer: 2, explanation: 'Only with a safety net do you notice whether a step has changed the behaviour.' },
  ],
  diagrams: [],
};
