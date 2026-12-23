import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'string-problems',
  title: 'String Problems',
  level: 'beginner',
  minutes: 30,
  summary: 'Typical tasks with texts: reversing, palindromes, counting vowels and words, frequencies, removing spaces and finding duplicates.',

  definition: [
    'String problems practise going through a text character by character, counting and building a new text.',
  ],
  why: [
    'They are standard in interviews and occur in practice when checking and cleaning entries.',
  ],
  internals: [
    'Traversing: `for (int i = 0; i < s.length(); i++) { char c = s.charAt(i); }` or `for (char c : s.toCharArray())`.',
    'Two pointers: compare from the outside to the inside, for palindromes.',
    'Counting: `int[26]` for lower-case letters (`c - \'a\'` is the index), otherwise a `Map<Character, Integer>`.',
    'Order preserved: `LinkedHashMap` and `LinkedHashSet`.',
    'Building: `StringBuilder`.',
    'Clarify: upper and lower case? spaces and punctuation? empty text? Only Latin letters?',
  ],
  syntax: [
    {
      title: 'Building blocks',
      level: 'beginner',
      language: 'java',
      code: `for (char c : s.toCharArray()) { }
boolean letter = Character.isLetter(c);
char lower = Character.toLowerCase(c);
int index = c - 'a';                                 // 'a' -> 0, 'z' -> 25
String reversed = new StringBuilder(s).reverse().toString();`,
    },
  ],
  examples: [
    {
      title: 'Reversing, palindrome, vowels',
      level: 'beginner',
      language: 'java',
      filename: 'Basics.java',
      code: `public class Basics {
    static String reverse(String s) {
        StringBuilder result = new StringBuilder();
        for (int i = s.length() - 1; i >= 0; i--) result.append(s.charAt(i));
        return result.toString();
    }

    static boolean isPalindrome(String s) {
        int left = 0, right = s.length() - 1;
        while (left < right) {
            if (s.charAt(left++) != s.charAt(right--)) return false;
        }
        return true;
    }

    static int vowels(String s) {
        int count = 0;
        for (char c : s.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(c) >= 0) count++;
        }
        return count;
    }

    static int words(String s) { return s.isBlank() ? 0 : s.strip().split("\\\\s+").length; }

    public static void main(String[] args) {
        System.out.println(reverse("Java"));
        System.out.println(isPalindrome("level") + " " + isPalindrome("hello") + " " + isPalindrome(""));
        System.out.println(vowels("Education"));
        System.out.println(words("  one two   three ") + " " + words("   "));
    }
}`,
      output: `avaJ
true false true
5
3 0`,
      runnable: true,
      steps: [
        'The palindrome check compares the first with the last character, then the second with the second last. It stops at the first difference.',
        '`"aeiou".indexOf(c) >= 0` replaces five comparisons.',
        'Without the check with `isBlank`, an empty text would count as one word.',
      ],
    },
    {
      title: 'Frequencies and duplicates',
      level: 'intermediate',
      language: 'java',
      filename: 'CharacterCount.java',
      code: `import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

public class CharacterCount {
    static Map<Character, Integer> frequency(String s) {
        Map<Character, Integer> counts = new LinkedHashMap<>();      // keeps the order of occurrence
        for (char c : s.toCharArray()) counts.merge(c, 1, Integer::sum);
        return counts;
    }

    static char firstUnique(String s) {
        for (Map.Entry<Character, Integer> e : frequency(s).entrySet()) if (e.getValue() == 1) return e.getKey();
        return '-';
    }

    static String withoutDuplicates(String s) {
        Set<Character> seen = new LinkedHashSet<>();
        for (char c : s.toCharArray()) seen.add(c);
        StringBuilder result = new StringBuilder();
        for (char c : seen) result.append(c);
        return result.toString();
    }

    public static void main(String[] args) {
        System.out.println(frequency("banana"));
        System.out.println(firstUnique("swiss") + " " + firstUnique("aabb"));
        System.out.println(withoutDuplicates("programming"));
        System.out.println("a b  c ".replace(" ", "") + " " + "a b\\tc".replaceAll("\\\\s", ""));
    }
}`,
      output: `{b=1, a=3, n=2}
w -
progamin
abc abc`,
      runnable: true,
      steps: [
        'The first run counts, the second searches for the first with the number 1.',
        'A normal `HashMap` would not guarantee the order of occurrence.',
        '`replace(" ", "")` removes only spaces, `\\\\s` also tabs and line breaks.',
      ],
    },
    {
      title: 'Anagrams, compressing and longest part',
      level: 'advanced',
      language: 'java',
      filename: 'Interview.java',
      code: `import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

public class Interview {
    static boolean isAnagram(String a, String b) {                 // only a to z
        if (a.length() != b.length()) return false;
        int[] counts = new int[26];
        for (int i = 0; i < a.length(); i++) { counts[a.charAt(i) - 'a']++; counts[b.charAt(i) - 'a']--; }
        return Arrays.stream(counts).allMatch(c -> c == 0);
    }

    static String compress(String s) {                             // aaab -> a3b
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); ) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
            out.append(s.charAt(i));
            if (j - i > 1) out.append(j - i);
            i = j;
        }
        return out.toString();
    }

    /** Length of the longest part without a repeated character: sliding window. */
    static int longestUnique(String s) {
        Map<Character, Integer> lastSeen = new HashMap<>();
        int start = 0, best = 0;
        for (int end = 0; end < s.length(); end++) {
            Integer previous = lastSeen.put(s.charAt(end), end);
            if (previous != null && previous >= start) start = previous + 1;
            best = Math.max(best, end - start + 1);
        }
        return best;
    }

    static boolean isPhrasePalindrome(String s) {
        String clean = s.toLowerCase().replaceAll("[^a-z0-9]", "");
        return new StringBuilder(clean).reverse().toString().equals(clean);
    }

    public static void main(String[] args) {
        System.out.println(isAnagram("listen", "silent") + " " + isAnagram("aab", "abb"));
        System.out.println(compress("aaabccdddd") + " " + compress(""));
        System.out.println(longestUnique("abcabcbb") + " " + longestUnique("abba") + " " + longestUnique(""));
        System.out.println(isPhrasePalindrome("A man, a plan, a canal: Panama"));
    }
}`,
      output: `true false
a3bc2d4 
3 2 0
true`,
      runnable: true,
      steps: [
        'For anagrams, one text counts up and the other down. If everything is 0 in the end, the letters are the same.',
        'When compressing, `i` jumps to the beginning of the next group.',
        'The window `start` to `end` never contains a character twice. The condition `previous >= start` is necessary for "abba", so that `start` does not move backwards.',
      ],
    },
  ],
  lineByLine: [
    { code: 'c - \'a\'', note: 'Position in the alphabet.' },
    { code: 'counts.merge(c, 1, Integer::sum)', note: 'Counts characters.' },
    { code: 'left++, right--', note: 'Two pointers moving towards each other.' },
    { code: 'LinkedHashMap', note: 'Map that keeps the order of insertion.' },
  ],
  realWorld: [
    'Checking passwords for variety.',
    'Text analysis and search functions.',
    'Compression and comparing sequences in biology.',
  ],
  mistakes: [
    { mistake: 'Not considering upper and lower case.', fix: '"Level" would not be a palindrome. Clarify and standardise.' },
    { mistake: '`s.length() / 2` characters and a wrong index.', fix: 'The last position is `length() - 1`.' },
    { mistake: '`new int[26]` for any characters.', fix: 'Exception with spaces or umlauts. Use a map.' },
    { mistake: 'Building with `+=` in the loop.', fix: 'Use `StringBuilder`.' },
  ],
  bestPractices: [
    'Ask about special cases first.',
    'Solve it with a loop and then with library methods.',
    'State the number of steps and the memory.',
    'Test with an empty text, one character and all equal characters.',
    'Extract methods and give them names.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you reverse a string without the reverse method?', answer: 'Go through the text from the last to the first character and attach each to a `StringBuilder`. Or convert it to a `char` array and swap from the outside to the inside.' },
    { level: 'beginner', question: 'How do you check whether a text is a palindrome?', answer: 'Compare the first and last character, then move inwards. At the first difference, it is not one. Clarify beforehand whether upper and lower case, spaces and punctuation count.' },
    { level: 'intermediate', question: 'How do you count how often each character occurs?', answer: 'With a `Map<Character, Integer>`: for each character, `counts.merge(c, 1, Integer::sum)`. If only the letters a to z occur, an `int` array with 26 positions and the index `c - \'a\'` is sufficient.' },
    { level: 'intermediate', question: 'How do you find the first character that is not repeated?', answer: 'Count all characters in the first run. In the second, go through the text in its order and return the first with the number 1. Both runs together need 2n steps. With a `LinkedHashMap`, the second can go over the map.' },
    { level: 'advanced', question: 'What is the sliding window technique, and why is it faster for the longest part without repetition?', answer: 'Instead of checking every possible start with every end (n² or n³ steps), two limits are moved over the text once. The right one takes in a character, the left one is moved if a rule is violated. Information about the window, here the last positions, is updated and not calculated anew. Each character is taken in and leaves at most once, so about n steps. The technique fits if a rule for a part also applies to all of its smaller parts. Other examples are the largest sum of k neighbours or the smallest part that contains all characters of a pattern.' },
    { level: 'scenario', question: 'In an interview you are asked to check anagrams, and your solution with int[26] fails for "Dormitory" and "dirty room". What do you say?', answer: 'I have assumed only lower-case letters, which I should have asked first. I clarify the rule: ignore upper and lower case and spaces. Then I clean both texts with `toLowerCase` and by removing everything except letters, before comparing the lengths. If other alphabets should also work, I replace the array with a map of code points. I state the effort: n steps and memory for the number of different characters. Finally I test with the example, empty texts and a pair that differs in only one letter.' },
    { level: 'production', question: 'In your application, search terms are to be highlighted in texts of users. A first version with replaceAll(term, "<b>" + term + "</b>") causes errors and a security hole. Explain both.', answer: 'Error: `replaceAll` understands the term as a regular expression. "c++" or "(" lead to an exception, and "." marks everything. `$` in the replacement also has a meaning. Use `Pattern.quote` and `Matcher.quoteReplacement` or search with `indexOf`. Security hole: term and text come from users and are inserted as HTML, so a script can be executed (cross-site scripting). Escape the individual parts first and then add only your own tags, or better, deliver the positions and let the interface build the elements. Also limit the length of the term. Write tests with `<script>`, `(`, `$1` and emojis.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Basics', task: 'Write methods for reversing, counting consonants, the longest word and capitalising every word.', expected: 'Empty texts do not lead to exceptions.' },
    { level: 'intermediate', title: 'Caesar', task: 'Encrypt a text by moving every letter by n positions, and decrypt it again.', expected: '"xyz" with 3 becomes "abc", and punctuation stays the same.' },
    { level: 'advanced', title: 'Comparing solutions', task: 'Solve the longest part without repetition in the simple way and with a window, and compare both with random texts.', expected: 'All 1000 results are the same.' },
  ],
  quiz: [
    { question: 'What is the index of \'c\' with c - \'a\'?', options: ['1', '2', '3', '99'], answer: 1, explanation: 'Characters are numbers, so \'a\' - \'a\' is 0, \'b\' - \'a\' is 1 and \'c\' - \'a\' is 2.' },
    { question: 'Which map keeps the order of insertion?', options: ['HashMap', 'TreeMap', 'LinkedHashMap', 'None'], answer: 2, explanation: '`TreeMap` sorts by the key.' },
    { question: 'How many characters must a palindrome check compare at most?', options: ['All n twice', 'About n / 2 pairs', 'n²', 'Only the first'], answer: 1, explanation: 'Both pointers meet in the middle.' },
  ],
  diagrams: [],
};
