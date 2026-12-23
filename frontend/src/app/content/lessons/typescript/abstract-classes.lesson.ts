import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'abstract-classes',
  title: 'Abstract Classes',
  level: 'intermediate',
  minutes: 25,
  summary: 'Base classes with gaps that subclasses must fill, the template method pattern, and what remains of them at run time.',

  definition: [
    'An abstract class cannot be created directly. It serves only as a base for others.',
    'It can contain finished methods and abstract members. These have only a signature, and each concrete subclass must implement them.',
  ],
  why: [
    'A process is often always the same, and only single steps differ. The process stands in the base class, the steps in the subclasses.',
    'The compiler makes sure that no step is forgotten.',
  ],
  internals: [
    '`abstract` is a TypeScript word. At run time, a normal class remains, so `new` would work there. The compiler prevents it.',
    'Methods, fields, getters and setters can be abstract. They have no body and no initial value.',
    'A subclass that does not implement everything must be `abstract` itself.',
    'Abstract members may be `protected` but not `private`.',
    'Abstract fields are not available in the constructor of the base class, because the subclass sets them later. TypeScript reports direct access.',
    'In contrast to an interface, the class exists at run time. So `instanceof` and Angular\'s dependency injection can use it.',
  ],
  syntax: [
    {
      title: 'Abstract members',
      level: 'beginner',
      language: 'typescript',
      code: `abstract class Exporter {
  abstract readonly extension: string;              // field
  protected abstract format(rows: string[][]): string;   // method

  export(name: string, rows: string[][]): string {  // finished method
    return name + '.' + this.extension + '\\n' + this.format(rows);
  }
}

class CsvExporter extends Exporter {
  readonly extension = 'csv';
  protected format(rows: string[][]) { return rows.map((r) => r.join(',')).join('\\n'); }
}

// @ts-expect-error  Cannot create an instance of an abstract class
void (() => new Exporter());
new CsvExporter().export('list', [['a', 'b']]);`,
    },
  ],
  examples: [
    {
      title: 'Shapes that must know their area',
      level: 'beginner',
      language: 'typescript',
      filename: 'shapes.ts',
      code: `abstract class Shape {
  constructor(readonly name: string) {}
  abstract area(): number;
  compare(other: Shape): string {
    return this.area() > other.area() ? this.name : other.name;
  }
}

class Circle extends Shape {
  constructor(private readonly radius: number) { super('circle'); }
  area() { return Math.PI * this.radius ** 2; }
}
class Square extends Shape {
  constructor(private readonly side: number) { super('square'); }
  area() { return this.side ** 2; }
}

const circle = new Circle(2), square = new Square(3);
console.log(circle.area().toFixed(2), square.area());
console.log('larger:', circle.compare(square));

// @ts-expect-error  Non-abstract class 'Star' does not implement inherited abstract member area
class Star extends Shape {}
void Star;`,
      output: `12.57 9
larger: circle`,
      runnable: true,
      steps: [
        'Nobody knows the area of a "shape" in general, so `area` is abstract.',
        '`compare` can nevertheless be written in the base class, because every concrete shape will have an `area`.',
        '`Star` forgets the method, and the compiler reports it at once.',
      ],
    },
    {
      title: 'Template method: a fixed process with steps',
      level: 'intermediate',
      language: 'typescript',
      filename: 'import.ts',
      code: `abstract class Importer<T> {
  readonly log: string[] = [];

  // The process is fixed
  run(text: string): T[] {
    const rows = this.parse(text);
    const valid = rows.filter((row) => this.isValid(row));
    this.log.push(valid.length + ' of ' + rows.length + ' imported');
    this.finished(valid);
    return valid;
  }
  protected abstract parse(text: string): T[];
  protected isValid(_row: T): boolean { return true; }    // may be replaced
  protected finished(_rows: readonly T[]): void {}        // may be replaced
}

interface Student { name: string; mark: number; }

class StudentCsvImporter extends Importer<Student> {
  protected parse(text: string): Student[] {
    return text.split('\\n').map((line) => {
      const [name = '', mark = ''] = line.split(',');
      return { name, mark: Number(mark) };
    });
  }
  protected override isValid({ name, mark }: Student) { return name !== '' && mark >= 0 && mark <= 100; }
}
class NameListImporter extends Importer<string> {
  protected parse(text: string) { return text.split(';'); }
  protected override finished(rows: readonly string[]) { this.log.push('last: ' + rows.at(-1)); }
}

const csv = new StudentCsvImporter();
console.log(csv.run('Asha,90\\nRavi,abc\\n,50'), csv.log);
const names = new NameListImporter();
names.run('a;b;c');
console.log(names.log);`,
      output: `[ { name: 'Asha', mark: 90 } ] [ '1 of 3 imported' ]
[ '3 of 3 imported', 'last: c' ]`,
      runnable: true,
      steps: [
        '`run` contains the order of the steps. This is the template method.',
        '`parse` is abstract and must be supplied by each importer.',
        '`isValid` and `finished` are hooks: they have a default and can be replaced.',
        'For hooks, `override` is written. For implementing abstract methods it is optional, because the compiler checks this anyway.',
        '`Number("abc")` is NaN, and all comparisons with it are false. So the line is sorted out.',
      ],
    },
    {
      title: 'Traps, and the version with functions',
      level: 'advanced',
      language: 'typescript',
      filename: 'traps.ts',
      code: `// 1. The base constructor runs before the fields of the subclass
abstract class Widget {
  constructor() { this.render(); }
  protected abstract render(): void;
}
class Title extends Widget {
  private readonly text = 'Hello';
  protected render() { console.log('render:', this.text); }
}
new Title();

// 2. At run time, "abstract" does not exist
abstract class Plugin { abstract start(): string; stop() { return 'stopped'; } }
const create = Plugin as unknown as new () => Plugin;
const broken = new create();
console.log(broken.stop(), typeof broken.start);

// 3. Accepting a class, but only a concrete one
function boot(Type: new () => Plugin): string { return new Type().start(); }
class Clock extends Plugin { start() { return 'tick'; } }
console.log(boot(Clock));
// @ts-expect-error  Cannot assign an abstract constructor type to a non-abstract constructor type
void (() => boot(Plugin));

// 4. The same process by composition: steps as parameters
interface ImportSteps<T> { parse(text: string): T[]; isValid?(row: T): boolean; }
const runImport = <T>(text: string, { parse, isValid = () => true }: ImportSteps<T>): T[] => parse(text).filter(isValid);
console.log(runImport('1;x;3', { parse: (t) => t.split(';').map(Number), isValid: (n) => !Number.isNaN(n) }));`,
      output: `render: undefined
stopped undefined
tick
[ 1, 3 ]`,
      runnable: true,
      steps: [
        'While the base constructor runs, `text` has not been set yet. So never call abstract methods in the constructor.',
        'With an assertion, the abstract class can be created after all. The missing method is then `undefined`.',
        '`new () => Plugin` demands a class that can be created. `abstract new () => Plugin` would also accept the abstract one.',
        'With functions as parameters, no class is needed for a simple process. If there are only a few steps without shared state, this is shorter and easier to test.',
      ],
    },
  ],
  lineByLine: [
    { code: 'protected abstract parse(text: string): T[];', note: 'Only the signature. The subclass supplies the body.' },
    { code: 'run(text: string): T[]', note: 'The fixed process, used by all subclasses.' },
    { code: 'protected override isValid(…)', note: 'Replaces a hook with a default.' },
    { code: 'abstract new () => Plugin', note: 'The type for classes that may also be abstract.' },
  ],
  realWorld: [
    'In Angular, an abstract class is often used as a token: `{ provide: Storage, useClass: LocalStorage }`.',
    'Passport strategies and NestJS guards are extended or implemented in this way.',
    'Java frameworks such as Spring use the template method a lot. In TypeScript, functions are more common.',
  ],
  mistakes: [
    { mistake: 'Calling abstract methods in the constructor.', fix: 'Use a separate method such as `init()`.' },
    { mistake: 'An abstract class with only abstract members.', fix: 'Use an interface, unless you need it at run time.' },
    { mistake: 'Giving an abstract method a body.', fix: 'Either abstract or a default, not both.' },
    { mistake: 'Too many hooks.', fix: 'The process becomes impossible to follow. Split it up.' },
    { mistake: 'Making abstract members public without need.', fix: 'Use `protected`, so that only the process calls them.' },
  ],
  bestPractices: [
    'Make only the steps abstract that really differ.',
    'Keep the process in one method, and document the order.',
    'Give optional steps a harmless default.',
    'Check first whether functions as parameters are enough.',
    'Name classes by their task, not `BaseX` or `AbstractX` if a better name exists.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an abstract class in TypeScript?', answer: 'A class that cannot be created directly and serves as a base. It can have finished methods and abstract members without a body. Each concrete subclass must implement the abstract members, and the compiler checks it.' },
    { level: 'beginner', question: 'Can an abstract class in TypeScript have a constructor?', answer: 'Yes. It is called by subclasses with `super(…)` and can set common fields. Only `new` on the abstract class itself is forbidden. Abstract methods should not be called in it, because the fields of the subclass do not exist yet.' },
    { level: 'intermediate', question: 'What is the template method pattern?', answer: 'A base class determines the order of steps in one method and leaves single steps to subclasses, as abstract methods or hooks with a default. Examples are importing data in different formats or a test process with setup and cleanup. The common process exists once, and errors in it are corrected in one place.' },
    { level: 'intermediate', question: 'What remains of an abstract class after compilation?', answer: 'A normal JavaScript class with the finished methods. The word `abstract` and the signatures without a body disappear. So `instanceof` works, and the class can be used as a token in dependency injection, in contrast to an interface. The protection against `new` exists only in the compiler.' },
    { level: 'advanced', question: 'How do you type a function parameter that accepts an abstract class?', answer: 'With an abstract constructor type: `abstract new (...args: any[]) => T`. It accepts abstract and concrete classes, but does not allow `new`. This is suitable for tokens or `instanceof` checks, for example `function get<T>(token: abstract new (...args: never[]) => T): T`. For creating instances, `new () => T` is needed, which refuses abstract classes.' },
    { level: 'scenario', question: 'Your abstract base class for pages calls this.load() in the constructor, and subclasses complain about undefined fields. How do you solve it?', answer: 'The base constructor runs before the fields of the subclass are initialised. Remove the call from the constructor and let the framework or the creator call a method such as `init()`. In Angular, use `ngOnInit`, or better a resource that depends on signals. A static method `create()` can combine creation and initialisation. Then check whether a base class is necessary at all, or whether an injected helper service would do.' },
    { level: 'production', question: 'When would you choose an abstract class as a dependency injection token over an InjectionToken with an interface?', answer: 'The abstract class is type and token at the same time, so `inject(Storage)` is typed without further effort, and implementations with `extends` or `implements` are checked. It remains in the bundle but is tiny. An `InjectionToken<T>` is better for values such as configuration, functions or several providers, and if a default is needed through `factory`. Do not use inheritance just for the token: implementations can also write `implements Storage`. Choose one way per project and document it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Payment types', task: 'Write an abstract class `Payment` with card and UPI as subclasses.', expected: 'A receipt is printed by the base class for both.' },
    { level: 'intermediate', title: 'Report', task: 'Write a template method for reports with heading, rows and an optional footer.', expected: 'Two formats, such as text and HTML, share the process.' },
    { level: 'advanced', title: 'Without inheritance', task: 'Rewrite the solution of the second task with functions as parameters and compare both.', expected: 'A reasoned recommendation with length, tests and extensibility.' },
  ],
  quiz: [
    { question: 'What happens with "new Shape()" if Shape is abstract?', options: ['It works', 'The compiler reports an error', 'It returns null', 'The abstract methods are empty'], answer: 1, explanation: 'Only concrete subclasses can be created.' },
    { question: 'What may an abstract class contain?', options: ['Only abstract methods', 'Abstract and finished members', 'Only fields', 'No constructor'], answer: 1, explanation: 'This is the main difference from an interface.' },
    { question: 'Which modifier is not possible for an abstract member?', options: ['protected', 'public', 'private', 'readonly'], answer: 2, explanation: 'Subclasses could not see it and therefore not implement it.' },
  ],
  diagrams: [],
};
