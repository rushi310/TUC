import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'mongodb-atlas',
  title: 'MongoDB Atlas',
  level: 'beginner',
  minutes: 12,
  summary: 'MongoDB Atlas, the managed MongoDB cloud service: creating a free or paid cluster, database users and roles, the IP access list, connection strings using the `mongodb+srv` format, connecting from mongosh, Compass and Express, and keeping credentials out of source code.',

  definition: [
    'MongoDB Atlas is MongoDB\'s fully managed cloud database service that provisions replica-set clusters on AWS, Azure or Google Cloud and handles backups, monitoring, upgrades and scaling.',
  ],
  why: [
    'Running your own replica set means managing servers, upgrades and backups; Atlas lets a student or small team get a production-grade, secured cluster in minutes, but only if network access and users are configured correctly.',
  ],
  internals: [
    'Create an organisation, a project and a cluster; the free M0 tier is a shared three-node replica set suitable for learning, with storage and feature limits.',
    'Database users are separate from Atlas account users; give each application its own user with the least role it needs, such as `readWrite` on one database.',
    'Network access uses an IP access list; `0.0.0.0/0` allows the whole internet and should only be a short-lived development shortcut, never production.',
    'Connection strings look like `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/tuc?retryWrites=true&w=majority`; `+srv` means the driver discovers the replica set hosts through DNS.',
    'Special characters in passwords must be percent-encoded in the URI (`@` becomes `%40`).',
    'Keep the URI in an environment variable (`MONGODB_URI`) loaded from `.env` locally and from the platform\'s secret settings in production; never commit it.',
  ],
  syntax: [
    {
      title: 'Connecting to an Atlas cluster',
      level: 'beginner',
      language: 'text',
      code: `mongosh "mongodb+srv://cluster0.example.mongodb.net/tuc" --username app
MONGODB_URI=mongodb+srv://app:<password>@cluster0.example.mongodb.net/tuc?retryWrites=true&w=majority`,
    },
  ],
  examples: [
    {
      title: 'Connecting with mongosh and Compass',
      level: 'beginner',
      language: 'bash',
      filename: 'connect.sh',
      code: `# Copy the connection string from Atlas: Cluster -> Connect -> Shell
mongosh "mongodb+srv://cluster0.abcde.mongodb.net/tuc" --username tuc_app
# mongosh prompts for the password, then:
db.runCommand({ ping: 1 })
db.getName()`,
      output: `Enter password: ********
Current Mongosh Log ID: ...
Using MongoDB: 8.0.x
Atlas atlas-xxxxxx-shard-0 [primary] tuc> { ok: 1 }
tuc`,
      steps: [
        'Passing `--username` without the password makes mongosh prompt, so the password does not end up in shell history.',
        'The prompt shows `[primary]`, confirming the connection reached the writable member of the replica set.',
        'In Compass, paste the same `mongodb+srv` string into the New Connection dialog.',
      ],
    },
    {
      title: 'Parsing and masking a connection string',
      level: 'intermediate',
      language: 'javascript',
      filename: 'uri.js',
      code: `process.env.MONGODB_URI = 'mongodb+srv://tuc_app:S3cret%40pass@cluster0.abcde.mongodb.net/tuc?retryWrites=true&w=majority';

const uri = new URL(process.env.MONGODB_URI);
console.log('scheme:', uri.protocol);
console.log('user:', uri.username);
console.log('password (decoded length):', decodeURIComponent(uri.password).length);
console.log('host:', uri.hostname);
console.log('database:', uri.pathname.slice(1));
console.log('options:', Object.fromEntries(uri.searchParams));

const masked = new URL(uri);
masked.password = '****';
console.log('safe to log:', masked.toString());`,
      output: `scheme: mongodb+srv:
user: tuc_app
password (decoded length): 11
host: cluster0.abcde.mongodb.net
database: tuc
options: { retryWrites: 'true', w: 'majority' }
safe to log: mongodb+srv://tuc_app:****@cluster0.abcde.mongodb.net/tuc?retryWrites=true&w=majority`,
      runnable: true,
      steps: [
        'The password `S3cret@pass` is stored percent-encoded as `S3cret%40pass`, otherwise the `@` would end the credentials early.',
        'Logging the full URI leaks credentials into log files; mask the password before printing it.',
        '`retryWrites=true` and `w=majority` are the Atlas defaults that make writes retry once on failover and wait for a majority of members.',
      ],
    },
    {
      title: 'Connecting an Express app to Atlas with the official driver (requires npm install mongodb)',
      level: 'advanced',
      language: 'javascript',
      filename: 'db.js',
      code: `const { MongoClient, ServerApiVersion } = require('mongodb');

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is not set');

const client = new MongoClient(uri, {
  serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true },
  maxPoolSize: 20,
  serverSelectionTimeoutMS: 5000,
  appName: 'tuc-api',
});

async function connect() {
  await client.connect();
  await client.db('admin').command({ ping: 1 });
  console.log('connected to', client.db().databaseName);
  return client.db();
}

module.exports = { client, connect };`,
      output: `connected to tuc`,
      steps: [
        'The app fails fast with a clear message when the variable is missing, instead of trying to connect to `undefined`.',
        '`serverSelectionTimeoutMS: 5000` makes a wrong IP access list fail after 5 seconds instead of hanging for 30.',
        'The Stable API option pins behaviour to API version 1, so a cluster upgrade does not change command semantics for the app.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Allowing 0.0.0.0/0 in production', note: 'Exposes the cluster to the whole internet; list server IPs or use private networking.' },
    { code: 'Committing the connection string', note: 'Credentials leak through Git history; use environment variables and rotate leaked passwords.' },
    { code: 'Using the Atlas admin user in the app', note: 'Full access if the app is compromised; create a readWrite user.' },
  ],
  realWorld: [
    'TUC\'s backend reads `MONGODB_URI` from the environment; locally it points to a development Atlas cluster with a dedicated user, and production uses a separate cluster and credentials.',
  ],
  mistakes: [
    { mistake: 'Forgetting to percent-encode special characters in passwords.', fix: 'Encode them or choose a password without URI-reserved characters.' },
    { mistake: 'Expecting the free tier to behave like a dedicated cluster.', fix: 'M0 has storage and throughput limits; use it for learning.' },
  ],
  bestPractices: [
    'One database user per application and environment, least privilege.',
    'Restrict the IP access list to your servers.',
    'Keep connection strings in environment variables, never in Git.',
  ],
  interview: [
    { level: 'beginner', question: 'What is MongoDB Atlas?', answer: 'It is MongoDB\'s managed cloud service that creates and operates replica sets and sharded clusters on AWS, Azure or Google Cloud, including backups, monitoring, scaling and upgrades.' },
    { level: 'beginner', question: 'What does the `+srv` in a connection string mean?', answer: 'The driver looks up DNS SRV and TXT records for the hostname to discover all replica set members and default options, so the string does not list every host.' },
    { level: 'intermediate', question: 'How do you secure network access to an Atlas cluster?', answer: 'Add only the application servers\' IP addresses to the access list or use VPC peering or private endpoints, and avoid `0.0.0.0/0` outside short local experiments.' },
    { level: 'intermediate', question: 'How should database users be set up for an application?', answer: 'Create a dedicated user per application and environment with the minimum role such as readWrite on its own database, and store its password in the deployment\'s secret settings.' },
    { level: 'advanced', question: 'Why must the password in a MongoDB URI be percent-encoded?', answer: 'Characters such as `@`, `:` and `/` have meaning in URI syntax, so an unencoded `@` in the password would be read as the end of the credentials and break parsing.' },
    { level: 'scenario', question: 'Your deployed API times out connecting to Atlas but works locally. What do you check?', answer: 'Whether the server\'s outbound IP is on the Atlas access list, the URI and credentials in the production environment, DNS resolution of the SRV record and any firewall blocking port 27017.' },
    { level: 'production', question: 'A teammate pushed the Atlas URI with password to a public repository. What do you do?', answer: 'Immediately rotate the database user\'s password or delete the user, check Atlas access logs, update the secret in all environments, and remove the value from history while assuming it was already copied.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Cluster', task: 'Create a free cluster with a dedicated readWrite user.', expected: 'Screenshot of users and access list.' },
    { level: 'intermediate', title: 'Connect', task: 'Connect via mongosh, Compass and an Express app using .env.', expected: 'Ping succeeds in all three.' },
    { level: 'advanced', title: 'Harden', task: 'Replace 0.0.0.0/0 with specific addresses.', expected: 'Access list documented.' },
  ],
  quiz: [
    { question: 'What does `mongodb+srv://` do?', options: ['Enables TLS only', 'Discovers hosts through DNS SRV records', 'Uses a different port'], answer: 1, explanation: 'SRV records list the cluster members.' },
    { question: 'Where should the connection string live?', options: ['In the Angular environment file', 'In an environment variable on the server', 'In package.json'], answer: 1, explanation: 'Secrets belong in server-side environment configuration.' },
    { question: 'What role should the application\'s database user have?', options: ['atlasAdmin', 'readWrite on its database', 'root'], answer: 1, explanation: 'Least privilege limits damage.' },
  ],
  diagrams: [],
};
