import { chromium } from "playwright";
import fs from "node:fs";
fs.mkdirSync("docs", { recursive: true });
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  p.setDefaultTimeout(90000);
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  async function go(path) {
    let t = Date.now();
    await p.goto("http://127.0.0.1:3010/" + path, {
      timeout: 180000,
      waitUntil: "domcontentloaded",
    });
    await p.waitForSelector("main section, main h1");
    console.log(path, Date.now() - t);
  }
  async function shot(n) {
    await p.waitForTimeout(1200);
    await p.screenshot({ path: "docs/" + n + ".jpg", quality: 80 });
  }
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  await go("");
  await shot("home");
  await go("collection");
  console.log("products", await p.locator("article").count());
  await p.locator("article button").first().click();
  await go("wishlist");
  console.log("wishlist", await p.locator("article").count());
  await go("product/eclipse-hoodie");
  await click("L");
  await click("Add to bag");
  await go("cart");
  await click("+");
  await click("−");
  await go("checkout");
  await p.locator("main input").first().fill("example@example.com");
  await p.locator("main input").last().fill("Test");
  await click("Place demo order");
  await p.waitForSelector("text=Demo complete");
  console.log("checkout OK");
  await go("studio");
  await shot("fitting");
  await p.locator(".dot").last().click();
  console.log("clicked", await p.locator(".details h2").innerText());
  await p.getByLabel("Body width").press("ArrowRight");
  await p.getByLabel("Height", { exact: true }).press("Home");
  await p
    .locator(".profile")
    .getByText("Pin left half", { exact: false })
    .click();
  await p.locator(".details").getByText("XL", { exact: true }).click();
  await p.getByLabel("Garment length").selectOption("Long");
  await p.getByLabel("Black", { exact: true }).click();
  await click("Show UK sizes");
  await shot("sizing");
  const dl = p.waitForEvent("download");
  await p.getByText("Download look", { exact: false }).click();
  await (await dl).saveAs("docs/fitted.png");
  await p.locator(".inspect").click();
  await p.waitForSelector(".cloth canvas");
  await shot("materials");
  await p.locator('a[href^="/studio?"]').first().click();
  await p.waitForSelector(".portrait");
  console.log("sizes", await p.locator(".details").innerText());
  console.log("looks", await p.locator(".gallery a").count());
  await click("Kimonos");console.log("kimono count",await p.locator(".gallery a").count());await p.locator(".gallery a").first().click();
  await shot("kimono");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("phone");
  console.log(
    "mobile width",
    await p.evaluate(() => document.body.scrollWidth),
  );
  await go("collection?line=Everyday");
  await shot("daily");
} finally {
  await browser.close();
}


