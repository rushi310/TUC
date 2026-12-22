import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'packages-and-imports',
  title: 'Packages and Imports',
  level: 'intermediate',
  minutes: 15,
  summary: 'Organising classes: naming packages, import and static import, access across packages, and the connection with folders and modules.',

  definition: [
    'A package groups classes and gives them a unique full name: `java.util.List`.',
    '`import` allows the short name in a file. It loads nothing and has no influence on speed.',
  ],
  why: [
    'Larger programs have thousands of classes. Packages prevent name conflicts and show the structure.',
  ],
  internals: [
    'The first line of the file: `package com.example.shop.order;`. The folder must correspond to it.',
    'Names: lower case, reversed domain of the company at the beginning.',
    '`java.lang` (such as `String`, `Math`) is imported automatically, as is the own package.',
    '`import java.util.*;` imports all classes of the package, but not subpackages.',
    'If two classes have the same name (`java.util.Date`, `java.sql.Date`), one must be written in full.',
    '`import static` imports static members, for example in tests `assertEquals`.',
    '`java.util` and `java.util.concurrent` are separate packages. There is no hierarchy in access.',
    'Classes without a package (default package) cannot be imported from others.',
  ],
  syntax: [
    {
      title: 'File and folder',
      level: 'intermediate',
      language: 'java',
      code: `// src/com/example/shop/order/Order.java
package com.example.shop.order;                         // first instruction

import java.time.LocalDate;                             // single class
import java.util.*;                                     // all from java.util
import static java.lang.Math.max;                       // static method

import com.example.shop.customer.Customer;

public class Order { }
// compile:  javac -d out $(find src -name "*.java")
// start:    java -cp out com.example.shop.Main`,
    },
  ],
  examples: [
    {
      title: 'Importing',
      level: 'beginner',
      language: 'java',
      filename: 'Imports.java',
      code: `import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static java.lang.Math.max;
import static java.lang.Math.sqrt;

public class Imports {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>();
        names.add("Asha");
        System.out.println(names);
        System.out.println(LocalDate.of(2026, 3, 1).plusDays(30));
        System.out.println(max(3, 7) + " " + sqrt(16));
        java.math.BigInteger big = java.math.BigInteger.TWO.pow(70);      // without import, with the full name
        System.out.println(big);
    }
}`,
      output: `[Asha]
2026-03-31
7 4.0
1180591620717411303424`,
      runnable: true,
      steps: [
        '`String` and `System` are in `java.lang` and need no import.',
        'The full name always works. The import only makes it shorter.',
      ],
    },
    {
      title: 'Conflicts between names',
      level: 'intermediate',
      language: 'java',
      filename: 'NameConflict.java',
      code: `import java.util.*;
import java.util.Date;                         // the single import decides

public class NameConflict {
    static class List {                        // own class hides java.util.List
        @Override public String toString() { return "my own list"; }
    }

    public static void main(String[] args) {
        Date utilDate = new Date(0);
        java.sql.Date sqlDate = new java.sql.Date(0);
        System.out.println(utilDate.getClass().getName() + " " + sqlDate.getClass().getName());
        System.out.println(new List());
        java.util.List<Integer> numbers = new ArrayList<>(Arrays.asList(1, 2));
        System.out.println(numbers);
        System.out.println(Map.Entry.class.getName() + " | " + NameConflict.class.getPackageName().isEmpty());
    }
}`,
      output: `java.util.Date java.sql.Date
my own list
[1, 2]
java.util.Map$Entry | true`,
      runnable: true,
      steps: [
        'Two classes with the same short name cannot both be imported. One is written in full.',
        'A class of your own named `List` causes confusion. Avoid names from `java.lang` and `java.util`.',
        'This example is in the default package, so the package name is empty.',
      ],
    },
    {
      title: 'Structure of an application',
      level: 'advanced',
      language: 'java',
      filename: 'several files',
      code: `// --- com/example/shop/order/OrderService.java
package com.example.shop.order;

import com.example.shop.customer.CustomerApi;

/** The only public class of the package. */
public class OrderService {
    private final OrderRepository orders = new OrderRepository();      // package-private
    private final CustomerApi customers;
    public OrderService(CustomerApi customers) { this.customers = customers; }
    public long place(long customerId) {
        if (!customers.exists(customerId)) throw new IllegalArgumentException("unknown customer " + customerId);
        return orders.save(customerId);
    }
}

// --- com/example/shop/order/OrderRepository.java
package com.example.shop.order;

class OrderRepository {                                                // invisible outside
    private long next = 1;
    long save(long customerId) { return next++; }
}

// --- com/example/shop/customer/CustomerApi.java
package com.example.shop.customer;

public interface CustomerApi { boolean exists(long id); }

// --- module-info.java
module com.example.shop {
    exports com.example.shop.order;                                    // only this is visible for other modules
    exports com.example.shop.customer;
}`,
      output: `javac -d out module-info.java com/example/shop/*/*.java
(compiles; "new OrderRepository()" from the customer package would lead to:
 error: OrderRepository is not public in com.example.shop.order; cannot be accessed from outside package)`,
      steps: [
        'The packages are divided by topic. Each has a small public interface.',
        'The dependency goes in one direction, from `order` to `customer`.',
        'The module descriptor determines which packages other modules may use at all. It is optional.',
      ],
    },
  ],
  lineByLine: [
    { code: 'package com.example.shop;', note: 'Affiliation, first instruction of the file.' },
    { code: 'import java.util.List;', note: 'Short name for this file.' },
    { code: 'import static java.lang.Math.max;', note: 'Static member without a class name.' },
    { code: 'java.sql.Date', note: 'Full name in a conflict.' },
  ],
  realWorld: [
    'Every project with more than a few classes.',
    'Libraries with unique names such as `org.springframework`.',
    'Tests are in the same package in a separate folder.',
  ],
  mistakes: [
    { mistake: 'Folder and package do not match.', fix: '"Could not find or load main class". Adapt both.' },
    { mistake: '`java Main` although the class is in a package.', fix: '`java -cp out com.example.Main`.' },
    { mistake: 'Expecting that `import java.util.*` includes `java.util.concurrent`.', fix: 'Separate packages.' },
    { mistake: 'Everything in the default package.', fix: 'Cannot be imported. Always state a package.' },
  ],
  bestPractices: [
    'Divide by topic first, then by technology.',
    'Import individual classes. The development environment takes care of it.',
    'Static imports only for tests and well-known functions.',
    'No cycles between packages.',
    'Do not use names from the standard library.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a package in Java?', answer: 'A group of related classes with a common name, for example `java.util`. It prevents name conflicts, organises the code and forms a limit for visibility. The folder structure corresponds to the package.' },
    { level: 'beginner', question: 'Why does String not need an import?', answer: 'It is in the package `java.lang`, which is automatically imported into every file. The same applies to `System`, `Math`, `Integer` and all classes of the own package.' },
    { level: 'intermediate', question: 'What is the difference between import java.util.* and import java.util.List?', answer: 'The first makes all classes of the package available with their short name, the second only one. There is no difference in speed or in the size of the program. Individual imports show better what is used and avoid conflicts.' },
    { level: 'intermediate', question: 'How do you use two classes with the same name, such as java.util.Date and java.sql.Date?', answer: 'Import one and write the other with its full name: `java.sql.Date d = ...`. Importing both individually is an error. With two `*` imports, the compiler reports an ambiguity at the place of use.' },
    { level: 'advanced', question: 'Package by layer or package by feature: what are the advantages?', answer: 'By layer (`controller`, `service`, `repository`) is familiar and easy to begin with, but a change to one topic touches all packages, and almost everything must be public. By topic (`order`, `customer`), everything that changes together is together, internals can remain package-private, and topics can later be separated more easily. Larger applications usually do best with topics at the top level and, if necessary, layers within them. Cycles between topics show wrong boundaries and can be checked with ArchUnit or Spring Modulith.' },
    { level: 'scenario', question: 'A colleague gets "error: package com.example.util does not exist", although the file exists. What do you check?', answer: 'Whether the line `package` in the file corresponds to the folder, including upper and lower case. Whether the source folder is right: the folder structure must begin below it, so `src/com/...` with `src` as the root. Whether the file is compiled at all, for example because it is in another Maven module that is not stated as a dependency. Or whether it is under `src/test` and is used from `src/main`. Finally, whether the development environment has an old state: reimport the project and build it with the command line.' },
    { level: 'production', question: 'A project has 600 classes in com.example.service, and every change causes merge conflicts and unexpected side effects. How do you restructure it while development continues?', answer: 'First make the dependencies visible, for example with jdeps or the development environment, and identify topics with the product team. Begin with a topic that has few connections. Create its package, move the classes with the function of the development environment in a small pull request without other changes, and reduce the visibility. Where others access internals, create a public interface. Add an ArchUnit rule for each finished topic that forbids accessing internals and cycles. Announce moves, and merge quickly, so that there are few conflicts. New code is only created in the new structure. Classes used by everyone, such as `Utils`, are divided at the end. Show the progress as a number, and stop where the benefit no longer justifies the effort.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First package', task: 'Move two classes into two packages and start the program in the terminal.', expected: 'You state folder, `-d`, `-cp` and the full name correctly.' },
    { level: 'intermediate', title: 'Conflict', task: 'Use `java.util.List` and `java.awt.List` in one file.', expected: 'It compiles, and you explain which one is imported.' },
    { level: 'advanced', title: 'Structure', task: 'Design the packages for a library application by topic, with the public classes of each.', expected: 'There is no cycle, and at most a third of the classes are public.' },
  ],
  quiz: [
    { question: 'Which package is imported automatically?', options: ['java.util', 'java.lang', 'java.io', 'None'], answer: 1, explanation: 'Therefore `String` needs no import.' },
    { question: 'Does import java.util.* include java.util.concurrent?', options: ['Yes', 'No', 'Only interfaces', 'Only since Java 21'], answer: 1, explanation: 'These are separate packages.' },
    { question: 'What must correspond to the package name?', options: ['The class name', 'The folder structure', 'The method name', 'The JDK version'], answer: 1, explanation: 'Otherwise classes are not found.' },
  ],
  diagrams: [],
};
