import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { docs, weeks, dataset, chapters, report, guides } from '../src/generated.ts'
import { knobs, calculate } from '../src/math.ts'
const text = (f) => readFileSync(f, 'utf8')
test('Testdaten haben eindeutige Quellen und passende Kunden', () => {
  const { documents, dev, holdout } = dataset
  assert.deepEqual([documents.length, dev.length, holdout.length], [8, 20, 5])
  assert.equal(new Set(documents.map((d) => d.source)).size, 8)
  for (const q of [...dev, ...holdout])
    if (q.expected !== null)
      assert.ok(documents.some((d) => d.tenant === q.tenant && d.source === q.expected))
  assert.equal(dev.filter((q) => q.expected === null).length, 4)
  for (const row of report) {
    assert.equal(row.results.length, dev.length)
    row.results.forEach((v, i) =>
      assert.ok(!v || documents.some((d) => d.tenant === dev[i].tenant && d.source === v)),
    )
  }
})
test('Lernplan und interne Verweise sind vollständig', () => {
  assert.equal(weeks.length, 8)
  assert.ok(weeks.every((w) => w.title && w.goal && w.html))
  const ids = new Set([...docs, ...guides].map((d) => d.id))
  assert.equal(ids.size, docs.length + guides.length)
  assert.equal(chapters.length, 9)
  assert.deepEqual(
    docs.filter((d) => d.num).map((d) => d.num),
    Array.from({ length: 100 }, (_, i) => i + 1),
  )
  for (const s of [
    ...docs.map((d) => d.html + d.tail),
    ...weeks.map((w) => w.html),
    text('src/app.html'),
    text('src/illustrations.ts'),
  ]) {
    for (const [, id] of s.matchAll(/href="#([\w-]+)"/g))
      assert.ok(
        ids.has(id) || ['best-practices', 'wissen', 'projekte', 'start', 'suche', 'labor'].includes(id),
        id,
      )
  }
})
test('Alle Regler liefern für den ganzen Wertebereich endliche Ergebnisse', () => {
  for (const d of docs.filter((d) => d.kind === 'I' || d.num === 78)) {
    const [, min, max, step] = knobs[d.num]
    for (let i = 0; i <= Math.round((max - min) / step); i++) {
      const r = calculate(d.num, min + step * i)
      assert.ok(r.values.length && [...r.values, ...r.other].every(Number.isFinite), d.title)
      if (!r.line) assert.equal(r.names.length, r.values.length)
    }
  }
})
test('Lernrate und Grenzfälle', () => {
  assert.equal(calculate(41, 0.5).values.at(-1), 0)
  assert.equal(calculate(41, 1).values.at(-1), 2)
  assert.equal(calculate(86, 5).values[2], 100)
  assert.equal(calculate(86, 6).values[2], 2000)
  assert.deepEqual(calculate(78, 1).values, [1, 0])
  assert.deepEqual(calculate(78, 0).values, [1, 1])
})
test('Pages-Bundle enthält alle referenzierten Dateien', () => {
  const dir = 'dist/portfolio/browser/'
  const html = text(dir + 'index.html')
  assert.match(html, /base href="\.\/"/)
  for (const [, asset] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g))
    assert.ok(text(dir + asset).length > 0)
  assert.doesNotMatch(text('preview.html'), /<base |<script src=|<link rel="stylesheet"/)
})

test('Projektliste, Artikelumfang und Originalquellen', () => {
  assert.deepEqual(
    docs
      .filter((d) => d.section === 'Projekt')
      .map((d) => d.id)
      .sort(),
    ['gesten', 'osws', 'pii'],
  )
  assert.deepEqual(
    docs
      .filter((d) => d.section === 'Labor')
      .map((d) => d.id)
      .sort(),
    ['llm-bench', 'rag-lab'],
  )
  for (const d of docs.filter((d) => d.num)) assert.ok(d.body.split(/\s+/).length >= 90, d.title)
  const practices = docs.filter((d) => d.section === 'Best Practices')
  assert.equal(practices.length, 6)
  for (const d of practices) assert.match(d.html, /https:\/\/(www\.anthropic\.com|openai\.com)\//)
  assert.doesNotMatch(text('src/app.html'), /Tech Radar|werzingerma.github.io\/(notes|projects)\//)
})

test('Jedes Wiki-Thema gehört zu genau einem Abschnitt seines Kapitels', () => {
  assert.equal(guides.length, chapters.length)
  guides.forEach((g, i) => {
    const notes = docs.filter((d) => d.chapter === chapters[i] && d.section === 'Wissen')
    assert.deepEqual(
      g.groups.flatMap((b) => b.ids).sort((a, b) => a - b),
      notes.map((d) => d.num),
    )
    assert.ok(g.lead && g.title && g.end && g.groups.every((b) => b.heading && b.text))
  })
})
