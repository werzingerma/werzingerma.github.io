import { buildIndex, search } from 'wiki-search/src/search.js'
import { buildKeywordIndex, keywordTerms } from 'wiki-search/src/keyword.js'
import { hybridSearch } from 'wiki-search/src/hybrid.js'
import { selectHits } from 'wiki-search/src/semantic.js'
import { score, summarize } from 'wiki-search/src/metrics.js'

export const methods = ['original', 'words', 'model', 'hybrid'] as const
export type Method = (typeof methods)[number]
export type Model = 'gemma' | 'e5' | 'minilm'
type Hit = { id: string; score: number }
type Example = { id: string; query: string; category: string; relevance: Record<string, number> }
export type Benchmark = {
  cases: Example[]
  categories: Record<string, string>
  rankings: Record<Model, { standard: number; strict: number; hits: Record<string, Hit[]> }>
}

export function prepare(
  original: ReturnType<typeof buildIndex>,
  engine: ReturnType<typeof buildKeywordIndex>,
  query: string,
) {
  const options = { method: 'fallback', weight: undefined, threshold: 1 }
  // The callback is empty here. We only need the model request decision and the keyword trace once.
  const result = hybridSearch(engine, query, () => [], options)
  return {
    original: search(original, query).slice(0, 5) as string[],
    words: result.ids as string[],
    wordScores: result.keywords.map((hit: { score: number }) => hit.score) as number[],
    terms: keywordTerms(engine, query) as string[],
    coverage: result.keywords[0]?.coverage ?? 0,
    request: result.semantic !== null,
  }
}

export function rank(trace: ReturnType<typeof prepare>, hits: Hit[], threshold: number) {
  const model: string[] = selectHits(hits, threshold, 5).map((h: Hit) => h.id)
  const { original, words, request } = trace
  const hybrid = request ? [...new Set([...model, ...words])].slice(0, 5) : words
  return { original, words, model, hybrid }
}

export function evaluateLab(
  examples: (Example & { trace: ReturnType<typeof prepare> })[],
  ranking: Benchmark['rankings'][Model],
  threshold: number,
) {
  const rows = examples.map((c) => {
    const hits = ranking.hits[c.id]
    const lists = rank(c.trace, hits, threshold)
    return { ...c, hits, lists }
  })
  const summaries = methods.map((method) => {
    const summary = summarize(
      rows.map((c) => {
        const results = c.lists[method]
        return { results, metrics: score(c.relevance, results, 5) }
      }),
    )
    const requests =
      method === 'model' ? rows.length : method === 'hybrid' ? rows.filter((c) => c.trace.request).length : 0
    return { method, ...summary, requests }
  })
  return { summaries, rows }
}
