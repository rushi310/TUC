import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'password-encoding',
  title: 'Password Encoding',
  level: 'advanced',
  minutes: 12,
  summary: 'Storing passwords safely in Spring Security: why plain text and fast hashes fail, adaptive hashing with BCrypt and Argon2, the PasswordEncoder interface, DelegatingPasswordEncoder with {id} prefixes, and upgrading old hashes.',

  definition: [
    'A `PasswordEncoder` turns a raw password into a one-way, salted, deliberately slow hash and later checks a raw password against it with `matches`.',
  ],
  why: [
    'Databases leak; with plain text or fast hashes every user\'s password (often reused elsewhere) is exposed immediately, while adaptive hashes make cracking expensive.',
  ],
  internals: [
    'BCrypt includes a random salt and a cost factor in its output (`$2a$10$...`); each cost increment doubles the work.',
    'BCrypt only uses the first 72 bytes of input; Argon2id is memory-hard and the modern recommendation, available as `Argon2PasswordEncoder` (needs Bouncy Castle).',
    '`PasswordEncoderFactories.createDelegatingPasswordEncoder()` stores hashes as `{bcrypt}$2a$...`, so algorithms can change over time.',
    '`UserDetailsPasswordService` lets Spring re-hash a password with the current algorithm after a successful login.',
  ],
  syntax: [
    {
      title: 'Declaring the encoder',
      level: 'beginner',
      language: 'java',
      code: `@Bean
PasswordEncoder passwordEncoder() { return PasswordEncoderFactories.createDelegatingPasswordEncoder(); }`,
    },
  ],
  examples: [
    {
      title: 'Hashing and matching with BCrypt',
      level: 'beginner',
      language: 'java',
      filename: 'BcryptDemo.java',
      code: `import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class BcryptDemo {
    public static void main(String[] args) {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(12);
        String h1 = encoder.encode("correct horse battery staple");
        String h2 = encoder.encode("correct horse battery staple");

        System.out.println(h1.startsWith("$2a$12$"));
        System.out.println(h1.equals(h2));
        System.out.println(encoder.matches("correct horse battery staple", h1));
        System.out.println(encoder.matches("Correct horse battery staple", h1));
    }
}`,
      output: `true
false
true
false`,
      steps: [
        'The prefix records the algorithm version and cost (12), so `matches` knows how to recompute.',
        'The same password gives different hashes because each has its own random salt.',
        'You never decode a hash; you hash the attempt and compare (`spring-security-crypto` is needed on the classpath).',
      ],
    },
    {
      title: 'Registration and policy',
      level: 'intermediate',
      language: 'java',
      filename: 'RegistrationService.java',
      code: `import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Locale;

@Service
class RegistrationService {
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final BreachedPasswords breached;      // e.g. a local list or k-anonymity API
    RegistrationService(AppUserRepository u, PasswordEncoder e, BreachedPasswords b) { users = u; encoder = e; breached = b; }

    @Transactional
    public long register(String email, String rawPassword) {
        if (rawPassword.length() < 12 || rawPassword.length() > 128)
            throw new WeakPassword("Use 12 to 128 characters");
        if (breached.contains(rawPassword))
            throw new WeakPassword("This password appeared in a data breach; choose another");
        String normalised = email.trim().toLowerCase(Locale.ROOT);
        return users.save(new AppUser(normalised, encoder.encode(rawPassword))).getId();
    }
}`,
      output: `register("asha@college.test", "short")             -> 400 Use 12 to 128 characters
register("asha@college.test", "password1234")      -> 400 This password appeared in a data breach
register("asha@college.test", "tide-lamp-orbit-71")-> stored password_hash = {bcrypt}$2a$10$Qm...`,
      steps: [
        'The upper limit prevents very long inputs from being used to slow the server (and BCrypt ignores bytes beyond 72 anyway).',
        'A breached-password check blocks passwords attackers try first.',
        'The raw password exists only in memory during the request and is never stored or logged.',
      ],
    },
    {
      title: 'Upgrading legacy hashes',
      level: 'advanced',
      language: 'java',
      filename: 'UpgradingUserService.java',
      code: `import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Legacy rows: "{sha256}..." (old, fast hash). New encoder default: bcrypt.
@Service
class UpgradingUserService implements UserDetailsService, UserDetailsPasswordService {
    private final AppUserRepository users;
    UpgradingUserService(AppUserRepository users) { this.users = users; }

    @Override
    public UserDetails loadUserByUsername(String email) {
        AppUser u = users.findByEmail(email).orElseThrow(() -> new UsernameNotFoundException("Bad credentials"));
        return User.withUsername(u.getEmail()).password(u.getPasswordHash()).roles(u.getRoleNames()).build();
    }

    @Override @Transactional
    public UserDetails updatePassword(UserDetails user, String newEncodedPassword) {
        users.findByEmail(user.getUsername()).ifPresent(u -> u.setPasswordHash(newEncodedPassword));
        return User.withUserDetails(user).password(newEncodedPassword).build();
    }
}`,
      output: `Before login: password_hash = {sha256}9f86d081884c7d65...
User logs in successfully
After login:  password_hash = {bcrypt}$2a$10$7EqJtq98hPqEX7fNZaFWoO...`,
      steps: [
        '`DaoAuthenticationProvider` calls `updatePassword` when `upgradeEncoding` reports an outdated hash, only after a correct password.',
        'Users are migrated silently as they log in; inactive accounts can be forced to reset later.',
        'The `{id}` prefix lets old and new hashes coexist during the migration.',
      ],
    },
  ],
  lineByLine: [
    { code: 'password.equals(user.getPassword())', note: 'Plain-text storage and a non-constant-time comparison.' },
    { code: 'DigestUtils.md5Hex(password)', note: 'Fast and unsalted; cracked quickly with GPUs and tables.' },
  ],
  realWorld: [
    'After a database breach, users of a BCrypt-hashed system had time to change passwords, while a site using unsalted MD5 had most passwords cracked within days.',
  ],
  mistakes: [
    { mistake: 'Using NoOpPasswordEncoder outside throwaway demos.', fix: 'It stores plain text.' },
    { mistake: 'Setting BCrypt cost to 16 on small servers.', fix: 'Each login takes seconds and invites denial of service.' },
  ],
  bestPractices: [
    'Never store, log or email plain passwords.',
    'Tune the cost so one hash takes roughly 100–500 ms on your servers.',
    'Enforce length (at least 8–12 characters) and check against breached-password lists rather than strict composition rules.',
  ],
  interview: [
    { level: 'beginner', question: 'Why must passwords never be stored in plain text or with fast hashes like SHA-256?', answer: 'A database leak would expose them directly or allow billions of guesses per second on GPUs; adaptive, salted hashes such as BCrypt or Argon2 make each guess expensive.' },
    { level: 'beginner', question: 'What does a salt protect against?', answer: 'It makes equal passwords hash differently and defeats precomputed rainbow tables, forcing attackers to attack each hash separately.' },
    { level: 'intermediate', question: 'How does BCrypt\'s cost factor work?', answer: 'The hash runs 2^cost rounds, so each increment doubles the work; the cost is stored in the hash so it can be increased over time for new hashes.' },
    { level: 'intermediate', question: 'What does `DelegatingPasswordEncoder` solve?', answer: 'It prefixes hashes with an algorithm id like `{bcrypt}`, encodes new passwords with the current default and verifies old ones with their original algorithm, allowing gradual migration.' },
    { level: 'advanced', question: 'How would you compare BCrypt and Argon2id?', answer: 'Both are adaptive and salted; Argon2id is also memory-hard, which resists GPU and ASIC cracking better and is the current OWASP first choice, while BCrypt is widely supported but limited to 72 input bytes.' },
    { level: 'scenario', question: 'You inherit a database with unsalted MD5 password hashes. How do you migrate without forcing everyone to reset?', answer: 'Wrap the old hashes immediately (store bcrypt(md5) with a distinct id), verify logins through the wrapped scheme, re-hash with plain bcrypt or Argon2 on successful login, and force resets for accounts that never log in.' },
    { level: 'production', question: 'Login latency jumped to two seconds after a dependency upgrade. What do you check about password encoding?', answer: 'Whether the encoder default or cost changed (or Argon2 memory settings), the server\'s CPU limits, and whether login traffic spikes; tune the cost to the target time and rate-limit login attempts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hashing', task: 'Demonstrate that BCrypt produces different hashes for the same password.', expected: '`matches` still accepts the right password.' },
    { level: 'intermediate', title: 'Policy', task: 'Implement length and breached-password checks at registration.', expected: 'Weak passwords are rejected with clear messages.' },
    { level: 'advanced', title: 'Migration', task: 'Upgrade legacy hashes on login with `UserDetailsPasswordService`.', expected: 'Hashes change to bcrypt after a successful login.' },
  ],
  quiz: [
    { question: 'Why do two BCrypt hashes of the same password differ?', options: ['Each has a random salt', 'The cost changes', 'Time is included'], answer: 0, explanation: 'The salt is stored in the hash.' },
    { question: 'What does {bcrypt} in a stored hash mean?', options: ['It is encrypted', 'The algorithm id for DelegatingPasswordEncoder', 'It is a placeholder'], answer: 1, explanation: 'It selects the matching encoder.' },
    { question: 'Which encoder must not be used in production?', options: ['BCryptPasswordEncoder', 'Argon2PasswordEncoder', 'NoOpPasswordEncoder'], answer: 2, explanation: 'It stores plain text.' },
  ],
  diagrams: [],
};
