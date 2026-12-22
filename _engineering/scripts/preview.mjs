import { readFileSync, writeFileSync } from 'node:fs'
const root='dist/portfolio/browser/'
const read=f=>readFileSync(root+f,'utf8')
const html=read('index.html')
 .replace(/<base [^>]+>/,'')
 .replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g,(_,file)=>'<style>'+read(file).replace(/url\(["']?(?:\.\/)?(media\/[^)"']+\.woff2)["']?\)/g,(_,font)=>'url(data:font/woff2;base64,'+readFileSync(root+font).toString('base64')+')')+'</style>')
 .replace(/<script src="([^"]+)"[^>]*><\/script>/g,(_,file)=>'<script type="module">'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>')
const benchmark = read('assets/engineering/search/benchmark.json').replaceAll('<','\\u003c')
writeFileSync('preview.html',html.replace('</body>',()=>'<script type="application/json" id="benchmark">'+benchmark+'</script></body>'))
