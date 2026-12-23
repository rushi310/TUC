import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'map',
  title: 'Map, HashMap, LinkedHashMap and TreeMap',
  level: 'intermediate',
  minutes: 20,
  summary: 'Assigning values to keys: basic operations, the modern methods merge and computeIfAbsent, the order of the implementations and navigating in TreeMap.',

  definition: [
    'A `Map` stores pairs of key and value. Each key occurs at most once.',
  ],
  why: [
    'Looking up by a key, counting and grouping occur in almost every program.',
  ],
  internals: [
    '`HashMap`: no guaranteed order, `get` and `put` in constant time on average. One `null` key is permitted.',
    '`LinkedHashMap`: order of insertion, or of access, which makes a simple cache possible.',
    '`TreeMap`: sorted by key, log n steps, with `firstKey`, `floorKey`, `headMap`, `tailMap`.',
    '`get` returns `null` if the key is missing. `getOrDefault` states a replacement.',
    '`putIfAbsent`, `computeIfAbsent`, `merge`, `computeIfPresent` replace checks with `containsKey`.',
    'Traversing: `for (Map.Entry<K, V> e : map.entrySet())` or `map.forEach((k, v) -> ...)`.',
    '`put` replaces an existing value and returns the old one.',
    '`Map.of` for up to ten pairs, `Map.ofEntries` for more. Both unmodifiable.',
    '`ConcurrentHashMap` for several threads.',
  ],
  syntax: [
    {
      title: 'Operations',
      level: 'intermediate',
      language: 'java',
      code: `Map<String, Integer> stock = new HashMap<>();
stock.put("pen", 5);
stock.get("cup");                                  // null
stock.getOrDefault("cup", 0);                      // 0
stock.merge("pen", 3, Integer::sum);               // 8
stock.computeIfAbsent("cup", key -> 10);           // creates if missing
stock.entrySet().removeIf(e -> e.getValue() == 0);`,
    },
  ],
  examples: [
    {
      title: 'Basic operations',
      level: 'beginner',
      language: 'java',
      filename: 'MapBasics.java',
      code: `import java.util.*;

public class MapBasics {
    public static void main(String[] args) {
        Map<String, Integer> ages = new LinkedHashMap<>();
        ages.put("Asha", 30);
        ages.put("Ben", 25);
        System.out.println("replaced: " + ages.put("Asha", 31));
        System.out.println(ages + " size " + ages.size());
        System.out.println(ages.get("Chitra") + " " + ages.getOrDefault("Chitra", 0) + " " + ages.containsKey("Ben"));
        for (Map.Entry<String, Integer> entry : ages.entrySet()) System.out.println(entry.getKey() + " is " + entry.getValue());
        ages.remove("Ben");
        System.out.println(ages.keySet() + " " + ages.values());
    }
}`,
      output: `replaced: 30
{Asha=31, Ben=25} size 2
null 0 true
Asha is 31
Ben is 25
[Asha] [31]`,
      runnable: true,
      steps: [
        '`put` with an existing key replaces the value and returns the previous one.',
        '`get` with an unknown key returns `null`. Unpacking into an `int` would then throw an exception.',
      ],
    },
    {
      title: 'Counting and grouping',
      level: 'intermediate',
      language: 'java',
      filename: 'CountAndGroup.java',
      code: `import java.util.*;

public class CountAndGroup {
    public static void main(String[] args) {
        String text = "the cat and the dog and the bird";
        Map<String, Integer> counts = new TreeMap<>();
        for (String word : text.split(" ")) counts.merge(word, 1, Integer::sum);
        System.out.println(counts);

        Map<Integer, List<String>> byLength = new TreeMap<>();
        for (String word : new TreeSet<>(List.of(text.split(" ")))) byLength.computeIfAbsent(word.length(), k -> new ArrayList<>()).add(word);
        System.out.println(byLength);

        List<Map.Entry<String, Integer>> ranking = new ArrayList<>(counts.entrySet());
        ranking.sort(Map.Entry.<String, Integer>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()));
        System.out.println(ranking.subList(0, 2));
    }
}`,
      output: `{and=2, bird=1, cat=1, dog=1, the=3}
{3=[and, cat, dog, the], 4=[bird]}
[the=3, and=2]`,
      runnable: true,
      steps: [
        '`merge` puts in 1 or adds 1.',
        '`computeIfAbsent` creates the list only when needed and returns it, so `add` can be attached directly.',
        'Maps cannot be sorted by value. Sort the entries in a list instead.',
      ],
    },
    {
      title: 'Navigating, cache and traps',
      level: 'advanced',
      language: 'java',
      filename: 'MapAdvanced.java',
      code: `import java.util.*;

public class MapAdvanced {
    /** Removes the entry not used for the longest time. */
    static class LruCache<K, V> extends LinkedHashMap<K, V> {
        private final int max;
        LruCache(int max) { super(16, 0.75f, true); this.max = max; }            // true: order of access
        @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) { return size() > max; }
    }

    public static void main(String[] args) {
        NavigableMap<Integer, String> grades = new TreeMap<>(Map.of(0, "F", 50, "C", 75, "B", 90, "A"));
        for (int points : new int[] {49, 50, 89, 100}) System.out.print(points + "=" + grades.floorEntry(points).getValue() + " ");
        System.out.println("| from 75: " + grades.tailMap(75, true));

        LruCache<String, Integer> cache = new LruCache<>(2);
        cache.put("a", 1); cache.put("b", 2); cache.get("a"); cache.put("c", 3);
        System.out.println(cache.keySet());

        Map<String, Integer> map = new HashMap<>();
        map.put("x", null);
        System.out.println(map.get("x") + " " + map.containsKey("x") + " " + map.getOrDefault("x", 7) + " " + map.merge("x", 1, Integer::sum));
        map.put("z", 2);                                                          // a second key, so the loop has a next entry to check
        try { for (String key : map.keySet()) { map.put(key + "y", 1); } }
        catch (ConcurrentModificationException e) { System.out.println("changed while traversing"); }

        Map<List<String>, Integer> byPair = new HashMap<>();
        byPair.put(List.of("DE", "IN"), 7);                                       // several values as a key: list or record
        System.out.println(byPair.get(List.of("DE", "IN")));
    }
}`,
      output: `49=F 50=C 89=B 100=A | from 75: {75=B, 90=A}
[a, c]
null true null 1
changed while traversing
7`,
      runnable: true,
      steps: [
        '`floorEntry` finds the grade boundary directly below the points. This replaces an `if` chain.',
        '"a" was used last before "c" was added, therefore "b" was removed.',
        '`getOrDefault` with an existing `null` value returns that `null`, not the default: the default is used only when the key is missing. `merge` treats a `null` value as absent and stores 1.',
        'The iterator notices the change on its next step, so the map needs a second entry for the exception to appear.',
        'Arrays are not suitable as keys, since they compare references. Use records or lists.',
      ],
    },
  ],
  lineByLine: [
    { code: 'map.merge(k, 1, Integer::sum)', note: 'Counting.' },
    { code: 'map.computeIfAbsent(k, x -> new ArrayList<>()).add(v)', note: 'Grouping.' },
    { code: 'tree.floorEntry(x)', note: 'Entry with the largest key up to x.' },
    { code: 'Map.of("a", 1)', note: 'Small unmodifiable map.' },
  ],
  realWorld: [
    'Configuration, translations and caches.',
    'Grouping records by a property.',
    'Price and tax levels.',
  ],
  mistakes: [
    { mistake: '`containsKey`, then `get`, then `put`.', fix: 'Use `merge` or `computeIfAbsent`.' },
    { mistake: 'Relying on the order of `HashMap`.', fix: 'Use `LinkedHashMap` or `TreeMap`.' },
    { mistake: 'Changeable objects as keys.', fix: 'Values can no longer be found.' },
    { mistake: '`HashMap` with several threads.', fix: 'Lost entries. Use `ConcurrentHashMap`.' },
  ],
  bestPractices: [
    'Choose the order deliberately.',
    'Use records as composite keys.',
    'Avoid `null` values.',
    'Traverse with `entrySet` instead of `keySet` plus `get`.',
    'Limit caches.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a map?', answer: 'A collection of pairs of key and value. Each key is unique, and with it you find the value quickly. Example: a telephone book with the name as key and the number as value.' },
    { level: 'beginner', question: 'What is the difference between HashMap, LinkedHashMap and TreeMap?', answer: '`HashMap` has no guaranteed order and is fastest on average. `LinkedHashMap` keeps the order of insertion. `TreeMap` is sorted by key and can deliver ranges but needs log n steps.' },
    { level: 'intermediate', question: 'What happens if put is called with an existing key?', answer: 'The old value is replaced and returned. The number of entries remains the same. If the old one should be kept, use `putIfAbsent`.' },
    { level: 'intermediate', question: 'How do you count the frequency of words with a map?', answer: '`counts.merge(word, 1, Integer::sum)` for each word: if it is missing, 1 is stored, otherwise the old value is added to 1. With streams: `groupingBy(w -> w, counting())`.' },
    { level: 'advanced', question: 'What is the difference between HashMap, Hashtable and ConcurrentHashMap?', answer: '`HashMap` is not thread-safe and permits `null`. `Hashtable` is old, locks the entire table for each call, and permits no `null`. `ConcurrentHashMap` locks only individual bins when writing and reads without a lock, so it is much faster with several threads. It also permits no `null`, because otherwise it would be unclear whether the key is missing. Important: several calls in a row are not atomic there either. `if (!map.containsKey(k)) map.put(k, v)` is a race condition, therefore `putIfAbsent`, `merge` and `compute`, which are atomic per key.' },
    { level: 'scenario', question: 'In your program, map.get("42") returns null, although the output shows {42=Asha}. Why?', answer: 'The key is probably an `Integer` and not a `String`. `get` accepts any object, so the compiler does not warn. The output looks the same for both. Check the type of the map and with `map.keySet().iterator().next().getClass()`. Other causes: invisible spaces in the text or different types such as `Long` and `Integer`, which are never equal. Convert the key when reading, and declare the map with exact types. Static analysis such as Error Prone reports unsuitable types in `get`.' },
    { level: 'production', question: 'A server\'s processor load goes to 100 %, and the thread dump shows many threads in HashMap.get or put. What is going on?', answer: 'A normal `HashMap` is being used by several threads. When growing simultaneously, its internal structure can be damaged. In older versions, this led to circular lists and infinite loops, in newer ones rather to lost entries and sporadic loops in the tree. Immediately restart, then replace the map with `ConcurrentHashMap` or a suitable cache, and convert combined accesses to `computeIfAbsent`. Note that the function in it should be short and must not change the same map. Find further static or singleton-held maps. A second possible cause: keys with a bad `hashCode`, so that everything ends up in one place. This can be recognised by a single slow thread. Test with many parallel accesses.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Telephone book', task: 'Write a telephone book with several numbers per person and a sorted output.', expected: 'Unknown names do not lead to `null`.' },
    { level: 'intermediate', title: 'Tax levels', task: 'Determine a tax rate from levels with a `TreeMap`.', expected: 'Limits are tested exactly.' },
    { level: 'advanced', title: 'Cache', task: 'Extend the LRU cache with a maximum age of the entries.', expected: 'Expired ones are not delivered, and tests use an adjustable clock.' },
  ],
  quiz: [
    { question: 'What does get return if the key is missing?', options: ['0', 'An exception', 'null', 'An empty text'], answer: 2, explanation: 'With `getOrDefault`, you state a replacement.' },
    { question: 'Which map is sorted by key?', options: ['HashMap', 'LinkedHashMap', 'TreeMap', 'IdentityHashMap'], answer: 2, explanation: 'It also offers `floorKey` and `headMap`.' },
    { question: 'What is suitable as a key made up of two values?', options: ['An array', 'A record', 'A StringBuilder', 'A changeable object'], answer: 1, explanation: 'It has suitable `equals` and `hashCode`.' },
  ],
  diagrams: ['java-hashmap', 'java-collections'],
};
