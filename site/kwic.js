const kwicRoute = "#/software-architecture/1/1/kwic";
const kwicRepo = "https://github.com/werzingerma/kwic-modularity-experiment";

function kwicReport(d) {
  const cases = [
    ["JSON einlesen", 2, 2],
    ["Texte speichern", 4, 1],
    ["Position berechnen", 4, 1],
    ["Großschreibung ignorieren", 2, 2],
    ["Stoppwörter filtern", 1, 2],
    ["JSON und CSV ausgeben", 2, 2],
  ];
  const rows = cases.map(([name, b, c], i) => {
    const id = "E0" + (i + 1);
    const cells = [1, b, c].map(n => `<td class="files-${n}">${n}</td>`).join("");
    return `<tr><th scope="row"><a href="${kwicRepo}/compare/baseline-v1...${id}"
      target="_blank" rel="noopener"><small>${id} ↗</small> ${name}</a></th>${cells}</tr>`;
  }).join("");
  const theory = route(0, 0, 0);
  return topNav(d, true) + banner("Software Design", { tag: "h2" }) + `
    <article class="text kwic">
      <div class="crumb"><a href="${theory}">← Separation of Concerns</a></div>
      <h1>Ein Index, drei Entwürfe</h1>
      <p class="lede">Für einen Wechsel des Speicherformats musste ich in einem Entwurf vier Dateien ändern, in einem anderen nur eine. Dann wollte ich ein einziges Wort aus dem Index herausfiltern. Jetzt war dieselbe Modulgrenze im Weg.</p>
      <div class="kwic-meta">KWIC-Experiment · 28. Dezember 2026</div>
      <a class="kwic-source" href="${kwicRepo}" target="_blank" rel="noopener">Code und Messdaten auf GitHub ↗</a>

      <h2>Welche Teile müssen von der Änderung wissen?</h2>
      <p>Ein KWIC-Index macht einen Titel unter jedem seiner Wörter auffindbar. Das erste Wort wandert jeweils ans Ende, die Reihenfolge der übrigen Wörter bleibt erhalten. Aus „clean code principles“ entstehen drei Einträge.</p>
      <div class="codebox"><div>Key Word in Context · alphabetisch sortiert</div><pre><code><b>clean</b> code principles
<b>code</b> principles clean
<b>principles</b> clean code</code></pre></div>
      <p>In seinem <a href="https://www.cs.lafayette.edu/~gexia/cs301/resources/parnas.html" target="_blank" rel="noopener">Paper von 1972</a> vergleicht David Parnas zwei Aufteilungen dieses Programms. Ich habe beide in Python nachgebaut und eine dritte, möglichst kurze Lösung als Vergleich ergänzt. Alle drei starten mit denselben Wortlisten und je einem Paar aus Zeilennummer und Startposition pro Eintrag.</p>

      <dl class="kwic-designs">
        <dt><span>A</span>Eine Funktion</dt>
        <dd>Einlesen, Verschieben, Sortieren und Ausgabe stehen zusammen. Eine lokale Hilfsfunktion setzt den Text zusammen. Die gesamte Lösung umfasst neun Quellcodezeilen nach Radons SLOC-Zählung.</dd>
        <dt><span>B</span>Getrennte Arbeitsschritte</dt>
        <dd>Jeder Schritt hat ein eigenes Modul. Sortierung und Ausgabe wissen beide, dass die erste Zahl des Paares eine Zeile auswählt und die zweite den Beginn der Verschiebung markiert.</dd>
        <dt><span>C</span>Information Hiding</dt>
        <dd>Das Modul <code>CircularShifter</code> liefert die Anzahl und den Text der Einträge. Nur dieses Modul kennt die Paare. Sortierung und Ausgabe fragen den Text über seine Nummer ab.</dd>
      </dl>

      <figure>
        <div class="sketch-pair">
          <img src="site/sketches/kwic-pair.svg" width="476" height="372"
            alt="In B lesen Sortierung und Ausgabe das Paar aus Zeile und Startwort und setzen den Text selbst zusammen.">
          <img src="site/sketches/kwic-query.svg" width="476" height="373"
            alt="In C erhalten beide den Text über CircularShifter.get(i). Nur der CircularShifter kennt die Paare.">
        </div>
        <figcaption>Die Pfeile zeigen, wovon Sortierung und Ausgabe jeweils abhängen. Die Ablaufsteuerung ist hier ausgeblendet.</figcaption>
      </figure>
      <h2>Sechs Änderungen vom selben Ausgangspunkt</h2>
      <p>Jede Änderung beginnt am <a href="${kwicRepo}/tree/baseline-v1" target="_blank" rel="noopener">gleichen Git-Stand</a>. Die Tabelle zählt geänderte Python-Dateien pro Entwurf. Die verlinkten Diffs zeigen jede einzelne Änderung.</p>
      <table class="kwic-matrix">
        <caption>Geänderte Quelldateien ohne Tests</caption>
        <thead><tr><th scope="col">Versuch</th><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>Bei A steht zwangsläufig immer eine Eins. Deshalb zähle ich zusätzlich geänderte Funktionen und Schnittstellen. Auch die Zahl der Dateien sagt für sich genommen wenig darüber aus, wie lange eine Änderung dauert.</p>

      <h2>Vier Dateien oder eine?</h2>
      <p>In E02 speichere ich jede Verschiebung als fertigen Text. B verliert damit die beiden Zahlen, mit denen es bisher gearbeitet hat. Die folgenden Zeilen stammen aus der Sortierung vor und nach dem Wechsel.</p>
      <div class="codebox"><div>B · ordering.py · vorher</div><pre><code><b>def</b> <i>alphabetize</i>(lines, shifts):
    <b>return</b> sorted(shifts, key=<b>lambda</b> pair:
        rotate(lines[pair[0]], pair[1]))</code></pre></div>
      <div class="codebox"><div>B · ordering.py · nachher</div><pre><code><b>def</b> <i>alphabetize</i>(shifts):
    <b>return</b> sorted(shifts)</code></pre></div>
      <p>Die Sortierung braucht die ursprünglichen Zeilen jetzt nicht mehr. Deshalb ändert sich auch ihr Aufruf. Dasselbe passiert bei der Ausgabe. Zusammen mit der Erzeugung sind vier Dateien betroffen.</p>
      <div class="codebox"><div>C · ordering.py · unverändert</div><pre><code><b>def</b> <i>alphabetize</i>(shifts):
    <b>return</b> sorted(range(shifts.count()),
                  key=shifts.get)</code></pre></div>
      <p>In C funktioniert <code>get(i)</code> weiter wie vereinbart. Auch bei E03 bleibt die Sortierung gleich. Dort speichere ich nur noch die kumulierten Wortzahlen der Zeilen. Eine binäre Suche ermittelt beim Zugriff, in welcher Zeile eine Verschiebung beginnt.</p>

      <h2>Der Gegenfall steckt im ersten Wort</h2>
      <p>In E05 möchte ich „the art of programming“ unter „art“, „of“ und „programming“ finden. Der Eintrag unter „the“ entfällt. Das Wort bleibt im Titel erhalten.</p>
      <p>B kann das Startwort direkt aus der Wortliste lesen. In C kann ich über die vorhandene Schnittstelle nur den vollständigen Text abfragen. Ich setze daher für alle 10.000 Kandidaten den Text zusammen, um jeweils nur das erste Wort zu prüfen. Für die 8.723 verbleibenden Treffer folgen Sortierung und Ausgabe.</p>
      <p>Aus den Schleifen ergeben sich so 27.446 Textabfragen in C und 17.446 Aufrufe der Rotation in B. Auf diesem Datensatz brauchte C im Median <strong>21,92 ms</strong>, B <strong>13,10 ms</strong>. Das liegt auch an meiner konkreten Umsetzung. Eine Abfrage für das Startwort wäre eine mögliche Erweiterung, die ich hier nicht gemessen habe.</p>

      <h2>Was kostet eine Million Einträge?</h2>
      <p>Für die größte Eingabe habe ich 100.000 Zeilen mit jeweils zehn Wörtern erzeugt. Alle drei Speicherstrategien liefern für diesen Datensatz dasselbe Ergebnis. Die Laufzeit und der höchste gemessene Python-Speicherbedarf unterscheiden sich deutlich.</p>
      <figure><img src="site/kwic-costs.png" width="1420" height="1320" alt="Laufzeiten in Sekunden und Python-Speicher in MiB für Basis, E02 und E03. A 2,35, 1,14, 2,75 Sekunden bei 278, 214, 248 MiB. B 2,37, 1,13, 2,78 bei 278, 214, 248 MiB. C 2,65, 1,59, 2,92 bei 309, 252, 248 MiB."><figcaption>Blau zeigt die Ausgangsversion mit Paaren, Gelb die fertigen Texte aus E02 und Grün die auf Abruf berechneten Positionen aus E03. Kürzere Balken bedeuten weniger Zeit bzw. Speicher.</figcaption></figure>
      <p><strong>Warum sparen fertige Texte hier sogar Speicher?</strong> Die Ausgangsversion behält eine Million Paare und erzeugt die Texte für die Sortierung und erneut für die Ausgabe. E02 erzeugt die Texte einmal und verwendet sie weiter. Bei C sinkt die Laufzeit von 2,65 auf 1,59 Sekunden und der gemessene Spitzenwert von 309 auf 252 MiB.</p>
      <p>E03 erreicht in C mit 248 MiB den kleinsten Spitzenwert, braucht aber 2,92 Sekunden. Die Suche nach der Position wiederholt sich bei jedem Zugriff. Und selbst bei Berechnung auf Abruf verlangt der Versuch eine vollständige Sortierung und eine einzige fertige Ausgabezeichenkette.</p>
      <p class="aside"><strong>Auch die Länge der Zeilen zählt.</strong><br>1.000 Zeilen mit zehn Wörtern und 100 Zeilen mit hundert Wörtern ergeben jeweils 10.000 Einträge. In B stieg die Laufzeit von 13,89 auf 52,35 ms. Jeder Eintrag des zweiten Datensatzes enthält zehnmal so viele Wörter.</p>

      <h2>Was ich daraus für das Design mitnehme</h2>
      <p>Für ein kleines Skript würde ich mit A anfangen. Wenn unterschiedliche Speicherverfahren realistisch werden, bietet die Grenze von C einen konkreten Vorteil. Sobald die Nutzer einzelne Wörter brauchen, lohnt es sich, die Schnittstelle erneut zu prüfen. Bei JSON-Eingabe, Sortierregel und Export waren in beiden modularen Entwürfen gleich viele Dateien betroffen.</p>
      <p>Das passt zu Parnas’ Frage, welche Entscheidungen sich ändern könnten. Ousterhouts Blick auf die Schnittstelle ergänzt eine zweite Frage. Bekommen die Aufrufer genau die Information, die sie für ihre Aufgabe brauchen?</p>

      <h2>Wie ich gemessen habe</h2>
      <p>Die Versuche liefen lokal mit CPython 3.13.2 unter Windows 11 auf einem Intel Core i9-9900K mit 64 GiB RAM. Der Generator verwendet einen festen Startwert. Nach einem Aufwärmlauf je Variante wechselte die Reihenfolge der drei Entwürfe in sechs Messrunden. Die Tabellen im Repository enthalten Median und Quartile. Dateizugriffe liegen außerhalb der Messung.</p>
      <p>Die 396 Zeitmesswerte umfassen sechs Datensätze für die Ausgangsversion, E02 und E03 sowie einen mittleren Datensatz für die übrigen vier Änderungen. <code>tracemalloc</code> lief separat einmal je Kombination und erfasst Python-Speicher ab dem bereits eingelesenen Text. Der gesamte Arbeitsspeicher des Prozesses kann höher liegen.</p>
      <p>Die Ergebnisse beschreiben diese Implementierungen auf einer Maschine. Ich habe weder die Bearbeitungszeit noch das Verständnis anderer Entwickler gemessen. Die getesteten Modulgrenzen lassen sich auch anders ziehen.</p>
      <h2>Code und Daten</h2>
      ${link("KWIC Modularity Experiment", kwicRepo, "Drei Implementierungen, sechs Versuchsbranches und gemeinsame Tests")}
      ${link("Versuch wiederholen", kwicRepo + "/blob/main/docs/reproduction.md", "Schnelltest und vollständige Messreihe mit uv")}
      ${link("Messwerte und Auswertung", kwicRepo + "/tree/main/results", "Rohdaten, Quartile, Quellcodeänderungen und Diagramme")}
      <nav class="endlinks"><a href="${theory}">← Separation of Concerns</a><a href="${route(0)}">Software Architecture →</a></nav>
    </article>`;
}
