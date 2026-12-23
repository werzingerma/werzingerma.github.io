import { readFileSync as read, writeFileSync, readdirSync } from 'node:fs'
import { parse } from 'yaml'
import { marked } from 'marked'
const text = (f) => read(f, 'utf8').replaceAll('\r', '').trim()
const docs = readdirSync('content')
  .filter((f) => f.endsWith('.md'))
  .sort()
  .map((f) => {
    const raw = text('content/' + f)
    const [, meta, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? []
    if (!meta || !body) throw Error(f)
    const data = parse(meta)
    if (
      !data.title ||
      !data.topic ||
      !data.summary ||
      !['Wissen', 'Best Practices', 'Projekt'].includes(data.section)
    )
      throw Error('Metadaten fehlen in ' + f)
    return { id: f.slice(0, -3), num: 0, kind: 'D', ...data, body }
  })
const special = {
  49: [
    'gesten',
    'Gesten aus Pixeln',
    'PyTorch und Ereigniskameras',
    'Wie erkennt ein Netz eine Handbewegung, wenn die Kamera nur Änderungen aufzeichnet?',
  ],
  64: [
    'llm-bench',
    'Lokale LLMs vergleichen',
    'Python und Ollama',
    'Ein kleines Kommandozeilenprogramm. Zwanzig Fragen, zwei Modelle und ein fester Satz an Quellen.',
  ],
  70: [
    'rag-lab',
    'Wie findet RAG die richtige Anleitung?',
    'Suche und Evaluation',
    'Wie findet eine Suche die richtige Anleitung, wenn zwei Firmen denselben Fehlercode verwenden?',
  ],
  96: [
    'pii',
    'Datenschutz vor dem LLM',
    'Python und spaCy',
    'Wie viel von einem Supportticket bleibt übrig, wenn ich Namen und Adressen maskiere?',
  ],
}
const chapters = []
for (const file of readdirSync('content/wissen').sort()) {
  const [header, ...sections] = text('content/wissen/' + file).split('\n## ')
  const chapter = header.slice(2).trim()
  chapters.push(chapter)
  for (const s of sections) {
    const [, n, kind, name, body] = s.trim().match(/^(\d+) ([DIEPL]) (.*)\n\n([\s\S]+)$/) ?? []
    if (!body) throw Error(file + ': ' + s)
    const [id, title, topic, summary] = special[n] ?? ['n' + n, name, chapter, body.split('\n')[0]]
    docs.push({
      id,
      num: +n,
      kind,
      title,
      topic,
      summary,
      body,
      section: kind === 'P' ? 'Projekt' : kind === 'L' ? 'Labor' : 'Wissen',
      chapter,
      name,
    })
  }
}
const guides = parse(text('content/guides.yaml'))
const payloads = JSON.parse(text('experiments/payloads.json'))
for (const doc of docs) {
  const [before, after = ''] = doc.body.split('<!-- payloads -->')
  // The top two Markdown levels in numbered notes are reserved for the chapter and note.
  const body = doc.num ? before.replace(/^### /gm, doc.section === 'Wissen' ? '#### ' : '## ') : before
  doc.html = marked.parse(body)
  doc.tail = marked.parse(after)
}
const weeks = parse(text('content/plan.yaml'))
const dataset = JSON.parse(text('rag-support.json'))
const report = JSON.parse(text('experiments/report.json'))
const cli = text('experiments/llm_bench.py')
// Reports stay outside the corpus they evaluate.
const searchRoot = 'node_modules/wiki-search/'
function searchReport(file, id, name, marker) {
  const [headline, summary, ...sections] = text(searchRoot + file).split('\n\n')
  const body = sections.join('\n\n').replaceAll('https://werzingerma.github.io/#', '#')
  const [before, after] = body.split(marker)
  if (!headline.startsWith('# ') || !after) throw Error('Unvollständiger Suchbericht')
  return {
    id,
    section: 'Labor',
    topic: 'Projektbericht · ' + name,
    kind: 'D',
    num: 0,
    title: headline.slice(2),
    name,
    summary,
    body,
    html: marked.parse(before),
    tail: marked.parse(after),
  }
}
const study = searchReport('report.md', 'wiki-search', 'Wiki Search', '<!-- holdout -->')
const reranking = searchReport('reranking.md', 'reranking', 'Re-Ranking', '<!-- reranking -->')
const candidates = searchReport('retrieval.md', 'kandidaten', 'Retrieval', '<!-- candidates -->')
const conclusion = searchReport('final.md', 'suchprojekt', 'Wiki-Suche', '<!-- final -->')
const {
  full: { runs },
  details,
} = JSON.parse(text(searchRoot + 'results/holdout.json'))
const fallback = runs['gemma.strict.fallback']
const holdout = details.map(({ id, query, relevance, win, loss }) => ({
  id,
  query,
  win,
  loss,
  requested: fallback.requested.includes(id),
  expected: Object.keys(relevance).filter((key) => relevance[key] >= 2),
  lists: [
    runs.baseline,
    runs.ranked,
    runs['gemma.strict.semantic'],
    fallback,
    runs['gemma.strict.empty'],
  ].map((run) => run.results[id]),
}))
writeFileSync(
  'src/generated.ts',
  Object.entries({ docs, weeks, dataset, chapters, report, cli, guides, payloads, study, holdout, reranking, candidates, conclusion })
    .map(([k, v]) => 'export const ' + k + ' = ' + JSON.stringify(v))
    .join('\n'),
)
