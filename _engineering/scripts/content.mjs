import { readFileSync as read, writeFileSync, readdirSync } from 'node:fs'
import { parse } from 'yaml'
import { marked } from 'marked'
const docs = readdirSync('content').filter(f=>f.endsWith('.md')).sort().map(f=>{
 const raw=read('content/'+f,'utf8').replaceAll('\r','')
 const [,meta,body]=raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)??[]
 if(!meta || !body) throw Error(f)
 const data=parse(meta)
 if(!data.title || !data.topic || !data.summary || !['Wissen','Radar','Projekt'].includes(data.section)) throw Error('Metadaten fehlen in '+f)
 return {id:f.slice(0,-3),...data,body,html:marked.parse(body)}
})
const weeks=parse(read('content/plan.yaml','utf8'))
const dataset=JSON.parse(read('rag-support.json','utf8'))
writeFileSync('src/generated.ts', Object.entries({docs,weeks,dataset}).map(([k,v])=>'export const '+k+' = '+JSON.stringify(v)).join('\n'))
