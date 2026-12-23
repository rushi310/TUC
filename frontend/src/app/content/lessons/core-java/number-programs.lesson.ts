import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'number-programs',
  title: 'Number Programs',
  level: 'beginner',
  minutes: 30,
  summary: 'Classic exercises with numbers: even or odd, largest of three, leap year, factorial, prime, reversing and palindrome, each with an explanation.',

  definition: [
    'Number programs are small tasks that practise conditions, loops and calculating with digits.',
  ],
  why: [
    'They are asked in almost every beginner\'s interview, since they show whether someone can break down a problem into steps.',
  ],
  internals: [
    'Digits: `n % 10` delivers the last one, `n / 10` removes it. Repeated until `n` is 0.',
    'Reversing: `reversed = reversed * 10 + n % 10`.',
    'Prime: only divisible by 1 and itself. Checking up to the square root is sufficient.',
    'Leap year: divisible by 4, but not by 100, unless by 400.',
    'Factorial: `5! = 5 · 4 · 3 · 2 · 1`. `long` is sufficient up to 20!.',
    'Method for each task: example by hand, recognise the rule, special cases (0, 1, negative), then code.',
  ],
  syntax: [
    {
      title: 'Building blocks',
      level: 'beginner',
      language: 'java',
      code: `boolean even = n % 2 == 0;
int max = Math.max(a, Math.max(b, c));
boolean leap = year % 4 == 0 && year % 100 != 0 || year % 400 == 0;
for (int rest = n; rest > 0; rest /= 10) {        // digits from back to front
    int digit = rest % 10;
}`,
    },
  ],
  examples: [
    {
      title: 'Decisions',
      level: 'beginner',
      language: 'java',
      filename: 'Decisions.java',
      code: `public class Decisions {
    static String parity(int n) { return n % 2 == 0 ? "even" : "odd"; }

    static String sign(int n) { return n > 0 ? "positive" : n < 0 ? "negative" : "zero"; }

    static int largest(int a, int b, int c) {
        int largest = a;
        if (b > largest) largest = b;
        if (c > largest) largest = c;
        return largest;
    }

    static boolean isLeapYear(int year) {
        return year % 4 == 0 && year % 100 != 0 || year % 400 == 0;
    }

    public static void main(String[] args) {
        for (int n : new int[] {7, -4, 0}) System.out.println(n + " is " + parity(n) + " and " + sign(n));
        System.out.println(largest(3, 9, 5) + " " + largest(-1, -7, -3));
        for (int year : new int[] {2024, 2023, 1900, 2000}) System.out.println(year + " " + isLeapYear(year));
    }
}`,
      output: `7 is odd and positive
-4 is even and negative
0 is even and zero
9 -1
2024 true
2023 false
1900 false
2000 true`,
      runnable: true,
      steps: [
        '`n % 2 == 1` would be wrong for negative odd numbers, as `-3 % 2` is -1. Therefore compare with 0.',
        '`largest` starts with the first value, not with 0. Otherwise the result would be wrong for negative numbers.',
        '1900 was not a leap year, 2000 was.',
      ],
    },
    {
      title: 'Digits',
      level: 'intermediate',
      language: 'java',
      filename: 'Digits.java',
      code: `public class Digits {
    static int digitSum(int n) {
        int sum = 0;
        for (int rest = Math.abs(n); rest > 0; rest /= 10) sum += rest % 10;
        return sum;
    }

    static long reverse(int n) {
        long reversed = 0;
        for (int rest = Math.abs(n); rest > 0; rest /= 10) reversed = reversed * 10 + rest % 10;
        return n < 0 ? -reversed : reversed;
    }

    static boolean isPalindrome(int n) { return n >= 0 && reverse(n) == n; }

    static boolean isArmstrong(int n) {                 // 153 = 1³ + 5³ + 3³
        int length = String.valueOf(n).length();
        long sum = 0;
        for (int rest = n; rest > 0; rest /= 10) sum += Math.round(Math.pow(rest % 10, length));
        return sum == n;
    }

    public static void main(String[] args) {
        System.out.println(digitSum(1234) + " " + digitSum(-56));
        System.out.println(reverse(1234) + " " + reverse(120) + " " + reverse(-45));
        System.out.println(isPalindrome(12321) + " " + isPalindrome(1231) + " " + isPalindrome(7));
        System.out.println(isArmstrong(153) + " " + isArmstrong(9474) + " " + isArmstrong(100));
        for (int i = 1; i <= 3; i++) System.out.println("7 x " + i + " = " + 7 * i);
    }
}`,
      output: `10 11
4321 21 -54
true false true
true true false
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21`,
      runnable: true,
      steps: [
        'For 1234: `reversed` is 4, then 43, then 432, then 4321.',
        'The leading zero of "021" disappears, since a number does not store it.',
        'The result is a `long`, because reversing 2,000,000,009 would exceed `int`.',
      ],
    },
    {
      title: 'Factorial and primes',
      level: 'advanced',
      language: 'java',
      filename: 'Primes.java',
      code: `import java.math.BigInteger;
import java.util.BitSet;

public class Primes {
    static long factorial(int n) {
        if (n < 0 || n > 20) throw new IllegalArgumentException("0 to 20 for long, was " + n);
        long result = 1;
        for (int i = 2; i <= n; i++) result *= i;
        return result;
    }

    static BigInteger bigFactorial(int n) {
        BigInteger result = BigInteger.ONE;
        for (int i = 2; i <= n; i++) result = result.multiply(BigInteger.valueOf(i));
        return result;
    }

    static boolean isPrime(int n) {
        if (n < 2) return false;
        if (n < 4) return true;
        if (n % 2 == 0) return false;
        for (long d = 3; d * d <= n; d += 2) if (n % d == 0) return false;      // long: d * d must not overflow
        return true;
    }

    static int countPrimes(int limit) {                                          // sieve of Eratosthenes
        BitSet crossedOut = new BitSet(limit + 1);
        int count = 0;
        for (int n = 2; n <= limit; n++) {
            if (crossedOut.get(n)) continue;
            count++;
            for (long m = (long) n * n; m <= limit; m += n) crossedOut.set((int) m);
        }
        return count;
    }

    public static void main(String[] args) {
        System.out.println(factorial(0) + " " + factorial(5) + " " + factorial(20));
        System.out.println(bigFactorial(25));
        System.out.println(isPrime(1) + " " + isPrime(2) + " " + isPrime(91) + " " + isPrime(2_147_483_647));
        System.out.println("primes up to 1,000,000: " + countPrimes(1_000_000));
        try { factorial(21); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `1 120 2432902008176640000
15511210043330985984000000
false true false true
primes up to 1,000,000: 78498
0 to 20 for long, was 21`,
      runnable: true,
      steps: [
        '`0!` is 1 by definition. The loop does this automatically, because it is not executed.',
        'If a number has a divisor above its square root, it also has one below it. For 91, 7 is already sufficient.',
        'The sieve crosses out multiples and is much faster for many numbers than checking each individually.',
        '21! does not fit into `long` any more. The method reports this instead of delivering a wrong value.',
      ],
    },
  ],
  lineByLine: [
    { code: 'n % 10 and n / 10', note: 'Last digit and the rest.' },
    { code: 'reversed * 10 + digit', note: 'Attaches a digit at the end.' },
    { code: 'd * d <= n', note: 'Checks up to the square root.' },
    { code: 'BigInteger', note: 'Whole numbers of any size.' },
  ],
  realWorld: [
    'Check digits for credit cards, ISBN and IBAN use digit operations.',
    'Primes are the basis of encryption methods such as RSA.',
    'Leap years and days in calendar functions, for which `Year.isLeap` exists.',
  ],
  mistakes: [
    { mistake: 'Checking with `n % 2 == 1` for odd.', fix: 'Wrong for negative numbers. Use `n % 2 != 0`.' },
    { mistake: 'Treating 1 as a prime.', fix: 'It is not one. Handle numbers below 2 separately.' },
    { mistake: 'Changing `n` and then comparing with it.', fix: 'The original is gone. Use a copy.' },
    { mistake: 'Factorial in `int`.', fix: 'Overflows from 13! on. Use `long` or `BigInteger`.' },
  ],
  bestPractices: [
    'Calculate an example by hand first.',
    'One method per task with a return value instead of output.',
    'Test 0, 1, negative and large numbers.',
    'State limits with an exception.',
    'In real projects, use ready-made methods.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you check whether a number is even?', answer: 'With the remainder of the division by 2: `n % 2 == 0`. This also works for 0 and negative numbers. Odd is `n % 2 != 0`.' },
    { level: 'beginner', question: 'How do you reverse a number in Java?', answer: 'In a loop, the last digit is taken with `% 10`, attached to the result with `result * 10 + digit` and removed from the number with `/ 10`, until it is 0. The result should be a `long`, because it can be larger than `int`.' },
    { level: 'intermediate', question: 'How do you check whether a number is a prime, and why up to the square root?', answer: 'Numbers below 2 are not primes. Then check whether a number from 2 up to the square root divides it without a remainder. Divisors occur in pairs: if `n = a · b`, one of both is at most the square root. So further checks bring nothing new.' },
    { level: 'intermediate', question: 'What is the rule for leap years?', answer: 'A year is a leap year if it is divisible by 4, but not by 100, unless it is divisible by 400. 2024 and 2000 are, 1900 and 2023 are not. In Java: `Year.isLeap(year)`.' },
    { level: 'advanced', question: 'You are to output all primes up to 10 million. Why is checking each individually unsuitable, and what is better?', answer: 'Checking up to the square root for each of 10 million numbers means, in the worst case, about 3,000 divisions per number. The sieve of Eratosthenes crosses out the multiples of every prime found and needs about n · log log n steps, which is almost linear, with a `BitSet` of about 1.2 MB. For even larger ranges, a segmented sieve works in blocks that fit into the processor cache. For single very large numbers, as in cryptography, probabilistic tests such as `BigInteger.isProbablePrime` are used.' },
    { level: 'scenario', question: 'In an interview, you are to write the palindrome check for numbers but may not convert to a text. How do you proceed, and what do you say aloud?', answer: 'I clarify: are negative numbers palindromes? I assume no. Then an example: 1221. I reverse the number with `% 10` and `/ 10` and compare with a copy of the original. I point out the possible overflow and use `long`, or reverse only half of the digits and compare both halves, which avoids the problem. I test aloud 0, 7, 10, 121 and -121. Finally I state the effort: one step per digit. Thinking aloud matters as much as the code.' },
    { level: 'production', question: 'A shop checks voucher codes with a digit sum that it developed itself, and customers guess valid codes. How do you explain the problem and improve it?', answer: 'A check digit is intended to recognise typing errors, not to prevent fraud: whoever knows the rule or tries it out creates any number of codes. Valid codes must be long, random and created with `SecureRandom`, stored in the database and marked as used in a transaction. A check digit can remain in order to report typing errors early. Limit the number of attempts per account and address, and monitor failed attempts. Block the guessed codes, determine the damage, and change the codes already issued. The general rule: security must not depend on the secrecy of the calculation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Digits', task: 'Count the digits of a number and find the largest.', expected: '0 has one digit.' },
    { level: 'intermediate', title: 'FizzBuzz', task: 'Output numbers from 1 to 30, for multiples of 3 "Fizz", of 5 "Buzz", of both "FizzBuzz".', expected: '15 and 30 show "FizzBuzz".' },
    { level: 'advanced', title: 'Check digit', task: 'Write the Luhn check for credit card numbers.', expected: '4539 1488 0343 6467 is valid, and a swapped digit is recognised.' },
  ],
  quiz: [
    { question: 'What does 1234 % 10 deliver?', options: ['123', '1', '4', '0.4'], answer: 2, explanation: '`% 10` gives the remainder of dividing by 10, which is the last digit, 4.' },
    { question: 'Up to where do you have to check divisors?', options: ['Up to n', 'Up to n / 2', 'Up to the square root of n', 'Up to 10'], answer: 2, explanation: 'Divisors occur in pairs.' },
    { question: 'Which year is not a leap year?', options: ['2000', '2024', '1900', '2400'], answer: 2, explanation: 'Divisible by 100, but not by 400.' },
  ],
  diagrams: [],
};
