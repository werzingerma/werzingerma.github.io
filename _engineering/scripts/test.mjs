import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  docs,
  weeks,
  dataset,
  chapters,
  report,
  guides,
  study,
  holdout,
  reranking,
  candidates,
  conclusion,
} from '../src/generated.ts'
import { rerank, strategies } from 'wiki-search/src/rerank.js'
import { knobs, calculate } from '../src/math.ts'
import { createRequire } from 'node:module'
import { buildIndex } from 'wiki-search/src/search.js'
import { buildKeywordIndex } from 'wiki-search/src/keyword.js'
import { prepare, evaluateLab } from '../src/benchmark.ts'
const text = (f) => readFileSync(f, 'utf8')
test('Suchlabor reproduziert beide Schwellen für alle Modelle und Entwicklungsfragen', (t) => {
  if (text('src/search-config.ts').includes('"current":false')) return t.skip('Index veraltet')
  const require = createRequire(import.meta.url)
  const original = buildIndex(docs)
  const words = buildKeywordIndex(docs)
  const data = JSON.parse(text('dist/portfolio/browser/assets/engineering/search/benchmark.json'))
  assert.equal(data.cases.length, 100)
  assert.ok(data.cases.every((c) => /^dev-\d{3}$/.test(c.id)))
  const prepared = data.cases.map((c) => ({ ...c, trace: prepare(original, words, c.query) }))
  const baseline = require('wiki-search/results/baseline.json').full
  const keywords = require('wiki-search/results/keyword.json').full.ranked
  const semantic = require('wiki-search/results/semantic.json').models
  const hybrid = require('wiki-search/results/hybrid.json').models
  assert.deepEqual(Object.keys(data.rankings).sort(), ['e5', 'gemma', 'minilm'])
  for (const [name, ranking] of Object.entries(data.rankings)) {
    for (const mode of ['standard', 'strict']) {
      const expected = hybrid[name][mode].full.fallback
      const { rows, summaries } = evaluateLab(prepared, ranking, ranking[mode])
      assert.deepEqual(
        rows.filter((c) => c.trace.request).map((c) => c.id),
        expected.requests,
      )
      for (const [i, c] of rows.entries()) {
        assert.deepEqual(c.lists.original, baseline.rows[i].results)
        assert.deepEqual(c.lists.words, keywords.results[c.id])
        assert.deepEqual(c.lists.hybrid, expected.changed[c.id] ?? keywords.results[c.id])
        if (mode === 'standard')
          assert.deepEqual(
            c.lists.model,
            semantic[name].results[c.id].filter((h) => h.accepted).map((h) => h.id),
          )
      }
      for (const { method, requests, ...summary } of summaries) {
        const reference = {
          original: baseline,
          words: keywords,
          hybrid: expected,
          model: mode === 'standard' ? semantic[name].full.filtered : null,
        }[method]
        if (reference) assert.deepEqual(summary, reference.summary)
        assert.equal(requests, { original: 0, words: 0, model: 100, hybrid: 39 }[method])
      }
    }
  }
})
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
test('Projektbericht zeigt die eingefrorenen Ergebnisse ohne das Suchlabor zu verändern', () => {
  const { full, details } = createRequire(import.meta.url)('wiki-search/results/holdout.json')
  const methods = [
    'baseline',
    'ranked',
    'gemma.strict.semantic',
    'gemma.strict.fallback',
    'gemma.strict.empty',
  ]
  assert.equal(holdout.length, 50)
  assert.equal(holdout.filter((c) => c.requested).length, 31)
  assert.equal(holdout.filter((c) => c.win).length, 4)
  assert.equal(holdout.filter((c) => c.loss).length, 1)
  assert.ok(!docs.some((d) => d.id === study.id))
  assert.equal(holdout[23].id, 'holdout-024')
  for (const [i, c] of holdout.entries()) {
    assert.equal(c.query, details[i].query)
    assert.deepEqual(
      c.lists,
      methods.map((name) => full.runs[name].results[c.id]),
    )
    assert.deepEqual(
      c.expected,
      Object.keys(details[i].relevance).filter((id) => details[i].relevance[id] >= 2),
    )
  }
  const lab = JSON.parse(text('dist/portfolio/browser/assets/engineering/search/benchmark.json'))
  assert.ok(!lab.cases.some((row) => holdout.some((c) => c.query === row.query)))
  assert.match(study.html, /32\/43/)
  assert.match(study.tail, /Idempotenz/)
})
test('Alle 180 Ranglisten stimmen mit dem Re-Ranking-Versuch überein', () => {
  const rows = JSON.parse(text('dist/portfolio/browser/assets/engineering/search/rerank.json'))
  const sets = createRequire(import.meta.url)('wiki-search/results/rerank.json')
  assert.equal(new Set(rows.map((r) => r.id)).size, 180)
  assert.deepEqual(
    rows,
    Object.values(sets).flatMap((s) => s.details),
  )
  assert.ok(!docs.some((d) => d.id === reranking.id))
  assert.match(reranking.html, /Cross-Encoder/)
  assert.match(reranking.tail, /20\/24/)
  const articles = new Set(docs.map((d) => d.id))
  for (const r of rows) {
    for (const id of [...r.ids, ...Object.keys(r.relevance)]) assert.ok(articles.has(id), id)
    const { runs } = sets[r.id.split('-')[0]]
    for (const mode of strategies) {
      assert.deepEqual(rerank(r.ids, r.scores, mode, r.requested).ids, runs[mode].results[r.id], r.id)
    }
  }
})
test('Sieben Retrieval-Varianten und 210 Fragen entsprechen dem Benchmark', () => {
  const data = JSON.parse(text('dist/portfolio/browser/assets/engineering/search/candidates.json'))
  assert.deepEqual(data, createRequire(import.meta.url)('wiki-search/results/retrieval.json'))
  assert.ok(!docs.some((d) => d.id === candidates.id))
  assert.match(candidates.html, /F1-Score/)
  assert.match(candidates.tail, /19\/24/)
  const rows = Object.values(data.sets).flatMap((s) => s.rows)
  assert.equal(new Set(rows.map((r) => r.id)).size, 210)
  const ids = new Set(docs.map((d) => d.id))
  for (const row of rows) {
    assert.equal(Object.keys(row.runs).length, 7)
    for (const run of Object.values(row.runs)) {
      for (const id of [...row.expected, ...run.ids, ...run.words, ...run.semantic])
        assert.ok(ids.has(id), id)
    }
  }
})
test('Abschlussbericht verwendet die freigegebenen Ranglisten für alle fünf Gruppen', () => {
  const { sets, decisions } = createRequire(import.meta.url)('wiki-search/results/final.json')
  assert.equal(decisions.narrow.passed, true)
  const rows = JSON.parse(text('dist/portfolio/browser/assets/engineering/search/final.json'))
  const source = Object.values(sets).flatMap((s) => s.rows)
  assert.equal(new Set(rows.map((r) => r.id)).size, 298)
  assert.ok(!docs.some((d) => d.id === conclusion.id))
  assert.match(conclusion.html, /Wikidata/)
  assert.match(conclusion.tail, /196\/246/)
  for (const [i, r] of rows.entries()) {
    const ref = source[i]
    assert.equal(r.id, ref.id)
    assert.equal(r.query, ref.query)
    assert.deepEqual(
      r.expected,
      Object.keys(ref.relevance).filter((id) => ref.relevance[id] >= 2),
    )
    for (const mode of ['words', 'full']) assert.deepEqual(r[mode], ref.results[mode])
  }
})
test('Lernplan und interne Verweise sind vollständig', () => {
  assert.equal(weeks.length, 8)
  assert.ok(weeks.every((w) => w.title && w.goal && w.html))
  const ids = new Set([...docs, ...guides, study, reranking, candidates, conclusion].map((d) => d.id))
  assert.equal(ids.size, docs.length + guides.length + 4)
  assert.equal(chapters.length, 9)
  assert.deepEqual(
    docs.filter((d) => d.num).map((d) => d.num),
    Array.from({ length: 100 }, (_, i) => i + 1),
  )
  for (const s of [
    ...docs.map((d) => d.html + d.tail),
    study.html + study.tail,
    reranking.html + reranking.tail,
    candidates.html + candidates.tail,
    conclusion.html + conclusion.tail,
    text('src/search-lab.html'),
    ...weeks.map((w) => w.html),
    text('src/app.html'),
    text('src/illustrations.ts'),
  ]) {
    for (const [, id] of s.matchAll(/href="#([\w-]+)"/g))
      assert.ok(
        ids.has(id) ||
          ['best-practices', 'wissen', 'projekte', 'start', 'suche', 'labor', 'suchlabor'].includes(id),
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
