import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'access-modifiers',
  title: 'Access Modifiers',
  level: 'beginner',
  minutes: 15,
  summary: 'Who may access what: private, package-private, protected and public for fields, methods and classes.',

  definition: [
    'Access modifiers determine from where a class, a field or a method is visible.',
  ],
  why: [
    'Everything that is visible will be used by someone and can then hardly be changed. Small visibility keeps a program changeable.',
  ],
  internals: [
    '`private`: only in the same class.',
    'Without a modifier (package-private): in the same package.',
    '`protected`: in the same package and in subclasses, also in other packages.',
    '`public`: everywhere.',
    'Classes at the top level can only be `public` or package-private.',
    'Members of an interface are automatically `public`.',
    'When overriding, visibility may be extended but not restricted.',
    'Modules (`module-info.java`) add a further level: only exported packages are visible outside.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'beginner',
      language: 'text',
      code: `                     same class   same package   subclass (other package)   everywhere
private                  yes           no                 no                    no
(without modifier)       yes           yes                no                    no
protected                yes           yes                yes                   no
public                   yes           yes                yes                   yes`,
    },
  ],
  examples: [
    {
      title: 'Interface and inside',
      level: 'beginner',
      language: 'java',
      filename: 'Coffee.java',
      code: `public class Coffee {
    static class Machine {
        private int water = 2;                       // inside

        public String brew() {                       // interface for users
            if (!hasWater()) return "please refill";
            water--;
            return grind() + " and brewed";
        }
        public void refill() { water = 2; }

        private boolean hasWater() { return water > 0; }
        private String grind() { return "ground"; }
    }

    public static void main(String[] args) {
        Machine machine = new Machine();
        System.out.println(machine.brew());
        System.out.println(machine.brew());
        System.out.println(machine.brew());
        machine.refill();
        System.out.println(machine.brew());
    }
}`,
      output: `ground and brewed
ground and brewed
please refill
ground and brewed`,
      runnable: true,
      steps: [
        'Users know two methods. Everything else can change at any time.',
        '`private` helper methods divide the work without enlarging the interface.',
      ],
    },
    {
      title: 'Four levels of visibility',
      level: 'intermediate',
      language: 'java',
      filename: 'several files',
      code: `// --- shop/Order.java
package shop;

public class Order {
    private int total;                              // only here
    int internalNumber = 7;                         // package shop
    protected void recalculate() { total = 42; }    // package shop and subclasses
    public int total() { return total; }            // everywhere
}

// --- shop/OrderService.java
package shop;

class OrderService {                                // itself only visible in the package shop
    int number(Order order) { return order.internalNumber; }      // ok: same package
    // int t(Order order) { return order.total; }                 error: total has private access in Order
}

// --- express/ExpressOrder.java
package express;

import shop.Order;

public class ExpressOrder extends Order {
    public void update() { recalculate(); }                       // ok: inherited, protected
    void other(Order order) {
        // order.recalculate();            error: access only through objects of the own type
        // order.internalNumber;           error: not public, other package
        // new OrderService();             error: class is not public
        order.total();                                            // ok
    }
}`,
      output: `javac shop/*.java express/*.java
(compiles; each commented line would lead to an error)`,
      steps: [
        '`protected` in another package is only possible through the own object (`recalculate()`) and not through any `Order`.',
        '`OrderService` is an implementation detail. Other packages cannot depend on it.',
        'A package thus becomes a unit with its own small interface.',
      ],
    },
    {
      title: 'Overriding and reflection',
      level: 'advanced',
      language: 'java',
      filename: 'Visibility.java',
      code: `import java.lang.reflect.Field;
import java.lang.reflect.Modifier;

public class Visibility {
    static class Base {
        protected String name() { return "base"; }
        private String secret() { return "base secret"; }
        String call() { return secret(); }
    }

    static class Child extends Base {
        @Override public String name() { return "child"; }        // extended: permitted. private would be an error
        String secret() { return "child secret"; }                // no overriding: private is not inherited
    }

    static class Vault { private int code = 1234; }

    public static void main(String[] args) throws Exception {
        Base object = new Child();
        System.out.println(object.name() + " | " + object.call());

        Field field = Vault.class.getDeclaredField("code");
        System.out.println(Modifier.toString(field.getModifiers()));
        field.setAccessible(true);                                 // private is no protection against attackers
        System.out.println(field.get(new Vault()));
    }
}`,
      output: `child | base secret
private
1234`,
      runnable: true,
      steps: [
        'A `private` method cannot be overridden. `call()` uses that of the parent class.',
        '`private` is a tool for order in the code and not a security mechanism: within the same JVM, it can be bypassed with reflection.',
        'Modules prevent this for packages that are not opened.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private', note: 'Only this class.' },
    { code: '(nothing)', note: 'This package.' },
    { code: 'protected', note: 'Package and subclasses.' },
    { code: 'public', note: 'Everyone.' },
  ],
  realWorld: [
    'Libraries publish a few classes and hide the rest.',
    'Frameworks offer `protected` methods for extension.',
    'Tests are in the same package and can access package-private parts.',
  ],
  mistakes: [
    { mistake: 'Everything `public` because it works.', fix: 'The inside can no longer be changed. Begin with `private`.' },
    { mistake: '`protected` fields.', fix: 'Subclasses change the state without checks. Offer methods.' },
    { mistake: 'Making a method `public` only for the test.', fix: 'Package-private is sufficient, or test through the interface.' },
    { mistake: 'Forgetting the modifier by mistake.', fix: 'Then package-private applies. Write it deliberately.' },
  ],
  bestPractices: [
    'As little visibility as possible.',
    'Fields `private`, constants possibly `public static final`.',
    'Keep helper classes package-private.',
    'Divide packages by topic, so that package-private is useful.',
    'Treat every `public` member like a promise.',
  ],
  interview: [
    { level: 'beginner', question: 'Which access modifiers are there in Java?', answer: '`private` (only the class), package-private without a keyword (same package), `protected` (package and subclasses) and `public` (everywhere).' },
    { level: 'beginner', question: 'What applies if no access modifier is stated?', answer: 'Package-private: visible only for classes in the same package. With members of interfaces, on the other hand, `public` applies automatically.' },
    { level: 'intermediate', question: 'What is the difference between protected and package-private?', answer: 'Both allow access in the same package. `protected` additionally allows subclasses in other packages to access inherited members, but only through objects of their own type.' },
    { level: 'intermediate', question: 'Can the visibility of a method be changed when overriding?', answer: 'It may be extended, for example from `protected` to `public`, but not restricted. Otherwise a call that is permitted through the parent type would fail with the child, which would violate the principle of substitution. The compiler reports "attempting to assign weaker access privileges".' },
    { level: 'advanced', question: 'How do you use visibility to design the architecture of a larger application?', answer: 'I divide packages by topic, such as `order` and `customer`, instead of by technology. In each package, only a few types are `public`: the interface and its data types. Implementations, database classes and helpers are package-private. So the compiler already prevents other topics from accessing internals. If everything is divided by layers (`controller`, `service`, `repository`), almost everything must be `public`, and the protection is lost. For larger applications, modules of the build or of Java are added, as well as tests with ArchUnit that check dependencies.' },
    { level: 'scenario', question: 'A test fails to compile because it wants to call a private method. What do you suggest?', answer: 'First test through the public interface: private methods are tested along with it, and the test remains valid when rebuilding. If this is too laborious because the method contains a lot of logic, it is often a class of its own, with its own public method and its own tests. As a compromise, it can be package-private, since tests are in the same package. Reflection is the last resort, because the test then breaks with every renaming.' },
    { level: 'production', question: 'After an update of your library, a customer complains that their application no longer compiles, although you "only changed internals". How do you resolve this?', answer: 'Apparently they used a class that was intended as internal but was `public`. Find out which one and why, as a function may be missing in the official interface. Short term, deliver a correction that makes the old class available again as `@Deprecated`. Then reduce: make internals package-private, put the rest in a package called `internal`, and export only the official ones with `module-info.java`. Compare the public interface with the previous version automatically in the build, for example with japicmp, and follow semantic versioning: such changes belong in a main version. Document what is considered public.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Table', task: 'Enter for eight accesses from different packages whether they are permitted, and check with the compiler.', expected: 'All eight are right.' },
    { level: 'intermediate', title: 'Reducing', task: 'Reduce the visibility of all members of an existing class as far as possible.', expected: 'The program still compiles, and you name the public interface in one sentence.' },
    { level: 'advanced', title: 'Package with an interface', task: 'Create a package with one public class and three hidden ones.', expected: 'Another package cannot use the hidden ones.' },
  ],
  quiz: [
    { question: 'Who can access a member without a modifier?', options: ['Everyone', 'Only the class', 'Classes in the same package', 'Only subclasses'], answer: 2, explanation: 'This is called package-private.' },
    { question: 'Which change is permitted when overriding?', options: ['public to private', 'protected to public', 'public to protected', 'protected to private'], answer: 1, explanation: 'Only extending is possible.' },
    { question: 'Is private a protection against attackers in the same JVM?', options: ['Yes, always', 'No, reflection can bypass it', 'Only for fields', 'Only since Java 8'], answer: 1, explanation: 'It is a tool for order in the code.' },
  ],
  diagrams: [],
};
