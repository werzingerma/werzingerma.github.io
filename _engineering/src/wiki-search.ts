import { computed, effect, signal, Signal } from '@angular/core'
import { buildKeywordIndex, keywordSearch } from 'wiki-search/src/keyword.js'
import { hybridSearch } from 'wiki-search/src/hybrid.js'
import { completeEmpty } from 'wiki-search/src/release.js'
import { docs } from './generated'
import { config } from './search-config'

export const engine = buildKeywordIndex(docs)
type Hit = { id: string; score: number }
type Profile = 'home' | 'full'
type State = 'off' | 'loading' | 'ready' | 'error'
type Answer = { query: string; hits: Hit[]; long: boolean }

export class WikiSearch {
  available =
    config.current &&
    location.protocol !== 'file:' &&
    window.isSecureContext &&
    !!window.Worker &&
    !!window.WebAssembly
  state = signal<State>('off')
  progress = signal('')
  cacheEntries = signal(0)
  complete = computed(() => this.cacheEntries() === config.entries)
  cacheError = signal(false)
  private worker?: Worker
  private sequence = 0
  private answer = signal<Answer | null>(null)
  labQuery = signal('')
  labAnswer = computed(() => {
    const answer = this.answer()
    return answer?.query === this.labQuery() ? answer : null
  })
  private timeout?: number
  private current = computed(() => {
    const home = this.page() === 'start'
    const profile: Profile = home ? 'home' : 'full'
    const query =
      this.page() === 'suchlabor'
        ? this.labQuery()
        : home
          ? this.home().trim()
          : ['suche', 'wissen'].includes(this.page())
            ? this.full().trim()
            : ''
    return {
      query,
      profile,
      options: { method: 'fallback', weight: undefined, profile, threshold: config.threshold },
    }
  })

  private ranking = computed(() => {
    const { query, options } = this.current()
    if (!query || this.state() !== 'ready') return null
    const answer = this.answer()
    // A null semantic list means Phase 04 would skip the model altogether.
    return hybridSearch(engine, query, () => (answer?.query === query ? answer.hits : []), options)
  })

  message = computed(() => {
    if (this.state() === 'loading') return this.progress()
    if (this.state() === 'error') return 'Das Modell ist nicht verfügbar. Die Wortsuche bleibt aktiv.'
    if (this.page() === 'suchlabor') {
      if (this.state() !== 'ready' || !this.labQuery()) return ''
      if (this.labAnswer()?.long) return 'Die Frage ist für das Modell zu lang.'
      return this.labAnswer() ? 'Modelltreffer lokal berechnet.' : 'Berechne Modelltreffer …'
    }
    const ranking = this.ranking()
    if (!ranking) return ''
    if (!ranking.semantic) return 'Nur Wortsuche nötig.'
    if (this.answer()?.query !== this.current().query) return 'Suche auch nach Bedeutung …'
    if (this.answer()?.long) return 'Für das Modell ist die Frage zu lang. Ich zeige die Worttreffer.'
    return ranking.semantic.length
      ? 'Mit Treffern aus der semantischen Suche.'
      : 'Keine zusätzlichen Modelltreffer.'
  })

  constructor(
    private page: Signal<string>,
    private home: Signal<string>,
    private full: Signal<string>,
  ) {
    effect((onCleanup) => {
      const ranking = this.ranking()
      const { query } = this.current()
      const id = ++this.sequence
      // The lab needs the standalone model ranking even when the production fallback would skip it.
      const compare = this.page() === 'suchlabor' && query && this.state() === 'ready'
      if ((!compare && !ranking?.semantic) || this.answer()?.query === query) return
      const timer = window.setTimeout(() => {
        this.worker?.postMessage({ query, id })
        this.timeout = window.setTimeout(() => this.stop('error'), 60000)
      }, 350)
      onCleanup(() => {
        clearTimeout(timer)
        clearTimeout(this.timeout)
      })
    })
    if (this.available) this.checkCache()
  }

  private matches = computed(() => {
    const { query, profile } = this.current()
    if (!query || this.page() === 'suchlabor') return { ids: [] as string[], alternative: null }
    const words: string[] = keywordSearch(engine, query, profile)
    const ranking = this.ranking()
    if (!ranking?.semantic?.length) return completeEmpty(engine, query, profile, words)
    // Keep the measured top five, then allow browsing the remaining keyword matches.
    return {
      ids: profile === 'home' ? ranking.ids : [...new Set<string>([...ranking.ids, ...words])],
      alternative: null,
    }
  })

  ids = computed<string[]>(() => this.matches().ids)
  alternative = computed(() => this.matches().alternative)

  start() {
    this.stop()
    this.state.set('loading')
    this.progress.set('Modell wird geladen …')
    try {
      const worker = new Worker(new URL('assets/engineering/search/embedding.js', document.baseURI), {
        type: 'module',
      })
      this.worker = worker
      this.timeout = window.setTimeout(() => this.stop('error'), 12 * 60 * 1000)
      worker.onerror = () => {
        if (this.worker === worker) this.stop('error')
      }
      worker.onmessage = ({ data }) => {
        if (this.worker !== worker) return
        switch (data.type) {
          case 'download':
            this.progress.set(data.mb + ' MB geladen …')
            break
          case 'initializing':
            this.progress.set('Modell startet …')
            break
          case 'ready':
            clearTimeout(this.timeout)
            this.checkCache()
            this.state.set('ready')
            break
          case 'result':
          case 'long':
            if (data.id === this.sequence && data.query === this.current().query) {
              clearTimeout(this.timeout)
              this.answer.set({ query: data.query, hits: data.hits ?? [], long: data.type === 'long' })
            }
            break
          default:
            this.stop('error')
        }
      }
    } catch {
      this.stop('error')
    }
  }

  stop(state: State = 'off') {
    this.sequence++
    clearTimeout(this.timeout)
    this.worker?.terminate()
    this.worker = undefined
    this.answer.set(null)
    this.state.set(state)
    if (this.available) this.checkCache()
  }

  private async checkCache() {
    try {
      if (!(await caches.has(config.cache))) return this.cacheEntries.set(0)
      const cache = await caches.open(config.cache)
      this.cacheEntries.set((await cache.keys()).length)
    } catch {
      this.cacheEntries.set(0)
    }
  }

  async remove() {
    this.stop()
    this.cacheError.set(false)
    try {
      await caches.delete(config.cache)
    } catch {
      this.cacheError.set(true)
    } finally {
      await this.checkCache()
    }
  }
}
