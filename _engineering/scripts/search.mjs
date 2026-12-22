import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const model = require('wiki-search/semantic/models.json').gemma
const index = require('wiki-search/data/vectors/gemma/index.json')
const { threshold } = require('wiki-search/results/hybrid.json').models.gemma.strict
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
