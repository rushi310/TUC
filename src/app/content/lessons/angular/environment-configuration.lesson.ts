import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'environment-configuration',
  title: 'Environment Configuration',
  level: 'intermediate',
  minutes: 20,
  summary: 'Different settings for development, test and production: environment files, replacement when building, and configuration at run time.',

  definition: [
    'An environment is a place where the application runs, such as development, test or production. Each needs its own addresses and settings.',
    'There are two ways: the values are fixed when building (environment files), or they are loaded at the start (run-time configuration).',
  ],
  why: [
    'The same program should work against the test server and the real one, without changing code by hand.',
    'With run-time configuration, the tested build is delivered unchanged. This is safer than building again for each environment.',
  ],
  internals: [
    '`ng generate environments` creates the files and the entry `fileReplacements` in `angular.json`.',
    'When building with `--configuration development`, the tool replaces `environment.ts` by `environment.development.ts`.',
    'The values are contained as text in the JavaScript files. Everyone can read them. Passwords and secret keys do not belong there.',
    'A run-time configuration is loaded from a JSON file or inserted into `index.html` by the server, before Angular starts.',
    'An `InjectionToken` makes the values available to services in a typed way, and replaceable in tests.',
    '`isDevMode()` states whether the application runs in development mode. It is not suitable for distinguishing environments.',
  ],
  syntax: [
    {
      title: 'Both ways',
      level: 'beginner',
      language: 'typescript',
      code: `import { InjectionToken, inject, Service } from '@angular/core';

// environments/environment.ts (production) and environment.development.ts have the same shape
export const environment = { apiUrl: 'https://api.example.com', features: { newSearch: false } };

// Independent of the source: services only know the token
export interface AppConfig { readonly apiUrl: string; readonly features: { readonly newSearch: boolean } }
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

@Service()
export class Api { private readonly baseUrl = inject(APP_CONFIG).apiUrl; url(path: string): string { return this.baseUrl + path; } }`,
    },
  ],
  examples: [
    {
      title: 'Replacement of files when building',
      level: 'beginner',
      language: 'jsonc',
      filename: 'angular.json',
      code: `// Excerpt from angular.json, below "build"
{
  "configurations": {
    "production": {
      "outputHashing": "all"
    },
    "development": {
      "optimization": false,
      "sourceMap": true,
      "fileReplacements": [
        {
          "replace": "src/environments/environment.ts",
          "with": "src/environments/environment.development.ts"
        }
      ]
    }
  },
  "defaultConfiguration": "production"
}`,
      output: `ng build                                 uses src/environments/environment.ts
ng build --configuration development     uses src/environments/environment.development.ts`,
      steps: [
        'In the code, always `environment.ts` is imported. Which file is really used is decided by the build.',
        'Both files must have the same structure. A common type ensures this.',
        'For a further environment, such as "staging", add another configuration with its own replacement.',
        'The result of the build is fixed to one environment.',
      ],
    },
    {
      title: 'Configuration through a token',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, Service, inject } from '@angular/core';

export interface AppConfig { readonly name: string; readonly apiUrl: string; readonly newSearch: boolean; }
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

/** Checks unknown data and stops with a clear message. */
export function parseConfig(data: unknown): AppConfig {
  const c = data as Partial<AppConfig> | null;
  if (typeof c?.apiUrl !== 'string' || !/^(https:\\/\\/|\\/)/.test(c.apiUrl)) throw new Error('config: apiUrl must be a path or start with https://');
  return { name: c.name ?? 'unknown', apiUrl: c.apiUrl.replace(/\\/$/, ''), newSearch: c.newSearch === true };
}

@Service()
export class Api {
  private readonly config = inject(APP_CONFIG);
  url(path: string): string { return this.config.apiUrl + path; }
}

@Component({
  selector: 'app-root',
  template: \`<p>{{ config.name }}: {{ api.url('/courses') }}</p> @if (config.newSearch) { <p>New search</p> }\`,
})
export class App {
  protected readonly config = inject(APP_CONFIG);
  protected readonly api = inject(Api);
}

// In main.ts:
//   const data = await (await fetch('/config.json', { cache: 'no-store' })).json();
//   bootstrapApplication(App, { providers: [{ provide: APP_CONFIG, useValue: parseConfig(data) }] });
const loaded: unknown = JSON.parse('{ "name": "staging", "apiUrl": "https://api.staging.example.com/", "newSearch": true }');

try { parseConfig({ apiUrl: 'http://insecure.example.com' }); } catch (error) { console.log((error as Error).message); }

export const appConfig: ApplicationConfig = { providers: [{ provide: APP_CONFIG, useValue: parseConfig(loaded) }] };`,
      output: `console: config: apiUrl must be a path or start with https://
staging: https://api.staging.example.com/courses
New search`,
      runnable: true,
      steps: [
        'Services know only the token and not where the values come from.',
        'The file is loaded before the start, so all services find the finished configuration.',
        'The check stops the start with a clear message, instead of sending requests to `undefined/courses` later.',
        'Missing optional values get a safe default: a new function is switched off.',
      ],
    },
    {
      title: 'One build for all environments',
      level: 'advanced',
      language: 'typescript',
      filename: 'main.ts',
      code: `// Loads the configuration with a time limit and shows a message if this fails.
// --- app/config.ts
import { InjectionToken } from '@angular/core';

export interface AppConfig { readonly apiUrl: string; readonly release: string; }
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

export async function loadConfig(url = '/config.json'): Promise<AppConfig> {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(\`\${url} answered \${response.status}\`);
  const data: unknown = await response.json();
  if (typeof data !== 'object' || data === null || !('apiUrl' in data) || typeof data.apiUrl !== 'string') {
    throw new Error(\`\${url} contains no apiUrl\`);
  }
  return { apiUrl: data.apiUrl, release: 'release' in data ? String(data.release) : 'unknown' };
}
// --- app/app.ts
import { Component, inject } from '@angular/core';
import { APP_CONFIG } from './config';

@Component({ selector: 'app-root', template: \`<p>API: {{ config.apiUrl }}</p>\` })
export class App { protected readonly config = inject(APP_CONFIG); }
// --- main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { APP_CONFIG, loadConfig } from './app/config';

try {
  const config = await loadConfig();
  await bootstrapApplication(App, { providers: [{ provide: APP_CONFIG, useValue: config }] });
} catch (error) {
  console.error(error);
  document.body.textContent = 'The application could not be started. Please try again later.';
}`,
      output: `With /config.json = { "apiUrl": "https://api.example.com" }:
  API: https://api.example.com

If the file is missing:
  The application could not be started. Please try again later.`,
      steps: [
        'The same build runs everywhere. Only `config.json` is exchanged during deployment, for example mounted into the container.',
        '`cache: "no-store"` prevents an old configuration from being used.',
        'The disadvantage is an additional request before the start. The server can avoid it by inserting the values into `index.html` as JSON.',
        'With prerendering, the values are fixed at build time. Pages that depend on them must be rendered on the server or in the browser.',
      ],
    },
  ],
  lineByLine: [
    { code: 'fileReplacements', note: 'Exchanges files when building.' },
    { code: 'new InjectionToken<AppConfig>(\'APP_CONFIG\')', note: 'Typed access for all services.' },
    { code: 'cache: \'no-store\'', note: 'Always loads the current configuration.' },
    { code: '{ provide: APP_CONFIG, useValue: config }', note: 'Provides the loaded values before the start.' },
  ],
  realWorld: [
    'Docker images are built once and receive their configuration per environment.',
    'Feature switches allow functions to be activated without a new deployment.',
    'Software that customers install themselves needs run-time configuration.',
  ],
  mistakes: [
    { mistake: 'API keys with rights in environment files.', fix: 'They are public in the bundle. Let your own server make the request.' },
    { mistake: 'Conditions such as `if (location.hostname === "...")` in the code.', fix: 'Use a configuration.' },
    { mistake: 'Different structure of the environment files.', fix: 'Errors appear only in production. Use a common type.' },
    { mistake: 'Testing one build and delivering another.', fix: 'Build once and configure at run time.' },
  ],
  bestPractices: [
    'Access configuration only through a token.',
    'Check values at the start and stop with a clear message.',
    'Safe defaults: new functions off.',
    'Display version and environment for support, for example in the footer.',
    'Keep secrets only on the server.',
  ],
  interview: [
    { level: 'beginner', question: 'What are environment files used for in Angular?', answer: 'For values that depend on the environment, such as the address of the API. The code always imports `environment.ts`. When building with a certain configuration, the tool replaces this file by another through `fileReplacements`, for example `environment.development.ts`.' },
    { level: 'beginner', question: 'May an API key be placed in environment.ts?', answer: 'Only if it is intended to be public, such as a key for a map service that is limited to your domain. Everything in the frontend can be read by every visitor. Secret keys belong on the server, which makes the request on behalf of the application.' },
    { level: 'intermediate', question: 'What is the difference between build-time and run-time configuration?', answer: 'At build time, the values are fixed in the files, and each environment needs its own build. At run time, the application loads the values at the start, so the same build runs everywhere. Run time is more flexible and guarantees that exactly what was tested is delivered, but needs an additional loading step and error handling.' },
    { level: 'intermediate', question: 'How do you make the configuration available to services, and why not simply import it?', answer: 'Through an `InjectionToken` with a type. In tests, you can then provide other values, the source can change without touching services, and different parts can receive different values. A direct import couples each file to the environment file, and the value is fixed at import time, before a run-time configuration could be loaded.' },
    { level: 'advanced', question: 'How does run-time configuration work with server-side rendering?', answer: 'On the server, the values come from environment variables of the process and are provided in the server configuration for the token. The browser needs the same values for hydration. They can be passed on with `TransferState`, with only values that may be public. For prerendered pages, the values are fixed at build time, so environment-specific content must be loaded later in the browser or rendered per request. Never pass on the complete `process.env`, but only explicitly selected fields.' },
    { level: 'scenario', question: 'After a deployment, the production application sends requests to the test server. How do you react, and how do you prevent it?', answer: 'Immediately: roll back to the last version, and check whether personal data reached the test system. Cause: presumably the wrong build configuration was used. Prevention: build once and load the configuration at run time, with a check at the start whether the environment matches the domain. After each deployment, an automatic test calls the page and compares the displayed environment and API address. The Content Security Policy with `connect-src` limits which servers the page may contact, so that such an error is blocked.' },
    { level: 'production', question: 'A secret key was found in a published bundle. What do you do, in the right order?', answer: 'First revoke the key at the provider and create a new one, since it must be regarded as known. Deleting it from the code is not enough, because it remains in caches, archives and the Git history. Then examine its use in the logs of the provider for damage, and inform those responsible. Afterwards change the architecture: the request goes through your own server, which keeps the key in a secret store and checks permission and number of requests. Automatic scans of repository and build output prevent a repetition. Document the incident.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Two environments', task: 'Set up development and production with different addresses and a common type.', expected: 'A missing field leads to a compile error.' },
    { level: 'intermediate', title: 'Run-time configuration', task: 'Load `config.json` before the start, with a check, time limit and message.', expected: 'The same build works with two different files.' },
    { level: 'advanced', title: 'Feature switch', task: 'Build a switch that shows a new page for a part of the users, through `canMatch`.', expected: 'With the switch off, the code of the new page is not loaded.' },
  ],
  quiz: [
    { question: 'Who can read the values in environment.ts after the build?', options: ['Only developers', 'Only the server', 'Everyone who opens the page', 'Nobody'], answer: 2, explanation: 'They are contained in the JavaScript files.' },
    { question: 'What is the advantage of run-time configuration?', options: ['One build for all environments', 'Faster start', 'Secret values', 'No server needed'], answer: 0, explanation: 'Exactly the tested build is delivered.' },
    { question: 'How do services best receive the configuration?', options: ['Through window', 'Through an InjectionToken', 'Through location.hostname', 'Through the DOM'], answer: 1, explanation: 'It is typed and can be replaced in tests.' },
  ],
  diagrams: [],
};
