import { Component, computed, input, linkedSignal } from '@angular/core'
import { knobs, calculate } from './math'
@Component({
  selector: 'mw-play',
  template: ` <section class="panel play">
    <div class="heading">
      <h3>Ausprobieren</h3>
      <button class="subtle" (click)="value.set(knob()[4])">Zurücksetzen</button>
    </div>
    @if (result(); as r) {
      <p aria-live="polite">{{ r.label }}</p>
      @if (r.line) {
        <svg viewBox="0 0 510 210" role="img" [attr.aria-label]="r.label">
          @for (i of [0, 1, 2, 3, 4]; track i) {
            <text x="41" [attr.y]="19 + i * 43" text-anchor="end" font-size="12" fill="currentColor">
              {{ fmt(scale().hi - (i * scale().span) / 4) }}
            </text>
            <path [attr.d]="'M48 ' + (15 + i * 43) + 'h450'" stroke="#c3cddc" stroke-dasharray="3 3" />
          }
          @for (v of [r.values, r.other]; track $index) {
            @if (v.length) {
              <polyline
                [attr.points]="points(v)"
                [attr.stroke]="$index ? '#ed692d' : '#2454dc'"
                fill="none"
                stroke-width="3"
              />
              @for (p of coords(v); track $index) {
                <circle
                  [attr.cx]="p.x"
                  [attr.cy]="p.y"
                  r="3"
                  [attr.fill]="v === r.values ? '#2454dc' : '#ed692d'"
                >
                  <title>{{ fmt(p.v) }}</title>
                </circle>
              }
            }
          }
        </svg>
      } @else {
        @for (v of r.values; track $index) {
          <div class="barrow">
            <span>{{ r.names[$index] }}</span>
            <div><i [class.neg]="v < 0" [style.width.%]="width(v)"></i></div>
            <b>{{ fmt(v) }}{{ r.unit }}</b>
          </div>
        }
      }
      <label
        >{{ knob()[0] }} <b>{{ fmt(value()) }}</b>
        <input
          type="range"
          [min]="knob()[1]"
          [max]="knob()[2]"
          [step]="knob()[3]"
          [value]="value()"
          (input)="value.set(+$any($event.target).value)"
      /></label>
    }
  </section>`,
})
export class Playground {
  num = input.required<number>()
  knob = computed(() => knobs[this.num()])
  value = linkedSignal(() => this.knob()[4])
  result = computed(() => calculate(this.num(), this.value()))
  fmt = (n: number) => (Math.abs(n) < 0.0005 ? '0' : n.toLocaleString('de-DE', { maximumFractionDigits: 3 }))
  width(v: number) {
    return (Math.abs(v) * 100) / Math.max(0.001, ...this.result().values.map(Math.abs))
  }
  scale = computed(() => {
    const { values, other } = this.result(),
      all = [...values, ...other]
    const lo = Math.min(0, ...all),
      hi = Math.max(0.1, ...all)
    return { hi, span: hi - lo }
  })
  coords(v: number[]) {
    return v.map((z, i) => ({
      x: 48 + (i * 450) / (v.length - 1),
      y: 15 + ((this.scale().hi - z) * 172) / this.scale().span,
      v: z,
    }))
  }
  points(v: number[]) {
    return this.coords(v)
      .map((p) => p.x + ',' + p.y)
      .join(' ')
  }
}
