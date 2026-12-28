const { createRequire } = require("node:module");
const { chromium } = createRequire(
  require("node:path").resolve(__dirname, "../_engineering/package.json"),
)("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");
const target = process.argv[2] || pathToFileURL(path.resolve(__dirname, "../index.html")).href;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
  try {
    for (const width of [1280, 375]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      page.setDefaultTimeout(4500);
      const errors = [];
      page.on("pageerror", (err) => {
        errors.push(err.message);
        console.error(err.message);
      });
      page.on("response", (resp) => {
        if (resp.status() >= 400) errors.push(resp.url());
      });
      const click = (sel) => page.locator(sel).first().click();
      await page.goto(target, { waitUntil: "load", timeout: 30000 });
      const state = await page.evaluate(() => [
        document.title,
        document.querySelector(".bio p")?.textContent.trim(),
        document.querySelector("#sourceCount")?.textContent,
        document.querySelector(".readme img")?.naturalWidth,
        document.querySelector(".cta") && getComputedStyle(document.querySelector(".cta")).display,
      ]);
      assert.match(state[1], /Ich entwickle Software/);
      assert(Number(state[2]) > 0);
      assert(state[3] > 0);
      assert.equal(state[4], "flex");

      await click(".primary");
      await click(".readme .links a+a");
      assert.equal(await page.textContent(".text h1"), "Separation of Concerns");
      await page.waitForFunction(() => document.querySelector(".text img").naturalWidth > 0);
      await click(".top .portfolioLink");
      await click(".searchcase .links a+a");
      assert.equal(await page.textContent(".text h1"), "Hybrid Search");
      await page.reload({ waitUntil: "load", timeout: 30000 });
      assert.equal(await page.textContent(".text h1"), "Hybrid Search");
      await click(".top .portfolioLink");
      await click(".atlas");
      assert.equal(await page.locator(".node").count(), 8);
      await click("#sky");
      await click("#sky");
      await click("#index");
      assert.equal(await page.locator("#list .line").count(), 8);
      await page.fill("#q", "Anthropic");
      assert.equal(await page.locator("#list .line").count(), 2);
      await page.fill("#q", "Separation of Concerns");
      await click("#list .line");
      assert.equal(await page.textContent(".text h1"), "Separation of Concerns");
      await click('.top a[href="#baum"]');

      let topics = 0,
        references = 0;
      for (let i = 0; i < 8; i++) {
        const node = page.locator(".node").nth(i);
        const name = await node.getAttribute("aria-label");
        await node.click();
        assert.equal(await page.textContent(".sceneText h1"), name);
        await page.waitForSelector(".branchHead");
        const n = await page.locator(".branchGroup:not(:has(.branchHead small)) .sprigs a").count();
        topics += n;
        assert.equal(await page.locator(".branchHead small").count(), 1);
        await click(".key a");
        const count = await page.locator(".shelf .line").count();
        assert(count > 0);
        references += count;
        await click(".crumb a");
        if (await page.locator(".sprigs .planned").count()) {
          await click(".sprigs .planned");
          assert.match(await page.textContent(".text"), /Dieser Artikel ist geplant/);
        }
        await click('.top a[href="#baum"]');
        console.log("  ", name, n, count);
      }
      assert.equal(topics, Number(await page.textContent("#topicCount")));
      assert.equal(references, Number(state[2]));
      await click("#home .portfolioLink");
      assert(await page.isVisible("#start"));
      assert.deepEqual(errors, []);
      console.log(width, "OK");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
