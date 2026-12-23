import assert from "node:assert/strict";
import { chromium } from "playwright";
import sharp from "sharp";

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge" });
try {
  for (const width of [1376,390]) {
    const page = await browser.newPage({
      baseURL: process.env.SOLEN_URL || "http://127.0.0.1:3010",
      reducedMotion:"reduce", viewport:{width,height:width===390?844:760}
    });
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.setDefaultTimeout(15000);
    async function visit(path,selector){
      await page.goto(path,{waitUntil:"domcontentloaded"});
      await page.waitForSelector(selector);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,path);
    }
    async function capture(name){
      if(!process.env.SOLEN_PREVIEWS) return;
      await page.waitForTimeout(500);
      await sharp(await page.screenshot()).resize(width===390?190:500).jpeg().toFile(process.env.SOLEN_PREVIEWS+"/"+name+width+".jpg");
    }
    await visit("/",".hero:not(:has(.loader))");
    await capture("cover");
    await page.getByLabel("Next",{exact:true}).click();
    await capture("second");
    await page.locator("#edit").evaluate(el=>el.scrollIntoView());
    await capture("edit");
    await page.locator(".feature").evaluate(el=>el.scrollIntoView());
    await capture("feature");
    await visit("/collection",".toolbar");
    await capture("collection");
    await page.locator(".toolbar button").click();
    await page.getByPlaceholder("Search pieces").fill("Orbit Tee");
    await page.locator(".filterDrawer .cta").click();
    assert.equal(await page.locator(".gridshop article").count(),1);
    await page.locator(".quick").click();
    await page.locator(".quickPanel").getByText("M",{exact:true}).click();
    await page.locator(".toast").click();
    await page.waitForSelector(".checkout .piecePhoto");
    await visit("/product/orbit-tee",".zoomButton");
    await capture("detail");
    await page.locator(".zoomButton").click();
    await page.waitForSelector(".zoomPhoto[open]");
    await page.keyboard.press("Escape");
    await page.getByLabel("Editorial",{exact:true}).click();
    await page.locator(".campaignPortrait").evaluate(img=>img.decode());
    await page.getByLabel("Item only",{exact:true}).click();
    await visit("/studio?look=72",".measurements");
    await capture("fit");
    await page.locator(".measurements summary").click();
    await page.getByLabel("Height",{exact:true}).fill("180");
    assert.match(await page.locator(".measurements summary").innerText(),/180/);
    assert.deepEqual(errors,[]);
    console.log(width,"passed");
    await page.close();
  }
} finally {await browser.close()}
