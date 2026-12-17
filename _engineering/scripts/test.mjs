import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {parse} from 'yaml'
const text=f=>readFileSync(f,'utf8')
test('Testdaten haben eindeutige Quellen und passende Kunden',()=>{
 const {documents,dev,holdout}=JSON.parse(text('rag-support.json'))
 assert.deepEqual([documents.length,dev.length,holdout.length],[8,20,5])
 assert.equal(new Set(documents.map(d=>d.source)).size,8)
 for(const q of [...dev,...holdout]) if(q.expected!==null)
   assert.ok(documents.some(d=>d.tenant===q.tenant&&d.source===q.expected))
 assert.equal(dev.filter(q=>q.expected===null).length,4)
})
test('Lernplan und interne Verweise sind vollständig',()=>{
 const weeks=parse(text('content/plan.yaml'))
 assert.equal(weeks.length,8)
 assert.ok(weeks.every(w=>w.title&&w.goal&&w.html))
 const files=readdirSync('content').filter(f=>f.endsWith('.md'))
 for(const f of files)for(const [,id] of text('content/'+f).matchAll(/\]\(#([\w-]+)\)/g))assert.ok(files.includes(id+'.md')||['radar','wissen','projekte','start','suche'].includes(id))
})
test('Pages-Bundle enthält alle referenzierten Dateien',()=>{
 const dir='dist/portfolio/browser/'
 const html=text(dir+'index.html')
 assert.match(html,/base href="\.\/"/)
 for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g))assert.ok(text(dir+asset).length>0)
 assert.doesNotMatch(text('preview.html'),/<base |<script src=|<link rel="stylesheet"/)
})
