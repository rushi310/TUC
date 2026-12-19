import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'images',
  title: 'Images',
  level: 'beginner',
  minutes: 35,
  summary: 'Adding images that describe themselves, do not make the page jump, and download at the right size for each screen.',

  definition: [
    'The `<img>` element shows an image. `src` is the file address and `alt` is the text alternative, used when the image cannot be seen.',
    'Responsive images give the browser several files to choose from. `srcset` with `sizes` offers the same picture at different widths, and `<picture>` offers different crops or file formats.',
  ],
  why: [
    'Images are often the heaviest part of a page. Sending a 2400-pixel photo to a 400-pixel phone screen wastes data and delays the page.',
    'Text alternatives matter when an image fails to load, when someone uses a screen reader, and when a search engine indexes the page.',
  ],
  internals: [
    'Before the main parser finishes, a preload scanner looks ahead for `<img>` tags and starts downloading. At that point no layout exists, so the browser cannot measure how wide the image will be. `sizes` is your promise about that width.',
    'With `srcset="a-400.jpg 400w, a-800.jpg 800w"` and `sizes="50vw"`, the browser works out the display width, multiplies it by the device pixel ratio and picks a suitable file. The final choice belongs to the browser, which may also use a larger cached copy.',
    '`width` and `height` attributes give the browser the aspect ratio before the file arrives. It reserves that space, so text below does not jump. This is measured as Cumulative Layout Shift.',
    '`loading="lazy"` delays the request until the image is near the viewport. Images needed at first view should not be lazy, because the browser must then wait for layout before requesting them.',
  ],
  syntax: [
    {
      title: 'Image attributes',
      level: 'beginner',
      language: 'html',
      code: `<!-- informative image -->
<img src="/img/lab.jpg" alt="Students soldering circuit boards" width="800" height="533" />

<!-- decorative image: empty alt -->
<img src="/img/divider.svg" alt="" width="600" height="20" />

<!-- image with a caption -->
<figure>
  <img src="/img/sales.png" alt="Bar chart: sales rose from 40 in June to 95 in August" width="640" height="360" />
  <figcaption>Figure 1. Sales, June to August</figcaption>
</figure>`,
    },
  ],
  examples: [
    {
      title: 'A product photo that does not move the page',
      level: 'beginner',
      language: 'html',
      filename: 'product.html',
      code: `<article>
  <h2>Canvas backpack</h2>
  <img src="/img/backpack.jpg"
       alt="Green canvas backpack with two front pockets"
       width="600" height="400" />
  <p>Holds a 15-inch laptop.</p>
</article>

<style>
  img { max-width: 100%; height: auto; }
</style>`,
      output: `Before the file loads: an empty 600 × 400 area (or smaller, in the same 3:2 shape)
After it loads:        the photo fills that area; the paragraph below does not move`,
      steps: [
        'The browser reads `width` and `height` and calculates the ratio 600 / 400 = 1.5.',
        '`max-width: 100%` lets the image shrink on narrow screens.',
        '`height: auto` is needed so the height follows the ratio and the photo is not stretched.',
        'If the file is missing, the alt text is shown in its place.',
      ],
    },
    {
      title: 'One photo, three sizes',
      level: 'intermediate',
      language: 'html',
      filename: 'responsive.html',
      code: `<img
  src="/img/campus-800.jpg"
  srcset="/img/campus-400.jpg 400w,
          /img/campus-800.jpg 800w,
          /img/campus-1600.jpg 1600w"
  sizes="(min-width: 60rem) 50vw, 100vw"
  alt="Campus library at sunset"
  width="1600" height="900"
  loading="lazy"
  decoding="async" />`,
      output: `Phone, 400 px wide, 2x screen     → needs 800 px  → campus-800.jpg
Laptop, 1440 px wide, 1x screen   → needs 720 px  → campus-800.jpg
Monitor, 1920 px wide, 1x screen  → needs 960 px  → campus-1600.jpg`,
      steps: [
        'The `w` number is the real width of each file in pixels.',
        '`sizes` is read left to right. From 60rem (960 px) upwards the image takes half the viewport, otherwise all of it.',
        'On the phone the image is 400 CSS pixels wide, and a 2x screen needs 800 real pixels.',
        'The results show the usual choice. The browser is free to pick another file, for example when data saving is on.',
        'Old browsers ignore `srcset` and use `src`.',
      ],
    },
    {
      title: 'Art direction, modern formats and a fast hero image',
      level: 'advanced',
      language: 'html',
      filename: 'hero.html',
      code: `<picture>
  <source media="(max-width: 40rem)" type="image/avif" srcset="/img/hero-portrait.avif" width="800" height="1000" />
  <source media="(max-width: 40rem)" srcset="/img/hero-portrait.jpg" width="800" height="1000" />
  <source type="image/avif" srcset="/img/hero-1600.avif 1600w, /img/hero-2400.avif 2400w" sizes="100vw" />
  <source type="image/webp" srcset="/img/hero-1600.webp 1600w, /img/hero-2400.webp 2400w" sizes="100vw" />
  <img src="/img/hero-1600.jpg"
       alt="Mentor reviewing code with two students"
       width="1600" height="800"
       fetchpriority="high" />
</picture>`,
      output: `Phone with AVIF support    → hero-portrait.avif
Phone without AVIF         → hero-portrait.jpg
Desktop with AVIF support  → hero-1600.avif or hero-2400.avif
Very old browser           → hero-1600.jpg`,
      steps: [
        'The browser checks each `<source>` from top to bottom and takes the first one whose `media` and `type` both match.',
        'Phones get a portrait crop so the people stay visible. That is art direction, a different picture rather than a smaller one.',
        'The `width` and `height` on the portrait sources give the right ratio for that crop.',
        'The `<img>` is required. It supplies the alt text, the fallback and the element you style.',
        '`fetchpriority="high"` and the absence of `loading="lazy"` help this image arrive early.',
      ],
    },
  ],
  lineByLine: [
    { code: 'alt="Green canvas backpack with two front pockets"', note: 'Say what matters here. Do not begin with "Image of"; it is already announced as an image.' },
    { code: 'alt=""', note: 'Tells assistive technology to skip a decorative image. Leaving `alt` out can cause the file name to be read instead.' },
    { code: 'sizes="(min-width: 60rem) 50vw, 100vw"', note: 'Must describe the real layout. A wrong value downloads the wrong file.' },
    { code: 'fetchpriority="high"', note: 'For the single most important image only.' },
  ],
  realWorld: [
    'Angular\'s `NgOptimizedImage` directive (`ngSrc`) applies these rules: it requires dimensions, lazy-loads by default, generates `srcset` with an image CDN loader and takes `priority` for the hero image.',
    'Image CDNs create each size and format on request from a single original, so teams do not store dozens of files.',
    'The largest element in the first view is often an image, so image work is usually the first step when Largest Contentful Paint is slow.',
  ],
  mistakes: [
    { mistake: 'Leaving out `width` and `height`.', fix: 'Add the real dimensions and set `height: auto` in CSS.' },
    { mistake: 'Adding `loading="lazy"` to the hero image.', fix: 'Lazy-load only images below the first screen.' },
    { mistake: 'Alt text that repeats the file name or is stuffed with keywords.', fix: 'Write what you would say to someone on the phone.' },
    { mistake: 'Putting important text inside an image.', fix: 'Use real text. It can be translated, searched, resized and read aloud.' },
    { mistake: 'Using `srcset` with `w` values but no `sizes`.', fix: 'The default is `100vw`, so small images download far too large.' },
  ],
  bestPractices: [
    'Use SVG for logos and icons, and AVIF or WebP with a JPEG fallback for photos.',
    'Compress photos. Quality around 75 is normally indistinguishable from the original.',
    'For a linked image, the alt text should describe the destination.',
    'For charts, put the main finding in the alt text and the data in a table nearby.',
    'Treat uploaded SVG files as untrusted: they can contain scripts.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the alt attribute for?', answer: 'It is the text alternative for an image. Screen readers read it, browsers show it when the file fails, and search engines use it. Informative images need a short description, and decorative images need `alt=""` so they are skipped.' },
    { level: 'beginner', question: 'Why should you set width and height on images?', answer: 'They give the browser the aspect ratio before the file arrives, so it reserves the correct space. Without them, content jumps when images load, which is annoying and hurts the Cumulative Layout Shift score. With `height: auto` in CSS the image still scales.' },
    { level: 'intermediate', question: 'What is the difference between srcset and the picture element?', answer: '`srcset` with `sizes` offers the same image at several resolutions, and the browser chooses. `<picture>` is for giving instructions: different crops by `media` query or different formats by `type`, where the first matching source is used. For size changes alone, `srcset` is enough.' },
    { level: 'intermediate', question: 'How does loading="lazy" work, and when should you avoid it?', answer: 'The browser postpones the request until the image is close to the viewport. Avoid it for images visible at first load, especially the main one, because the browser must calculate layout before starting the download, which delays Largest Contentful Paint.' },
    { level: 'advanced', question: 'Why does the browser need the sizes attribute when the CSS already sets the image width?', answer: 'The preload scanner chooses image files before CSS has been downloaded and applied, so the layout width is unknown. `sizes` supplies an estimate in the HTML itself. For images with `loading="lazy"`, layout is already known, so newer browsers support `sizes="auto"`.' },
    { level: 'scenario', question: 'A product listing page downloads 18 MB of images on mobile. What would you do?', answer: 'Check in the Network panel how natural sizes compare with displayed sizes. Generate several widths, add `srcset` and accurate `sizes`, and serve AVIF or WebP. Lazy-load everything below the first screen and reduce quality to about 75. Then add a size budget in CI and resize at upload time or through an image CDN, so new images cannot undo the work.' },
    { level: 'production', question: 'How would you handle user-uploaded images safely?', answer: 'Limit file size and pixel dimensions, and verify the type from the file content instead of its extension. Decode and re-encode each image on the server, which removes metadata such as GPS location and hidden payloads. Reject SVG or sanitise it, because it can run scripts. Store files under generated names, serve them from a separate domain with `nosniff`, and process them in a background job with time and memory limits.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Write better alt text', task: 'Choose five images from a news site and write alt text for each in its context.', expected: 'Each is one sentence, and at least one is correctly marked as decorative.' },
    { level: 'intermediate', title: 'Make a photo responsive', task: 'Export one photo at 400, 800 and 1600 pixels and use `srcset` and `sizes`. Check which file loads at different widths.', expected: 'The `currentSrc` property changes as predicted after reloading at each width.' },
    { level: 'advanced', title: 'Fix a slow page', task: 'Run Lighthouse on an image-heavy page you own, apply this lesson and run it again.', expected: 'A before-and-after table of LCP, CLS and total image weight.' },
  ],
  quiz: [
    { question: 'What does 800w mean in srcset?', options: ['Show the image 800 px wide', 'The file is 800 px wide', 'Use it on 800 px screens', 'Compress to 800 KB'], answer: 1, explanation: 'The w descriptor states the real width of the file so the browser can compare candidates.' },
    { question: 'Which image should not use loading="lazy"?', options: ['A footer logo', 'A photo in the tenth article', 'The main banner at the top', 'A thumbnail far down the page'], answer: 2, explanation: 'Lazy loading the first visible image delays its download and slows the largest paint.' },
    { question: 'What happens if a photo in <picture> matches two sources?', options: ['The smaller file is used', 'The first matching source is used', 'The last one is used', 'Both are downloaded'], answer: 1, explanation: 'Sources are checked in order, so put the most specific and most preferred first.' },
  ],
  diagrams: [],
};
