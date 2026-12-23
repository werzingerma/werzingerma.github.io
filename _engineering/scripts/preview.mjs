import { readFileSync, writeFileSync } from 'node:fs'
const root='dist/portfolio/browser/'
const read=f=>readFileSync(root+f,'utf8')
const html=read('index.html')
 .replace(/<base [^>]+>/,'')
 .replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g,(_,file)=>'<style>'+read(file).replace(/url\(["']?(?:\.\/)?(media\/[^)"']+\.woff2)["']?\)/g,(_,font)=>'url(data:font/woff2;base64,'+readFileSync(root+font).toString('base64')+')')+'</style>')
 .replace(/<script src="([^"]+)"[^>]*><\/script>/g,(_,file)=>'<script type="module">'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>')
const data = ['benchmark','rerank','candidates','final'].map(id =>
  '<script type="application/json" id="'+id+'">'+read('assets/engineering/search/'+id+'.json').replaceAll('<','\\u003c')+'</script>'
).join('')
writeFileSync('preview.html',html.replace('</body>',()=>data+'</body>'))
