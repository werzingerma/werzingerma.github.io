import {readFileSync as read, writeFileSync as write, mkdirSync, existsSync, cpSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve(process.argv[2]||'..')
if(!existsSync(root+'/_config.yml'))throw Error('Pfad zum Portfolio mit _config.yml erforderlich')
const out=root+'/assets/engineering'
mkdirSync(out,{recursive:true})
cpSync('dist/portfolio/browser/assets/engineering/search', out+'/search', {recursive:true})
const html=read('preview.html','utf8').replace(/<script type="application\/json" id="(?:benchmark|rerank|candidates|final)">[\s\S]*?<\/script>/g,'')
if(/id="(?:benchmark|rerank|candidates|final)"/.test(html)) throw Error('Messdaten im Pages-Layout')
const layout=html.replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>{
 write(out+'/app.css',css)
 return '<link rel="stylesheet" href="/assets/engineering/app.css">'
}).replace(/<script type="module">([\s\S]*?)<\/script>/,(_,js)=>{
 write(out+'/app.js',js)
 return '<script type="module" src="/assets/engineering/app.js"></script>'
})
write(root+'/_layouts/engineering.html',layout)
write(out+'/licenses.txt',['dist/portfolio/3rdpartylicenses.txt','node_modules/@fontsource-variable/manrope/LICENSE','node_modules/@fontsource-variable/jetbrains-mono/LICENSE','node_modules/@huggingface/tokenizers/LICENSE','scripts/onnx-license.txt'].map(f=>read(f,'utf8')).join('\n'))
