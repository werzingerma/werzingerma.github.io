const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");
const target = process.argv[2]?.split("#")[0] || pathToFileURL(path.resolve(__dirname, "../index.html")).href;

async function checkPublishedPages(page) {
  // Discover new articles and reports even before they have a dedicated interaction test.
  const { pages, shortCount } = await page.evaluate(() => ({
    pages: [
      ...Object.keys(articles).map(hash => ({ hash, short: shortArticles.has(articles[hash]) })),
      ...Array.from(reports, ([hash, report]) => ({ hash, title: report.title })),
    ],
    shortCount: shortArticles.size,
  }));
  assert.equal(pages.filter(p => p.short).length, shortCount);
  for (const { hash, short, title } of pages) {
    await page.goto(target + hash);
    await page.waitForFunction(({ hash, title }) => {
      const expected = title ?? data[area].groups[group]?.topics[topic];
      if (!title && route(area, group, topic) !== hash) return false;
      return location.hash === hash && expected && document.querySelector(".text h1")?.textContent === expected;
    }, { hash, title });
    if (short) {
      assert.equal(await page.textContent(".short-label"), "Kurzbeitrag");
      assert(await page.locator('.text a.line[href^="https://"]').count() > 0, hash);
    }
    await page.locator(".text img").evaluateAll(images => Promise.all(images.map(async img => {
      try {
        await img.decode();
      } catch {
        throw new Error(`Bild fehlt oder ist beschädigt: ${img.getAttribute("src")} (${location.hash})`);
      }
    })));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hash);
  }
  console.log(pages.length, "Artikel und Versuchsberichte geprüft");
}

async function checkArticleSources(page, expectedCount) {
  const sources = await page.locator(".text a.line").evaluateAll(els => els.map(el => el.href));
  const citations = await page.locator('.text p a[href^="https://"]:not([href*="/scripts/examples/"])')
    .evaluateAll(els => els.map(el => el.href));
  assert.equal(new Set(sources).size, expectedCount);
  assert.deepEqual(new Set(citations), new Set(sources));
}

async function checkSketchPair(page, width) {
  const images = page.locator(".sketch-pair img");
  await images.evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())));
  const boxes = await images.evaluateAll((imgs) => imgs.map((img) => {
    const { top, width } = img.getBoundingClientRect();
    return { top, width, alt: img.alt };
  }));
  assert.equal(boxes.length, 2);
  assert(boxes.every((box) => box.width > 0 && box.alt));
  assert.equal(boxes[0].top === boxes[1].top, width > 640);
}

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
      assert.equal(await page.locator('.project a[href^="#/"]').count(), 0);
      assert.equal(await page.locator('.project a[href^="https://github.com/werzingerma/"]').count(), 3);
      // Allow only pinned examples in this repository, not portfolio projects.
      const project = /readmeo|wiki[- ]search|pocket[- ]arcade|github\.com\/werzingerma\/(?!werzingerma\.github\.io\/(?:commit\/[a-f0-9]{40}|tree\/[a-f0-9]{40}\/scripts\/examples\/(?:monolith|microservices|events|hexagonal|ddd|decisions|blood|scaling|balancing|caching|messaging|distributed|resilience)|blob\/[a-f0-9]{40}\/scripts\/examples\/decisions\/template\.md)")/i;
      for (const html of await page.evaluate(() => Object.values(articles).map((render) => render()))) {
        assert.doesNotMatch(html, project);
      }
      await page.goto(target + "#/ai-engineering/3/5");
      assert.equal(await page.textContent(".text h1"), "Hybrid Search");
      await page.reload({ waitUntil: "load", timeout: 30000 });
      assert.equal(await page.textContent(".text h1"), "Hybrid Search");
      await click('.endlinks a[href="#/ai-engineering/4/10"]');
      await page.reload({ waitUntil: "load", timeout: 30000 });
      assert.equal(await page.textContent(".text h1"), "Blood für Coding-Agenten");
      assert.equal(await page.textContent(".sceneText h2"), "AI Agents");
      assert.equal(await page.locator('.text a[href$="/scripts/examples/blood"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody tr:nth-child(2) > *").allTextContents(), ["10","abgelaufen","gültig"]);
      await checkArticleSources(page, 5);
      await click(".text .crumb a");
      assert.equal(await page.locator('.sprigs a[href="#/ai-engineering/4/10"]:not(.planned)').count(), 1);
      await checkPublishedPages(page);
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
      for (const term of ["Readmeo", "wiki-search", "Pocket Arcade"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator("#list .line").count(), 0);
      }
      await page.fill("#q", "RRF");
      assert.equal(await page.locator('#list .line[href="#/ai-engineering/3/5"]').count(), 1);
      for (const term of ["Blood", "Blood-lang", "Coding Agents", "Typisierte Effekte"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/ai-engineering/4/10"]').count(), 1);
      }
      await page.fill("#q", "KWIC");
      const report = page.locator('#list .line[href="#/software-architecture/1/1/kwic"]');
      assert.equal(await report.count(), 1);
      assert.match(await report.textContent(), /^KWIC-Experiment/);
      await page.fill("#q", "Reservierung");
      const reservation = '#list .line[href="#/software-architecture/1/2/reservierung"]';
      assert.equal(await page.locator(reservation).count(), 1);
      assert.match(await page.textContent(reservation), /^Reservierungsexperiment/);
      await page.fill("#q", "Kohäsion");
      assert.equal(await page.locator('#list .line[href="#/software-architecture/1/3"]').count(), 1);
      await page.fill("#q", "Versandkosten");
      assert.equal(await page.locator('#list .line[href="#/software-architecture/1/3/versand"]').count(), 1);
      await page.fill("#q", "Liskov Substitution");
      assert.equal(await page.locator('#list .line[href="#/software-architecture/1/4"]').count(), 1);
      await page.fill("#q", "Testbericht");
      assert.equal(await page.locator('#list .line[href="#/software-architecture/1/4/testbericht"]').count(), 1);
      for (const term of ["Entwurfsmuster", "Observer", "Golden Hammer"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/1/5"]').count(), 1);
      }
      await page.fill("#q", "Rüstung");
      assert.equal(await page.locator('#list .line[href="#/software-architecture/1/5/treffer"]').count(), 1);
      for (const term of ["Service Locator", "Composition Root", "Lebensdauer"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/1/6"]').count(), 1);
      }
      await page.fill("#q", "Fotoimport");
      assert.equal(await page.locator('#list .line[href="#/software-architecture/1/6/fotoimport"]').count(), 1);
      for (const term of ["technical debt", "Extract Function", "Retry"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/1/7"]').count(), 1);
      }
      for (const term of ["Modular Monolith", "Spring Modulith", "Packwerk"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/2/1"]').count(), 1);
      }
      for (const term of ["Preisservice", "Timeout", "Verteilter Monolith"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/2/2"]').count(), 1);
      }
      for (const term of ["EDA", "Outbox", "Pub/Sub", "RabbitMQ"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/2/3"]').count(), 1);
      }
      for (const term of ["Ports and Adapters", "Stornierung", "Cockburn", "Vertragstest"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/2/4"]').count(), 1);
      }
      for (const term of ["DDD", "Bounded Context", "Ubiquitous Language", "Aggregat", "Teillieferung"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/2/5"]').count(), 1);
      }
      for (const term of ["ADR", "Architecture Decision Record", "ATAM", "Qualitätsszenario", "Zielkonflikt"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/2/6"]').count(), 1);
      }
      for (const term of ["Scale-up", "Scale out", "Autoscaling", "Horizontale Skalierung", "Warenkorb"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/3/1"]').count(), 1);
      }
      for (const term of ["Round Robin", "Least Connections", "NGINX", "Lastverteilung", "Health Check"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/3/2"]').count(), 1);
      }
      for (const term of ["Cache-Aside", "TTL", "Cache Stampede", "Invalidierung", "singleflight"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/3/3"]').count(), 1);
      }
      for (const term of ["Kafka", "NATS", "Warteschlange", "Consumer Group", "Replay"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/3/4"]').count(), 1);
      }
      for (const term of ["Distributed Systems", "Teilausfall", "Lamport", "Happened-before", "Tombstone"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/3/5"]').count(), 1);
      }
      for (const term of ["Failover", "N+1", "SPOF", "Load Shedding", "Graceful Degradation"]) {
        await page.fill("#q", term);
        assert.equal(await page.locator('#list .line[href="#/software-architecture/3/6"]').count(), 1);
      }
      await page.fill("#q", "Separation of Concerns");
      await click("#list .line");
      assert.equal(await page.textContent(".text h1"), "Separation of Concerns");
      assert.match(await page.textContent(".text"), /Dijkstra/);
      assert.match(await page.textContent(".text"), /Parnas/);
      const links = await page.locator(".text a.line").evaluateAll((els) => els.map((el) => el.href));
      assert.equal(new Set(links).size, 9);
      const citations = await page.locator('.text p a[href^="https://"]').evaluateAll((els) => els.map((el) => el.href));
      assert.deepEqual(new Set(citations), new Set(links));
      assert.equal(await page.locator(".text .codebox").count(), 3);
      assert.match(await page.textContent(".text pre"), /shipping/);
      await page.locator('img[src$="soc-http.svg"]').evaluate(img => img.decode());
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal((await page.textContent(".text .kwic-source")).trim(), "Zum Versuchsbericht →");
      await click(".text .kwic-source");
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".kwic h1"), "KWIC-Experiment");
      assert.equal(await page.locator(".kwic .lede + a.kwic-source").count(), 1);
      assert.equal(await page.locator(".kwic-matrix tbody tr").count(), 6);
      await checkSketchPair(page, width);
      assert.equal(await page.locator(".kwic img").count(), 3);
      assert(await page.locator(".kwic img").evaluateAll((imgs) => imgs.every((img) => img.naturalWidth > 0)));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click(".kwic .crumb a");
      assert.equal(await page.textContent(".text h1"), "Separation of Concerns");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click('.endlinks a[href="#/software-architecture/1/2"]');
      assert.equal(await page.textContent(".text h1"), "Abstraktion und Kapselung");
      assert.equal(await page.locator(".text .codebox").count(), 3);
      assert.match(await page.textContent(".text"), /seats.clear/);
      const sketches = page.locator(".text figure img");
      assert.equal(await sketches.count(), 1);
      await sketches.evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())));
      assert(await sketches.evaluateAll((imgs) => imgs.every((img) => img.alt && img.width > 0)));
      const sources = await page.locator(".text a.line").evaluateAll((els) => els.map((el) => el.href));
      const inline = await page.locator('.text p a[href^="https://"]').evaluateAll((els) => els.map((el) => el.href));
      assert.equal(new Set(sources).size, 9);
      assert.deepEqual(new Set(inline), new Set(sources));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click(".text .soc-report");
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".reservation h1"), "Reservierungsexperiment");
      assert.equal(await page.locator(".reservation .faults tbody tr").count(), 6);
      assert.deepEqual(await page.locator(".faults tfoot td").allTextContents(), ["3 / 6", "5 / 6", "6 / 6"]);
      assert.equal(await page.locator(".reservation .article-sketch").count(), 3);
      await page.locator(".reservation img").evaluateAll((imgs) => Promise.all(imgs.map(img => img.decode())));
      await checkSketchPair(page, width);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click(".reservation .crumb a");
      assert.equal(await page.textContent(".text h1"), "Abstraktion und Kapselung");
      await click('.endlinks a[href="#/software-architecture/1/3"]');
      assert.equal(await page.textContent(".text h1"), "Coupling und Cohesion");
      assert.equal(await page.locator(".text .article-sketch").count(), 3);
      await page.locator(".text img").evaluateAll((imgs) => Promise.all(imgs.map(img => img.decode())));
      const bibliography = await page.locator(".text a.line").evaluateAll(els => els.map(el => el.href));
      const cited = await page.locator('.text p a[href^="https://"]').evaluateAll(els => els.map(el => el.href));
      assert.equal(new Set(bibliography).size, 8);
      assert.deepEqual(new Set(cited), new Set(bibliography));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click(".text .soc-report");
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".shipping h1"), "Versandexperiment");
      assert.equal(await page.locator(".shipping-matrix tbody a").count(), 6);
      assert.deepEqual(await page.locator(".shipping-matrix tfoot td").allTextContents(), ["11","10","10"]);
      assert.equal(await page.locator(".shipping img").count(), 2);
      await page.locator(".shipping img").evaluateAll((imgs) => Promise.all(imgs.map(img => img.decode())));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click(".shipping .crumb a");
      assert.equal(await page.textContent(".text h1"), "Coupling und Cohesion");
      await click('.endlinks a[href="#/software-architecture/1/4"]');
      assert.equal(await page.textContent(".text h1"), "SOLID, DRY, KISS, YAGNI");
      assert.equal((await page.locator(".principle span").allTextContents()).join(""), "SOLID");
      const readings = await page.locator(".text a.line").evaluateAll(els => els.map(el => el.href));
      const mentions = await page.locator('.text p a[href^="https://"]').evaluateAll(els => els.map(el => el.href));
      assert.equal(new Set(readings).size, 9);
      assert.deepEqual(new Set(mentions), new Set(readings));
      assert.equal(await page.locator(".text img").count(), 2);
      await page.locator(".text img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click('.text p a[href="#/software-architecture/1/4/testbericht"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".ci-report h1"), "Testbericht-Experiment");
      assert.equal(await page.locator(".ci-matrix tbody a").count(), 4);
      assert.deepEqual(await page.locator(".ci-matrix tbody tr:last-child td").allTextContents(), ["1","0","0"]);
      assert.equal(await page.locator(".ci-report img").count(), 2);
      await page.locator(".ci-report img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click(".ci-report .crumb a");
      assert.equal(await page.textContent(".text h1"), "SOLID, DRY, KISS, YAGNI");
      await click('.endlinks a[href="#/software-architecture/1/5"]');
      assert.equal(await page.textContent(".text h1"), "Design Patterns und Anti-Patterns");
      const patternBooks = await page.locator(".text a.line").evaluateAll(els => els.map(el => el.href));
      const patternCitations = await page.locator('.text p a[href^="https://"]').evaluateAll(els => els.map(el => el.href));
      assert.equal(new Set(patternBooks).size, 13);
      assert.deepEqual(new Set(patternCitations), new Set(patternBooks));
      assert.equal(await page.locator(".text img").count(), 1);
      await page.locator(".text img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click('.text p a[href="#/software-architecture/1/5/treffer"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".hit-report h1"), "Trefferexperiment");
      assert.equal(await page.locator(".hit-matrix tbody tr").count(), 6);
      assert.deepEqual(await page.locator(".hit-matrix tbody tr:nth-child(2) td").allTextContents(), ["11","9.940"]);
      assert.equal(await page.locator(".hit-report img").count(), 3);
      await page.locator(".hit-report img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click(".hit-report .crumb a");
      assert.equal(await page.textContent(".text h1"), "Design Patterns und Anti-Patterns");
      await click('.endlinks a[href="#/software-architecture/1/6"]');
      assert.equal(await page.textContent(".text h1"), "Dependency Injection");
      assert.match(await page.textContent(".text"), /Clock.fixed/);
      assert.match(await page.textContent(".text"), /@Bean/);
      const diSources = await page.locator(".text a.line").evaluateAll(els => els.map(el => el.href));
      const diCitations = await page.locator('.text p a[href^="https://"]').evaluateAll(els => els.map(el => el.href));
      assert.equal(new Set(diSources).size, 12);
      assert.deepEqual(new Set(diCitations), new Set(diSources));
      assert.equal(await page.locator(".text img").count(), 1);
      await page.locator(".text img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click('.text p a[href="#/software-architecture/1/6/fotoimport"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".photo-report h1"), "Fotoimport-Experiment");
      assert.deepEqual(await page.locator(".photo-matrix tbody td").allTextContents(),
        ["0", "0", "0", "13.860", "13.740", "13.740", "9.336", "0"]);
      assert.equal(await page.locator(".photo-report img").count(), 2);
      await page.locator(".photo-report img").evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click(".photo-report .crumb a");
      assert.equal(await page.textContent(".text h1"), "Dependency Injection");
      await click('.endlinks a[href="#/software-architecture/1/7"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Refactoring und technische Schulden");
      const debtSources = await page.locator(".text a.line").evaluateAll(els => els.map(el => el.href));
      const debtCitations = await page.locator('.text p a[href^="https://"]').evaluateAll(els => els.map(el => el.href));
      assert.equal(new Set(debtSources).size, 9);
      assert.deepEqual(new Set(debtCitations), new Set(debtSources));
      const commits = await page.locator(".commit-link").evaluateAll(els => els.map(el => el.href));
      assert.equal(new Set(commits).size, 3);
      for (const url of commits) {
        assert.match(url, /^https:\/\/github\.com\/werzingerma\/werzingerma\.github\.io\/commit\/[a-f0-9]{40}$/);
      }
      assert.equal(await page.locator(".ref-diff").count(), 2);
      assert.deepEqual(await page.locator(".guide-table tbody tr:nth-child(2) td").allTextContents(), ["4","4","1"]);
      await page.locator("img.retry-rule").evaluate(img => img.decode());
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await click('.endlinks a[href="#/software-architecture/2/1"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Monolithen und modulare Monolithen");
      assert.equal(await page.textContent(".sceneText h2"), "System Architecture");
      await checkSketchPair(page, width);
      assert.match(await page.textContent(".text"), /ApplicationModules\.of\("shop"\)\.verify\(\)/);
      assert.deepEqual(await page.locator(".guide-table tbody tr:nth-child(2) td").allTextContents(), ["90 €","verletzt"]);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/monolith"]').count(), 1);
      await checkArticleSources(page, 6);
      await click('.endlinks a[href="#/software-architecture/2/2"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Microservices");
      assert.equal(await page.textContent(".sceneText h2"), "System Architecture");
      await checkSketchPair(page, width);
      await page.locator('img[src$="/service-timeout.svg"]').evaluate(img => img.decode());
      assert.equal(await page.locator('.text p a[href="#/software-architecture/2/1"]').count(), 1);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/microservices"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody tr:last-child td").allTextContents(), ["200","Fehler 502"]);
      await checkArticleSources(page, 8);
      await click('.endlinks a[href="#/software-architecture/2/3"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Event-driven Architecture");
      assert.equal(await page.textContent(".sceneText h2"), "System Architecture");
      await checkSketchPair(page, width);
      await page.locator('img[src$="/orders-fanout.svg"]').evaluate(img => img.decode());
      assert.equal(await page.locator('.text p a[href="#/software-architecture/2/2"]').count(), 1);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/events"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody tr:last-child td").allTextContents(), ["180 €","90 €"]);
      await checkArticleSources(page, 8);
      await click('.endlinks a[href="#/software-architecture/2/4"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Hexagonal Architecture");
      assert.equal(await page.textContent(".sceneText h2"), "System Architecture");
      await checkSketchPair(page, width);
      await page.locator('img[src$="/hex-ports.svg"]').evaluate(img => img.decode());
      assert.equal(await page.locator('.text a[href$="/scripts/examples/hexagonal"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody tr:last-child td").allTextContents(), ["409","3"]);
      await checkArticleSources(page, 6);
      await click('.endlinks a[href="#/software-architecture/2/5"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Domain-Driven Design (DDD)");
      assert.equal(await page.textContent(".sceneText h2"), "System Architecture");
      await checkSketchPair(page, width);
      await page.locator('img[src$="/ddd-contexts.svg"]').evaluate(img => img.decode());
      assert.equal(await page.locator('.text a[href$="/scripts/examples/ddd"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody td").allTextContents(), ["4","6","4","2","0","2"]);
      await checkArticleSources(page, 6);
      await click('.endlinks a[href="#/software-architecture/2/6"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Architekturentscheidungen und Trade-offs");
      assert.equal(await page.textContent(".sceneText h2"), "System Architecture");
      await checkSketchPair(page, width);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/decisions"]').count(), 1);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/decisions/template.md"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody tr:nth-child(2) > *").allTextContents(), ["40","20","15 min"]);
      await checkArticleSources(page, 6);
      await click('.endlinks a[href="#/software-architecture/3/1"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Horizontale und vertikale Skalierung");
      assert.equal(await page.textContent(".sceneText h2"), "System Design");
      await checkSketchPair(page, width);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/scaling"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody td").allTextContents(), ["1","1","0","1","1","2","1","2"]);
      await checkArticleSources(page, 7);
      await click('.endlinks a[href="#/software-architecture/3/2"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Load Balancing");
      assert.equal(await page.textContent(".sceneText h2"), "System Design");
      await checkSketchPair(page, width);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/balancing"]').count(), 1);
      for (const [col, targets] of [[2, "ABABA"], [3, "ABBBB"]]) {
        const cells = page.locator(".guide-table tbody td:nth-child(" + col + ")");
        assert.equal((await cells.allTextContents()).join(""), targets);
      }
      await checkArticleSources(page, 7);
      await click('.endlinks a[href="#/software-architecture/3/3"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Caching");
      assert.equal(await page.textContent(".sceneText h2"), "System Design");
      await checkSketchPair(page, width);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/caching"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody tr:last-child td").allTextContents(), ["9,99 €","12,99 €"]);
      await checkArticleSources(page, 7);
      await click('.endlinks a[href="#/software-architecture/3/4"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Message Queues und Event Streaming");
      assert.equal(await page.textContent(".sceneText h2"), "System Design");
      await checkSketchPair(page, width);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/messaging"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody td").allTextContents(), ["P1, P2","6","P1, P2","6","P2, P3","5"]);
      await checkArticleSources(page, 8);
      await click('.endlinks a[href="#/software-architecture/3/5"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Verteilte Systeme");
      assert.equal(await page.textContent(".sceneText h2"), "System Design");
      await checkSketchPair(page, width);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/distributed"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody td").allTextContents(), ["offen","storniert","kein Eintrag","storniert"]);
      await checkArticleSources(page, 6);
      await click('.endlinks a[href="#/software-architecture/3/6"]');
      await page.reload({waitUntil:"load",timeout:30000});
      assert.equal(await page.textContent(".text h1"), "Fehlertoleranz und Redundanz");
      assert.equal(await page.textContent(".sceneText h2"), "System Design");
      await checkSketchPair(page, width);
      assert.equal(await page.locator('.text a[href$="/scripts/examples/resilience"]').count(), 1);
      assert.deepEqual(await page.locator(".guide-table tbody td").allTextContents(), ["4","6","0","4","4","2","6","6","0"]);
      await checkArticleSources(page, 7);
      await click(".text .crumb a");
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/3/6"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/3/5"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/3/4"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/3/3"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/3/2"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/3/1"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/2/6"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/2/5"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/2/4"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/2/3"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/2/2"]:not(.planned)').count(), 1);
      assert.equal(await page.locator('.sprigs a[href="#/software-architecture/2/1"]:not(.planned)').count(), 1);
      assert.equal(await page.locator(".branchGroup").first().locator(".sprigs .planned").count(), 0);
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
        assert.doesNotMatch(await page.innerHTML(".library"), project);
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
