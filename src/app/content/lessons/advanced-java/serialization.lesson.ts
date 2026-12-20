import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'serialization',
  title: 'Serialization',
  level: 'advanced',
  minutes: 25,
  summary: 'Converting objects into bytes and back, the role of `serialVersionUID` and `transient`, the security risks, and the better alternatives.',

  definition: [
    'Serialization converts an object together with everything it refers to into a sequence of bytes. Deserialization builds the objects from it again.',
    'Java\'s built-in form needs the marker interface `Serializable`, which has no methods.',
  ],
  why: [
    'Objects are to be stored, cached or sent. The built-in way works without additional code and is therefore found in many old systems.',
    'Today it is considered a design mistake for new systems: the format only works in Java, is tightly bound to the class, and is dangerous with foreign data.',
  ],
  internals: [
    '`serialVersionUID` is the version number of the class form. If it is missing, the JVM calculates it from the class details, so that even a new method can make old data unreadable.',
    '`transient` and `static` fields are not written. After reading, `transient` fields have the default value `null`, `0` or `false`.',
    'During deserialization, no constructor of the serializable class is called. Checks in the constructor are therefore bypassed. Records are the exception: their canonical constructor is called.',
    'An attacker can send bytes for any serializable class on the classpath. Chains of such classes ("gadgets") can lead to the execution of arbitrary code even before your cast.',
  ],
  syntax: [
    {
      title: 'Writing and reading',
      level: 'beginner',
      language: 'java',
      code: `try (var out = new ObjectOutputStream(Files.newOutputStream(file))) { out.writeObject(cart); }
try (var in = new ObjectInputStream(Files.newInputStream(file))) { Cart cart = (Cart) in.readObject(); }`,
    },
    {
      title: 'A serializable class',
      level: 'intermediate',
      language: 'java',
      code: `public class Session implements Serializable {
    @Serial private static final long serialVersionUID = 1L;
    private String user;
    private transient String token;      // is not written
}`,
    },
    {
      title: 'Filter for the whole JVM',
      level: 'advanced',
      language: 'bash',
      code: `java -Djdk.serialFilter="com.shop.model.*;java.base/*;!*" -jar app.jar`,
    },
  ],
  examples: [
    {
      title: 'There and back',
      level: 'beginner',
      language: 'java',
      filename: 'CartRoundTrip.java',
      code: `import java.io.*;
import java.util.*;

public class CartRoundTrip {
    static class Cart implements Serializable {
        @Serial private static final long serialVersionUID = 1L;
        String owner;
        List<String> items = new ArrayList<>();
        transient String token = "secret-token";
        Cart(String owner) { this.owner = owner; System.out.println("constructor"); }
    }
    static class Plain { }

    static byte[] write(Object o) throws IOException {
        var bytes = new ByteArrayOutputStream();
        try (var out = new ObjectOutputStream(bytes)) { out.writeObject(o); }
        return bytes.toByteArray();
    }

    public static void main(String[] args) throws Exception {
        Cart cart = new Cart("asha");
        cart.items.add("book");
        byte[] data = write(cart);

        try (var in = new ObjectInputStream(new ByteArrayInputStream(data))) {
            Cart copy = (Cart) in.readObject();
            System.out.println(copy.owner + " " + copy.items + " token " + copy.token);
            System.out.println("same object: " + (copy == cart));
        }
        try {
            write(new Plain());
        } catch (NotSerializableException e) {
            System.out.println("not serializable: " + e.getMessage());
        }
    }
}`,
      output: `constructor
asha [book] token null
same object: false
not serializable: CartRoundTrip$Plain`,
      runnable: true,
      steps: [
        '"constructor" appears only once: reading creates the object without calling the constructor.',
        'The token is `transient` and therefore does not appear in the bytes. The initial value is not set again either.',
        'Every object contained in it must be serializable, otherwise writing fails.',
      ],
    },
    {
      title: 'Checking during reading',
      level: 'intermediate',
      language: 'java',
      filename: 'CheckedRead.java',
      code: `import java.io.*;

public class CheckedRead {
    static class Account implements Serializable {
        @Serial private static final long serialVersionUID = 1L;
        private final String owner;
        private int balance;
        private transient int cachedHash;

        Account(String owner, int balance) {
            if (balance < 0) throw new IllegalArgumentException("negative balance");
            this.owner = owner; this.balance = balance; this.cachedHash = owner.hashCode();
        }
        void corrupt() { balance = -5; }      // stands for manipulated bytes

        @Serial private void readObject(ObjectInputStream in) throws IOException, ClassNotFoundException {
            in.defaultReadObject();
            if (balance < 0) throw new InvalidObjectException("negative balance");
            cachedHash = owner.hashCode();
        }
    }

    record Money(long cents) implements Serializable {
        Money { System.out.println("record constructor " + cents); }
    }

    static Object copy(Object o) throws Exception {
        var bytes = new ByteArrayOutputStream();
        try (var out = new ObjectOutputStream(bytes)) { out.writeObject(o); }
        try (var in = new ObjectInputStream(new ByteArrayInputStream(bytes.toByteArray()))) { return in.readObject(); }
    }

    public static void main(String[] args) throws Exception {
        Account good = new Account("asha", 100);
        System.out.println("hash restored: " + (((Account) copy(good)).cachedHash == "asha".hashCode()));
        good.corrupt();
        try {
            copy(good);
        } catch (InvalidObjectException e) {
            System.out.println("rejected: " + e.getMessage());
        }
        System.out.println(copy(new Money(250)));
    }
}`,
      output: `hash restored: true
rejected: negative balance
record constructor 250
record constructor 250
Money[cents=250]`,
      runnable: true,
      steps: [
        '`readObject` is something like a second constructor. It must check the same rules.',
        'Calculated `transient` values can be restored there.',
        'With a record, the canonical constructor runs again during reading, so its checks always apply.',
      ],
    },
    {
      title: 'An allowlist for old code',
      level: 'advanced',
      language: 'java',
      filename: 'FilteredInput.java',
      code: `import java.io.*;
import java.util.*;

public class FilteredInput {
    record Order(String id, int amount) implements Serializable { }
    static class Gadget implements Serializable {
        @Serial private static final long serialVersionUID = 1L;
        @Serial private void readObject(ObjectInputStream in) throws IOException, ClassNotFoundException {
            in.defaultReadObject();
            System.out.println("!!! code of the attacker runs");
        }
    }

    static byte[] write(Object o) throws IOException {
        var bytes = new ByteArrayOutputStream();
        try (var out = new ObjectOutputStream(bytes)) { out.writeObject(o); }
        return bytes.toByteArray();
    }

    static Order unsafe(byte[] data) throws Exception {
        try (var in = new ObjectInputStream(new ByteArrayInputStream(data))) { return (Order) in.readObject(); }
    }

    static Order safe(byte[] data) throws Exception {
        try (var in = new ObjectInputStream(new ByteArrayInputStream(data))) {
            in.setObjectInputFilter(ObjectInputFilter.Config.createFilter("FilteredInput$Order;maxdepth=3;maxbytes=10000;!*"));
            return (Order) in.readObject();
        }
    }

    public static void main(String[] args) throws Exception {
        byte[] good = write(new Order("A1", 3));
        byte[] evil = write(new Gadget());
        System.out.println(safe(good));
        try { unsafe(evil); } catch (ClassCastException e) { System.out.println("cast fails - too late"); }
        try { safe(evil); } catch (InvalidClassException e) { System.out.println("filter rejects before creation"); }
    }
}`,
      output: `Order[id=A1, amount=3]
!!! code of the attacker runs
cast fails - too late
filter rejects before creation`,
      runnable: true,
      steps: [
        'With `unsafe`, the code of the foreign class runs before the cast. The type check does not protect you.',
        'The filter decides before an object is created. `!*` at the end rejects everything that is not listed.',
        '`maxdepth` and `maxbytes` also limit denial-of-service attempts with deeply nested data.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private static final long serialVersionUID = 1L;', note: 'Set it yourself and increase it only if old data should intentionally no longer be readable.' },
    { code: 'ObjectMapper mapper = new ObjectMapper();', note: 'With Jackson, the target type is in your program (`readValue(json, OrderDto.class)`), not in the data. Do not activate polymorphic default typing for foreign data.' },
  ],
  realWorld: [
    'Session replication in old application servers and RMI use Java serialization. Modern services exchange JSON or Protocol Buffers.',
  ],
  mistakes: [
    { mistake: 'Accepting serialized Java objects from a cookie, queue or request.', fix: 'Switch to JSON with a fixed type; until then, use a filter with an allowlist.' },
    { mistake: 'Forgetting `serialVersionUID`.', fix: 'Any change to the class can lead to an `InvalidClassException` with old data.' },
    { mistake: 'Believing that `transient` protects a password from everything.', fix: 'It only affects Java serialization; JSON libraries have their own rules, for example `@JsonIgnore`.' },
  ],
  bestPractices: [
    'Never deserialize data from outside with `ObjectInputStream`.',
    'Use JSON with a fixed target type (DTO) for new interfaces.',
    'If old code needs it, set an `ObjectInputFilter` with an allowlist (since Java 9).',
  ],
  interview: [
    { level: 'beginner', question: 'What does `Serializable` mean?', answer: 'It is a marker interface without methods. It permits `ObjectOutputStream` to write objects of this class; otherwise a `NotSerializableException` occurs.' },
    { level: 'beginner', question: 'What is the purpose of `transient`?', answer: 'Such a field is not written during serialization. It is useful for secrets, caches and objects such as connections that cannot be serialized.' },
    { level: 'intermediate', question: 'What happens if the `serialVersionUID` of the data and the class differ?', answer: 'Reading fails with an `InvalidClassException`. With the same number, new fields get default values and missing fields are ignored.' },
    { level: 'intermediate', question: 'Is the constructor called during deserialization?', answer: 'For normal serializable classes, no; only the no-argument constructor of the first non-serializable superclass runs. With records, the canonical constructor is called.' },
    { level: 'advanced', question: 'Why is deserialization of foreign data dangerous?', answer: 'The data determines which classes are created. Methods such as `readObject` run automatically, and chains of existing library classes can execute commands before your program checks anything.' },
    { level: 'scenario', question: 'An old system receives serialized objects over the network and cannot be changed immediately. What do you do?', answer: 'I set an allowlist filter for exactly the expected classes with size limits, restrict network access, log rejections, and plan the move to JSON with a transition period.' },
    { level: 'production', question: 'After a release, many users are logged out because their sessions cannot be read. What is behind it?', answer: 'The session class has changed without a fixed `serialVersionUID`, so the calculated number is different. I set the number explicitly, store only simple data in the session and test reading with data from the previous release.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Round trip', task: 'Serialize an object with a list and a nested object into a file and read it again.', expected: 'The values are the same, the objects are not identical, and a `transient` field is `null`.' },
    { level: 'intermediate', title: 'Version change', task: 'Store an object, then add a field to the class and read the old file. Do it once with and once without a `serialVersionUID`.', expected: 'With a fixed number, the new field has its default value; without it, an `InvalidClassException` occurs.' },
    { level: 'advanced', title: 'Move to JSON', task: 'Replace Java serialization in the cart example with a JSON text and a DTO.', expected: 'The token does not appear in the file, the file is readable with an editor, and wrong types lead to a clear error.' },
  ],
  quiz: [
    { question: 'What happens to a `transient` field after reading?', options: ['It keeps its value', 'It gets the initial value from the class', 'It has the default value of its type'], answer: 2, explanation: 'No constructor and no field initialiser runs, so `null`, `0` or `false` remains.' },
    { question: 'Does a cast to `Order` protect against malicious data?', options: ['Yes, it checks the type', 'No, the object has already been created by then', 'Only for final classes'], answer: 1, explanation: '`readObject` creates the object and calls its methods before the cast takes place.' },
    { question: 'Which option is the best choice for a new public interface?', options: ['JSON with a fixed DTO', 'ObjectOutputStream', 'ObjectOutputStream with Base64'], answer: 0, explanation: 'JSON is independent of the language, readable, and does not let the sender choose the class.' },
  ],
  diagrams: [],
};
