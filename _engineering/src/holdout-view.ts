import { Component, computed, signal } from '@angular/core'
import { docs, holdout } from './generated'

const titles = new Map(docs.map((d) => [d.id, d.title]))

@Component({
  selector: 'mw-holdout',
  template: `
    <figure>
      <figcaption>Die 50 Abschlussfragen im Vergleich</figcaption>
      <label
        >Frage {{ index() + 1 }} von {{ rows.length }}
        <select [value]="index()" (change)="index.set(+$any($event.target).value)">
          @for (item of rows; track item.id) {
            <option [value]="$index" [selected]="$index === index()">{{ item.query }}</option>
          }
        </select>
      </label>
      <div class="examples">
        @for (example of examples; track example.id) {
          <button (click)="index.set(example.index)" [attr.aria-pressed]="index() === example.index">
            {{ example.name }}
          </button>
        }
      </div>
      <div aria-live="polite">
        <h3>„{{ row().query }}“</h3>
        <p>
          @if (row().expected.length) {
            Als passende Antwort zählt hier
            @for (id of row().expected; track id) {
              <a [href]="'#' + id">{{ title(id) }}</a
              >{{ $last ? '.' : ', ' }}
            }
          } @else {
            Für diese Frage gibt es im Wiki keine Antwort.
          }
        </p>
        @for (list of row().lists; track $index) {
          <div class="result">
            <strong>{{ methods[$index] }}</strong>
            <div>
              @if (list.length) {
                <a [href]="'#' + list[0]">{{ title(list[0]) }}</a>
              } @else {
                Kein Treffer
              }
              <span [class.good]="matches(list)">{{ status(list) }}</span>
            </div>
          </div>
        }
        <p class="foot">
          @if (row().win) {
            Der Fallback gewinnt einen richtigen ersten Treffer.
          } @else if (row().loss) {
            Der Fallback verdrängt die richtige Antwort von Platz eins.
          } @else if (!row().requested) {
            Der Fallback braucht bei dieser Frage kein Modell.
          } @else {
            Der Fallback fragt das Modell an. Die Bewertung für Platz eins bleibt gleich.
          }
        </p>
      </div>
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
          800 20px/1.3 'Manrope Variable',
          system-ui,
          sans-serif;
        color: var(--ink);
        text-align: left;
        letter-spacing: -0.03em;
        margin: 0 0 16px;
      }
      label,
      .foot,
      .examples {
        font-size: 14px;
        color: var(--muted);
      }
      select {
        display: block;
        margin: 5px 0 12px;
        width: 100%;
        font-size: 16px;
        text-overflow: ellipsis;
      }
      .examples {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      button {
        padding: 5px 10px;
        font-size: 13px;
      }
      h3 {
        margin: 24px 0 8px;
        font-size: 18px;
        line-height: 1.4;
        letter-spacing: -0.02em;
      }
      p {
        margin: 0 0 18px;
      }
      .result {
        display: grid;
        grid-template-columns: minmax(130px, 32%) 1fr;
        gap: 10px;
        padding: 12px 0;
        border-top: 1px solid #d1ddee;
      }
      .result strong {
        font-weight: 740;
      }
      .result a {
        color: var(--ink);
        font-weight: 630;
      }
      .result span {
        display: block;
        color: #9e401a;
        font-weight: 670;
        font-size: 13px;
      }
      .result span.good {
        color: #10684f;
      }
      .foot {
        border-top: 1px solid #d1ddee;
        margin: 0;
        padding-top: 14px;
      }
      @media (max-width: 550px) {
        figure {
          padding: 18px 14px;
        }
        .result {
          grid-template-columns: 1fr;
          gap: 4px;
        }
      }
    `,
  ],
})
export class HoldoutView {
  rows = holdout
  examples = [
    ['holdout-024', 'Maskierung'],
    ['holdout-019', 'Agent'],
    ['holdout-021', 'Kanten'],
    ['holdout-047', 'Angular-Version'],
  ].map(([id, name]) => ({ id, name, index: holdout.findIndex((row) => row.id === id) }))
  methods = ['Ursprünglich', 'Wortsuche', 'Nur Gemma', 'Fallback', 'Nur bei leerer Liste']
  index = signal(this.examples[0].index)
  row = computed(() => holdout[this.index()])
  title = (id: string) => titles.get(id)
  matches(list: string[]) {
    const { expected } = this.row()
    return expected.length ? expected.includes(list[0]) : !list.length
  }
  status(list: string[]) {
    const { expected } = this.row()
    if (!expected.length) return list.length ? 'Fehlalarm' : 'Richtig leer'
    if (!list.length) return 'Antwort fehlt'
    const i = list.findIndex((id) => expected.includes(id))
    if (i === 0) return 'Platz 1 passt'
    return i > 0
      ? 'Erste passende Antwort auf Platz ' + (i + 1)
      : 'Keine passende Antwort unter den ersten fünf'
  }
}
