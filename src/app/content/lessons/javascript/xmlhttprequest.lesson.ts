import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'xmlhttprequest',
  title: 'XMLHttpRequest',
  level: 'intermediate',
  minutes: 20,
  summary: 'The older way to send requests with events, how to read it in existing code, its one remaining strength, and how to replace it.',

  definition: [
    'XMLHttpRequest, XHR for short, is a browser object for HTTP requests. It existed long before `fetch` and works with events instead of promises.',
    'In spite of its name, it can load any kind of data, not only XML. The technique of changing pages with it was called AJAX.',
  ],
  why: [
    'You will meet it in older projects and in libraries such as Axios and jQuery.',
    'It can report the progress of an upload in all browsers. `fetch` cannot do this everywhere yet.',
  ],
  internals: [
    'A request passes through the states 0 to 4, readable in `readyState`: not opened, opened, headers received, loading, done. `readystatechange` is sent at each change.',
    '`load` means that a response has arrived, also with status 404. `error` means a network failure, `timeout` that the limit was exceeded, and `abort` that it was cancelled. `loadend` always comes at the end.',
    'Headers can be set only between `open()` and `send()`.',
    '`responseType = "json"` parses the response. If it is not valid JSON, `response` is `null` without an error.',
    'The third argument `false` of `open` makes the request synchronous. This freezes the page and is considered outdated. In the main thread it must not be used.',
    'XHR does not exist in Node.js or in service workers.',
  ],
  syntax: [
    {
      title: 'A complete request',
      level: 'beginner',
      language: 'javascript',
      code: `const xhr = new XMLHttpRequest();
xhr.open('POST', '/api/courses');                 // prepare, does not send yet
xhr.setRequestHeader('Content-Type', 'application/json');
xhr.responseType = 'json';
xhr.timeout = 5000;                               // milliseconds
xhr.withCredentials = true;                       // cookies to other origins

xhr.onload = () => {
  if (xhr.status >= 200 && xhr.status < 300) console.log(xhr.response);
  else console.log('HTTP', xhr.status);
};
xhr.onerror = () => console.log('no connection');
xhr.ontimeout = () => console.log('too slow');
xhr.upload.onprogress = (e) => console.log(e.loaded, '/', e.total);

xhr.send(JSON.stringify({ title: 'CSS' }));
// xhr.abort();                                   // cancel`,
    },
  ],
  examples: [
    {
      title: 'The states of a request',
      level: 'beginner',
      language: 'html',
      filename: 'states.html',
      code: `<script>
  // A blob address, so that the example works without a server
  const url = URL.createObjectURL(new Blob(['[{"title":"CSS"},{"title":"Java"}]'], { type: 'application/json' }));

  const xhr = new XMLHttpRequest();
  console.log('created:', xhr.readyState);

  xhr.onreadystatechange = () => console.log('state:', xhr.readyState);
  xhr.onload = () => {
    const courses = JSON.parse(xhr.responseText);
    console.log(xhr.status, courses.map((c) => c.title).join(', '));
  };
  xhr.onloadend = () => console.log('finished');

  xhr.open('GET', url);
  xhr.send();
  console.log('sent, the program continues');
</script>`,
      output: `created: 0
state: 1
sent, the program continues
state: 2
state: 3
state: 4
200 CSS, Java
finished`,
      steps: [
        'After `new`, the state is 0. `open()` changes it to 1.',
        '`send()` starts the request. The program does not wait.',
        'State 2 means that headers have arrived, 3 that data is coming, and 4 that it is finished.',
        '`onload` is simpler than checking `readyState === 4`, which you often see in old code.',
      ],
    },
    {
      title: 'Wrapped in a promise',
      level: 'intermediate',
      language: 'html',
      filename: 'promise.html',
      code: `<script>
  function request(method, url, { body, timeout = 5000 } = {}) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, url);
      xhr.responseType = 'json';
      xhr.timeout = timeout;
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300
          ? resolve(xhr.response)
          : reject(new Error('HTTP ' + xhr.status));
      xhr.onerror = () => reject(new Error('network error'));
      xhr.ontimeout = () => reject(new Error('timeout'));
      xhr.send(body ?? null);
    });
  }
  const blobUrl = (text) => URL.createObjectURL(new Blob([text]));

  (async () => {
    const user = await request('GET', blobUrl('{"name":"Asha"}'));
    console.log(user.name);
    console.log('invalid JSON:', await request('GET', blobUrl('<html>')));

    const gone = blobUrl('x');
    URL.revokeObjectURL(gone);
    try {
      await request('GET', gone);
    } catch (error) {
      console.log(error.message);
    }
  })();
</script>`,
      output: `Asha
invalid JSON: null
network error`,
      steps: [
        'The events `load`, `error` and `timeout` lead to `resolve` or `reject`.',
        'Afterwards the request can be used with `await`.',
        'With `responseType = "json"`, invalid JSON silently becomes `null`. This is a trap that `fetch` does not have.',
        'The address that has been withdrawn can no longer be loaded, which counts as a network error.',
      ],
    },
    {
      title: 'Upload with progress',
      level: 'advanced',
      language: 'html',
      filename: 'upload.html',
      code: `<form id="form">
  <label>File <input type="file" name="file" required /></label>
  <button>Upload</button>
  <button type="button" id="cancel" hidden>Cancel</button>
</form>
<label>Progress <progress id="bar" max="1" value="0"></progress></label>
<p role="status" id="message"></p>

<script>
  const form = document.getElementById('form');
  const cancel = document.getElementById('cancel');
  const bar = document.getElementById('bar');
  const message = document.getElementById('message');

  function upload(url, data, { onProgress, signal }) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error('HTTP ' + xhr.status)));
      xhr.onerror = () => reject(new Error('No connection'));
      xhr.onabort = () => reject(new DOMException('Cancelled', 'AbortError'));
      signal.addEventListener('abort', () => xhr.abort(), { once: true });
      xhr.send(data);
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const controller = new AbortController();
    cancel.hidden = false;
    cancel.onclick = () => controller.abort();
    try {
      await upload('/api/files', new FormData(form), {
        onProgress: (share) => { bar.value = share; },
        signal: controller.signal,
      });
      message.textContent = 'Upload finished';
    } catch (error) {
      message.textContent = error.name === 'AbortError' ? 'Cancelled' : 'Failed: ' + error.message;
    } finally {
      cancel.hidden = true;
    }
  });
</script>`,
      output: `While uploading, the bar grows and the Cancel button is visible.
At the end, "Upload finished", "Cancelled" or the error appears and is announced.`,
      steps: [
        'This needs a server with the address `/api/files`.',
        'The progress events of sending are on `xhr.upload`, not on `xhr`.',
        '`lengthComputable` says whether the total size is known.',
        'An `AbortSignal` connects the old object with the modern way of cancelling.',
        'When 100% has been sent, the server may still be working. So show success only at `onload`.',
      ],
    },
  ],
  lineByLine: [
    { code: "xhr.open('GET', url)", note: 'Prepares the request. Nothing is sent yet.' },
    { code: 'xhr.readyState === 4', note: 'Finished. Today `onload` is used for this.' },
    { code: 'xhr.upload.onprogress', note: 'Progress of sending.' },
    { code: 'xhr.status', note: 'Must be checked by you, as with `fetch`.' },
  ],
  realWorld: [
    'Axios uses XHR in the browser by default, so `onUploadProgress` works there.',
    'Angular\'s `HttpClient` can report upload progress with `withXhr()`. The normal variant uses `fetch`. Use `withXhr()` only in the browser, not for server rendering.',
    'Google Maps and Gmail made the technique known from 2004 on, because they changed pages without reloading.',
  ],
  mistakes: [
    { mistake: 'Synchronous requests with `open(…, false)`.', fix: 'They freeze the page. Always work asynchronously.' },
    { mistake: 'Treating `onload` as success.', fix: 'Check `status`.' },
    { mistake: 'Setting headers before `open()`.', fix: 'It throws an error. The order is `open`, headers, `send`.' },
    { mistake: 'Listening for upload progress on `xhr`.', fix: 'Use `xhr.upload`. `xhr.onprogress` reports the download.' },
    { mistake: 'Writing new code with XHR.', fix: 'Use `fetch`, except for upload progress.' },
  ],
  bestPractices: [
    'Wrap existing XHR code in a promise before you replace it.',
    'Always set `timeout`.',
    'Handle `load`, `error`, `timeout` and `abort`.',
    'Replace it step by step with `fetch`, behind one function.',
    'Do not load data synchronously when leaving the page. Use `navigator.sendBeacon`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is XMLHttpRequest?', answer: 'It is the older browser object for sending HTTP requests from JavaScript. You call `open`, set event handlers and then call `send`. Today `fetch` is used for most tasks, but XHR is still found in older code and in libraries.' },
    { level: 'beginner', question: 'What does AJAX mean?', answer: 'Asynchronous JavaScript and XML: loading data in the background and changing only part of the page. It is not a single function but a way of working. Today the data is nearly always JSON, and the tool is mostly `fetch`.' },
    { level: 'intermediate', question: 'What are the readyState values of an XMLHttpRequest?', answer: '0 unsent, 1 opened, 2 headers received, 3 loading and 4 done. At 4 the response is complete or the request has failed, so `status` must also be checked. The events `load` and `error` are easier to use.' },
    { level: 'intermediate', question: 'When would you still choose XHR over fetch?', answer: 'If you need upload progress in all browsers. `xhr.upload.onprogress` gives the bytes sent. With `fetch`, streams as a request body are not supported everywhere. For everything else, `fetch` is clearer. Often a library takes care of the difference.' },
    { level: 'advanced', question: 'Why is synchronous XHR harmful, and where was it used?', answer: 'It blocks the main thread until the response arrives. The page does not react, not even to scrolling or cancelling. It was used to send data when leaving a page, and browsers now block that. `navigator.sendBeacon` or `fetch` with `keepalive: true` replaces it. In web workers it is technically allowed, but seldom useful.' },
    { level: 'scenario', question: 'You take over an app with 80 direct XHR calls. How do you modernise it?', answer: 'First write one function with the same behaviour, such as headers, time limit and error cases, and cover it with tests. Replace the calls by this function in small steps. Then change its inside to `fetch`, with special attention to differences: status checks, invalid JSON, cookies to other origins and upload progress. Release in stages, and watch the error rate.' },
    { level: 'production', question: 'Large uploads often fail on mobile connections. How do you improve this?', answer: 'Divide the file into parts and upload them separately, so that only the failed part is repeated, with a known protocol such as tus or S3 multipart. Use short-lived signed addresses, so that the data goes directly to the storage. Show progress and allow cancelling and continuing. The server checks size, type and checksum, and removes unfinished uploads after some time. Limit parallel parts to about three.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read old code', task: 'Explain a given XHR function with `readyState === 4` line by line.', expected: 'Each state is named, and two missing error cases are found.' },
    { level: 'intermediate', title: 'Replace', task: 'Rewrite three XHR calls with `fetch`.', expected: 'A table shows how each option and event was translated.' },
    { level: 'advanced', title: 'Upload queue', task: 'Upload five files, two at a time, each with its own progress bar and cancel button.', expected: 'A failed file can be repeated without affecting the others.' },
  ],
  quiz: [
    { question: 'Which readyState means that the request is done?', options: ['0', '2', '3', '4'], answer: 3, explanation: 'At 4 the response is complete or the request has failed.' },
    { question: 'Which event reports the progress of an upload?', options: ['xhr.onprogress', 'xhr.upload.onprogress', 'xhr.onload', 'xhr.onsend'], answer: 1, explanation: 'xhr.onprogress is for receiving.' },
    { question: 'What does onload mean?', options: ['The status is 200', 'A response has arrived', 'The request was sent', 'The page is loaded'], answer: 1, explanation: 'The status must still be checked, since 404 also triggers load.' },
  ],
  diagrams: ['rest-request-lifecycle'],
};
