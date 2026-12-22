import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'jwt',
  title: 'JSON Web Tokens (JWT)',
  level: 'intermediate',
  minutes: 18,
  summary: 'Understanding and using JSON Web Tokens in Express APIs: the header, payload and signature parts, HS256 versus RS256, standard claims (sub, exp, iat, iss, aud, nbf), verifying signatures and claims safely, rejecting the "none" algorithm, short lifetimes, key rotation with kid, and what must never go into a token.',

  definition: [
    'A JSON Web Token is a compact, URL-safe string of three base64url-encoded parts, header, payload and signature, in which the signature lets a server verify that the claims were issued by a trusted party and have not been modified.',
  ],
  why: [
    'JWTs are the most common way to authenticate requests to stateless REST APIs; using them incorrectly, for example by not verifying the algorithm or putting secrets in the payload, leads to account takeover.',
  ],
  internals: [
    'Format: `base64url(header).base64url(payload).base64url(signature)`; the payload is only encoded, not encrypted, so anyone holding the token can read it.',
    'HS256 uses one shared secret (HMAC-SHA256) to sign and verify; RS256 and ES256 sign with a private key and verify with a public key, so other services can verify without being able to sign.',
    'Registered claims: `sub` (user id), `exp` (expiry, seconds since epoch), `iat` (issued at), `nbf` (not before), `iss` (issuer), `aud` (audience), `jti` (token id).',
    'Verification must check the signature with an expected algorithm allowlist, then `exp`, `nbf`, `iss` and `aud`, allowing a small clock skew.',
    'Keep access tokens short-lived (5 to 15 minutes) because they cannot easily be revoked; pair them with refresh tokens for longer sessions.',
    'Never put passwords, personal data or secrets in a payload; include only identifiers and coarse roles needed for authorisation.',
  ],
  syntax: [
    {
      title: 'Using the jsonwebtoken package (requires npm install jsonwebtoken)',
      level: 'intermediate',
      language: 'javascript',
      code: `const jwt = require('jsonwebtoken');

const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
  algorithm: 'HS256', subject: String(user.id), expiresIn: '15m', issuer: 'tuc-api', audience: 'tuc-web',
});

const claims = jwt.verify(token, process.env.JWT_SECRET, {
  algorithms: ['HS256'], issuer: 'tuc-api', audience: 'tuc-web', clockTolerance: 30,
});   // throws TokenExpiredError or JsonWebTokenError`,
    },
  ],
  examples: [
    {
      title: 'Signing and verifying an HS256 JWT by hand',
      level: 'beginner',
      language: 'javascript',
      filename: 'jwt-by-hand.js',
      code: `const { createHmac, timingSafeEqual } = require('node:crypto');

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

function sign(payload, secret) {
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64(payload);
  const sig = createHmac('sha256', secret).update(\`\${head}.\${body}\`).digest('base64url');
  return \`\${head}.\${body}.\${sig}\`;
}

function verify(token, secret, nowSec) {
  const [head, body, sig] = token.split('.');
  if (!sig) return { ok: false, reason: 'malformed' };
  const header = JSON.parse(Buffer.from(head, 'base64url'));
  if (header.alg !== 'HS256') return { ok: false, reason: \`unexpected alg \${header.alg}\` };
  const expected = createHmac('sha256', secret).update(\`\${head}.\${body}\`).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: 'bad signature' };
  const payload = JSON.parse(Buffer.from(body, 'base64url'));
  if (payload.exp <= nowSec) return { ok: false, reason: 'expired' };
  return { ok: true, payload };
}

const SECRET = 'at-least-32-bytes-of-random-secret!!';
const iat = 1767225600;                                  // 2026-01-01T00:00:00Z
const token = sign({ sub: 'u42', role: 'student', iat, exp: iat + 900 }, SECRET);
const [h, p, s] = token.split('.');

console.log('parts:', token.split('.').length);
console.log('header :', h);
console.log('payload:', Buffer.from(p, 'base64url').toString());
console.log('valid  :', JSON.stringify(verify(token, SECRET, iat + 60)));
const forged = [h, b64({ sub: 'u42', role: 'admin', iat, exp: iat + 900 }), s].join('.');
console.log('forged :', JSON.stringify(verify(forged, SECRET, iat + 60)));
console.log('expired:', JSON.stringify(verify(token, SECRET, iat + 901)));
console.log('wrong key:', JSON.stringify(verify(token, 'another-secret', iat + 60)));`,
      output: `parts: 3
header : eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
payload: {"sub":"u42","role":"student","iat":1767225600,"exp":1767226500}
valid  : {"ok":true,"payload":{"sub":"u42","role":"student","iat":1767225600,"exp":1767226500}}
forged : {"ok":false,"reason":"bad signature"}
expired: {"ok":false,"reason":"expired"}
wrong key: {"ok":false,"reason":"bad signature"}`,
      runnable: true,
      steps: [
        'The payload decodes to readable JSON without any key: JWTs are signed, not encrypted.',
        'Changing the role to admin invalidates the signature, because the signature covers the exact header and payload bytes.',
        'The library you use in production performs these same steps; writing them once shows why each check matters.',
      ],
    },
    {
      title: 'Validating claims and rejecting alg none',
      level: 'intermediate',
      language: 'javascript',
      filename: 'jwt-claims.js',
      code: `const { createHmac, timingSafeEqual } = require('node:crypto');

const SECRET = 'at-least-32-bytes-of-random-secret!!';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const hmac = (data) => createHmac('sha256', SECRET).update(data).digest();
const sign = (payload, header = { alg: 'HS256', typ: 'JWT' }) => {
  const hp = \`\${b64(header)}.\${b64(payload)}\`;
  return header.alg === 'none' ? \`\${hp}.\` : \`\${hp}.\${hmac(hp).toString('base64url')}\`;
};

function verify(token, { issuer, audience, nowSec, leewaySec = 30 }) {
  const parts = token.split('.');
  if (parts.length !== 3) return 'malformed';
  const header = JSON.parse(Buffer.from(parts[0], 'base64url'));
  if (!['HS256'].includes(header.alg)) return \`rejected alg \${header.alg}\`;
  const given = Buffer.from(parts[2], 'base64url');
  const expected = hmac(\`\${parts[0]}.\${parts[1]}\`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 'bad signature';
  const c = JSON.parse(Buffer.from(parts[1], 'base64url'));
  if (c.iss !== issuer) return 'wrong issuer';
  if (c.aud !== audience) return 'wrong audience';
  if (c.nbf !== undefined && c.nbf > nowSec + leewaySec) return 'not yet valid';
  if (c.exp + leewaySec <= nowSec) return 'expired';
  return \`ok sub=\${c.sub}\`;
}

const now = 1767225600;
const base = { sub: 'u42', iss: 'tuc-api', aud: 'tuc-web', iat: now, exp: now + 900 };
const opts = { issuer: 'tuc-api', audience: 'tuc-web', nowSec: now };
const cases = {
  'valid token': sign(base),
  'alg none': sign({ ...base, role: 'admin' }, { alg: 'none', typ: 'JWT' }),
  'other audience': sign({ ...base, aud: 'tuc-admin' }),
  'other issuer': sign({ ...base, iss: 'evil-api' }),
  'nbf in 1 hour': sign({ ...base, nbf: now + 3600 }),
  'exp 20s ago': sign({ ...base, exp: now - 20 }),
  'exp 31s ago': sign({ ...base, exp: now - 31 }),
};
for (const [name, token] of Object.entries(cases)) console.log(\`\${name}: \${verify(token, opts)}\`);`,
      output: `valid token: ok sub=u42
alg none: rejected alg none
other audience: wrong audience
other issuer: wrong issuer
nbf in 1 hour: not yet valid
exp 20s ago: ok sub=u42
exp 31s ago: expired`,
      runnable: true,
      steps: [
        'An unsigned "alg: none" token must never be accepted; the verifier allowlists HS256 instead of trusting the header.',
        'Issuer and audience checks stop a token minted for one service (tuc-admin) being replayed against another.',
        'A 30-second leeway tolerates small clock differences between servers without making expiry meaningless.',
      ],
    },
    {
      title: 'Key rotation with a kid header',
      level: 'advanced',
      language: 'javascript',
      filename: 'key-rotation.js',
      code: `const { createHmac, timingSafeEqual } = require('node:crypto');

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

// keys come from configuration; the newest one signs, older ones still verify
const keyring = {
  current: '2026-02',
  keys: { '2026-01': 'january-secret-at-least-32-bytes!!!', '2026-02': 'february-secret-at-least-32-bytes!!' },
};

function sign(payload) {
  const kid = keyring.current;
  const hp = \`\${b64({ alg: 'HS256', typ: 'JWT', kid })}.\${b64(payload)}\`;
  return \`\${hp}.\${createHmac('sha256', keyring.keys[kid]).update(hp).digest('base64url')}\`;
}

function verify(token) {
  const [h, p, s] = token.split('.');
  const header = JSON.parse(Buffer.from(h, 'base64url'));
  const key = Object.hasOwn(keyring.keys, header.kid) ? keyring.keys[header.kid] : undefined;
  if (header.alg !== 'HS256' || !key) return \`rejected (kid \${header.kid})\`;
  const expected = createHmac('sha256', key).update(\`\${h}.\${p}\`).digest();
  const given = Buffer.from(s, 'base64url');
  const ok = given.length === expected.length && timingSafeEqual(given, expected);
  return ok ? \`ok (kid \${header.kid}, sub \${JSON.parse(Buffer.from(p, 'base64url')).sub})\` : 'bad signature';
}

// a token signed last month with the January key
const hp = \`\${b64({ alg: 'HS256', typ: 'JWT', kid: '2026-01' })}.\${b64({ sub: 'u7' })}\`;
const oldToken = \`\${hp}.\${createHmac('sha256', keyring.keys['2026-01']).update(hp).digest('base64url')}\`;
const newToken = sign({ sub: 'u42' });

console.log('new token  :', verify(newToken));
console.log('old token  :', verify(oldToken));
delete keyring.keys['2026-01'];                      // January key retired after the maximum token lifetime
console.log('old, retired:', verify(oldToken));
const unknownKid = newToken.replace(newToken.split('.')[0], b64({ alg: 'HS256', typ: 'JWT', kid: '__proto__' }));
console.log('kid __proto__:', verify(unknownKid));`,
      output: `new token  : ok (kid 2026-02, sub u42)
old token  : ok (kid 2026-01, sub u7)
old, retired: rejected (kid 2026-01)
kid __proto__: rejected (kid __proto__)`,
      runnable: true,
      steps: [
        'The `kid` header tells the verifier which key to use, so a new key can start signing while tokens signed by the old one remain valid.',
        'Retire an old key only after the longest token lifetime has passed; then tokens signed with it are rejected.',
        '`Object.hasOwn` prevents a crafted kid such as `__proto__` from selecting an inherited property instead of a real key.',
      ],
    },
  ],
  lineByLine: [
    { code: 'jwt.verify(token, secret) // no algorithms option', note: 'Always pass algorithms: [\'HS256\'] (or your RS256 list) so the header cannot choose the algorithm.' },
    { code: 'jwt.sign({ id, email, passwordHash }, secret)', note: 'The payload is readable by anyone; include only sub and minimal claims.' },
    { code: 'jwt.decode(token) used for authorisation', note: 'decode does not verify the signature; always use verify.' },
  ],
  realWorld: [
    'TUC signs 15-minute access tokens with HS256 and a 32-byte secret from the environment, with claims `{ sub, role, iss: \'tuc-api\', aud: \'tuc-web\' }`; the Angular app keeps the token in memory only, never in localStorage.',
  ],
  mistakes: [
    { mistake: 'Using a short, guessable secret like "secret".', fix: 'Use at least 32 random bytes from configuration.' },
    { mistake: 'Issuing access tokens valid for 30 days.', fix: 'Use 5 to 15 minutes plus refresh tokens.' },
    { mistake: 'Storing JWTs in localStorage.', fix: 'Keep access tokens in memory and refresh tokens in HttpOnly cookies.' },
  ],
  bestPractices: [
    'Allowlist algorithms when verifying.',
    'Keep access tokens short-lived and payloads minimal.',
    'Load signing keys from configuration and rotate them with kid.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the three parts of a JWT?', answer: 'A base64url header naming the algorithm and type, a base64url payload of claims such as sub and exp, and a signature computed over the first two parts with the signing key, joined by dots.' },
    { level: 'beginner', question: 'Is the payload of a JWT encrypted?', answer: 'No; a signed JWT (JWS) is only base64url-encoded, so anyone can read the claims, and the signature only prevents modification; use JWE if content must be confidential, or simply keep sensitive data out.' },
    { level: 'intermediate', question: 'What is the difference between HS256 and RS256?', answer: 'HS256 uses one shared secret for signing and verifying, so every verifier could also mint tokens; RS256 signs with a private key and verifies with a public key, which suits multiple services or third parties verifying tokens.' },
    { level: 'intermediate', question: 'Which claims should a server validate?', answer: 'The signature with an allowlisted algorithm, then exp and nbf with small clock leeway, iss to confirm the issuer, aud to confirm the token was meant for this API, and optionally jti against a revocation list.' },
    { level: 'advanced', question: 'Explain the "alg: none" and algorithm confusion attacks.', answer: 'Attackers send unsigned tokens with alg none, or switch RS256 to HS256 and sign with the public key as an HMAC secret; verifiers that trust the header accept them, so always enforce an expected algorithm list.' },
    { level: 'scenario', question: 'A user\'s account was compromised and you must invalidate their JWTs immediately. How?', answer: 'Short-lived access tokens limit exposure; additionally store a tokenVersion or passwordChangedAt on the user and reject tokens issued earlier, revoke their refresh tokens, or keep a deny list of jti values until expiry.' },
    { level: 'production', question: 'How do you rotate JWT signing keys without logging everyone out?', answer: 'Add a kid header, publish or configure a keyring where the new key signs and old keys still verify, and remove the old key once the longest token lifetime has elapsed; with RS256 expose keys through a JWKS endpoint.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Manual JWT', task: 'Implement sign and verify for HS256 with exp checks using node:crypto.', expected: 'Forged and expired tokens rejected.' },
    { level: 'intermediate', title: 'Claims', task: 'Add iss, aud, nbf and leeway validation and test each failure.', expected: 'Seven cases pass.' },
    { level: 'advanced', title: 'Rotation', task: 'Implement a keyring with kid and demonstrate retiring a key.', expected: 'Old tokens rejected after retirement.' },
  ],
  quiz: [
    { question: 'Who can read a JWT payload?', options: ['Only the server', 'Anyone who has the token', 'Only the user'], answer: 1, explanation: 'The payload is base64url-encoded, not encrypted.' },
    { question: 'Why pass an algorithms list to verify?', options: ['Performance', 'To prevent algorithm confusion and alg none attacks', 'To compress tokens'], answer: 1, explanation: 'The server, not the token, must choose the algorithm.' },
    { question: 'What does the aud claim identify?', options: ['The user', 'The intended recipient service', 'The signing key'], answer: 1, explanation: 'Audience prevents tokens being reused at other services.' },
  ],
  diagrams: [],
};
