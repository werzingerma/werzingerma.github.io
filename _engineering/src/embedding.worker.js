import { Tokenizer } from '@huggingface/tokenizers'
import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'
import { createSemanticIndex } from 'wiki-search/src/semantic.js'

const { model, cache: cacheName, digest, maxLength } = MANIFEST
const base = 'https://huggingface.co/' + model.repo + '/resolve/' + model.revision + '/'
const local = new URL('./', import.meta.url)
const weights = 'onnx/model_quantized.onnx_data'
let cache, tokenizer, session, rank
let received = 0

async function verified(bytes, expected) {
  const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  if (Array.from(sha, (v) => v.toString(16).padStart(2, '0')).join('') !== expected) throw Error('checksum')
  return bytes
}

// Store only public model bytes. A corrupt or incomplete entry never reaches the runtime.
async function load(path) {
  const url = base + path
  const count = MANIFEST.parts[path] ?? 1
  const keys = Array.from({ length: count }, (_, i) => (count === 1 ? url : url + '?part=' + i))
  if (cache) {
    try {
      const responses = await Promise.all(keys.map((key) => cache.match(key)))
      if (responses.every(Boolean)) {
        const blobs = await Promise.all(responses.map((r) => r.blob()))
        return await verified(new Uint8Array(await new Blob(blobs).arrayBuffer()), model.files[path])
      }
    } catch {
      await Promise.all(keys.map((key) => cache.delete(key).catch(() => {})))
    }
  }
  const response = await fetch(url, {
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(600000),
  })
  if (!response.ok) throw Error('download')
  const reader = response.body.getReader()
  const chunks = []
  let length = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    const before = Math.floor(received / 1e6)
    length += value.length
    received += value.length
    if (received > 332e6) throw Error('size')
    chunks.push(value)
    const mb = Math.floor(received / 1e6)
    if (before !== mb) postMessage({ type: 'download', mb })
  }
  const bytes = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  chunks.length = 0
  await verified(bytes, model.files[path])
  if (cache) {
    try {
      const size = Math.ceil(bytes.length / count)
      for (const [i, key] of keys.entries()) {
        await cache.put(key, new Response(bytes.subarray(i * size, (i + 1) * size)))
      }
    } catch {
      cache = null
    }
  }
  return bytes
}

async function start() {
  env.wasm.numThreads = 1
  env.wasm.wasmPaths = { wasm: new URL('ort-wasm-simd-threaded.wasm', local).href }
  const response = await fetch(new URL('documents.f32', local))
  rank = createSemanticIndex(MANIFEST, await verified(new Uint8Array(await response.arrayBuffer()), digest))
  try {
    cache = await caches.open(cacheName)
  } catch {
    cache = null
  }
  tokenizer = new Tokenizer(JSON.parse(new TextDecoder().decode(await load('tokenizer.json'))), {})
  const graph = await load('onnx/model_quantized.onnx')
  const data = await load(weights)
  postMessage({ type: 'initializing' })
  session = await InferenceSession.create(graph, {
    executionProviders: ['wasm'],
    externalData: [{ path: 'model_quantized.onnx_data', data }],
  })
  postMessage({ type: 'ready' })
}

async function search({ query, id }) {
  const { ids } = tokenizer.encode(model.query + query)
  if (ids.length > maxLength) return postMessage({ type: 'long', id, query })
  const tensor = (values) => new Tensor('int64', BigInt64Array.from(values, BigInt), [1, ids.length])
  const output = await session.run({ input_ids: tensor(ids), attention_mask: tensor(ids.map(() => 1)) }, [
    'sentence_embedding',
  ])
  const vector = output.sentence_embedding.data
  const norm = Math.hypot(...vector)
  const hits = rank(vector.map((v) => v / norm)).slice(0, 5)
  postMessage({ type: 'result', id, query, hits })
}

const fail = (error) => {
  console.warn('EmbeddingGemma', error)
  postMessage({ type: 'error' })
}
self.onmessage = ({ data }) => search(data).catch(fail)
start().catch(fail)
