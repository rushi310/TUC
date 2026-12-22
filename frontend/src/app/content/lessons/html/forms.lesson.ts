import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'forms',
  title: 'Forms',
  level: 'beginner',
  minutes: 35,
  summary: 'How a form collects values and sends them to a server: action, method, names, labels, grouping, and what really travels over the network.',

  definition: [
    'A form collects input from a person and sends it somewhere. The `<form>` element groups the controls. `action` is the address that receives the data, and `method` is the HTTP method.',
    'Each control with a `name` contributes one `name=value` pair. A `<label>` gives each control its visible and accessible name.',
  ],
  why: [
    'Login, search, checkout, registration: nearly every useful application depends on forms. A native form works before JavaScript loads, submits with the Enter key, and cooperates with password managers and autofill.',
    'Knowing what the browser sends by itself makes framework forms easier to understand, because they all replace or imitate this process.',
  ],
  internals: [
    'On submit the browser first runs validation. It then builds the form data set: every control that has a `name`, is not disabled and is "successful". Unchecked checkboxes and radio buttons are left out, and only the button that was used to submit is included.',
    'With `method="get"` the pairs are added to the URL as a query string. With `method="post"` they go in the request body. The default encoding is `application/x-www-form-urlencoded`; files require `multipart/form-data`.',
    'A `submit` event fires before the request. Calling `event.preventDefault()` stops the navigation so a script can send the data with `fetch` instead.',
    'The browser then loads the response as a new page. Servers normally answer a successful POST with a 303 redirect, so refreshing the next page does not send the form again. This is called Post/Redirect/Get.',
  ],
  syntax: [
    {
      title: 'A complete form',
      level: 'beginner',
      language: 'html',
      code: `<form action="/enquiries" method="post">
  <label for="name">Full name</label>
  <input id="name" name="name" autocomplete="name" required />

  <fieldset>
    <legend>Preferred batch</legend>
    <label><input type="radio" name="batch" value="morning" checked /> Morning</label>
    <label><input type="radio" name="batch" value="evening" /> Evening</label>
  </fieldset>

  <button type="submit">Send enquiry</button>
  <button type="reset">Clear</button>
</form>`,
    },
  ],
  examples: [
    {
      title: 'A search form with GET',
      level: 'beginner',
      language: 'html',
      filename: 'search.html',
      code: `<form action="/search" method="get" role="search">
  <label for="q">Search courses</label>
  <input id="q" name="q" type="search" />
  <input type="hidden" name="lang" value="en" />
  <button type="submit">Search</button>
</form>`,
      output: `Typing "spring boot" and pressing Enter opens:
/search?q=spring+boot&lang=en`,
      steps: [
        'Pressing Enter in the field submits the form, because it has a submit button.',
        'Each control with a `name` becomes a pair. The space is encoded as `+`.',
        'The result is an ordinary URL, so it can be bookmarked and shared. That is why searches use GET.',
        'The button has no `name`, so it adds nothing.',
      ],
    },
    {
      title: 'What the form data contains',
      level: 'intermediate',
      language: 'javascript',
      filename: 'form-data.mjs',
      code: `// The same entries a browser would collect from a registration form.
const data = new FormData();
data.append('name', 'Asha Patil');
data.append('skills', 'java'); // two ticked checkboxes share one name
data.append('skills', 'sql');
data.append('newsletter', 'on'); // a checkbox without a value attribute sends "on"

console.log(data.get('skills'), data.getAll('skills'));
console.log(Object.fromEntries(data));
console.log(new URLSearchParams(data).toString());

const request = new Request('https://example.com/register', { method: 'POST', body: data });
console.log(request.headers.get('content-type').split(';')[0]);`,
      output: `java [ 'java', 'sql' ]
{ name: 'Asha Patil', skills: 'sql', newsletter: 'on' }
name=Asha+Patil&skills=java&skills=sql&newsletter=on
multipart/form-data`,
      runnable: true,
      steps: [
        'In the browser, `new FormData(formElement)` fills these entries for you.',
        '`get` returns only the first value, so use `getAll` for groups of checkboxes.',
        '`Object.fromEntries` keeps only the last value of a repeated name. "java" has been lost, which is a common bug.',
        '`URLSearchParams` gives the same text as the default POST encoding.',
        'Passing `FormData` to `fetch` uses `multipart/form-data`. Do not set that header yourself, or the required boundary value will be missing.',
      ],
    },
    {
      title: 'Progressive enhancement with fetch',
      level: 'advanced',
      language: 'html',
      filename: 'enquiry.html',
      code: `<form id="enquiry" action="/enquiries" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" autocomplete="email" required />
  <label for="message">Message</label>
  <textarea id="message" name="message" rows="4" required></textarea>
  <button type="submit">Send</button>
  <p id="status" role="status"></p>
</form>

<script>
  const form = document.getElementById('enquiry');
  const status = document.getElementById('status');
  const button = form.querySelector('button');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.getAttribute('aria-disabled') === 'true') return; // ignore double clicks
    button.setAttribute('aria-disabled', 'true');
    status.textContent = 'Sending…';
    try {
      const response = await fetch(form.action, {
        method: form.method,
        headers: { Accept: 'application/json' },
        body: new URLSearchParams(new FormData(form)),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      form.reset();
      status.textContent = 'Thank you. We will reply within one day.';
    } catch {
      status.textContent = 'Your message was not sent. Please try again.';
    } finally {
      button.removeAttribute('aria-disabled');
    }
  });
</script>`,
      output: `Server replies 2xx:        Thank you. We will reply within one day.
Server fails or offline:   Your message was not sent. Please try again.
JavaScript not available:  the form is submitted as a normal POST`,
      steps: [
        'The HTML form works by itself. The script only improves it, so a failed script does not block users.',
        'The `submit` event fires only if native validation passed, and covers both clicks and the Enter key.',
        '`fetch` does not reject for status 400 or 500, so `response.ok` must be checked.',
        'The text is kept when sending fails. The form is cleared only after success.',
        '`aria-disabled` is used instead of `disabled`, so keyboard focus stays on the button. The server must still handle duplicates.',
      ],
    },
  ],
  lineByLine: [
    { code: '<label for="name">', note: 'Must match the `id` of the control. The `name` attribute is for the server.' },
    { code: 'name="batch"', note: 'Radio buttons with the same name form one group, where only one can be selected.' },
    { code: '<fieldset> … <legend>', note: 'Names the group, so a screen reader reads "Preferred batch, Morning".' },
    { code: '<button type="submit">', note: '`submit` is the default type inside a form, so give other buttons `type="button"`.' },
  ],
  realWorld: [
    'Express reads the default encoding with `express.urlencoded()`, JSON with `express.json()` and file uploads with a multipart library such as Multer. Spring MVC binds the fields to an object with `@ModelAttribute`.',
    'Angular forms handle the submit event and prevent the page load. Labels, names, autocomplete and grouping are still your job.',
    'Payment pages combine Post/Redirect/Get with an idempotency key, so neither a refresh nor a double click charges twice.',
  ],
  mistakes: [
    { mistake: 'Forgetting the `name` attribute.', fix: 'Without it the value is not sent, even if the field has an `id`.' },
    { mistake: 'Using a placeholder instead of a label.', fix: 'Add a visible `<label>`. Placeholders disappear as soon as the user types.' },
    { mistake: 'Sending passwords or personal data with GET.', fix: 'Use POST over HTTPS. URLs are stored in history and server logs.' },
    { mistake: 'A "Show password" button that submits the form.', fix: 'Add `type="button"`.' },
    { mistake: 'Disabling a field that must be sent.', fix: 'Disabled controls are excluded. Use `readonly`, or keep the value on the server.' },
  ],
  bestPractices: [
    'Use GET for reading and POST for changes.',
    'Ask only for what you need, and mark optional fields.',
    'Set `autocomplete` values such as `email`, `name` and `current-password`.',
    'Keep the user\'s input after an error.',
    'Validate everything again on the server and protect cookie-based forms with CSRF tokens.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between GET and POST in a form?', answer: 'GET puts the values in the URL, so the result can be bookmarked and the request should only read data. POST puts them in the request body and is used for changes or sensitive data. POST is not encrypted by itself; HTTPS provides that.' },
    { level: 'beginner', question: 'Why is the label element important?', answer: 'It gives the control a name for screen readers, and clicking it focuses or toggles the control, which makes small checkboxes easier to use. Connect it with `for` and the control\'s `id`, or place the control inside the label.' },
    { level: 'intermediate', question: 'Which controls are not included when a form is submitted?', answer: 'Controls without a `name`, disabled controls, unchecked checkboxes and radio buttons, and buttons other than the one used to submit. Controls inside a disabled `<fieldset>` are excluded too. The server must therefore treat a missing checkbox as "not selected".' },
    { level: 'intermediate', question: 'What is the difference between id and name on an input?', answer: '`id` identifies the element in the page and is used by labels, CSS and scripts. It must be unique. `name` is the key sent to the server and can repeat, as it does for radio buttons and checkbox groups.' },
    { level: 'advanced', question: 'What is the Post/Redirect/Get pattern?', answer: 'After handling a POST, the server replies with a redirect, usually 303 See Other, instead of a page. The browser then loads the result with GET. Refreshing repeats only that GET, so the form is not submitted twice. It does not prevent double clicks, which need idempotency on the server.' },
    { level: 'scenario', question: 'Users sometimes create two orders with one click. How do you fix it?', answer: 'Block repeated submits in the browser while a request is running, but treat that as convenience only. The real fix is on the server: create an idempotency key when the form is shown, send it with the request and store it with a unique constraint. A repeated key returns the first order instead of creating another. This also covers network retries.' },
    { level: 'production', question: 'How do you protect a public form from abuse and CSRF?', answer: 'For forms that use cookie sessions, require a CSRF token tied to the session and set cookies to `SameSite=Lax` or stricter. Validate and limit sizes on the server and encode output to prevent XSS. Against bots, combine rate limits per IP and account with a hidden honeypot field, and add a CAPTCHA only when there are signs of abuse, because it creates accessibility problems. Log rejections without storing sensitive values.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Contact form', task: 'Build a form with name, email, a topic select and a message. Submit it with GET to the same page and read the URL.', expected: 'You can match every query parameter to a control.' },
    { level: 'intermediate', title: 'Inspect the request', task: 'Submit the same form with both POST encodings and compare the payloads in the Network panel.', expected: 'Notes describing the two formats and when each is required.' },
    { level: 'advanced', title: 'Enhanced form with a server', task: 'Write an Express endpoint for the enquiry form that supports both normal submits with a redirect and fetch with JSON.', expected: 'The form works with JavaScript turned on and off, and refreshing never repeats the enquiry.' },
  ],
  quiz: [
    { question: 'An input has id="city" but no name. What is sent?', options: ['city=value', 'value only', 'Nothing for that input', 'An empty pair'], answer: 2, explanation: 'Only controls with a name are part of the submitted data.' },
    { question: 'What is the default type of a <button> inside a form?', options: ['button', 'submit', 'reset', 'none'], answer: 1, explanation: 'This is why helper buttons need an explicit type="button".' },
    { question: 'Which encoding is required for file uploads?', options: ['application/x-www-form-urlencoded', 'text/plain', 'multipart/form-data', 'application/json'], answer: 2, explanation: 'Multipart sends each field as its own part, which allows binary file content.' },
  ],
  diagrams: [],
};
