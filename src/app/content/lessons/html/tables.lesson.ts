import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'tables',
  title: 'Tables',
  level: 'beginner',
  minutes: 30,
  summary: 'Presenting data in rows and columns with captions, header cells and scope, so it can be read by eye, by keyboard and by screen reader.',

  definition: [
    'A table shows data that has two directions: rows and columns. `<table>` is the container, `<tr>` a row, `<th>` a header cell and `<td>` a data cell.',
    '`<caption>` names the table. `<thead>`, `<tbody>` and `<tfoot>` group the rows into header, body and summary.',
  ],
  why: [
    'In a table, the meaning of a cell comes from its position. "85" means nothing until you know it is Asha\'s score in Java. Header cells record that relationship in the markup.',
    'Sighted users look up and across to find the headers. A screen reader can do the same only if the headers are real `<th>` elements.',
  ],
  internals: [
    'The browser builds a grid from the rows and applies `colspan` and `rowspan` to work out which slots each cell covers. For every data cell it then finds the header cells in the same row and column.',
    '`scope="col"` and `scope="row"` state which direction a header covers. Browsers can often guess this in simple tables, but the attribute removes doubt, particularly for row headers.',
    'With the default `table-layout: auto`, the browser reads the content of every cell before fixing column widths, so large tables can be slow and can shift while loading. `table-layout: fixed` uses only the first row and column definitions.',
    'If you write `<tr>` directly inside `<table>`, the parser inserts a `<tbody>`. A selector such as `table > tr` therefore never matches a table that came from HTML.',
  ],
  syntax: [
    {
      title: 'Complete table structure',
      level: 'beginner',
      language: 'html',
      code: `<table>
  <caption>Batch fees for 2026</caption>
  <thead>
    <tr>
      <th scope="col">Course</th>
      <th scope="col">Fee (₹)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Java Full Stack</th>
      <td>45,000</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <th scope="row">Total</th>
      <td>45,000</td>
    </tr>
  </tfoot>
</table>`,
    },
  ],
  examples: [
    {
      title: 'Exam results with row and column headers',
      level: 'beginner',
      language: 'html',
      filename: 'results.html',
      code: `<table>
  <caption>Semester results</caption>
  <thead>
    <tr>
      <th scope="col">Student</th>
      <th scope="col">Java</th>
      <th scope="col">SQL</th>
    </tr>
  </thead>
  <tbody>
    <tr><th scope="row">Asha</th><td>85</td><td>91</td></tr>
    <tr><th scope="row">Ravi</th><td>78</td><td>66</td></tr>
  </tbody>
</table>

<style>
  table { border-collapse: collapse; }
  caption { text-align: start; font-weight: 700; padding-block: 0.5rem; }
  th, td { border: 1px solid #8a8f98; padding: 0.5rem 0.75rem; }
  td { text-align: end; font-variant-numeric: tabular-nums; }
</style>`,
      output: `Semester results
Student | Java | SQL
Asha    |   85 |  91
Ravi    |   78 |  66

Screen reader, moving right into the last cell of Asha's row: "SQL, 91"`,
      steps: [
        'The caption is announced first, so the user knows what the table contains before entering it.',
        'Student names are `<th scope="row">`, because they label the rest of the row.',
        'When moving between cells, the screen reader announces the header that changed, then the value.',
        '`border-collapse: collapse` merges neighbouring borders into single lines.',
        'Numbers align at the end of the cell with equal-width digits, which makes them easy to compare.',
      ],
    },
    {
      title: 'A timetable with merged cells',
      level: 'intermediate',
      language: 'html',
      filename: 'timetable.html',
      code: `<table>
  <caption>Weekday timetable</caption>
  <thead>
    <tr>
      <th scope="col">Time</th>
      <th scope="col">Monday</th>
      <th scope="col">Tuesday</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">10:00</th>
      <td rowspan="2">Java lab</td>
      <td>HTML</td>
    </tr>
    <tr>
      <th scope="row">11:00</th>
      <td>CSS</td>
    </tr>
    <tr>
      <th scope="row">12:00</th>
      <td colspan="2">Lunch</td>
    </tr>
  </tbody>
</table>`,
      output: `Time  | Monday   | Tuesday
10:00 | Java lab | HTML
11:00 | (same)   | CSS
12:00 | Lunch (both days)`,
      steps: [
        '`rowspan="2"` makes "Java lab" cover the Monday slots for 10:00 and 11:00.',
        'The 11:00 row therefore has only one `<td>`. The browser places it in the next free column, Tuesday.',
        '`colspan="2"` stretches Lunch over both days.',
        'Each row must add up to three columns once spans are counted. Writing an extra cell here would create a fourth column.',
      ],
    },
    {
      title: 'A sortable table in a scrollable region',
      level: 'advanced',
      language: 'html',
      filename: 'sortable.html',
      code: `<div class="scroll" role="region" aria-labelledby="orders-caption" tabindex="0">
  <table id="orders">
    <caption id="orders-caption">Orders</caption>
    <thead>
      <tr>
        <th scope="col" aria-sort="none"><button type="button" data-key="0">Customer</button></th>
        <th scope="col" aria-sort="none"><button type="button" data-key="1" data-type="number">Amount</button></th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Ravi</td><td data-value="1200">₹1,200</td></tr>
      <tr><td>Asha</td><td data-value="950">₹950</td></tr>
      <tr><td>Meera</td><td data-value="10400">₹10,400</td></tr>
    </tbody>
  </table>
</div>

<style>
  .scroll { overflow-x: auto; }
</style>

<script>
  const table = document.getElementById('orders');
  const valueOf = (row, i) => row.cells[i].dataset.value ?? row.cells[i].textContent;

  table.tHead.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const header = button.parentElement;
    const direction = header.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    const index = Number(button.dataset.key);
    const sign = direction === 'ascending' ? 1 : -1;

    const rows = [...table.tBodies[0].rows].sort((a, b) => {
      const x = valueOf(a, index);
      const y = valueOf(b, index);
      return sign * (button.dataset.type === 'number' ? x - y : x.localeCompare(y));
    });
    table.tBodies[0].append(...rows);

    for (const th of table.tHead.rows[0].cells) th.setAttribute('aria-sort', 'none');
    header.setAttribute('aria-sort', direction);
  });
</script>`,
      output: `Click "Amount" once:  Asha ₹950, Ravi ₹1,200, Meera ₹10,400
Click "Amount" again: Meera ₹10,400, Ravi ₹1,200, Asha ₹950`,
      steps: [
        'Each header contains a real button, so sorting works with the keyboard.',
        '`data-value` holds the plain number. Comparing the formatted text would put "₹10,400" before "₹950".',
        '`append` with existing rows moves them, so no elements are recreated.',
        '`aria-sort` tells assistive technology which column is sorted and in which direction.',
        'The wrapper scrolls sideways on phones. `tabindex="0"` lets keyboard users scroll it, and the label explains what it is.',
      ],
    },
  ],
  lineByLine: [
    { code: '<caption>Semester results</caption>', note: 'Must be the first child of `<table>`. It becomes the table\'s accessible name.' },
    { code: '<th scope="row">Asha</th>', note: 'A header for the cells to its side.' },
    { code: '<td rowspan="2">', note: 'Covers two rows. Leave out the covered cell in the next row.' },
    { code: 'aria-sort="ascending"', note: 'Use it on one column header at a time.' },
  ],
  realWorld: [
    'Admin screens, invoices, comparison pages and reports use tables. For large data sets, sorting and paging happen on the server and the table shows one page.',
    'HTML email still uses tables for layout, because some mail clients support little modern CSS. Those tables carry `role="presentation"` so they are not announced as data.',
    'Spreadsheets pasted into content editors often arrive without header cells, so editors need a "header row" option.',
  ],
  mistakes: [
    { mistake: 'Using a table to place page content side by side.', fix: 'Use CSS Grid or Flexbox. Tables are for data.' },
    { mistake: 'Styling `<td>` in bold to look like a header.', fix: 'Use `<th>` with `scope`. Bold text creates no relationship.' },
    { mistake: 'Setting `display: block` on table elements to fit phones.', fix: 'This can remove table semantics. Put the table in a scrollable wrapper instead.' },
    { mistake: 'Leaving extra cells in rows covered by `rowspan`.', fix: 'Count the columns in each row including spans.' },
    { mistake: 'Right-aligning numbers with different numbers of decimals.', fix: 'Use the same precision in the whole column.' },
  ],
  bestPractices: [
    'Give every data table a caption.',
    'Keep tables simple. Two small tables are easier to read than one with several header levels.',
    'Put the unit in the header, such as "Fee (₹)", rather than in every cell.',
    'Use `position: sticky` on header cells in long tables.',
    'Say "None" or "—" with a meaning instead of leaving a cell empty.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between th and td?', answer: '`<th>` is a header cell that labels a row or column, and `<td>` holds data. Besides the bold, centred default style, `<th>` lets screen readers announce the matching header with each value, particularly with `scope`.' },
    { level: 'beginner', question: 'When should you not use a table?', answer: 'Do not use one for page layout or for a simple list. Use a table only when the data has both rows and columns that people compare. Layout belongs to CSS Grid or Flexbox, and a set of label and value pairs is better as a `<dl>`.' },
    { level: 'intermediate', question: 'What do colspan and rowspan do, and what goes wrong with them?', answer: '`colspan` makes a cell cover several columns and `rowspan` several rows. The typical mistake is keeping the covered cells in the markup, which pushes the row out of line. Merged cells also make sorting and screen-reader navigation harder, so use them only when they match the data.' },
    { level: 'intermediate', question: 'Why does the selector "table > tr" not match anything?', answer: 'The HTML parser automatically inserts a `<tbody>` around rows placed directly in a table, so rows are children of `<tbody>`. Use `table tr` or `tbody > tr`. Rows added through DOM methods are not changed this way, which can make the same selector appear to work in some cases.' },
    { level: 'advanced', question: 'What is the difference between table-layout auto and fixed?', answer: 'With `auto`, column widths depend on the content of all cells, so the browser must examine every row. With `fixed` and a set table width, only the column elements and first row count, so rendering is faster and does not shift. The price is that long content may overflow, so handle it with wrapping or `text-overflow`.' },
    { level: 'scenario', question: 'A ten-column table is unusable on phones. What are your options?', answer: 'Start by asking which columns mobile users need and hide or move the rest to a detail page. If all are needed, put the table in a labelled, focusable container with `overflow-x: auto` and make the first column sticky. Turning rows into cards suits looking at single records but prevents comparison, and needs each value labelled again. Avoid changing `display` on table parts without restoring their roles.' },
    { level: 'production', question: 'How would you build a table over five million rows?', answer: 'Never send all the rows. The API supports filtering, sorting on indexed columns and keyset pagination, since large offsets become slow. The UI requests one page, shows loading and error states, and keeps filter, sort and page in the URL so views can be shared. Use an approximate total if counting is expensive, and run exports as background jobs that stream to a file.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Price comparison', task: 'Create a table comparing three phones by price, battery and weight, with a caption and both kinds of header.', expected: 'axe reports no problems, and each value is clear from its headers.' },
    { level: 'intermediate', title: 'Your timetable', task: 'Build your weekly timetable with at least one `rowspan` and one `colspan`.', expected: 'Every row adds up to the same number of columns.' },
    { level: 'advanced', title: 'Improve the sorting', task: 'Extend the sortable table with a date column and a status message that announces the sort.', expected: 'Dates sort in time order, and a screen reader announces each change.' },
  ],
  quiz: [
    { question: 'Where must <caption> be placed?', options: ['Before the table', 'As the first child of the table', 'Inside thead', 'After tbody'], answer: 1, explanation: 'The caption is the first child of the table element. CSS caption-side can move it visually.' },
    { question: 'A row has <td colspan="3"> and one more <td>. How many columns does it fill?', options: ['2', '3', '4', '5'], answer: 2, explanation: 'The first cell covers three columns and the second covers one.' },
    { question: 'Which attribute tells assistive technology that a header labels its row?', options: ['headers="row"', 'scope="row"', 'role="row"', 'for="row"'], answer: 1, explanation: 'scope states whether a th applies to its row or column.' },
  ],
  diagrams: [],
};
