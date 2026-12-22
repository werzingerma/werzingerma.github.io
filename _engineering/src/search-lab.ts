import { Component, computed, input, signal, OnDestroy } from '@angular/core'
import { buildIndex } from 'wiki-search/src/search.js'
import { isIdentifier } from 'wiki-search/src/keyword.js'
import { docs } from './generated'
import { config } from './search-config'
import { engine, WikiSearch } from './wiki-search'
import { Benchmark, Model, Method, evaluateLab, prepare, rank, methods } from './benchmark'

const labels = {
  hit1: 'Richtiger erster Treffer',
  recall: 'Recall@5',
  mrr: 'MRR@5',
  ndcg: 'nDCG@5',
  falsePositives: 'Fehlalarme',
  requests: 'Modellanfragen',
}
type Metric = keyof typeof labels
const help: Record<Metric, string> = {
  hit1: 'Bei wie vielen der 87 beantwortbaren Fragen passt gleich der erste Treffer?',
  recall:
    'Welchen Anteil der passenden Artikel finde ich unter den ersten fünf? Jede Frage zählt gleich viel.',
  mrr: 'Platz eins zählt einen Punkt, Platz zwei einen halben, Platz drei ein Drittel. Fehlt eine passende Antwort unter den ersten fünf, gibt es null Punkte.',
  ndcg: 'Hier zählen auch die übrigen Plätze. Gute Antworten weit oben geben mehr Punkte. Ein Wert von 1 entspricht der bestmöglichen Reihenfolge.',
  falsePositives:
    'Bei 13 Fragen hat mein Wiki keine Antwort. Jedes Ergebnis ist hier ein Fehlalarm. Weniger ist besser.',
  requests:
    'Wie oft müsste ich eine Frage einbetten? Für diesen Vergleich sind die Modelltreffer schon berechnet. Die Zahl sagt nichts über Downloads aus.',
}
const names: Record<Model, string> = { gemma: 'EmbeddingGemma', e5: 'E5 Small', minilm: 'MiniLM' }
const titles: Record<Method, string> = {
  original: 'Ursprüngliche Suche',
  words: 'Wortsuche',
  model: 'Semantische Suche',
  hybrid: 'Hybrid mit Fallback',
}
const byId = new Map(docs.map((doc) => [doc.id, doc.title]))
const decimal = (n: number) => n.toFixed(3).replace('.', ',')
@Component({
  selector: 'mw-search-lab',
  templateUrl: './search-lab.html',
  styleUrl: './search-lab.css',
})
export class SearchLab implements OnDestroy {
  search = input.required<WikiSearch>()
  current = config.current
  data = signal<Benchmark | null>(null)
  failed = signal(false)
  custom = signal(false)
  model = signal<Model>('gemma')
  threshold = signal(config.threshold)
  metric = signal<Metric>('hit1')
  group = signal('all')
  selected = signal('dev-018')
  expanded = signal(false)
  names = names
  models = Object.keys(names) as Model[]
  titles = titles
  labels = labels
  metrics = Object.keys(labels) as Metric[]
  help = help
  methods = methods
  decimal = decimal
  title = (id: string) => byId.get(id) ?? id
  private original = buildIndex(docs)
  private controller = new AbortController()
  private prepared = computed(
    () => this.data()?.cases.map((c) => ({ ...c, trace: prepare(this.original, engine, c.query) })) ?? [],
  )
  ranking = computed(() => this.data()?.rankings[this.model()])
  results = computed(() => {
    const ranking = this.ranking()
    return ranking ? evaluateLab(this.prepared(), ranking, this.threshold()) : null
  })
  chart = computed(() =>
    this.results()?.summaries.map((s) => {
      const metric = this.metric()
      const n = s[metric] ?? 0
      const total =
        metric === 'hit1'
          ? s.answerable
          : metric === 'requests'
            ? s.total
            : metric === 'falsePositives'
              ? s.absent
              : 1
      const value = metric === 'hit1' ? s.correctFirst : n
      return {
        method: s.method,
        width: (100 * value) / total,
        text: total === 1 ? decimal(value) : value + ' / ' + total,
      }
    }),
  )
  groups = computed(() => Object.entries(this.data()?.categories ?? {}))
  filtered = computed(
    () =>
      this.results()?.rows.filter((c) => {
        const group = this.group()
        if (group === 'changed') return c.lists.words[0] !== c.lists.hybrid[0]
        if (group === 'requested') return c.trace.request
        return group === 'all' || group === c.category
      }) ?? [],
  )
  picked = computed(() => this.filtered().find((c) => c.id === this.selected()) ?? this.filtered()[0])
  position = computed(() => this.filtered().findIndex((c) => c.id === this.picked()?.id))
  trial = computed(() => {
    if (!this.custom()) return this.picked()
    const query = this.search().labQuery()
    if (!query) return undefined
    const trace = prepare(this.original, engine, query)
    const hits = this.search().labAnswer()?.hits ?? []
    return {
      query,
      trace,
      hits,
      lists: rank(trace, hits, config.threshold),
      relevance: {} as Record<string, number>,
    }
  })
  expected = computed(() =>
    Object.entries(this.trial()?.relevance ?? {})
      .filter(([, grade]) => grade >= 2)
      .map(([id]) => id),
  )
  pending = computed(() => this.custom() && !this.search().labAnswer()?.hits.length)
  cutoff = computed(() => (this.custom() ? config.threshold : this.threshold()))
  similarity(n: number) {
    // At 0.40965 versus 0.410, three decimals would suggest the opposite decision.
    return decimal(n) === decimal(this.cutoff()) ? n.toFixed(7).replace('.', ',') : decimal(n)
  }
  explanation = computed(() => {
    const trial = this.trial()
    if (!trial) return ''
    const { trace, hits, lists } = trial
    const matched = Math.round(trace.terms.length * trace.coverage)
    const first = lists.words[0]
    const intro = !first
      ? 'Die Wortsuche findet keinen Treffer. '
      : trace.terms.length === 1
        ? 'Die Wortsuche erkennt den Suchbegriff. '
        : 'Der erste Worttreffer deckt ' + matched + ' von ' + trace.terms.length + ' Suchbegriffen ab. '
    if (!trace.terms.length) return 'Nach dem Entfernen der Füllwörter bleibt kein Suchbegriff übrig.'
    if (trace.terms.some(isIdentifier))
      return intro + 'Bei Kennungen mit Buchstaben und Ziffern bleibt die hybride Suche bei den Worttreffern.'
    if (!trace.request) return intro + 'Deshalb übernimmt die hybride Suche die Worttreffer direkt.'
    if (!hits.length) return intro + 'Für den Fallback fehlen die Modellwerte.'
    const best = hits[0]
    return (
      intro +
      '„' +
      this.title(best.id) +
      '“ erreicht ' +
      this.similarity(best.score) +
      (lists.model.length
        ? ' und schafft die Schwelle von ' +
          decimal(this.cutoff()) +
          '. ' +
          (first === best.id
            ? 'Beide Verfahren setzen denselben Artikel auf Platz eins.'
            : 'Der Artikel rückt auf Platz eins.')
        : ' und bleibt unter der Schwelle von ' +
          decimal(this.cutoff()) +
          '. ' +
          (first ? 'Die Worttreffer bleiben stehen.' : 'Die Liste bleibt leer.'))
    )
  })

  constructor() {
    if (this.current) this.load()
  }
  async load() {
    this.failed.set(false)
    try {
      const embedded = document.getElementById('benchmark')
      if (embedded) {
        this.data.set(JSON.parse(embedded.textContent!))
        return
      }
      const response = await fetch('assets/engineering/search/benchmark.json', {
        signal: this.controller.signal,
      })
      if (!response.ok) throw Error()
      this.data.set(await response.json())
    } catch {
      this.failed.set(true)
    }
  }
  chooseModel(model: Model) {
    this.model.set(model)
    this.threshold.set(this.data()!.rankings[model].strict)
  }
  chooseGroup(group: string) {
    this.group.set(group)
    this.selected.set(this.filtered()[0]?.id ?? '')
  }
  example(id: string) {
    this.group.set('all')
    this.selected.set(id)
  }
  changeMode(custom: boolean) {
    this.custom.set(custom)
    if (!custom) this.search().labQuery.set('')
  }
  ngOnDestroy() {
    this.controller.abort()
    this.search().labQuery.set('')
  }
}
