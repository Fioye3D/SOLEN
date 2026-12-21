import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge'})
try{
 const p=await b.newPage({viewport:{width:1366,height:820}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 p.setDefaultTimeout(60000)
 const url='http://127.0.0.1:3010'
 const visit=async path=>{const start=Date.now();await p.goto(url+path,{waitUntil:'domcontentloaded'});await p.locator('main section').first().waitFor();console.log(path,Date.now()-start,'ms')}
 const shot=async n=>{await p.waitForTimeout(900);await p.screenshot({path:'docs/'+n+'.jpg',quality:90})}
 await visit('/styles')
 await p.locator('.styles img').last().evaluate(img=>img.decode())
 await shot('styles')
 assert.equal(await p.locator('.styles a').count(),5)
 for(const style of ['corporate','casual','streetwear','sport','experimental']){
 await visit('/styles/'+style)
 const count=await p.locator('.gallery a').count()
 assert(count>=9)
 console.log(style,count,await p.locator('article').count())
 if(style==='experimental'||style==='corporate')await shot(style)
 }
 await p.locator('.gallery a').first().click()
 await p.locator('canvas').waitFor()
 await shot('experimental-try')
 assert.match(await p.locator('.details h2').innerText(),/oblique/i)
 const all=await p.locator('.gallery img').evaluateAll(async imgs=>Promise.all(imgs.map(async img=>{img.loading='eager';await img.decode();return img.naturalWidth})))
 assert.equal(all.length,90)
 console.log('decoded',all.length)
 await p.getByRole('button',{name:'Streetwear',exact:true}).click()
 await p.getByLabel('Filter by look color').selectOption('Cherry')
 assert.equal(await p.locator('.gallery a').count(),1)
 await p.setViewportSize({width:390,height:844})
 await visit('/styles')
 await shot('styles-mobile')
 assert.equal(await p.evaluate(()=>document.body.scrollWidth),390)
 console.log('errors',errors)
 assert.deepEqual(errors,[])
}finally{await b.close()}
