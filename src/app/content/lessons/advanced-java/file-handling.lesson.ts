import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'file-handling',
  title: 'File Handling',
  level: 'advanced',
  minutes: 30,
  summary: 'Reading and writing files with `java.nio.file`, buffering, character sets, directories, and safe handling of file names.',

  definition: [
    '`java.io` is the original API with `File` and streams. `java.nio.file` (since Java 7) with `Path` and `Files` is the modern one.',
    'A stream such as `InputStream` transports bytes; a `Reader` transports characters and needs a character set.',
  ],
  why: [
    'Programs read configuration, import CSV files and write reports. Errors in doing so are frequent: wrong encoding, files left open and memory that is full.',
    '`Files` reports errors as exceptions with a reason. `File.delete()` only returned `false`.',
  ],
  internals: [
    '`BufferedReader` and `BufferedWriter` collect data in a buffer (8192 characters by default), so that not every character triggers a system call.',
    '`Files.readString` loads everything into memory. `Files.lines` reads lazily and must be closed, because it holds the file open.',
    'Since Java 18 (JEP 400), UTF-8 is the default character set everywhere. The methods of `Files` have always used UTF-8.',
    'On Windows, an open file often cannot be deleted. A resource that was not closed is therefore noticed there first.',
  ],
  syntax: [
    {
      title: 'Small files',
      level: 'beginner',
      language: 'java',
      code: `Path file = Path.of("data", "notes.txt");
Files.createDirectories(file.getParent());
Files.writeString(file, "first line\\n");
Files.writeString(file, "second line\\n", StandardOpenOption.APPEND);
String all = Files.readString(file);
List<String> lines = Files.readAllLines(file);`,
    },
    {
      title: 'Large files',
      level: 'intermediate',
      language: 'java',
      code: `try (BufferedReader in = Files.newBufferedReader(source);
     BufferedWriter out = Files.newBufferedWriter(target)) {
    String line;
    while ((line = in.readLine()) != null) { out.write(line.strip()); out.newLine(); }
}`,
    },
    {
      title: 'Directory tree',
      level: 'advanced',
      language: 'java',
      code: `try (Stream<Path> paths = Files.walk(root, 5)) {
    paths.filter(Files::isRegularFile).filter(p -> p.toString().endsWith(".log")).forEach(this::archive);
}`,
    },
  ],
  examples: [
    {
      title: 'Writing, appending, reading',
      level: 'beginner',
      language: 'java',
      filename: 'NotesFile.java',
      code: `import java.io.IOException;
import java.nio.file.*;

public class NotesFile {
    public static void main(String[] args) throws IOException {
        Path dir = Files.createTempDirectory("notes");
        Path file = dir.resolve("notes.txt");

        Files.writeString(file, "milk\\n");
        Files.writeString(file, "bread\\n", StandardOpenOption.APPEND);
        Files.writeString(file, "käse\\n", StandardOpenOption.APPEND);

        System.out.println(Files.readAllLines(file));
        System.out.println("name " + file.getFileName() + ", bytes " + Files.size(file));
        System.out.println("exists " + Files.exists(file));

        Files.delete(file);
        Files.delete(dir);
        System.out.println("exists " + Files.exists(file));
        try {
            Files.readString(file);
        } catch (NoSuchFileException e) {
            System.out.println("not found: " + Path.of(e.getFile()).getFileName());
        }
    }
}`,
      output: `[milk, bread, käse]
name notes.txt, bytes 17
exists true
exists false
not found: notes.txt`,
      runnable: true,
      steps: [
        'Without `APPEND`, `writeString` replaces the previous content.',
        'The file has 17 bytes but 16 characters: `ä` needs two bytes in UTF-8.',
        'The exception states which file is missing. This is the advantage over `java.io.File`.',
      ],
    },
    {
      title: 'Evaluating a log line by line',
      level: 'intermediate',
      language: 'java',
      filename: 'LogReport.java',
      code: `import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class LogReport {
    static Map<String, Long> countLevels(Path log) throws IOException {
        try (Stream<String> lines = Files.lines(log)) {
            return lines.filter(l -> !l.isBlank())
                .collect(Collectors.groupingBy(l -> l.split(" ", 2)[0], TreeMap::new, Collectors.counting()));
        }
    }

    static int copyErrors(Path from, Path to) throws IOException {
        int n = 0;
        try (BufferedReader in = Files.newBufferedReader(from); BufferedWriter out = Files.newBufferedWriter(to)) {
            String line;
            while ((line = in.readLine()) != null) {
                if (!line.startsWith("ERROR")) continue;
                out.write(++n + ": " + line.substring(6));
                out.newLine();
            }
        }
        return n;
    }

    public static void main(String[] args) throws IOException {
        Path dir = Files.createTempDirectory("logs");
        Path log = dir.resolve("app.log");
        Path errors = dir.resolve("errors.log");
        Files.write(log, List.of("INFO started", "ERROR database down", "", "INFO retry", "ERROR timeout"));

        System.out.println(countLevels(log));
        System.out.println(copyErrors(log, errors) + " errors");
        Files.readAllLines(errors).forEach(System.out::println);

        try (Stream<Path> paths = Files.walk(dir)) {
            paths.sorted(Comparator.reverseOrder()).forEach(p -> {
                try { Files.delete(p); } catch (IOException e) { throw new UncheckedIOException(e); }
            });
        }
        System.out.println("cleaned up: " + Files.notExists(dir));
    }
}`,
      output: `{ERROR=2, INFO=2}
2 errors
1: database down
2: timeout
cleaned up: true`,
      runnable: true,
      steps: [
        'Only one line is in memory at a time. The size of the file is therefore unimportant.',
        'Both files are closed, even if an exception occurs in the middle.',
        'Deletion runs in reverse order: the content first, then the directory.',
      ],
    },
    {
      title: 'Safe paths and atomic writing',
      level: 'advanced',
      language: 'java',
      filename: 'SafeStorage.java',
      code: `import java.io.IOException;
import java.nio.file.*;

public class SafeStorage {
    private final Path root;
    SafeStorage(Path root) { this.root = root.toAbsolutePath().normalize(); }

    /** Prevents path traversal: the result must remain below the root directory. */
    Path resolve(String name) {
        Path target;
        try {
            target = root.resolve(name).normalize();
        } catch (InvalidPathException e) {
            throw new IllegalArgumentException("invalid name");
        }
        if (!target.startsWith(root) || target.equals(root)) throw new IllegalArgumentException("outside the storage");
        return target;
    }

    void save(String name, String content) throws IOException {
        Path target = resolve(name);
        Path temp = Files.createTempFile(root, "upload", ".tmp");
        try {
            Files.writeString(temp, content);
            Files.move(temp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } finally {
            Files.deleteIfExists(temp);
        }
    }

    public static void main(String[] args) throws IOException {
        Path dir = Files.createTempDirectory("store");
        SafeStorage storage = new SafeStorage(dir);
        storage.save("report.txt", "version 1");
        storage.save("report.txt", "version 2");
        System.out.println(Files.readString(dir.resolve("report.txt")));
        try (var files = Files.list(dir)) { System.out.println("files: " + files.count()); }

        for (String name : new String[] {"../secret.txt", "a/../../secret.txt", "."}) {
            try { storage.resolve(name); } catch (IllegalArgumentException e) { System.out.println(name + " -> " + e.getMessage()); }
        }
        Files.delete(dir.resolve("report.txt"));
        Files.delete(dir);
    }
}`,
      output: `version 2
files: 1
../secret.txt -> outside the storage
a/../../secret.txt -> outside the storage
. -> outside the storage`,
      runnable: true,
      steps: [
        '`normalize` resolves `..`. Only then does the check with `startsWith` make sense.',
        'A reader sees either the old or the new version, never half a file.',
        'The temporary file is in the same directory, because an atomic move across file systems is not possible.',
        'If symbolic links can exist in the directory, the check additionally needs `toRealPath()`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Path.of("data", "notes.txt")', note: 'Uses the separator of the operating system. Do not put paths together with `+ "/" +`.' },
    { code: 'Files.newBufferedReader(path)', note: 'UTF-8 by default. For old files, state the character set: `newBufferedReader(path, Charset.forName("windows-1252"))`.' },
  ],
  realWorld: [
    'An import reads a file of several gigabytes line by line and writes every thousand rows to the database.',
  ],
  mistakes: [
    { mistake: 'Using `Files.lines` without try-with-resources.', fix: 'The file stays open until garbage collection; on Windows it can then not be deleted.' },
    { mistake: 'Loading a large file with `readAllLines`.', fix: 'Read line by line, or the heap fills up.' },
    { mistake: 'Checking with `Files.exists` and then opening.', fix: 'Something can happen in between; open directly and handle the exception.' },
  ],
  bestPractices: [
    'Use try-with-resources for every stream, reader, writer, `Files.lines`, `Files.walk` and `Files.list`.',
    'Write important files to a temporary file first and then move it with `ATOMIC_MOVE`, so that no half-written file is ever visible.',
    'Normalise a name that comes from a user and check that the path remains inside the permitted directory.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between `InputStream` and `Reader`?', answer: '`InputStream` supplies bytes, `Reader` supplies characters and uses a character set for decoding. For text use a `Reader`, for images and archives use a stream.' },
    { level: 'beginner', question: 'Why is `java.nio.file` preferable to `java.io.File`?', answer: 'It throws exceptions with a cause instead of returning `false`, knows symbolic links, attributes and atomic moves, and provides convenient methods in `Files`.' },
    { level: 'intermediate', question: 'What does a `BufferedReader` achieve?', answer: 'It reads larger blocks and hands out characters and lines from memory. That means far fewer system calls, and it offers `readLine()`.' },
    { level: 'intermediate', question: 'How do you process a file of 20 GB?', answer: 'Line by line with `BufferedReader` or `Files.lines` within try-with-resources, with results in batches. I never collect the whole content in a list.' },
    { level: 'advanced', question: 'Why can an atomic move fail, and what do you do?', answer: 'It is only possible within the same file system; otherwise an `AtomicMoveNotSupportedException` occurs. I therefore create the temporary file in the target directory.' },
    { level: 'scenario', question: 'A download endpoint receives a file name as a parameter. Which danger exists and how do you prevent it?', answer: 'Path traversal: with `../../` an attacker reads foreign files. I resolve the name against a root, normalise, check with `startsWith`, or better use an id that I look up in the database.' },
    { level: 'production', question: 'An export works on the developer\'s machine, but umlauts are broken on the server. What is the cause?', answer: 'The default character set differed, as was usual before Java 18, or the reading program expects a different one. I state UTF-8 explicitly on both sides and check the bytes of the file.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Word counter', task: 'Read a text file and output the five most frequent words.', expected: 'Upper and lower case are treated as equal, the result is sorted, and the file is closed even in case of an error.' },
    { level: 'intermediate', title: 'Log rotation', task: 'Write a method that moves `app.log` to `app-1.log` as soon as it is larger than 1 MB.', expected: 'A file below the limit remains unchanged; above it, an empty `app.log` exists and the old content is in `app-1.log`.' },
    { level: 'advanced', title: 'Secure upload', task: 'Extend `SafeStorage` with a size limit and permitted file extensions.', expected: '`.exe` and contents that are too large are rejected with a clear message, and no temporary file is left behind.' },
  ],
  quiz: [
    { question: 'Which method needs try-with-resources?', options: ['Files.readString', 'Files.size', 'Files.lines'], answer: 2, explanation: '`Files.lines` reads lazily and holds the file open until the stream is closed.' },
    { question: 'How does `Files.writeString(path, text)` behave with an existing file?', options: ['It replaces the content', 'It appends', 'It throws an exception'], answer: 0, explanation: 'The default options are `CREATE`, `TRUNCATE_EXISTING` and `WRITE`; for appending, `APPEND` is necessary.' },
    { question: 'What protects against `../` in file names?', options: ['Replacing once with an empty string', 'Normalising and then checking with startsWith', 'URL encoding'], answer: 1, explanation: 'Simple replacing can be bypassed with `....//`, for example. What counts is the resolved path.' },
  ],
  diagrams: [],
};
