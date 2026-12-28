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
    for (const [width, height] of [
      [2560, 1275],
      [1280, 720],
      [375, 812],
    ]) {
      const page = await browser.newPage({ viewport: { width, height } });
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
      assert.match(await page.textContent(".bio p"), /Ich entwickle Software/);
      assert(await page.locator(".readme img").evaluate((img) => img.naturalWidth > 0));
      assert.equal(await page.locator("#start .atlas, #mini, #home .subtitle").count(), 0);
      assert.equal(await page.locator('#start nav a[href="#baum"], .cta a[href="#baum"]').count(), 2);
      await click('#start nav a[href="#baum"]');
      await click("#home .portfolioLink");
      const expected = await page.evaluate(() => ({
        topics: data.reduce((sum, d) => sum + d.groups.reduce((n, g) => n + g.topics.length, 0), 0),
        references: data.reduce((sum, d, i) => sum + sources(d, i).length, 0),
      }));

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
      await click(".secondary");
      assert.equal(await page.locator(".node").count(), 8);
      const tree = await page.locator(".cam canvas").boundingBox();
      assert.equal(tree.width, width);
      assert.equal(Math.round(tree.y + tree.height), height);
      const labels = await page
        .locator(".node .tag")
        .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()));
      for (const [i, item] of labels.entries()) {
        assert(item.left >= 0 && item.right <= width && item.top >= tree.y && item.bottom <= height);
        for (const other of labels.slice(i + 1)) {
          assert(
            item.right <= other.left ||
              item.left >= other.right ||
              item.bottom <= other.top ||
              item.top >= other.bottom,
            "Overlapping skill labels",
          );
        }
      }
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
        assert.equal(await page.locator(".sceneText").innerText(), name);
        assert.equal((await page.locator("#panorama").boundingBox()).width, width);
        if (i === 0) {
          const columns = await page
            .locator(".branchHead")
            .evaluateAll(
              (headings) => new Set(headings.map((h) => Math.round(h.getBoundingClientRect().left))).size,
            );
          assert.equal(columns, width >= 1440 ? 3 : width > 640 ? 2 : 1);
        }
        const n = await page.locator(".branchGroup:not(:has(.branchHead small)) .sprigs a").count();
        topics += n;
        assert.equal(await page.locator(".branchHead small").count(), 1);
        await click(".key a");
        assert.equal(await page.textContent(".sceneText .eyeline"), "Bibliothek");
        const count = await page.locator(".shelf .line").count();
        assert(count > 0);
        references += count;
        await click(".crumb a");
        if (await page.locator(".sprigs .planned").count()) {
          await click(".sprigs .planned");
          assert.equal(await page.locator(".sceneText small, .sceneText .eyeline").count(), 0);
          const scene = await page.locator(".scene").boundingBox();
          const article = await page.locator("article.text").boundingBox();
          assert(Math.abs(article.y - scene.y - scene.height) < 1);
          assert.match(await page.textContent(".text"), /Dieser Artikel ist geplant/);
        }
        await click('.top a[href="#baum"]');
        console.log("  ", name, n, count);
      }
      assert.equal(topics, expected.topics);
      assert.equal(references, expected.references);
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
