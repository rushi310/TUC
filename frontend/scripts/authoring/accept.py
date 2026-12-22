# accept.py <domain> "<topic>|<title>" ... : store the actual output (from last check report) for reviewed examples
import sys,re,subprocess,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),"../.."))
sys.stdout.reconfigure(encoding='utf8')
domain=sys.argv[1]; want=sys.argv[2:]
r=subprocess.run(['node','scripts/check-examples.mjs',domain],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf8').stdout
parts=re.split(r'^(?=FAIL )|^\d+ failing',r,flags=re.M)
for p in parts:
    m=re.match(r'FAIL \S+?/(\S+) — "(.*)" \[\w+\]: (.*)',p)
    if not m: continue
    key=m[1]+'|'+m[2]
    if 'output differs' not in m[3] or key not in want:
        print('LEFT',p[:700]); continue
    actual=p.split('Actual:\n',1)[1].rstrip()
    f=f'src/app/content/lessons/{domain}/{m[1]}.lesson.ts'
    s=open(f,encoding='utf8').read()
    i=s.index("title: '"+m[2].replace("'","\\'")+"'"); a=s.index('output: `',i)+9
    j=a
    while s[j]!='`': j+=2 if s[j]=='\\' else 1
    esc=actual.replace('\\','\\\\').replace('`','\\`').replace('${','\\${')
    open(f,'w',encoding='utf8',newline='\n').write(s[:a]+esc+s[j:])
    print('=== stored',key); print(actual)
