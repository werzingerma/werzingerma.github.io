import { Component, computed, signal } from '@angular/core'
import { docs } from './generated'

interface Run {
  ids: string[]
  requested: boolean
  alternative?: string | null
}
interface Row {
  id: string
  query: string
  expected: string[]
  full: Record<string, Run>
  words: Record<string, Run>
}
const labels: Record<string, string> = {
  baseline: 'Bisher',
  narrow: 'Jetzt im Wiki',
  expanded: 'Breites Wörterbuch',
  combined: 'Kombiniert mit RRF',
  relaxed: 'Schwelle 0,350',
}

@Component({
  selector: 'mw-final',
  template: `
    <figure>
      <figcaption>Welche Änderung hilft bei welcher Suche?</figcaption>
      @if (failed()) {
        <p role="alert">Die Ergebnisse konnten nicht geladen werden.</p>
        <button (click)="load()">Erneut versuchen</button>
      } @else if (row(); as q) {
        <label
          >Suchbegriff oder Frage
          <select [value]="selection()" (change)="selection.set($any($event.target).value)">
            @for (group of groups(); track group.name) {
              <optgroup [label]="group.name">
                @for (item of group.rows; track item.id) {
                  <option [selected]="selection() === item.id" [value]="item.id">{{ item.query }}</option>
                }
              </optgroup>
            }
          </select>
        </label>
        <div class="examples">
          @for (example of examples; track example[0]) {
            <button [attr.aria-pressed]="selection() === example[0]" (click)="selection.set(example[0])">
              {{ example[1] }}
            </button>
          }
        </div>
        <h3>„{{ q.query }}“</h3>
        <p>
          @if (q.expected.length) {
            Als passend markiert habe ich
            @for (id of q.expected; track id) {
              <a [href]="'#' + id">{{ titles.get(id) }}</a
              >{{ $last ? '.' : ', ' }}
            }
          } @else {
            Im Wiki gibt es dafür keine passende Seite.
          }
        </p>
        <div class="modes" role="group" aria-label="Gespeicherte Messreihe">
          <button [attr.aria-pressed]="mode() === 'words'" (click)="mode.set('words')">Nur Wortsuche</button>
          <button [attr.aria-pressed]="mode() === 'full'" (click)="mode.set('full')">Mit Modell</button>
        </div>
        <div aria-live="polite">
          @for (item of results(); track item.key) {
            <div class="result" [class.chosen]="item.key === 'narrow'" [attr.data-method]="item.key">
              <div>
                <strong>{{ item.label }}</strong>
                @if (item.run.alternative) {
                  <small>Gefunden über „{{ item.run.alternative }}“</small>
                }
              </div>
              <div>
                @if (item.run.ids.length) {
                  <a [href]="'#' + item.run.ids[0]">{{ titles.get(item.run.ids[0]) }}</a>
                } @else {
                  Leere Liste
                }
                <span [class.good]="item.good">{{ item.status }}</span>
                @if (item.run.ids.length > 1) {
                  <details>
                    <summary>Weitere Treffer ({{ item.run.ids.length - 1 }})</summary>
                    @for (id of item.run.ids.slice(1); track id) {
                      <a [href]="'#' + id">{{ $index + 2 }} · {{ titles.get(id) }}</a>
                    }
                  </details>
                }
              </div>
            </div>
          }
        </div>
        <p class="foot">
          @if (mode() === 'full') {
            Die Schwelle entscheidet, welche Vektortreffer übrig bleiben. Bei „Kombiniert“ kommen kurze
            Abschnitte, Wörterbuch und RRF zusammen.
          } @else {
            Das breite Wörterbuch darf einzelne Begriffe im Satz ersetzen. Im Wiki muss die gesamte Eingabe
            passen und die erste Liste leer sein.
          }
          Die Messwerte sind gespeichert. Das Umschalten lädt kein Modell.
        </p>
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
      .foot {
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
        gap: 6px;
      }
      button {
        padding: 7px 10px;
        font-size: 13px;
      }
      h3 {
        margin: 22px 0 7px;
        font-size: 18px;
        line-height: 1.4;
        letter-spacing: -0.02em;
      }
      p {
        margin: 0 0 16px;
      }
      .modes {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        margin-bottom: 12px;
      }
      .modes button {
        padding: 10px 4px;
      }
      .result {
        display: grid;
        grid-template-columns: 32% 1fr;
        gap: 12px;
        padding: 13px 10px;
        border-top: 1px solid #d1ddee;
      }
      .chosen {
        background: white;
        box-shadow: inset 3px 0 var(--blue);
      }
      .result span,
      small {
        display: block;
        color: #a33f19;
        font-size: 13px;
        font-weight: 690;
      }
      small {
        color: var(--blue);
      }
      .result span.good {
        color: #10684f;
      }
      .result a {
        color: var(--ink);
        font-weight: 620;
        overflow-wrap: anywhere;
        display: block;
      }
      details,
      details summary {
        font:
          620 13px/1.6 'Manrope Variable',
          system-ui,
          sans-serif;
        color: var(--blue);
        margin: 3px 0 0;
      }
      .foot {
        border-top: 1px solid #d1ddee;
        padding-top: 12px;
        margin: 0;
      }
      @media (max-width: 550px) {
        figure {
          padding: 18px 12px;
        }
        .result {
          grid-template-columns: 1fr;
          gap: 4px;
        }
      }
    `,
  ],
})
export class FinalView {
  private request = new AbortController()
  private rows = signal<Row[]>([])
  readonly examples = [
    ['final-Q3853443-en', 'MRR'],
    ['dev-098', 'Rechnung'],
    ['probe-022', 'F1-Score'],
    ['transfer-003', 'PCA'],
    ['final-Q4503-de', 'Switch'],
  ]
  readonly titles = new Map(docs.map((d) => [d.id, d.title]))
  failed = signal(false)
  selection = signal('final-Q3853443-en')
  mode = signal<'words' | 'full'>('full')
  row = computed(() => this.rows().find((r) => r.id === this.selection()))
  groups = computed(() =>
    [
      ['final', 'Externe Begriffe'],
      ['probe', 'Gegenprobe'],
      ['transfer', 'Fachfragen'],
      ['holdout', 'Abschlusstest'],
      ['dev', 'Entwicklung'],
    ].map(([key, name]) => ({ name, rows: this.rows().filter((r) => r.id.startsWith(key + '-')) })),
  )
  results = computed(() => {
    const row = this.row()!
    return Object.entries(row[this.mode()]).map(([key, run]) => {
      const position = run.ids.findIndex((id) => row.expected.includes(id)) + 1
      const status = row.expected.length
        ? position
          ? 'Passend auf Platz ' + position
          : 'Kein passender Treffer'
        : run.ids.length
          ? 'Fehlalarm'
          : 'Zu Recht leer'
      return {
        key,
        label: labels[key],
        run,
        status,
        good: position > 0 || (!row.expected.length && !run.ids.length),
      }
    })
  })
  constructor() {
    void this.load()
  }
  async load() {
    this.failed.set(false)
    try {
      const embedded = document.getElementById('final')?.textContent
      const rows: Row[] = embedded
        ? JSON.parse(embedded)
        : await (await fetch('assets/engineering/search/final.json', { signal: this.request.signal })).json()
      if (!rows.some((row) => row.id === this.selection())) throw Error('Fehlende Frage')
      this.rows.set(rows)
    } catch {
      if (!this.request.signal.aborted) this.failed.set(true)
    }
  }
  ngOnDestroy() {
    this.request.abort()
  }
}
