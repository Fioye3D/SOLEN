import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge'});
try {
 const page=await browser.newPage();
 const url='http://127.0.0.1:3010/';
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('.hero.slide0:not(:has(.loader))');
 const start=Date.now();
 await page.waitForSelector('.hero.slide1',{timeout:6000});
 const elapsed=Date.now()-start;
 console.log('First transition',elapsed);
 assert.ok(elapsed>3200 && elapsed<5400);
 await page.waitForSelector('.hero.slide0',{timeout:5500});
 const button=name=>page.getByRole('button',{name,exact:true});
 await button('Pause slideshow').click();
 await button('Next').click();
 await page.waitForTimeout(4300);
 assert.equal(await page.locator('.slide1').count(),1);
 await button('Play slideshow').click();
 await page.waitForSelector('.slide0',{timeout:5500});
 await page.setViewportSize({width:375,height:812});
 await page.emulateMedia({reducedMotion:'reduce'});
 await button('Play slideshow').waitFor({timeout:3000});
 const bounds=await button('Next').boundingBox();
 assert.ok(bounds.x+bounds.width<=375);
 console.log('Loop, pause, manual navigation, resume, reduced motion and mobile controls passed');
}finally{await browser.close()}
