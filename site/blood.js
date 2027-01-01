function bloodLanguage() {
  const source = (id, label) => cite(id, label, 4);
  return `
    <p class="lede">Ein Coding-Agent soll abgelaufene Einträge aus einem Cache erkennen. Er schreibt <code>now &lt;= until</code>. Der Code kompiliert. Zwei Tests laufen grün. Trotzdem liefert der Cache genau zum Ablaufzeitpunkt einen veralteten Wert. Welche Rückmeldung hätte dem Agenten geholfen?</p>

    <h2>Was hat Blood mit KI zu tun?</h2>
    <p>${source("blood-overview", "Blood")} ist eine statisch typisierte Allzwecksprache von Anomaly. Sie kompiliert zu nativem Code und WebAssembly und prüft beim Kompilieren, wie der Code Speicher verwendet. Einen Garbage Collector braucht sie dafür nicht. Auch ohne KI lässt sich ganz normal in Blood programmieren.</p>
    <p>Für Coding-Agenten ist interessant, wie viel sie direkt mit dem Compiler nachschlagen und überprüfen können. Das Projekt liefert dafür eine eigene ${source("blood-agent", "Anleitung für Agenten")} mit. Mit <code>blood show --docs std.sys.Clock.now</code> bekommt ein Agent beispielsweise die Signatur und die Zeiteinheit der Uhr aus seiner installierten Version. Das ist bei einer Sprache in der frühen Pre-Alpha besonders nützlich, weil sich APIs noch häufig ändern können.</p>
    <p>Für das Beispiel habe ich ${source("blood-release", "Blood 0.0.30")} unter Windows ausprobiert. Die beiden fehlerhaften Varianten habe ich gezielt eingebaut, um die Rückmeldungen zu vergleichen.</p>

    <h2>Welche Abhängigkeit erkennt der Compiler?</h2>
    <p>Ein Cache-Eintrag hat eine Ablaufzeit <code>until</code>. Sie stammt aus derselben monotonen Uhr wie der aktuelle Wert. Beide zählen Nanosekunden ab einem gemeinsamen Bezugspunkt. Für den Vergleich reichen zwei Zahlen. Nur die aufrufende Funktion muss die Uhr lesen.</p>
    <div class="codebox">
      <div>Blood · Vergleich und Uhrzugriff</div>
      <pre><code><b>fn</b> fresh(now: u64, until: u64)
    -&gt; bool {
    now &lt; until
}

<b>pub fn</b> fresh_now(until: u64)
    -&gt; bool
    <b>needs</b> { std.sys.Clock } {
    <b>let</b> now = std.sys.Clock.now()
    fresh(now, until)
}</code></pre>
    </div>
    <p><code>u64</code> steht für eine vorzeichenlose 64-Bit-Ganzzahl. <code>fresh</code> kann seine Antwort allein aus den beiden Argumenten berechnen. <code>fresh_now</code> braucht zusätzlich den Dienst <code>std.sys.Clock</code>. Die Klausel <code>needs</code> macht diese Abhängigkeit in der Signatur sichtbar. Das ist ein Beispiel für ${source("blood-effects", "typisierte Effekte")}.</p>
    <p>Entferne ich die Klausel und lasse den Aufruf der Uhr stehen, bricht <code>blood check</code> mit <code>service_wiring</code> ab. Die Meldung nennt den fehlenden Dienst und die betroffene Funktion. Ein Agent könnte jetzt einfach die Klausel ergänzen. Im Review würde ich zuerst fragen, ob diese Funktion überhaupt selbst die Uhr lesen soll. Beim reinen Vergleich wäre es einfacher, ihr die Zeit zu übergeben.</p>

    <h2>Welche Entscheidung bleibt bei uns?</h2>
    <p>Die Produktregel lautet „Ab dem Ablaufzeitpunkt ist der Eintrag ungültig“. Ich ändere den Vergleich versuchsweise zu <code>now &lt;= until</code>. Die Typen passen weiterhin. Erst die Wahl der Testfälle macht den Fehler sichtbar.</p>
    <table class="guide-table">
      <caption>Ablauf bei 10 Nanosekunden</caption>
      <thead><tr><th scope="col">Jetzt</th><th scope="col">Erwartet</th><th scope="col">Mit &lt;=</th></tr></thead>
      <tbody>
        <tr><th scope="row">9</th><td>gültig</td><td>gültig</td></tr>
        <tr><th scope="row">10</th><td>abgelaufen</td><td><strong>gültig</strong></td></tr>
        <tr><th scope="row">11</th><td>abgelaufen</td><td>abgelaufen</td></tr>
      </tbody>
    </table>
    <div class="codebox">
      <div>Blood · Der Test an der Grenze</div>
      <pre><code><b>test</b> <u>"at expiry"</u> {
    <b>assert</b> !fresh(10, 10)
}</code></pre>
    </div>
    <p>Mit <code>blood test --engine vm</code> scheitert genau dieser Test. Nach der Korrektur auf <code>&lt;</code> bestehen alle drei. Die ${source("blood-tests", "Tests")} prüfen den Vergleich ohne Wartezeit. Für einen Test der vollständigen Funktion könnte man über <code>provide</code> eine steuerbare Testuhr einsetzen. Das erfordert hier die native Ausführung. Den Uhrzugriff habe ich mit dem Compiler geprüft, die drei Vergleiche mit der VM ausgeführt.</p>

    <h2>Wie würde ich die Aufgabe einem Agenten geben?</h2>
    <p class="aside">„Ein Eintrag ist ab dem Ablaufzeitpunkt ungültig. Trenne den Vergleich vom Zugriff auf die Uhr. Teste den Zeitpunkt direkt davor, genau darauf und unmittelbar danach. Zeig mir, welcher Test fehlschlägt, wenn du die Grenze einschließt.“</p>
    <p>Der letzte Satz ist die eigentliche Probe. Bleiben alle Tests trotz des falschen Operators grün, fehlt dem Agenten ein brauchbares Signal für diesen Fehler. Dasselbe Vorgehen funktioniert auch in anderen Sprachen. An Blood gefällt mir hier, dass ich zusätzlich die Abhängigkeit von der Uhr direkt an der Funktionssignatur ablesen kann.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/e0795b0c85ed4317535f0a39d980e16fd8605364/scripts/examples/blood" target="_blank" rel="noopener">Blood-Beispiel und beide Fehler auf GitHub nachvollziehen ↗</a></p>

    <h2>Sprache und Werkzeuge</h2>
    ${reference(4, "blood-overview")}
    ${reference(4, "blood-agent")}
    ${reference(4, "blood-release")}
    <h2>Effekte und Tests</h2>
    ${reference(4, "blood-effects")}
    ${reference(4, "blood-tests")}
  `;
}
