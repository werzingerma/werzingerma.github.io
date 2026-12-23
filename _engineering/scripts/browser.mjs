import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome', headless: true })
const url = process.argv[2] || pathToFileURL('preview.html').href
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 940 } })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  await p.goto(url)
  await p.waitForSelector('h1')
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'dist/home.png' })
  const go = async (id) => {
    await p.goto(url + '#' + id)
    await p
      .waitForFunction(
        () =>
          document.activeElement?.tagName === 'MAIN' ||
          location.hash === '#suche' ||
          location.hash === '#start',
        undefined,
        { timeout: 1000 },
      )
      .catch(() => {})
    await p.waitForTimeout(70)
  }
  assert.equal(await p.locator('.hero mw-surface').count(), 0)
  await p.getByLabel('Im Wiki suchen').fill('Random Forest')
  await p.locator('.suggestion[href="#n28"]').waitFor()
  await p.getByText('Alle Projekte').click()
  assert.deepEqual(await p.locator('.project').evaluateAll((els) => els.map((e) => e.hash)), [
    '#osws',
    '#gesten',
    '#pii',
  ])
  await p.locator('.report-link').click()
  await p.locator('mw-final').waitFor()
  await p.locator('.prose a[href="#wiki-search"]').first().click()
  await p.locator('mw-holdout').waitFor()
  assert.equal(await p.locator('.search-study .prose h2').count(), 9)
  await go('projekte')
  await p.locator('.project').first().click()
  await p.locator('article a[href$="osws-scientific-report"]').waitFor()
  await go('radar')
  await p.getByRole('heading', { name: 'Best Practices' }).waitFor()
  assert.equal(await p.locator('.practice').count(), 6)
  await go('tools')
  await p.locator('.measure').getByText('7500 Bytes').waitFor()
  await p.locator('.measure select').selectOption('0')
  await p.locator('.measure').getByText('105 Bytes').waitFor()
  await p.locator('.snippet').getByText('Nord-1').waitFor()
  await p.locator('.measure select').selectOption('8')
  await p
    .locator('.snippet')
    .getByText(/Im Handbuch fehlt/)
    .waitFor()
  await p.locator('.contents a[href="#tools/part-3"]').click()
  await p.locator('.contents a[aria-current][href="#tools/part-3"]').waitFor()
  await p.reload()
  await p.locator('.contents a[aria-current][href="#tools/part-3"]').waitFor()
  await go('rag-lab')
  await p
    .locator('details label input[type=checkbox]')
    .last()
    .evaluate((el) => (el.closest('details').open = true))
  await p.locator('details label input[type=checkbox]').last().check()
  await p.reload()
  await p.getByText('1 / 8').waitFor()
  const download = p.waitForEvent('download')
  await p.getByText('Testdaten herunterladen').click()
  assert.equal((await download).suggestedFilename(), 'rag-support.json')
  await p.locator('article select').selectOption('4')
  await p.getByText('Keine Quelle · Hier würde ich nachfragen.').waitFor()
  await p.getByRole('button', { name: 'Mit Wörterbuch' }).click()
  await p.getByText(/Nord-3 · Das Supportteam/).waitFor()
  await p.keyboard.press('Control+k')
  await p.locator('.query').fill('Timeout')
  await p.locator('.row').first().click()
  await p.locator('article').waitFor()
  await p.setViewportSize({ width: 375, height: 812 })
  const check = async (id) => {
    await go(id)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id)
  }
  for (const id of [
    'start',
    'projekte',
    'wissen',
    'best-practices',
    'osws',
    'migration',
    'tools',
    'schema',
    'agents-md',
    'kontext',
    'evals',
    'rag-lab',
    'mandanten',
    'suche',
    'gesten',
    'pii',
    'llm-bench',
    'wiki-search',
    'reranking',
    'kandidaten',
    'suchprojekt',
    'suchlabor',
    'labor',
  ]) {
    await check(id)
    if (id === 'wiki-search') {
      const report = p.locator('mw-holdout')
      assert.equal(await report.locator('option').count(), 50)
      const fallback = report.locator('.result').nth(3)
      await fallback.locator('a[href="#n79"]').waitFor()
      await report.getByRole('button', { name: 'Agent', exact: true }).click()
      await fallback.getByText('Erste passende Antwort auf Platz 3').waitFor()
      await report.getByRole('button', { name: 'Angular-Version' }).click()
      await fallback.getByText('Fehlalarm').waitFor()
      await report.locator('select').selectOption('0')
      await fallback.locator('a[href="#n27"]').waitFor()
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    if (id === 'suchprojekt') {
      const demo = p.locator('mw-final')
      await demo.locator('select').waitFor()
      assert.equal(await demo.locator('option').count(), 298)
      const current = demo.locator('[data-method="narrow"]')
      const relaxed = demo.locator('[data-method="relaxed"]')
      await relaxed.locator('a[href="#n81"]').waitFor()
      await demo.getByText('Rechnung', { exact: true }).click()
      await relaxed.getByText('Fehlalarm').waitFor()
      await current.getByText('Zu Recht leer').waitFor()
      await demo.getByRole('button', { name: 'PCA', exact: true }).click()
      await current.locator('a[href="#n33"]').waitFor()
      assert.equal(await current.locator('small').count(), 0)
      await demo.getByText('Nur Wortsuche', { exact: true }).click()
      await current.getByText(/Gefunden über „PCA“/).waitFor()
      await demo.locator('select').selectOption('probe-022')
      await current.locator('a[href="#n36"]').waitFor()
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    if (id === 'kandidaten') {
      const demo = p.locator('mw-candidates')
      const question = demo.locator('select').first()
      const method = demo.locator('select').last()
      await question.waitFor()
      assert.equal(await question.inputValue(), 'probe-022')
      assert.equal(await question.locator('option').count(), 210)
      assert.equal(await method.locator('option').count(), 6)
      await demo.locator('[data-run="expanded"] a[href="#n36"]').waitFor()
      await demo.getByText('Bild', { exact: true }).click()
      await demo.locator('[data-run="short"] a[href="#n48"]').waitFor()
      assert.equal(await method.inputValue(), 'short')
      await demo.getByText('Bewerter', { exact: true }).click()
      await demo.locator('[data-run="separate"] a[href="#n83"]').waitFor()
      await demo.getByText('Pronomen', { exact: true }).click()
      await demo.locator('[data-run="combined"] em').waitFor()
      await demo.getByText('Rechnung', { exact: true }).click()
      await demo.locator('[data-run="relaxed"]').getByText('Fehlalarm').waitFor()
      await question.selectOption('transfer-002')
      await method.selectOption('expanded')
      await demo.locator('[data-run="expanded"] a[href="#n30"]').waitFor()
      await demo.locator('summary').click()
      await demo.locator('details a[href="#n30"]').waitFor()
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    if (id === 'reranking') {
      const demo = p.locator('mw-rerank')
      const select = demo.locator('select')
      await select.waitFor()
      assert.equal(await select.inputValue(), 'holdout-019')
      assert.equal(await select.locator('option').count(), 180)
      const target = demo.locator('.hit a[href="#n72"]')
      const position = async (rank) => {
        await demo.getByText('Erste passende Antwort auf Platz ' + rank + '.').waitFor()
        assert.equal(
          await demo
            .locator('.hit')
            .nth(rank - 1)
            .locator('a')
            .getAttribute('href'),
          '#n72',
        )
      }
      await position(1)
      await target.waitFor()
      await demo.getByText('Erste fünf', { exact: true }).click()
      await position(2)
      await demo.getByText('Bisher', { exact: true }).click()
      await position(3)
      await demo.getByText('Pronomen', { exact: true }).click()
      await demo.getByText(/Kein passender Artikel/).waitFor()
      assert.equal(await select.inputValue(), 'probe-011')
      assert.equal(await demo.locator('.hit').count(), 0)
      await select.selectOption('probe-026')
      await demo.getByText(/Fehlalarm/).waitFor()
      await select.selectOption('holdout-001')
      await demo.getByText(/Der einzige Treffer passt/).waitFor()
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    if (id === 'suchlabor' && !(await p.getByText(/Der letzte Vergleich gehört/).count())) {
      await p.locator('[data-method="hybrid"] strong').getByText('77 / 87').waitFor()
      assert.equal(await p.locator('.pickers select').last().inputValue(), 'dev-018')
    }
    if (['start', 'wissen', 'rag-lab', 'labor', 'best-practices'].includes(id))
      await p.screenshot({ path: 'dist/' + id + '.png' })
  }
  const labs = await p.locator('main a[href^="#n"]').evaluateAll((els) => els.map((e) => e.hash.slice(1)))
  assert.equal(labs.length, 30)
  for (const id of labs) {
    await check(id)
    const lab = p.locator('[data-note="' + id + '"] mw-play')
    await p.waitForFunction((id) => {
      const y = document.getElementById(id)?.getBoundingClientRect().top
      return y >= 40 && y < 150
    }, id)
    const slider = lab.locator('input')
    await slider.press('End')
    assert.doesNotMatch(await lab.innerText(), /NaN|undefined/)
    await lab.getByRole('button', { name: 'Zurücksetzen' }).click()
  }
  await go('llm-bench')
  const file = p.locator('input[type=file]')
  await file.setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await p.getByText(/Bitte eine JSON-Datei/).waitFor()
  const example = [
    {
      model: 'dummy',
      runs: [
        { ok: false, ms: 222 },
        { ok: true, ms: 17 },
      ],
    },
  ]
  await file.setInputFiles({
    name: 'valid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(example)),
  })
  await p.getByText('p50 17 ms · p95 222 ms').waitFor()
  await go('wissen')
  assert.equal(await p.locator('.chapter .row').count(), 100)
  await p.locator('.query').fill('Random Forest')
  await p.locator('.chapter a[href="#n28"]').waitFor()
  await p.getByLabel('Format', { exact: true }).selectOption('I')
  await p.locator('.chapter .row').first().click()
  await p.locator('[data-note="n28"] mw-play').waitFor()
  await p.locator('.index-menu').click()
  await p.locator('.contents a[href="#machine-learning/part-1"]').click()
  await p.locator('.index-menu[aria-expanded="false"]').waitFor()
  await p.waitForFunction(() => document.querySelector('#part-1')?.getBoundingClientRect().top < 100)
  assert.deepEqual(errors, [])
  console.log('Navigation, Suche, Messdaten, Download, Fortschritt, 100 Themen, 30 Labs und mobile Breite OK')
} finally {
  await browser.close()
}
