import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'form-validation',
  title: 'Form Validation',
  level: 'beginner',
  minutes: 35,
  summary: 'Checking input with built-in rules, showing helpful accessible errors through the Constraint Validation API, and why the server must check again.',

  definition: [
    'Form validation checks that input is complete and sensible before it is used. HTML has built-in rules such as `required`, `min`, `maxlength` and `pattern`, which the browser checks when the form is submitted.',
    'The Constraint Validation API is the JavaScript side of those rules. It tells you which rule failed and lets you add your own.',
  ],
  why: [
    'Early feedback saves people time: they can correct a typing error at once, instead of waiting for a page to reload.',
    'Browser checks are for convenience only. Anyone can send a request without your page, so the server must apply every rule again. That check protects your data.',
  ],
  internals: [
    'Each form control has a `validity` object with one flag per rule: `valueMissing`, `typeMismatch`, `patternMismatch`, `tooShort`, `rangeUnderflow`, `stepMismatch`, `customError` and others. `valid` is true when none of them is set.',
    'On submit the browser checks every control. If one fails, it fires an `invalid` event on it, focuses the first one, shows a message bubble and does not fire `submit`. The `novalidate` attribute turns this off, so you can show your own messages.',
    '`checkValidity()` returns the result without showing messages. `reportValidity()` shows them too. `setCustomValidity("text")` marks the field invalid until you call it again with an empty string.',
    'Except for `required`, rules do not apply to an empty field. `minlength="8"` accepts an empty optional field. `minlength` and `maxlength` also only react to changes by the user, not to values set by script.',
    'For styling, `:user-invalid` matches only after the user has interacted with the field. `:invalid` matches immediately, so an untouched required field would already be red.',
  ],
  syntax: [
    {
      title: 'Built-in rules',
      level: 'beginner',
      language: 'html',
      code: `<input name="name" required maxlength="80" />
<input name="age" type="number" min="18" max="65" step="1" />
<input name="email" type="email" required />
<input name="pin" pattern="[1-9][0-9]{5}" title="Six digits, not starting with 0" />
<input name="password" type="password" minlength="12" required />`,
    },
  ],
  examples: [
    {
      title: 'Validation without JavaScript',
      level: 'beginner',
      language: 'html',
      filename: 'register.html',
      code: `<form action="/register" method="post">
  <label for="name">Name</label>
  <input id="name" name="name" required />

  <label for="pin">PIN code</label>
  <input id="pin" name="pin" inputmode="numeric" pattern="[1-9][0-9]{5}"
         title="Six digits, not starting with 0" aria-describedby="pin-hint" required />
  <p id="pin-hint">Six digits, for example 411001</p>

  <button type="submit">Register</button>
</form>

<style>
  input:user-invalid { border: 2px solid #b42318; }
  input:user-valid { border: 2px solid #116632; }
</style>`,
      output: `Empty form submitted   → the Name field gets focus and shows a "fill out this field" message
PIN 012345 submitted   → a "match the requested format" message including the title text
Valid values           → the form is sent`,
      steps: [
        'The browser stops at the first invalid field, and nothing is sent.',
        '`pattern` must match the whole value, so `^` and `$` are not needed.',
        'The `title` is added to the pattern error. The visible hint is still needed, so people know the format in advance.',
        'With `:user-invalid`, fields are not red before the user has touched them.',
        'The message wording comes from the browser, in the browser\'s language.',
      ],
    },
    {
      title: 'A rule across two fields',
      level: 'intermediate',
      language: 'html',
      filename: 'passwords.html',
      code: `<form id="signup">
  <label for="pw">Password</label>
  <input id="pw" type="password" minlength="12" autocomplete="new-password" required />
  <label for="pw2">Repeat password</label>
  <input id="pw2" type="password" autocomplete="new-password" required />
  <button type="submit">Create account</button>
</form>

<script>
  const pw = document.getElementById('pw');
  const pw2 = document.getElementById('pw2');

  function compare() {
    pw2.setCustomValidity(pw2.value === pw.value ? '' : 'The passwords do not match.');
  }
  pw.addEventListener('input', compare);
  pw2.addEventListener('input', compare);

  document.getElementById('signup').addEventListener('submit', (event) => {
    event.preventDefault();
    console.log('valid, ready to send');
  });
</script>`,
      output: `Different passwords → The passwords do not match.
Equal, 12 or more characters → console: valid, ready to send`,
      steps: [
        '`setCustomValidity` with text makes the field invalid, and the browser shows that text.',
        'An empty string clears the error. Forgetting this leaves the field invalid for ever.',
        'Both fields are observed, because correcting the first one can also fix the mismatch.',
        'The `submit` handler runs only when everything is valid.',
      ],
    },
    {
      title: 'Accessible custom error messages',
      level: 'advanced',
      language: 'html',
      filename: 'custom-errors.html',
      code: `<form id="form" novalidate>
  <div>
    <label for="email">Email</label>
    <input id="email" name="email" type="email" required aria-describedby="email-error" />
    <p id="email-error" class="error"></p>
  </div>
  <div>
    <label for="age">Age</label>
    <input id="age" name="age" type="number" min="18" required aria-describedby="age-error" />
    <p id="age-error" class="error"></p>
  </div>
  <button type="submit">Continue</button>
</form>

<script>
  const form = document.getElementById('form');
  const messages = {
    email: { valueMissing: 'Enter your email address.', typeMismatch: 'Enter an email like name@example.com.' },
    age: { valueMissing: 'Enter your age.', rangeUnderflow: 'You must be 18 or older.', badInput: 'Enter your age as a number.' },
  };

  function validate(input) {
    const failed = Object.keys(messages[input.name]).find((rule) => input.validity[rule]);
    const text = input.validity.valid ? '' : (messages[input.name][failed] ?? input.validationMessage);
    document.getElementById(input.id + '-error').textContent = text;
    input.setAttribute('aria-invalid', String(text !== ''));
    return text === '';
  }

  const inputs = [...form.querySelectorAll('input')];
  for (const input of inputs) {
    input.addEventListener('blur', () => input.value && validate(input));
    input.addEventListener('input', () => input.getAttribute('aria-invalid') === 'true' && validate(input));
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const invalid = inputs.filter((input) => !validate(input)); // validate all, then focus the first
    if (invalid.length) invalid[0].focus();
    else console.log('send', Object.fromEntries(new FormData(form)));
  });
</script>`,
      output: `Submit with both fields empty → "Enter your email address." and "Enter your age."; focus moves to Email
Age 15                        → "You must be 18 or older."
Both valid                    → send { email: 'a@b.com', age: '20' }`,
      steps: [
        '`novalidate` turns off the browser bubbles, but the `validity` flags still work.',
        'Each failing rule maps to a sentence that says how to fix it.',
        '`aria-describedby` connects the message with the field, and `aria-invalid` marks it as wrong. Focusing the first invalid field makes a screen reader read both.',
        'Errors appear when leaving a field and disappear while typing. This avoids complaining before the user has finished.',
        '`filter` runs `validate` on every field. `every` would stop at the first error and hide the others.',
      ],
    },
  ],
  lineByLine: [
    { code: 'pattern="[1-9][0-9]{5}"', note: 'A JavaScript regular expression that must match the whole value.' },
    { code: "setCustomValidity('')", note: 'Clears a custom error. The field is then judged only by its HTML rules.' },
    { code: 'novalidate', note: 'Put it on the form when you show your own messages.' },
    { code: 'aria-describedby="email-error"', note: 'The referenced element can exist empty from the start and be filled later.' },
  ],
  realWorld: [
    'Servers have matching tools: Bean Validation annotations such as `@NotBlank` and `@Email` in Spring Boot, or a schema library such as zod in Express. They return field errors that the page shows beside each control.',
    'When client and server both use TypeScript, one shared schema can serve both and prevents the rules from drifting apart.',
    'Angular forms turn off native validation and keep errors in the form model, but the accessibility attributes are still needed in your template.',
  ],
  mistakes: [
    { mistake: 'Relying only on browser validation.', fix: 'Repeat every rule on the server. A request can be sent with curl in seconds.' },
    { mistake: 'Writing a long regular expression for email addresses.', fix: 'Use `type="email"` and confirm by sending a message. Strict patterns reject valid addresses.' },
    { mistake: 'Showing only "Invalid input".', fix: 'Say what to do: "Enter six digits, for example 411001".' },
    { mistake: 'Marking errors only with a red border.', fix: 'Add text and `aria-invalid`. Some people cannot see the colour.' },
    { mistake: 'Not clearing a custom error.', fix: 'Call `setCustomValidity("")` as soon as the value is right.' },
  ],
  bestPractices: [
    'Validate on leaving a field and again on submit, not on every first keystroke.',
    'Accept different formats, such as spaces in a phone number, and clean them in code.',
    'Keep everything the user typed after an error.',
    'Show a summary with links to the fields at the top of long forms.',
    'Prefer long passwords and breach checks over complicated character rules.',
  ],
  interview: [
    { level: 'beginner', question: 'Which validation attributes does HTML provide?', answer: '`required`, `minlength`, `maxlength`, `min`, `max`, `step` and `pattern`, plus the checks of types such as `email`, `url` and `number`. The browser applies them on submit, blocks the form and shows a message at the first invalid field.' },
    { level: 'beginner', question: 'Is client-side validation enough?', answer: 'No. It improves the experience but can be skipped by disabling JavaScript, editing the page or sending a request directly. The server must validate every value, because that is the only check a user cannot change.' },
    { level: 'intermediate', question: 'What is the Constraint Validation API?', answer: 'It is the set of properties and methods browsers provide for validation: the `validity` flags, `validationMessage`, `checkValidity()`, `reportValidity()`, `setCustomValidity()` and the `invalid` event. It lets you keep the HTML rules and replace only the messages or add rules.' },
    { level: 'intermediate', question: 'What is the difference between :invalid and :user-invalid?', answer: '`:invalid` matches as soon as the value breaks a rule, so an empty required field is styled as an error when the page opens. `:user-invalid` waits until the user has changed the field and left it, or tried to submit. It gives feedback at the right time without JavaScript.' },
    { level: 'advanced', question: 'How do you make validation errors accessible?', answer: 'Put the message in text next to the field and reference it with `aria-describedby`. Set `aria-invalid="true"` while the field is wrong. On submit, move focus to the first invalid field or to an error summary with links. Do not rely on colour. WCAG 3.3.1 and 3.3.3 require identifying the error and suggesting a correction.' },
    { level: 'scenario', question: 'Validation passes in the browser, but the API returns 400. How do you handle it in the UI?', answer: 'The server may know things the browser cannot, such as an email already being registered, or its rules may have changed. Have the API return errors by field, such as `{ "errors": { "email": "Already registered" } }`. Show each beside its control using the same display as local errors, and show the rest in a general message. Then compare the two rule sets, since a mismatch in basic rules is a bug.' },
    { level: 'production', question: 'How do you keep validation rules consistent between front end and back end?', answer: 'Treat the server as the source of truth. With TypeScript on both sides, share one schema package. With a Java backend, generate client types and constraints from the OpenAPI document. Add contract tests that send invalid payloads and check the error format. Release looser rules on the server first and stricter ones on the client first, and monitor 400 responses per field to spot drift.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Native rules', task: 'Add suitable validation attributes to your contact form without JavaScript.', expected: 'Every rule can be triggered, and the form cannot be sent until it is correct.' },
    { level: 'intermediate', title: 'Date range', task: 'Validate that an end date is after the start date, using `setCustomValidity`.', expected: 'Correcting either date clears the error.' },
    { level: 'advanced', title: 'Error summary', task: 'Extend the custom errors example with a focusable summary that links to each invalid field.', expected: 'With a screen reader, you can submit, hear the number of errors and jump to each one.' },
  ],
  quiz: [
    { question: 'An optional field has minlength="5" and is empty. Is it valid?', options: ['Yes', 'No', 'Only with novalidate', 'Only in Chrome'], answer: 0, explanation: 'Length rules do not apply to empty values. Add required to demand one.' },
    { question: 'How do you clear an error set by setCustomValidity?', options: ['Call checkValidity()', 'Call setCustomValidity("")', 'Remove the required attribute', 'It clears itself'], answer: 1, explanation: 'The custom message stays until it is replaced with an empty string.' },
    { question: 'What does novalidate on a form do?', options: ['Disables the validity flags', 'Skips the browser check and messages on submit', 'Removes required', 'Disables server validation'], answer: 1, explanation: 'The automatic check is skipped, but scripts can still read the validity of each control.' },
  ],
  diagrams: [],
};
