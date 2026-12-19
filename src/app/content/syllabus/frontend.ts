import { DomainSyllabus } from '../../core/models/curriculum.models';
import { m, t } from './builder';

export const HTML: DomainSyllabus = {
  id: 'html',
  intro:
    'HTML describes the structure and meaning of web content. This track goes from your first document to semantic, accessible, SEO-friendly markup and explains how the browser parses HTML into the DOM it renders.',
  audience: 'Complete beginners and developers who learned HTML informally and want correct, accessible fundamentals.',
  prerequisites: ['Comfortable using a computer, a browser and a code editor'],
  outcomes: [
    'Write valid, semantic HTML5 documents from scratch',
    'Build accessible forms with native validation',
    'Explain how the browser turns markup into the DOM and renders it',
    'Apply SEO and accessibility best practices that interviewers ask about',
  ],
  modules: [
    m(1, 'HTML Foundations', { level: 'beginner', hours: 6, out: ['Create a valid HTML document', 'Use elements and attributes correctly'] }, [
      t('Introduction to HTML', 'What HTML is and is not|HTML, CSS and JavaScript roles|How a browser loads a page|Editors and DevTools'),
      t('HTML Document Structure', 'DOCTYPE|html, head and body|lang attribute|charset and viewport|Validating markup'),
      t('Elements and Attributes', 'Opening, closing and void elements|Nesting rules|Global attributes|Boolean attributes|id vs class'),
      t('Headings and Paragraphs', 'Heading hierarchy h1–h6|Paragraphs and line breaks|Inline text semantics: strong, em, code, mark|Quotations'),
      t('Lists', 'Ordered lists|Unordered lists|Description lists|Nested lists'),
    ]),
    m(2, 'Links, Media and Tables', { level: 'beginner', hours: 6, pre: ['HTML Foundations'], out: ['Build multi-page navigation', 'Embed responsive media', 'Mark up accessible data tables'] }, [
      t('Links and Navigation', 'Absolute vs relative URLs|Fragment links|target and rel="noopener"|nav landmark|Download and mailto links'),
      t('Images', 'img, alt text and decorative images|width and height to prevent layout shift|srcset and sizes|picture element|Lazy loading'),
      t('Tables', 'table, thead, tbody, tfoot|th scope|caption|colspan and rowspan|When not to use tables'),
      t('Audio and Video', 'audio and video elements|controls, autoplay and muted|Multiple sources|Captions with track'),
      t('Iframes', 'Embedding third-party content|sandbox attribute|allow and referrerpolicy|Security considerations'),
    ]),
    m(3, 'Forms', { level: 'beginner', hours: 8, pre: ['Links, Media and Tables'], out: ['Build accessible forms', 'Use native validation instead of reinventing it'] }, [
      t('Forms', 'form element, action and method|GET vs POST|label association|fieldset and legend|Submitting and resetting'),
      t('Input Types', 'text, email, password, number, tel, url|date and time inputs|checkbox and radio|select, option, datalist|textarea|file input'),
      t('Form Validation', 'required, min, max, step|minlength, maxlength, pattern|Constraint Validation API|Custom validity messages|Client vs server validation'),
    ]),
    m(4, 'Semantic and Modern HTML', { level: 'intermediate', hours: 8, pre: ['Forms'], out: ['Structure pages with landmarks', 'Write SEO-friendly metadata'] }, [
      t('Semantic HTML', 'header, nav, main, article, section, aside, footer|Landmarks for assistive tech|div soup vs semantics|figure and figcaption|time and address'),
      t('HTML5 Features', 'New semantic elements|Native media|canvas and svg|data-* attributes|details and summary|dialog element'),
      t('Meta Tags', 'description|viewport|robots|Open Graph and Twitter cards|theme-color|canonical link'),
      t('SEO Fundamentals', 'Crawling and indexing|Title and description|Heading structure|Structured data (JSON-LD)|Core Web Vitals basics'),
    ]),
    m(5, 'Accessibility', { level: 'intermediate', hours: 6, pre: ['Semantic and Modern HTML'], out: ['Meet WCAG AA basics in markup', 'Use ARIA only when native HTML cannot'] }, [
      t('Accessibility', 'Who benefits|WCAG principles (POUR)|Keyboard navigation and focus order|Accessible names|Color is not enough|Testing with screen readers and axe'),
      t('ARIA Attributes', 'First rule of ARIA|roles, states and properties|aria-label vs aria-labelledby|aria-describedby|aria-live regions|aria-expanded and aria-controls'),
    ]),
    m(6, 'HTML in the Browser', { level: 'advanced', hours: 6, pre: ['Accessibility'], out: ['Explain parsing, DOM and rendering', 'Use browser HTML APIs'] }, [
      t('DOM Fundamentals', 'Nodes, elements and text nodes|The DOM tree|Parent, child and sibling relations|DOM vs HTML source', { level: 'intermediate' }),
      t('Browser Rendering Basics', 'Parsing HTML into DOM|CSSOM|Render tree|Layout and paint|Compositing|Render-blocking resources: defer and async', { level: 'advanced' }),
      t('HTML APIs', 'Geolocation|Drag and drop|Web Storage|History API|Intersection Observer|Clipboard'),
      t('HTML Best Practices', 'Valid, semantic markup|Performance-friendly loading|Accessibility checklist|Security: rel, sandbox, CSP basics'),
    ]),
  ],
};

export const CSS: DomainSyllabus = {
  id: 'css',
  intro:
    'CSS controls presentation. You will learn how the browser decides which rule wins, how boxes are sized and laid out, and how to build responsive, maintainable interfaces with Flexbox, Grid and a clean architecture.',
  audience: 'Learners who know basic HTML and want to build real layouts confidently.',
  prerequisites: ['HTML Foundations and Semantic HTML'],
  outcomes: [
    'Predict how the cascade, specificity and inheritance resolve conflicts',
    'Build any layout with Flexbox and Grid',
    'Ship responsive, mobile-first designs',
    'Organise styles with variables, BEM and SCSS',
  ],
  modules: [
    m(1, 'CSS Fundamentals', { level: 'beginner', hours: 8, pre: ['HTML'], out: ['Apply styles three ways', 'Resolve rule conflicts'] }, [
      t('CSS Introduction', 'What CSS does|Rule anatomy: selector, property, value|How browsers apply CSS|DevTools Styles panel'),
      t('Inline, Internal and External CSS', 'style attribute|style element|link element|Which to use and why|Load order'),
      t('Selectors', 'Type, class and id|Attribute selectors|Universal selector|Grouping|:is() and :where()'),
      t('Combinators', 'Descendant|Child >|Adjacent sibling +|General sibling ~|:has() relational selector'),
      t('Specificity', 'Specificity weights|Calculating specificity|!important|Keeping specificity low'),
      t('Inheritance', 'Inherited vs non-inherited properties|inherit, initial, unset, revert'),
      t('Cascade', 'Origin and importance|Cascade layers @layer|Order of appearance|How a final value is computed'),
    ]),
    m(2, 'Box Model and Flow Layout', { level: 'beginner', hours: 8, pre: ['CSS Fundamentals'], out: ['Size elements precisely', 'Control normal flow'] }, [
      t('Box Model', 'Content, padding, border, margin|box-sizing: content-box vs border-box|Width and height calculation|DevTools box model view'),
      t('Margin and Padding', 'Shorthand values|Margin collapsing|Auto margins for centering|Logical properties'),
      t('Display Properties', 'block, inline, inline-block|none vs visibility: hidden|flow-root|contents'),
      t('Positioning', 'static, relative, absolute, fixed, sticky|Containing block|inset properties'),
      t('Z-index', 'Stacking contexts|What creates a stacking context|Debugging z-index issues'),
      t('Overflow', 'visible, hidden, scroll, auto, clip|text-overflow|Scroll containers'),
      t('Float', 'How floats work|Clearing floats|Legacy layouts and why Flexbox/Grid replaced floats'),
    ]),
    m(3, 'Selectors, Units and Visual Styling', { level: 'beginner', hours: 8, pre: ['Box Model and Flow Layout'], out: ['Style text and surfaces professionally'] }, [
      t('Pseudo-classes', ':hover, :focus, :focus-visible, :active|:first-child, :nth-child()|:not()|Form states: :valid, :invalid, :disabled'),
      t('Pseudo-elements', '::before and ::after|content property|::placeholder|::selection|::marker'),
      t('Units', 'px, em, rem|% and viewport units|ch and ex|Container query units|clamp(), min(), max()'),
      t('Colors', 'Named, hex, rgb, hsl|oklch and color-mix()|Alpha transparency|Contrast for accessibility'),
      t('Typography', 'font-family stacks|font-size and line-height|font-weight and variable fonts|Web fonts and font-display|Text wrapping'),
      t('Backgrounds', 'background-color and image|Gradients|background-size and position|Multiple backgrounds'),
      t('Borders', 'border shorthand|border-radius|outline vs border'),
      t('Shadows', 'box-shadow|text-shadow|Layered shadows and elevation'),
    ]),
    m(4, 'Modern Layout', { level: 'intermediate', hours: 12, pre: ['Box Model and Flow Layout'], out: ['Build any layout with Flexbox and Grid'] }, [
      t('Flexbox', 'Flex container and items|Main vs cross axis|justify-content, align-items, gap|flex-grow, flex-shrink, flex-basis|Wrapping|Common patterns'),
      t('CSS Grid', 'grid-template-columns/rows|fr unit, repeat(), minmax()|Grid areas|Auto-placement|auto-fit vs auto-fill|Subgrid'),
    ]),
    m(5, 'Motion', { level: 'intermediate', hours: 6, pre: ['Modern Layout'], out: ['Add accessible, performant motion'] }, [
      t('Transitions', 'transition-property, duration, timing-function, delay|What can be transitioned|Transition on enter with @starting-style'),
      t('Transforms', 'translate, rotate, scale, skew|transform-origin|3D transforms|Why transforms are cheap to animate'),
      t('Animations', '@keyframes|animation shorthand|Fill modes and iteration|prefers-reduced-motion'),
    ]),
    m(6, 'Responsive Design', { level: 'intermediate', hours: 8, pre: ['Modern Layout'], out: ['Ship mobile-first responsive UIs'] }, [
      t('Media Queries', 'Width breakpoints|Range syntax|prefers-color-scheme|prefers-reduced-motion|Print styles'),
      t('Responsive Design', 'Fluid layouts|Responsive images|Container queries|Intrinsic design'),
      t('Mobile-first Development', 'min-width strategy|Touch targets|Viewport meta|Testing on devices'),
    ]),
    m(7, 'Scalable CSS', { level: 'advanced', hours: 10, pre: ['Responsive Design'], out: ['Organise CSS for large applications'] }, [
      t('CSS Variables', 'Custom properties|Scope and inheritance|Theming with variables|var() fallbacks|@property'),
      t('BEM Methodology', 'Block, Element, Modifier|Naming rules|Avoiding deep nesting|BEM in component frameworks'),
      t('SCSS/SASS', 'Variables, nesting, partials|Mixins and functions|@use and @forward|Maps and loops|When native CSS is enough'),
      t('CSS Architecture', 'Design tokens|Utility vs component classes|Cascade layers for architecture|Angular view encapsulation'),
      t('Browser Compatibility', 'Can I use|Progressive enhancement|@supports feature queries|Autoprefixer'),
      t('CSS Performance Optimization', 'Critical CSS|Reducing selector cost myths|Layout thrashing|content-visibility|will-change carefully', { id: 'performance-optimization' }),
    ]),
  ],
};

export const JAVASCRIPT: DomainSyllabus = {
  id: 'javascript',
  intro:
    'JavaScript is the language of the web and of Node.js. This track builds real understanding: how values, scope and closures work, how the engine executes code, how the event loop schedules async work, and how to write safe, fast browser code.',
  audience: 'Learners who know HTML and CSS and want job-ready JavaScript, including the internals asked in interviews.',
  prerequisites: ['HTML Foundations', 'Basic CSS'],
  outcomes: [
    'Explain scope, hoisting, closures and this precisely',
    'Predict the output of async code using the event loop model',
    'Manipulate the DOM and handle events efficiently',
    'Write modern, modular, secure ES2015+ code',
  ],
  modules: [
    m(1, 'Language Fundamentals', { level: 'beginner', hours: 12, out: ['Write programs with variables, types, operators, conditions and loops'] }, [
      t('JavaScript Fundamentals', 'Where JavaScript runs|Running code in browser and Node|Statements and expressions|Strict mode'),
      t('Variables: var, let, const', 'Declaration and assignment|Block vs function scope|Temporal dead zone|Re-declaration and re-assignment rules', { id: 'variables' }),
      t('Data Types', 'Primitives: string, number, bigint, boolean, undefined, null, symbol|Objects|typeof|Primitive vs reference values'),
      t('Type Coercion', 'Implicit vs explicit conversion|Truthy and falsy|== vs ===|Common coercion traps'),
      t('Operators', 'Arithmetic and assignment|Comparison|Logical && || !|Short-circuit evaluation|Precedence'),
      t('Conditional Statements', 'if/else|switch|Ternary operator|Guard clauses'),
      t('Loops', 'for, while, do...while|for...of vs for...in|break and continue|Iterating arrays and objects'),
    ]),
    m(2, 'Functions and Scope', { level: 'intermediate', hours: 12, pre: ['Language Fundamentals'], out: ['Master functions, scope, closures and this'] }, [
      t('Functions', 'Declarations|Parameters and arguments|Return values|Default parameters|First-class functions'),
      t('Function Expressions', 'Anonymous and named expressions|IIFE|Callbacks|Higher-order functions'),
      t('Arrow Functions', 'Syntax variations|Lexical this|No arguments object|When not to use arrows'),
      t('Scope', 'Global, function and block scope|Lexical scope|Scope chain|Shadowing'),
      t('Hoisting', 'Declaration hoisting|Function vs var hoisting|let/const and the TDZ|Class hoisting'),
      t('Closures', 'Definition|How closures capture variables|Private state|Closures in loops|Memory considerations', { level: 'intermediate' }),
      t('this Keyword', 'Default, implicit, explicit and new binding|this in arrow functions|this in classes and callbacks', { id: 'this-keyword' }),
      t('Call, Apply and Bind', 'Explicit binding|Borrowing methods|Partial application with bind'),
    ]),
    m(3, 'Objects, Arrays and Modern Syntax', { level: 'beginner', hours: 10, pre: ['Functions and Scope'], out: ['Transform data with modern syntax and array methods'] }, [
      t('Objects', 'Literals and properties|Dot vs bracket access|Methods|Object.keys/values/entries|Copying: shallow vs deep|structuredClone'),
      t('Arrays', 'Creating and accessing|Mutating vs non-mutating methods|Searching|Sorting correctly'),
      t('Array Methods', 'map, filter, reduce|find, some, every|flat and flatMap|toSorted and other immutable methods'),
      t('Destructuring', 'Array and object destructuring|Defaults and renaming|Nested destructuring|In function parameters'),
      t('Spread and Rest Operators', 'Spreading arrays and objects|Rest parameters|Copying and merging'),
      t('Template Literals', 'Interpolation|Multi-line strings|Tagged templates'),
      t('Optional Chaining', '?. on properties, calls and indexes|Combining with ??'),
      t('Nullish Coalescing', '?? vs |||??= and ||= &&='),
      t('JSON', 'JSON.stringify and parse|Replacers and revivers|Dates and JSON|Validating untrusted JSON'),
    ]),
    m(4, 'DOM and Events', { level: 'intermediate', hours: 10, pre: ['Objects, Arrays and Modern Syntax'], out: ['Build interactive UIs with the DOM API'] }, [
      t('DOM Manipulation', 'Selecting elements|Creating, inserting and removing nodes|textContent vs innerHTML|classList and dataset|Performance: batching DOM writes'),
      t('Events', 'addEventListener|Event object|preventDefault|Removing listeners|Passive listeners'),
      t('Event Bubbling', 'Propagation phases|stopPropagation|Bubbling in practice'),
      t('Event Capturing', 'Capture phase|useCapture option|When capturing is useful'),
      t('Event Delegation', 'Why delegate|event.target vs currentTarget|closest()|Delegation for dynamic lists'),
    ]),
    m(5, 'How JavaScript Runs', { level: 'advanced', hours: 12, pre: ['Functions and Scope'], out: ['Explain engine internals and the event loop'] }, [
      t('Execution Context', 'Global and function contexts|Creation and execution phases|Variable environment|this binding', { level: 'advanced' }),
      t('Call Stack', 'Pushing and popping frames|Stack overflow|Reading stack traces'),
      t('Event Loop', 'Single thread model|Web APIs|Task (macrotask) queue|Microtask queue|Rendering steps|Predicting output', { level: 'advanced' }),
      t('Memory Management', 'Stack vs heap|Allocation|Common leaks: listeners, timers, closures, detached DOM'),
      t('Garbage Collection', 'Reachability|Mark-and-sweep|Generational GC|WeakMap and WeakRef'),
    ]),
    m(6, 'Prototypes and Classes', { level: 'intermediate', hours: 8, pre: ['Functions and Scope'], out: ['Use prototype and class-based OOP correctly'] }, [
      t('Prototypes', '[[Prototype]] and __proto__|Object.create|Prototype chain lookup|Own vs inherited properties'),
      t('Prototype Inheritance', 'Constructor functions|Linking prototypes|instanceof|Shadowing methods'),
      t('Classes', 'Class syntax|Constructors|Fields and private #fields|Static members|extends and super|Getters and setters'),
      t('ES6+ Features', 'let/const, arrows, classes|Map, Set, WeakMap|Symbols and iterators|Generators|Recent additions (ES2022–ES2025)'),
      t('Modules', 'ES modules: import and export|Default vs named exports|Dynamic import()|Module scope and strict mode|CommonJS comparison'),
    ]),
    m(7, 'Asynchronous JavaScript', { level: 'intermediate', hours: 12, pre: ['How JavaScript Runs'], out: ['Write correct async code with promises and async/await'] }, [
      t('Callbacks', 'Async callbacks|Error-first convention|Callback hell|Inversion of control'),
      t('Promises', 'States|then, catch, finally|Chaining|Promise.all, allSettled, race, any|Creating promises'),
      t('Async/Await', 'async functions|await semantics|try/catch|Sequential vs parallel awaits|Top-level await'),
      t('Fetch API', 'GET and POST|Headers and JSON|Handling HTTP errors|AbortController|CORS basics'),
      t('XMLHttpRequest', 'Legacy XHR API|readyState and events|Why fetch replaced it'),
      t('Error Handling', 'try/catch/finally|Error types|Custom errors|Unhandled rejections|Global error handlers'),
    ]),
    m(8, 'Browser Storage and Web APIs', { level: 'intermediate', hours: 8, pre: ['Asynchronous JavaScript'], out: ['Choose the right storage and browser API'] }, [
      t('Local Storage', 'setItem/getItem|Storing JSON|Limits and synchronous cost|Security concerns'),
      t('Session Storage', 'Per-tab lifetime|Use cases'),
      t('Cookies', 'document.cookie|HttpOnly, Secure, SameSite|Cookies vs storage for auth'),
      t('Web APIs', 'IntersectionObserver|ResizeObserver|Web Workers|BroadcastChannel|Notifications'),
    ]),
    m(9, 'Professional JavaScript', { level: 'advanced', hours: 10, pre: ['Browser Storage and Web APIs'], out: ['Write performant, secure, well-structured code'] }, [
      t('Debouncing', 'Concept|Implementation|Search-as-you-type'),
      t('Throttling', 'Concept|Implementation|Scroll and resize handlers|Debounce vs throttle'),
      t('JavaScript Performance', 'Measuring with Performance panel|Long tasks|Avoiding layout thrashing|requestAnimationFrame', { id: 'performance' }),
      t('Security Fundamentals', 'XSS and safe DOM APIs|CSRF|Content Security Policy|Prototype pollution|Supply-chain risk'),
      t('JavaScript Design Patterns', 'Module|Factory|Singleton|Observer|Strategy|Decorator'),
    ]),
  ],
};

export const TYPESCRIPT: DomainSyllabus = {
  id: 'typescript',
  intro:
    'TypeScript adds a static type system on top of JavaScript. You will learn to model data precisely, let the compiler catch bugs before runtime, and use advanced types that power frameworks such as Angular.',
  audience: 'JavaScript developers preparing for Angular or any large-scale TypeScript codebase.',
  prerequisites: ['JavaScript Functions and Scope', 'JavaScript Objects and Classes'],
  outcomes: [
    'Type real-world code without resorting to any',
    'Use generics, narrowing and utility types fluently',
    'Configure tsconfig for strict, safe projects',
    'Read and write the types used across Angular',
  ],
  modules: [
    m(1, 'Getting Started', { level: 'beginner', hours: 4, out: ['Set up and compile a TypeScript project'] }, [
      t('TypeScript Introduction', 'What TypeScript is|Structural typing|Type erasure|The compiler (tsc)'),
      t('JavaScript vs TypeScript', 'Static vs dynamic checking|What TypeScript cannot check at runtime|Migration strategies'),
      t('Installation and Configuration', 'Installing typescript|tsc --init|Compiling and watching|Running with Node'),
    ]),
    m(2, 'Everyday Types', { level: 'beginner', hours: 8, pre: ['Getting Started'], out: ['Annotate variables, functions and objects'] }, [
      t('Basic Types', 'string, number, boolean|null and undefined|any vs unknown|never and void|object'),
      t('Type Inference', 'How inference works|Contextual typing|Widening and as const'),
      t('Type Annotations', 'Variables|Parameters and returns|When to annotate'),
      t('Arrays and Tuples', 'T[] and Array<T>|readonly arrays|Tuples and labelled tuples'),
      t('Enums', 'Numeric and string enums|const enums|Union of literals as an alternative'),
      t('TypeScript Functions', 'Function types|Overloads|this parameter|void vs undefined returns', { id: 'functions' }),
      t('Optional Parameters', '?-parameters|Ordering rules'),
      t('Default Parameters', 'Defaults and inference'),
    ]),
    m(3, 'Modelling Data', { level: 'intermediate', hours: 8, pre: ['Everyday Types'], out: ['Model domain data with interfaces, unions and narrowing'] }, [
      t('Interfaces', 'Object shapes|Optional and readonly properties|Index signatures|Extending interfaces|Declaration merging'),
      t('Type Aliases', 'type keyword|Aliases for unions and functions|Interfaces vs type aliases'),
      t('Union Types', 'A | B|Discriminated unions|Exhaustiveness with never'),
      t('Intersection Types', 'A & B|Combining shapes|Conflicts'),
      t('Literal Types', 'String and numeric literals|as const|Literal unions'),
      t('Type Narrowing', 'typeof, instanceof, in|Equality narrowing|Truthiness narrowing|Control-flow analysis'),
      t('Type Guards', 'User-defined guards (x is T)|Assertion functions|Discriminant checks'),
    ]),
    m(4, 'Generics', { level: 'intermediate', hours: 6, pre: ['Modelling Data'], out: ['Write reusable, type-safe generic code'] }, [
      t('Generics', 'Generic functions|Generic interfaces and classes|Inference of type arguments|Default type parameters', { level: 'intermediate' }),
      t('Generic Constraints', 'extends constraints|keyof constraints|Constraining to constructors'),
    ]),
    m(5, 'Classes and OOP', { level: 'intermediate', hours: 6, pre: ['Modelling Data'], out: ['Use classes with access control and abstraction'] }, [
      t('TypeScript Classes', 'Fields and constructors|Parameter properties|implements', { id: 'classes' }),
      t('Access Modifiers', 'public, private, protected|readonly|TS private vs #private'),
      t('Inheritance', 'extends and super|override keyword'),
      t('Abstract Classes', 'abstract members|Template method pattern'),
      t('Getters and Setters', 'Accessors|Validation in setters'),
      t('Interfaces vs Abstract Classes', 'Contracts vs shared implementation|Runtime existence|Choosing between them'),
    ]),
    m(6, 'Type-level Programming', { level: 'advanced', hours: 10, pre: ['Generics'], out: ['Derive types from other types'] }, [
      t('Utility Types', 'Partial, Required, Readonly|Pick, Omit, Record|Exclude, Extract, NonNullable|ReturnType, Parameters, Awaited'),
      t('keyof', 'Key unions|Indexed access types T[K]'),
      t('typeof', 'Type queries from values|typeof with as const objects'),
      t('Conditional Types', 'T extends U ? X : Y|infer|Distributive conditional types'),
      t('Mapped Types', '[K in keyof T]|Modifiers +/- readonly and ?|Key remapping with as'),
      t('Template Literal Types', 'String manipulation types|Uppercase, Capitalize|Typed event names'),
    ]),
    m(7, 'Project Organisation', { level: 'advanced', hours: 8, pre: ['Type-level Programming'], out: ['Structure and configure real TypeScript projects'] }, [
      t('TypeScript Modules', 'ES module syntax|Module resolution|Type-only imports', { id: 'modules' }),
      t('Namespaces', 'Legacy namespaces|Why modules replaced them'),
      t('Decorators', 'Standard (TC39) decorators|Legacy experimentalDecorators|How Angular uses decorators'),
      t('Declaration Files', '.d.ts files|@types packages|declare and ambient modules|Augmenting modules'),
      t('tsconfig', 'target, module, lib|moduleResolution|paths|include/exclude|Project references'),
      t('Strict Mode', 'strict flag family|strictNullChecks|noImplicitAny|noUncheckedIndexedAccess'),
      t('Advanced TypeScript Patterns', 'Branded types|Builder types|Exhaustive switch|Type-safe event emitters'),
      t('TypeScript in Angular', 'Typed forms|Signal types|Generic services|Strict templates|Typed route data'),
    ]),
  ],
};
