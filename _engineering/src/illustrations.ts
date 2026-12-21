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
      <a href="#n41">Mehr zur Lernrate ↗</a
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
      @case ('osws') {
        <rect width="360" height="174" fill="#dbe7ff" />
        <g fill="#89aaf7">
          @for (i of lines; track i) {
            <path
              [attr.d]="'M0 ' + i * 8 + 'h360'"
              stroke="#aac4ff"
              stroke-width="1"
              stroke-dasharray="1 7"
            />
          }
        </g>
        <g stroke="#17439e" stroke-width="1.6" stroke-linejoin="round">
          <g transform="rotate(-10 150 100)">
            <rect x="79" y="24" width="137" height="170" fill="#82a6fa" />
            <rect x="73" y="20" width="137" height="170" fill="#f3f8ff" />
            <path d="M94 41h64M94 51h42" stroke="#285be1" stroke-width="5" />
            <path
              d="M94 72h78M94 82h58M94 92h75M94 120h89M94 130h89M94 140h70"
              stroke="#9bb9f8"
              stroke-width="4"
            />
          </g>
          <g transform="rotate(9 215 85)">
            <path d="M153 14h111l24 24v151H153Z" fill="#fff" />
            <path d="M264 14v24h24" fill="#9dbbff" />
            <path d="M168 32h73M168 41h49" stroke-width="4" />
            <rect x="168" y="58" width="104" height="58" fill="#edf4ff" stroke="#9ebafa" />
            <path
              d="M168 104L185 86L204 96L219 75L235 87L253 68L272 77"
              stroke="#2754ce"
              stroke-width="3"
              fill="none"
            />
            <g fill="#fd793b" stroke="#fff">
              <circle cx="185" cy="86" r="4" />
              <circle cx="219" cy="75" r="4" />
              <circle cx="253" cy="68" r="4" />
            </g>
            <path d="M168 130h104M168 141h104M168 152h79" stroke="#9bb9f8" stroke-width="4" />
          </g>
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
