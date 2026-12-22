# write-lessons.py <domain> < file: reads lessons in a compact text format from standard input and writes the .lesson.ts files.
# An existing lesson is never overwritten. Format, one entry per line:
#   === topicId ;; Title ;; level ;; minutes ;; diagram,diagram
#   S summary    D definition    W why    I internals    R real world    B best practice
#   X title ;; level ;; language             code follows up to a line "~~"
#   E title ;; level ;; language ;; file ;; runnable     code "~~" output "~~" then steps "- ..."
#   L code >> note     M mistake >> fix
#   Q question >> answer                     seven: beginner x2, intermediate x2, advanced, scenario, production
#   Q[level] question >> answer              additional questions
#   A title >> task >> expected              three: beginner, intermediate, advanced
#   Z question ;; option ;; *right option ;; option >> explanation
import sys, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
domain = sys.argv[1]
LEVELS = ['beginner', 'beginner', 'intermediate', 'intermediate', 'advanced', 'scenario', 'production']
def q(s): return "'" + s.strip().replace('\\', '\\\\').replace("'", "\\'") + "'"
def t(s): return '`' + s.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${') + '`'
def lst(name, items): return f'  {name}: [\n' + ''.join(f'    {i},\n' for i in items) + '  ],\n'
text = sys.stdin.buffer.read().decode('utf8').replace('\r\n', '\n')
for block in re.split(r'^=== ', text, flags=re.M)[1:]:
    lines = block.rstrip('\n').split('\n')
    head = [x.strip() for x in lines[0].split(';;')]
    topic, title, level, minutes = head[:4]
    d = {k: [] for k in 'SDWIXELRMBQAZ'}
    i = 1
    def until():
        global i
        out = []
        while lines[i] != '~~': out.append(lines[i]); i += 1
        i += 1
        return '\n'.join(out).strip('\n')
    while i < len(lines):
        line = lines[i]; i += 1
        if not line.strip(): continue
        m = re.match(r'([SDWIXELRMBQAZ])(?:\[(\w+)\])? (.*)', line)
        if not m: sys.exit(f'{topic}: cannot read line: {line[:90]}')
        k, lv, rest = m.groups()
        if k in 'XE':
            p = [x.strip() for x in rest.split(';;')]
            code = until()
            if k == 'X': d['X'].append((p, code)); continue
            out = until(); steps = []
            while i < len(lines) and lines[i].startswith('- '): steps.append(lines[i][2:]); i += 1
            d['E'].append((p, code, out, steps))
        elif k == 'Q': d['Q'].append((lv or LEVELS[len(d['Q'])], *rest.split(' >> ', 1)))
        else: d[k].append(rest)
    def two(k): return [x.split(' >> ', 1) for x in d[k]]
    for k, n in dict(E=3, Q=7, A=3, Z=3, S=1).items():
        if len(d[k]) < n: sys.exit(f'{topic}: {k} has {len(d[k])} entries, needs {n}')
    for _, qq, aa in d['Q']:
        if len(aa) <= 60: sys.exit(f'{topic}: interview answer must exceed 60 characters: {qq}')
    o = "import { Lesson } from '../../../core/models/curriculum.models';\n\nexport const LESSON: Lesson = {\n"
    o += f"  domainId: {q(domain)},\n  topicId: {q(topic)},\n  title: {q(title)},\n  level: {q(level)},\n  minutes: {minutes},\n  summary: {q(d['S'][0])},\n\n"
    o += lst('definition', map(q, d['D'])) + lst('why', map(q, d['W'])) + lst('internals', map(q, d['I']))
    o += '  syntax: [\n'
    for p, code in d['X']: o += f"    {{\n      title: {q(p[0])},\n      level: {q(p[1])},\n      language: {q(p[2])},\n      code: {t(code)},\n    }},\n"
    o += '  ],\n  examples: [\n'
    for p, code, out, steps in d['E']:
        o += f"    {{\n      title: {q(p[0])},\n      level: {q(p[1])},\n      language: {q(p[2])},\n      filename: {q(p[3])},\n      code: {t(code)},\n      output: {t(out)},\n"
        if len(p) > 4 and p[4] == 'runnable': o += '      runnable: true,\n'
        o += '      steps: [\n' + ''.join(f'        {q(s)},\n' for s in steps) + '      ],\n    },\n'
    o += '  ],\n'
    o += lst('lineByLine', (f'{{ code: {q(a)}, note: {q(b)} }}' for a, b in two('L'))) + lst('realWorld', map(q, d['R']))
    o += lst('mistakes', (f'{{ mistake: {q(a)}, fix: {q(b)} }}' for a, b in two('M'))) + lst('bestPractices', map(q, d['B']))
    o += lst('interview', (f'{{ level: {q(l)}, question: {q(a)}, answer: {q(b)} }}' for l, a, b in d['Q']))
    o += lst('assignments', (f'{{ level: {q(l)}, title: {q(a)}, task: {q(b)}, expected: {q(c)} }}' for l, (a, b, c) in zip(['beginner', 'intermediate', 'advanced'], (x.split(' >> ') for x in d['A']))))
    quiz = []
    for a, ex in two('Z'):
        p = [x.strip() for x in a.split(';;')]; opts = p[1:]
        right = [n for n, x in enumerate(opts) if x.startswith('*') and x != '**']
        if len(right) != 1: sys.exit(f'{topic}: mark exactly one right option: {p[0]}')
        if len(ex) <= 20: sys.exit(f'{topic}: quiz explanation must exceed 20 characters: {ex}')
        quiz.append(f"{{ question: {q(p[0])}, options: [{', '.join(q(x[1:] if n == right[0] else x) for n, x in enumerate(opts))}], answer: {right[0]}, explanation: {q(ex)} }}")
    o += lst('quiz', quiz)
    dia = [x.strip() for x in head[4].split(',') if x.strip()] if len(head) > 4 else []
    o += f"  diagrams: [{', '.join(map(q, dia))}],\n}};\n"
    path = f'src/app/content/lessons/{domain}/{topic}.lesson.ts'
    if os.path.exists(path): print('EXISTS, skipped', topic); continue
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf8', newline='\n').write(o); print('wrote', topic)
