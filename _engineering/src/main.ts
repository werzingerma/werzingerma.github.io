import { Component, HostListener, signal, computed } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import MiniSearch from 'minisearch'
import { docs, dataset, weeks, chapters, report, cli } from './generated'
import { Surface, Cover } from './illustrations'
import { Playground } from './playground'

const byId = new Map(docs.map((d) => [d.id, d]))
const numbered = docs.filter((d) => d.num)
const index = new MiniSearch({ fields: ['title', 'topic', 'summary', 'body', 'name'] })
index.addAll(docs)
const route = () => location.hash.slice(1) || 'start'
const get = (id: string) => byId.get(id)!
const projectMap: Record<string, string[]> = {
  gesten: ['n45', 'n46', 'n44'],
  pii: ['n36', 'n79', 'n95'],
  'rag-lab': ['mandanten', 'retrieval', 'tracing', 'n78'],
  'llm-bench': ['n60', 'n63', 'n86'],
}
@Component({ selector: 'app-root', templateUrl: './app.html', imports: [Surface, Cover, Playground] })
class Portfolio {
  nav = [
    ['start', 'Start'],
    ['projekte', 'Projekte'],
    ['wissen', 'Wissen'],
    ['labor', 'Labor'],
    ['radar', 'Tech Radar'],
  ]
  formats: Record<string, string> = { D: 'Notiz', I: 'Interaktiv', E: 'Versuch', P: 'Projekt' }
  formatsList = Object.keys(this.formats)
  projects = ['rag-lab', 'pii', 'gesten', 'llm-bench', 'plattform'].map(get)
  featured = ['n41', 'n34', 'n78', 'n60'].map(get)
  extra = docs.filter((d) => !d.num && d.section === 'Wissen')
  radar = docs.filter((d) => d.section === 'Radar')
  chapters = chapters
  weeks = weeks
  page = signal(route())
  doc = computed(() => byId.get(this.page()))
  section = computed(
    () =>
      this.doc()
        ?.section.toLowerCase()
        .replace(/^projekt$/, 'projekte') ?? this.page(),
  )
  query = signal('')
  chapter = signal('')
  format = signal('')
  results = computed(() =>
    this.query().trim()
      ? index
          .search(this.query().trim(), { prefix: true, boost: { title: 3 }, combineWith: 'AND' })
          .map((r) => get(r.id))
      : docs,
  )
  groups = computed(() =>
    chapters
      .filter((c) => !this.chapter() || c === this.chapter())
      .map((c) => ({
        title: c,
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
  releases = signal<{ name: string; url: string; version: string }[]>([])
  busy = signal(false)
  constructor() {
    this.title()
  }
  title() {
    document.title =
      (this.doc()?.title ?? this.nav.find((n) => n[0] === this.page())?.[1] ?? 'Suche') + ' · Max Werzinger'
  }
  @HostListener('window:hashchange')
  navigate() {
    const prev = this.page()
    this.page.set(route())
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
  async refresh() {
    this.busy.set(true)
    this.releases.set(
      await Promise.all(
        ['spring-projects/spring-ai', 'pgvector/pgvector', 'n8n-io/n8n', 'ollama/ollama'].map(
          async (name) => {
            const url = 'https://github.com/' + name + '/releases'
            try {
              const r = await fetch('https://api.github.com/repos/' + name + '/releases/latest', {
                signal: AbortSignal.timeout(9000),
                credentials: 'omit',
              })
              if (!r.ok) throw Error()
              const data = await r.json()
              return {
                name,
                url: url + '/tag/' + encodeURIComponent(data.tag_name),
                version: data.tag_name + ' · ' + data.published_at.slice(0, 10),
              }
            } catch {
              return { name, url, version: 'Abruf fehlgeschlagen · direkt öffnen' }
            }
          },
        ),
      ),
    )
    this.busy.set(false)
  }
}
bootstrapApplication(Portfolio).catch(console.error)
