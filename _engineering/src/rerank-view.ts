import { Component, computed, signal } from '@angular/core'
import { rerank } from 'wiki-search/src/rerank.js'
import { docs } from './generated'

interface Row {
  id: string
  query: string
  ids: string[]
  scores: Record<string, number>
  relevance: Record<string, number>
  requested: boolean
}

const format = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 3, maximumFractionDigits: 3 })

@Component({
  selector: 'mw-rerank',
  template: `
    <figure>
      <figcaption>Wie verschieben sich die Treffer?</figcaption>
      @if (failed()) {
        <p role="alert">Die Messwerte konnten nicht geladen werden.</p>
        <button (click)="load()">Erneut versuchen</button>
      } @else if (row(); as r) {
        <label
          >Frage auswählen
          <select [value]="selection()" (change)="selection.set($any($event.target).value)">
            @for (group of groups(); track group.name) {
              <optgroup [label]="group.name">
                @for (q of group.items; track q.id) {
                  <option [value]="q.id" [selected]="q.id === selection()">{{ q.query }}</option>
                }
              </optgroup>
            }
          </select>
        </label>
        <div class="examples">
          @for (example of examples; track example[0]) {
            <button (click)="selection.set(example[0])" [attr.aria-pressed]="selection() === example[0]">
              {{ example[1] }}
            </button>
          }
        </div>
        <h3>„{{ r.query }}“</h3>
        <p>
          @if (expected().length) {
            Vorab als passend markiert habe ich
            @for (id of expected(); track id) {
              <a [href]="'#' + id">{{ titles.get(id) }}</a
              >{{ $last ? '.' : ', ' }}
            }
          } @else {
            Zu dieser Frage gibt es im Wiki keine passende Antwort.
          }
        </p>
        <div role="group" aria-label="Welche Treffer neu bewerten?" class="modes">
          @for (m of modes; track m[0]) {
            <button (click)="mode.set(m[0])" [attr.aria-pressed]="mode() === m[0]">{{ m[1] }}</button>
          }
        </div>
        @if (ranking().length) {
          <div class="line key"><span>Alt → Neu</span><span>Artikel</span><span>Logit</span></div>
          @for (item of ranking(); track item.id) {
            <div class="line hit" [class.expected]="item.match">
              <span class="rank"
                >{{ item.old }} → <b>{{ $index + 1 }}</b></span
              >
              <a [href]="'#' + item.id"
                >{{ titles.get(item.id) }}
                @if (item.match) {
                  <small>Passend</small>
                }
              </a>
              <span class="score">{{ item.value }}</span>
            </div>
          }
        }
        <p class="status" role="status">{{ status() }}</p>
        <div class="note">
          Gespeicherte Messwerte · Ein Strich bedeutet, dass der Artikel in dieser Variante keinen neuen Wert
          braucht.
        </div>
      } @else {
        <p role="status">Lade die Messwerte …</p>
      }
    </figure>
  `,
  styles: [
    `
      figure {
        margin: 36px 0;
        padding: 24px;
        background: var(--soft);
        border-top: 3px solid var(--blue);
        font:
          530 15px/1.53 'Manrope Variable',
          system-ui,
          sans-serif;
      }
      figcaption {
        font:
          800 21px/1.3 'Manrope Variable',
          system-ui,
          sans-serif;
        letter-spacing: -0.03em;
        color: var(--ink);
        text-align: left;
        margin: 0 0 16px;
      }
      label,
      .note {
        font-size: 14px;
        color: var(--muted);
      }
      select {
        display: block;
        width: 100%;
        margin: 5px 0 12px;
        font-size: 16px;
        text-overflow: ellipsis;
      }
      .examples {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }
      button {
        padding: 6px 10px;
        font-size: 13px;
      }
      h3 {
        margin: 24px 0 8px;
        line-height: 1.4;
        font-size: 18px;
        letter-spacing: -0.02em;
      }
      p {
        margin: 0 0 18px;
      }
      .modes {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
      }
      .modes button {
        padding: 10px 2px;
      }
      .line {
        display: grid;
        grid-template-columns: 86px 1fr 70px;
        gap: 8px;
        align-items: center;
        padding: 11px 6px;
        border-bottom: 1px solid #d1ddee;
      }
      .line a {
        color: var(--ink);
        font-weight: 640;
        overflow-wrap: anywhere;
      }
      .key,
      .score,
      .rank {
        font: 13px var(--mono);
        color: var(--muted);
      }
      .key {
        margin-top: 13px;
        font-size: 12px;
      }
      .line span:last-child {
        text-align: right;
      }
      .rank b {
        color: var(--blue);
        font-size: 16px;
      }
      .expected {
        background: #fff;
        box-shadow: inset 3px 0 #ea6827;
      }
      small {
        display: block;
        color: #9e401a;
        font-weight: 720;
      }
      .status {
        margin: 14px 0 6px;
        font-weight: 720;
      }
      .note {
        font-size: 13px;
      }
      @media (max-width: 550px) {
        figure {
          padding: 18px 12px;
        }
        .line {
          grid-template-columns: 64px 1fr 53px;
          gap: 4px;
          padding: 10px 5px;
          font-size: 14px;
        }
        .key,
        .score,
        .rank {
          font-size: 11px;
        }
        .rank b {
          font-size: 14px;
        }
      }
    `,
  ],
})
export class RerankView {
  private request = new AbortController()
  private rows = signal<Row[]>([])
  failed = signal(false)
  selection = signal('holdout-019')
  mode = signal('three')
  titles = new Map(docs.map((d) => [d.id, d.title]))
  examples = [
    ['holdout-019', 'Agent'],
    ['holdout-021', 'Kante'],
    ['holdout-026', 'Handbuch'],
    ['probe-003', 'Antwortzeit'],
    ['probe-011', 'Pronomen'],
  ]
  modes = [
    ['baseline', 'Bisher'],
    ['three', 'Erste drei'],
    ['five', 'Erste fünf'],
  ]
  groups = computed(() =>
    [
      ['dev', 'Entwicklung'],
      ['holdout', 'Abschlusstest aus Phase 07'],
      ['probe', 'Neue Gegenprobe'],
    ].map(([prefix, name]) => ({ name, items: this.rows().filter((q) => q.id.startsWith(prefix + '-')) })),
  )
  row = computed(() => this.rows().find((q) => q.id === this.selection()))
  expected = computed(() =>
    Object.entries(this.row()!.relevance)
      .filter(([, grade]) => grade >= 2)
      .map(([id]) => id),
  )
  ranking = computed(() => {
    const r = this.row()!
    const { ids, pairs }: { ids: string[]; pairs: number } = rerank(r.ids, r.scores, this.mode(), r.requested)
    return ids.map((id, i) => ({
      id,
      old: r.ids.indexOf(id) + 1,
      match: this.expected().includes(id),
      value: i < pairs ? format.format(r.scores[id]) : '–',
    }))
  })
  status = computed(() => {
    const hits = this.ranking()
    if (!this.expected().length)
      return hits.length
        ? 'Fehlalarm. Auch nach dem Sortieren bleibt die Liste gefüllt.'
        : 'Die Liste bleibt zu Recht leer.'
    const place = hits.findIndex((item) => item.match) + 1
    if (!place) return 'Kein passender Artikel in der Liste. Durch Sortieren kann keiner dazukommen.'
    if (hits.length === 1) return 'Der einzige Treffer passt. Es gibt nichts umzusortieren.'
    return 'Erste passende Antwort auf Platz ' + place + '.'
  })
  constructor() {
    void this.load()
  }
  async load() {
    this.failed.set(false)
    try {
      const data = document.getElementById('rerank')?.textContent
      const rows: Row[] = data
        ? JSON.parse(data)
        : await (await fetch('assets/engineering/search/rerank.json', { signal: this.request.signal })).json()
      if (!rows.some((q) => q.id === this.selection())) throw Error('Beispielfrage fehlt')
      this.rows.set(rows)
    } catch {
      if (!this.request.signal.aborted) this.failed.set(true)
    }
  }
  ngOnDestroy() {
    this.request.abort()
  }
}
