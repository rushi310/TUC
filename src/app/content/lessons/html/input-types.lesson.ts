import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'input-types',
  title: 'Input Types',
  level: 'beginner',
  minutes: 35,
  summary: 'Picking the right control for each kind of data, so people get the right keyboard, picker and autofill without extra code.',

  definition: [
    'The `type` attribute of `<input>` decides what kind of data the field accepts and how the browser presents it. Without a type, or with an unknown one, it is a text field.',
    'Some controls are separate elements: `<select>` for a list of choices, `<textarea>` for several lines and `<datalist>` for suggestions.',
  ],
  why: [
    'The right type does a lot of work. `type="email"` shows an @ key on phones, `type="date"` opens a date picker, and `type="password"` hides the text and alerts password managers.',
    'The wrong type creates trouble. A phone number in `type="number"` loses its leading zero and shows arrows that make no sense.',
  ],
  internals: [
    'The type sets four things: the interface, the on-screen keyboard, the built-in validation and the value sanitisation. For example, `type="email"` strips surrounding spaces, and `type="number"` returns an empty string if the text is not a valid number.',
    'Whatever the type, `input.value` is a string. Use `valueAsNumber` for numeric types and `valueAsDate` for dates.',
    'Dates use one fixed format in code, `YYYY-MM-DD`. The browser displays them in the user\'s local format, so the screen may show 25/12/2026 while the value is `2026-12-25`.',
    '`inputmode` changes only the on-screen keyboard, not the validation. `type="text" inputmode="numeric"` suits one-time codes, where digits matter but the value is not a quantity.',
    'For security, a file input never reveals the real path and cannot be given a file name by script. Its `accept` attribute filters the dialog but does not stop other files.',
  ],
  syntax: [
    {
      title: 'Common controls',
      level: 'beginner',
      language: 'html',
      code: `<label>Email <input type="email" name="email" autocomplete="email" /></label>
<label>Phone <input type="tel" name="phone" autocomplete="tel" /></label>
<label>Age <input type="number" name="age" min="16" max="100" /></label>
<label>Start date <input type="date" name="start" min="2026-01-01" /></label>
<label>Website <input type="url" name="site" placeholder="https://" /></label>
<label><input type="checkbox" name="terms" value="yes" /> I accept the terms</label>

<label>City
  <select name="city">
    <option value="">Choose a city</option>
    <option value="pune">Pune</option>
    <option value="mumbai">Mumbai</option>
  </select>
</label>

<label>About you <textarea name="about" rows="4" maxlength="300"></textarea></label>`,
    },
  ],
  examples: [
    {
      title: 'An admission form with suitable types',
      level: 'beginner',
      language: 'html',
      filename: 'admission.html',
      code: `<form>
  <label for="mail">Email</label>
  <input id="mail" name="email" type="email" autocomplete="email" />

  <label for="mobile">Mobile number</label>
  <input id="mobile" name="mobile" type="tel" autocomplete="tel" />

  <label for="dob">Date of birth</label>
  <input id="dob" name="dob" type="date" autocomplete="bday" max="2010-12-31" />

  <fieldset>
    <legend>Courses</legend>
    <label><input type="checkbox" name="course" value="html" /> HTML</label>
    <label><input type="checkbox" name="course" value="java" /> Java</label>
  </fieldset>

  <fieldset>
    <legend>Mode</legend>
    <label><input type="radio" name="mode" value="online" /> Online</label>
    <label><input type="radio" name="mode" value="classroom" /> Classroom</label>
  </fieldset>
</form>`,
      output: `Phone, Email field:   keyboard with @ and .
Phone, Mobile field:  telephone keypad
Date of birth:        date picker that stops at 31 December 2010`,
      steps: [
        'The mobile number is `tel`, not `number`, because nobody does arithmetic with it and it may start with 0 or +.',
        'Courses are checkboxes, since several can apply. Mode is a radio group, since only one can.',
        'The radio buttons share one `name`, which is what makes them a group. The arrow keys move between them.',
        '`autocomplete` lets the browser fill in details the user has saved.',
      ],
    },
    {
      title: 'Reading typed values correctly',
      level: 'intermediate',
      language: 'html',
      filename: 'typed-values.html',
      code: `<form id="booking">
  <label>Seats <input type="number" name="seats" value="2" /></label>
  <label>Travel date <input type="date" name="date" value="2026-12-25" /></label>
  <label><input type="checkbox" name="meal" checked /> Add a meal</label>
</form>

<script>
  const { seats, date, meal } = document.getElementById('booking').elements;

  console.log(seats.value + 1);
  console.log(seats.valueAsNumber + 1);
  console.log(date.value, date.valueAsDate.toISOString());
  console.log(meal.value, meal.checked);
</script>`,
      output: `21
3
2026-12-25 2026-12-25T00:00:00.000Z
on true`,
      steps: [
        '`value` is the string "2", so adding 1 joins the text to give "21".',
        '`valueAsNumber` is the number 2. It is `NaN` when the field is empty.',
        '`valueAsDate` is midnight in UTC. Showing it in a time zone west of UTC can display the previous day, so keep dates without a time as strings.',
        'For a checkbox, read `checked`. Its `value` is only the text that would be submitted.',
      ],
    },
    {
      title: 'A file input with checks and a preview',
      level: 'advanced',
      language: 'html',
      filename: 'photo-upload.html',
      code: `<label for="photo">Profile photo (JPEG or PNG, up to 2 MB)</label>
<input id="photo" name="photo" type="file" accept="image/jpeg,image/png" aria-describedby="photo-error" />
<p id="photo-error" role="alert"></p>
<img id="preview" alt="Preview of the selected photo" width="160" height="160" hidden />

<script>
  const input = document.getElementById('photo');
  const error = document.getElementById('photo-error');
  const preview = document.getElementById('preview');
  let url = null;

  input.addEventListener('change', () => {
    const [file] = input.files;
    if (url) URL.revokeObjectURL(url);
    url = null;
    preview.hidden = true;
    error.textContent = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      error.textContent = 'Choose a JPEG or PNG image.';
    } else if (file.size > 2 * 1024 * 1024) {
      error.textContent = 'The photo is larger than 2 MB.';
    }
    if (error.textContent) {
      input.value = ''; // clears the selection
      return;
    }
    url = URL.createObjectURL(file);
    preview.src = url;
    preview.hidden = false;
  });
</script>`,
      output: `notes.txt selected   → Choose a JPEG or PNG image.
5 MB photo selected  → The photo is larger than 2 MB.
Valid photo          → preview appears; nothing has been uploaded yet`,
      steps: [
        '`input.files` is a list of `File` objects with name, size and type.',
        'The type is usually guessed from the file extension, so a renamed file can pass. The server must check the content.',
        '`createObjectURL` makes a temporary address for the local file, so the preview needs no upload.',
        '`revokeObjectURL` frees the memory held by the previous preview.',
        'Setting `value` to an empty string is the only change a script may make to a file input\'s value.',
      ],
    },
  ],
  lineByLine: [
    { code: '<input type="tel" …>', note: 'Shows a phone keypad but performs no validation, because formats differ between countries.' },
    { code: '<option value="">Choose a city</option>', note: 'With `required` on the select, this empty value counts as not chosen.' },
    { code: 'seats.valueAsNumber', note: 'A real number, or `NaN` if the field is empty or invalid.' },
    { code: 'accept="image/jpeg,image/png"', note: 'Filters the file dialog. The user can still choose "All files".' },
  ],
  realWorld: [
    'One-time code fields use `type="text" inputmode="numeric" autocomplete="one-time-code"`, so phones can offer the code from a text message.',
    'Angular returns a number from a `type="number"` control in Reactive Forms, but a plain `(input)` handler still receives a string.',
    'Addresses and card numbers are filled correctly only when the `autocomplete` values follow the standard names.',
  ],
  mistakes: [
    { mistake: 'Using `type="number"` for phone numbers, PIN codes or card numbers.', fix: 'Use `tel`, or `text` with `inputmode="numeric"`. They are identifiers, not quantities.' },
    { mistake: 'Adding `input.value` to a number.', fix: 'Convert with `valueAsNumber` or `Number()` first.' },
    { mistake: 'Using radio buttons with different names.', fix: 'Give all options in a group the same `name`.' },
    { mistake: 'A select with two options.', fix: 'Show two radio buttons. The choices are visible and take one click.' },
    { mistake: 'Blocking paste in password fields.', fix: 'Allow it. Password managers depend on it.' },
  ],
  bestPractices: [
    'Choose the most specific type that matches the data.',
    'Use radio buttons for up to about five options and a select for more.',
    'Use `autocomplete="new-password"` for sign-up and `current-password` for login.',
    'Show the expected format in a hint, not only in a placeholder.',
    'Test forms on a real phone to see the keyboards.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a checkbox and a radio button?', answer: 'A checkbox is an independent yes or no, so any number can be ticked. Radio buttons with the same `name` form a group where only one can be selected. A single on/off option should be a checkbox, because a selected radio button cannot be cleared by clicking it.' },
    { level: 'beginner', question: 'Name some HTML input types and say what they give you.', answer: '`email` and `url` check the format and adapt the phone keyboard, `number` and `range` handle numbers with limits, `date` opens a picker, `password` hides the text, and `file` selects files. Unsupported types fall back to `text`, so they are safe to use.' },
    { level: 'intermediate', question: 'Why should a phone number not be type="number"?', answer: 'It is an identifier rather than a quantity. A number field may drop leading zeros, rejects `+` and spaces between digits, and can change when the user presses an arrow key or scrolls. `type="tel"` shows the right keypad and keeps the text as it was typed.' },
    { level: 'intermediate', question: 'What is the difference between datalist and select?', answer: '`<select>` forces the user to choose one of the given options. `<datalist>` only suggests values for a text input, and the user may type something else. Since any text is accepted with a datalist, validate it if only certain values are allowed.' },
    { level: 'advanced', question: 'What happens to input.value when the user types "12abc" in a number field?', answer: 'Browsers differ in which characters they accept, but if the text is not a valid number, `value` is an empty string, `valueAsNumber` is `NaN` and `validity.badInput` is true. Your code cannot read the raw text. So an empty `value` does not prove the field is empty, and `badInput` lets you show a more useful message.' },
    { level: 'scenario', question: 'Users in the USA see their birth date saved one day early. What is the cause?', answer: 'The date was converted to a timestamp. `valueAsDate` or `new Date("2000-05-10")` gives midnight UTC, which is the evening before in the USA when shown in local time. A birth date has no time zone, so send the string `YYYY-MM-DD` and store it in a DATE column or Java `LocalDate`, without converting it to an instant.' },
    { level: 'production', question: 'How would you decide between a native select and a custom dropdown?', answer: 'Start with the native select: it works with keyboards, screen readers and phones, and needs no code. Choose a custom one only for needs such as searching hundreds of options, server-side results or tags. Then use a tested library that follows the ARIA combobox pattern, rather than writing your own. Budget for testing with real screen readers and on touch devices, and keep the form value in a normal named input.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Pick the type', task: 'Choose controls for: age, PIN code, gender, skills, biography, website, start time and resume. Build the form.', expected: 'Each choice has a one-line reason.' },
    { level: 'intermediate', title: 'Live price', task: 'Build a ticket form with seats and an optional meal that shows the total as values change.', expected: 'The total is never NaN, even when the seats field is empty.' },
    { level: 'advanced', title: 'Multiple file upload', task: 'Extend the photo example to accept up to five files, with a preview and remove button for each.', expected: 'Errors name the file they apply to, and all object URLs are released.' },
  ],
  quiz: [
    { question: 'What is the type of input.value for <input type="number">?', options: ['number', 'string', 'It depends on the browser', 'BigInt'], answer: 1, explanation: 'value is always a string. Use valueAsNumber for a number.' },
    { question: 'Which is best for a six-digit one-time code?', options: ['type="number"', 'type="password"', 'type="text" inputmode="numeric"', 'type="range"'], answer: 2, explanation: 'It shows the number keypad while keeping leading zeros and avoiding arrow buttons.' },
    { question: 'In what format does <input type="date"> report its value?', options: ['The user\'s local format', 'DD/MM/YYYY', 'A timestamp', 'YYYY-MM-DD'], answer: 3, explanation: 'The display is localised, but the value always uses the ISO date format.' },
  ],
  diagrams: [],
};
