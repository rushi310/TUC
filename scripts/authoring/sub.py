# sub.py: reads stdin blocks "@@ file\n<<<\nold\n===\nnew\n>>>"
import sys,re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),"../.."))
t=sys.stdin.buffer.read().decode('utf8'); base='src/app/content/lessons/'
for f,old,new in re.findall(r'@@ (\S+)\n<<<\n(.*?)\n===\n(.*?)\n?>>>',t,flags=re.S):
    p=base+f+'.lesson.ts'; s=open(p,encoding='utf8').read(); n=s.count(old)
    if n<1: print('NOT FOUND',f,old[:70]); continue
    if n>1: print('AMBIGUOUS',n,f,old[:70]); continue
    open(p,'w',encoding='utf8',newline='\n').write(s.replace(old,new))
