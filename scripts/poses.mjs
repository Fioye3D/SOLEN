import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'msedge'})
try{
const p=await b.newPage({viewport:{width:1366,height:850}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
const base=process.env.SOLEN_URL||'http://127.0.0.1:3010'
const visit=async n=>{await p.goto(base+'/studio?look='+n,{waitUntil:'domcontentloaded'});await p.waitForSelector('.posebar button:nth-child(3):enabled')}
const select=async name=>{
const btn=p.locator('.posebar').getByRole('button',{name,exact:true})
await btn.click()
await p.waitForFunction(t=>document.querySelector('.posebar [aria-pressed=true]:enabled')?.textContent.trim()===t,name)
return p.locator('canvas').evaluate(c=>c.toDataURL().slice(-3400))
}
await visit(0)
await p.getByLabel('Height',{exact:true}).press('ArrowUp')
await p.getByLabel('Body width').press('ArrowUp')
await p.locator('.details').getByText('L',{exact:true}).click()
await p.getByLabel('Garment length').selectOption('Long')
const before=await p.evaluate(()=>localStorage.getItem('solen1'))
const f=await select('Front'),s=await select('Stride'),r=await select('Back')
assert.equal(new Set([f,s,r]).size,3)
assert.equal(before,await p.evaluate(()=>localStorage.getItem('solen1')))
assert.equal(await p.getByLabel('Garment length').inputValue(),'Long')
await p.screenshot({path:'docs/back.jpg'})
await visit(72)
await select('Stride')
await p.waitForTimeout(650)
await p.screenshot({path:'docs/stride.jpg'})
await p.setViewportSize({width:390,height:844})
await select('Back')
await p.screenshot({path:'docs/back-mobile.jpg'})
assert.equal(await p.evaluate(()=>document.body.scrollWidth),390)
console.log('Pose switching, PNG differences, size persistence, mobile layout passed')
const list=JSON.parse(fs.readFileSync('public/poses.json'))
const count=await p.evaluate(async list=>{
let count=0
for(let i=0;i<list.length;i+=8)await Promise.all(list.slice(i,i+8).map(async name=>{
const img=new Image();img.src='/looks/'+name;await img.decode()
if(img.naturalHeight<300||img.naturalWidth<240)throw Error(name)
count++
}))
return count
},list)
console.log('Decoded images',count,'errors',errors)
assert.deepEqual(errors,[])
if(process.argv.includes('--all'))assert.equal(count,270)
}finally{await b.close()}
