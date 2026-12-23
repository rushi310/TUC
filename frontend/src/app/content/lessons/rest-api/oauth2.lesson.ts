import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'oauth2',
  title: 'OAuth2',
  level: 'advanced',
  minutes: 18,
  summary: 'How OAuth 2.0 delegates access without sharing passwords: the authorization code flow with PKCE for browser and mobile apps, the client credentials grant for service-to-service calls, and OpenID Connect ID tokens that tell the client who signed in, validated by signature, issuer, audience, expiry and nonce.',

  definition: [
    'OAuth 2.0 (RFC 6749) is an authorization framework in which a resource owner lets a client application obtain an access token from an authorization server, which a resource server then accepts. OpenID Connect adds an identity layer on top, with ID tokens describing the authenticated user.',
  ],
  why: [
    '"Sign in with Google", GitHub app access and machine-to-machine APIs all use it; misconfigured redirect URIs, missing PKCE or unchecked ID token claims are common and serious vulnerabilities.',
  ],
  internals: [
    'Roles: resource owner (the user), client (the app), authorization server (issues tokens) and resource server (the API).',
    'Authorization code + PKCE: the client creates a random code_verifier, sends its SHA-256 code_challenge to /authorize, receives a one-time code at the registered redirect URI, and exchanges code plus verifier at /token. PKCE (RFC 7636) stops a stolen code from being redeemed, and OAuth 2.1 drafts and RFC 9700 make it the default for all clients.',
    'The state parameter (or PKCE) protects against CSRF on the callback; redirect URIs must match exactly what was registered.',
    'Client credentials: a backend service authenticates with its own client id and secret (or a private key) and receives a token for itself; there is no user.',
    'The implicit and password grants are deprecated by current best practice.',
    'OIDC: request scope openid and receive an ID token (a JWT) containing sub, iss, aud, exp and nonce. Validate the signature with the provider\'s published JWKS keys, then the issuer, the audience, the expiry and the nonce. Access tokens are for APIs; ID tokens are for the client.',
  ],
  syntax: [
    {
      title: 'Authorization code flow with PKCE',
      level: 'beginner',
      language: 'text',
      code: `1. GET  /authorize?response_type=code&client_id=..&redirect_uri=..
          &scope=openid%20profile&state=..&code_challenge=..&code_challenge_method=S256
2. ← redirect_uri?code=..&state=..
3. POST /token  grant_type=authorization_code&code=..&code_verifier=..&redirect_uri=..
4. ← { access_token, id_token, refresh_token, expires_in }`,
    },
  ],
  examples: [
    {
      title: 'PKCE code challenge and authorize URL',
      level: 'beginner',
      language: 'javascript',
      filename: 'pkce.js',
      code: `const crypto = require('node:crypto');
const challengeFor = (verifier) => crypto.createHash('sha256').update(verifier).digest('base64url');

// Test vector from RFC 7636 Appendix B
const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const challenge = challengeFor(verifier);
console.log('challenge:', challenge);
console.log('matches RFC 7636:', challenge === 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
console.log('fresh verifier length:', crypto.randomBytes(32).toString('base64url').length);

const url = new URL('https://auth.example.com/authorize');
url.search = new URLSearchParams({
  response_type: 'code',
  client_id: 'tuc-web',
  redirect_uri: 'https://tuc.example.com/callback',
  scope: 'openid profile email',
  state: 'xyz123',
  code_challenge: challenge,
  code_challenge_method: 'S256',
}).toString();
console.log(url.origin + url.pathname);
for (const part of url.search.slice(1).split('&')) console.log(part);`,
      output: `challenge: E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
matches RFC 7636: true
fresh verifier length: 43
https://auth.example.com/authorize
response_type=code
client_id=tuc-web
redirect_uri=https%3A%2F%2Ftuc.example.com%2Fcallback
scope=openid+profile+email
state=xyz123
code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
code_challenge_method=S256`,
      runnable: true,
      steps: [
        'Run with `node pkce.js`; the fixed verifier is the RFC\'s test vector so the output is reproducible.',
        'In a real client both the verifier and state are fresh random values per login, kept in session storage until the callback.',
        'Only the challenge travels in the browser URL; the verifier is sent later, directly to the token endpoint.',
      ],
    },
    {
      title: 'Authorization code exchange with PKCE',
      level: 'intermediate',
      language: 'javascript',
      filename: 'auth-code-flow.js',
      code: `const express = require('express');
const crypto = require('node:crypto');
const app = express();
app.use(express.urlencoded({ extended: false }));
const clients = new Map([['tuc-web', { redirectUris: ['https://tuc.example.com/callback'] }]]);
const codes = new Map();
const s256 = (v) => crypto.createHash('sha256').update(v).digest('base64url');

app.get('/authorize', (req, res) => {
  const { client_id, redirect_uri, code_challenge, code_challenge_method, state } = req.query;
  const client = clients.get(client_id);
  if (!client || !client.redirectUris.includes(redirect_uri)) return res.status(400).json({ error: 'invalid_request' });
  if (code_challenge_method !== 'S256' || !code_challenge) {
    return res.status(400).json({ error: 'invalid_request', error_description: 'PKCE S256 required' });
  }
  // A real server authenticates the user and asks for consent here.
  const code = crypto.randomBytes(16).toString('base64url');
  codes.set(code, { client_id, redirect_uri, code_challenge, userId: 'u1', used: false });
  const target = new URL(redirect_uri);
  target.searchParams.set('code', code);
  target.searchParams.set('state', state);
  res.redirect(302, target.toString());
});

app.post('/token', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const { grant_type, code, redirect_uri, client_id, code_verifier } = req.body;
  const record = codes.get(code);
  if (grant_type !== 'authorization_code' || !record || record.used || record.client_id !== client_id || record.redirect_uri !== redirect_uri) {
    return res.status(400).json({ error: 'invalid_grant' });
  }
  if (s256(code_verifier ?? '') !== record.code_challenge) {
    return res.status(400).json({ error: 'invalid_grant', error_description: 'PKCE verification failed' });
  }
  record.used = true;
  res.json({ access_token: 'demo-access-token', token_type: 'Bearer', expires_in: 900 });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const verifier = crypto.randomBytes(32).toString('base64url');
  const redirect = 'https://tuc.example.com/callback';
  const authorize = (params) => {
    const query = new URLSearchParams({ client_id: 'tuc-web', redirect_uri: redirect, state: 'af0ifjsldkj', code_challenge: s256(verifier), code_challenge_method: 'S256', ...params });
    return fetch(\`\${base}/authorize?\${query}\`, { redirect: 'manual' });
  };
  const token = (params) => fetch(\`\${base}/token\`, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: 'tuc-web', redirect_uri: redirect, ...params }),
  });

  let res = await authorize({ code_challenge_method: 'plain' });
  console.log('plain PKCE', res.status, await res.text());
  res = await authorize({ redirect_uri: 'https://evil.example/cb' });
  console.log('unregistered redirect', res.status, await res.text());
  res = await authorize({});
  await res.text();
  const location = new URL(res.headers.get('location'));
  const code = location.searchParams.get('code');
  console.log('authorize', res.status, location.origin + location.pathname, 'state', location.searchParams.get('state'), 'code present', Boolean(code));
  res = await token({ code, code_verifier: 'wrong-verifier' });
  console.log('wrong verifier', res.status, await res.text());
  res = await token({ code, code_verifier: verifier });
  console.log('correct verifier', res.status, await res.text());
  res = await token({ code, code_verifier: verifier });
  console.log('code replay', res.status, await res.text());
  server.close();
});`,
      output: `plain PKCE 400 {"error":"invalid_request","error_description":"PKCE S256 required"}
unregistered redirect 400 {"error":"invalid_request"}
authorize 302 https://tuc.example.com/callback state af0ifjsldkj code present true
wrong verifier 400 {"error":"invalid_grant","error_description":"PKCE verification failed"}
correct verifier 200 {"access_token":"demo-access-token","token_type":"Bearer","expires_in":900}
code replay 400 {"error":"invalid_grant"}`,
      runnable: true,
      steps: [
        'Run with `node auth-code-flow.js` after `npm install express`; one process plays the authorization server, and `redirect: \'manual\'` lets the script read the 302 instead of following it.',
        'The server refuses the plain method and unregistered redirect URIs, and binds each code to the client, the redirect URI and the challenge.',
        'A wrong verifier fails, the right one succeeds once, and replaying the code fails, so an intercepted code is worthless without the verifier. Production servers also expire codes within about a minute.',
      ],
    },
    {
      title: 'Validating an OpenID Connect ID token',
      level: 'advanced',
      language: 'javascript',
      filename: 'id-token.js',
      code: `const crypto = require('node:crypto');
const provider = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const attacker = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const decode = (part) => JSON.parse(Buffer.from(part, 'base64url').toString());

function signIdToken(claims, privateKey = provider.privateKey) {
  const head = b64({ alg: 'RS256', typ: 'JWT', kid: 'key-2026' });
  const body = b64(claims);
  const sig = crypto.sign('sha256', Buffer.from(\`\${head}.\${body}\`), privateKey).toString('base64url');
  return \`\${head}.\${body}.\${sig}\`;
}

const expected = { iss: 'https://auth.example.com', aud: 'tuc-web', nonce: 'n-0S6_WzA2Mj' };
function validateIdToken(token, now) {
  const [head, body, sig] = token.split('.');
  const header = decode(head);
  if (header.alg !== 'RS256') return \`rejected: alg \${header.alg} not allowed\`;
  if (!crypto.verify('sha256', Buffer.from(\`\${head}.\${body}\`), provider.publicKey, Buffer.from(sig, 'base64url'))) {
    return 'rejected: bad signature';
  }
  const c = decode(body);
  if (c.iss !== expected.iss) return \`rejected: issuer \${c.iss}\`;
  const audiences = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!audiences.includes(expected.aud)) return 'rejected: wrong audience';
  if (now >= c.exp) return 'rejected: expired';
  if (c.nonce !== expected.nonce) return 'rejected: nonce mismatch';
  return \`accepted: sub=\${c.sub} email=\${c.email}\`;
}

const now = 1767225600;
const claims = { iss: expected.iss, sub: '24400320', aud: 'tuc-web', email: 'asha@example.com', iat: now, exp: now + 3600, nonce: expected.nonce };
const cases = [
  ['valid', signIdToken(claims), now],
  ['signed by another key', signIdToken(claims, attacker.privateKey), now],
  ['wrong audience', signIdToken({ ...claims, aud: 'another-app' }), now],
  ['wrong issuer', signIdToken({ ...claims, iss: 'https://evil.example' }), now],
  ['expired', signIdToken(claims), now + 7200],
  ['replayed nonce', signIdToken({ ...claims, nonce: 'old-nonce' }), now],
  ['alg none', \`\${b64({ alg: 'none' })}.\${b64(claims)}.\`, now],
];
for (const [label, token, time] of cases) console.log(\`\${label}: \${validateIdToken(token, time)}\`);`,
      output: `valid: accepted: sub=24400320 email=asha@example.com
signed by another key: rejected: bad signature
wrong audience: rejected: wrong audience
wrong issuer: rejected: issuer https://evil.example
expired: rejected: expired
replayed nonce: rejected: nonce mismatch
alg none: rejected: alg none not allowed`,
      runnable: true,
      steps: [
        'Run with `node id-token.js`; it generates two RSA key pairs, so it takes a moment, and uses only Node\'s crypto module.',
        'Real providers publish their public keys as a JWKS document, and libraries such as jose or openid-client fetch and cache them by kid.',
        'Each check maps to a real attack: forged signatures, tokens minted for another app, a fake issuer, old tokens, replayed logins and the alg "none" downgrade.',
      ],
    },
  ],
  lineByLine: [
    { code: '`code_challenge_method: \'S256\'`', note: 'Sends the SHA-256 hash of the verifier, never the verifier itself.' },
    { code: '`redirect: \'manual\'`', note: 'Lets fetch return the 302 so the code can be read in a test.' },
    { code: '`audiences.includes(expected.aud)`', note: 'Rejects ID tokens issued for another client.' },
  ],
  realWorld: [
    'TUC uses its own email-and-password login for now; adding "Sign in with GitHub" later would use the authorization code flow with PKCE on the Express backend, which then issues TUC\'s own access and refresh tokens.',
  ],
  mistakes: [
    { mistake: 'Using the implicit flow for SPAs.', fix: 'Use authorization code with PKCE.' },
    { mistake: 'Allowing wildcard or prefix-matched redirect URIs.', fix: 'Register and compare exact redirect URIs.' },
    { mistake: 'Trusting an ID token after decoding it.', fix: 'Verify signature, issuer, audience, expiry and nonce first.' },
  ],
  bestPractices: [
    'Use authorization code with PKCE for user sign-in.',
    'Register exact redirect URIs.',
    'Validate ID tokens fully before trusting them.',
  ],
  interview: [
    { level: 'beginner', question: 'What problem does OAuth 2.0 solve?', answer: 'It lets a user grant an application limited, revocable access to their resources on another service through tokens, without ever giving the application their password.' },
    { level: 'beginner', question: 'Explain the authorization code flow with PKCE.', answer: 'The client sends a code challenge to /authorize, the user signs in and consents, the client receives a one-time code at its redirect URI, and exchanges code plus the original verifier at /token for tokens.' },
    { level: 'intermediate', question: 'What attack does PKCE prevent?', answer: 'Authorization code interception: a malicious app or log that captures the code cannot redeem it, because the token endpoint also requires the secret verifier that only the legitimate client holds.' },
    { level: 'intermediate', question: 'When is the client credentials grant used?', answer: 'For service-to-service calls with no user involved: a backend authenticates with its own credentials and receives an access token representing the service itself.' },
    { level: 'advanced', question: 'What is the difference between OAuth 2.0 and OpenID Connect?', answer: 'OAuth 2.0 grants access to APIs through access tokens; OpenID Connect builds on it to authenticate users, adding the openid scope, an ID token with identity claims and a userinfo endpoint.' },
    { level: 'scenario', question: 'A security review finds your login callback accepts any redirect_uri starting with your domain. Why is that dangerous?', answer: 'An attacker can register a path or subdomain they control, such as an open redirect, receive authorization codes there and log in as victims; redirect URIs must match exactly.' },
    { level: 'production', question: 'Which claims must a client check in an ID token?', answer: 'The signature against the provider\'s JWKS, iss equal to the expected issuer, aud containing the client id, exp in the future, and nonce equal to the value the client sent in the request.' },
  ],
  assignments: [
    { level: 'beginner', title: 'PKCE', task: 'Generate a verifier and challenge, and check them against the RFC 7636 test vector.', expected: 'Challenge matches.' },
    { level: 'intermediate', title: 'Flow', task: 'Build a minimal authorization server that enforces PKCE and exact redirect URIs.', expected: 'Replays and wrong verifiers fail.' },
    { level: 'advanced', title: 'OIDC', task: 'Validate ID tokens for signature, issuer, audience, expiry and nonce.', expected: 'Every attack case is rejected.' },
  ],
  quiz: [
    { question: 'Which flow suits a single-page app?', options: ['Implicit', 'Password', 'Authorization code with PKCE'], answer: 2, explanation: 'Current best practice deprecates implicit and password grants.' },
    { question: 'What does the client send to /token in PKCE?', options: ['The challenge', 'The verifier', 'The user\'s password'], answer: 1, explanation: 'The server hashes the verifier and compares it with the challenge.' },
    { question: 'Which token tells the client who signed in?', options: ['Access token', 'Refresh token', 'ID token'], answer: 2, explanation: 'OpenID Connect ID tokens carry identity claims.' },
  ],
  diagrams: [],
};
