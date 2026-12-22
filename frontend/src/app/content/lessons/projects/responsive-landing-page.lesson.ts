import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'responsive-landing-page',
  title: 'Responsive Landing Page',
  level: 'beginner',
  minutes: 240,
  summary: 'Build a marketing landing page for a course or product that works from small phones to wide desktops: requirements, section architecture, a mobile-first CSS strategy with grid, flexbox and fluid type, an accessible signup form, image optimisation, testing on real breakpoints and deployment.',

  definition: [
    'A landing page is a single focused page that persuades a visitor to take one action, such as enrolling in a batch; it typically has a hero, benefits, social proof, pricing or details, an FAQ and a call to action.',
  ],
  why: [
    'Landing pages are a classic frontend interview task and a frequent real job; building one shows layout skills, responsive design, form handling, accessibility and performance discipline in one small project.',
  ],
  internals: [
    'Requirements: hero with headline, subheading and primary call to action; three to six benefits; testimonials; batch details or pricing; FAQ; enrolment form with name, email and phone; footer; looks right at 320px, 768px and 1280px; Largest Contentful Paint under 2.5 seconds on mobile.',
    'Architecture: semantic sections in one HTML file, CSS with custom properties for colours, spacing and type, a mobile-first base layout with media or container queries for wider screens, and native details and summary for the FAQ.',
    'Folder structure: index.html, css/ (base.css for tokens and resets, layout.css, components.css), js/form.js for validation enhancement, images/ with responsive srcset variants, README.md.',
    'Form: use proper input types and labels, required and pattern attributes, accessible error messages linked with aria-describedby, and a server endpoint or form service to receive submissions; never rely on client validation alone.',
    'Testing and deployment: test breakpoints in device mode and on a real phone, keyboard-only use of the form and FAQ, contrast in both themes, Lighthouse and axe; deploy to a static host with HTTPS.',
  ],
  syntax: [
    {
      title: 'Mobile-first layout tokens',
      level: 'beginner',
      language: 'css',
      code: `:root {
  --space: clamp(1rem, 2vw + 0.5rem, 2rem);
  --step-0: clamp(1rem, 0.9rem + 0.4vw, 1.125rem);
  --step-3: clamp(1.75rem, 1.2rem + 2.5vw, 3rem);
  --brand: #1d4ed8;
}
.benefits { display: grid; gap: var(--space); }                 /* one column by default */
@media (min-width: 48rem) { .benefits { grid-template-columns: repeat(3, 1fr); } }`,
    },
  ],
  examples: [
    {
      title: 'Hero and benefits layout',
      level: 'beginner',
      language: 'html',
      filename: 'hero.html',
      code: `<header class="hero">
  <h1>Become a full-stack Angular developer in 16 weeks</h1>
  <p>Live classes, weekly machine tests and a capstone reviewed by mentors.</p>
  <a class="cta" href="#enrol">Reserve a seat</a>
  <img src="images/hero-800.webp" srcset="images/hero-400.webp 400w, images/hero-800.webp 800w, images/hero-1600.webp 1600w"
       sizes="(min-width: 64rem) 50vw, 100vw" width="800" height="533" alt="Learners pair-programming in a TUC classroom" fetchpriority="high">
</header>
<section aria-labelledby="benefits-title">
  <h2 id="benefits-title">Why this batch</h2>
  <ul class="benefits" role="list">
    <li><h3>Mentor reviews</h3><p>Every assignment is reviewed within 48 hours.</p></li>
    <li><h3>Real projects</h3><p>Build and deploy an institute management system.</p></li>
    <li><h3>Interview prep</h3><p>Mock interviews in the final month.</p></li>
  </ul>
</section>`,
      output: `Rendered result (illustrative): on a phone the headline, text, button and image stack in one column and the three
benefits stack vertically; from 48rem (768px) the benefits sit in three equal columns.`,
      steps: [
        'Open the page in a browser with the CSS from the syntax section; the description is illustrative.',
        'srcset and sizes let the browser download the smallest image that fills the slot, and width and height reserve space so the layout does not shift while it loads. fetchpriority high helps the hero image, usually the Largest Contentful Paint element.',
        'role list keeps list semantics in Safari when list-style is removed by CSS.',
      ],
    },
    {
      title: 'Accessible enrolment form with validation',
      level: 'intermediate',
      language: 'html',
      filename: 'enrol-form.html',
      code: `<form id="enrol" action="/api/v1/enquiries" method="post" novalidate>
  <h2>Reserve a seat</h2>
  <div class="field">
    <label for="name">Full name</label>
    <input id="name" name="name" autocomplete="name" required minlength="2">
  </div>
  <div class="field">
    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="email" required aria-describedby="email-error">
    <p id="email-error" class="error" hidden>Enter an email address like name@example.com.</p>
  </div>
  <div class="field">
    <label for="phone">Phone (10 digits)</label>
    <input id="phone" name="phone" type="tel" inputmode="numeric" pattern="[0-9]{10}" autocomplete="tel">
  </div>
  <button type="submit">Reserve my seat</button>
</form>
<script>
  const form = document.getElementById('enrol');
  form.addEventListener('submit', (event) => {
    const email = form.elements.email;
    const error = document.getElementById('email-error');
    const valid = email.checkValidity();
    error.hidden = valid;
    email.setAttribute('aria-invalid', String(!valid));
    if (!form.checkValidity()) {
      event.preventDefault();
      form.querySelector(':invalid').focus();
    }
  });
</script>`,
      output: `Behaviour (illustrative): submitting with email "asha@" shows "Enter an email address like name@example.com.",
marks the field aria-invalid="true" and moves focus to the first invalid field; a valid form posts to /api/v1/enquiries.`,
      steps: [
        'Open the page and try submitting an invalid email; the behaviour above is a description, not captured output.',
        'novalidate turns off the browser\'s own popups so the page can show consistent, styled messages, while checkValidity still uses the required, type and pattern rules declared in the HTML.',
        'aria-describedby connects the error text to the field so screen readers announce it, and focusing the first invalid field tells keyboard users where to go. The server must validate again because client checks can be bypassed.',
      ],
    },
    {
      title: 'Checking breakpoints and performance',
      level: 'advanced',
      language: 'bash',
      filename: 'checks.sh',
      code: `# Serve locally, then audit the mobile profile (Node.js 24 and Chrome installed)
npx http-server -p 8080 &
npx lighthouse http://localhost:8080 --form-factor=mobile --only-categories=performance,accessibility --quiet --output=json --output-path=mobile.json
node -e "const r=require('./mobile.json');for(const id of ['largest-contentful-paint','cumulative-layout-shift'])console.log(id, r.audits[id].displayValue)"
npx @axe-core/cli http://localhost:8080 --exit`,
      output: `Illustrative results (not captured output):
largest-contentful-paint 1.8 s
cumulative-layout-shift 0.01
axe: 0 violations found`,
      steps: [
        'The numbers are illustrative; they depend on your images, fonts and machine. Lighthouse mobile simulates a slow device and network.',
        'If LCP is high, check that the hero image is responsive and prioritised, fonts use font-display swap, and render-blocking CSS is small. If layout shift is high, add width and height to images and reserve space for embeds.',
        'Also check 320px, 768px and 1280px in device mode and zoom to 200 percent, which WCAG requires to work without loss of content.',
      ],
    },
  ],
  lineByLine: [
    { code: 'grid-template-columns: repeat(3, 1fr)', note: 'Three columns only from the tablet breakpoint.' },
    { code: 'srcset="images/hero-400.webp 400w, ..."', note: 'The browser picks the right image size.' },
    { code: 'aria-describedby="email-error"', note: 'The error message is announced with the field.' },
  ],
  realWorld: [
    'TUC\'s batch landing pages follow this structure: a hero naming the next Angular or Java batch, benefits, mentor testimonials, a batch schedule table, an FAQ and an enquiry form that posts to the institute API.',
  ],
  mistakes: [
    { mistake: 'Designing desktop first and squeezing it into phones.', fix: 'Start from the smallest layout.' },
    { mistake: 'Placeholder text instead of labels.', fix: 'Use visible label elements.' },
    { mistake: 'Images without dimensions.', fix: 'Set width and height to avoid layout shift.' },
  ],
  bestPractices: [
    'Design mobile first, then enhance.',
    'Use one clear call to action.',
    'Make the form accessible and validated.',
  ],
  interview: [
    { level: 'beginner', question: 'What sections does an effective landing page usually have?', answer: 'A hero with one headline and call to action, benefits, social proof such as testimonials, details or pricing, an FAQ, a conversion form and a footer, all supporting a single goal.' },
    { level: 'beginner', question: 'What does mobile-first CSS mean?', answer: 'The base styles target small screens with a simple single-column layout, and min-width media queries progressively add columns and spacing for larger viewports.' },
    { level: 'intermediate', question: 'How do srcset and sizes improve a landing page?', answer: 'They describe the available image widths and the space the image occupies, so the browser downloads the smallest adequate file for each device and screen density.' },
    { level: 'intermediate', question: 'What makes a form accessible?', answer: 'Visible labels tied to inputs, correct input types and autocomplete values, error messages linked with aria-describedby, aria-invalid on bad fields, logical focus order and focus moved to the first error.' },
    { level: 'advanced', question: 'What is Cumulative Layout Shift and how do you prevent it?', answer: 'It measures unexpected movement of visible content while the page loads; reserve space with image dimensions or aspect-ratio, avoid inserting content above existing content and load fonts carefully.' },
    { level: 'scenario', question: 'The marketing team reports that the hero headline overlaps the image on some Android phones. How do you approach it?', answer: 'Reproduce it at the reported width and font scaling, inspect which element overflows, replace fixed heights or absolute positioning with grid or flex layout and fluid type, and retest at 320px and 200 percent zoom.' },
    { level: 'production', question: 'Why must the server validate form data even when the browser validates it?', answer: 'Client checks are only for user experience; anyone can bypass them with developer tools or a direct request, so the API must enforce the same rules before storing data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Build the landing page with hero, benefits, FAQ and form.', expected: 'Works at 320, 768 and 1280px.' },
    { level: 'intermediate', title: 'Form', task: 'Add accessible validation messages and focus management.', expected: 'Errors are announced.' },
    { level: 'advanced', title: 'Performance', task: 'Get LCP under 2.5 seconds on the Lighthouse mobile profile.', expected: 'Report the before and after numbers.' },
  ],
  quiz: [
    { question: 'Which approach writes base styles for small screens first?', options: ['Desktop first', 'Mobile first', 'Adaptive only'], answer: 1, explanation: 'Then add min-width queries.' },
    { question: 'What prevents layout shift from images?', options: ['Lazy loading only', 'Explicit width and height', 'A CDN'], answer: 1, explanation: 'Space is reserved before load.' },
    { question: 'How should an error message be linked to its input?', options: ['title attribute', 'aria-describedby', 'placeholder'], answer: 1, explanation: 'Screen readers read it with the field.' },
  ],
  diagrams: [],
};
