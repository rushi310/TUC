import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'iframes',
  title: 'Iframes',
  level: 'beginner',
  minutes: 30,
  summary: 'Embedding another page inside yours, limiting what it can do with sandbox and allow, and talking to it safely with postMessage.',

  definition: [
    'An `<iframe>` (inline frame) shows another web page inside a rectangle on your page. The embedded page is a separate document with its own DOM, styles, scripts and history.',
    'Maps, video players, payment forms and live code editors are commonly embedded this way.',
  ],
  why: [
    'An iframe lets you include something another team or company runs without copying its code. They can update it at any time.',
    'It is also a wall. A page from a different origin cannot read your page, and you cannot read it. Payment providers depend on this: the card number is typed into their frame, so your code never sees it.',
  ],
  internals: [
    'Each iframe has its own `window` and `document`. The same-origin policy compares protocol, host and port. If any differ, scripts on one side cannot read the DOM of the other. They can only exchange messages.',
    'Browsers with site isolation place frames from other sites in a separate process. This is safer, but each frame uses extra memory and start-up time.',
    '`sandbox` with no value removes almost every ability: scripts, forms, pop-ups, navigation of the top page, and even the frame\'s own origin. Each token you add gives one ability back.',
    'The embedded site decides whether it may be framed. `X-Frame-Options: DENY` or the newer `Content-Security-Policy: frame-ancestors` makes the browser refuse to show it. You cannot override this from your page.',
  ],
  syntax: [
    {
      title: 'A restricted iframe',
      level: 'beginner',
      language: 'html',
      code: `<iframe
  src="https://maps.example.com/embed?place=pune"
  title="Map of our Pune campus"
  width="600" height="400"
  loading="lazy"
  sandbox="allow-scripts allow-same-origin"
  allow="geolocation 'none'; fullscreen"
  referrerpolicy="strict-origin-when-cross-origin"></iframe>`,
    },
  ],
  examples: [
    {
      title: 'Embedding a video player responsively',
      level: 'beginner',
      language: 'html',
      filename: 'video-embed.html',
      code: `<h2>Watch: CSS Grid explained</h2>
<iframe
  class="video"
  src="https://player.example.com/embed/css-grid"
  title="Video: CSS Grid explained"
  loading="lazy"
  allow="fullscreen; picture-in-picture"></iframe>

<style>
  .video { width: 100%; aspect-ratio: 16 / 9; border: 0; }
</style>`,
      output: `The player fills the column width and keeps a 16:9 shape on every screen
Nothing is requested from player.example.com until the frame is near the viewport`,
      steps: [
        '`title` is the frame\'s accessible name. Without it, a screen reader can only say "frame".',
        '`aspect-ratio` sets the height from the width, so no fixed height is needed.',
        '`loading="lazy"` delays the whole embedded page with all its scripts.',
        '`allow` permits full screen and picture-in-picture only. Camera and microphone stay blocked.',
      ],
    },
    {
      title: 'Previewing untrusted HTML with srcdoc',
      level: 'intermediate',
      language: 'html',
      filename: 'preview.html',
      code: `<label for="source">Your HTML</label>
<textarea id="source" rows="4" cols="50">&lt;h1&gt;Hi&lt;/h1&gt;&lt;script&gt;alert(1)&lt;/script&gt;</textarea>
<button type="button" id="run">Preview</button>

<iframe id="preview" title="Preview of your HTML" sandbox></iframe>

<script>
  document.getElementById('run').addEventListener('click', () => {
    document.getElementById('preview').srcdoc = document.getElementById('source').value;
  });
</script>`,
      output: `The preview shows the heading "Hi"
No alert appears; the console reports that a script was blocked because the frame is sandboxed`,
      steps: [
        '`srcdoc` supplies the document as a string instead of a URL.',
        'The empty `sandbox` attribute blocks scripts, so the `alert` never runs.',
        'The frame also gets an opaque origin, so it cannot reach your cookies or storage.',
        'If previews need scripts, add `allow-scripts` but not `allow-same-origin`. Together, for content from your own origin, they would let the frame remove its own sandbox.',
      ],
    },
    {
      title: 'Safe two-way messages with postMessage',
      level: 'advanced',
      language: 'html',
      filename: 'checkout.html',
      code: `<iframe id="pay" title="Card payment" width="400" height="300"
        src="https://pay.example.com/form?order=42"></iframe>
<p id="result" role="status"></p>

<script>
  const PAY_ORIGIN = 'https://pay.example.com';
  const frame = document.getElementById('pay');

  window.addEventListener('message', (event) => {
    // Check both who sent it and which window it came from.
    if (event.origin !== PAY_ORIGIN || event.source !== frame.contentWindow) return;

    const message = event.data;
    if (message?.type === 'resize' && Number.isFinite(message.height)) {
      frame.height = Math.min(Math.max(message.height, 200), 800);
    }
    if (message?.type === 'paid' && typeof message.paymentId === 'string') {
      document.getElementById('result').textContent = 'Confirming your payment…';
      // Never trust the browser: the server asks the provider whether it was paid.
      fetch('/api/orders/42/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: message.paymentId }),
      });
    }
  });

  frame.addEventListener('load', () => {
    frame.contentWindow.postMessage({ type: 'theme', value: 'dark' }, PAY_ORIGIN);
  });
</script>`,
      output: `Message from https://pay.example.com  → handled
Message from any other origin          → ignored`,
      steps: [
        'Any page that has a reference to your window can send it a message, so the origin check comes first.',
        'Comparing `event.source` makes sure the message came from this frame, not another window of the same site.',
        'The data is validated and the height limited, because even a trusted sender can have bugs.',
        'When sending, the second argument names the target origin. With `"*"`, the message would also reach an attacker\'s page if the frame had navigated.',
        'The "paid" message only starts a server check. Anyone can send a message from the browser console.',
      ],
    },
  ],
  lineByLine: [
    { code: 'title="Map of our Pune campus"', note: 'Required for accessibility. Describe the content, not the technology.' },
    { code: 'sandbox="allow-scripts allow-same-origin"', note: 'Reasonable for another origin. Never use this pair for your own origin\'s untrusted content.' },
    { code: "allow=\"geolocation 'none'; fullscreen\"", note: 'A permissions policy for the frame. List only what it needs.' },
    { code: 'if (event.origin !== PAY_ORIGIN …) return;', note: 'Compare the whole origin with `===`. Checks such as `includes` can be bypassed.' },
  ],
  realWorld: [
    'Stripe, Razorpay and similar providers put card fields in their own frames. This greatly reduces the number of PCI DSS requirements the shop must meet.',
    'Online editors such as StackBlitz and CodePen run user code in a sandboxed frame on a separate domain.',
    'Angular blocks binding an untrusted URL to an iframe `src`. You have to call `DomSanitizer.bypassSecurityTrustResourceUrl`, which should only be done for addresses you built from an allowlist.',
  ],
  mistakes: [
    { mistake: 'Leaving out `title`.', fix: 'Give every frame a unique, descriptive title.' },
    { mistake: 'Listening for messages without checking `event.origin`.', fix: 'Compare with an exact allowlist before reading the data.' },
    { mistake: 'Combining `allow-scripts` and `allow-same-origin` for untrusted content on your own origin.', fix: 'Serve such content from a separate domain, or omit `allow-same-origin`.' },
    { mistake: 'Trying to read `frame.contentDocument` of another site.', fix: 'It is `null` across origins. Use `postMessage` with the other side\'s cooperation, or a server API.' },
    { mistake: 'Building a site out of iframes to share a header.', fix: 'Use components or server includes. Frames break addresses, history and layout.' },
  ],
  bestPractices: [
    'Start with an empty `sandbox` and add only the tokens you need.',
    'Lazy-load frames below the first screen, or show a click-to-load placeholder.',
    'Protect your own pages with `frame-ancestors`.',
    'Limit which sites you embed with the CSP `frame-src` directive.',
    'Link to the original page as well, in case the frame is blocked.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an iframe and when would you use one?', answer: 'An iframe embeds a separate HTML document inside a page. Use it for content that another origin provides and controls, such as a map, a video player or a payment form, or to isolate untrusted content. Do not use it to share parts of your own layout.' },
    { level: 'beginner', question: 'Why does an iframe need a title attribute?', answer: 'The title is the accessible name of the frame. Screen reader users meet it before entering and decide whether to go in. Without it they hear only "frame" or a URL. The title should describe the content, such as "Video: CSS Grid explained".' },
    { level: 'intermediate', question: 'What does the sandbox attribute do?', answer: 'It applies strict limits to the embedded document: no scripts, no form submission, no pop-ups, no navigating the top page, and an opaque origin. Tokens such as `allow-scripts` or `allow-forms` restore single abilities. It is the first choice when showing content you do not fully trust.' },
    { level: 'intermediate', question: 'Why does a site refuse to load in my iframe?', answer: 'It sends `X-Frame-Options` or a `Content-Security-Policy` with `frame-ancestors` that excludes your origin, usually to prevent clickjacking. The console states the reason. It cannot be bypassed from the front end, so use the provider\'s official embed address, its API, or an ordinary link.' },
    { level: 'advanced', question: 'What is clickjacking and how do you prevent it?', answer: 'An attacker loads your page in a transparent iframe over a decoy, so a victim who is logged in clicks your real button without knowing. Prevent it by sending `Content-Security-Policy: frame-ancestors \'none\'`, or a list of allowed parents, with `X-Frame-Options` for old browsers. `SameSite` cookies also help, because the framed page is then loaded without the session.' },
    { level: 'scenario', question: 'An embedded widget works in Chrome but users appear logged out of it in Safari. Why?', answer: 'The widget probably relies on third-party cookies, which Safari blocks, and other browsers also restrict or partition them. Options are partitioned cookies (`Partitioned`, also called CHIPS), the Storage Access API after a user click, or passing a short-lived token from the parent by `postMessage` with origin checks. Hosting the widget on a subdomain of the parent site avoids the problem entirely.' },
    { level: 'production', question: 'How would you let customers embed your widget on their sites safely?', answer: 'Provide a small script that creates an iframe pointing to your dedicated widget domain, so your styles and theirs cannot conflict. Keep `frame-ancestors` configurable per customer. Define a small versioned `postMessage` protocol with strict origin checks for sizing and events. Send no secrets to the parent, authorise on your server, require confirmation for sensitive actions, and keep old versions of the script working, since customers rarely update it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Embed a map', task: 'Embed a map of your city that is responsive, lazy-loaded and titled.', expected: 'It keeps its shape on a phone, and axe reports no issue.' },
    { level: 'intermediate', title: 'Sandbox experiment', task: 'Load a small page with a script and a form in a frame, and add sandbox tokens one at a time.', expected: 'A table showing which token enables which behaviour.' },
    { level: 'advanced', title: 'Message protocol', task: 'Run two local servers on different ports and exchange typed messages between page and frame with origin checks.', expected: 'A message sent from a third port is ignored and logged.' },
  ],
  quiz: [
    { question: 'What does an empty sandbox attribute allow?', options: ['Everything', 'Scripts only', 'Almost nothing', 'Only forms'], answer: 2, explanation: 'With no tokens, all sandbox restrictions apply; each token removes one.' },
    { question: 'What must you check first in a message event handler?', options: ['event.type', 'event.data.length', 'event.origin', 'document.referrer'], answer: 2, explanation: 'Any window can send a message, so confirm the sender before using the data.' },
    { question: 'Which header controls who may embed your page?', options: ['CSP frame-src', 'CSP frame-ancestors', 'Access-Control-Allow-Origin', 'Referrer-Policy'], answer: 1, explanation: 'frame-ancestors lists allowed parents. frame-src limits which pages you can embed.' },
  ],
  diagrams: [],
};
