import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({channel:"msedge"});
try {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const base = process.env.SOLEN_URL || "http://127.0.0.1:3010";
  const canvas = page.locator(".modelPhoto canvas");
  const snapshot = () => canvas.evaluate(c => {c.getContext("2d").getImageData(0,0,c.width,c.height);return c.toDataURL()});
  for (const n of [73,84,85,5]) {
    await page.goto(base+"/studio?look="+(n-1));
    await page.waitForSelector(".posebar button:nth-child(3):enabled");
    assert.equal(await page.locator(".dot").count(),0);
    assert.equal(await canvas.evaluate(c => getComputedStyle(c).cursor),"pointer");
    for (const pose of ["Front","Stride","Back"]) {
      const button = page.locator(".posebar").getByRole("button",{name:pose});
      await button.click();
      await page.waitForSelector(".posebar [aria-pressed=true]:enabled");
      const box = await canvas.boundingBox();
      await canvas.click({position:{x:box.width*.44,y:box.height*(n===5?.86:.72)}});
      if (pose==="Front") assert.equal(await page.locator(".pieces button:last-child.active").count(),1,"Trouser hit on "+n);
      await page.locator(".pieces button").last().click();
      const original = await snapshot();
      await page.locator(".details .swatch").last().click();
      await page.waitForFunction(old=>document.querySelector(".modelPhoto canvas").toDataURL()!==old,original);
      const changed = await canvas.evaluate(async(c,before)=>{
        const img=new Image();img.src=before;await img.decode();
        const other=document.createElement("canvas");other.width=c.width;other.height=c.height;
        const ctx=other.getContext("2d");ctx.drawImage(img,0,0);
        const old=ctx.getImageData(0,0,c.width,c.height).data;
        const cur=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
        let upper=0,lower=0;
        for(let i=0;i<old.length;i+=4) if(old[i]!==cur[i]||old[i+1]!==cur[i+1]||old[i+2]!==cur[i+2]){
          if(i<old.length*.36)upper++;
          else lower++;
        }
        return {upper,lower};
      },original);
      console.log(n,pose,changed);
      assert.equal(changed.upper,0);
      assert.ok(changed.lower>800);
      if(n===73 && pose==="Front") await page.screenshot({path:"docs/preview/studio.jpg",quality:88});
      await page.getByRole("button",{name:"Reset color"}).click();
      await page.waitForFunction(async old=>{const c=document.querySelector(".modelPhoto canvas"),im=new Image();im.src=old;await im.decode();const tmp=document.createElement("canvas");tmp.width=c.width;tmp.height=c.height;const ctx=tmp.getContext("2d");ctx.drawImage(im,0,0);const a=ctx.getImageData(0,0,c.width,c.height).data,b=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let diff=0;for(let i=0;i<a.length;i+=16)diff+=Math.abs(a[i]-b[i]);return diff*16/a.length<0.35},original,{timeout:5000});
    }
  }
} finally {await browser.close();}
