/**
 * Validates code examples in lessons.
 *   html        parsed with parse5; any HTML parse error fails
 *   css/js/ts   compiled with esbuild; syntax errors fail
 *   ts          in the typescript and angular domains, and everywhere if runnable, also type-checked in strict
 *               mode. "// --- name.ts" lines split an example into files, the last is the entry. Claimed compile
 *               errors are written as "// @ts-expect-error", so a wrong claim fails
 *   angular     examples that import from @angular/ are checked by the Angular compiler with strict templates.
 *               Relative imports that the example does not contain are ignored. Runnable ones are executed by
 *               run-angular-example.mjs, which also performs the actions written in `output`
 *   json        JSON.parse
 *   jsonc       parsed by TypeScript; "// name.json" lines split files; tsconfig options must exist
 *   scss        compiled with Sass; "// --- name.scss" lines split an example into files, the last is the entry
 *   runnable    executed (javascript, typescript, java) or compiled (scss); the result must equal `output`
 * Usage: npm run check:examples [-- <domainId>]
 */
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSync, transformSync } from 'esbuild';
import { parse, parseFragment } from 'parse5';
import { compile, Logger } from 'sass';
import { NgtscProgram } from '@angular/compiler-cli';
import ts from 'typescript';
import { importTs, ROOT } from './content-bundle.mjs';
import { runAngularExample } from './run-angular-example.mjs';

const only = process.argv[2];
const { LESSONS } = await importTs(`export { LESSONS } from './src/app/content/lessons';`);
const failures = [];
const counts = {};

function checkHtml(code, angularTemplate = false) {
  const errors = [];
  const onParseError = (e) => {
    // Snippets may omit the doctype; everything else is a real error.
    if (e.code === 'missing-doctype') return;
    // Angular templates may close a component element itself, as in <router-outlet />.
    const tag = /^<([a-z][\w]*-[\w-]*)/.exec(code.slice(code.lastIndexOf('<', e.startOffset)))?.[1];
    if (angularTemplate && e.code === 'non-void-html-element-start-tag-with-trailing-solidus' && tag) return;
    errors.push(`${e.code} at line ${e.startLine}`);
  };
  const isDocument = /^\s*<(!doctype|html)/i.test(code);
  (isDocument ? parse : parseFragment)(code, { onParseError, sourceCodeLocationInfo: true });
  return errors.join(', ');
}

// Trailing spaces at line ends are invisible in the rendered output, so they are not compared.
const clean = (s) => s.replaceAll('\r\n', '\n').replace(/[ \t]+$/gm, '').trim();

function compileScss(code) {
  const dir = mkdtempSync(join(tmpdir(), 'example-'));
  try {
    const parts = code.split(/^\/\/ --- (\S+\.scss)\n/m);
    const files = parts.length === 1 ? [['main.scss', code]] : [];
    for (let i = 1; i < parts.length; i += 2) files.push([parts[i], parts[i + 1]]);
    for (const [name, text] of files) writeFileSync(join(dir, name), text);
    const warn = (message) => {
      throw new Error(message);
    };
    // Packages such as @angular/material resolve from node_modules, as in an Angular build.
    return compile(join(dir, files.at(-1)[0]), { logger: { ...Logger.silent, warn }, loadPaths: [join(ROOT, 'node_modules')] }).css;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Splits code at `// --- name.ts` (or .js, .mjs, .cjs) lines into [name, text] pairs. The last file is the entry. */
function splitFiles(code) {
  const parts = code.split(/^\/\/ --- (\S+\.(?:tsx?|[cm]?js))\n/m);
  if (parts.length === 1) return [['main.ts', code]];
  const files = [];
  for (let i = 1; i < parts.length; i += 2) files.push([parts[i], parts[i + 1]]);
  return files;
}

/**
 * Type-checks TypeScript examples with the project's compiler in strict mode.
 * Claimed compile errors must be marked with `@ts-expect-error`, so a wrong claim fails too.
 * Returns a map from job to error text.
 */
function typeCheck(jobs) {
  const errors = new Map();
  const compiled = new Map();
  const base = join(ROOT, '__examples__').replaceAll('\\', '/');
  const usesAngular = (job) => /@angular\/|from 'rxjs/.test(job.ex.code);
  for (const angular of [false, true]) {
    const virtual = new Map();
    const owner = new Map();
    for (const job of jobs.filter((j) => usesAngular(j) === angular)) {
      for (const [name, text] of splitFiles(job.ex.code)) {
        const path = `${base}/${job.key}/${job.ex.title.replace(/\W+/g, '-')}/${name}`;
        virtual.set(path, text);
        owner.set(path, job);
      }
    }
    if (!virtual.size) continue;
    const options = {
      strict: true, noEmit: !angular, useDefineForClassFields: !angular, skipLibCheck: true, noImplicitOverride: true,
      target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler, moduleDetection: ts.ModuleDetectionKind.Force,
      lib: ['lib.esnext.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
      types: angular ? ['node', 'vitest/globals'] : ['node'], typeRoots: [join(ROOT, 'node_modules/@types'), join(ROOT, 'node_modules')],
      experimentalDecorators: angular,
    };
    const host = ts.createCompilerHost(options);
    const { fileExists, readFile, getSourceFile, directoryExists } = host;
    const norm = (f) => f.replaceAll('\\', '/');
    host.fileExists = (f) => virtual.has(norm(f)) || fileExists(f);
    host.readFile = (f) => virtual.get(norm(f)) ?? readFile(f);
    host.directoryExists = (d) => [...virtual.keys()].some((f) => f.startsWith(`${norm(d)}/`)) || directoryExists(d);
    host.getSourceFile = (f, language, ...rest) =>
      virtual.has(norm(f)) ? ts.createSourceFile(f, virtual.get(norm(f)), language, true) : getSourceFile(f, language, ...rest);
    const roots = [...virtual.keys()];
    let diagnostics;
    if (angular) {
      const ng = new NgtscProgram(roots, { ...options, strictTemplates: true, strictInjectionParameters: true }, host);
      diagnostics = [
        ...ng.getTsOptionDiagnostics(), ...ng.getNgOptionDiagnostics(), ...ng.getTsSyntacticDiagnostics(),
        ...ng.getTsSemanticDiagnostics(), ...ng.getNgStructuralDiagnostics(), ...ng.getNgSemanticDiagnostics(),
      ];
      const { transformers } = ng.compiler.prepareEmit();
      for (const [path, job] of owner) {
        if (!job.ex.runnable) continue;
        const source = ng.getTsProgram().getSourceFile(path);
        if (!source || source.isDeclarationFile) continue;
        const files = compiled.get(job) ?? new Map();
        compiled.set(job, files);
        ng.getTsProgram().emit(source, (file, text) => files.set(file.split(/[\\/]/).at(-1), text), undefined, false, transformers);
      }
    } else diagnostics = ts.getPreEmitDiagnostics(ts.createProgram(roots, options, host));
    for (const d of diagnostics) {
      // Template errors are reported in a virtual file named after the component's file.
      const file = d.file && norm(d.file.fileName);
      const job = file && (owner.get(file) ?? [...owner].find(([path]) => file.startsWith(path))?.[1]);
      const text = ts.flattenDiagnosticMessageText(d.messageText, ' ');
      if (d.code === 2307 && /module '\.{1,2}\//.test(text) && angular) continue;
      if (!job) {
        console.error('TypeScript:', text);
        continue;
      }
      const line = d.file.getLineAndCharacterOfPosition(d.start).line + 1;
      errors.set(job, `${errors.get(job) ?? ''}\n  ${d.file.fileName.split('/').at(-1)}:${line} TS${d.code} ${text}`);
    }
  }
  return { errors, compiled };
}

/** Parses tsconfig/package.json examples with comments. `// path/name.json` lines start a new file. */
function checkJsonc(code) {
  const parts = code.split(/^\/\/ (\S*\.json)\b.*\n/m);
  const files = parts.length === 1 ? [['tsconfig.json', code]] : [];
  for (let i = 1; i < parts.length; i += 2) files.push([parts[i], parts[i + 1]]);
  const errors = [];
  for (const [name, text] of files) {
    const { config, error } = ts.parseConfigFileTextToJson(name, text);
    if (error) errors.push(error);
    else if (/tsconfig/.test(name)) errors.push(...ts.convertCompilerOptionsFromJson(config.compilerOptions ?? {}, '.', name).errors);
  }
  return errors.map((e) => ts.flattenDiagnosticMessageText(e.messageText, ' ')).join(', ');
}

async function run(example) {
  if (example.language === 'scss') {
    const css = compileScss(example.code);
    return clean(css) === clean(example.output ?? '') ? '' : `output differs. Actual:\n${clean(css)}`;
  }
  const dir = mkdtempSync(join(tmpdir(), 'example-'));
  try {
    if (example.language === 'typescript') {
      writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
      const files = splitFiles(example.code);
      let entry = files.at(-1)[0];
      if (files.length === 1) {
        entry = entry.replace(/\.ts$/, '.js');
        writeFileSync(join(dir, entry), transformSync(files[0][1], { loader: 'ts', target: 'es2022' }).code);
      } else {
        // Several files import each other without extensions ('./colors'), as a bundler resolves them in an
        // Angular project. Bundle them the same way; packages stay external.
        for (const [name, text] of files) writeFileSync(join(dir, name), text);
        buildSync({ entryPoints: [join(dir, entry)], bundle: true, platform: 'node', format: 'esm', target: 'es2022', packages: 'external', outfile: join(dir, 'bundle.mjs'), logLevel: 'silent' });
        entry = 'bundle.mjs';
      }
      const r = await new Promise((resolve) =>
        execFile('node', [entry], { cwd: dir, encoding: 'utf8', timeout: 30_000 }, (error, stdout, stderr) => resolve({ error, stdout, stderr })),
      );
      if (r.error) return `failed (${r.error.code ?? r.error.signal}): ${r.stderr.slice(0, 400)}`;
      return clean(r.stdout) === clean(example.output ?? '') ? '' : `output differs. Actual:\n${clean(r.stdout)}`;
    }
    const javaMain = example.code.match(/public (?:final )?class (\w+)/)?.[1] ?? 'Main';
    const name = example.language === 'java' ? `${javaMain}.java` : example.filename?.endsWith('.mjs') || /^import |\nimport |\bexport |^await |\nawait /.test(example.code) ? 'main.mjs' : 'main.cjs';
    writeFileSync(join(dir, name), example.code);
    const exec = (cmd, args) =>
      new Promise((resolve) =>
        // NODE_PATH lets CommonJS examples require packages the project already installs (for example express),
        // as a learner's project would after `npm install`; ES module examples cannot use NODE_PATH.
        execFile(cmd, args, { cwd: dir, encoding: 'utf8', timeout: 30_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } }, (error, stdout, stderr) =>
          resolve({ error, stdout, stderr }),
        ),
      );
    let r;
    if (example.language === 'java') {
      // Compile and launch like a learner would; single-file source launch uses a different class loader.
      r = await exec('javac', ['-encoding', 'UTF-8', name]);
      if (!r.error) r = await exec('java', ['-Dstdout.encoding=UTF-8', javaMain]);
    } else r = await exec('node', [name]);
    const expectedExit = example.exitCode ?? 0;
    if (expectedExit && r.error?.code === expectedExit) r.error = null;
    else if (expectedExit && !r.error) return `exited with 0, expected ${expectedExit}`;
    if (r.error) return `failed (${r.error.code ?? r.error.signal}): ${r.stderr.slice(0, 400)}`;
    return clean(r.stdout) === clean(example.output ?? '') ? '' : `output differs. Actual:\n${clean(r.stdout)}`;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const jobs = [];
for (const [key, load] of Object.entries(LESSONS)) {
  if (only && !key.startsWith(`${only}/`)) continue;
  const lesson = await load();
  for (const ex of [...lesson.syntax, ...lesson.examples]) jobs.push({ key, ex });
}

// Other domains show TypeScript fragments of larger apps, which cannot be type-checked alone.
const { errors: typeErrors, compiled } = typeCheck(jobs.filter((j) => j.ex.language === 'typescript' && (j.ex.runnable || /^(typescript|angular)\//.test(j.key))));

async function check(job) {
  const { key, ex } = job;
  let error = '';
  let kind = ex.language;
  try {
    if (ex.runnable) {
      kind = `${ex.language} (executed)`;
      if (compiled.has(job) && !typeErrors.has(job)) {
        const r = await runAngularExample(compiled.get(job), splitFiles(ex.code).at(-1)[0].replace(/\.ts$/, '.js'), ex.output, ROOT);
        error = r.error || (clean(r.transcript) === clean(ex.output ?? '') ? '' : `output differs. Actual:\n${r.transcript}`);
      } else if (!typeErrors.has(job)) error = await run(ex);
    } else if (ex.language === 'html') error = checkHtml(ex.code, key.startsWith('angular/'));
    else if (ex.language === 'css') {
      const { warnings } = transformSync(ex.code, { loader: 'css', logLevel: 'silent' });
      error = warnings.map((w) => `${w.text} (line ${w.location?.line})`).join(', ');
    } else if (ex.language === 'scss') compileScss(ex.code);
    else if (ex.language === 'javascript') {
      for (const [, text] of splitFiles(ex.code)) transformSync(text, { loader: 'js', logLevel: 'silent' });
    }
    else if (ex.language === 'typescript') {
      for (const [, text] of splitFiles(ex.code)) {
        transformSync(text, { loader: 'ts', logLevel: 'silent', tsconfigRaw: { compilerOptions: { experimentalDecorators: true } } });
      }
    } else if (ex.language === 'jsonc') error = checkJsonc(ex.code);
    else if (ex.language === 'json') JSON.parse(ex.code);
    else kind = `${ex.language} (not checked)`;
  } catch (e) {
    error = e.message.split('\n').slice(0, 3).join(' ');
  }
  if (typeErrors.has(job)) error = `type errors:${typeErrors.get(job)}\n${error}`;
  counts[kind] = (counts[kind] ?? 0) + 1;
  if (error) failures.push(`${key} — "${ex.title}" [${ex.language}]: ${error}`);
}

// Executed examples start a process each, so leave half the cores free.
const queue = jobs[Symbol.iterator]();
const worker = async () => {
  for (const job of queue) await check(job);
};
await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, worker));
console.log(counts);
for (const f of failures) console.error('FAIL', f);
console.log(failures.length ? `${failures.length} failing examples` : 'All examples passed');
process.exitCode = failures.length ? 1 : 0;
