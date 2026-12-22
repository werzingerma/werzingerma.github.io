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
const model = require('wiki-search/results/hybrid.json').models.gemma.strict
const baseline = require('wiki-search/results/keyword.json')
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
      for (const c of cases) {
        await input.fill(c.query)
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        const ids = await page
          .locator(selector)
          .evaluateAll((els) => els.slice(0, 5).map((el) => el.hash.slice(1)))
        assert.deepEqual(ids, baseline[view].ranked.results[c.id], view + ' ' + c.id)
      }
    }
    assert.equal(assets + downloads, 0)
    console.log('200 Wortlisten wie im Benchmark. Keine Modelldateien geladen.')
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
      console.log('Modell in Chrome geladen. Überprüfe die 39 Fallback-Fragen.')
      for (const c of cases.filter((c) => model.full.fallback.requests.includes(c.id))) {
        await full.fill(c.query)
        await page.waitForFunction(() =>
          /Mit Treffern|Keine zusätzlichen/.test(
            document.querySelector('.search-options [role=status]').innerText,
          ),
        )
        const ids = await page
          .locator('main a.row')
          .evaluateAll((els) => els.slice(0, 5).map((el) => el.hash.slice(1)))
        assert.deepEqual(ids, model.full.fallback.changed[c.id] ?? baseline.full.ranked.results[c.id], c.id)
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
