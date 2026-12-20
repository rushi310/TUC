import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'two-dimensional-and-jagged-arrays',
  title: 'Two-Dimensional and Jagged Arrays',
  level: 'beginner',
  minutes: 20,
  summary: 'Tables in Java: arrays of arrays, traversing rows and columns, adding and transposing matrices, and rows with different lengths.',

  definition: [
    'A two-dimensional array is an array whose elements are arrays: `int[][] grid`. The first index is the row, the second the column.',
    'A jagged array has rows with different lengths.',
  ],
  why: [
    'Tables, game boards, images and seating plans have two directions.',
  ],
  internals: [
    '`new int[3][4]` creates 3 rows with 4 columns each. `new int[3][]` creates 3 rows that are still `null`.',
    '`grid.length` is the number of rows, `grid[0].length` the number of columns in the first row.',
    'Two nested loops traverse it: outside rows, inside columns.',
    'For output, `Arrays.deepToString(grid)`, and for comparing, `Arrays.deepEquals`.',
    '`clone()` copies only the outer array. The rows are shared.',
    'Accessing row by row is faster than column by column, because each row is contiguous in memory.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `int[][] table = new int[2][3];                 // 2 rows, 3 columns, all 0
int[][] matrix = {{1, 2, 3}, {4, 5, 6}};
int value = matrix[1][2];                      // 6: row 1, column 2
int[][] jagged = {{1}, {2, 3}, {4, 5, 6}};
for (int[] row : matrix) for (int v : row) System.out.print(v + " ");`,
    },
  ],
  examples: [
    {
      title: 'Seating plan',
      level: 'beginner',
      language: 'java',
      filename: 'Seats.java',
      code: `public class Seats {
    public static void main(String[] args) {
        boolean[][] taken = new boolean[3][4];
        taken[0][1] = true;
        taken[2][3] = true;

        int free = 0;
        for (int row = 0; row < taken.length; row++) {
            for (int seat = 0; seat < taken[row].length; seat++) {
                System.out.print(taken[row][seat] ? "X " : ". ");
                if (!taken[row][seat]) free++;
            }
            System.out.println();
        }
        System.out.println("free: " + free);
    }
}`,
      output: `. X . .
. . . .
. . . X
free: 10`,
      runnable: true,
      steps: [
        'The outer loop runs over rows, the inner one over the seats of this row.',
        '`taken[row].length` also works if the rows have different lengths.',
      ],
    },
    {
      title: 'Row sums, column sums and adding',
      level: 'intermediate',
      language: 'java',
      filename: 'Matrix.java',
      code: `import java.util.Arrays;

public class Matrix {
    static int[][] add(int[][] a, int[][] b) {
        if (a.length != b.length || a[0].length != b[0].length) {
            throw new IllegalArgumentException("different sizes");
        }
        int[][] sum = new int[a.length][a[0].length];
        for (int r = 0; r < a.length; r++) {
            for (int c = 0; c < a[r].length; c++) {
                sum[r][c] = a[r][c] + b[r][c];
            }
        }
        return sum;
    }

    static int[][] transpose(int[][] a) {
        int[][] result = new int[a[0].length][a.length];
        for (int r = 0; r < a.length; r++)
            for (int c = 0; c < a[r].length; c++)
                result[c][r] = a[r][c];
        return result;
    }

    public static void main(String[] args) {
        int[][] m = {{1, 2, 3}, {4, 5, 6}};
        for (int r = 0; r < m.length; r++) System.out.println("row " + r + ": " + Arrays.stream(m[r]).sum());
        for (int c = 0; c < m[0].length; c++) {
            int sum = 0;
            for (int[] row : m) sum += row[c];
            System.out.println("column " + c + ": " + sum);
        }
        System.out.println(Arrays.deepToString(add(m, new int[][] {{10, 10, 10}, {20, 20, 20}})));
        System.out.println(Arrays.deepToString(transpose(m)));
    }
}`,
      output: `row 0: 6
row 1: 15
column 0: 5
column 1: 7
column 2: 9
[[11, 12, 13], [24, 25, 26]]
[[1, 4], [2, 5], [3, 6]]`,
      runnable: true,
      steps: [
        'For column sums, the outer loop runs over the columns.',
        'When transposing, rows and columns change places. The result has 3 rows and 2 columns.',
        'Sizes are checked before calculating, with an understandable message.',
      ],
    },
    {
      title: 'Jagged arrays, copying and neighbours',
      level: 'advanced',
      language: 'java',
      filename: 'Jagged.java',
      code: `import java.util.Arrays;

public class Jagged {
    static int[][] pascal(int rows) {
        int[][] t = new int[rows][];
        for (int r = 0; r < rows; r++) {
            t[r] = new int[r + 1];                        // each row has its own length
            t[r][0] = t[r][r] = 1;
            for (int c = 1; c < r; c++) t[r][c] = t[r - 1][c - 1] + t[r - 1][c];
        }
        return t;
    }

    static int neighbours(boolean[][] cells, int row, int column) {
        int count = 0;
        for (int dr = -1; dr <= 1; dr++)
            for (int dc = -1; dc <= 1; dc++) {
                int r = row + dr, c = column + dc;
                boolean inside = r >= 0 && r < cells.length && c >= 0 && c < cells[r].length;
                if (inside && (dr != 0 || dc != 0) && cells[r][c]) count++;
            }
        return count;
    }

    public static void main(String[] args) {
        for (int[] row : pascal(5)) System.out.println(Arrays.toString(row));

        int[][] original = {{1, 2}, {3, 4}};
        int[][] shallow = original.clone();
        int[][] deep = Arrays.stream(original).map(int[]::clone).toArray(int[][]::new);
        original[0][0] = 99;
        System.out.println(shallow[0][0] + " " + deep[0][0]);

        boolean[][] cells = {{true, false, true}, {false, true, false}, {false, false, true}};
        System.out.println(neighbours(cells, 1, 1) + " " + neighbours(cells, 0, 0));
    }
}`,
      output: `[1]
[1, 1]
[1, 2, 1]
[1, 3, 3, 1]
[1, 4, 6, 4, 1]
99 1
3 1`,
      runnable: true,
      steps: [
        'In Pascal\'s triangle, each row is one longer. A rectangular array would waste half.',
        '`clone()` copies only the list of rows. A deep copy must copy each row.',
        'At the edge, neighbours would be outside. The check `inside` prevents an exception and must come before the access.',
      ],
    },
  ],
  lineByLine: [
    { code: 'grid[row][column]', note: 'First the row, then the column.' },
    { code: 'grid.length / grid[r].length', note: 'Number of rows / number of columns in this row.' },
    { code: 'new int[3][]', note: 'Three rows without content.' },
    { code: 'Arrays.deepToString(grid)', note: 'Output including the inner arrays.' },
  ],
  realWorld: [
    'Images, game boards, maps and timetables.',
    'Tables from CSV files, whose rows may have different lengths.',
    'Matrices in graphics and machine learning.',
  ],
  mistakes: [
    { mistake: 'Swapping row and column.', fix: 'Exception or wrong data if it is not square. Use `row` and `column` as names.' },
    { mistake: 'Using `grid[0].length` for all rows.', fix: 'Fails with jagged arrays. Use `grid[r].length`.' },
    { mistake: '`clone()` for a deep copy.', fix: 'Rows are shared. Copy each row.' },
    { mistake: '`new int[3][]` and immediately accessing.', fix: '`NullPointerException`, since the rows do not exist yet.' },
  ],
  bestPractices: [
    'Use `row` and `column` or `r` and `c` consistently.',
    'Check sizes at the beginning.',
    'Traverse row by row.',
    'Use a class for fields with meaning, such as `Board`.',
    'Test with a non-square size.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a two-dimensional array in Java?', answer: 'An array whose elements are arrays themselves. `int[][] a = new int[3][4]` has three rows with four columns each. With `a[1][2]`, you access row 1 and column 2.' },
    { level: 'beginner', question: 'What is a jagged array?', answer: 'A two-dimensional array whose rows have different lengths. This is possible because each row is an array of its own. Example: `{{1}, {2, 3}, {4, 5, 6}}`.' },
    { level: 'intermediate', question: 'How do you determine the number of rows and columns?', answer: '`a.length` is the number of rows. The number of columns is `a[r].length` for a certain row, as rows may have different lengths.' },
    { level: 'intermediate', question: 'Which conditions must be met when adding and multiplying matrices?', answer: 'For adding, both must have the same number of rows and columns. For multiplying, the number of columns of the first must be equal to the number of rows of the second. The result has the rows of the first and the columns of the second.' },
    { level: 'advanced', question: 'Why is traversing a large matrix column by column slower than row by row?', answer: 'Each row is a contiguous block in memory. If the processor loads a value, it loads the neighbours in the same cache line too. Row by row, the next values are already there. Column by column, each access jumps into another array and must often fetch from main memory. With a large matrix, the difference can be several times the duration, although the number of steps is the same. For calculation-intensive code, a single array with `row * columns + column` is also used, which saves the detour through the references of the rows.' },
    { level: 'scenario', question: 'A game of Minesweeper crashes when you click on a cell at the edge. What is the cause and how do you solve it?', answer: 'When counting the neighbours, cells outside are accessed, for example row -1. Check for each neighbour whether row and column are within the field before accessing it, with the check on the left side of `&&`. Move it into a method `isInside(row, column)`. An alternative is a border of empty cells around the field, so that no check is necessary. Test all four corners, one edge and the middle, and a field with the size 1x1.' },
    { level: 'production', question: 'A CSV import reads rows into a String[][] and occasionally fails with an ArrayIndexOutOfBoundsException. The file comes from a partner. How do you proceed?', answer: 'Determine the row number and the content from the log. Typical causes: rows with missing fields at the end, because `split(",")` removes empty ones at the end (solution: `split(",", -1)`), commas or line breaks within quotation marks, or an empty last line. Do not write your own parser, but use a tested library such as Apache Commons CSV, which follows the rules. Check the number of fields for each row, and collect faulty ones with number and reason instead of aborting completely or guessing. Agree on the format with the partner in writing, and use real files as test data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Timetable', task: 'Store a timetable with five days and six hours and output a day and an hour across all days.', expected: 'Empty hours are displayed as "free".' },
    { level: 'intermediate', title: 'Multiplication', task: 'Write the multiplication of two matrices with a check of the sizes.', expected: '`{{1,2},{3,4}}` times the unit matrix gives the same matrix.' },
    { level: 'advanced', title: 'Game of Life', task: 'Calculate the next generation of Conway\'s Game of Life.', expected: 'A row of three cells switches between horizontal and vertical.' },
  ],
  quiz: [
    { question: 'What does matrix[1][2] mean?', options: ['Column 1, row 2', 'Row 1, column 2', 'The first two rows', '1 times 2'], answer: 1, explanation: 'First the row, then the column.' },
    { question: 'What contains new int[3][] after creation?', options: ['Nine zeros', 'Three empty rows', 'Three times null', 'It does not compile'], answer: 2, explanation: 'The rows must still be created.' },
    { question: 'What does clone() copy with int[][]?', options: ['Everything', 'Only the outer array', 'Only the first row', 'Nothing'], answer: 1, explanation: 'The rows are shared by both.' },
  ],
  diagrams: [],
};
