import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 const p=await browser.newPage({viewport:{width:1366,height:940}})
 p.setDefaultTimeout(4000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.goto(pathToFileURL('preview.html').href)
 await p.waitForSelector('h1')
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:'dist/home.png'})
 await p.getByText('Projekte ansehen').click()
 await p.locator('.feature').click()
 await p.locator('details input').first().check()
 await p.reload()
 await p.getByText('1 / 8').waitFor()
 const download=p.waitForEvent('download')
 await p.getByText('Testdaten herunterladen').click()
 assert.equal((await download).suggestedFilename(),'rag-support.json')
 await p.keyboard.press('Control+k')
 await p.locator('.query').fill('Timeout')
 await p.locator('.card').first().click()
 await p.locator('article').waitFor()
 await p.setViewportSize({width:375,height:812})
 for (const id of ['start','projekte','wissen','radar','rag-lab','mandanten','suche']){
   await p.goto(pathToFileURL('preview.html').href+'#'+id)
   await p.waitForTimeout(140)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id)
   if(id==='start')await p.screenshot({path:'dist/mobile.png'})
 }
 assert.deepEqual(errors,[])
 console.log('Navigation, Suche, Download, Fortschritt und mobile Breite OK')
} finally {await browser.close()}
