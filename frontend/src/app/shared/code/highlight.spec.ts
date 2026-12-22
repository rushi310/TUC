import { describe, expect, it } from 'vitest';
import { highlight } from './highlight';

describe('highlight', () => {
  it('never loses or reorders source text', () => {
    const samples: [string, Parameters<typeof highlight>[1]][] = [
      ["const x = `a${b}`; // done\nif (x === 'y') call(1.5e3);", 'typescript'],
      ['public static void main(String[] args) { System.out.println("hi"); } /* c */', 'java'],
      ['<a href="/x" [routerLink]="y">Link</a><!-- note -->', 'html'],
      ['.card { box-sizing: border-box; padding: 16px 24px; }', 'css'],
      ["SELECT name FROM users WHERE id = 1 -- comment", 'sql'],
      ['{ "a": [1, true, null] }', 'json'],
      ['{ "strict": true, // comment\n }', 'jsonc'],
      ['npm run build # compile', 'bash'],
    ];
    for (const [code, lang] of samples) {
      expect(highlight(code, lang).map((t) => t.value).join('')).toBe(code);
    }
  });

  it('classifies common tokens', () => {
    const tokens = highlight("const name = 'Asha'; // greet", 'typescript');
    expect(tokens.find((t) => t.value === 'const')?.type).toBe('keyword');
    expect(tokens.find((t) => t.value === "'Asha'")?.type).toBe('string');
    expect(tokens.find((t) => t.value === '// greet')?.type).toBe('comment');
  });

  it('treats unknown languages as plain text', () => {
    expect(highlight('anything', 'text')).toEqual([{ type: 'plain', value: 'anything' }]);
  });
});
