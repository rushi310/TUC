import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'css',
  topicId: 'backgrounds',
  title: 'Backgrounds',
  level: 'beginner',
  minutes: 25,
  summary: 'Background colours, images and gradients: size, position, repetition, several layers at once, and text that stays readable on pictures.',

  definition: [
    'The background is painted behind the content and padding of an element, and by default also under its border. It can have one colour and any number of image layers.',
    'A gradient is an image calculated by the browser. It has no file and stays sharp at any size.',
  ],
  why: [
    'Backgrounds separate areas, guide the eye and add character without extra elements in the HTML.',
    'Use them for decoration. A picture with meaning belongs in an `<img>`, because a background has no alternative text and is missing in most printouts.',
  ],
  internals: [
    'Layers are listed from top to bottom: the first image is closest to the viewer. The colour always lies at the very bottom.',
    '`background-size: cover` scales the image until it fills the box and cuts off the rest. `contain` shows the whole image and may leave empty space.',
    'With percentages in `background-position`, the same point of image and box are lined up. `100% 50%` puts the right edge of the image at the right edge of the box.',
    'The `background` shorthand resets every part that you do not mention, including the colour.',
    'The browser finds background images only after it has matched the CSS with the page, so they load later than `<img>` elements. This can delay the Largest Contentful Paint.',
    'The background of `body` is extended to the whole window if `html` has none.',
  ],
  syntax: [
    {
      title: 'Background properties',
      level: 'beginner',
      language: 'css',
      code: `.hero {
  background-color: #1d2939;                 /* visible until the image arrives */
  background-image: url("/img/campus.webp");
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.a { background: url("/img/dots.svg") 0 0 / 20px 20px repeat; }   /* position / size */
.b { background: linear-gradient(to right, #3538cd, #7a5af8); }
.c { background: radial-gradient(circle at top, #eef2ff, white); }
.d { background: conic-gradient(#116632 0 75%, #e4e7ec 75%); }    /* a pie chart */
.e { background: linear-gradient(red, red) bottom / 100% 2px no-repeat; }

.title { background: linear-gradient(90deg, #3538cd, #b42318); background-clip: text; color: transparent; }`,
    },
  ],
  examples: [
    {
      title: 'Colour, image and gradient',
      level: 'beginner',
      language: 'html',
      filename: 'layers.html',
      code: `<style>
  .card {
    width: 300px;
    padding: 24px;
    color: white;
    background-color: rgb(29, 41, 57);
    background-image: linear-gradient(to bottom, transparent, rgb(0 0 0 / 0.5));
  }
  .reset { background-color: green; background: none; }
</style>

<div class="card">Campus tour</div>
<div class="reset">Where is the green?</div>

<script>
  const s = (selector) => getComputedStyle(document.querySelector(selector));
  console.log('card:', s('.card').backgroundColor, '| layer:', s('.card').backgroundImage.split('(')[0]);
  console.log('reset:', s('.reset').backgroundColor);
</script>`,
      output: `card: rgb(29, 41, 57) | layer: linear-gradient
reset: rgba(0, 0, 0, 0)`,
      steps: [
        'The card has a colour at the bottom and a gradient above it, from transparent to half black.',
        'A gradient is an image, so it belongs to `background-image`.',
        'In the second box, the shorthand `background: none` comes later and resets the colour to transparent.',
        'Write the shorthand first and the single properties after it.',
      ],
    },
    {
      title: 'cover and contain calculated',
      level: 'intermediate',
      language: 'javascript',
      filename: 'cover-contain.mjs',
      code: `function backgroundSize(mode, box, image) {
  const scaleX = box.width / image.width;
  const scaleY = box.height / image.height;
  const scale = mode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);
  return { width: image.width * scale, height: image.height * scale };
}

// center = 50%: half of the free (or negative) space on each side
const offset = (box, image) => ({ x: (box.width - image.width) / 2, y: (box.height - image.height) / 2 });

const box = { width: 800, height: 400 };
const photo = { width: 1000, height: 1000 };

for (const mode of ['cover', 'contain']) {
  const size = backgroundSize(mode, box, photo);
  const { x, y } = offset(box, size);
  console.log(\`\${mode}: \${size.width} × \${size.height}, starts at \${x}, \${y}\`);
}`,
      output: `cover: 800 × 800, starts at 0, -200
contain: 400 × 400, starts at 200, 0`,
      runnable: true,
      steps: [
        'The photo is square and the box is twice as wide as it is high.',
        '`cover` uses the larger scale. The image fills the width, and 200px are cut off at the top and at the bottom.',
        '`contain` uses the smaller scale. The whole image is visible, with 200px of empty space on each side.',
        'If a face near the top is cut off, use `background-position: center top`.',
        '`object-fit` works the same way for `<img>` elements.',
      ],
    },
    {
      title: 'Readable text on any photo',
      level: 'advanced',
      language: 'html',
      filename: 'hero.html',
      code: `<style>
  .hero {
    display: grid;
    align-items: end;
    min-height: 300px;
    padding: 24px;
    color: white;
    background:
      linear-gradient(to top, rgb(0 0 0 / 0.75), rgb(0 0 0 / 0.2)),
      image-set(url("/img/campus.avif") type("image/avif"), url("/img/campus.jpg") type("image/jpeg"))
        center / cover no-repeat,
      rgb(29 41 57);
  }
  @media (forced-colors: active) {
    .hero { border: 1px solid; }
  }
</style>

<section class="hero">
  <h1>Learn on campus</h1>
</section>

<script>
  const s = getComputedStyle(document.querySelector('.hero'));
  console.log('sizes:', s.backgroundSize);
  console.log('positions:', s.backgroundPosition);
  console.log('colour:', s.backgroundColor);
</script>`,
      output: `sizes: auto, cover, auto
positions: 0% 0%, 50% 50%, 0% 0%
colour: rgb(29, 41, 57)`,
      steps: [
        'The background has three layers, so size and position list three values: the gradient on top, the photo, and the colour at the bottom. Only the last layer may contain a colour.',
        'The dark gradient gives white text enough contrast even if the photo is bright.',
        'The colour makes the text readable while the photo is loading or if it fails.',
        '`image-set()` lets the browser choose AVIF or JPEG.',
        'In forced-colours mode, gradients can disappear, so a border keeps the area visible.',
      ],
    },
  ],
  lineByLine: [
    { code: 'center / cover no-repeat', note: 'In the shorthand, size comes after position, separated by a slash.' },
    { code: 'conic-gradient(#116632 0 75%, #e4e7ec 75%)', note: 'Two colour positions without a transition create sharp edges.' },
    { code: 'background-clip: text;', note: 'Paints the background only inside the letters. Give `color` a fallback for forced colours.' },
    { code: 'image-set(…)', note: 'Chooses by format or by pixel density.' },
  ],
  realWorld: [
    'Progress rings and simple pie charts are made with `conic-gradient` and a custom property.',
    'Loading placeholders, called skeletons, use a moving gradient.',
    'If the hero picture is the largest element on the page, many teams use an `<img>` with `object-fit: cover` and high priority instead of a background, because it loads earlier.',
  ],
  mistakes: [
    { mistake: 'Using a background for an image that carries information.', fix: 'Use `<img>` with alternative text.' },
    { mistake: 'Placing text directly on a photo.', fix: 'Add an overlay and check the contrast at the brightest point.' },
    { mistake: 'Setting an image without a colour.', fix: 'Add a similar `background-color` as a fallback.' },
    { mistake: 'Using `background-attachment: fixed` for a parallax effect.', fix: 'It is ignored or slow on many phones. Leave it out.' },
    { mistake: 'Serving a 4000px photo to phones.', fix: 'Use smaller files in media queries, or `<img>` with `srcset`.' },
  ],
  bestPractices: [
    'Give every image background a colour below it.',
    'Prefer gradients and SVG to bitmap files for simple patterns.',
    'Put the overlay in the same `background` property.',
    'Preload the image if it is the largest element at the top.',
    'Test in dark mode and in forced-colours mode.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between background-size: cover and contain?', answer: '`cover` fills the whole box and cuts off parts of the image if the proportions differ. `contain` shows the whole image and may leave part of the box empty or repeat the image there. Both keep the proportions of the image.' },
    { level: 'beginner', question: 'When should you use <img> instead of a background image?', answer: 'Use `<img>` when the picture is part of the content, as with products or diagrams, because it supports alternative text, lazy loading and `srcset`, and can be printed or saved. Use a background for decoration.' },
    { level: 'intermediate', question: 'How do multiple backgrounds work?', answer: 'Separate the layers with commas. The first is on top and the last at the bottom. Only the last layer can include a colour. Each layer has its own size, position and repetition. A typical use is a half-transparent gradient above a photo.' },
    { level: 'intermediate', question: 'Why can a background shorthand delete a colour set earlier?', answer: 'A shorthand sets all its parts. Those not mentioned return to their initial values, so `background: url(x.png)` sets the colour to transparent. Include the colour in the shorthand, or write `background-color` after it.' },
    { level: 'advanced', question: 'How do background images affect loading performance?', answer: 'The browser\'s preload scanner reads the HTML and finds `<img>` early, but background images are found only after the CSS is loaded and matched. A hero background therefore often becomes a late LCP element. Solutions are a preload link with `fetchpriority="high"`, or using an `<img>`. An advantage is that images for rules that match no element are not downloaded.' },
    { level: 'scenario', question: 'A hero section looks good on desktop, but on phones the person in the photo is cut off. What do you do?', answer: 'The box is tall on phones, so `cover` cuts off the sides. Move the focus point with `background-position`, for example `70% center`. If that is not enough, use a separate portrait version in a media query or in a `<picture>` element. For images from a CMS, store a focus point with each image and apply it as `object-position`.' },
    { level: 'production', question: 'How do you guarantee text contrast on images uploaded by editors?', answer: 'Never depend on the image. Put a solid or strongly tinted panel behind the text, or an overlay dark enough for white text even above a pure white image: with black at 60 percent, white text reaches about 5.7:1. Define it once in the hero component so editors cannot turn it off. Test the component with a white and a black image, and check the state in which the image fails.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Pattern', task: 'Create a dotted and a striped background using only gradients.', expected: 'No image files are used, and the pattern stays sharp when zoomed.' },
    { level: 'intermediate', title: 'Progress ring', task: 'Build a ring with `conic-gradient` whose value comes from `--value`.', expected: 'Changing the variable updates the ring, and the number is also available as text.' },
    { level: 'advanced', title: 'Two heroes compared', task: 'Build the same hero with a background and with `<img>`, and measure LCP for both.', expected: 'Numbers on a slow connection and a reasoned recommendation.' },
  ],
  quiz: [
    { question: 'In "background: A, B, C", which layer is on top?', options: ['A', 'B', 'C', 'They are mixed'], answer: 0, explanation: 'The first layer in the list is closest to the viewer.' },
    { question: 'What is a linear-gradient() in CSS terms?', options: ['A colour', 'An image', 'A filter', 'A border'], answer: 1, explanation: 'Gradients are images, so they work in background-image, masks and border images.' },
    { question: 'Where does the size go in the background shorthand?', options: ['Before the URL', 'After the position, following a slash', 'It is not allowed', 'At the very end only'], answer: 1, explanation: 'The pattern is position / size, as in center / cover.' },
  ],
  diagrams: ['css-box-model'],
};
