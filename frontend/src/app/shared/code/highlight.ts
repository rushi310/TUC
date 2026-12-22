import { CodeLanguage } from '../../core/models/curriculum.models';

export type TokenType = 'keyword' | 'string' | 'number' | 'comment' | 'function' | 'type' | 'tag' | 'attr' | 'punct' | 'plain';

export interface Token {
  type: TokenType;
  value: string;
}

const JS_KEYWORDS =
  'abstract as async await break case catch class const constructor continue debugger declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface keyof let new null of override private protected public readonly return satisfies set static super switch this throw true try type typeof undefined var void while with yield';
const JAVA_KEYWORDS =
  'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new null package permits private protected public record return sealed short static strictfp super switch synchronized this throw throws transient true false try var void volatile while yield';
const SQL_KEYWORDS =
  'select from where and or not insert into values update set delete create table primary key foreign references join inner left right full outer on group by order having limit offset as distinct index unique null is in exists between like union all with begin commit rollback transaction case when then else end count sum avg min max default constraint check alter drop view';
const BASH_KEYWORDS = 'if then else fi for do done while in case esac function export echo cd npm npx node ng java javac mvn git docker kubectl curl sudo';
const CSS_KEYWORDS = 'important media supports layer container keyframes from to and not only screen';

interface LangSpec {
  keywords: Set<string>;
  lineComment?: string;
  blockComment?: [string, string];
  strings: string[];
  markup?: boolean;
  types?: boolean;
  caseInsensitive?: boolean;
}

const specs: Partial<Record<CodeLanguage, LangSpec>> = {
  javascript: { keywords: words(JS_KEYWORDS), lineComment: '//', blockComment: ['/*', '*/'], strings: ['"', "'", '`'], types: true },
  typescript: { keywords: words(JS_KEYWORDS + ' string number boolean any unknown never object symbol bigint'), lineComment: '//', blockComment: ['/*', '*/'], strings: ['"', "'", '`'], types: true },
  java: { keywords: words(JAVA_KEYWORDS), lineComment: '//', blockComment: ['/*', '*/'], strings: ['"', "'"], types: true },
  sql: { keywords: words(SQL_KEYWORDS), lineComment: '--', blockComment: ['/*', '*/'], strings: ["'"], caseInsensitive: true },
  bash: { keywords: words(BASH_KEYWORDS), lineComment: '#', strings: ['"', "'"] },
  yaml: { keywords: words('true false null'), lineComment: '#', strings: ['"', "'"] },
  json: { keywords: words('true false null'), strings: ['"'] },
  jsonc: { keywords: words('true false null'), lineComment: '//', blockComment: ['/*', '*/'], strings: ['"'] },
  css: { keywords: words(CSS_KEYWORDS), blockComment: ['/*', '*/'], strings: ['"', "'"] },
  scss: { keywords: words(CSS_KEYWORDS + ' use forward mixin include extend if else each for'), lineComment: '//', blockComment: ['/*', '*/'], strings: ['"', "'"] },
  html: { keywords: new Set(), blockComment: ['<!--', '-->'], strings: ['"', "'"], markup: true },
  xml: { keywords: new Set(), blockComment: ['<!--', '-->'], strings: ['"', "'"], markup: true },
};

function words(list: string): Set<string> {
  return new Set(list.split(/\s+/));
}

/**
 * Small, dependency-free tokenizer good enough for teaching snippets. It is deliberately
 * conservative: anything it does not recognise is emitted as plain text, never dropped.
 */
export function highlight(code: string, language: CodeLanguage): Token[] {
  const spec = specs[language];
  if (!spec) {
    return [{ type: 'plain', value: code }];
  }
  return spec.markup ? tokenizeMarkup(code, spec) : tokenizeCode(code, spec, language);
}

function tokenizeCode(code: string, spec: LangSpec, language: CodeLanguage): Token[] {
  const out: Token[] = [];
  let i = 0;
  let plain = '';
  const flush = () => {
    if (plain) {
      out.push({ type: 'plain', value: plain });
      plain = '';
    }
  };
  const isCss = language === 'css' || language === 'scss';

  while (i < code.length) {
    const rest = code.slice(i);
    const ch = code[i];

    if (spec.lineComment && rest.startsWith(spec.lineComment) && !(language === 'bash' && i > 0 && code[i - 1] === '$')) {
      const end = code.indexOf('\n', i);
      const stop = end === -1 ? code.length : end;
      flush();
      out.push({ type: 'comment', value: code.slice(i, stop) });
      i = stop;
      continue;
    }
    if (spec.blockComment && rest.startsWith(spec.blockComment[0])) {
      const end = code.indexOf(spec.blockComment[1], i + spec.blockComment[0].length);
      const stop = end === -1 ? code.length : end + spec.blockComment[1].length;
      flush();
      out.push({ type: 'comment', value: code.slice(i, stop) });
      i = stop;
      continue;
    }
    if (spec.strings.includes(ch)) {
      let j = i + 1;
      while (j < code.length && code[j] !== ch) {
        if (code[j] === '\\') j++;
        if (code[j] === '\n' && ch !== '`') break;
        j++;
      }
      flush();
      const value = code.slice(i, Math.min(j + 1, code.length));
      const isKey = (language === 'json' || language === 'jsonc') && /^\s*:/.test(code.slice(j + 1));
      out.push({ type: isKey ? 'attr' : 'string', value });
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(ch) && !/[A-Za-z_$]/.test(code[i - 1] ?? '')) {
      const m = /^(0x[0-9a-fA-F_]+|[0-9][0-9_]*(\.[0-9_]+)?([eE][+-]?[0-9]+)?[nLlFfDd]?)(px|rem|em|%|ms|s|vh|vw|fr|ch|deg)?/.exec(rest);
      if (m) {
        flush();
        out.push({ type: 'number', value: m[0] });
        i += m[0].length;
        continue;
      }
    }
    if (ch === '@' && (language === 'java' || language === 'typescript' || isCss)) {
      const m = /^@[A-Za-z][\w-]*/.exec(rest);
      if (m) {
        flush();
        out.push({ type: isCss ? 'keyword' : 'type', value: m[0] });
        i += m[0].length;
        continue;
      }
    }
    if (/[A-Za-z_$#-]/.test(ch)) {
      const m = isCss ? /^[A-Za-z_$#-][\w$-]*/.exec(rest) : /^[A-Za-z_$#][\w$]*/.exec(rest);
      if (m) {
        const word = m[0];
        const lookup = spec.caseInsensitive ? word.toLowerCase() : word;
        const next = code.slice(i + word.length).match(/^\s*(.)/)?.[1];
        flush();
        if (isCss) {
          out.push({ type: next === ':' && !/^[.#&]/.test(word) ? 'attr' : spec.keywords.has(lookup) ? 'keyword' : 'plain', value: word });
        } else if (spec.keywords.has(lookup)) {
          out.push({ type: 'keyword', value: word });
        } else if (next === '(') {
          out.push({ type: 'function', value: word });
        } else if (spec.types && /^[A-Z][A-Za-z0-9_]*$/.test(word) && word.length > 1 && !/^[A-Z0-9_]+$/.test(word)) {
          out.push({ type: 'type', value: word });
        } else {
          plain += word;
        }
        i += word.length;
        continue;
      }
    }
    if (/[{}()[\];,.<>=+\-*/%!&|?:^~]/.test(ch)) {
      flush();
      out.push({ type: 'punct', value: ch });
      i++;
      continue;
    }
    plain += ch;
    i++;
  }
  flush();
  return out;
}

function tokenizeMarkup(code: string, spec: LangSpec): Token[] {
  const out: Token[] = [];
  let i = 0;
  let plain = '';
  const flush = () => {
    if (plain) {
      out.push({ type: 'plain', value: plain });
      plain = '';
    }
  };
  while (i < code.length) {
    const rest = code.slice(i);
    if (spec.blockComment && rest.startsWith(spec.blockComment[0])) {
      const end = code.indexOf(spec.blockComment[1], i);
      const stop = end === -1 ? code.length : end + spec.blockComment[1].length;
      flush();
      out.push({ type: 'comment', value: code.slice(i, stop) });
      i = stop;
      continue;
    }
    const tag = /^<\/?[A-Za-z!][\w:-]*/.exec(rest);
    if (tag) {
      flush();
      out.push({ type: 'tag', value: tag[0] });
      i += tag[0].length;
      // attributes until '>'
      while (i < code.length && code[i] !== '>') {
        const r = code.slice(i);
        const attr = /^[\s]+/.exec(r) ?? null;
        if (attr) {
          out.push({ type: 'plain', value: attr[0] });
          i += attr[0].length;
          continue;
        }
        const name = /^[@#*[(]?[A-Za-z_:][\w:.\-\])]*/.exec(r);
        if (name) {
          out.push({ type: 'attr', value: name[0] });
          i += name[0].length;
          continue;
        }
        const str = /^("[^"]*"|'[^']*')/.exec(r);
        if (str) {
          out.push({ type: 'string', value: str[0] });
          i += str[0].length;
          continue;
        }
        out.push({ type: 'punct', value: code[i] });
        i++;
      }
      if (code[i] === '>') {
        out.push({ type: 'tag', value: '>' });
        i++;
      }
      continue;
    }
    plain += code[i];
    i++;
  }
  flush();
  return out;
}
