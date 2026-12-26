import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge'});
try{
 const base=process.env.PUBLIC_URL||'https://fioye3d.github.io/SOLEN/';
 const page=await browser.newPage({locale:'en-NG',timezoneId:'Africa/Lagos',viewport:{width:390,height:844}});
 page.setDefaultTimeout(35000);
 page.on('pageerror',err=>console.log(err.message));
 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,130))});
 async function check(unit){
   await page.waitForSelector('main[data-source="supabase"] .regionButton,body:has(main[data-source="supabase"]) .regionButton');
   assert.ok((await page.locator('.regionButton').textContent()).includes(unit));
   console.log(unit,await page.locator('h1').first().innerText());
 }
 await page.route('https://api.country.is/',route=>route.fulfill({json:{country:'NG'}}));
 await page.goto(base+'womenswear/',{waitUntil:'domcontentloaded'});
 await check('NGN');
 const card=page.locator('.gridshop article').first();
 const price=await card.locator('.row span').last().innerText();
 console.log('Women',await page.locator('.gridshop article').count(),price);
 assert.ok(price.includes('₦')||price.includes('NGN'));
 await card.locator('.quick').click();
 await card.locator('.quickPanel button').first().click();
 await page.locator('.toast').click();
 await check('NGN');
 assert.ok((await page.locator('.checkout h2').innerText()).includes(price));
 await page.locator('.regionButton').click();
 await page.locator('.market select').first().selectOption('GB');
 await page.locator('.market select').last().selectOption('fr');
 await Promise.all([page.waitForEvent('load'),page.locator('.market .cta').click()]);
 await check('GBP');
 console.log(await page.locator('.checkout h2').innerText());
 assert.equal(await page.locator('html').getAttribute('lang'),'fr');
 await page.reload({waitUntil:'domcontentloaded'});await check('GBP');
}finally{await browser.close()}
