import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { loadCases } from 'wiki-search/src/data.js'

const require = createRequire(import.meta.url)
const real = process.argv.includes('--model')
const live = process.argv.includes('--live')
const url = live ? 'https://werzingerma.github.io/' : 'https://wiki.test/'
const root = resolve('dist/portfolio/browser')
const baseline = require('wiki-search/results/keyword.json')
const release = Object.values(require('wiki-search/results/final.json').sets).flatMap((s) => s.rows)
const cases = loadCases('dev')
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } })
  const ctx = page.context()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let assets = 0,
    downloads = 0
  ctx.on('request', (req) => {
    if (req.url().includes('/engineering/search/')) assets++
    if (req.url().startsWith('https://huggingface.co/')) downloads++
  })
  if (!live)
    await ctx.route(url + '**', (route) => {
      const file = resolve(root, '.' + new URL(route.request().url()).pathname)
      assert(file === root || file.startsWith(root + sep))
      return route.fulfill({ path: file === root ? resolve(root, 'index.html') : file })
    })
  if (!real) await ctx.route('https://huggingface.co/**', (r) => r.abort())
  const home = page.getByLabel('Im Wiki suchen')
  const full = page.getByLabel('Suchbegriff', { exact: true })
  const options = page.locator('.search-options')
  const first = page.locator('main a.row').first()
  const status = options.getByRole('status')
  const question = cases.find((c) => c.id === 'dev-018').query
  await page.goto(url)
  await home.waitFor()
  if (!(await options.count())) {
    assert(!real && !live && readFileSync('src/search-config.ts', 'utf8').includes('"current":false'))
    console.log('Nur Wortsuche, Index veraltet')
  } else {
    for (const [view, input, selector] of [
      ['home', home, '.suggestion'],
      ['full', full, 'main a.row'],
    ]) {
      if (view === 'full') await page.goto(url + '#suche')
      for (const c of release) {
        await input.fill(c.query)
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        const ids = await page
          .locator(selector)
          .evaluateAll((els) => els.slice(0, 5).map((el) => el.hash.slice(1)))
        const run = c.results[view === 'home' ? 'suggest' : 'words'].narrow
        assert.deepEqual(ids, run.ids, view + ' ' + c.id)
        const note = await page.locator('.alias-notice strong').allTextContents()
        assert.deepEqual(note, run.alternative ? ['„' + run.alternative + '“'] : [], c.id)
      }
    }
    assert.equal(assets + downloads, 0)
    console.log(
      '596 Wortlisten samt alternativer Schreibweisen wie im Benchmark. Keine Modelldateien geladen.',
    )
    await page.goto(url + '#labor')
    await page.locator('a[href="#suchlabor"]').click()
    const lab = page.locator('mw-search-lab')
    const score = lab.locator('[data-method="hybrid"] strong')
    const currentQuestion = lab.locator('.pickers select').last()
    const hybridFirst = lab.locator('[data-list="hybrid"] a').first()
    await score.waitFor()
    assert.equal(await score.innerText(), '77 / 87')
    assert.equal(await currentQuestion.inputValue(), 'dev-018')
    assert.equal(await hybridFirst.getAttribute('href'), '#n34')
    await lab.getByRole('button', { name: 'Temperatur' }).click()
    await lab.locator('[data-list="hybrid"] .empty').waitFor()
    await lab.getByRole('button', { name: 'Phase 03', exact: false }).click()
    await hybridFirst.waitFor()
    assert.equal(await hybridFirst.getAttribute('href'), '#n52')
    assert.equal(await score.innerText(), '79 / 87')
    await lab.locator('figure select').selectOption('falsePositives')
    await score.getByText('2 / 13').waitFor()
    await lab.getByRole('button', { name: 'GitHub-Rechnung' }).click()
    await lab.locator('[data-list="hybrid"]').getByText('Fehlalarm').waitFor()
    await lab.locator('aside select').selectOption('e5')
    await lab.locator('output').getByText('0,867').waitFor()
    await lab.getByRole('slider').press('End')
    await lab.locator('output').getByText('1,000').waitFor()
    await lab.locator('aside select').selectOption('minilm')
    await lab.locator('output').getByText('0,566').waitFor()
    await lab.locator('.pickers select').first().selectOption('requested')
    assert.equal(await currentQuestion.locator('option').count(), 39)
    await lab.getByRole('button', { name: 'Nächste Frage' }).click()
    await lab.getByText('Bis zu fünf Treffer anzeigen').click()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await lab.getByText('Eigene Frage', { exact: true }).click()
    await options.locator('summary').waitFor()
    await lab.locator('input[type=search]').fill('Lernarte')
    await lab.locator('[data-list="words"] a[href="#n41"]').waitFor()
    assert.equal(downloads, 0)
    assert.equal(assets, 1)
    console.log('Suchlabor mit vorberechneten Ergebnissen und eigener Frage OK.')
    const demo = page.locator('mw-rerank')
    await lab.getByRole('button', { name: '100 Testfragen' }).click()
    if (!live) await ctx.route('**/search/rerank.json', (route) => route.abort(), { times: 1 })
    await lab.locator('a[href="#reranking"]').click()
    if (!live) await demo.getByText('Erneut versuchen').click()
    await demo.locator('.hit a[href="#n72"]').waitFor()
    assert.equal(await demo.locator('option').count(), 180)
    assert.equal(downloads, 0)
    assert.equal(assets, live ? 2 : 3)
    console.log('Re-Ranking lädt nur die Messwerte.')
    await page.goto(url + '#labor')
    if (!live) await ctx.route('**/search/candidates.json', (r) => r.abort(), { times: 1 })
    await page.locator('a[href="#kandidaten"]').click()
    const candidates = page.locator('mw-candidates')
    if (!live) await candidates.getByText('Erneut versuchen').click()
    await candidates.locator('[data-run="expanded"] a[href="#n36"]').waitFor()
    assert.equal(downloads, 0)
    assert.equal(assets, live ? 3 : 5)
    console.log('Retrieval-Vergleich ohne neue Modell- oder Indexdateien OK.')
    await page.goto(url + '#suchprojekt')
    await page.locator('mw-final select').waitFor()
    assert.equal(downloads, 0)
    assert.equal(assets, live ? 4 : 6)
    await page.goto(url + '#suche')
    await full.fill(question)
    await page.locator('a.row[href="#n57"]').waitFor()
    await options.locator('summary').click()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await options.getByText('Laden und einschalten').click()
    if (!real) {
      await status.getByText(/nicht verfügbar/).waitFor()
      assert.equal(await first.getAttribute('href'), '#n57')
      assert.equal(downloads, 1)
      console.log('Blockierter Download lässt die Wortsuche aktiv.')
    } else {
      await status.getByText(/Mit Treffern/).waitFor({ timeout: 180000 })
      assert.equal(await first.getAttribute('href'), '#n34')
      const count = downloads
      assert.equal(count, 3)
      console.log('Modell in Chrome geladen. Prüfe alle 298 Eingaben mit aktiviertem Fallback.')
      for (const c of release) {
        const run = c.results.full.narrow
        await full.fill(c.query)
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        await status.getByText(run.requested ? /Mit Treffern|Keine zusätzlichen/ : /Nur Wortsuche/).waitFor()
        const ids = await page
          .locator('main a.row')
          .evaluateAll((els) => els.slice(0, 5).map((el) => el.hash.slice(1)))
        assert.deepEqual(ids, run.ids, c.id)
        assert.deepEqual(
          await page.locator('.alias-notice strong').allTextContents(),
          run.alternative ? ['„' + run.alternative + '“'] : [],
          c.id,
        )
      }
      await full.fill(question)
      await page.waitForTimeout(380)
      await full.fill('E17')
      await status.getByText(/Nur Wortsuche/).waitFor()
      await page.waitForTimeout(850)
      assert.equal(await first.getAttribute('href'), '#' + baseline.full.ranked.results['dev-087'][0])
      // Repeating a known term still gives a complete match and skips the encoder.
      await full.fill('Fantasiequark '.repeat(140))
      await status.getByText(/zu lang/).waitFor()
      await page.goto(url + '#start')
      await home.fill(question)
      await status.getByText(/Mit Treffern/).waitFor()
      assert.equal(await page.locator('.suggestion').first().getAttribute('href'), '#n34')
      await page.goto(url + '#suchlabor')
      await lab.getByText('Eigene Frage', { exact: true }).click()
      const own = lab.locator('input[type=search]')
      await own.fill('Random Forest')
      await lab.locator('[data-list="model"] a[href="#n28"]').waitFor()
      await own.fill(question)
      await lab.locator('[data-list="hybrid"] a[href="#n34"]').waitFor()
      assert.equal(downloads, count)
      await page.goto(url + '#start')
      await page.reload()
      await options.locator('summary').click()
      await options.getByText('Modell starten').click()
      await home.fill(question)
      await status.getByText(/Mit Treffern/).waitFor({ timeout: 60000 })
      assert.equal(downloads, count)
      await options.getByText('Modelldaten löschen').click()
      await options.getByText('Laden und einschalten').waitFor()
      assert.equal(await page.locator('.suggestion').first().getAttribute('href'), '#n57')
      console.log('Modelltreffer, schnelle Eingaben, lange Frage, Wiederverwendung und Löschen OK.')
    }
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
