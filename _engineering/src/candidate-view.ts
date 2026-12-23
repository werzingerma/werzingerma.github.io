import { Component, computed, signal } from '@angular/core'
import { docs } from './generated'

interface Run {
  ids: string[]
  words: string[]
  semantic: string[]
  requested: boolean
}
interface Row {
  id: string
  query: string
  alternative: string
  expected: string[]
  raw: Record<string, { id: string; position: number; score: number }>
  runs: Record<string, Run>
}
interface Group {
  name: string
  rows: Row[]
  summary: Record<string, { hit5: number; answerable: number; falsePositives: number; absent: number }>
}
interface Config {
  name: string
  index?: string
  threshold?: number
  expand?: boolean
}
interface Measurement {
  sets: Record<string, Group>
  variants: Record<string, Config>
}

@Component({
  selector: 'mw-candidates',
  template: `
    <figure>
      <figcaption>Wo geht der Treffer verloren?</figcaption>
      @if (failed()) {
        <p role="alert">Die Messwerte konnten nicht geladen werden.</p>
        <button (click)="load()">Erneut versuchen</button>
      } @else if (row(); as q) {
        <label
          >Frage auswählen
          <select [value]="selection()" (change)="selection.set($any($event.target).value)">
            @for (group of groups(); track group.name) {
              <optgroup [label]="group.name">
                @for (item of group.rows; track item.id) {
                  <option [value]="item.id" [selected]="selection() === item.id">{{ item.query }}</option>
                }
              </optgroup>
            }
          </select>
        </label>
        <div class="examples">
          @for (ex of examples; track ex[0]) {
            <button
              [attr.aria-pressed]="selection() === ex[0]"
              (click)="selection.set(ex[0]); method.set(ex[2])"
            >
              {{ ex[1] }}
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
            Im Wiki gibt es dafür keine Antwort.
          }
        </p>
        <label
          >Variante mit der bisherigen Suche vergleichen
          <select [value]="method()" (change)="method.set($any($event.target).value)">
            @for (entry of methods(); track entry[0]) {
              <option [value]="entry[0]" [selected]="method() === entry[0]">{{ entry[1].name }}</option>
            }
          </select>
        </label>
        @if (config().expand) {
          <p class="note">
            @if (q.alternative !== q.query) {
              Zusätzliche Schreibweise im Wörterbuch · „{{ q.alternative }}“
            } @else {
              Für diese Frage greift kein neuer Wörterbucheintrag.
            }
          </p>
        }
        <div aria-live="polite">
          @for (key of ['baseline', method()]; track key) {
            <div class="result" [attr.data-run]="key">
              <div>
                <strong>{{ data()!.variants[key].name }}</strong>
                <span [class.good]="position(key) > 0 || (!q.expected.length && !q.runs[key].ids.length)">
                  @if (!q.expected.length) {
                    {{ q.runs[key].ids.length ? 'Fehlalarm' : 'Zu Recht leer' }}
                  } @else if (position(key)) {
                    Passend auf Platz {{ position(key) }}
                  } @else {
                    Kein passender Treffer
                  }
                </span>
              </div>
              <div>
                @for (id of q.runs[key].ids; track id) {
                  <a [href]="'#' + id" [class.expected]="q.expected.includes(id)"
                    ><b>{{ $index + 1 }}</b
                    >{{ titles.get(id) }}</a
                  >
                } @empty {
                  <em>Leere Liste</em>
                }
              </div>
            </div>
          }
        </div>
        @if (raw(); as target) {
          <div class="diagnostic">
            <strong>Vor dem Filter · {{ titles.get(target.id) }}</strong>
            <div class="track" aria-hidden="true">
              <div [style.width.%]="fraction(target.score)"></div>
              <i [style.left.%]="fraction(threshold())"></i>
            </div>
            <div class="labels">
              <span>Platz {{ target.position }} · {{ decimal(target.score) }}</span
              ><span>Grenze {{ decimal(threshold()) }}</span>
            </div>
            @if (config().index && q.raw['original'].id === target.id) {
              Mit dem bisherigen Index lag dieser Artikel auf Platz {{ q.raw['original'].position }} bei
              {{ decimal(q.raw['original'].score) }}.
            }
            @if (!run().requested) {
              Die Variante überspringt das Modell. Den Wert habe ich zum Vergleich separat berechnet.
            } @else if (target.position > 5) {
              Der Artikel liegt schon vor der Prüfung des Grenzwerts außerhalb der ersten fünf.
            } @else if (target.score < threshold()) {
              Der Wert ist zu niedrig. Über die Vektorsuche kommt der Artikel hier nicht durch.
            } @else {
              Der Artikel kommt durch den Filter der Vektorsuche.
            }
          </div>
        }
        <details>
          <summary>Beide Listen vor dem Zusammenführen</summary>
          @for (list of ['words', 'semantic']; track list) {
            <strong>{{ list === 'words' ? 'Wortsuche' : 'Vektorsuche nach dem Filter' }}</strong>
            @for (id of list === 'words' ? run().words : run().semantic; track id) {
              <a [href]="'#' + id"
                ><b>{{ $index + 1 }}</b
                >{{ titles.get(id) }}</a
              >
            } @empty {
              <em>{{ list === 'semantic' && !run().requested ? 'Übersprungen' : 'Leere Liste' }}</em>
            }
          }
        </details>
        <div class="foot">
          <strong>{{ group().name }} · {{ config().name }}</strong>
          <div>
            Bei {{ stats().hit5 }} von {{ stats().answerable }} beantwortbaren Fragen findet sich ein passender
            Artikel unter den ersten fünf. Bei {{ stats().falsePositives }} von {{ stats().absent }} Fragen
            ohne Antwort zeigt die Suche trotzdem Treffer an.
          </div>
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
      .note,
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
      .result {
        display: grid;
        grid-template-columns: 31% 1fr;
        gap: 12px;
        padding: 14px 0;
        border-top: 1px solid #d1ddee;
      }
      .result span {
        display: block;
        color: #a33f19;
        font-size: 13px;
        font-weight: 690;
      }
      .result span.good {
        color: #10684f;
      }
      .result a,
      details a {
        display: flex;
        gap: 9px;
        color: var(--ink);
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      .result a.expected,
      b {
        color: var(--blue);
      }
      b {
        font: 13px/1.8 var(--mono);
      }
      em {
        font-style: normal;
        color: var(--muted);
      }
      .diagnostic {
        margin-top: 5px;
        padding: 16px;
        background: white;
        font-size: 14px;
      }
      .track {
        height: 8px;
        position: relative;
        background: var(--line);
        margin: 18px 0 12px;
      }
      .track div {
        height: 8px;
        background: var(--blue);
      }
      i {
        position: absolute;
        height: 22px;
        top: -7px;
        border-left: 3px solid #e96122;
      }
      .labels {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        font: 13px var(--mono);
        color: var(--blue);
        margin-bottom: 10px;
      }
      .labels span:last-child {
        color: #a33f19;
      }
      details {
        margin: 15px 0;
        font-size: 14px;
      }
      summary {
        color: var(--blue);
        font-weight: 700;
      }
      details strong,
      .foot strong {
        display: block;
        margin: 10px 0 4px;
        color: var(--ink);
      }
      .foot {
        border-top: 1px solid #d1ddee;
      }
      @media (max-width: 550px) {
        figure {
          padding: 18px 12px;
        }
        .diagnostic {
          padding: 12px;
        }
        .labels {
          font-size: 11px;
        }
        .result {
          grid-template-columns: 1fr;
          gap: 6px;
        }
        .result span {
          display: inline;
          margin-left: 8px;
        }
      }
    `,
  ],
})
export class CandidateView {
  private request = new AbortController()
  readonly titles = new Map(docs.map((d) => [d.id, d.title]))
  readonly examples = [
    ['probe-022', 'F1-Score', 'expanded'],
    ['probe-012', 'Bild', 'short'],
    ['probe-015', 'Bewerter', 'separate'],
    ['probe-011', 'Pronomen', 'combined'],
    ['dev-098', 'Rechnung', 'relaxed'],
  ]
  data = signal<Measurement | null>(null)
  failed = signal(false)
  selection = signal('probe-022')
  method = signal('expanded')
  methods = computed(() => Object.entries(this.data()!.variants).filter(([id]) => id !== 'baseline'))
  groups = computed(() => Object.values(this.data()?.sets ?? {}))
  group = computed(() => this.data()!.sets[this.selection().split('-')[0]])
  row = computed(() => (this.data() ? this.group().rows.find((r) => r.id === this.selection()) : undefined))
  config = computed(() => this.data()!.variants[this.method()])
  run = computed(() => this.row()!.runs[this.method()])
  raw = computed(() => this.row()!.raw[this.config().index ?? 'original'])
  threshold = computed(() => this.config().threshold ?? 0.422)
  stats = computed(() => this.group().summary[this.method()])
  position(key: string) {
    const q = this.row()!
    return q.runs[key].ids.findIndex((id) => q.expected.includes(id)) + 1
  }
  fraction(value: number) {
    return Math.max(0, Math.min(100, value * 100))
  }
  decimal(value: number) {
    return value.toFixed(5).replace('.', ',')
  }
  constructor() {
    void this.load()
  }
  async load() {
    this.failed.set(false)
    try {
      const embedded = document.getElementById('candidates')?.textContent
      const data: Measurement = embedded
        ? JSON.parse(embedded)
        : await (
            await fetch('assets/engineering/search/candidates.json', { signal: this.request.signal })
          ).json()
      if (!data.sets.probe.rows.some((r) => r.id === this.selection())) throw Error('Fehlende Frage')
      this.data.set(data)
    } catch {
      if (!this.request.signal.aborted) this.failed.set(true)
    }
  }
  ngOnDestroy() {
    this.request.abort()
  }
}
