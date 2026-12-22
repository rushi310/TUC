import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'production-deployment',
  title: 'Production Deployment',
  level: 'advanced',
  minutes: 25,
  summary: 'From the build to the running application: ng build, budgets, static hosting or a Node server, caching headers, and safe releases.',

  definition: [
    'Deployment means building the application, transferring the files to a server and making them available to users.',
    'There are two ways: static files on any web server or CDN, or a Node server for server-side rendering.',
  ],
  why: [
    'An application that works on your computer can fail in production: wrong paths, outdated caches, missing fallbacks for deep links or missing environment settings.',
  ],
  internals: [
    '`ng build` creates the optimised version in `dist/<project>/browser`. File names contain a hash of the content.',
    'Files with a hash may be cached forever, `index.html` never without a check.',
    'For a pure browser application, the server must deliver `index.html` for all unknown paths, otherwise reloading `/orders/7` leads to a 404.',
    'With SSR, there is additionally `dist/<project>/server/server.mjs`, which Node runs. It needs the permitted host names (`NG_ALLOWED_HOSTS`).',
    'Build once and take the same result through all environments. Read settings at run time, for example from `/config.json`.',
    'Never deliver source maps publicly. Upload them to the monitoring service.',
    'After the deployment: a short check of the most important pages, and a way back.',
  ],
  syntax: [
    {
      title: 'Commands',
      level: 'beginner',
      language: 'bash',
      code: `npx ng build                                          # production is the default
npx ng build --base-href /shop/                       # if the application is in a subfolder
npx ng build --stats-json                             # data for the analysis of the bundle
ls dist/my-app/browser                                # index.html, main-HASH.js, styles-HASH.css, chunks
NG_ALLOWED_HOSTS=shop.example PORT=4000 node dist/my-app/server/server.mjs     # only with SSR`,
    },
  ],
  examples: [
    {
      title: 'Budgets and settings',
      level: 'beginner',
      language: 'json',
      filename: 'angular.json (production)',
      code: `{
  "budgets": [
    { "type": "initial", "maximumWarning": "350kB", "maximumError": "400kB" },
    { "type": "anyComponentStyle", "maximumWarning": "6kB", "maximumError": "10kB" }
  ],
  "outputHashing": "all",
  "sourceMap": { "scripts": true, "styles": false, "hidden": true, "vendor": false },
  "subresourceIntegrity": true
}`,
      output: `[ERROR] bundle initial exceeded maximum budget. Budget 400.00 kB was not met by 35.20 kB with a total of 435.20 kB.`,
      steps: [
        'The output shows a build that exceeds the limit. It ends with an error, and nothing is deployed.',
        '`hidden: true` creates source maps without a reference in the files. Upload them to the monitoring and then delete them.',
        '`outputHashing: all` changes the name as soon as the content changes.',
      ],
    },
    {
      title: 'Web server for a browser application',
      level: 'intermediate',
      language: 'bash',
      filename: 'nginx.conf',
      code: `server {
  listen 80;
  server_name shop.example;
  root /usr/share/nginx/html;

  # Files with a hash in the name never change
  location ~* "-[A-Z0-9]{8}\\.(js|css|woff2)$" {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;                         # no index.html for missing chunks
  }

  # Settings per environment, never cached
  location = /config.json { add_header Cache-Control "no-store"; }

  # Everything else: the file, otherwise the application
  location / {
    add_header Cache-Control "no-cache";
    add_header X-Content-Type-Options "nosniff";
    try_files $uri $uri/ /index.html;
  }

  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml;
}`,
      output: `GET /orders/7                 200, index.html, Cache-Control: no-cache
GET /main-5XQ2A7BC.js         200, Cache-Control: public, max-age=31536000, immutable
GET /chunk-OLDHASH1.js        404`,
      steps: [
        '`try_files ... /index.html` makes deep links and reloading work.',
        '`no-cache` does not mean "do not store" but "ask before use". New versions therefore arrive immediately.',
        'Missing chunks must result in 404. If `index.html` were delivered instead, the browser would report a confusing MIME type error.',
        'In nginx, `add_header` in a `location` replaces the headers of the surrounding level. Security headers must therefore be repeated or included as a file.',
      ],
    },
    {
      title: 'A container for SSR and a safe release',
      level: 'advanced',
      language: 'bash',
      filename: 'Dockerfile',
      code: `# --- Dockerfile: building and running separately
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY --from=build /app/dist/my-app ./dist
COPY --from=build /app/package.json /app/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://localhost:4000/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/server/server.mjs"]

# --- release.sh: check the new version, then switch over
set -euo pipefail
VERSION=$(git rev-parse --short HEAD)
docker build -t "registry.example/shop:$VERSION" .
docker push "registry.example/shop:$VERSION"
deploy --image "registry.example/shop:$VERSION" --traffic 0          # "deploy" stands for the command of your platform
for path in / /products/7 /login; do
  curl --fail --silent --show-error --max-time 10 "https://$VERSION.preview.shop.example$path" > /dev/null
done
deploy --traffic 10 && sleep 600 && deploy --check-errors && deploy --traffic 100`,
      output: `Image about 200 MB, runs as the user "node"
Preview: all three pages answer with 200
10 % of the users for ten minutes, error rate unchanged, then 100 %`,
      steps: [
        'The two-stage build leaves the tools and the source code out of the final image.',
        '`USER node` prevents the process from running with root rights.',
        '`/healthz` must be answered by Express before the Angular handler. It does not need an allowed host name of the application.',
        'Set `NG_ALLOWED_HOSTS` in the platform, separately for each environment, without `*`.',
        'With a gradual release, an error affects only a few users. The old version stays ready for going back.',
      ],
    },
  ],
  lineByLine: [
    { code: 'outputHashing: all', note: 'Content in the name, so long caching is possible.' },
    { code: 'try_files ... /index.html', note: 'Fallback for deep links.' },
    { code: 'Cache-Control: no-cache', note: 'Ask before each use.' },
    { code: 'USER node', note: 'Process without root rights.' },
  ],
  realWorld: [
    'Static hosting on a CDN for internal applications.',
    'SSR in containers for shops.',
    'Preview environments for every pull request.',
  ],
  mistakes: [
    { mistake: 'Caching `index.html` for a long time.', fix: 'Users remain on the old version, and chunks are missing. Use `no-cache`.' },
    { mistake: 'Deleting old files immediately with a deployment.', fix: 'Open pages cannot load chunks any more. Keep them for a few days.' },
    { mistake: 'Building separately for each environment.', fix: 'What has been tested is not what is delivered. Read settings at run time.' },
    { mistake: 'Publishing source maps.', fix: 'Your source code is readable. Use `hidden` and upload them.' },
  ],
  bestPractices: [
    'Automate everything, including going back.',
    'Set budgets and let the build fail.',
    'Set security headers and HTTPS.',
    'Release gradually and watch the error rate.',
    'Include the version in monitoring and in the application.',
  ],
  interview: [
    { level: 'beginner', question: 'What does ng build create?', answer: 'The optimised version of the application in the `dist` folder: `index.html`, JavaScript and CSS files with a hash in the name, and the assets. The code is minified, unused parts are removed, and templates are translated. These files can be put on a web server.' },
    { level: 'beginner', question: 'Why does reloading a subpage result in a 404, although navigating works?', answer: 'When navigating, the router changes the address without asking the server. When reloading, the browser requests `/orders/7` from the server, where there is no such file. The server must be configured to deliver `index.html` for unknown paths, so that the Angular router takes over.' },
    { level: 'intermediate', question: 'Which caching headers do you set for an Angular application?', answer: 'Files with a hash get `public, max-age=31536000, immutable`, as their content never changes under this name. `index.html` gets `no-cache`, so that the browser always asks whether there is a new version. Settings such as `config.json` are not cached.' },
    { level: 'intermediate', question: 'When do you choose static hosting, and when a Node server?', answer: 'Static is simpler, cheaper, and scales by itself through a CDN. It is sufficient for browser applications and prerendered pages. A Node server is necessary if pages are rendered per request, for example with current or personal content. It must be operated, monitored and secured. Many applications combine both: prerendered and static from the CDN, and only a few routes from the server.' },
    { level: 'advanced', question: 'How do you organise settings for different environments without building several times?', answer: 'The build result is the same everywhere. The differences come at run time: the server delivers a `config.json` that the application loads with `provideAppInitializer` before the start, or with SSR passes values through the transferred state. This way, exactly the tested files reach production. Only public values belong in it, such as addresses and feature switches. Secrets stay on the server in environment variables or a secret store. The file is not cached and checked with a schema when loaded, so that a missing value is noticed immediately.' },
    { level: 'scenario', question: 'After the deployment, half of the users still see the old version. How do you look for the cause?', answer: 'Check the headers of `index.html` with `curl -I`, directly at the server and through the CDN. Typical causes: a long `max-age`, the CDN ignores the headers or was not cleared, a service worker delivers the old version, or several servers have different versions. Correct the headers, clear the CDN for `index.html` and wait for the service worker update or trigger it. For users with a tab that is open for days, compare the version at regular intervals and offer reloading. Add the check of the headers to the deployment, so that it does not happen again.' },
    { level: 'production', question: 'The release on Friday evening causes errors at checkout. Describe your procedure and what you change afterwards.', answer: 'First restore: go back to the previous version immediately instead of searching for the error live. This must be possible with one command, and database changes must be compatible with both versions. Inform support and those responsible, and check whether orders were lost. Then analyse it calmly with monitoring, source maps and logs, reproduce it and write a test. Afterwards a review without blame: why did no test notice it, why was it visible to all users at once? Measures: gradual release with an automatic stop on a rising error rate, a check of the purchase in the preview, feature flags for risky parts, and releases at times when the team is available.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Static hosting', task: 'Deliver your application with nginx in a container, with the right headers and the fallback.', expected: '`curl` proves four cases: page, deep link, file with a hash, missing chunk.' },
    { level: 'intermediate', title: 'Settings at run time', task: 'Load the API address from `config.json`, and run the same image in two environments.', expected: 'No new build is necessary.' },
    { level: 'advanced', title: 'Pipeline', task: 'Write a pipeline with build, tests, budgets, preview, gradual release and going back.', expected: 'A deliberately built-in error is stopped before all users see it.' },
  ],
  quiz: [
    { question: 'Which header belongs to main-5XQ2A7BC.js?', options: ['no-store', 'public, max-age=31536000, immutable', 'no-cache', 'private'], answer: 1, explanation: 'The content never changes under this name.' },
    { question: 'What must a server do for unknown paths in a browser application?', options: ['Return 500', 'Redirect to the start page', 'Deliver index.html', 'Nothing'], answer: 2, explanation: 'Then the router displays the right page.' },
    { question: 'Where do source maps belong?', options: ['On the public server', 'In localStorage', 'In index.html', 'In the monitoring service'], answer: 3, explanation: 'Otherwise the source code is readable for everyone.' },
  ],
  diagrams: [],
};
