import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const b=await chromium.launch({channel:'msedge'});
try{
 for(const width of [1366,390]){
 const p=await b.newPage({viewport:{width,height:820},timezoneId:'America/New_York',locale:'en-US',hasTouch:width===390});
 p.setDefaultTimeout(55000);
 p.on('pageerror',err=>console.log(err.message));
 let detected='';
 p.on('response',async r=>{if(r.url().startsWith('https://api.country.is/'))detected=(await r.json()).country});
 for(const path of ['shoes','bags','accessories']){
 await p.goto((process.env.PUBLIC_URL||'https://fioye3d.github.io/SOLEN/')+path+'/',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('.gridshop article');
 const code=await p.locator('.regionButton').textContent();
 console.log(width,path,detected||'fallback',code);
 if(detected)assert.ok(code.startsWith(detected));
 const photos=p.locator('.cardPhoto .onBody');
 assert.equal(await photos.count(),await p.locator('.gridshop article').count());
 await photos.evaluateAll(images=>Promise.all(images.map(i=>{i.loading='eager';return i.decode()})));
 if(width===390)await p.locator('.viewMode button').last().tap();
 else await p.locator('.cardPhoto').first().hover();
 await p.waitForTimeout(500);
 assert.equal(await photos.first().evaluate(img=>getComputedStyle(img).opacity),'1');
 }
 await p.locator('.searchTrigger').click();
 await p.locator('.finder input').fill('mesh runner');
 assert.equal(await p.locator('.resultsRail a').count(),1);
 await p.locator('.finder input').press('Enter');
 await p.waitForSelector('.catalogue .gridshop');
 assert.equal(await p.locator('.gridshop article').count(),1);
 console.log('Search passed');
 await p.close()
 }
}finally{await b.close()}
