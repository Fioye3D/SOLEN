import assert from "node:assert/strict";
import {chromium} from "playwright";

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"msedge"});
try {
  for(const width of [1366,390]){
    const page=await browser.newPage({
      viewport:{width,height:820},baseURL:process.env.SOLEN_URL||"http://127.0.0.1:3010",
      reducedMotion:"reduce"
    });
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{
      if(r.url().includes("/variants/") && r.url().endsWith(".webp"))errors.push(r.url());
    });
    await page.goto("/studio?look=0",{waitUntil:"domcontentloaded"});
    const canvas=page.locator(".modelPhoto canvas");
    await canvas.waitFor();
    async function checkPhoto(file){
      await page.waitForFunction(async path=>{
        const canvas=document.querySelector(".modelPhoto canvas");
        if(!canvas || canvas.style.opacity!=="1")return false;
        const image=new Image();
        image.src="/api/portrait?src="+path;
        await image.decode();
        if(canvas.width!==image.naturalWidth)return false;
        const expected=document.createElement("canvas");
        expected.width=image.naturalWidth;
        expected.height=image.naturalHeight;
        expected.getContext("2d").drawImage(image,0,0);
        return expected.toDataURL()===canvas.toDataURL();
      },file,{timeout:20000});
    }
    const color=c=>page.locator('.shopLook .swatch[aria-label="'+c+'"]').click();
    await color("Black");
    await checkPhoto("/fits/01-Black-Grey.webp");
    await page.locator(".pieces button").nth(1).click();
    await color("Olive");
    await checkPhoto("/fits/01-Black-Olive.webp");
    const url=await page.getByText("View 4K ↗").getAttribute("href");
    assert.ok(url.endsWith("/fits/01-Black-Olive.webp"));
    assert.equal(await page.evaluate(async url=>{
      const img=new Image();
      img.src=url;
      await img.decode();
      return img.naturalHeight;
    },url),3840);
    assert.equal(await page.locator(".posebar button").count(),1);
    const frame=await canvas.boundingBox();
    assert.ok(Math.abs(frame.width/frame.height-.75)<.01);
    await page.locator(".shopLook button.cta").first().click();
    await page.goto("/cart",{waitUntil:"domcontentloaded"});
    const cart=await page.locator(".checkout .piecePhoto").first().boundingBox();
    assert.ok(Math.abs(cart.width-cart.height)<1);
    assert.deepEqual(errors,[]);
    console.log("Studio and cart passed",width);
    await page.close();
  }
}finally{await browser.close()}
