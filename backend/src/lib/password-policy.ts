/**
 * Password policy, following NIST SP 800-63B: length over composition rules, a block list of common
 * passwords, and no passwords built from the account's own email or name. No forced character classes.
 */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

const COMMON = new Set([
  '123456789012', '1234567890123', 'qwertyuiopas', 'qwerty123456', 'password1234', 'password12345',
  'passwordpassword', 'iloveyou1234', 'administrator', 'welcome12345', 'letmein12345', 'changeme1234',
  'abcdefghijkl', 'abc123abc123', '111111111111', '000000000000', 'aaaaaaaaaaaa', 'qwertyqwerty',
  'monkey123456', 'football1234', 'baseball1234', 'superman1234', 'trustno1trustno1', 'sunshine1234',
  'princess1234', 'dragon123456', 'master123456', 'passw0rd1234', 'p@ssw0rd1234', 'p@ssword1234',
  'computer1234', 'internet1234', 'whatever1234', 'starwars1234', 'correcthorsebatterystaple',
]);

export function passwordProblems(password: string, context: { email: string; name?: string }): string[] {
  const problems: string[] = [];
  const length = [...password].length;
  if (length < PASSWORD_MIN) {
    problems.push(`Use at least ${PASSWORD_MIN} characters.`);
  }
  if (length > PASSWORD_MAX) {
    problems.push(`Use at most ${PASSWORD_MAX} characters.`);
  }
  const lower = password.toLowerCase();
  if (COMMON.has(lower)) {
    problems.push('This password is too common. Choose something less predictable.');
  }
  if (new Set(lower).size < 5) {
    problems.push('Use a wider mix of characters.');
  }
  const local = context.email.split('@')[0]?.toLowerCase() ?? '';
  if (local.length >= 4 && lower.includes(local)) {
    problems.push('Do not include your email address in your password.');
  }
  const name = context.name?.trim().toLowerCase() ?? '';
  if (name.length >= 4 && lower.includes(name)) {
    problems.push('Do not include your name in your password.');
  }
  return problems;
}
