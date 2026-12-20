import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'this-keyword',
  title: 'The this Keyword',
  level: 'beginner',
  minutes: 15,
  summary: 'The reference to the current object: resolving name conflicts, passing itself on, chaining calls, and its limits in static methods.',

  definition: [
    '`this` refers to the object on which the method was called or that is just being created.',
  ],
  why: [
    'Parameters often have the same name as fields. With `this`, it is clear which one is meant.',
  ],
  internals: [
    '`this.name` is the field, `name` the local variable or parameter that hides it.',
    '`this(...)` calls another constructor.',
    '`return this;` allows chained calls: `a.add(1).add(2)`.',
    '`this` can be passed as an argument: `registry.register(this)`.',
    'There is no `this` in `static` methods, as they do not belong to an object.',
    'In a lambda, `this` is the surrounding object. In an anonymous class, it is the object of this class. With `Outer.this`, you reach the outer one.',
    '`this` cannot be reassigned.',
  ],
  syntax: [
    {
      title: 'Uses',
      level: 'beginner',
      language: 'java',
      code: `class Point {
    private int x;
    Point(int x) { this.x = x; }                    // field = parameter
    Point() { this(0); }                            // other constructor
    Point move(int by) { x += by; return this; }    // chaining
    boolean isSame(Point other) { return this == other; }
}`,
    },
  ],
  examples: [
    {
      title: 'Shadowing',
      level: 'beginner',
      language: 'java',
      filename: 'Shadowing.java',
      code: `public class Shadowing {
    static class User {
        private String name = "unset";

        void wrong(String name) { name = name; }          // assigns the parameter to itself
        void right(String name) { this.name = name; }
        String getName() { return name; }                  // nothing hides it: this is not necessary
    }

    public static void main(String[] args) {
        User user = new User();
        user.wrong("Asha");
        System.out.println(user.getName());
        user.right("Asha");
        System.out.println(user.getName());
    }
}`,
      output: `unset
Asha`,
      runnable: true,
      steps: [
        'In `wrong`, both names mean the parameter. The field does not change.',
        'If no local variable has the same name, `this.` is optional.',
      ],
    },
    {
      title: 'Chaining and passing on',
      level: 'intermediate',
      language: 'java',
      filename: 'Fluent.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class Fluent {
    static class Query {
        private final List<String> parts = new ArrayList<>();
        Query select(String columns) { parts.add("SELECT " + columns); return this; }
        Query from(String table) { parts.add("FROM " + table); return this; }
        Query limit(int n) { parts.add("LIMIT " + n); return this; }
        String text() { return String.join(" ", parts); }
    }

    static class Chat {
        private final List<Member> members = new ArrayList<>();
        void join(Member member) { members.add(member); }
        void send(Member from, String text) { for (Member m : members) if (m != from) m.receive(from, text); }
    }

    static class Member {
        private final String name; private final Chat chat;
        Member(String name, Chat chat) { this.name = name; this.chat = chat; }
        void enter() { chat.join(this); }                       // passes itself on
        void say(String text) { chat.send(this, text); }
        void receive(Member from, String text) { System.out.println(name + " reads from " + from.name + ": " + text); }
    }

    public static void main(String[] args) {
        System.out.println(new Query().select("name").from("users").limit(5).text());
        Chat chat = new Chat();
        Member asha = new Member("Asha", chat), ben = new Member("Ben", chat);
        asha.enter();
        ben.enter();
        asha.say("Hello");
    }
}`,
      output: `SELECT name FROM users LIMIT 5
Ben reads from Asha: Hello`,
      runnable: true,
      steps: [
        'Each method returns the same object, so the next call can be attached directly.',
        'The member passes itself to the chat so that it knows whom to inform.',
        '`enter()` is a separate method. If `this` were passed on in the constructor, others could see a half-finished object.',
      ],
    },
    {
      title: 'this in inner classes and lambdas',
      level: 'advanced',
      language: 'java',
      filename: 'InnerThis.java',
      code: `import java.util.function.Supplier;

public class InnerThis {
    private final String name = "outer";

    void show() {
        Supplier<String> lambda = () -> this.name;                       // the surrounding object
        Supplier<String> anonymous = new Supplier<>() {
            private final String name = "anonymous";
            @Override public String get() { return this.name + " / " + InnerThis.this.name; }
        };
        System.out.println(lambda.get());
        System.out.println(anonymous.get());
    }

    class Part {                                                          // inner class: knows its outer object
        private final String name = "part";
        String names() { return this.name + " of " + InnerThis.this.name; }
    }

    static String helper(InnerThis object) { return object.name; }        // static: no this, therefore a parameter

    public static void main(String[] args) {
        InnerThis object = new InnerThis();
        object.show();
        System.out.println(object.new Part().names());
        System.out.println(helper(object));
    }
}`,
      output: `outer
anonymous / outer
part of outer
outer`,
      runnable: true,
      steps: [
        'A lambda has no `this` of its own.',
        'An anonymous class is an object of its own with its own `this`. The outer one is reached with the class name.',
        'An inner class keeps a hidden reference to the outer object. This can prevent it from being removed from memory. Use `static` classes if the outer object is not needed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'this.name = name;', note: 'Field receives the value of the parameter.' },
    { code: 'return this;', note: 'Makes chaining possible.' },
    { code: 'chat.join(this)', note: 'Passes the current object.' },
    { code: 'Outer.this', note: 'Outer object from an inner class.' },
  ],
  realWorld: [
    'Constructors and setters.',
    'Builders and fluent interfaces such as `StringBuilder`.',
    'Registering with other objects, for example as a listener.',
  ],
  mistakes: [
    { mistake: '`this` in a `static` method.', fix: '"non-static variable this cannot be referenced". Pass the object as a parameter.' },
    { mistake: 'Passing `this` on in the constructor.', fix: 'Others see an incomplete object. Register afterwards or in a factory method.' },
    { mistake: 'Forgetting `this` with the same names.', fix: 'The field remains unchanged.' },
    { mistake: 'Expecting a new object from `return this`.', fix: 'It is the same one. Changes affect all references.' },
  ],
  bestPractices: [
    'Use the same name for parameter and field, with `this`.',
    'Use `this` elsewhere only where it is necessary or agreed.',
    'Make fields `final`, so that the compiler reports forgotten assignments.',
    'Let immutable classes return new objects instead of `this`.',
    'Declare inner classes `static` where possible.',
  ],
  interview: [
    { level: 'beginner', question: 'What does this mean in Java?', answer: 'A reference to the current object, that is the one on which the method was called. With it, you can access its fields and methods or pass the object on.' },
    { level: 'beginner', question: 'When is this necessary?', answer: 'When a parameter or a local variable has the same name as a field, as in `this.name = name`. Also for calling another constructor with `this(...)` and for passing on or returning the current object.' },
    { level: 'intermediate', question: 'Why can this not be used in static methods?', answer: 'A static method belongs to the class and is called without an object. Therefore there is no current object that `this` could refer to. If the method needs one, it must be passed as a parameter.' },
    { level: 'intermediate', question: 'What is the advantage of returning this from a method?', answer: 'Calls can be chained: `builder.name("A").age(5).build()`. The code becomes shorter and reads like a sentence. The method must nevertheless be clear about whether it changes the object or delivers a new one, as `String` does.' },
    { level: 'advanced', question: 'Why is it dangerous to pass this on in the constructor?', answer: 'The object is not finished yet: later fields and the part of subclasses still have default values. Anyone who receives the reference may call methods that see `null` or 0. With several threads, another may even see `final` fields without their values, since the guarantee of the memory model applies only if `this` does not escape from the constructor. Typical cases: registering as a listener or starting a thread in the constructor. Solution: private constructor and a static factory method that first creates the object completely and then registers it.' },
    { level: 'scenario', question: 'A colleague wonders why, in their settings class, the method setColor(String color) has no effect. How do you help?', answer: 'I ask to see the method. If it says `color = color`, the parameter is assigned to itself. With a breakpoint, you see that the field stays the same after the line. `this.color = color` solves it. Then I show the warning of the development environment, which was probably overlooked, and suggest treating such warnings as errors. If the field is set correctly, the next suspicion is that they change a different object than the one displayed.' },
    { level: 'production', question: 'In a long-running application, memory rises steadily. The heap dump shows thousands of windows held by "this$0". What does that mean?', answer: '`this$0` is the hidden reference of an inner, non-static class to its outer object. Presumably, listeners or tasks were created as inner or anonymous classes and registered with a long-lived object, such as a timer, without being removed. As long as they exist, their windows also remain. Solution: remove the listeners when closing, declare the classes `static` and pass only what is needed, or use a lambda, which keeps the outer object only if it uses it. Check with a repeated opening and closing and a second heap dump. Add a rule of static analysis for inner classes that could be static.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Setters', task: 'Write a class with three fields and setters with the same parameter names.', expected: 'All values arrive correctly.' },
    { level: 'intermediate', title: 'Fluent interface', task: 'Build a class `Html` with chained methods for heading and paragraph.', expected: '`new Html().h1("A").p("B").text()` delivers the HTML.' },
    { level: 'advanced', title: 'Inner classes', task: 'Predict the output of a program in which lambda, anonymous and inner class each output `this.name`.', expected: 'You explain every line.' },
  ],
  quiz: [
    { question: 'What does this.x = x; do in a constructor?', options: ['It compares both', 'It assigns the parameter to the field', 'It assigns the field to the parameter', 'Nothing'], answer: 1, explanation: 'On the left is the field.' },
    { question: 'Where is there no this?', options: ['In constructors', 'In instance methods', 'In static methods', 'In lambdas of instance methods'], answer: 2, explanation: 'They belong to no object.' },
    { question: 'What does this refer to in a lambda?', options: ['The lambda', 'The surrounding object', 'null', 'The functional interface'], answer: 1, explanation: 'Only anonymous classes have their own.' },
  ],
  diagrams: [],
};
