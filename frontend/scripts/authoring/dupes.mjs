// Lists interview questions that occur in more than one lesson.
import { readdirSync } from 'node:fs';
const { importTs } = await import('../content-bundle.mjs');
const base=import.meta.dirname.replaceAll('\\','/')+'/../../src/app/content/lessons/', files=[];
for (const d of readdirSync(base,{withFileTypes:true})) if(d.isDirectory()) for(const f of readdirSync(base+d.name)) if(f.endsWith('.lesson.ts')) files.push(base+d.name+'/'+f);
const { all } = await importTs(files.map((f,i)=>`import {LESSON as L${i}} from '${f}';`).join('\n')+`\nexport const all=[${files.map((_,i)=>'L'+i)}];`);
const seen=new Map(); let n=0;
for(const l of all){const id=l.domainId+'/'+l.topicId;for(const q of l.interview){const k=q.question.trim().toLowerCase();if(seen.has(k)){n++;console.log('DUP',id,'=',seen.get(k),'|',q.question);}else seen.set(k,id);}
 for(const q of l.quiz) if((q.explanation??'').length<=20) console.log('SHORT',id,q.question);}
console.log(n,'duplicate questions');
