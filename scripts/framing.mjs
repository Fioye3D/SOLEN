import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge'})
try {
const page=await browser.newPage()
const go=path=>page.goto('http://127.0.0.1:3010/'+path,{waitUntil:'domcontentloaded'})
for(const [width,height] of [[1376,646],[390,844]]){
 await page.setViewportSize({width,height})
 await go('')
 await page.waitForSelector('.hero .photo')
 for(let i=0;i<2;i++){
 await page.locator('.photo').evaluate(img=>img.decode())
 assert.ok(await page.locator('.photo').evaluate(img=>getComputedStyle(img).objectPosition.endsWith('0%')))
 await page.screenshot({path:'docs/home'+width+i+'.jpg'})
 await page.getByRole('button',{name:'Next',exact:true}).click()
 }
 await go('product/orbit-tee')
 await page.waitForSelector('.primary .piecePhoto')
 await page.getByRole('button',{name:'Umber',exact:true}).click()
 const pic=page.locator('.primary .piecePhoto')
 await pic.evaluate(img=>img.decode())
 assert.match(await pic.getAttribute('src'),/Umber/)
 const b=await pic.boundingBox()
 assert.ok(b.y+b.height<=height)
 await page.getByRole('button',{name:'Stride',exact:true}).click()
 await page.waitForSelector('.primary canvas')
 await page.getByRole('button',{name:'Item only'}).click()
 assert.match(await pic.getAttribute('src'),/Umber/)
 console.log('Passed',width)
}
await go('collection')
await page.waitForSelector('article')
const count=await page.locator('article .piecePhoto').evaluateAll(async imgs=>{for(const img of imgs){img.loading='eager';await img.decode()}return imgs.length})
assert.equal(count,103)
console.log(count,'products loaded')
}finally{await browser.close()}
