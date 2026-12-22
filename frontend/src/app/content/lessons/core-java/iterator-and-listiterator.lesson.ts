import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'iterator-and-listiterator',
  title: 'Iterator and ListIterator',
  level: 'intermediate',
  minutes: 15,
  summary: 'Going through collections: the iterator protocol, safe removal, fail-fast behaviour and ConcurrentModificationException, and your own Iterable.',

  definition: [
    'An `Iterator` delivers the elements of a collection one after the other, with `hasNext()` and `next()`.',
    'A `ListIterator` can also go backwards, replace and insert.',
  ],
  why: [
    'The enhanced `for` uses an iterator behind the scenes. Whoever knows it understands the `ConcurrentModificationException`.',
  ],
  internals: [
    '`remove()` of the iterator removes the element delivered last and is the only safe way to remove while iterating by hand.',
    'Fail-fast: most collections count structural changes. If the iterator notices a change that it did not make, it throws a `ConcurrentModificationException`. This is a help and not a guarantee.',
    'The exception also occurs with a single thread.',
    'Weakly consistent iterators of `ConcurrentHashMap` and `CopyOnWriteArrayList` do not throw.',
    '`Iterable` has the method `iterator()`. Whoever implements it can be used in the enhanced `for`.',
    '`next()` without a further element throws a `NoSuchElementException`.',
  ],
  syntax: [
    {
      title: 'By hand',
      level: 'intermediate',
      language: 'java',
      code: `Iterator<String> it = names.iterator();
while (it.hasNext()) {
    String name = it.next();
    if (name.isBlank()) it.remove();          // safe
}
// the same, shorter:
names.removeIf(String::isBlank);`,
    },
  ],
  examples: [
    {
      title: 'Using an iterator',
      level: 'beginner',
      language: 'java',
      filename: 'IteratorBasics.java',
      code: `import java.util.*;

public class IteratorBasics {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>(List.of(4, 7, 10, 3));
        Iterator<Integer> it = numbers.iterator();
        while (it.hasNext()) {
            int n = it.next();
            if (n % 2 == 0) it.remove();
        }
        System.out.println(numbers);
        try { it.next(); } catch (NoSuchElementException e) { System.out.println("no more elements"); }

        Map<String, Integer> stock = new TreeMap<>(Map.of("a", 0, "b", 5));
        stock.entrySet().iterator().forEachRemaining(e -> System.out.println(e.getKey() + " " + e.getValue()));
    }
}`,
      output: `[7, 3]
no more elements
a 0
b 5`,
      runnable: true,
      steps: [
        '`next()` delivers the element and moves on. Call it only once per run.',
        '`it.remove()` removes the element that was just delivered.',
      ],
    },
    {
      title: 'ConcurrentModificationException',
      level: 'intermediate',
      language: 'java',
      filename: 'FailFast.java',
      code: `import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

public class FailFast {
    static String removeInLoop(List<String> list, String wanted) {
        try {
            for (String s : list) if (s.equals(wanted)) list.remove(s);
            return "ok " + list;
        } catch (ConcurrentModificationException e) {
            return "ConcurrentModificationException " + list;
        }
    }

    public static void main(String[] args) {
        System.out.println(removeInLoop(new ArrayList<>(List.of("a", "b", "c")), "a"));
        System.out.println(removeInLoop(new ArrayList<>(List.of("a", "b", "c")), "b"));      // by chance no error
        System.out.println(removeInLoop(new CopyOnWriteArrayList<>(List.of("a", "b", "c")), "a"));

        List<String> safe = new ArrayList<>(List.of("a", "b", "c"));
        safe.removeIf("a"::equals);
        System.out.println(safe);
    }
}`,
      output: `ConcurrentModificationException [b, c]
ok [a, c]
ok [b, c]
[b, c]`,
      runnable: true,
      steps: [
        'The element was removed, but the next `next()` notices the change and throws.',
        'When removing the second to last element, `hasNext()` is already false, so the last one is not looked at. Such tests pass by chance.',
        '`CopyOnWriteArrayList` iterates over a snapshot. Each change copies the array, therefore it is only suitable for rare changes.',
      ],
    },
    {
      title: 'ListIterator and own Iterable',
      level: 'advanced',
      language: 'java',
      filename: 'OwnIterable.java',
      code: `import java.util.*;
import java.util.stream.StreamSupport;

public class OwnIterable {
    record Range(int from, int to, int step) implements Iterable<Integer> {
        Range { if (step <= 0) throw new IllegalArgumentException("step must be positive"); }
        @Override public Iterator<Integer> iterator() {
            return new Iterator<>() {
                private int next = from;                                     // state per iterator, not in the range
                @Override public boolean hasNext() { return next < to; }
                @Override public Integer next() {
                    if (!hasNext()) throw new NoSuchElementException();
                    int value = next;
                    next += step;
                    return value;
                }
            };
        }
    }

    public static void main(String[] args) {
        List<String> words = new ArrayList<>(List.of("one", "two", "three"));
        ListIterator<String> it = words.listIterator();
        while (it.hasNext()) {
            int index = it.nextIndex();
            String word = it.next();
            it.set(index + ":" + word);
            if (word.equals("one")) it.add("inserted");
        }
        System.out.println(words);
        StringBuilder back = new StringBuilder();
        while (it.hasPrevious()) back.append(it.previous()).append(' ');
        System.out.println(back.toString().strip());

        Range range = new Range(0, 10, 3);
        for (int a : range) System.out.print(a + " ");
        System.out.println("| sum " + StreamSupport.stream(range.spliterator(), false).mapToInt(Integer::intValue).sum());
        int pairs = 0;
        for (int a : range) for (int b : range) pairs++;                     // two independent iterators
        System.out.println(pairs);
    }
}`,
      output: `[0:one, inserted, 2:two, 3:three]
3:three 2:two inserted 0:one
0 3 6 9 | sum 18
16`,
      runnable: true,
      steps: [
        '`set` replaces the element delivered last, `add` inserts after it. The inserted one is not delivered again.',
        '`iterator()` must deliver a new object each time. If the state were in the range, the nested loop would be wrong.',
        'The numbers are only calculated when needed. The range needs no memory for its elements.',
      ],
    },
  ],
  lineByLine: [
    { code: 'it.hasNext() / it.next()', note: 'Is there another one / deliver it.' },
    { code: 'it.remove()', note: 'Safe removal while iterating.' },
    { code: 'implements Iterable<T>', note: 'Usable in the enhanced `for`.' },
    { code: 'removeIf(condition)', note: 'Usually the simplest way.' },
  ],
  realWorld: [
    'Reading results from databases row by row.',
    'Pages of a web interface as one sequence.',
    'Cleaning up lists and caches.',
  ],
  mistakes: [
    { mistake: '`list.remove(x)` in the enhanced `for`.', fix: 'Exception or skipped elements. Use `removeIf`.' },
    { mistake: 'Calling `next()` twice per run.', fix: 'Skips elements. Store it in a variable.' },
    { mistake: 'Catching the `ConcurrentModificationException`.', fix: 'The collection may be half processed. Correct the cause.' },
    { mistake: 'State of the iteration in the collection.', fix: 'Only one traversal at a time would be possible.' },
  ],
  bestPractices: [
    'Prefer the enhanced `for` and `removeIf`.',
    'Collect changes and apply them afterwards.',
    'Use concurrent collections for several threads.',
    'Return `Iterable` or a stream for large sets of data.',
    'Implement `NoSuchElementException` in your own iterator.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an iterator?', answer: 'An object with which you go through a collection step by step. `hasNext()` checks whether there is another element, `next()` delivers it, and `remove()` removes the one delivered last.' },
    { level: 'beginner', question: 'How do you safely remove elements while iterating?', answer: 'With `iterator.remove()` or, more simply, with `collection.removeIf(condition)`. Calling `list.remove()` in an enhanced `for` loop usually leads to a `ConcurrentModificationException`.' },
    { level: 'intermediate', question: 'What is the difference between Iterator and ListIterator?', answer: '`Iterator` works for all collections, only forwards, and can remove. `ListIterator` exists only for lists, can go in both directions, knows the index and can also replace and insert.' },
    { level: 'intermediate', question: 'What does fail-fast mean?', answer: 'The iterator notices that the collection was changed from outside and throws a `ConcurrentModificationException` instead of continuing with inconsistent data. Internally, a counter for changes is compared. It is not guaranteed and only intended for finding errors.' },
    { level: 'advanced', question: 'What is the difference between fail-fast, snapshot and weakly consistent iterators?', answer: 'Fail-fast (`ArrayList`, `HashMap`): throws an exception as soon as a change is noticed. Snapshot (`CopyOnWriteArrayList`): iterates over the state at the beginning and never sees later changes, at the price of a copy for each change. Weakly consistent (`ConcurrentHashMap`): never throws, sees each element at most once, and may or may not show changes during the traversal. For an exact evaluation with several threads, none of these is sufficient without locking. You need a consistent snapshot, for example an immutable map that is exchanged as a whole.' },
    { level: 'scenario', question: 'A loop removes all expired entries from a list. The test with one expired entry passes, in production an exception occurs. Explain it.', answer: 'In the test, the expired entry was probably the second to last. After its removal, `hasNext()` compares the position with the new size and ends the loop, without the check for changes. With other positions or several expired ones, the next `next()` throws. Even without the exception, the last entry was never checked. Solution: `list.removeIf(Entry::isExpired)`. I extend the tests: first, middle, last, several in a row, all and none.' },
    { level: 'production', question: 'A report that evaluates a shared list of sessions fails sporadically with a ConcurrentModificationException. A colleague suggests a retry. What do you say?', answer: 'The retry hides the symptom. The list is changed by other threads while it is being read, and `ArrayList` is not made for this. Besides the exception, lost entries and wrong sizes are possible, which nobody notices. Better: `ConcurrentHashMap` with the session id as the key, whose iterators do not throw. If the report needs an exact state, create an immutable snapshot for a moment under a lock or collect changes in a separate structure. `CopyOnWriteArrayList` would only be suitable for few changes. `Collections.synchronizedList` requires an additional lock around the entire iteration. I write a test with simultaneous changes and evaluation, and look for further shared lists.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Cleaning up', task: 'Remove all expired entries from a map with an iterator and with `removeIf`.', expected: 'Both deliver the same.' },
    { level: 'intermediate', title: 'Own iterator', task: 'Write an `Iterable` that delivers the Fibonacci numbers up to a limit.', expected: 'Two nested loops work independently.' },
    { level: 'advanced', title: 'Proof', task: 'Find for a list of five elements at which position removal in the enhanced `for` does not throw.', expected: 'You explain it with the size and position.' },
  ],
  quiz: [
    { question: 'Which method removes safely while iterating?', options: ['list.remove()', 'iterator.remove()', 'list.clear()', 'delete'], answer: 1, explanation: 'Or `removeIf` on the collection.' },
    { question: 'Can a ConcurrentModificationException occur with a single thread?', options: ['No', 'Yes, when changing during the iteration', 'Only with LinkedList', 'Only in Java 8'], answer: 1, explanation: '"Concurrent" here means "during the traversal".' },
    { question: 'What must a class implement to be used in the enhanced for?', options: ['Iterator', 'Comparable', 'Iterable', 'Collection'], answer: 2, explanation: 'Or it must be an array.' },
  ],
  diagrams: [],
};
