/**
 * Runs an Angular example in jsdom and returns what a learner would see, as text.
 *
 * The example is bundled from JavaScript that the Angular compiler has already produced.
 * If it exports a component named `App`, that component is bootstrapped (with `appConfig`, if exported) and the
 * transcript contains the rendered lines. Otherwise only console output is recorded.
 *
 * Lines of the expected output that start with "→ " are actions. After each one, the lines that are new on the
 * page are added to the transcript:
 *   → click "Add"              a button, link, label or summary, found by its text or aria-label
 *   → type "css" into "Search" a text field, found by its label, aria-label or placeholder
 *   → choose "Java" in "Topic" an option of a select
 *   → press "Enter" in "Name"  a key in a field or button; Enter in a single-line field also submits its form, as in a browser
 *   → leave "Name"             moves focus out of the field
 *   → wait 300 ms
 *   → go back                  browser history
 * Time is simulated: timers, animation frames and dates use a virtual clock, so results do not depend on the speed
 * of the computer. Each action takes 50 ms, and "wait" takes the stated time. An example without a component runs
 * until no timers are left, for at most one virtual minute.
 * In the transcript a button is [Text], a field is [value], a checkbox [x] or [ ].
 */
import { build } from 'esbuild';
import { JSDOM, VirtualConsole } from 'jsdom';
import { inspect } from 'node:util';

const BLOCK = new Set(
  'ADDRESS ARTICLE ASIDE BLOCKQUOTE BODY DD DETAILS DIALOG DIV DL DT FIELDSET FIGCAPTION FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER HR LEGEND LI MAIN NAV OL P PRE SECTION SUMMARY TABLE TBODY THEAD TR UL'.split(' '),
);

function textOf(root) {
  let out = '';
  const visit = (node) => {
    if (node.nodeType === 3) {
      out += node.data.replace(/\s+/g, ' ');
      return;
    }
    if (node.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE)$/.test(node.tagName) || node.hidden) return;
    const { tagName } = node;
    if (tagName === 'BR') out += '\n';
    else if (tagName === 'IMG') out += `(image: ${node.alt})`;
    else if (tagName === 'INPUT' && /^(checkbox|radio)$/.test(node.type)) out += node.checked ? ' [x] ' : ' [ ] ';
    else if (tagName === 'INPUT' || tagName === 'TEXTAREA') out += ` [${node.value}] `;
    else if (tagName === 'SELECT') out += ` [${node.selectedOptions[0]?.textContent.trim() ?? ''}] `;
    else if (tagName === 'BUTTON') out += ` [${node.textContent.replace(/\s+/g, ' ').trim() || node.getAttribute('aria-label')}]${node.disabled ? ' (disabled)' : ''} `;
    else {
      const block = BLOCK.has(tagName);
      if (block) out += '\n';
      node.childNodes.forEach(visit);
      if (block) out += '\n';
      else if (/^T[DH]$/.test(tagName)) out += ' ';
    }
  };
  visit(root);
  return out.split('\n').map((line) => line.replace(/ +/g, ' ').trim()).filter(Boolean);
}

/** Lines of `now` that were not there before, respecting repeated lines. */
function added(before, now) {
  const rest = [...before];
  return now.filter((line) => {
    const i = rest.indexOf(line);
    if (i < 0) return true;
    rest.splice(i, 1);
    return false;
  });
}

/** Replaces timers and dates of the window with a clock that moves only through `advance`. */
function virtualClock(window, onError) {
  const start = Date.now();
  const timers = new Map();
  let now = 0;
  let lastId = 0;
  const add = (callback, delay, args, every) => {
    const id = ++lastId;
    timers.set(id, { at: now + Math.max(0, Number(delay) || 0), callback, args, every });
    return id;
  };
  const clear = (id) => void timers.delete(id);
  window.setTimeout = (callback, delay, ...args) => add(callback, delay, args);
  window.setInterval = (callback, delay, ...args) => add(callback, delay, args, Math.max(1, Number(delay) || 0));
  window.requestAnimationFrame = (callback) => add(() => callback(now), 16, []);
  window.requestIdleCallback = (callback) => add(() => callback({ didTimeout: false, timeRemaining: () => 50 }), 1, []);
  window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = window.cancelIdleCallback = clear;
  window.performance.now = () => now;
  window.eval(`(time) => {
    const RealDate = Date;
    globalThis.Date = class Date extends RealDate {
      constructor(...args) { if (args.length) super(...args); else super(time()); }
      static now() { return time(); }
    };
  }`)(() => start + now);

  // Promises, and jsdom's own tasks such as history navigation, run in real time.
  const flush = async () => {
    for (let i = 0; i < 5; i++) await new Promise((done) => setImmediate(done));
  };
  const advance = async (duration) => {
    const end = now + duration;
    await new Promise((done) => setTimeout(done, 1));
    await flush();
    for (;;) {
      const next = [...timers].filter(([, t]) => t.at <= end).sort(([a, x], [b, y]) => x.at - y.at || a - b)[0];
      if (!next) break;
      const [id, timer] = next;
      now = Math.max(now, timer.at);
      if (timer.every) timer.at += timer.every;
      else timers.delete(id);
      try {
        timer.callback(...timer.args);
      } catch (e) {
        onError(e);
      }
      await flush();
    }
    now = end;
  };
  advance.pending = () => timers.size > 0;
  return advance;
}

function act(window, action, advance) {
  const { document } = window;
  const name = (el) => (el.getAttribute('aria-label') ?? el.textContent).replace(/\s+/g, ' ').trim();
  const only = (found, what) => {
    if (!found) throw new Error(`Action "${action}": no ${what}`);
    return found;
  };
  const field = (label) => {
    const fields = [...document.querySelectorAll('input, textarea, select')];
    const matches = (el) =>
      el.getAttribute('aria-label') === label || el.placeholder === label ||
      [...(el.labels ?? [])].some((l) => [...l.childNodes].filter((n) => !n.contains(el)).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim() === label);
    return only(fields.find(matches), `field "${label}"`);
  };
  const fire = (el, Type, type, init = {}) => el.dispatchEvent(new window[Type](type, { bubbles: true, cancelable: true, ...init }));

  let m;
  if ((m = /^click "(.+)"$/.exec(action))) {
    only([...document.querySelectorAll('button, a, summary, label, [role=button], [role=tab]')].find((el) => name(el) === m[1]), `"${m[1]}"`).click();
  } else if ((m = /^type "(.*)" into "(.+)"$/.exec(action))) {
    const el = field(m[2]);
    el.focus();
    el.value = m[1];
    fire(el, 'InputEvent', 'input');
    fire(el, 'Event', 'change');
  } else if ((m = /^choose "(.+)" in "(.+)"$/.exec(action))) {
    const el = field(m[2]);
    el.selectedIndex = [...el.options].findIndex((o) => o.textContent.trim() === m[1]);
    only(el.selectedIndex >= 0, `option "${m[1]}"`);
    fire(el, 'Event', 'input');
    fire(el, 'Event', 'change');
  } else if ((m = /^press "(.+)" in "(.+)"$/.exec(action))) {
    // Keys also go to buttons and tabs, as in arrow-key navigation between tabs.
    const button = [...document.querySelectorAll('button, [role=button], [role=tab]')].find((b) => name(b) === m[2]);
    const el = button ?? field(m[2]);
    button?.focus();
    const notCancelled = fire(el, 'KeyboardEvent', 'keydown', { key: m[1] });
    // Implicit submission, which browsers perform and jsdom does not: Enter in a single-line field submits its form.
    if (notCancelled && m[1] === 'Enter' && el.tagName === 'INPUT' && el.form) {
      const submitter = el.form.querySelector('button:not([type]), button[type=submit], input[type=submit]');
      if (submitter) submitter.click();
      else if (el.form.querySelectorAll('input').length === 1) el.form.requestSubmit();
    }
    fire(el, 'KeyboardEvent', 'keyup', { key: m[1] });
  } else if ((m = /^leave "(.+)"$/.exec(action))) {
    const el = field(m[1]);
    el.focus();
    el.blur();
  } else if (action === 'go back') window.history.back();
  else if ((m = /^wait (\d+) ms$/.exec(action))) return advance(Number(m[1]));
  else throw new Error(`Unknown action "${action}"`);
}

/**
 * @param files Map from file name ("main.js") to compiled JavaScript. `entry` names the file to run.
 * @param expected The example's `output`, which supplies the actions.
 */
export async function runAngularExample(files, entry, expected, root) {
  const { outputFiles } = await build({
    stdin: {
      contents: `import '@angular/compiler';
        import { bootstrapApplication } from '@angular/platform-browser';
        import { reflectComponentType } from '@angular/core';
        window.__run = async () => {
          const { App, appConfig } = await import('example:${entry}');
          if (!App) return;
          document.body.append(document.createElement(reflectComponentType(App).selector));
          return bootstrapApplication(App, appConfig);
        };`,
      resolveDir: root,
    },
    bundle: true, write: false, format: 'iife', target: 'es2022', logLevel: 'silent',
    plugins: [{
      name: 'example',
      setup(b) {
        b.onResolve({ filter: /^example:/ }, ({ path }) => ({ path: path.slice(8), namespace: 'example' }));
        b.onResolve({ filter: /^\./, namespace: 'example' }, ({ path }) => ({ path: path.replace(/^\.\//, '').replace(/(\.js)?$/, '.js'), namespace: 'example' }));
        b.onLoad({ filter: /.*/, namespace: 'example' }, ({ path }) =>
          files.has(path) ? { contents: files.get(path), resolveDir: root } : { errors: [{ text: `The example has no file ${path}` }] });
      },
    }],
  });

  const transcript = [];
  const errors = [];
  let hasApp = false;
  let recording = true;
  const virtualConsole = new VirtualConsole();
  const log = (...args) => {
    const text = args.map((a) => (typeof a === 'string' ? a : inspect(a))).join(' ');
    // Angular announces development mode and hydration hints; a learner's own output matters here.
    if (recording && !/^Angular is running in development mode/.test(text)) transcript.push(hasApp ? `console: ${text}` : text);
  };
  for (const level of ['log', 'info', 'warn']) virtualConsole.on(level, log);
  virtualConsole.on('error', (...args) => {
    if (args[0] === 'ERROR') errors.push(String(args[1]?.stack ?? args[1]));
    else log(...args);
  });
  virtualConsole.on('jsdomError', (e) => errors.push(String(e.cause?.stack ?? e.stack ?? e)));

  const dom = new JSDOM('<!doctype html><html lang="en"><head><base href="/"></head><body></body></html>', {
    url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole,
  });
  const { window } = dom;
  Object.assign(window, { structuredClone, TextEncoder, TextDecoder });
  window.scrollTo = () => {};
  // jsdom runs no CSS animations; with this, Angular still calls animate.enter/leave and waits for animationComplete.
  window.Element.prototype.getAnimations = () => [];
  const advance = virtualClock(window, (e) => errors.push(String(e?.stack ?? e)));
  try {
    window.eval(outputFiles[0].text);
    hasApp = [...files.values()].some((code) => /export (class App\b|\{[^}]*\bApp\b)/.test(code));
    let started = false;
    const running = window.__run().finally(() => (started = true));
    running.catch(() => {});
    while (!started) await advance(1); // starting may itself wait for timers, for example in an app initializer
    const app = await running;
    const settle = () => advance(50);
    await settle();
    let page = app ? textOf(window.document.body) : [];
    transcript.push(...page);
    for (const action of [...(expected ?? '').matchAll(/^→ (.+)$/gm)].map((m) => m[1].trim())) {
      transcript.push(`→ ${action}`);
      const length = transcript.length;
      await act(window, action, advance);
      if (!/^wait /.test(action)) await settle(); // a wait takes exactly the stated time
      const now = app ? textOf(window.document.body) : [];
      transcript.push(...added(page, now));
      if (transcript.length === length) transcript.push('(no change)');
      page = now;
    }
    // A script without a component ends when its timers have run, as it would in Node (at most one virtual minute).
    if (!app) for (let t = 0; t < 60_000 && advance.pending(); t += 100) await advance(100);
    recording = false; // what happens during shutdown is not part of the example
    app?.destroy();
  } catch (e) {
    errors.push(String(e?.stack ?? e));
  } finally {
    window.close();
  }
  return { transcript: transcript.join('\n'), error: errors.map((e) => e.slice(0, 500)).join('\n') };
}
