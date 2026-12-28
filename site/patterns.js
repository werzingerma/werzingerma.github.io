const hitRoute = "#/software-architecture/1/5/treffer";
const hitRepo = "https://github.com/werzingerma/damage-patterns-experiment";

function designPatterns() {
  return `
    <p class="lede">Ein Entwurfsmuster beschreibt eine wiederkehrende Entwurfsentscheidung. Wenn im Review jemand „Strategy“ vorschlägt, sollte klar sein, welchen Algorithmus wir austauschen wollen und welcher Code dabei stabil bleibt.</p>
    <p>Die ${cite("gof-patterns", "Gang of Four")} unterscheidet Verhaltens-, Struktur- und Erzeugungsmuster. In der Praxis begegnen sie einem schon beim Sortieren einer Liste oder Lesen einer Datei.</p>
    <h2>Strategy · Wie soll die Liste sortiert werden?</h2>
    <p>Ein Dashboard zeigt Builds nach Laufzeit oder alphabetisch nach Projekt an. Eine erste Lösung könnte für jede Ansicht eine eigene Sortierschleife enthalten. In Java 17 kann ich stattdessen die Ordnung als Wert übergeben.</p>
    <div class="codebox"><div>Java · Zwei Strategien für dieselbe Liste</div>
      <pre><code><b>record</b> Build(String project, long seconds) {}

<b>var</b> byName = Comparator.comparing(Build::project);
<b>var</b> byDuration = Comparator.comparingLong(Build::seconds)
    .reversed()
    .thenComparing(byName);

builds.sort(byDuration);</code></pre>
    </div>
    <p><code>builds</code> ist eine veränderbare Liste. Die längsten Builds stehen zuerst. Bei gleicher Dauer entscheidet der Projektname. Für die alphabetische Ansicht reicht <code>builds.sort(byName)</code>.</p>
    <p>Das Verhaltensmuster ${cite("guru-strategy", "Strategy")} trennt die Auswahl eines Verfahrens von dessen Nutzung. ${cite("comparator", "Comparator")} ist der Vertrag. Für zwei einfache Ordnungen genügen Methodenreferenzen. Eine eigene Klasse lohnt sich eher, wenn die Strategie selbst Konfiguration benötigt.</p>
    <h2>Decorator · Eine Fähigkeit ergänzen</h2>
    <p>Eine Funktion verarbeitet einen <code>InputStream</code>. Sie soll jetzt gepufferte Daten aus einer komprimierten Datei lesen. Ihre Signatur kann gleich bleiben.</p>
    <div class="codebox"><div>Java · Dateien lesen mit java.io und java.util.zip</div>
      <pre><code><b>try</b> (<b>var</b> file = Files.newInputStream(path);
     <b>var</b> buffer = <b>new</b> BufferedInputStream(file);
     <b>var</b> gzip = <b>new</b> GZIPInputStream(buffer)) {
    parse(gzip);
}</code></pre>
    </div>
    <p><code>parse</code> liest entpackte Bytes. <code>gzip</code> liest komprimierte Bytes aus dem Puffer, der wiederum aus der Datei liest. Die Hüllen bieten dieselbe grundlegende Schnittstelle wie der ursprüngliche Stream. Java nutzt dieses Strukturmuster in der ${cite("filter-stream", "FilterInputStream-Familie")}.</p>
    <p>Bei einem ${cite("guru-decorator", "Decorator")} zählt die Reihenfolge. Liegt der Puffer außen, hält er entpackte Bytes vor. Ob eine zusätzliche Pufferschicht die Laufzeit verbessert, müsste ich für die konkrete Leseweise messen.</p>
    <h2>Observer · Wer braucht das fertige Ergebnis?</h2>
    <p>Ein Build ist abgeschlossen. Das Dashboard soll seinen Status aktualisieren, eine Statistik die Dauer erfassen. Bei ${cite("nystrom-observer", "Observer")} melden sich die Empfänger an. Der Absender kennt nur den gemeinsamen Aufruf.</p>
    <div class="codebox"><div>Python · Ein synchroner Verteiler</div>
      <pre><code><b>class</b> BuildEvents:
    <b>def</b> __init__(self):
        self.listeners = []

    <b>def</b> subscribe(self, listener):
        self.listeners.append(listener)

    <b>def</b> publish(self, event):
        <b>for</b> listener <b>in</b> tuple(self.listeners):
            listener(event)

events = BuildEvents()
durations = []
events.subscribe(lambda event: durations.append(event[<u>"seconds"</u>]))
events.publish({<u>"seconds"</u>: 42})
<b>assert</b> durations == [42]</code></pre>
    </div>
    <figure>
      <img class="article-sketch" src="site/sketches/build-events.svg" width="576" height="268" alt="Nach dem Speichern des Build-Status erhalten Dashboard und Statistik das Ereignis BuildFinished.">
      <figcaption>Der Status steht fest, bevor der erste Empfänger reagiert.</figcaption>
    </figure>
    <p>Im Beispiel blockiert jeder Empfänger den nächsten. Wirft einer eine Ausnahme, werden die späteren Empfänger übersprungen. Müssen zwei Schritte zwingend in einer bestimmten Reihenfolge gelingen, würde ich sie direkt aufrufen. ${cite("fowler-events", "Martin Fowler")} beschreibt, wie ein Pflichtablauf sonst hinter Benachrichtigungen verschwinden kann.</p>
    <p>Eine <a href="${hitRoute}">Fallstudie zur Reihenfolge von Listenern</a> zeigt, wie ein Empfänger einen Zwischenstand erwischt, obwohl der Rückgabewert stimmt.</p>
    <h2>Factory Method · Wer entscheidet über die Erzeugung?</h2>
    <p>Ein Import-Framework kann die Reihenfolge von Einlesen und Speichern vorgeben. Unterklassen wählen den Parser und das Ziel. Das ist die Rolle der ${cite("guru-factory", "Factory Method")}.</p>
    <div class="codebox"><div>Java · Der Ablauf bleibt in der Basisklasse</div>
      <pre><code>abstract <b>class</b> ImportJob {
    abstract Parser createParser();

    <b>final</b> <b>void</b> run(Path path) {
        <b>var</b> rows = createParser().read(path);
        validateAndSave(rows);
    }

    abstract <b>void</b> validateAndSave(List&lt;String&gt; rows);
}</code></pre>
    </div>
    <p>Im Ausschnitt ist <code>Parser</code> der Vertrag für das Einlesen einer Datei als Zeilenliste. Eine Unterklasse kann in <code>createParser()</code> einen CSV-Parser erzeugen. Gibt es bereits einen fertigen Parser und keinen Grund für Unterklassen, würde ich ihn <a href="#/software-architecture/1/6">über den Konstruktor übergeben</a>.</p>
    <h2>Wann ist ein Muster ein Anti-Pattern?</h2>
    <p>Ein <strong>Anti-Pattern</strong> ist eine attraktive, wiederkehrende Lösung mit typischen schädlichen Folgen und einem besseren Ausweg. ${cite("fowler-anti", "Fowler")} betont dabei den Kontext. ${cite("brown-antipatterns", "Brown und Kollegen")} geben zwei nützliche Namen für Probleme im Review.</p>
    <p><strong>Golden Hammer.</strong> Jeder neue Verarbeitungsschritt wird als Listener registriert. Plötzlich hängt das Speichern von der Reihenfolge der Anmeldung ab. Pflichtschritte gehören in den sichtbaren Ablauf. Die Benachrichtigung kann danach folgen.</p>
    <p><strong>Blob.</strong> Eine Klasse liest Dateien, entscheidet über die Gültigkeit, speichert Daten und baut HTML. Die erste sinnvolle Trennung könnte ein Parser sein, dessen Ausgabe sich ohne Datenbank und Browser testen lässt.</p>
    <h2>Was sagt die Forschung?</h2>
    <p>Bei einer Wartungsaufgabe mit einem Börsenticker erschwerte Observer die Arbeit bei ${cite("prechelt-patterns", "Prechelt und Kollegen")}. In der ${cite("vokac-replication", "Replikation von Vokáč und Kollegen")} schnitt die Observer-Variante bei der Korrektheit besser ab. Auch ${cite("politowski-blob", "Politowski und Kollegen")} fanden beim Codeverständnis Unterschiede je nach Häufigkeit von Blob und Spaghetti Code. Für den eigenen Entwurf bleibt entscheidend, welche Änderung ein Muster tatsächlich vereinfacht.</p>
    <h2>Bücher und Forschung</h2>
    ${reference(0, "gof-patterns")}
    ${reference(0, "nystrom-observer")}
    ${reference(0, "brown-antipatterns")}
    ${reference(0, "prechelt-patterns")}
    ${reference(0, "vokac-replication")}
    ${reference(0, "politowski-blob")}
    <h2>Bibliotheken und Praxis</h2>
    ${reference(0, "comparator")}
    ${reference(0, "filter-stream")}
    ${reference(0, "guru-strategy")}
    ${reference(0, "guru-decorator")}
    ${reference(0, "guru-factory")}
    ${reference(0, "fowler-events")}
    ${reference(0, "fowler-anti")}
  `;
}

function hitReport(d) {
  const theory = route(0, 0, 4);
  return topNav(d, true) + banner("Software Design", { tag: "h2" }) + `
    <article class="text hit-report">
      <div class="crumb"><a href="${theory}">← Design Patterns und Anti-Patterns</a></div>
      <h1>Trefferexperiment</h1>
      <p class="lede">Diese Fallstudie zu synchronen Listenern prüft, wann ein Empfänger einen Zwischenstand sieht. Von 120 möglichen Reihenfolgen liefern 20 immer den richtigen Endwert. Prüfe ich auch beide Empfänger, bleiben zwei übrig.</p>
      <a class="kwic-source" href="${hitRepo}" target="_blank" rel="noopener">Code und Messdaten auf GitHub ↗</a>

      <h2>Den Fehler nachstellen</h2>
      <p>Ich rufe fünf Funktionen nacheinander auf. Drei verändern den Schaden, zwei lesen ihn. Im geklonten Repository kann ich die Anzeige direkt hinter den kritischen Bonus schieben.</p>
      <div class="codebox">
        <div>Terminal · Python 3.13 und uv</div>
        <pre><code>uv run python -m combat --order boost,<wbr>display,<wbr>armor,<wbr>limit,<wbr>stats</code></pre>
      </div>
      <div class="codebox">
        <div>Ausgabe · Grundschaden 12, Rüstung 5, Limit 16</div>
        <pre><code>boost 24
display 24
armor 19
limit 16
stats 16
Outcome(final=16, display=(<u>24</u>,), stats=(16,))</code></pre>
      </div>
      <p>Die Anzeige speichert die 24 sofort. Keine spätere Korrektur des Schadens ändert diese Kopie. Alle Aufrufe laufen auf demselben Thread. Um diesen Fehler auszulösen, brauche ich weder Parallelität noch Zufall.</p>

      <h2>Vier Varianten derselben Spielregel</h2>
      <dl class="kwic-designs">
        <dt><span>A</span> Direkte Rechnung</dt>
        <dd>Bei einem kritischen Treffer verdopple ich den Grundschaden. Danach ziehe ich die Rüstung ab und begrenze den Schaden nach unten auf null. Zuletzt greift die Obergrenze.</dd>
        <dt><span>B</span> Strategy und Decorator</dt>
        <dd>Die gewählte Funktion bestimmt die Angriffsart. Zwei Hüllen wenden Rüstung und Limit an. Beim Zusammenbauen lege ich ihre Reihenfolge fest.</dd>
        <dt><span>C</span> Gemeinsame Liste</dt>
        <dd>Regeln, Anzeige und Statistik arbeiten in der Reihenfolge ihrer Anmeldung auf demselben veränderlichen Wert.</dd>
        <dt><span>D</span> Erst rechnen, dann melden</dt>
        <dd>Ich übernehme die drei Rechenfunktionen aus C und rufe sie in fester Reihenfolge auf. Nur die beiden Empfänger des unveränderlichen Ergebnisses behalten ihre Anmeldereihenfolge.</dd>
      </dl>

      <h2>Was passiert, wenn ich zwei Regeln vertausche?</h2>
      <p>Ich kombiniere Grundschaden von 0 bis 30, Rüstung von 0 bis 10 und Limits von 1 bis 25, jeweils mit und ohne kritischen Treffer. Für jede der 17.050 Eingaben berechnet eine separate Referenz den Sollwert. Anzeige und Statistik müssen ihn jeweils genau einmal erhalten.</p>
      <p>A, B und C bestehen in der vorgesehenen Reihenfolge alle Fälle. Vertausche ich in B die Hüllen, sinkt der Schaden im Beispiel von 16 auf 11. Die zweite Tabellenzeile zeigt, wie oft das über alle Eingaben schiefgeht.</p>
      <table class="kwic-matrix hit-matrix">
        <caption>Drei Rechenregeln · Schaden im Beispiel und Anzahl falscher Endwerte je 17.050 Eingaben</caption>
        <thead><tr><th scope="col">Reihenfolge</th><th scope="col">Schaden</th><th scope="col">Fehler</th></tr></thead>
        <tbody>
          <tr><th scope="row">Bonus → Rüstung → Limit</th><td>16</td><td>0</td></tr>
          <tr><th scope="row">Bonus → Limit → Rüstung</th><td>11</td><td>9.940</td></tr>
          <tr><th scope="row">Rüstung → Bonus → Limit</th><td>14</td><td>2.190</td></tr>
          <tr><th scope="row">Rüstung → Limit → Bonus</th><td>14</td><td>7.349</td></tr>
          <tr><th scope="row">Limit → Bonus → Rüstung</th><td>19</td><td>9.724</td></tr>
          <tr><th scope="row">Limit → Rüstung → Bonus</th><td>14</td><td>11.289</td></tr>
        </tbody>
      </table>
      <p>Dreimal steht in der Mitte eine 14. Allein an dieser Zahl kann ich also kaum erkennen, an welcher Stelle die Rechnung falsch abgebogen ist.</p>

      <h2>Wo bleiben die 18 Reihenfolgen?</h2>
      <figure>
        <img src="site/patterns-orders.png" width="1080" height="783"
          alt="Von 120 Reihenfolgen in C liefern 100 mindestens einen falschen Endwert. Weitere 18 scheitern nur bei Anzeige oder Statistik. Zwei bestehen alle Prüfungen.">
        <figcaption>Ein Feld steht für eine Anmeldereihenfolge. Schon eine einzige abweichende Eingabe reicht für einen Fehler.</figcaption>
      </figure>
      <p>Für die drei Rechenschritte in der richtigen Reihenfolge kann ich drei von fünf Plätzen auswählen. Dafür gibt es zehn Möglichkeiten. Die zwei freien Plätze können Anzeige und Statistik jeweils tauschen. Das ergibt 20 Reihenfolgen mit korrektem Endwert.</p>
      <p>Nur wenn beide Leser ganz hinten stehen, sehen sie immer das fertige Ergebnis. Sie dürfen untereinander tauschen. Das erklärt die zwei grünen Felder. Bei den übrigen 18 liest mindestens einer zu früh.</p>
      <p>In D habe ich alle 120 Anmeldereihenfolgen erneut durchgespielt. Alle <strong>2.046.000 Fälle</strong> stimmen mit der Referenz überein. Der entscheidende Eingriff war, dass die Anmeldung die Rechenschritte gar nicht mehr umsortieren kann.</p>

      <h2>Welchen Test würde ich behalten?</h2>
      <figure>
        <img src="site/patterns-examples.png" width="1080" height="684"
          alt="Ein normaler Treffer ohne Abzug erkennt keine der 118 fehlerhaften Reihenfolgen. Ein kritischer Treffer mit Rüstung erkennt 110, mit zusätzlichem wirksamen Limit alle 118.">
        <figcaption>Jeder Balken steht für einen einzelnen Treffer. Ich prüfe jeweils den Endwert und beide Empfänger.</figcaption>
      </figure>
      <p>Bleibt der Wert durchgehend 12, kann jede Funktion an der falschen Stelle stehen. Beim Verlauf <strong>12 → 24 → 19 → 16</strong> hinterlässt jeder Schritt eine sichtbare Spur. Diesen Fall würde ich behalten. Einen zweiten brauche ich für starke Rüstung, damit der Schaden nie unter null fällt.</p>

      <h2>Was, wenn die Anzeige ausfällt?</h2>
      <figure>
        <img class="article-sketch" src="site/sketches/patterns-failure.svg" width="576" height="419"
          alt="Ein Fehler der Anzeige verhindert den nächsten Aufruf. Wird der bekannte Anzeigefehler separat erfasst, erreicht die Nachricht auch die Statistik.">
        <figcaption>Selbst bei feststehendem Schaden kann die Reihenfolge der Empfänger noch eine Rolle spielen.</figcaption>
      </figure>
      <p>Im Fehlerfall wirft die Anzeige einen <code>ObserverError</code>. Lasse ich ihn durch, fällt eine nachfolgende Statistik aus. Fange ich diesen bekannten Fehler pro Empfänger ab und protokolliere ihn, erhält die Statistik in beiden Reihenfolgen genau einen Eintrag. Unerwartete Ausnahmen gehen weiter an den Aufrufer.</p>

      <h2>Was ich übernehmen würde</h2>
      <p>Für feste Regeln reicht mir A. Bei einer dritten Angriffsart zeigt sich der Nutzen von B. Eine neue Funktion addiert drei Punkte zum Grundschaden und verwendet die vorhandenen Hüllen. Alle 8.525 Eingaben für diese Angriffsart stimmen. Für unabhängige Empfänger würde ich die Benachrichtigung aus D übernehmen.</p>
      <p>Die 120 Reihenfolgen sind bewusst vollständig durchgezählt. Wie häufig sie in echten Spielen vorkommen oder welchen Entwurf Menschen leichter verstehen, habe ich damit nicht gemessen.</p>
      <h2>Code und Daten</h2>
      ${link("Versuch wiederholen", hitRepo + "/blob/main/docs/reproduction.md", "Umgebung, Tests und alle sieben Versuche")}
      ${link("Versuchsplan", hitRepo + "/blob/protocol-v1/docs/protocol.md", "Spielregeln und Erwartungen vor der Implementierung")}
      ${link("Umbau von C zu D", hitRepo + "/compare/baseline-v1...phased-v1", "Änderungen an der Berechnung und an den Empfängern")}
      ${link("Messdaten und Grafiken", hitRepo + "/tree/main/results", "Einzelwerte, Reihenfolgen und Gegenproben")}
      <nav class="endlinks"><a href="${theory}">← Design Patterns und Anti-Patterns</a><a href="${route(0)}">Software Architecture →</a></nav>
    </article>`;
}
