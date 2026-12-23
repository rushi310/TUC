import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'postman',
  title: 'Postman',
  level: 'beginner',
  minutes: 12,
  summary: 'How to test and share APIs with Postman: organizing requests into collections, using environments and variables for different servers and tokens, writing pre-request and test scripts with the pm API, chaining requests by saving values, and running collections headlessly with Newman in CI.',

  definition: [
    'Postman is an API platform whose client lets developers send HTTP requests, group them into shareable collections, script assertions, and run those collections automatically; Newman is its open-source command-line collection runner.',
  ],
  why: [
    'Manual curl commands are hard to share and repeat; a collection captures the requests, variables and checks a team relies on, and Newman turns it into an automated regression suite.',
  ],
  internals: [
    'Collections group requests in folders and can carry their own variables, authorization and scripts. They export as JSON in the Collection v2.1 format.',
    'Variables resolve with {{name}} from narrowest to broadest scope: local, data (from a CSV or JSON data file), environment, collection, global. Environments such as local, staging and production switch baseUrl and credentials.',
    'Scripts run in a JavaScript sandbox: pre-request scripts prepare data and headers, and test scripts (the Scripts > Post-response tab in current versions) use pm.test, pm.expect (Chai), pm.response and pm.environment.set to assert and chain values.',
    'Running: the Collection Runner in the app, Newman (`npx newman run collection.json -e env.json`) with cli, json and junit reporters, or the Postman CLI. Exit code 1 on failure makes it fit CI.',
    'Secrets: keep tokens in environment variables marked secret, and never commit real credentials in exported environments.',
  ],
  syntax: [
    {
      title: 'Variables and tests',
      level: 'beginner',
      language: 'javascript',
      code: `// URL:   {{baseUrl}}/api/v1/students/{{studentId}}
// Header: Authorization: Bearer {{accessToken}}
pm.test('status is 200', () => pm.response.to.have.status(200))
pm.test('has an id', () => pm.expect(pm.response.json()).to.have.property('id'))
pm.environment.set('studentId', pm.response.json().id)`,
    },
  ],
  examples: [
    {
      title: 'A collection with variables',
      level: 'beginner',
      language: 'json',
      filename: 'tuc-api.postman_collection.json',
      code: `{
  "info": {
    "name": "TUC API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [{ "key": "apiVersion", "value": "v1" }],
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Login",
          "request": {
            "method": "POST",
            "url": "{{baseUrl}}/api/{{apiVersion}}/auth/login",
            "header": [{ "key": "Content-Type", "value": "application/json" }],
            "body": { "mode": "raw", "raw": "{\\"email\\":\\"{{email}}\\",\\"password\\":\\"{{password}}\\"}" }
          }
        }
      ]
    },
    {
      "name": "List my notes",
      "request": {
        "method": "GET",
        "url": "{{baseUrl}}/api/{{apiVersion}}/notes",
        "auth": { "type": "bearer", "bearer": [{ "key": "token", "value": "{{accessToken}}", "type": "string" }] }
      }
    }
  ]
}`,
      output: `Environment "local": baseUrl=http://localhost:3000, email=asha@example.com, password=(secret)
Resolved request: POST http://localhost:3000/api/v1/auth/login
Resolved request: GET http://localhost:3000/api/v1/notes with Authorization: Bearer {{accessToken}}`,
      steps: [
        'Import the file into Postman, create an environment named local with baseUrl, email and a secret password, and select it before sending.',
        'The output is illustrative: it shows how Postman resolves the collection variable apiVersion and the environment variables at send time.',
        'accessToken is still unresolved because nothing has set it yet; the next example sets it from the login response.',
      ],
    },
    {
      title: 'Test scripts and request chaining',
      level: 'intermediate',
      language: 'javascript',
      filename: 'login-tests.js',
      code: `// Scripts > Post-response on the Login request
pm.test('login returns 200', () => {
  pm.response.to.have.status(200);
});
pm.test('response has an access token and no password hash', () => {
  const body = pm.response.json();
  pm.expect(body).to.have.property('accessToken').that.is.a('string');
  pm.expect(body.user).to.not.have.property('passwordHash');
});
pm.test('responds within 500 ms', () => {
  pm.expect(pm.response.responseTime).to.be.below(500);
});
pm.environment.set('accessToken', pm.response.json().accessToken);

// Scripts > Post-response on "List my notes"
pm.test('notes are an array owned by the caller', () => {
  pm.response.to.have.status(200);
  const notes = pm.response.json();
  pm.expect(notes).to.be.an('array');
  notes.forEach((note) => pm.expect(note).to.include.keys('id', 'topicId', 'text'));
});

// Collection-level Scripts > Pre-request: add a correlation id to every request
pm.request.headers.upsert({ key: 'X-Request-Id', value: pm.variables.replaceIn('{{$guid}}') });`,
      output: `Login
  ✓ login returns 200
  ✓ response has an access token and no password hash
  ✓ responds within 500 ms
List my notes
  ✓ notes are an array owned by the caller`,
      steps: [
        'Paste the first block into the Login request\'s post-response script and the second into the notes request, then run the collection in order; the result shown is illustrative.',
        'pm.environment.set stores the token from the login response, so the notes request\'s {{accessToken}} resolves automatically: this is request chaining.',
        'The collection-level pre-request script runs before every request; {{$guid}} is a Postman dynamic variable that generates a new UUID each time.',
      ],
    },
    {
      title: 'Newman in GitHub Actions',
      level: 'advanced',
      language: 'yaml',
      filename: '.github/workflows/api-tests.yml',
      code: `name: API tests
on: [push, pull_request]
jobs:
  newman:
    runs-on: ubuntu-latest
    services:
      mongo:
        image: mongo:8
        ports: ['27017:27017']
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - run: npm ci
      - name: Start API
        run: npm start &
        env:
          MONGODB_URI: mongodb://localhost:27017/tuc_test
          JWT_SECRET: \${{ secrets.CI_JWT_SECRET }}
      - run: npx wait-on http://localhost:3000/api/v1/health
      - name: Run collection
        run: >
          npx newman run postman/tuc-api.postman_collection.json
          -e postman/ci.postman_environment.json
          --env-var "password=\${{ secrets.CI_TEST_PASSWORD }}"
          --reporters cli,junit --reporter-junit-export results/newman.xml
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: newman-results
          path: results/`,
      output: `newman

TUC API
→ Login
  POST http://localhost:3000/api/v1/auth/login [200 OK, 512B, 84ms]
  ✓  login returns 200
  ✓  response has an access token and no password hash
→ List my notes
  GET http://localhost:3000/api/v1/notes [200 OK, 2B, 12ms]
  ✓  notes are an array owned by the caller

assertions: 3 executed, 0 failed`,
      steps: [
        'Commit the collection and a CI environment without secrets, and store passwords and signing secrets as GitHub Actions secrets passed with --env-var.',
        'The workflow starts MongoDB as a service, starts the API, waits for its health endpoint, and runs Newman; a failed assertion exits with code 1 and fails the build. The console output is an abridged illustration.',
        'The JUnit report is uploaded even when tests fail, so results can be inspected; the Postman CLI (`postman collection run`) is an alternative runner.',
      ],
    },
  ],
  lineByLine: [
    { code: '`pm.environment.set(\'accessToken\', ...)`', note: 'Saves a value for later requests.' },
    { code: '`{{baseUrl}}/api/{{apiVersion}}/notes`', note: 'Resolves variables at send time.' },
    { code: '`npx newman run collection.json -e env.json`', note: 'Runs a collection headlessly.' },
  ],
  realWorld: [
    'TUC\'s /api/v1 endpoints can be explored with a collection whose login request stores the access token for the progress, notes and bookmarks requests that follow.',
  ],
  mistakes: [
    { mistake: 'Hard-coding URLs and tokens in requests.', fix: 'Use environment variables.' },
    { mistake: 'Committing environments with real secrets.', fix: 'Mark secrets and inject them in CI.' },
    { mistake: 'Collections with no test scripts.', fix: 'Assert status, body shape and timing.' },
  ],
  bestPractices: [
    'Use environments instead of hard-coded URLs.',
    'Assert status, shape and timing in tests.',
    'Run collections in CI with Newman.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a Postman collection and an environment?', answer: 'A collection groups requests, folders, scripts and collection variables; an environment is a set of variables such as baseUrl and credentials that can be switched to run the same collection against different servers.' },
    { level: 'beginner', question: 'How do you chain requests in Postman?', answer: 'A post-response script extracts a value, such as a token or created id, and saves it with pm.environment.set or pm.collectionVariables.set, and later requests reference it as {{name}}.' },
    { level: 'intermediate', question: 'What can Postman test scripts check?', answer: 'Status codes, headers, body shape and values with pm.expect assertions, response time, and the absence of sensitive fields, among other things.' },
    { level: 'intermediate', question: 'What is Newman and why use it?', answer: 'Newman is Postman\'s command-line collection runner; it runs collections headlessly with environments and reporters and returns a non-zero exit code on failures, which makes it suitable for CI pipelines.' },
    { level: 'advanced', question: 'How should secrets be handled in Postman collections?', answer: 'Keep them in environment variables marked secret, never in requests or exported files, and inject them in CI through the pipeline\'s secret store with --env-var.' },
    { level: 'scenario', question: 'Your Newman run passes locally but fails in CI with connection refused. What do you check?', answer: 'Whether the API had started before Newman ran, the baseUrl in the CI environment, ports and service containers such as the database, and add a health-check wait step.' },
    { level: 'production', question: 'When are Postman tests not enough for an API?', answer: 'They are black-box checks against a running server; you still need unit tests for logic, integration tests with Supertest or MockMvc, contract tests and load tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Collection', task: 'Build a collection with environments for local and staging.', expected: 'No hard-coded URLs.' },
    { level: 'intermediate', title: 'Chain', task: 'Save the login token and use it in later requests with tests.', expected: 'All tests pass.' },
    { level: 'advanced', title: 'CI', task: 'Run the collection with Newman in a CI workflow with secrets.', expected: 'Failures fail the build.' },
  ],
  quiz: [
    { question: 'How are variables referenced in requests?', options: ['${name}', '{{name}}', '%name%'], answer: 1, explanation: 'Postman resolves double-brace variables.' },
    { question: 'Which object exposes assertions in scripts?', options: ['postman', 'pm', 'tests'], answer: 1, explanation: 'The pm API provides pm.test and pm.expect.' },
    { question: 'What runs collections from the command line?', options: ['npm test', 'Newman', 'Swagger UI'], answer: 1, explanation: 'Newman is the CLI collection runner.' },
  ],
  diagrams: [],
};
