import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'conditional-statements',
  title: 'Conditional Statements',
  level: 'beginner',
  minutes: 25,
  summary: 'Making decisions with if, switch and the conditional operator, and keeping them flat with guard clauses and lookup objects.',

  definition: [
    'A conditional statement runs code only if a condition is true. `if` and `else` choose between ways, and `switch` compares one value with many cases.',
    'A guard clause is an early `return` for a special case, so that the main path of a function does not need to be nested.',
  ],
  why: [
    'Programs must react: is the user logged in, is the basket empty, which role do they have?',
    'Deeply nested conditions are among the most common reasons why code is hard to understand. The form of your conditions matters as much as their content.',
  ],
  internals: [
    'The condition is converted to a boolean, following the rules for truthy and falsy values.',
    'An `else if` chain is tested from top to bottom, and only the first true branch runs. Put narrower conditions before wider ones.',
    '`switch` compares with `===`. It jumps to the matching case and then runs on until it meets `break` or `return`. Running into the next case is called fall-through.',
    'All cases of a `switch` share one block. A `const` in two cases with the same name is an error unless each case has its own braces.',
    '`if` is a statement and has no value. The conditional operator `a ? b : c` is an expression, so it can be used in an assignment or a template.',
  ],
  syntax: [
    {
      title: 'The four forms',
      level: 'beginner',
      language: 'javascript',
      code: `if (score >= 90) {
  grade = 'A';
} else if (score >= 75) {
  grade = 'B';
} else {
  grade = 'C';
}

switch (status) {
  case 'paid':
  case 'shipped':              // two cases, one result
    color = 'green';
    break;
  case 'cancelled':
    color = 'red';
    break;
  default:
    color = 'gray';
}

const label = isOpen ? 'Close' : 'Open';

const PRICES = { basic: 499, pro: 999 };
const price = PRICES[plan] ?? 0;`,
    },
  ],
  examples: [
    {
      title: 'Grades',
      level: 'beginner',
      language: 'javascript',
      filename: 'grade.js',
      code: `function grade(score) {
  if (score >= 90) {
    return 'A';
  } else if (score >= 75) {
    return 'B';
  } else if (score >= 40) {
    return 'C';
  } else {
    return 'Fail';
  }
}

for (const score of [95, 75, 40, 39]) {
  console.log(score, grade(score));
}`,
      output: `95 A
75 B
40 C
39 Fail`,
      runnable: true,
      steps: [
        'The conditions are tested from top to bottom.',
        '95 is also greater than 75, but the first matching branch has already been taken.',
        'If `score >= 40` came first, nearly everyone would get a C.',
        'The limits 75, 40 and 39 are the interesting test values.',
      ],
    },
    {
      title: 'From nested conditions to guard clauses',
      level: 'intermediate',
      language: 'javascript',
      filename: 'checkout.js',
      code: `function nested(user, cart) {
  if (user) {
    if (user.active) {
      if (cart.length > 0) {
        return 'Order placed';
      } else {
        return 'The cart is empty';
      }
    } else {
      return 'The account is blocked';
    }
  } else {
    return 'Please log in';
  }
}

function flat(user, cart) {
  if (!user) return 'Please log in';
  if (!user.active) return 'The account is blocked';
  if (cart.length === 0) return 'The cart is empty';

  return 'Order placed';
}

const cases = [[null, []], [{ active: false }, ['pen']], [{ active: true }, []], [{ active: true }, ['pen']]];
for (const [user, cart] of cases) {
  console.log(flat(user, cart), '| same:', flat(user, cart) === nested(user, cart));
}`,
      output: `Please log in | same: true
The account is blocked | same: true
The cart is empty | same: true
Order placed | same: true`,
      runnable: true,
      steps: [
        'Both functions do the same.',
        'In the nested version, each message stands far away from its condition.',
        'In the flat version, each problem is handled and finished in one line.',
        'The normal case is at the end without any indentation.',
        'The last loop proves that the new version behaves like the old one.',
      ],
    },
    {
      title: 'switch, its trap, and a lookup table',
      level: 'advanced',
      language: 'javascript',
      filename: 'shipping.js',
      code: `function withBug(plan) {
  let price = 0;
  switch (plan) {
    case 'basic': price = 499;      // break is missing
    case 'pro': price = 999; break;
    default: price = -1;
  }
  return price;
}
console.log('bug:', withBug('basic'));

const SHIPPING = {
  standard: (weight) => 40 + weight * 10,
  express: (weight) => 120 + weight * 25,
  pickup: () => 0,
};

function shipping(method, weight) {
  if (!Object.hasOwn(SHIPPING, method)) throw new RangeError('Unknown method: ' + method);
  return SHIPPING[method](weight);
}

console.log(shipping('standard', 2), shipping('express', 2), shipping('pickup', 2));
for (const method of ['drone', 'constructor']) {
  try {
    shipping(method, 1);
  } catch (error) {
    console.log(error.message);
  }
}`,
      output: `bug: 999
60 170 0
Unknown method: drone
Unknown method: constructor`,
      runnable: true,
      steps: [
        'Without `break`, the code runs on into the next case and overwrites the price.',
        'The object connects each name with its rule. A new method is one new line.',
        '`Object.hasOwn` checks for own properties only.',
        'Without this check, "constructor" would find an inherited function. This matters when the name comes from a user.',
        'An unknown value causes a clear error instead of a wrong price.',
      ],
    },
  ],
  lineByLine: [
    { code: "if (!user) return 'Please log in';", note: 'A guard clause: the special case is finished at once.' },
    { code: "case 'paid': case 'shipped':", note: 'Deliberate fall-through for cases with the same result.' },
    { code: "isOpen ? 'Close' : 'Open'", note: 'Good for choosing between two short values.' },
    { code: 'Object.hasOwn(SHIPPING, method)', note: 'True only for the object\'s own keys.' },
  ],
  realWorld: [
    'Express route handlers begin with guard clauses: no user means 401, no permission 403, not found 404, and then the normal work.',
    'Reducers in state libraries use `switch` over the action type.',
    'Angular templates offer `@if` and `@switch` with the same thinking.',
  ],
  mistakes: [
    { mistake: 'Forgetting `break`.', fix: 'Use `return` in functions, or enable the ESLint rule `no-fallthrough`.' },
    { mistake: 'Writing `if (isActive === true)`.', fix: '`if (isActive)` is enough for a boolean.' },
    { mistake: 'Nesting conditional operators.', fix: 'Use `if` with early returns or a lookup object.' },
    { mistake: 'Putting the wider condition first.', fix: 'Start with the most special case.' },
    { mistake: 'Leaving out `default` or the last `else`.', fix: 'Handle unexpected values deliberately, even if only with an error.' },
  ],
  bestPractices: [
    'Handle problems first and return early.',
    'Keep nesting to two levels.',
    'Give complicated conditions a name.',
    'Use a lookup object if each case only returns a value.',
    'Always use braces for blocks of several lines.',
  ],
  interview: [
    { level: 'beginner', question: 'When would you use switch instead of if/else?', answer: 'When one value is compared with several fixed values, such as a status or a role. It is easy to read then. For ranges, different variables or combined conditions, use `if`. `switch` compares with `===`.' },
    { level: 'beginner', question: 'What is the ternary operator?', answer: 'It is the short form `condition ? valueIfTrue : valueIfFalse`. Unlike `if`, it is an expression with a value, so it can be used in assignments and templates. It should stay short and not be nested.' },
    { level: 'intermediate', question: 'What is a guard clause?', answer: 'It is a check at the start of a function that returns early in a special or invalid case. The main logic then needs no nesting and stands at the end. Each condition and its result are next to each other, which makes the function easier to read and test.' },
    { level: 'intermediate', question: 'What is fall-through in a switch?', answer: 'After a matching case, the code continues into the following cases until a `break`, `return` or `throw`. It is useful to group cases with the same code. If `break` is forgotten by accident, a wrong result appears without an error.' },
    { level: 'advanced', question: 'What are the advantages and risks of replacing a switch with an object lookup?', answer: 'The rules become data, can be extended in one place and are easy to test. There is no fall-through. Risks are inherited keys such as "constructor" when the key comes from users, so check with `Object.hasOwn` or use a `Map`. Missing keys must be handled. In TypeScript, `Record<Status, …>` makes sure that every case is present.' },
    { level: 'scenario', question: 'A function has 200 lines and eight levels of nested conditions. How do you improve it safely?', answer: 'Write tests for the present behaviour first, including limits. Then turn special cases into guard clauses, one at a time. Move groups of conditions into functions with good names. Replace long chains that choose a value with a lookup. Run the tests after each step, and do not change behaviour and structure in the same commit.' },
    { level: 'production', question: 'How do you make sure that a new status value is handled everywhere in an application?', answer: 'In TypeScript use a union type and an exhaustive check: in `default`, assign the value to a variable of type `never`, so that the compiler reports every place that misses a case. `Record<Status, …>` does the same for lookups. At run time, handle unknown values from an API with a neutral display and a log entry, because the server may be newer than the client.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Ticket price', task: 'Calculate the price: free under 5, half price under 18 and from 60, otherwise full price.', expected: 'Ages 4, 5, 17, 18, 59 and 60 give the right results.' },
    { level: 'intermediate', title: 'Make it flat', task: 'Rewrite a login function with four nested levels using guard clauses.', expected: 'At most one level of nesting, and the same results for all cases.' },
    { level: 'advanced', title: 'Rule table', task: 'Describe discount rules as a list of objects with a condition and a value, and apply the first match.', expected: 'A new rule needs no change to the function.' },
  ],
  quiz: [
    { question: 'How does switch compare values?', options: ['With ==', 'With ===', 'With Object.is', 'As strings'], answer: 1, explanation: 'So case "1" does not match the number 1.' },
    { question: 'What happens in a switch without break?', options: ['An error', 'Only the case runs', 'The following cases also run', 'default is skipped'], answer: 2, explanation: 'Execution continues until break, return or the end.' },
    { question: 'Which form has a value and can be used in an assignment?', options: ['if/else', 'switch', 'The conditional operator', 'A guard clause'], answer: 2, explanation: 'a ? b : c is an expression. The others are statements.' },
  ],
  diagrams: [],
};
