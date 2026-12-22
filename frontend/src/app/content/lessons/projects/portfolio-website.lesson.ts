import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'portfolio-website',
  title: 'Portfolio Website',
  level: 'beginner',
  minutes: 240,
  summary: 'Plan, build, test and deploy a personal developer portfolio with semantic HTML, responsive CSS and a little JavaScript: requirements, page architecture, folder structure, content model, accessibility and performance checks, and free static hosting with a custom domain.',

  definition: [
    'A portfolio website is a small static site that presents who you are, the projects you built with links to code and live demos, your skills and a way to contact you; it is often the first piece of your work a recruiter opens.',
  ],
  why: [
    'Recruiters spend seconds on a portfolio, so it must load fast, work on phones, be accessible and point straight to real projects; building it end to end also practises the whole frontend workflow from requirements to deployment.',
  ],
  internals: [
    'Requirements: a home section with name, role and one-line pitch; a projects section with 3 to 6 projects (title, problem, stack, your role, GitHub and live links); skills; contact links; a downloadable resume; works from 320px wide upwards; keyboard and screen-reader friendly.',
    'Architecture: a single static page (or a few pages) of semantic HTML, one CSS file using custom properties and mobile-first media queries, and optional JavaScript only for enhancements such as a theme toggle; project data can live in a JSON file rendered by a short script or simply in HTML.',
    'Folder structure: index.html, css/styles.css, js/main.js, assets/images (optimised WebP or AVIF with width and height), assets/resume.pdf, data/projects.json, README.md.',
    'Testing: validate HTML with the W3C validator, run Lighthouse and an axe check for accessibility, test keyboard navigation and a 320px viewport, and check every external link opens the right project.',
    'Deployment: push to GitHub and publish with GitHub Pages, Netlify or Vercel; add a custom domain with HTTPS, a meta description, Open Graph tags and a favicon.',
  ],
  syntax: [
    {
      title: 'Folder structure',
      level: 'beginner',
      language: 'text',
      code: `portfolio/
  index.html            semantic sections: header, main (#about, #projects, #skills, #contact), footer
  css/styles.css        custom properties, mobile-first layout, prefers-color-scheme
  js/main.js            optional: theme toggle, renders data/projects.json
  data/projects.json    one object per project
  assets/images/        WebP/AVIF screenshots with explicit width and height
  assets/resume.pdf
  README.md             what it is, how to run it, deployment link`,
    },
  ],
  examples: [
    {
      title: 'Semantic page skeleton',
      level: 'beginner',
      language: 'html',
      filename: 'index.html',
      code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Asha Patil · Full-stack developer</title>
  <meta name="description" content="Full-stack developer building Angular and Spring Boot applications.">
  <link rel="stylesheet" href="css/styles.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header>
    <nav aria-label="Primary">
      <a href="#projects">Projects</a> <a href="#skills">Skills</a> <a href="#contact">Contact</a>
    </nav>
  </header>
  <main id="main">
    <section id="about" aria-labelledby="about-title">
      <h1 id="about-title">Asha Patil</h1>
      <p>Full-stack developer. I build Angular front ends backed by Spring Boot and Node.js APIs.</p>
      <a href="assets/resume.pdf" download>Download resume (PDF)</a>
    </section>
    <section id="projects" aria-labelledby="projects-title">
      <h2 id="projects-title">Projects</h2>
      <article>
        <h3>Institute Management System</h3>
        <p>Spring Boot + MySQL API with JWT auth, fees and batch management. I built the fee and EMI module.</p>
        <p><a href="https://github.com/asha/ims">Source code</a> · <a href="https://ims.example.dev">Live demo</a></p>
      </article>
    </section>
    <section id="contact" aria-labelledby="contact-title">
      <h2 id="contact-title">Contact</h2>
      <p><a href="mailto:asha@example.dev">asha@example.dev</a></p>
    </section>
  </main>
  <footer><p>© 2026 Asha Patil</p></footer>
</body>
</html>`,
      output: `Rendered result (illustrative): a skip link that appears on keyboard focus, a navigation bar with three in-page links,
the name as the only h1, a Projects heading with one project card and its two links, and a Contact section.`,
      steps: [
        'Open index.html in a browser; the description above is illustrative, not captured output.',
        'Landmarks (header, nav, main, footer) and one h1 with nested h2 and h3 headings give screen-reader users a clear outline; each section is labelled by its heading through aria-labelledby.',
        'Each project states the problem, the stack and your personal contribution, which is what interviewers ask about first.',
      ],
    },
    {
      title: 'Rendering projects from JSON',
      level: 'intermediate',
      language: 'javascript',
      filename: 'render-projects.js',
      code: `// Node.js 24 (CommonJS): the rendering logic used by js/main.js, tested without a browser
const projects = [
  { title: 'Institute Management System', stack: ['Spring Boot', 'MySQL'], repo: 'https://github.com/asha/ims', demo: 'https://ims.example.dev' },
  { title: 'Todo <App>', stack: ['JavaScript'], repo: 'https://github.com/asha/todo', demo: null },
];

const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function projectCard(p) {
  const links = [\`<a href="\${escapeHtml(p.repo)}">Source code</a>\`];
  if (p.demo) links.push(\`<a href="\${escapeHtml(p.demo)}">Live demo</a>\`);
  return \`<article><h3>\${escapeHtml(p.title)}</h3><p>\${p.stack.map(escapeHtml).join(', ')}</p><p>\${links.join(' · ')}</p></article>\`;
}

for (const p of projects) console.log(projectCard(p));`,
      output: `<article><h3>Institute Management System</h3><p>Spring Boot, MySQL</p><p><a href="https://github.com/asha/ims">Source code</a> · <a href="https://ims.example.dev">Live demo</a></p></article>
<article><h3>Todo &lt;App&gt;</h3><p>JavaScript</p><p><a href="https://github.com/asha/todo">Source code</a></p></article>`,
      runnable: true,
      steps: [
        'Run with node render-projects.js. In the browser, main.js fetches data/projects.json and inserts the same markup into the projects section.',
        'Every value is escaped before it is placed into HTML, so a title such as Todo <App> is shown as text instead of creating an element; this habit prevents cross-site scripting when data later comes from an API.',
        'A project without a demo simply omits that link instead of rendering an empty or broken one.',
      ],
    },
    {
      title: 'Pre-deployment checks and hosting',
      level: 'advanced',
      language: 'bash',
      filename: 'deploy-checks.sh',
      code: `# 1. Accessibility and performance (Node.js 24, Chrome installed)
npx @axe-core/cli http://localhost:8080 --exit
npx lighthouse http://localhost:8080 --only-categories=performance,accessibility,seo --quiet --output=json --output-path=lighthouse.json

# 2. Publish with GitHub Pages from the main branch
git add . && git commit -m "Portfolio: projects section and resume"
git push origin main
# Repository Settings → Pages → Source: Deploy from a branch → main / (root)
# Custom domain: add a CNAME record pointing to <user>.github.io, then tick Enforce HTTPS`,
      output: `Illustrative summary of the checks (not captured output):
axe: 0 violations found
Lighthouse: performance 98, accessibility 100, SEO 100
Site published at https://asha.github.io/portfolio/`,
      steps: [
        'Serve the folder locally first, for example with npx http-server -p 8080, then run the checks; scores and URLs above are illustrative and depend on your content.',
        'Treat any axe violation as a bug to fix before deploying; common ones are missing alt text, low colour contrast and links without discernible text.',
        'GitHub Pages, Netlify and Vercel all serve static sites over HTTPS for free; a custom domain needs a DNS record and a few minutes for the certificate.',
      ],
    },
  ],
  lineByLine: [
    { code: '<a class="skip-link" href="#main">Skip to content</a>', note: 'Keyboard users can jump past the navigation.' },
    { code: 'escapeHtml(p.title)', note: 'Data is escaped before being inserted as HTML.' },
    { code: 'npx @axe-core/cli http://localhost:8080 --exit', note: 'Fails the step when accessibility violations exist.' },
  ],
  realWorld: [
    'TUC asks every learner to finish the portfolio in the first month and update it after each capstone, so the projects section always links to the TUC Institute Management System repositories and live demos.',
  ],
  mistakes: [
    { mistake: 'Listing tutorials as projects with no personal contribution.', fix: 'Describe the problem and your role.' },
    { mistake: 'Huge uncompressed screenshots.', fix: 'Export WebP or AVIF and set width and height.' },
    { mistake: 'Broken live-demo links.', fix: 'Check links before every update.' },
  ],
  bestPractices: [
    'Lead with real projects and your role in them.',
    'Keep it fast: optimised images, little JavaScript.',
    'Test with keyboard, screen reader and a small phone.',
  ],
  interview: [
    { level: 'beginner', question: 'What should a developer portfolio contain?', answer: 'A short introduction with your role, three to six real projects showing the problem, stack, your contribution and links to code and demos, your skills, a resume and working contact details.' },
    { level: 'beginner', question: 'Why build the portfolio with semantic HTML?', answer: 'Landmarks and a proper heading outline make it navigable for screen readers and keyboard users, help search engines understand the page, and show interviewers you know the fundamentals.' },
    { level: 'intermediate', question: 'How do you make the portfolio responsive?', answer: 'Start with a single-column mobile layout, add media queries or grid and flexbox for wider screens, use relative units and fluid images, and test from 320px upwards.' },
    { level: 'intermediate', question: 'How do you keep the portfolio fast?', answer: 'Serve compressed modern images with explicit dimensions, ship minimal JavaScript, avoid heavy frameworks for a static page, and verify with Lighthouse on a throttled mobile profile.' },
    { level: 'advanced', question: 'How do you deploy a static portfolio with a custom domain?', answer: 'Push it to a Git repository, publish through GitHub Pages, Netlify or Vercel, point a DNS record at the host, and enable HTTPS once the certificate is issued.' },
    { level: 'scenario', question: 'An interviewer opens your portfolio on a phone and the project cards overflow horizontally. How do you debug it?', answer: 'Reproduce it in device mode, find the element wider than the viewport, typically a fixed width, long URL or unscaled image, then fix it with max-width, wrapping and flexible layout before retesting.' },
    { level: 'production', question: 'How do you present a team project honestly in your portfolio?', answer: 'State the team size, name the modules or features you personally built, and link to your commits or pull requests, rather than implying you built the whole system alone.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Build the portfolio with at least three projects and a resume link.', expected: 'Semantic, responsive page.' },
    { level: 'intermediate', title: 'Audit', task: 'Run axe and Lighthouse and fix every issue found.', expected: 'Zero axe violations.' },
    { level: 'advanced', title: 'Deploy', task: 'Publish on a static host with HTTPS and a custom domain or subdomain.', expected: 'Live URL in your README.' },
  ],
  quiz: [
    { question: 'Which element should hold the page\'s main content?', options: ['div id main', 'main', 'section'], answer: 1, explanation: 'One main landmark per page.' },
    { question: 'Why escape project titles before inserting them as HTML?', options: ['Speed', 'To prevent markup injection', 'SEO'], answer: 1, explanation: 'Data must not become code.' },
    { question: 'What is a good first check before deploying?', options: ['Adding animations', 'An accessibility audit with axe', 'Minifying the README'], answer: 1, explanation: 'Fix violations before publishing.' },
  ],
  diagrams: [],
};
