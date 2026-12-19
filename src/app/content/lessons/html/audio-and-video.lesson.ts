import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'html',
  topicId: 'audio-and-video',
  title: 'Audio and Video',
  level: 'beginner',
  minutes: 30,
  summary: 'Playing media with native elements: sources and formats, captions, autoplay rules, and loading video without slowing the page.',

  definition: [
    '`<video>` and `<audio>` embed media that the browser plays itself, without a plugin. The `controls` attribute shows the browser\'s own play, volume and timeline controls.',
    'Inside them, `<source>` lists files in different formats, and `<track>` adds timed text such as captions.',
  ],
  why: [
    'Media once needed plugins such as Flash, which were insecure and did not work on phones. Native elements work everywhere, support the keyboard and can be controlled from JavaScript.',
    'Captions help deaf and hard-of-hearing people, and also anyone in a noisy train or a quiet office, or anyone watching in a second language.',
  ],
  internals: [
    'A media file is a container, such as MP4 or WebM, holding streams compressed with codecs, such as H.264 or AV1 for video and AAC or Opus for audio. A browser must support both the container and the codecs.',
    'The browser checks `<source>` elements in order and uses the first one it can play. The `type` attribute lets it skip a format without downloading anything.',
    'Servers deliver media in pieces. The browser asks for byte ranges with the `Range` header and gets status 206 (Partial Content). Without range support, seeking forwards fails or requires downloading everything first.',
    '`preload` is a hint: `none` downloads nothing, `metadata` only the duration and dimensions, and `auto` allows more. Autoplay with sound is generally blocked until the user has interacted with the site. Muted autoplay is usually allowed, and `play()` returns a promise that rejects if it is blocked.',
  ],
  syntax: [
    {
      title: 'Media elements',
      level: 'beginner',
      language: 'html',
      code: `<video controls width="1280" height="720" poster="/img/intro.jpg" preload="metadata">
  <source src="/media/intro.webm" type="video/webm" />
  <source src="/media/intro.mp4" type="video/mp4" />
  <track kind="captions" src="/media/intro.en.vtt" srclang="en" label="English" default />
  <p>Your browser cannot play this video. <a href="/media/intro.mp4">Download it</a>.</p>
</video>

<audio controls preload="none" src="/media/podcast-12.mp3"></audio>`,
    },
  ],
  examples: [
    {
      title: 'A lesson video with captions',
      level: 'beginner',
      language: 'html',
      filename: 'lesson.html',
      code: `<figure>
  <video controls width="960" height="540" poster="/img/flexbox.jpg" preload="metadata">
    <source src="/media/flexbox.mp4" type="video/mp4" />
    <track kind="captions" src="/media/flexbox.en.vtt" srclang="en" label="English" default />
  </video>
  <figcaption>Flexbox in five minutes. <a href="/transcripts/flexbox.html">Read the transcript</a></figcaption>
</figure>

<style>
  video { max-width: 100%; height: auto; }
</style>`,
      output: `The poster image is shown with play controls
Pressing play starts the video with English captions
The duration is visible before playing`,
      steps: [
        '`preload="metadata"` fetches just enough to show the duration.',
        '`poster` is displayed until playback starts, so the area is not black.',
        '`default` switches the captions on. Users can turn them off in the controls.',
        'The transcript helps people who prefer reading, and makes the content searchable.',
      ],
    },
    {
      title: 'Writing and checking a WebVTT caption file',
      level: 'intermediate',
      language: 'javascript',
      filename: 'check-vtt.mjs',
      code: `const vtt = \`WEBVTT

00:00:00.500 --> 00:00:03.000
Welcome to the Flexbox lesson.

00:00:03.200 --> 00:00:06.000
[keyboard typing]

00:00:05.500 --> 00:00:09.000
First, set display to flex.\`;

const seconds = (t) => t.split(':').reduce((total, part) => total * 60 + Number(part), 0);

const cues = [...vtt.matchAll(/(\\S+) --> (\\S+)\\n(.+)/g)].map(([, start, end, text]) => ({
  start: seconds(start),
  end: seconds(end),
  text,
}));

console.log('valid header:', vtt.startsWith('WEBVTT'));
cues.forEach((cue, i) => {
  const overlaps = i > 0 && cue.start < cues[i - 1].end;
  console.log(cue.start, cue.end, cue.text + (overlaps ? '  <- overlaps previous cue' : ''));
});`,
      output: `valid header: true
0.5 3 Welcome to the Flexbox lesson.
3.2 6 [keyboard typing]
5.5 9 First, set display to flex.  <- overlaps previous cue`,
      runnable: true,
      steps: [
        'A caption file must start with `WEBVTT`, followed by a blank line. Otherwise the browser ignores it.',
        'Each cue has a start time, an end time and the text.',
        'Captions include important sounds in brackets, not only speech.',
        'Overlapping cues are valid but both show at once, which is hard to read. Here the third cue should begin at 6.0.',
      ],
    },
    {
      title: 'A background clip that respects user settings',
      level: 'advanced',
      language: 'html',
      filename: 'background-video.html',
      code: `<section class="hero">
  <video id="bg" muted loop playsinline preload="none" poster="/img/campus.jpg"
         width="1600" height="900" aria-hidden="true" tabindex="-1">
    <source src="/media/campus-720.mp4" type="video/mp4" />
  </video>
  <button type="button" id="toggle">Play background</button>
  <h1>Learn by building</h1>
</section>

<script>
  const video = document.getElementById('bg');
  const toggle = document.getElementById('toggle');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection?.saveData === true;

  const label = () => (toggle.textContent = video.paused ? 'Play background' : 'Pause background');
  video.addEventListener('play', label);
  video.addEventListener('pause', label);

  async function start() {
    try {
      await video.play();
    } catch (error) {
      console.log('Not playing:', error.name); // the poster stays visible
    }
  }

  toggle.addEventListener('click', () => (video.paused ? start() : video.pause()));
  if (!calm && !saveData) start();
</script>`,
      output: `Normal settings:       the clip plays silently; the button says "Pause background"
Reduced motion on:     only the poster is shown; the button says "Play background"
Autoplay blocked:      Not playing: NotAllowedError`,
      steps: [
        '`muted` makes automatic playback acceptable to browsers, and `playsinline` stops iPhones from opening full screen.',
        'The script checks the reduced-motion and data-saving preferences first. `navigator.connection` does not exist in every browser, hence the `?.`.',
        '`play()` returns a promise. Catching a rejection avoids an uncaught error.',
        'A pause button is required: WCAG 2.2.2 asks for a way to stop motion that lasts longer than five seconds.',
        'The button text follows the `play` and `pause` events, so it is right even if the browser pauses the video itself.',
      ],
    },
  ],
  lineByLine: [
    { code: '<track kind="captions" … default />', note: '`captions` includes sounds. `subtitles` is for translating speech.' },
    { code: 'type="video/webm"', note: 'Lets the browser skip unsupported formats. You can add `codecs="…"` for more precision.' },
    { code: 'preload="none"', note: 'Best for pages with many players. Nothing downloads until play is pressed.' },
    { code: 'await video.play()', note: 'Rejects with `NotAllowedError` when autoplay is blocked.' },
  ],
  realWorld: [
    'Streaming services use HLS or DASH. The video is cut into short segments at several qualities, and the player switches as the connection changes. Many browsers need a library such as hls.js for this.',
    'Short silent clips as MP4 or WebM replace animated GIFs and are often many times smaller.',
    'Many sites show only a thumbnail for a YouTube video and load the real player on click, which avoids a large script download.',
  ],
  mistakes: [
    { mistake: 'Autoplaying media with sound.', fix: 'Let the user start it. Browsers block it in most cases anyway.' },
    { mistake: 'Publishing speech without captions.', fix: 'Add a `<track>`. Correct automatically generated captions before publishing.' },
    { mistake: 'Leaving out `controls` and offering nothing else.', fix: 'Add `controls`, or build complete accessible controls.' },
    { mistake: 'Serving captions from another origin without CORS.', fix: 'Set the `crossorigin` attribute and the matching CORS header, or the track will not load.' },
    { mistake: 'Committing large videos to the Git repository.', fix: 'Use object storage with a CDN that supports range requests.' },
  ],
  bestPractices: [
    'Offer MP4 with H.264 for compatibility, and list smaller modern formats first.',
    'Set `width` and `height` to prevent layout shift.',
    'Use `preload="metadata"` or `none` unless playback is almost certain.',
    'Provide captions and a transcript for every spoken recording.',
    'Set a poster image. It may be the largest element in the first view.',
  ],
  interview: [
    { level: 'beginner', question: 'Why would you list more than one source in a video element?', answer: 'Browsers support different formats. The browser goes through the `<source>` elements in order and plays the first one it supports, so you can place a smaller modern format such as WebM first and MP4 with H.264 as the widely supported fallback.' },
    { level: 'beginner', question: 'What are captions and how do you add them?', answer: 'Captions are timed text showing speech and important sounds. Create a WebVTT file and reference it with `<track kind="captions" src="file.vtt" srclang="en" label="English">`. Subtitles are similar but normally translate only the speech.' },
    { level: 'intermediate', question: 'Why does my video not autoplay?', answer: 'Browsers block autoplay with sound until the user has interacted with the site. Add `muted`, and `playsinline` on iOS. Even then it can be blocked by low-power or data-saving modes, so handle the promise returned by `play()` and show a play button if it rejects.' },
    { level: 'intermediate', question: 'What is the difference between a container and a codec?', answer: 'The container is the file format that packages streams together, such as MP4 or WebM. The codec is the method used to compress each stream, such as H.264, AV1 or Opus. A file can have the extension .mp4 and still fail to play, because the browser does not support the codec inside it.' },
    { level: 'advanced', question: 'What is needed on the server for seeking to work?', answer: 'Support for HTTP range requests. The browser sends `Range: bytes=…` and the server answers 206 with `Content-Range`. For MP4 the metadata block (moov atom) should also be at the start of the file, the "fast start" option, so playback can begin before the whole file is available.' },
    { level: 'scenario', question: 'A page with 30 embedded videos takes 20 seconds to load. What would you change?', answer: 'Show a poster with a play button and set `preload="none"` for native videos. For third-party players, use a lightweight thumbnail and insert the iframe on click, since each player loads its own scripts. Lazy-load the thumbnails, give every player fixed dimensions, and consider paging the list. Measure total requests before and after.' },
    { level: 'production', question: 'How would you design video delivery for a learning platform?', answer: 'Upload originals to object storage with signed URLs. A queue triggers transcoding into several qualities as HLS or DASH segments plus thumbnails and draft captions. Serve segments through a CDN, and use short-lived signed URLs or cookies for paid content. Save watch position periodically rather than on every time update. Track start-up time, rebuffering and errors, and consider a managed service, because transcoding is costly to operate.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Publish a clip', task: 'Record a 30-second video and embed it with controls, a poster and correct dimensions.', expected: 'The page does not shift while loading, and the video works with the keyboard.' },
    { level: 'intermediate', title: 'Caption it', task: 'Write a WebVTT file for your clip, including one non-speech sound.', expected: 'Captions appear in time with the speech and can be turned off.' },
    { level: 'advanced', title: 'Custom controls', task: 'Build play, mute and seek controls using buttons and a range input with the media API.', expected: 'Every control has a label, works by keyboard and matches the real state of the video.' },
  ],
  quiz: [
    { question: 'Which attribute usually makes autoplay acceptable to browsers?', options: ['controls', 'loop', 'muted', 'poster'], answer: 2, explanation: 'Autoplay with sound is generally blocked, while muted playback is normally allowed.' },
    { question: 'How must a WebVTT file begin?', options: ['With the first timestamp', 'With WEBVTT', 'With <vtt>', 'With a language code'], answer: 1, explanation: 'The header line WEBVTT is required; without it the browser rejects the file.' },
    { question: 'Which HTTP status is returned for a range request while seeking?', options: ['200', '206', '301', '304'], answer: 1, explanation: '206 Partial Content carries only the requested bytes.' },
  ],
  diagrams: [],
};
