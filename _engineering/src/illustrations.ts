import { Component, computed, input, signal } from '@angular/core'

type Point = [number, number]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const point = (p: Point) => p.map((n) => n.toFixed(2)).join(',')
const path = (points: Point[]) => 'M' + points.map(point).join('L')
const bumps = [
  [0.25, 0.42, 139, 0.038],
  [0.73, 0.27, 112, 0.044],
  [0.8, 0.85, 65, 0.045],
  [-0.04, 1, 55, 0.052],
]
function height(x: number, y: number) {
  return bumps.reduce((z, [a, b, h, s]) => z + h * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / s), 0)
}
function project(x: number, y: number): Point {
  return [180 + 363 * x - 147 * y, 106 + 71 * x + 122 * y - height(x, y)]
}
// Each filled strip masks the grid behind the slope that faces the viewer.
function strip(i: number) {
  const y = i / 48,
    edge = (v: number) => range(81).map((j) => project(j / 80, v))
  return (
    path([...edge(y), ...edge(y + 1 / 48).reverse()]) +
    'Z' +
    range(41)
      .map((j) => path([project(j / 40, y), project(j / 40, y + 1 / 48)]))
      .join('')
  )
}
@Component({
  selector: 'mw-surface',
  template: ` <figure class="surface">
    <svg
      viewBox="0 -22 580 340"
      role="img"
      aria-label="Gradientenabstieg auf einer hügeligen Fehlerfläche. Die Punkte zeigen die einzelnen Schritte."
    >
      <defs>
        <pattern id="grid" width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".8" fill="#b9c9e6" />
        </pattern>

        <radialGradient id="fade">
          <stop offset=".65" stop-color="white" />
          <stop offset="1" stop-color="white" stop-opacity="0" />
        </radialGradient>
        <mask id="trim"><rect x="0" y="-22" width="580" height="340" fill="url(#fade)" /></mask>
      </defs>
      <rect x="0" y="-22" width="580" height="340" fill="url(#grid)" mask="url(#trim)" />
      <g stroke="#5375b5" opacity=".58" stroke-dasharray="3 5" fill="none">
        <path d="M33 228L396 299L543 177L180 106Z M180 106V-8 M396 299v15 M543 177v-82" />
      </g>
      <g fill="#eaf1ff" stroke="#285be1" stroke-width=".92" stroke-linejoin="round">
        @for (p of strips; track $index) {
          <path [attr.d]="p" />
        }
      </g>
      <path [attr.d]="line()" fill="none" stroke="#fff" stroke-width="5" />
      <path [attr.d]="line()" fill="none" stroke="#ee5428" stroke-width="2.7" />
      @for (p of trajectory(); track $index) {
        <circle
          [attr.cx]="p[0]"
          [attr.cy]="p[1]"
          [attr.r]="$last ? 6 : 3.6"
          stroke="white"
          stroke-width="1.5"
          fill="#ee5428"
        />
      }
    </svg>
    <figcaption>
      <a href="#n41">Gradientenabstieg ↗</a
      ><label
        >η = {{ (rate() / 100).toFixed(2)
        }}<input
          type="range"
          min="2"
          max="26"
          aria-label="Lernrate der Fehlerfläche"
          [value]="rate()"
          (input)="rate.set(+$any($event.target).value)"
      /></label>
    </figcaption>
  </figure>`,
})
export class Surface {
  strips = range(48).map(strip)
  rate = signal(10)
  trajectory = computed(() => {
    let x = 0.295,
      y = 0.46
    return range(12).map(() => {
      const p = project(x, y),
        e = 0.0001
      const f = (u: number, v: number) => height(u, v) / 500
      const dx = (f(x + e, y) - f(x - e, y)) / (2 * e),
        dy = (f(x, y + e) - f(x, y - e)) / (2 * e)
      x -= (this.rate() / 100) * dx
      y -= (this.rate() / 100) * dy
      return p
    })
  })
  line = computed(() => path(this.trajectory()))
}

@Component({
  selector: 'mw-cover',
  template: ` <svg viewBox="0 0 360 174" class="cover" aria-hidden="true">
    @switch (id()) {
      @case ('rag-lab') {
        <rect width="360" height="174" fill="#dbe7ff" />
        <g stroke="#99b7fb" stroke-width=".8" opacity=".7">
          @for (i of lines; track i) {
            <path [attr.d]="'M' + (i * 36 - 350) + ' 0l348 174m-348 0L' + (i * 36 - 2) + ' 0'" />
          }
        </g>
        <g stroke="#1645b8" stroke-width="1.5" stroke-linejoin="round">
          @for (i of [2, 1, 0]; track i) {
            <g [attr.transform]="'translate(0 ' + i * 18 + ')'">
              <path d="M68 79v7l98 48 116-58v-7" fill="#3564e6" />
              <path d="M68 79l98 48 116-58-98-47Z" [attr.fill]="i === 0 ? '#f7faff' : '#9cbcff'" />
            </g>
          }
          <path d="M156 48l66 32m-85-23 45 22m-63-13 37 18" stroke-width="4" stroke="#7ea1fd" />
          <path d="M218 97l43 38" stroke-width="14" stroke-linecap="round" />
          <path d="M218 97l43 38" stroke-width="10" stroke="#5d88ff" stroke-linecap="round" />
          <circle cx="191" cy="72" r="36" fill="#b6d3ff" fill-opacity=".72" stroke-width="5" />
          <text x="169" y="79" font-weight="800" font-size="21" fill="#143ca1" stroke="none">E17</text>
        </g>
      }
      @case ('pii') {
        <rect width="360" height="174" fill="#ffdfca" />
        <g transform="rotate(-10 180 87)">
          <rect x="96" y="26" width="183" height="202" fill="#f3a681" stroke="#9e4724" stroke-width="1.6" />
          <rect x="84" y="17" width="185" height="205" fill="#fff9f0" stroke="#a13713" stroke-width="1.6" />
          <g fill="#eb875b">
            <rect x="104" y="40" width="61" height="7" />
            <rect x="225" y="40" width="23" height="7" />
            @for (i of [0, 1, 2, 3, 4, 5, 6]; track i) {
              <rect x="104" [attr.y]="67 + 15 * i" [attr.width]="i % 3 === 2 ? 90 : 145" height="4" />
            }
          </g>
          <g fill="#382620">
            <rect x="139" y="63" width="90" height="12" />
            <rect x="102" y="93" width="65" height="12" />
            <rect x="184" y="123" width="66" height="12" />
          </g>
        </g>
        <g transform="rotate(13 243 92)">
          <rect
            x="184"
            y="79"
            width="126"
            height="36"
            rx="4"
            fill="#ff6934"
            stroke="#983012"
            stroke-width="1.6"
          />
          <text
            x="247"
            y="102"
            font-size="16"
            text-anchor="middle"
            fill="#361c18"
            font-family="monospace"
            font-weight="bold"
          >
            [PERSON_1]
          </text>
        </g>
      }
      @case ('gesten') {
        <rect width="360" height="174" fill="#c6ede4" />
        @for (i of lines; track i) {
          <path [attr.d]="'M0 ' + i * 8 + 'h360'" stroke="#84c9bd" stroke-width=".5" stroke-dasharray="1 5" />
        }
        @for (i of [3, 2, 1, 0]; track i) {
          <g
            [attr.opacity]="1 - i * 0.22"
            [attr.transform]="'translate(' + (223 - i * 33) + ' 148)rotate(' + (-8 - i * 8) + ')'"
          >
            <path
              [attr.d]="hand"
              fill="#caf0e7"
              fill-opacity=".75"
              stroke="#075856"
              stroke-linejoin="round"
              stroke-width="2.7"
              stroke-dasharray="2 2"
            />
            <path
              [attr.d]="hand"
              transform="translate(4 -3)"
              fill="none"
              stroke="#008d77"
              stroke-dasharray="1 4"
              stroke-width="3"
            />
          </g>
        }
      }
      @default {
        <rect width="360" height="174" fill="#e8e2ff" />
        @for (i of lines; track i) {
          <rect
            [attr.x]="24 + i * 12"
            [attr.y]="145 - bars[i]"
            width="7"
            [attr.height]="bars[i]"
            fill="#5847ac"
            rx="2"
          />
        }
      }
    }
  </svg>`,
})
export class Cover {
  id = input.required<string>()
  lines = range(26)
  bars = this.lines.map((i) => 15 + ((i * 37) % 57) + i * 2)
  hand =
    'M-29 33L-33-2Q-53-27-67-61Q-64-75-52-64L-36-44L-46-101Q-43-114-33-106L-21-60L-23-122Q-18-134-9-124L-5-61L-1-131Q5-142 13-129L11-58L22-110Q33-120 36-104L30-43Q34-17 17 2L22 33Z'
}
