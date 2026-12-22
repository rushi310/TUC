import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'inheritance',
  title: 'Inheritance',
  level: 'intermediate',
  minutes: 25,
  summary: 'Extending classes in a typed way, calling the parent with super, the override keyword, and when a subclass breaks the contract.',

  definition: [
    'With `class B extends A`, B takes over all members of A and can add or replace some.',
    '`override` marks a method that deliberately replaces one from the base class.',
  ],
  why: [
    'Common behaviour is written once in the base class.',
    'Code that expects the base class also works with each subclass. The compiler checks whether the types fit.',
  ],
  internals: [
    'Before using `this`, the constructor of the subclass must call `super(…)`.',
    'A replaced method must remain compatible: it may accept more and return something more exact, but not demand more.',
    'With the option `noImplicitOverride`, `override` is compulsory. If the method is renamed in the base class, the compiler reports the orphaned version.',
    'Parameters of methods are compared loosely. `handle(event: ClickEvent)` may replace `handle(event: Event)`, although this is not safe.',
    'Visibility may be increased from `protected` to `public`, but not reduced.',
    'TypeScript allows only one base class, but any number of interfaces.',
  ],
  syntax: [
    {
      title: 'extends, super and override',
      level: 'beginner',
      language: 'typescript',
      code: `class Shape {
  constructor(readonly name: string) {}
  area(): number { return 0; }
  describe(): string { return this.name + ': ' + this.area().toFixed(1); }
}

class Circle extends Shape {
  constructor(private readonly radius: number) {
    super('Circle');                              // before this is used
  }
  override area(): number { return Math.PI * this.radius ** 2; }
  override describe(): string { return '○ ' + super.describe(); }
}

const shapes: Shape[] = [new Shape('Nothing'), new Circle(2)];
for (const shape of shapes) shape.describe();

if (shapes[1] instanceof Circle) shapes[1].area();    // narrowed to Circle`,
    },
  ],
  examples: [
    {
      title: 'Courses with special forms',
      level: 'beginner',
      language: 'typescript',
      filename: 'courses.ts',
      code: `class Course {
  constructor(readonly title: string, protected readonly price: number) {}
  total(): number { return this.price; }
  label(): string { return this.title + ' ₹' + this.total(); }
}
class SaleCourse extends Course {
  constructor(title: string, price: number, private readonly discount: number) {
    super(title, price);
  }
  override total(): number { return super.total() * (1 - this.discount); }
}
class FreeCourse extends Course {
  constructor(title: string) { super(title, 0); }
  override label(): string { return this.title + ' free'; }
}

const courses: Course[] = [new Course('Java', 1999), new SaleCourse('CSS', 500, 0.2), new FreeCourse('Git')];
for (const course of courses) console.log(course.label());`,
      output: `Java ₹1999
CSS ₹400
Git free`,
      runnable: true,
      steps: [
        'The list has the type `Course[]`, but contains different classes.',
        '`label()` from the base class calls `this.total()`. With a `SaleCourse` this is the replaced version.',
        '`super.total()` uses the calculation of the parent.',
        'The loop does not need to know which kind it has. This is polymorphism.',
      ],
    },
    {
      title: 'What override prevents',
      level: 'intermediate',
      language: 'typescript',
      filename: 'override.ts',
      code: `class Logger {
  write(text: string): string { return 'log: ' + text; }
}

class FileLogger extends Logger {
  // @ts-expect-error  This member cannot have an 'override' modifier because it is not declared in 'Logger'. Did you mean 'write'?
  override wirte(text: string): string { return 'file: ' + text; }
}
console.log(new FileLogger().write('a'));          // the typing error would go unnoticed

class UpperLogger extends Logger {
  override write(text: string, prefix = ''): string {  // an additional optional parameter: fine
    return super.write(prefix + text.toUpperCase());
  }
}
console.log(new UpperLogger().write('b', '> '));

class StrictLogger extends Logger {
  // @ts-expect-error  Type 'string' is not assignable: demands one more argument than the base class
  override write(text: string, level: number): string { return level + text; }
}
void StrictLogger;

class LengthLogger extends Logger {
  // @ts-expect-error  Type 'number' is not assignable to type 'string'
  override write(text: string): number { return text.length; }
}
void LengthLogger;`,
      output: `log: a
log: > B`,
      runnable: true,
      steps: [
        'With `override`, the compiler notices that "wirte" does not exist in the base class.',
        'Without it, a new method would be created, and the old one would silently remain active.',
        'Additional optional parameters are harmless, because every old call still works.',
        'A further required parameter or another result type would break code that expects a `Logger`.',
      ],
    },
    {
      title: 'The substitution principle and its gaps',
      level: 'advanced',
      language: 'typescript',
      filename: 'liskov.ts',
      code: `// Types fit, behaviour does not
class Rectangle {
  constructor(public width: number, public height: number) {}
  resize(width: number, height: number) { this.width = width; this.height = height; }
  area() { return this.width * this.height; }
}
class Square extends Rectangle {
  constructor(size: number) { super(size, size); }
  override resize(width: number) { this.width = width; this.height = width; }
}
const stretch = (r: Rectangle) => { r.resize(10, 2); return r.area(); };
console.log(stretch(new Rectangle(1, 1)), stretch(new Square(1)));

// Methods are compared loosely
class Animal { name = 'animal'; }
class Dog extends Animal { bark() { return this.name + ' barks'; } }
class Shelter { accept(animal: Animal): string { return animal.name; } }
class DogShelter extends Shelter {
  override accept(dog: Dog): string { return dog.bark(); }     // accepted by the compiler
}
const shelter: Shelter = new DogShelter();
try { shelter.accept(new Animal()); } catch (error) { console.log((error as Error).name); }

// Better: shared contract instead of a wrong "is a"
interface Shape { area(): number; }
const rectangle = (w: number, h: number): Shape => ({ area: () => w * h });
const square = (size: number): Shape => rectangle(size, size);
console.log([rectangle(10, 2), square(3)].map((s) => s.area()));

// Own errors are a good use of inheritance
class AppError extends Error {
  constructor(message: string, readonly code: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}
class NotFoundError extends AppError { constructor(what: string) { super(what + ' not found', 'NOT_FOUND'); } }
const error: Error = new NotFoundError('course 7');
if (error instanceof AppError) console.log(error.name, error.code, error.message);`,
      output: `20 100
TypeError
[ 20, 9 ]
NotFoundError NOT_FOUND course 7 not found`,
      runnable: true,
      steps: [
        'A square is mathematically a rectangle. But code that sets width and height separately gets a wrong result.',
        'The Liskov substitution principle says: a subclass must fulfil everything that callers may expect from the base class.',
        '`DogShelter` demands more than `Shelter`. TypeScript allows this for methods, and it fails at run time.',
        'An interface with two independent implementations avoids the problem.',
        'Error classes are a case in which inheritance fits well. `new.target.name` gives the name of the concrete class.',
      ],
    },
  ],
  lineByLine: [
    { code: 'super(title, price);', note: 'Must come before the first use of `this`.' },
    { code: 'override total(): number', note: 'Deliberate replacement, checked by the compiler.' },
    { code: 'super.total()', note: 'The version of the base class.' },
    { code: 'error instanceof AppError', note: 'Also true for all subclasses.' },
  ],
  realWorld: [
    'In Angular, inheritance between components is rare. Directives, services and `hostDirectives` are preferred.',
    'In web components, you must extend `HTMLElement`.',
    'Frameworks such as NestJS offer base classes for exceptions and guards.',
  ],
  mistakes: [
    { mistake: 'Leaving out `override`.', fix: 'Switch on `noImplicitOverride`.' },
    { mistake: 'Inheriting to share two helper functions.', fix: 'Use functions or an injected service.' },
    { mistake: 'Empty or throwing methods in a subclass: "not supported".', fix: 'The subclass does not fit. Split the base class or use interfaces.' },
    { mistake: 'Calling overridden methods in the base constructor.', fix: 'Fields of the subclass are not yet set.' },
    { mistake: 'Deep hierarchies.', fix: 'Two levels are usually enough.' },
  ],
  bestPractices: [
    'Inherit only for a true "is a" relationship.',
    'Always write `override`.',
    'Let the base class decide what may be replaced, and document it.',
    'Prefer interfaces and composition.',
    'Run the tests of the base class with every subclass.',
  ],
  interview: [
    { level: 'beginner', question: 'How does a subclass call the constructor and methods of its parent?', answer: 'The constructor with `super(arguments)`, before `this` is used for the first time. Methods with `super.method()`. If the subclass has no constructor of its own, the arguments are passed on automatically.' },
    { level: 'beginner', question: 'What is the override keyword for?', answer: 'It says that a method deliberately replaces one from the base class. The compiler reports an error if there is no such method, for example because of a typing mistake or after renaming. With `noImplicitOverride`, the word is compulsory.' },
    { level: 'intermediate', question: 'Which rules must an overriding method follow in TypeScript?', answer: 'It must be usable wherever the base method is expected. It may have further optional parameters and return a more exact type. It must not need additional required arguments or return another type. Visibility must not be reduced. For parameter types the check for methods is loose, so narrower types are accepted although this is risky.' },
    { level: 'intermediate', question: 'Can a TypeScript class extend several classes?', answer: 'No, only one. It can implement any number of interfaces, but these bring no code. To combine code from several sources, use composition or mixins: functions that take a class and return an extended one. Composition is usually easier to understand.' },
    { level: 'advanced', question: 'What is the Liskov substitution principle, and can the compiler enforce it?', answer: 'Objects of a subclass must be usable in place of the base class without callers noticing anything wrong. The compiler checks only signatures: names, parameters and results. It does not see whether promises about behaviour are kept, as the example with square and rectangle shows. So documented rules and tests that run for all subclasses are necessary. Narrower parameter types in methods are a gap even in the type check.' },
    { level: 'scenario', question: 'After renaming a method in a base class, one subclass no longer works, but everything compiles. How could that happen, and how do you prevent it?', answer: 'The subclass had replaced the old name without `override`. After the renaming, its method is simply an additional one that nobody calls. Rename it there as well. Then switch on `noImplicitOverride` and add `override` everywhere; for existing code there is an automatic correction in the editor. In future rename with the function of the editor, which also finds subclasses. A test of the behaviour of each subclass would have shown the error.' },
    { level: 'production', question: 'You maintain a library with a base class that others extend. How do you change it safely?', answer: 'Everything `protected` and every overridable method is part of the public interface. So even calling a method in a different order can break subclasses. Keep the surface small, and document which methods are meant for extension. New methods can collide with names in subclasses, so release them in a minor version with care and incompatible changes only in a main version. Offer tests that users can run against their subclasses. In the long run replace the base class by functions and interfaces.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Vehicles', task: 'Write a base class `Vehicle` and two subclasses with their own calculation of tax.', expected: 'A list of all vehicles is processed without `if` for the type.' },
    { level: 'intermediate', title: 'Switch on noImplicitOverride', task: 'Activate the option in an example project and correct all messages.', expected: 'At least one orphaned method is found and explained.' },
    { level: 'advanced', title: 'Replace inheritance', task: 'Turn a three-level hierarchy of report generators into composition.', expected: 'The same tests pass, and a new combination needs no class.' },
  ],
  quiz: [
    { question: 'What must stand in the constructor of a subclass before "this"?', options: ['override', 'super()', 'new', 'return'], answer: 1, explanation: 'The base class creates the object.' },
    { question: 'What does override report?', options: ['Slow methods', 'A missing method in the base class', 'Private methods', 'Too many parameters in general'], answer: 1, explanation: 'So typing errors and renamed methods are noticed.' },
    { question: 'May an overriding method demand an additional required parameter?', options: ['Yes', 'No', 'Only with override', 'Only if private'], answer: 1, explanation: 'Callers who know only the base class would not pass it.' },
  ],
  diagrams: [],
};
