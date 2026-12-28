const hitRoute = "#/software-architecture/1/5/treffer";
const hitRepo = "https://github.com/werzingerma/damage-patterns-experiment";

function designPatterns() {
  return `
    <p class="lede">Über dem Gegner schwebt eine rote 24. Sein Lebensbalken sinkt um 16 Punkte. In der Statistik stehen ebenfalls 16. Woher hat die Anzeige ihre Zahl?</p>
    <p>Der Angriff hat 12 Punkte Grundschaden. Ein kritischer Treffer verdoppelt ihn auf 24. Die Rüstung fängt 5 Punkte ab. Von den übrigen 19 kommen höchstens 16 durch. Die Anzeige hat einen Zwischenstand erwischt.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/patterns-early.svg" width="577" height="284"
        alt="Die Anzeige liest 24 direkt nach der Verdopplung. Erst nach Rüstung und Limit liest die Statistik den Endwert 16.">
      <figcaption>Alle fünf Funktionen tun einzeln, was sie sollen. Der Fehler steckt darin, wann die Anzeige zum Zug kommt.</figcaption>
    </figure>

    <h2>Wofür braucht ein Entwurf einen Namen?</h2>
    <p>Ich möchte eine Statistik hinzufügen können, ohne die Schadensberechnung anzufassen. Für dieses Problem gibt es ein bekanntes Entwurfsmuster. Mit dem Namen <strong>Observer</strong> kann ich einem anderen Entwickler sagen, wie die Teile zusammenarbeiten sollen. Eine Frage bleibt offen. Was genau darf der Beobachter als abgeschlossen betrachten?</p>
    <p>Die „Gang of Four“ beschreibt in ${cite("gof-patterns", "Design Patterns")} 23 wiederkehrende Entwurfsprobleme mit Lösungswegen und ihren Konsequenzen. Die drei Gruppen lassen sich an diesem Spiel unterscheiden.</p>
    <p><strong>Erzeugungsmuster</strong> regeln, wie Objekte entstehen. Bei einer ${cite("guru-factory", "Factory Method")} könnte eine Basisklasse den Ablauf für das Erzeugen eines Gegners vorgeben. Unterklassen entscheiden über eine überschreibbare Methode, welchen Gegnertyp sie liefern. Für unsere Rechnung genügt ein Zahlenwert für die Rüstung. Eine eigene Klassenhierarchie würde hier wenig helfen.</p>

    <h2>Welche Teile der Rechnung variieren?</h2>
    <p>Ein normaler Angriff übernimmt den Grundschaden. Ein kritischer verdoppelt ihn. Ich kann die passende Funktion auswählen und den restlichen Ablauf beibehalten. Das ist die Idee des <strong>Verhaltensmusters</strong> ${cite("guru-strategy", "Strategy")}. In Python kann eine Funktion die Rolle der Strategie übernehmen.</p>
    <div class="codebox">
      <div>Python · Zwei Angriffsarten, dieselben Schutzregeln</div>
      <pre><code><b>def</b> <i>normal</i>(hit):
    <b>return</b> hit.base

<b>def</b> <i>critical</i>(hit):
    <b>return</b> 2 * hit.base

<b>def</b> <i>compose</i>(strike):
    <b>return</b> capped(armored(strike))</code></pre>
    </div>
    <p>Die beiden Hüllen folgen dem <strong>Strukturmuster</strong> ${cite("guru-decorator", "Decorator")}. Jede nimmt eine Funktion entgegen und liefert wieder eine Funktion, die aus einem Treffer eine Zahl macht. <code>armored</code> zieht vom inneren Ergebnis die Rüstung ab und setzt negative Werte auf null. <code>capped</code> begrenzt das Ergebnis nach oben.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/patterns-order.svg" width="577" height="405"
        alt="Erst Rüstung, dann Limit ergibt 16. Erst Limit, dann Rüstung ergibt 11. Beide Varianten verdoppeln zuerst 12 auf 24.">
      <figcaption>Die äußere Hülle verarbeitet das Ergebnis zuletzt. Beide Varianten passen zur Schnittstelle. Nur die obere passt zu den Spielregeln.</figcaption>
    </figure>
    <p>Wenn die Reihenfolge ohnehin feststeht, würde ich mit einer direkten Rechnung anfangen. Die Hüllen lohnen sich für mich, sobald ich einzelne Regeln in mehreren Kombinationen brauche.</p>

    <h2>Wann ist ein Treffer fertig?</h2>
    <p>${cite("nystrom-observer", "Robert Nystrom")} erklärt Observer am Beispiel eines Spiels. Ein Objekt meldet ein Ereignis an angemeldete Empfänger. So kann später etwa ein Erfolgssystem hinzukommen. Bei synchronen Aufrufen wartet der Absender allerdings auf jeden Empfänger.</p>
    <p>In meiner fehlerhaften Version registriere ich auch die Rüstung und das Limit als Empfänger. Damit hängt das Ergebnis davon ab, wer sich zuerst anmeldet. ${cite("fowler-events", "Martin Fowler")} beschreibt, wie solche Benachrichtigungen einen zwingenden Ablauf im Code verstecken können.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/patterns-after.svg" width="576" height="345"
        alt="Die Berechnung führt Angriff, Rüstung und Limit in fester Reihenfolge aus. Danach erhalten Anzeige und Statistik dasselbe unveränderliche Ergebnis.">
      <figcaption>Jetzt bedeutet die Nachricht „16 Schaden sind entstanden“. Keiner der beiden Empfänger muss wissen, wie der Wert zustande kam.</figcaption>
    </figure>

    <h2>Wann wird daraus ein Anti-Pattern?</h2>
    <p>Eine zu früh aufgerufene Anzeige ist erst einmal ein Bug. Für ein <strong>Anti-Pattern</strong> beschreibt ${cite("fowler-anti", "Fowler")} eine wiederkehrende, zunächst plausible Lösung, ihre schädlichen Folgen und einen besseren Ausweg.</p>
    <p>${cite("brown-antipatterns", "Brown und Kollegen")} nennen es <strong>Golden Hammer</strong>, wenn ein vertrautes Werkzeug für praktisch jede Aufgabe herhalten muss. Bei mir wäre das die Regel „Jede neue Spielfunktion meldet sich als Observer an“. Für die Statistik ist das bequem. Für die Rüstung wird aus einer Spielregel eine Abhängigkeit von der Startreihenfolge. Ich lasse die Berechnung die Pflichtschritte selbst aufrufen und melde anschließend das fertige Ergebnis.</p>
    <p>Auch das andere Extrem hat einen Namen. Ein <strong>Blob</strong> entsteht, wenn etwa eine einzige Spielklasse Kampf, Darstellung und Statistik steuert und den übrigen Objekten fast nur die Datenhaltung bleibt. Hier könnte ich zuerst die Schadensberechnung mit einem eigenen Test herauslösen.</p>

    <h2>Ist der Code damit leichter zu warten?</h2>
    <p>Bei einer Wartungsaufgabe mit einem einfachen Börsenticker erschwerte Observer die Arbeit in der Studie von ${cite("prechelt-patterns", "Prechelt und Kollegen")}. Bei der ${cite("vokac-replication", "Replikation von Vokáč und Kollegen")} mit 44 Fachleuten schnitt die Observer-Variante bei der Korrektheit besser ab. Der Name des Musters allein sagt mir also wenig über die nächste Änderung.</p>
    <p>${cite("politowski-blob", "Politowski und Kollegen")} untersuchten, wie gut Teilnehmende Code mit Blob oder Spaghetti Code verstanden. Ein einzelnes Vorkommen hatte in ihren Aufgaben wenig Einfluss. Bei zwei Vorkommen desselben Typs fiel das Verständnis schlechter aus. Daraus lässt sich keine allgemeine Grenze von zwei ableiten.</p>
    <p class="aside"><strong>Meine Prüffrage im Code-Review</strong><br>Wenn ich die Anzeige vor der Rüstung registriere, zeigt sie dann immer noch den endgültigen Schaden an? Wo im Code ist das garantiert?</p>

    <h2>Trefferexperiment</h2>
    <p>Ich habe alle 120 Reihenfolgen der fünf Funktionen ausprobiert. Wer nur den Endschaden prüft, übersieht bei 18 davon einen Fehler. Im Versuch zeige ich, wie ein einziger gut gewählter Treffer diese Fälle sichtbar macht.</p>
    <a class="kwic-source soc-report" href="${hitRoute}">${stamp(2)} Zum Versuchsbericht →</a>
    <h2>Bücher</h2>
    ${reference(0, "gof-patterns")}
    ${reference(0, "brown-antipatterns")}
    ${reference(0, "nystrom-observer")}
    <h2>Leitfäden und Fachartikel</h2>
    ${reference(0, "guru-factory")}
    ${reference(0, "guru-strategy")}
    ${reference(0, "guru-decorator")}
    ${reference(0, "fowler-events")}
    ${reference(0, "fowler-anti")}
    <h2>Forschung</h2>
    ${reference(0, "prechelt-patterns")}
    ${reference(0, "vokac-replication")}
    ${reference(0, "politowski-blob")}
  `;
}

function hitReport(d) {
  const theory = route(0, 0, 4);
  return topNav(d, true) + banner("Software Design", { tag: "h2" }) + `
    <article class="text hit-report">
      <div class="crumb"><a href="${theory}">← Design Patterns und Anti-Patterns</a></div>
      <h1>Trefferexperiment</h1>
      <p class="lede">20 von 120 Reihenfolgen liefern für jeden getesteten Treffer den richtigen Schaden. Sobald ich auch die Anzeige und die Statistik prüfe, bleiben zwei übrig. Was ist bei den anderen 18 passiert?</p>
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
