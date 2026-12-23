import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'xss-prevention',
  title: 'XSS Prevention',
  level: 'advanced',
  minutes: 20,
  summary: 'Cross-site scripting in practice: the three types, what escaping and sanitising do, displaying user HTML, and gaps beside the templates.',

  definition: [
    'With cross-site scripting (XSS), an attacker brings their own code into your page. It runs with the rights of the visitor.',
    'Three types: stored (from the database), reflected (from the address back into the page) and DOM-based (entirely in the browser).',
  ],
  why: [
    'The code can read everything the user sees, send requests in their name, log keystrokes and display forged forms.',
  ],
  internals: [
    'Escaping makes text out of characters: `<` becomes `&lt;`. Sanitising removes dangerous parts from HTML and leaves the rest.',
    'Angular escapes in `{{ }}` and sanitises in `[innerHTML]`. You do not need to do either yourself.',
    'Gaps arise where Angular is bypassed: `bypassSecurityTrust...`, `nativeElement.innerHTML`, `document.write`, `eval`, `setTimeout(\'text\')`, and libraries that insert HTML themselves.',
    'Links: `[href]` is checked, but `window.location.href = value` and `window.open(value)` are not.',
    'With SSR, data must not be inserted into a script element by hand, since `</script>` in it ends the block.',
    'Sanitise on output, because only there is the context known. Sanitising additionally when saving is a second barrier.',
  ],
  syntax: [
    {
      title: 'Safe and unsafe ways',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, ElementRef, input, viewChild } from '@angular/core';

@Component({
  selector: 'app-comment',
  template: \`
    <p>{{ text() }}</p>                     <!-- safe: escaped -->
    <div [innerHTML]="html()"></div>        <!-- safe: sanitised -->
    <div #raw></div>
  \`,
})
export class Comment {
  readonly text = input('');
  readonly html = input('');
  private readonly raw = viewChild.required<ElementRef<HTMLElement>>('raw');
  unsafe(): void { this.raw().nativeElement.innerHTML = this.html(); }           // UNSAFE: passes Angular by
  safe(): void { this.raw().nativeElement.textContent = this.text(); }           // safe: only text
}`,
    },
  ],
  examples: [
    {
      title: 'Displaying a comment',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label for="c">Comment</label> <input id="c" [value]="comment()" (input)="comment.set($any($event.target).value)">
    <p>as text: {{ comment() }}</p>
    <p>as HTML: <span [innerHTML]="comment()"></span></p>
  \`,
})
export class App { protected readonly comment = signal(''); }`,
      output: `Comment []
as text:
as HTML:
→ type "<b>Good</b><script>steal()</script>" into "Comment"
console: WARNING: sanitizing HTML stripped some content, see https://angular.dev/best-practices/security#preventing-cross-site-scripting-xss
Comment [<b>Good</b><script>steal()</script>]
as text: <b>Good</b><script>steal()</script>
as HTML: Good`,
      runnable: true,
      steps: [
        'As text, the visitor sees exactly the characters entered.',
        'As HTML, "Good" appears in bold, and the script is removed including its content.',
        'For ordinary comments, text is the right choice. `[innerHTML]` is only for deliberately formatted content.',
      ],
    },
    {
      title: 'Links from users',
      level: 'intermediate',
      language: 'typescript',
      filename: 'links.ts',
      code: `/** Permits only certain protocols. Returns null if the link is not acceptable. */
export function safeLink(input: string, base = 'https://shop.example'): string | null {
  const url = URL.parse(input, base);
  if (!url || !['https:', 'http:', 'mailto:'].includes(url.protocol)) return null;
  return url.href;
}

/** Redirect targets after signing in: only within the own site. */
export function safeReturnPath(input: string | null, base = 'https://shop.example'): string {
  const url = URL.parse(input ?? '/', base);
  return url && url.origin === base ? url.pathname + url.search : '/';
}

for (const link of ['https://example.com/a', 'javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'data:text/html,<script>1</script>', '/profile']) {
  console.log(JSON.stringify(link), '->', safeLink(link));
}
for (const path of ['/orders?page=2', 'https://evil.example', '//evil.example', '/\\\\evil.example', null]) {
  console.log(path, '->', safeReturnPath(path));
}`,
      output: `"https://example.com/a" -> https://example.com/a
"javascript:alert(1)" -> null
" JaVaScRiPt:alert(1)" -> null
"data:text/html,<script>1</script>" -> null
"/profile" -> https://shop.example/profile
/orders?page=2 -> /orders?page=2
https://evil.example -> /
//evil.example -> /
/\\evil.example -> /
null -> /`,
      runnable: true,
      steps: [
        '`URL` reads the address in the same way as the browser. Comparisons such as `startsWith(\'javascript:\')` miss spaces and upper case.',
        'A permitted list is safer than a forbidden one, since there are always new variants.',
        '`//evil.example` looks like a path but leads to a foreign page. Such open redirects are used for phishing.',
        'Angular checks `[href]`, but not `location.href = value`. There, you need such a function.',
      ],
    },
    {
      title: 'Formatted text with Markdown',
      level: 'advanced',
      language: 'typescript',
      filename: 'markdown.ts',
      code: `/** A tiny converter. Principle: first escape everything, then create only known elements. */
const escapes: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => escapes[c]);

export function render(markdown: string): string {
  return escapeHtml(markdown)
    .replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>')
    .replace(/\\[([^\\]]+)\\]\\(((?:[^()\\s]|\\([^()\\s]*\\))+)\\)/g, (whole, label: string, href: string) => {
      const url = URL.parse(href.replaceAll('&amp;', '&'));
      return url?.protocol === 'https:' ? \`<a href="\${escapeHtml(url.href)}" rel="noopener nofollow ugc">\${label}</a>\` : label;
    });
}

/** Wrong order: converting first lets HTML from the input pass. */
export const renderWrong = (markdown: string): string => markdown.replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');

const attack = '**Hello** <img src=x onerror=steal()> [click](javascript:steal()) [site](https://example.com/?a=1&b=2)';
console.log(render(attack));
console.log(renderWrong('**Hi** <img src=x onerror=steal()>'));

/** Data for a script element in HTML created by the server. */
export const jsonForScript = (value: unknown): string => JSON.stringify(value).replace(/</g, '\\\\u003c');
console.log(jsonForScript({ name: '</script><script>steal()</script>' }));`,
      output: `<strong>Hello</strong> &lt;img src=x onerror=steal()&gt; click <a href="https://example.com/?a=1&amp;b=2" rel="noopener nofollow ugc">site</a>
<strong>Hi</strong> <img src=x onerror=steal()>
{"name":"\\u003c/script>\\u003cscript>steal()\\u003c/script>"}`,
      runnable: true,
      steps: [
        'After escaping, the input contains no HTML any more. All elements come from your own code.',
        'The wrong order lets the image with the handler pass.',
        'The address may contain one pair of round brackets, so `javascript:steal()` is matched as a whole and replaced by its label alone.',
        'In a real project, use a proven Markdown library, and still bind the result with `[innerHTML]`, so that Angular sanitises it as a second barrier.',
        'In `jsonForScript`, the replaced character prevents an early `</script>`. Angular does this for its transferred state by itself.',
      ],
    },
  ],
  lineByLine: [
    { code: '{{ text }}', note: 'Escapes.' },
    { code: '[innerHTML]="html"', note: 'Sanitises.' },
    { code: 'textContent = text', note: 'Inserts only text.' },
    { code: 'URL.parse(input, base)', note: 'Reads an address like the browser.' },
  ],
  realWorld: [
    'Comments, profile texts, chat messages and file names.',
    'Error pages that display the search term from the address.',
    'Editors whose content is displayed to other people.',
  ],
  mistakes: [
    { mistake: 'Searching for `<script>` and removing it.', fix: 'There are hundreds of other ways. Use a sanitiser.' },
    { mistake: 'Assuming that data from your own database are safe.', fix: 'They come from users. Treat them as untrusted.' },
    { mistake: 'Using a library that inserts HTML, for example for tooltips or charts.', fix: 'Check its options for escaping.' },
    { mistake: 'Trusting the CSP alone.', fix: 'It is a second line, not a replacement.' },
  ],
  bestPractices: [
    'Display user content as text.',
    'Let Angular do the escaping and avoid the DOM interface.',
    'Use permitted lists.',
    'Combine sanitising, CSP and `HttpOnly` cookies.',
    'Include typical attacks in the tests.',
  ],
  interview: [
    { level: 'beginner', question: 'What is cross-site scripting?', answer: 'An attack in which foreign JavaScript is executed in your page, for example because a comment with code is displayed unprotected. The code has the same rights as your application: it can read data and act in the name of the user.' },
    { level: 'beginner', question: 'What is the difference between escaping and sanitising?', answer: 'When escaping, special characters are converted so that the browser displays them as text. Everything remains visible. When sanitising, HTML remains HTML, but dangerous elements and attributes are removed. The first is for text, the second for desired formatting.' },
    { level: 'intermediate', question: 'What is the difference between stored, reflected and DOM-based XSS?', answer: 'Stored: the code is in the database and affects everyone who sees the content. Reflected: it is in the address, and the server writes it into the answer, so the victim must click on a link. DOM-based: JavaScript in the page itself takes a value, for example from the address, and inserts it unsafely without the server being involved.' },
    { level: 'intermediate', question: 'In which places does Angular not protect you?', answer: 'Wherever you bypass it: with `bypassSecurityTrust...`, direct access through `nativeElement.innerHTML` or `document`, `eval`, navigation with `location.href`, libraries that write into the DOM themselves, HTML that the server assembles around the application, and templates created from user input.' },
    { level: 'advanced', question: 'Why is it not sufficient to clean the input once when saving?', answer: 'The right treatment depends on the place of output: in HTML text, an attribute, a URL, JavaScript or an e-mail, different characters are dangerous. At the time of saving, it is not known where the value will be used. Cleaning also changes the data, such as `O\'Brien` or a comment about HTML. Sanitisers are improved, and old data would remain with the old state. In addition, data reach the database in other ways, such as imports. Therefore the original is stored and treated on output. For HTML from an editor, sanitising in addition when saving is useful as a second barrier.' },
    { level: 'scenario', question: 'A customer wants to display newsletters with complete HTML including styles in the application. How do you solve it safely?', answer: '`[innerHTML]` would remove much of the design, and a bypass would be dangerous. Display it in an `<iframe>` with `sandbox` without `allow-scripts` and `allow-same-origin`, with the content via `srcdoc` or from a separate domain. Scripts do not run there, and it has no access to the application or cookies. The styles do not influence the rest of the page. In addition, sanitise on the server with a permitted list for newsletters. Links open with `allow-popups` in a new tab. Load external images only after consent, since they enable tracking. Give it a title for screen readers.' },
    { level: 'production', question: 'A customer reports that a strange payment window appears on your page. You suspect stored XSS. What do you do in the first hours?', answer: 'Limit the damage: save evidence, find the affected content in the database, hide the display or switch off the function, and block the source. Set a stricter CSP that forbids foreign scripts and destinations. End all sessions, since tokens may have been stolen, and change the keys concerned. Find the gap: which place displays the value unprotected, usually a bypass or a library. Correct and test it, then search for the same pattern elsewhere and for further contaminated data. Determine who was affected with the logs, and report it to data protection, management and, if necessary, the authorities and customers. Afterwards a review without blame, with measures such as lint rules, tests and reports from the CSP.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Attack collection', task: 'Write a test that enters 20 known examples in your display of comments.', expected: 'After rendering, there is no element with an event handler and no script.' },
    { level: 'intermediate', title: 'Return address', task: 'Correct a sign-in that forwards to an address from the query parameter.', expected: 'Only paths of your own site are accepted.' },
    { level: 'advanced', title: 'Safe preview', task: 'Build a preview for foreign HTML with a `sandbox` iframe.', expected: 'Scripts in it do not run, and the application is not affected by styles.' },
  ],
  quiz: [
    { question: 'What does the visitor see with {{ \'<b>x</b>\' }}?', options: ['x in bold', 'Nothing', 'The text <b>x</b>', 'An error'], answer: 2, explanation: 'Interpolation displays text.' },
    { question: 'What is not checked by Angular?', options: ['[href]', '[innerHTML]', '{{ }}', 'location.href = value'], answer: 3, explanation: 'Check the address yourself there.' },
    { question: 'Which order is right for a small Markdown converter?', options: ['Convert, then escape', 'Escape, then convert', 'Only convert', 'The order does not matter'], answer: 1, explanation: 'Then all elements come from your own code.' },
  ],
  diagrams: [],
};
