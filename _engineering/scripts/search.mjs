import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { categories, loadCases } from 'wiki-search/src/data.js'
import { loadVectors, models } from 'wiki-search/src/vectors.js'
import { rankCases } from 'wiki-search/src/semantic-evaluation.js'

const require = createRequire(import.meta.url)
const model = require('wiki-search/semantic/models.json').gemma
const index = require('wiki-search/data/vectors/gemma/index.json')
const runs = require('wiki-search/results/hybrid.json').models
const { threshold } = runs.gemma.strict
const out = 'public/assets/engineering/search/'
mkdirSync(out, { recursive: true })
const docs = JSON.parse(
  readFileSync('src/generated.ts', 'utf8').split(/\r?\n/)[0].split('export const docs = ')[1],
)
const corpus = docs.map(({ id, title, topic, summary, body, name }) => ({
  id,
  title,
  topic,
  summary,
  body,
  name,
}))
const hash = (data) => createHash('sha256').update(data).digest('hex')
const current = hash(JSON.stringify(corpus, null, 2) + '\n') === index.sha256['corpus.json']
if (!current) console.warn('Der Vektorindex passt nicht mehr zum Wiki. Nur Wortsuche aktiv.')
// Keep the full precision for threshold changes, but ship neither query vectors nor labels from the final test.
const cases = loadCases('dev')
const rankings = {}
for (const name of Object.keys(models)) {
  const ranked = rankCases(cases, loadVectors(name, cases))
  rankings[name] = {
    standard: runs[name].standard.threshold,
    strict: runs[name].strict.threshold,
    hits: Object.fromEntries(
      cases.map(({ id, query }) => [id, ranked.get(query).map(({ id, score }) => ({ id, score }))]),
    ),
  }
}
writeFileSync(out + 'benchmark.json', JSON.stringify({ categories, cases, rankings }))
const comparisons = require('wiki-search/results/rerank.json')
const retrieval = require('wiki-search/results/retrieval.json')
const { sets, decisions } = require('wiki-search/results/final.json')
if (!decisions.narrow.passed) throw Error('Freigaberegeln der Suche verletzt')
const finalRows = Object.values(sets).flatMap(({ rows }) =>
  rows.map(({ id, query, relevance, results }) => ({
    id,
    query,
    expected: Object.keys(relevance).filter((id) => relevance[id] >= 2),
    full: results.full,
    words: results.words,
  })),
)
writeFileSync(out + 'final.json', JSON.stringify(finalRows))
writeFileSync(out + 'candidates.json', JSON.stringify(retrieval))
writeFileSync(out + 'rerank.json', JSON.stringify(Object.values(comparisons).flatMap((s) => s.details)))
const vectors = readFileSync(require.resolve('wiki-search/data/vectors/gemma/documents.f32'))
if (model.revision !== index.revision || hash(vectors) !== index.sha256['documents.f32'])
  throw new Error('Unpassender Suchindex')

const cache = 'wiki-search-' + model.revision
// Chromium can reject individual cache entries larger than 256 MiB.
const parts = { 'onnx/model_quantized.onnx_data': 4 }
const entries = Object.keys(model.files).reduce((sum, path) => sum + (parts[path] ?? 1), 0)
writeFileSync(
  'src/search-config.ts',
  'export const config = ' + JSON.stringify({ current, threshold, cache, entries }),
)
writeFileSync(out + 'documents.f32', vectors)
copyFileSync(
  'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',
  out + 'ort-wasm-simd-threaded.wasm',
)
const { documents, dimensions, maxLength, sha256 } = index
await build({
  entryPoints: ['src/embedding.worker.js'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  outfile: out + 'embedding.js',
  define: {
    MANIFEST: JSON.stringify({
      model,
      documents,
      dimensions,
      maxLength,
      cache,
      parts,
      digest: sha256['documents.f32'],
    }),
  },
})
