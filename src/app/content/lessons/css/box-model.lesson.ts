import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'box-model',
  title: 'The CSS Box Model',
  level: 'beginner',
  minutes: 30,
  summary:
    'Every element is a rectangle made of content, padding, border and margin. Knowing exactly how those add up is the foundation of every layout.',

  definition: [
    'The CSS box model describes how the browser sizes every element. Each box has four layers from the inside out: the content area, padding, border and margin.',
    'The `box-sizing` property decides what `width` and `height` refer to. With the default `content-box` they size only the content area; with `border-box` they include padding and border.',
  ],
  why: [
    'Layouts break when you cannot predict an element’s real size. A classic surprise: two columns set to `width: 50%` with `padding: 16px` no longer fit side by side, because padding is added on top of the 50% under `content-box`.',
    'Understanding the box model lets you reason about spacing (padding vs margin), alignment, overflow and why elements wrap. It is also how you read the box-model panel in DevTools to debug any spacing problem.',
  ],
  internals: [
    'During layout, the browser computes a used value for each side of each layer. Under `content-box`, the horizontal space a block occupies is: margin-left + border-left + padding-left + width + padding-right + border-right + margin-right. Under `border-box`, `width` already contains padding and border, so the content width becomes width − padding − border (never below zero).',
    'Percentages for padding and margin (both vertical and horizontal) are calculated from the width of the containing block. Backgrounds paint under the content and padding (and under the border, unless `background-clip` changes it). Margins are always transparent.',
    'Vertical margins of adjacent block boxes in normal flow can collapse: the gap between them is the larger margin, not the sum. Collapsing does not happen in flex or grid containers, for floated or absolutely positioned elements, or when padding/border separates the margins. `display: flow-root` on a parent prevents a child’s margin from collapsing through it.',
    'Inline boxes (e.g. `<span>`) behave differently: `width` and `height` do not apply, and vertical padding and margin do not push surrounding lines apart. `display: inline-block` makes the element respect width, height and vertical spacing while staying in the line.',
  ],
  syntax: [
    {
      title: 'Box model properties',
      level: 'beginner',
      language: 'css',
      code: `.card {
  box-sizing: border-box;      /* width includes padding + border */
  width: 320px;
  padding: 16px 24px;          /* top/bottom 16px, left/right 24px */
  border: 1px solid #d0d7de;
  margin: 0 auto 24px;         /* top 0, centered horizontally, bottom 24px */
}

/* Recommended global reset */
*,
*::before,
*::after {
  box-sizing: border-box;
}`,
    },
  ],
  examples: [
    {
      title: 'content-box vs border-box',
      level: 'beginner',
      language: 'html',
      filename: 'box-sizing.html',
      code: `<style>
  .box {
    width: 300px;
    padding: 16px;
    border: 4px solid steelblue;
    margin: 24px;
  }
  .content { box-sizing: content-box; }
  .border  { box-sizing: border-box; }
</style>

<div class="box content">content-box</div>
<div class="box border">border-box</div>

<script>
  for (const el of document.querySelectorAll('.box')) {
    console.log(el.textContent, '→', el.offsetWidth + 'px');
  }
</script>`,
      output: `content-box → 340px
border-box → 300px`,
      steps: [
        '`offsetWidth` measures content + padding + border (not margin).',
        'content-box: 300 + 16 × 2 + 4 × 2 = 340px.',
        'border-box: the 300px already includes padding and border; the content area shrinks to 300 − 32 − 8 = 260px.',
      ],
    },
    {
      title: 'Margin collapsing and how to stop it',
      level: 'intermediate',
      language: 'css',
      filename: 'collapse.css',
      code: `/* Two siblings: the gap is 32px (the larger margin), not 52px */
.first  { margin-bottom: 20px; }
.second { margin-top: 32px; }

/* Parent/child: the child's top margin "leaks" out of the parent */
.parent { background: #eef; }
.parent > h2 { margin-top: 40px; } /* pushes .parent down instead */

/* Fixes */
.parent.fixed-flow { display: flow-root; } /* new block formatting context */
.parent.fixed-pad  { padding-top: 1px; }    /* padding separates the margins */
.stack {                                    /* or avoid it entirely */
  display: flex;
  flex-direction: column;
  gap: 24px;
}`,
      steps: [
        'Adjacent vertical margins in normal flow collapse into the larger of the two.',
        "A first child's top margin can collapse through its parent if nothing (padding, border, BFC) separates them.",
        '`display: flow-root` creates a block formatting context, which contains the child’s margins.',
        'Modern layouts often use flex/grid with `gap`, where margins never collapse.',
      ],
    },
    {
      title: 'Equal-width responsive columns that never overflow',
      level: 'advanced',
      language: 'css',
      filename: 'columns.css',
      code: `*, *::before, *::after { box-sizing: border-box; }

.columns {
  display: flex;
  gap: 24px;              /* spacing between items without margins */
  padding: 24px;
}

.columns > .col {
  flex: 1 1 0;            /* grow equally from a 0 basis */
  min-width: 0;           /* allow shrinking below content size */
  padding: 16px;
  border: 1px solid #ccd;
  overflow-wrap: anywhere;/* long URLs wrap instead of overflowing */
}`,
      steps: [
        '`border-box` keeps padding and border inside each column’s computed width.',
        '`flex: 1 1 0` divides free space equally, and `gap` handles spacing.',
        'Flex items default to `min-width: auto`, which can prevent shrinking below long content; `min-width: 0` fixes overflow.',
      ],
    },
  ],
  lineByLine: [
    { code: 'box-sizing: border-box;', note: 'Makes `width` mean the visible box width (content + padding + border). Most teams apply it globally.' },
    { code: 'padding: 16px 24px;', note: 'Two values: vertical then horizontal. Padding is inside the border and shows the background.' },
    { code: 'margin: 0 auto 24px;', note: 'Auto horizontal margins centre a block that has a width. Margin is outside the border and transparent.' },
    { code: 'display: flow-root;', note: 'Creates a new block formatting context so child margins do not collapse through the parent.' },
  ],
  realWorld: [
    'Every design system (Angular Material, Bootstrap, Tailwind preflight) ships a `box-sizing: border-box` reset because it makes component sizes predictable.',
    'Spacing tokens: teams define a spacing scale (4, 8, 12, 16, 24, 32…) and use padding for space inside components and `gap` for space between them, avoiding margin-collapse surprises.',
    'Debugging: the DevTools Elements → Computed → box model diagram shows each layer’s size; hovering an element highlights content (blue), padding (green), border and margin (orange).',
  ],
  mistakes: [
    { mistake: 'Setting `width: 100%` plus padding and getting a horizontal scrollbar.', fix: 'Use `box-sizing: border-box`, or remove the fixed width and let block elements fill the line naturally.' },
    { mistake: 'Using margin for internal spacing where a background is needed.', fix: 'Margin is transparent; use padding when the space should show the element’s background.' },
    { mistake: 'Being confused when vertical margins do not add up.', fix: 'Remember margin collapsing in normal flow; use `gap` in flex/grid or padding on the parent.' },
    { mistake: 'Setting width/height or vertical margin on inline elements like `<span>` and seeing no effect.', fix: 'Use `display: inline-block` or `block`.' },
  ],
  bestPractices: [
    'Apply `box-sizing: border-box` globally.',
    'Use padding for space inside a component and `gap` for space between items in flex/grid.',
    'Prefer logical properties (`padding-inline`, `margin-block`) for right-to-left support.',
    'Avoid fixed heights for content containers; let content define height to prevent overflow.',
    'Use a consistent spacing scale via CSS custom properties.',
  ],
  interview: [
    { level: 'beginner', question: 'Explain the CSS box model.', answer: 'Every element is a rectangular box made of four layers: content, padding around the content, a border around the padding, and margin outside the border. The element’s background covers content and padding; margins are transparent. The total space the element takes is the sum of all four layers on each side.' },
    { level: 'beginner', question: 'Difference between padding and margin?', answer: 'Padding is space inside the border, between the border and the content; it shows the element’s background and is part of the clickable area. Margin is space outside the border that separates the element from its neighbours; it is transparent and vertical margins can collapse.' },
    { level: 'intermediate', question: 'What does `box-sizing: border-box` do, and why do most projects use it?', answer: 'It changes `width` and `height` to include padding and border. A 300px wide box stays 300px no matter how much padding you add — the content area shrinks instead. This makes layouts predictable, especially with percentage widths, so it is usually applied to all elements in a global reset.' },
    { level: 'intermediate', question: 'What is margin collapsing?', answer: 'In normal block flow, when two vertical margins touch — between siblings, or between a parent and its first/last child with no padding, border or formatting context in between — they combine into a single margin equal to the larger one. It does not happen for horizontal margins, in flex or grid layouts, or for floated and absolutely positioned elements.' },
    { level: 'advanced', question: 'Why does a flex item with long text overflow its container even with `flex: 1`?', answer: 'Flex items have `min-width: auto` by default, which means they cannot shrink below their minimum content size — for example, a long URL or a wide table. Setting `min-width: 0` (or `overflow: hidden`) lets the item shrink, and `overflow-wrap: anywhere` lets long words break.' },
    { level: 'scenario', question: 'Two cards set to `width: 50%` wrap onto separate lines. How do you debug and fix it?', answer: 'Inspect one card in DevTools and read the box model: padding and border are probably being added to the 50% under `content-box`, so the total exceeds 100%. Inline-block whitespace between elements can also add a few pixels. Fix with `box-sizing: border-box` and, better, switch to `display: flex` or `grid` with `gap`, which removes both problems.' },
    { level: 'production', question: 'A third-party widget looks broken after you add a global `box-sizing: border-box` reset. What is happening and how do you fix it?', answer: 'The widget was sized assuming the default `content-box`, so its declared widths now include padding and border and its content area shrinks. Scope the fix instead of removing the reset: set `box-sizing: content-box` on the widget root. If your reset uses `*, *::before, *::after { box-sizing: inherit }` with `border-box` on `html`, setting the value once on the root makes every descendant inherit it, which is why that form of the reset is friendlier to third-party code. For full isolation, render the widget in shadow DOM or an iframe.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Measure boxes', task: 'Create three boxes with different padding, border and margin. Predict each `offsetWidth` under content-box and border-box, then verify in DevTools.', expected: 'Your predictions match the box-model panel for all six cases.' },
    { level: 'intermediate', title: 'Card component', task: 'Build a profile card with an image, name, role and two buttons using only padding, border, border-radius and gap. It must stay exactly 320px wide.', expected: 'The card measures 320px in DevTools regardless of padding changes.' },
    { level: 'advanced', title: 'Fix the overflow', task: 'Build a three-column flex layout where one column contains a 200-character URL. Reproduce the overflow, then fix it without fixed widths.', expected: 'No horizontal scrollbar at any viewport width from 320px up.' },
  ],
  quiz: [
    { question: 'With box-sizing: content-box, width: 200px, padding: 10px and border: 2px, what is the rendered width?', options: ['200px', '212px', '224px', '220px'], answer: 2, explanation: '200 + 10 × 2 + 2 × 2 = 224px.' },
    { question: 'Which layer shows the element’s background colour?', options: ['Margin only', 'Content and padding', 'Only content', 'Margin and padding'], answer: 1, explanation: 'Backgrounds paint under content and padding (and under the border by default); margins are transparent.' },
    { question: 'In which layout do vertical margins NOT collapse?', options: ['Normal block flow', 'Between siblings', 'Inside a flex container', 'Between a parent and its first child'], answer: 2, explanation: 'Margins of flex and grid items never collapse.' },
  ],
  diagrams: ['css-box-model'],
};
