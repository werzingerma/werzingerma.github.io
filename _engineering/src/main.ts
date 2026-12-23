import { Component, HostListener, signal, computed } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { NgTemplateOutlet } from '@angular/common'
import { WikiSearch } from './wiki-search'
import { SearchLab } from './search-lab'
import { docs, dataset, weeks, chapters, report, cli, guides, payloads, study, reranking, candidates, conclusion } from './generated'
import { FinalView } from './final-view'
import { CandidateView } from './candidate-view'
import { HoldoutView } from './holdout-view'
import { RerankView } from './rerank-view'
import { Surface, Cover } from './illustrations'
import { Playground } from './playground'

const byId = new Map([...docs, study, reranking, candidates, conclusion].map((d) => [d.id, d]))
const numbered = docs.filter((d) => d.num)
const route = () =>
  location.hash === '#radar' ? 'best-practices' : location.hash.slice(1).split('/')[0] || 'start'
const get = (id: string) => byId.get(id)!
const readings = guides.map((guide, i) => ({
  ...guide,
  topic: chapters[i],
  section: 'Wissen',
  summary: guide.lead,
  groups: guide.groups.map((g) => ({ ...g, items: g.ids.map((n) => get('n' + n)) })),
}))
const guideFor = new Map(
  readings.flatMap((g) =>
    [g.id, ...g.groups.flatMap((b) => b.items.map((d) => d.id))].map((id) => [id, g] as const),
  ),
)
const projectMap: Record<string, string[]> = {
  'wiki-search': ['reranking','retrieval','vektoren','n22'],
  reranking: ['kandidaten','wiki-search','retrieval','n72'],
  kandidaten: ['suchprojekt','reranking','n68','n81'],
  suchprojekt: ['wiki-search','reranking','kandidaten','n80'],
  osws: ['n91', 'n90', 'n4'],
  migration: ['n76', 'n77', 'n90'],
  'agents-md': ['n14', 'n13'],
  schema: ['n66', 'n54'],
  kontext: ['n65', 'n73'],
  tools: ['n71', 'n72'],
  evals: ['n84', 'n75'],
  gesten: ['n45', 'n46', 'n44'],
  pii: ['n36', 'n79', 'n95'],
  'rag-lab': ['mandanten', 'retrieval', 'tracing', 'n78'],
  'llm-bench': ['n60', 'n63', 'n86'],
}
@Component({ selector: 'app-root', templateUrl: './app.html', imports: [Surface, Cover, Playground, NgTemplateOutlet, SearchLab, HoldoutView, RerankView, CandidateView, FinalView] })
class Portfolio {
  guide = computed(() => guideFor.get(this.page()))
  reading = computed(() => this.guide() ?? this.doc())
  minutes = computed(() => {
    const guide = this.guide()
    const content = guide
      ? [guide.lead, ...guide.groups.flatMap((g) => [g.text, ...g.items.map((d) => d.body)]), guide.end].join(
          ' ',
        )
      : (this.doc()?.body ?? '')
    return Math.max(1, Math.ceil(content.split(/\s+/).length / 190))
  })
  toc = signal<{ id: string; title: string }[]>([])
  active = signal('')
  expandedIndex = signal(false)
  caseIndex = signal(-1)
  exampleMatch = computed(() => {
    const source = report[1].results[this.caseIndex()]
    return dataset.documents.find((d) => d.source === source)
  })
  payload = computed(() => {
    const rows = this.caseIndex() < 0 ? payloads : [payloads[this.caseIndex()]]
    return {
      all: rows.reduce((s, r) => s + r.all, 0),
      one: rows.reduce((s, r) => s + r.one, 0),
      calls: rows.reduce((s, r) => s + r.calls, 0),
      questions: rows.length,
    }
  })
  nav = [
    ['start', 'Start'],
    ['projekte', 'Projekte'],
    ['wissen', 'Wissen'],
    ['labor', 'Labor'],
    ['best-practices', 'Best Practices'],
  ]
  formats: Record<string, string> = { D: 'Notiz', I: 'Interaktiv', E: 'Versuch', P: 'Projekt', L: 'Labor' }
  formatsList = Object.keys(this.formats)
  projects = ['osws', 'gesten', 'pii'].map(get)
  study = study
  reranking = reranking
  candidates = candidates
  conclusion = conclusion
  featured = ['n41', 'n34', 'n78', 'n60'].map(get)
  extra = docs.filter((d) => !d.num && d.section === 'Wissen')
  practices = ['tools', 'migration', 'agents-md', 'evals', 'kontext', 'schema'].map(get)
  chapters = chapters
  weeks = weeks
  page = signal(route())
  doc = computed(() => byId.get(this.page()))
  section = computed(
    () =>
      this.reading()
        ?.section.toLowerCase()
        .replace(/^projekt$/, 'projekte')
        .replace('best practices', 'best-practices') ?? (this.page() === 'suchlabor' ? 'labor' : this.page()),
  )
  query = signal('')
  wikiQuery = signal('')
  search = new WikiSearch(this.page,this.wikiQuery,this.query)
  chapter = signal('')
  format = signal('')
  results = computed(() =>
    this.query().trim()
      ? this.search.ids().map(get)
      : docs,
  )
  groups = computed(() =>
    chapters
      .filter((c) => !this.chapter() || c === this.chapter())
      .map((c) => ({
        title: c,
        guide: readings[chapters.indexOf(c)],
        items: numbered.filter(
          (d) =>
            d.chapter === c && (!this.format() || d.kind === this.format()) && this.results().includes(d),
        ),
      }))
      .filter((c) => c.items.length),
  )
  labNotes = numbered.filter((d) => d.kind === 'I' || d.num === 78)
  linked = computed(() => {
    const d = this.doc()
    if (this.guide()) {
      const related = [
        ['agents-md', 'migration'],
        ['n26', 'n81'],
        ['n41', 'pii'],
        ['gesten', 'n50'],
        ['kontext', 'n60'],
        ['llm-bench', 'n86'],
        ['tools', 'rag-lab'],
        ['evals', 'migration'],
        ['pii', 'schema'],
      ]
      return related[readings.indexOf(this.guide()!)].map(get)
    }
    if (!d) return []
    if (projectMap[d.id]) return projectMap[d.id].map(get)
    if (!d.num) return [get('rag-lab')]
    return numbered.filter((t) => [d.num - 1, d.num + 1].includes(t.num) || projectMap[t.id]?.includes(d.id))
  })
  saved = signal(true)
  done = signal(
    weeks.map((_, i) => {
      try {
        return localStorage.getItem('lab-week-' + i) === 'yes'
      } catch {
        this.saved.set(false)
        return false
      }
    }),
  )
  count = computed(() => this.done().filter(Boolean).length)
  cost = signal(8)
  expanded = signal(false)
  tickets = dataset.dev
  selected = signal(0)
  variant = signal(0)
  report = report
  answer = computed(() =>
    dataset.documents.find((d) => d.source === report[this.variant()].results[this.selected()]),
  )
  totals = report.map((r) => r.results.filter((v, i) => v && v === dataset.dev[i].expected).length)
  solved = dataset.dev.filter((q) => q.expected).length
  mask = signal(false)
  cutoff = signal(3)
  spikes = computed(() => {
    let u = 0
    return [1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 1].map((x) => {
      u = u * 0.9 + x
      const fired = u >= this.cutoff()
      const value = u
      if (fired) u = 0
      return { x, fired, value }
    })
  })
  measurements = signal<{ model: string; count: number; success: number; median: number; p95: number }[]>([])
  fileWarning = signal('')
  async importRuns(file: File | undefined) {
    if (!file) return
    this.fileWarning.set('')
    this.measurements.set([])
    try {
      if (file.size > 2_000_000) throw Error()
      const rows = JSON.parse((await file.text()).replace(/^\uFEFF/, ''))
      if (!Array.isArray(rows) || !rows.length || rows.length > 30) throw Error()
      this.measurements.set(
        rows.map((row) => {
          if (
            typeof row.model !== 'string' ||
            !row.model.trim() ||
            !Array.isArray(row.runs) ||
            !row.runs.length
          )
            throw Error()
          const times: number[] = []
          let success = 0
          for (const run of row.runs) {
            if (typeof run.ok !== 'boolean' || !Number.isFinite(run.ms) || run.ms < 0) throw Error()
            times.push(run.ms)
            if (run.ok) success++
          }
          times.sort((a, b) => a - b)
          const count = times.length
          return {
            model: row.model,
            count,
            success,
            median: times[Math.ceil(count / 2) - 1],
            p95: times[Math.ceil(0.95 * count) - 1],
          }
        }),
      )
    } catch {
      this.fileWarning.set(
        'Bitte eine JSON-Datei aus llm_bench.py mit höchstens 2 MB und 30 Modellen wählen.',
      )
    }
  }
  suggestions = computed(() => {
    const q = this.wikiQuery().trim()
    return q
      ? this.search.ids().map(get)
      : ['n28', 'n41', 'n78'].map(get)
  })
  openFirst() {
    const first = this.suggestions()[0]
    if (first) location.hash = first.id
  }
  constructor() {
    this.title()
    this.layout()
  }
  wave(id: string, i: number) {
    const freq = (id.length % 5) * 8
    return (
      'M12 ' +
      (33 + 6 * i) +
      ' C84 ' +
      (-55 + freq + 14 * i) +
      ' 107 ' +
      (240 - freq - 11 * i) +
      ' 162 ' +
      (130 - 3 * i) +
      ' S250 ' +
      (freq + 9 * i) +
      ' 298 ' +
      (42 + 5 * i)
    )
  }
  private sections: HTMLElement[] = []
  private frame = 0
  private layout() {
    cancelAnimationFrame(this.frame)
    this.frame = requestAnimationFrame(() => {
      this.sections = Array.from(document.querySelectorAll<HTMLElement>('.reader article h2:not(.related)'))
      this.toc.set(
        this.sections.map((el, i) => {
          el.id = 'part-' + (i + 1)
          return { id: el.id, title: el.textContent?.trim() || '' }
        }),
      )
      const slug = location.hash.split('/')[1] || ''
      const target =
        this.guide() && this.doc()
          ? document.getElementById(this.page())
          : this.sections.find((el) => el.id === slug)
      document.fonts.ready.then(() =>
        requestAnimationFrame(() => {
          if (target?.isConnected) target.scrollIntoView()
          this.onScroll()
        }),
      )
    })
  }
  @HostListener('window:scroll')
  onScroll() {
    const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 4
    const node = atBottom
      ? this.sections.at(-1)
      : this.sections.filter((h) => h.getBoundingClientRect().top <= 125).at(-1)
    this.active.set(node?.id || this.sections[0]?.id || '')
  }
  jump(event: Event, id: string) {
    this.expandedIndex.set(false)
    if ((event.currentTarget as HTMLAnchorElement).hash === location.hash) {
      event.preventDefault()
      if (id === 'top') window.scrollTo(0, 0)
      else document.getElementById(id)?.scrollIntoView()
    }
  }
  title() {
    document.title =
      (this.doc()?.title ??
        this.guide()?.title ??
        this.nav.find((n) => n[0] === this.page())?.[1] ??
        (this.page() === 'suchlabor' ? 'Wie gut sucht mein Wiki?' : 'Suche')) + ' · Max Werzinger'
  }
  @HostListener('window:hashchange')
  navigate() {
    const prev = this.page()
    this.expandedIndex.set(false)
    this.page.set(route())
    this.layout()
    if (prev !== this.page()) this.caseIndex.set(-1)
    this.title()
    window.scrollTo(0, 0)
    if (this.page() === 'suche' || (this.page() === 'wissen' && !byId.has(prev))) this.reset()
    setTimeout(() =>
      document
        .querySelector<HTMLElement>(this.page() === 'suche' ? '.query' : 'main')
        ?.focus({ preventScroll: true }),
    )
  }
  reset() {
    this.query.set('')
    this.chapter.set('')
    this.format.set('')
  }
  @HostListener('window:keydown', ['$event'])
  shortcut(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      location.hash = 'suche'
    } else if (e.key === 'Escape' && this.page() === 'suche') location.hash = 'start'
  }
  toggle(i: number) {
    this.done.update((ds) => ds.map((x, j) => (j === i ? !x : x)))
    try {
      localStorage.setItem('lab-week-' + i, this.done()[i] ? 'yes' : 'no')
    } catch {
      this.saved.set(false)
    }
  }
  download(script = false) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([script ? cli : JSON.stringify(dataset, null, 2)], {
        type: script ? 'text/plain' : 'application/json',
      }),
    )
    a.download = script ? 'llm_bench.py' : 'rag-support.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
}
bootstrapApplication(Portfolio).catch(console.error)
