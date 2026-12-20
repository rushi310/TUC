import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'tree-shaking',
  title: 'Tree Shaking',
  level: 'advanced',
  minutes: 15,
  summary: 'Removing unused code when building: prerequisites, side effects, services without providers, and how to write code that can be removed.',

  definition: [
    'Tree shaking means that the build removes exported code that nobody uses.',
  ],
  why: [
    'You often use only small parts of libraries and of your own shared code. The rest should not be delivered.',
  ],
  internals: [
    'The prerequisite is ES modules: `import` and `export` are fixed and can be analysed. With CommonJS (`require`), this hardly works.',
    'Code with side effects at the top level must stay, for example `window.x = 1` or `registerSomething()`, since removing it could change the behaviour.',
    'With `"sideEffects": false` in `package.json`, a library assures that its files have no such effects.',
    '`/* @__PURE__ */` before a call says the same for this call.',
    'Services with `@Service()` or `providedIn: \'root\'` are removed if nobody injects them. Services listed in `providers` always stay, since there is a reference.',
    'Standalone components import only what they use. With NgModules, often much more came along.',
    'Classes are removed as a whole and not method by method. Functions can be removed individually.',
    'Angular warns during the build about CommonJS dependencies.',
  ],
  syntax: [
    {
      title: 'Writing removable code',
      level: 'beginner',
      language: 'typescript',
      code: `import { InjectionToken, Service } from '@angular/core';

@Service()                                                       // not injected anywhere: removed
export class Statistics {}

export const API_URL = new InjectionToken<string>('API_URL', { providedIn: 'root', factory: () => '/api' });    // same here

export const toEuro = (cents: number): string => (cents / 100).toFixed(2);     // single functions are removed individually`,
    },
  ],
  examples: [
    {
      title: 'Unused services',
      level: 'beginner',
      language: 'typescript',
      filename: 'providers.ts',
      code: `import { ApplicationConfig, Service } from '@angular/core';

@Service()
export class Used { name = 'used'; }

@Service()
export class Unused { name = 'unused'; }                        // nobody injects it

@Service({ autoProvided: false })
export class Listed { name = 'listed'; }                        // is in providers but nobody injects it

export const appConfig: ApplicationConfig = { providers: [Listed] };`,
      output: `In the bundle: Used (if injected somewhere), Listed
Removed:       Unused`,
      steps: [
        'With automatically provided services, the reference runs from the consumer to the service. Without a consumer, there is no reference.',
        'With `providers: [Listed]`, the configuration refers to the class. The build cannot know that nobody asks for it.',
        'Therefore list in `providers` only what is really needed there.',
      ],
    },
    {
      title: 'Side effects',
      level: 'intermediate',
      language: 'typescript',
      filename: 'side-effects.ts',
      code: `// --- colors.ts
console.log('colors.ts was executed');                          // side effect: the file must stay
export const red = '#c00';
export const blue = '#00c';

// --- create.ts
const registry = new Map<string, number>();
function register(name: string): number { registry.set(name, registry.size); return registry.size; }

export const first = register('first');                         // may have effects: stays even if unused
export const second = /* @__PURE__ */ register('second');       // declared as pure: may be removed if unused

// --- main.ts
import { red } from './colors';
import { first } from './create';

console.log(red, first);`,
      output: `colors.ts was executed
#c00 1`,
      runnable: true,
      steps: [
        'The line in `colors.ts` runs although only `red` is needed.',
        'The build cannot see whether `register` has an effect, so `first` would stay even without being used.',
        '`@__PURE__` is a promise of the author. If it is wrong, something necessary is missing in production but not in development.',
      ],
    },
    {
      title: 'Building a library that can be divided',
      level: 'advanced',
      language: 'typescript',
      filename: 'library.ts',
      code: `// --- as-class.ts
/** One class with everything: whoever needs sum also gets report. */
export class NumberTools {
  static sum(n: readonly number[]): number { return n.reduce((a, b) => a + b, 0); }
  static report(n: readonly number[]): string { return 'a very long report about ' + n.length + ' numbers'; }
}

// --- as-functions.ts
export const sum = (n: readonly number[]): number => n.reduce((a, b) => a + b, 0);
export const report = (n: readonly number[]): string => 'a very long report about ' + n.length + ' numbers';

// --- features.ts
/** Optional parts are passed in. What is not passed is not imported. Angular does it with withXyz(). */
export interface Feature { readonly name: string; apply(text: string): string; }
export const withUpperCase = (): Feature => ({ name: 'upper', apply: (t) => t.toUpperCase() });
export const withBorder = (): Feature => ({ name: 'border', apply: (t) => \`[\${t}]\` });
export const provideText = (...features: readonly Feature[]) => (text: string): string => features.reduce((t, f) => f.apply(t), text);

// --- main.ts
import { NumberTools } from './as-class';
import { sum } from './as-functions';
import { provideText, withBorder } from './features';

console.log(NumberTools.sum([1, 2]), sum([1, 2]));
console.log(provideText(withBorder())('hello'));`,
      output: `3 3
[hello]`,
      runnable: true,
      steps: [
        'With the class, `report` remains in the bundle, because the build does not look inside classes for unused methods.',
        'With the functions, only `sum` remains.',
        '`withBorder()` is passed in, `withUpperCase` is never imported and disappears. `provideRouter(routes, withComponentInputBinding())` works according to the same pattern.',
        'A setting such as `{ upperCase: false }` would not have this effect, because the code for it would have to be present.',
      ],
    },
  ],
  lineByLine: [
    { code: '"sideEffects": false', note: 'Assures that files have no effects when loading.' },
    { code: '/* @__PURE__ */', note: 'Declares a call as free of effects.' },
    { code: '@Service()', note: 'Removed if nobody injects it.' },
    { code: 'provideX(withY())', note: 'Optional parts arrive only when used.' },
  ],
  realWorld: [
    'Date libraries with single functions instead of one large object.',
    '`provideRouter` and `provideClientHydration` with features.',
    'Icon libraries from which only the used icons are delivered.',
  ],
  mistakes: [
    { mistake: 'CommonJS libraries.', fix: 'They are taken over completely. Choose an ESM variant.' },
    { mistake: 'Barrel files with files that have side effects.', fix: 'Everything stays. Import directly.' },
    { mistake: 'Wrong `"sideEffects": false`.', fix: 'Styles or registrations are missing in production. List exceptions.' },
    { mistake: 'Testing only in development.', fix: 'Removal takes place only in the production build. Test this too.' },
  ],
  bestPractices: [
    'Prefer functions to classes with static methods.',
    'Avoid work at the top level of a file.',
    'Let services be provided automatically.',
    'Check the size before adding a new dependency.',
    'Pay attention to warnings about CommonJS.',
  ],
  interview: [
    { level: 'beginner', question: 'What is tree shaking?', answer: 'The removal of unused code during the build. The tool follows the imports from the entry point and leaves out exports that nobody uses. The result is a smaller bundle.' },
    { level: 'beginner', question: 'Why are ES modules important for it?', answer: 'Their imports and exports are fixed and can be evaluated without executing the code. With CommonJS, `require` can be called at any point with a calculated name, so the tool does not know what is needed, and must include everything.' },
    { level: 'intermediate', question: 'Why can a service with providedIn root be removed, but one in providers cannot?', answer: 'With automatic provision, only the consumers refer to the service. If there are none, nobody refers to it. In `providers`, the configuration itself refers to the class, so it counts as used, even if nobody injects it.' },
    { level: 'intermediate', question: 'What are side effects of a module?', answer: 'Everything that happens when loading and is noticeable outside: changing global variables, logging, registering something, importing CSS. Such a file must not be removed, even if none of its exports are used. With `"sideEffects": false` or a list in `package.json`, the author states which files are harmless.' },
    { level: 'advanced', question: 'Why does Angular offer functions such as withViewTransitions() instead of options in an object?', answer: 'An option such as `{ viewTransitions: false }` is a value that is only known at run time, so the code for it must always be included. A function that is imported and passed creates a reference only when it is used. Without the import, the build removes the entire feature. This pattern suits own libraries too, if optional parts are large. The price is a somewhat longer configuration.' },
    { level: 'scenario', question: 'You import one function from a utility library, and the bundle grows by 70 kB. What do you check?', answer: 'With the analysis, see what is really included. Causes: the library is CommonJS, it exports one large object, its files have side effects, or `sideEffects` is missing in `package.json`. Options: import a subpath if the library offers one, use the ESM variant, write the function yourself if it is short, or choose another library. Modern JavaScript covers much of it, such as `Object.groupBy`, `structuredClone` and `Intl`. Afterwards lower the budget.' },
    { level: 'production', question: 'After switching on "sideEffects": false in your company\'s own UI library, icons are missing in production. How do you proceed?', answer: 'Roll back the version first. The icons are registered when a file is loaded, and this file is imported without using an export. According to the statement it is free of effects, so it has been removed. In development, this is not noticeable, because nothing is removed there. Solution: list the exceptions, such as `"sideEffects": ["./icons/register.js", "**/*.css"]`, or better, replace the hidden registration by an explicit function `provideIcons()`. Add a test to the library that builds a small application in production mode and checks it in the browser. Document the rule "no effects at the top level".' },
  ],
  assignments: [
    { level: 'beginner', title: 'Comparing', task: 'Build a program with a class of ten static methods and one with ten functions, use one each and compare the size.', expected: 'You explain the difference.' },
    { level: 'intermediate', title: 'Side effects', task: 'Find out with a production build which of five exports remain.', expected: 'Your prediction is correct for each one.' },
    { level: 'advanced', title: 'Feature functions', task: 'Design a service with two optional features according to the `withXyz` pattern.', expected: 'An unused feature is missing in the bundle.' },
  ],
  quiz: [
    { question: 'What prevents the removal of unused code?', options: ['Short names', 'Side effects at the top level', 'import type', 'Comments'], answer: 1, explanation: 'The effect could be needed.' },
    { question: 'Which service is always in the bundle?', options: ['One with @Service() that nobody injects', 'One listed in the application\'s providers', 'None', 'One in a comment'], answer: 1, explanation: 'The configuration refers to it.' },
    { question: 'What is removed if only one method of a class is used?', options: ['All other methods', 'The whole class', 'Nothing from the class', 'The constructor'], answer: 2, explanation: 'Classes remain as a whole.' },
  ],
  diagrams: [],
};
