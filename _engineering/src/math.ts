// Kleine Rechenbeispiele. Jede Reihe wird aus dem aktuellen Reglerwert abgeleitet.
export const knobs: Record<number, [string, number, number, number, number]> = {
  16: ['Winkel in Grad', 0, 180, 5, 45],
  17: ['Skalierung der x-Achse', -3, 3, 0.1, 1.5],
  19: ['Fünfte Antwort in ms', 100, 5000, 50, 700],
  21: ['x', -2, 4, 0.1, 1],
  22: ['Anzahl der Fragen', 5, 200, 5, 20],
  26: ['Steigung in Minuten pro Anhang', 0, 12, 0.1, 4],
  27: ['Gewicht im Logit', -3, 3, 0.1, 1],
  28: ['Bäume im Wald', 1, 21, 2, 5],
  30: ['Anzahl der Nachbarn k', 1, 9, 2, 3],
  32: ['Startwert des zweiten Zentrums', 1, 14, 1, 7],
  33: ['Projektionswinkel in Grad', 0, 180, 5, 35],
  34: ['Anzahl der Abschnitte', 1, 20, 1, 5],
  36: ['Schwellenwert', 0, 1, 0.05, 0.5],
  38: ['Gewicht am ersten Eingang', -3, 3, 0.1, 1],
  39: ['Eingabe x', -5, 5, 0.1, 1],
  40: ['Startgewicht', -3, 3, 0.1, 2],
  41: ['Lernrate η', 0, 1.12, 0.01, 0.85],
  45: ['Position des Kantenfilters', 0, 6, 1, 2],
  47: ['Score des letzten Tokens', -4, 4, 0.1, 1],
  50: ['Platz für die Antwort in Tokens', 0, 2048, 32, 512],
  51: ['Gewicht des zweiten Merkmals', 0, 3, 0.1, 1],
  52: ['Temperatur', 0.1, 3, 0.1, 1],
  60: ['Milliarden Parameter', 1, 70, 1, 8],
  67: ['Gewicht der Wortsuche in %', 0, 100, 5, 65],
  68: ['Überlappung in Wörtern', 0, 5, 1, 1],
  72: ['Erlaubte Suchaufrufe', 1, 5, 1, 2],
  78: ['Weg zum Ergebnis', 0, 1, 1, 1],
  81: ['Rang der einzigen richtigen Quelle', 1, 10, 1, 2],
  86: ['Langsame Anfragen von 100', 0, 12, 1, 4],
  93: ['Dauer der Generierung in ms', 0, 5000, 100, 900],
}
const seq = (n: number, fn: (i: number) => number) => Array.from({ length: n }, (_, i) => fn(i))
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const mean = (a: number[]) => sum(a) / a.length
const fixed = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 3 })
const norm = (a: number[]) => a.map((x) => x / sum(a))
const bars = (label: string, names: string[], values: number[], unit = '') => ({
  label,
  names,
  values,
  unit,
  line: false,
  other: [] as number[],
})
const curve = (label: string, values: number[], other: number[] = []) => ({
  ...bars(label, [], values),
  line: true,
  other,
})
export function calculate(n: number, x: number) {
  const a = (x * Math.PI) / 180
  switch (n) {
    case 16:
      return bars(
        'Zwei Vektoren der Länge 2 und 3. Bei 90° stehen sie senkrecht.',
        ['Skalarprodukt', 'Kosinus'],
        [6 * Math.cos(a), Math.cos(a)],
      )
    case 17:
      return curve(
        'Die Punkte auf der Geraden y = x werden horizontal gestreckt. Blau zeigt die neuen x-Werte, Orange die alten.',
        seq(9, (i) => (i - 4) * x),
        seq(9, (i) => i - 4),
      )
    case 19: {
      const v = [85, 90, 100, 110, x]
      return bars(
        '85, 90, 100 und 110 ms bleiben fest.',
        ['Mittelwert', 'Median', 'Maximum'],
        [mean(v), 100, Math.max(...v)],
        ' ms',
      )
    }
    case 21:
      return bars(
        'L = (2x − 3)². Bei x = 1,5 verschwinden Fehler und Steigung.',
        ['Loss', 'Ableitung'],
        [(2 * x - 3) ** 2, 4 * (2 * x - 3)],
      )
    case 22: {
      const p = 0.8,
        z = 1.96,
        b = 1 + (z * z) / x,
        m = (p + (z * z) / (2 * x)) / b,
        h = (z * Math.sqrt((p * (1 - p)) / x + (z * z) / (4 * x * x))) / b
      return bars(
        '95%-Wilson-Intervall für ' + x * 0.8 + ' richtige Antworten.',
        ['Untergrenze', 'Trefferquote', 'Obergrenze'],
        [m * 100, 80, (m + h) * 100],
        '%',
      )
    }
    case 26: {
      const y = [6, 11, 13, 21, 24, 40],
        pred = seq(6, (i) => 5 + x * i),
        r = y.map((v, i) => v - pred[i])
      return curve(
        '0 bis 5 Anhänge. Blau zeigt die Schätzung 5 + Steigung × Anzahl, Orange die Zeiten. MAE ' +
          fixed(mean(r.map(Math.abs))) +
          ' min, RMSE ' +
          fixed(Math.sqrt(mean(r.map((v) => v * v)))) +
          ' min.',
        pred,
        y,
      )
    }
    case 27:
      return curve(
        'p = 1 / (1 + exp(−w · x)). Für x von −4 bis 4. Bei x = 1 sind es ' +
          fixed(100 / (1 + Math.exp(-x))) +
          ' %.',
        seq(61, (i) => 1 / (1 + Math.exp(-x * (i / 7.5 - 4)))),
      )
    case 28: {
      const votes = [1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1].slice(0, x)
      return bars(
        'Beispiel mit festen Stimmen für ein Ticket. Jeder Baum hat genau eine Stimme.',
        ['Eskalieren', 'Abwarten'],
        [sum(votes), x - sum(votes)],
      )
    }
    case 30: {
      const y = sum([1, 0, 1, 0, 0, 0, 1, 0, 0].slice(0, x))
      return bars(
        'Nach Abstand sortiert liegen die Beispiele A, B, A, B, B, B, A, B, B. Die Mehrheit entscheidet.',
        ['Klasse A', 'Klasse B'],
        [y, x - y],
      )
    }
    case 32: {
      const d = [0, 1, 2, 4, 9, 10, 13, 14],
        left = d.filter((t) => t <= x / 2),
        right = d.filter((t) => t > x / 2)
      return bars(
        'Ein k-Means-Schritt auf 0, 1, 2, 4, 9, 10, 13, 14. Das erste Zentrum startet bei 0. Gleichstände gehen nach links.',
        ['Zentrum 1 neu', 'Zentrum 2 neu'],
        [mean(left), mean(right)],
      )
    }
    case 33: {
      const v = 0.9 * Math.cos(a - Math.PI / 4) ** 2 + 0.1 * Math.sin(a - Math.PI / 4) ** 2
      return bars(
        'Beispiel mit Hauptachse bei 45° und Eigenwerten 9 und 1.',
        ['Erhalten', 'Verloren'],
        [v * 100, 100 - v * 100],
        '%',
      )
    }
    case 34: {
      const y = seq(20, (i) => 3 + Math.sin(i / 4) + 0.48 * Math.sin(7.7 * i)),
        f = seq(20, (i) => mean(y.filter((_, j) => Math.floor((j * x) / 20) === Math.floor((i * x) / 20))))
      const loss = (v: number[]) => fixed(mean(v.map((z, i) => (f[i] - z) ** 2)))
      return curve(
        'Pro Abschnitt wird der Mittelwert gelernt. Blau ist das Modell, Orange sind die Trainingspunkte. Quadratischer Fehler im Training ' +
          loss(y) +
          ', auf einer zweiten synthetischen Reihe ' +
          loss(seq(20, (i) => 3 + Math.sin(i / 4) + 0.38 * Math.cos(5 * i))) +
          '.',
        f,
        y,
      )
    }
    case 36: {
      const scores = [0.98, 0.9, 0.7, 0.5, 0.45, 0.4, 0.32, 0.2, 0.11, 0.08],
        pred = scores.filter((v) => v >= x).length,
        tp = [0, 3, 7].filter((i) => i < pred).length
      return bars(
        'Drei von zehn Fällen sind kritisch. Precision ' +
          (pred ? fixed(tp / pred) : 'undefiniert') +
          ', Recall ' +
          fixed(tp / 3) +
          ', F1 ' +
          fixed((2 * tp) / (3 + pred)) +
          '.',
        ['Richtig positiv', 'Falscher Alarm', 'Übersehen', 'Richtig negativ'],
        [tp, pred - tp, 3 - tp, 7 - pred + tp],
      )
    }
    case 38:
      return bars(
        'Zwei Eingänge. z = 2w + 1 − 0,5. Die ReLU lässt nur positive Werte durch.',
        ['Vor Aktivierung', 'ReLU'],
        [2 * x + 0.5, Math.max(0, 2 * x + 0.5)],
      )
    case 39:
      return bars(
        'Dieselbe Eingabe, drei verschiedene Aktivierungen.',
        ['ReLU', 'Sigmoid', 'tanh'],
        [Math.max(x, 0), 1 / (1 + Math.exp(-x)), Math.tanh(x)],
      )
    case 40:
      return bars(
        'L = (w − 1)². Ein Schritt mit η = 0,2.',
        ['Loss vorher', 'Gradient', 'Neues Gewicht', 'Loss danach'],
        [(x - 1) ** 2, 2 * (x - 1), x - 0.4 * (x - 1), (0.6 * (x - 1)) ** 2],
      )
    case 41: {
      const w = seq(13, (i) => 2 * (1 - 2 * x) ** i)
      return curve(
        'Zwölf Updates für L(w) = w². Blau zeigt das Gewicht. Orange liegt bei null. Fehler am Ende ' +
          fixed(w[12] ** 2) +
          '. Probier 0,5 und 1 aus.',
        w,
        seq(13, () => 0),
      )
    }
    case 45: {
      const pixels = [0, 0, 0, 1, 1, 1, 0, 0, 0]
      return bars(
        'Bildzeile 0 0 0 1 1 1 0 0 0. Filter [−1, 0, 1] ab der gewählten Position.',
        ['Links', 'Rechts', 'Filterantwort'],
        [pixels[x], pixels[x + 2], pixels[x + 2] - pixels[x]],
      )
    }
    case 47:
      return bars(
        'Softmax über drei Attention-Scores. Die ersten beiden Scores bleiben bei 1 und 0.',
        ['Token 1', 'Token 2', 'Token 3'],
        norm([Math.E, 1, Math.exp(x)]).map((z) => 100 * z),
        '%',
      )
    case 50:
      return bars(
        'Beispiel mit 4096 Tokens Kontext. Prompt und Verlauf belegen zusammen 2048 Tokens.',
        ['Schon belegt', 'Für Quellen', 'Für Antwort'],
        [2048, 2048 - x, x],
      )
    case 51:
      return bars(
        'Kosinus zum Anfragevektor (1, x). Die drei Dokumente sind hier bewusst einfache Zahlenpaare.',
        ['A (1, 0)', 'B (1, 1)', 'C (0, 1)'],
        [1, (1 + x) / Math.SQRT2, x].map((v) => v / Math.hypot(1, x)),
      )
    case 52:
      return bars(
        'Drei mögliche Folgetokens mit Logits 3, 2 und 1. Verteilung vor Top-k und Top-p.',
        ['starten', 'öffnen', 'löschen'],
        norm([3, 2, 1].map((z) => Math.exp(z / x))).map((z) => 100 * z),
        '%',
      )
    case 60:
      return bars(
        'Nur Gewichte, ohne Puffer. Dazu hier ein FP16-KV-Cache für 32 Schichten, 8 KV-Köpfe, 128 Werte, 4096 Tokens.',
        ['FP16', '8 Bit', '4 Bit', 'KV-Cache'],
        [2, 1, 0.5].map((b) => (x * 1e9 * b) / 2 ** 30).concat(0.5),
        ' GiB',
      )
    case 67:
      return bars(
        'Feste Beispielscores für „E17 nach Pause“. Gewichtete Summe aus Wort- und Vektorscore, beide hier auf 0 bis 1 normiert.',
        ['E17 im Titel', 'Sitzung abgelaufen'],
        [0.25 + (0.75 * x) / 100, 0.95 - (0.85 * x) / 100],
      )
    case 68: {
      const parts = []
      for (let i = 0; i < 15; i += 6 - x) {
        parts.push([i + 1, Math.min(15, i + 6)])
        if (i + 6 >= 15) break
      }
      return bars(
        'Je sechs Wörter. Abschnitte ' +
          parts.map((v) => v.join('–')).join(', ') +
          '. Der Code steht an Position 6, die Lösung an 7.',
        ['Abschnitte', 'Beides enthalten'],
        [parts.length, parts.filter(([u, v]) => u <= 6 && v >= 7).length],
      )
    }
    case 72:
      return bars(
        'Beispielablauf. Die erste Suche findet keine Quelle. Die zweite sucht ein Synonym. Beim dritten Versuch wäre eine Quelle da. ' +
          (x < 3 ? 'Budget erschöpft. Rückfrage.' : 'Quelle gefunden. Stopp.'),
        ['Fester Ablauf', 'Agentenaufrufe'],
        [1, Math.min(3, x)],
      )
    case 78: {
      const matches = ['Nord-1', 'Süd-1'].filter((id) => x === 1 || id.startsWith('Nord-'))
      const checks = [matches.includes('Nord-1'), matches.every((id) => id.startsWith('Nord-'))]
      return bars(
        (x
          ? 'Kundenfilter entfernt. Nord-1 und Süd-1 im Ergebnis.'
          : 'Kundenfilter aktiv. Nur Nord-1 im Ergebnis.') + ' 1 bedeutet Test bestanden.',
        ['Enthält Nord-1', 'Nur Nord-Quellen'],
        checks.map(Number),
      )
    }
    case 81:
      return bars(
        'Bei einer einzigen relevanten Quelle sind Hit@3 und Recall@3 gleich. Für MRR würde ich den letzten Wert über alle Fragen mitteln.',
        ['Hit@3', 'Recall@3', 'Kehrwert Rang'],
        [+(x <= 3), +(x <= 3), 1 / x],
      )
    case 86:
      return bars(
        'Normale Anfragen dauern 100 ms, langsame 2.000 ms. Rang nach Nearest Rank.',
        ['Mittelwert', 'p50', 'p95', 'p99'],
        [100 + x * 19, 100, x > 5 ? 2000 : 100, x > 1 ? 2000 : 100],
        ' ms',
      )
    case 93:
      return bars(
        'Die Schritte laufen hier nacheinander. ' +
          (x > 2000
            ? 'Nach 2 s wird die Generierung abgebrochen, die Quellen bleiben verfügbar.'
            : 'Die Antwort kommt innerhalb des Zeitlimits.'),
        ['Embedding', 'Datenbank', 'Modell', 'Gesamt'],
        [65, 35, Math.min(2000, x), 100 + Math.min(2000, x)],
        ' ms',
      )
    default:
      throw Error('Fehlender Versuch ' + n)
  }
}
