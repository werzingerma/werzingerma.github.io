const reservationRoute = "#/software-architecture/1/2/reservierung";
const reservationRepo = "https://github.com/werzingerma/reservation-encapsulation-experiment";

function reservationReport(d) {
  const theory = route(0, 0, 1);
  const faults = [
    ["Falscher Platz", false, true, true],
    ["Buchung verloren", true, true, true],
    ["Doppelte Zusage", false, true, true],
    ["Unbekannter Platz", false, false, true],
    ["Lesen löscht Plätze", true, true, true],
    ["Storno löscht alle", true, true, true],
  ];
  const rows = faults.map(([label, ...hits]) => {
    const cells = hits.map(hit => hit ? '<td class="hit">Ja</td>' : '<td>Nein</td>').join("");
    return `<tr><th scope="row">${label}</th>${cells}</tr>`;
  }).join("");
  const totals = [1, 2, 3].map(i => `<td>${faults.filter(row => row[i]).length} / 6</td>`).join("");

  return topNav(d, true) + banner("Software Design", { tag: "h2" }) + `
    <article class="text reservation">
      <div class="crumb"><a href="${theory}">← Abstraktion und Kapselung</a></div>
      <h1>Reservierungsexperiment</h1>
      <p class="lede">Zweimal druckt der Zugbegleiter dieselbe Liste aus. Auf beiden Blättern stehen 12A und 12B. Nach einem der beiden Ausdrucke kann ich 12A sofort wieder kaufen. Was unterscheidet die beiden Durchläufe?</p>
      <a class="kwic-source" href="${reservationRepo}" target="_blank" rel="noopener">Code und Messdaten auf GitHub ↗</a>

      <h2>Wer braucht welche Information?</h2>
      <p>Der Automat verkauft einen Platz, die Anzeige fragt nach einem einzelnen Sitz und der Drucker braucht die Belegung des ganzen Zuges. Für den ersten Versuch ändere ich nur, was der Drucker von <code>reserved_seats()</code> zurückbekommt.</p>
      <figure>
        <img class="article-sketch" src="site/sketches/reservation-system.svg" width="578" height="368"
          alt="Automat, Drucker und Anzeige greifen auf dasselbe Buchungssystem zu. 12A und 12B sind belegt, 12C ist frei.">
        <figcaption>Jeder Durchlauf beginnt mit einem frischen Zug. 12A und 12B sind reserviert, 12C ist frei.</figcaption>
      </figure>
      <div class="codebox">
        <div>Python · Die alte Druckschleife</div>
        <pre><code>pending = train.reserved_seats()
<b>while</b> pending:
    <i>print</i>(pending.pop())</code></pre>
      </div>
      <p>Mit <code>pop()</code> entfernt der Drucker jeden bearbeiteten Platz aus seinem Arbeitsvorrat. Ob er damit auch Reservierungen löscht, hängt davon ab, wem diese Menge gehört.</p>
      <table class="reservation-grid">
        <caption>Was passiert beim Drucken und beim nächsten Verkauf?</caption>
        <thead><tr><th scope="col">Rückgabe</th><th scope="col">Ausdruck</th><th scope="col">12A erneut verkauft?</th></tr></thead>
        <tbody>
          <tr><th scope="row">A · Internes Set</th><td>12A, 12B</td><td class="warning">Ja</td></tr>
          <tr><th scope="row">B · Kopie</th><td>12A, 12B</td><td>Nein</td></tr>
          <tr><th scope="row">C · Live-Ansicht</th><td>Abbruch</td><td>Nein</td></tr>
          <tr><th scope="row">D · Snapshot</th><td>Abbruch</td><td>Nein</td></tr>
        </tbody>
      </table>
      <p>Bei A leert der Drucker das Original, bei B seine eigene Kopie. Die schreibgeschützte Live-Ansicht (C) und die unveränderliche Momentaufnahme (D) bieten gar kein <code>pop()</code> an. Beide stoppen die Schleife vor der ersten Ausgabe. Als Kontrolle lasse ich den Drucker die Sitznummern mit <code>sorted()</code> durchlaufen. Jetzt drucken alle vier Varianten beide Plätze und lassen die Buchungen intakt.</p>

      <h2>Kann sich eine schreibgeschützte Liste ändern?</h2>
      <p>Der Zugbegleiter ruft um 10 Uhr die Belegung ab. Eine Minute später bucht jemand 12C. Erst dann schickt er den gespeicherten Rückgabewert an den Drucker. Ich frage das Buchungssystem dafür kein zweites Mal ab.</p>
      <figure>
        <img class="article-sketch" src="site/sketches/reservation-time.svg" width="578" height="384"
          alt="Die Live-Ansicht zeigt nach der Buchung auch 12C. Die Momentaufnahme enthält weiterhin nur 12A und 12B.">
        <figcaption>A und C zeigen die neue Buchung. B und D behalten den Stand von 10 Uhr. Ein erneuter Abruf liefert bei allen vier Varianten drei Plätze.</figcaption>
      </figure>
      <p><strong>Schreibschutz regelt, wer ändern darf. Eine Momentaufnahme legt fest, welcher Zeitpunkt zählt.</strong> Für den Ausdruck von 10 Uhr wähle ich D. Für die Anzeige genügt eine aktuelle Abfrage wie <code>is_reserved("12C")</code>.</p>

      <h2>Kann ich 12A noch stornieren?</h2>
      <p>Die nächste Lücke steckt im Konstruktor. Ich übergebe ihm die Menge der gültigen Plätze, buche 12A und leere anschließend die ursprüngliche Menge.</p>
      <div class="codebox">
        <div>Python · Ein geliehener Sitzplan</div>
        <pre><code>plan = {<u>"12A"</u>, <u>"12B"</u>, <u>"12C"</u>}
train = BorrowedPlan(plan)
train.try_reserve(<u>"12A"</u>)
plan.clear()
train.cancel(<u>"12A"</u>)  <i># UNKNOWN_SEAT</i></code></pre>
      </div>
      <p>12A steht noch auf der Belegungsliste. Beim Stornieren prüft das System aber zuerst den nun leeren Sitzplan und kennt den Platz nicht mehr. Mit <code>frozenset(plan)</code> im Konstruktor gelingt das Storno. Bei veränderlichen Sitzobjekten reicht eine flache Kopie der Liste nur so weit, wie die Objekte unverändert bleiben. Im Versuch änderte sich die Sitznummer auch in der Kopie von 12A auf 99Z.</p>

      <h2>Vom Set zum Sitzplan</h2>
      <p>Ich tausche das interne Set erst gegen eine Liste und dann gegen ein Dictionary aus. Der Code von Automat, Drucker und Anzeige bleibt gleich. Die Liste fällt im Alltagstest zunächst nicht auf. Erst der Vergleich mit einer Menge scheitert, weil Python Liste und Set unterschiedlich behandelt.</p>
      <div class="codebox">
        <div>Python · Nach dem Storno von 12A</div>
        <pre><code>plan = {
    <u>"12A"</u>: <b>False</b>,
    <u>"12B"</u>: <b>True</b>,
    <u>"12C"</u>: <b>False</b>,
}
<i>sorted</i>(plan)  <i># ['12A', '12B', '12C']</i></code></pre>
      </div>
      <p>Beim Dictionary wird der Fehler auf Papier sichtbar. A reicht den Sitzplan direkt durch. Der Drucker läuft über alle Schlüssel und meldet den ganzen Zug als belegt. B, C und D filtern intern die belegten Plätze heraus. Auf ihren Listen steht nur 12B. Der Automat und die Anzeige liefern bei allen zwölf Kombinationen die erwarteten Ergebnisse.</p>

      <h2>Welche Fehler übersehen die Tests?</h2>
      <p>Ich baue sechs Fehler einzeln in Variante D ein. Die erste Testsuite zählt nach zwei Buchungen und einem Storno die Plätze. Die zweite prüft zusätzlich die konkreten Sitznummern und die Antwort auf eine Doppelbuchung. Die dritte lässt Hypothesis Aktionsfolgen erzeugen und vergleicht jeden Schritt mit einem einfachen Modell.</p>
      <table class="reservation-grid faults">
        <caption>Hat die jeweilige Testsuite den Fehler erkannt?</caption>
        <thead><tr><th scope="col">Fehler</th><th scope="col">Anzahl</th><th scope="col">Vertrag</th><th scope="col">Modell</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><th scope="row">Erkannt</th>${totals}</tr></tfoot>
      </table>
      <p>Für den letzten Unterschied reicht ein einziger Aufruf. <code>try_reserve("99Z")</code> darf bei diesem Zug niemals Erfolg melden. In meinen festen Vertragsbeispielen kommen nur gültige Sitznummern vor. Der Generator darf auch 99Z wählen.</p>
      <p class="aside"><strong>Den gefundenen Fall würde ich als festen Test behalten.</strong><br>Auch ein handgeschriebener Test mit 99Z erkennt diesen Fehler. Die Tabelle zeigt die Lücken dieser drei Testsuiten. Was Hypothesis finden kann, hängt davon ab, welche Eingaben ich zulasse und was mein Modell überprüft.</p>

      <h2>Was kostet die Momentaufnahme?</h2>
      <p>Bei 100 reservierten Plätzen brauchte D im Median 0,93 Mikrosekunden. Für den Stresstest habe ich die Belegung auf eine Million Sitznummern erhöht. Dabei messe ich den Abruf und das Durchlaufen des bereits vorliegenden Ergebnisses getrennt.</p>
      <figure>
        <div class="sketch-pair">
          <img src="site/reservation-get.png" width="1080" height="684"
            alt="Abruf einer Million Plätze. Direkt 48 ns, Kopie 37,8 ms, Live-Ansicht 233 ns, Momentaufnahme 37,5 ms.">
          <img src="site/reservation-scan.png" width="1080" height="684"
            alt="Durchlauf einer Million Plätze. Direkt 53,7 ms, Kopie 53,2 ms, Live-Ansicht 52,5 ms, Momentaufnahme 53,2 ms.">
        </div>
        <figcaption>Beide Diagramme haben dieselbe Skala. Die Balken zeigen den Median, die weißen Striche die mittleren 50 Prozent der Messwerte. Beim Abruf sind A und C auf dieser Skala zu kurz für einen sichtbaren Balken.</figcaption>
      </figure>
      <p>Die Live-Ansicht spart das Kopieren. Beim Durchlaufen besuchen aber alle vier Varianten eine Million Einträge. Die Kopie und die Momentaufnahme benötigen beim Abruf jeweils rund 32 MiB zusätzlichen Python-Speicher. Die Sitznummern selbst werden dabei wiederverwendet.</p>
      <p>Eine einzelne vorhandene Sitznummer im abgerufenen Ergebnis zu suchen, dauerte rund 28 bis 94 Nanosekunden. Für die Frage „Ist 12A belegt?“ wäre es hier besonders teuer, zuerst die gesamte Belegung zu kopieren.</p>

      <h2>Zwei Zusagen für denselben Platz</h2>
      <p>Zum Schluss starten zwei Automaten mit einem freien Platz. Ich halte beide Threads direkt nach der Verfügbarkeitsprüfung an. Erst wenn beide 12A für frei halten, dürfen sie die Buchung eintragen.</p>
      <figure>
        <img class="article-sketch" src="site/sketches/reservation-race.svg" width="572" height="403"
          alt="Beide Automaten sehen 12A als frei und bestätigen den Verkauf. Das Set enthält den Platz trotzdem nur einmal.">
        <figcaption>Ein Set speichert 12A nur einmal. Wie viele Fahrgäste eine Bestätigung bekommen haben, lässt sich daraus nicht ablesen.</figcaption>
      </figure>
      <p>In allen 25 erzwungenen Konflikten erhielten beide Automaten eine Zusage. Mit einer gemeinsamen Sperre um Prüfung und Eintrag gab es in allen 25 Wiederholungen genau eine Zusage und eine Ablehnung. Der Versuch zeigt, dass dieser Ablauf möglich ist. Wie oft er im Betrieb auftreten würde, bleibt offen.</p>

      <h2>Was ich für die Schnittstelle mitnehme</h2>
      <p>Ich würde den Zeitpunkt im Namen der Druckabfrage sichtbar machen. Der Automat darf sich ausschließlich auf das Ergebnis seiner Buchung verlassen. Der Anzeige reicht die Antwort für einen Platz.</p>
      <div class="codebox">
        <div>Python · Entwurf für die drei Aufrufer</div>
        <pre><code>result = train.try_reserve(<u>"12A"</u>)
sheet = train.reservation_snapshot()
taken = train.is_reserved(<u>"12A"</u>)</code></pre>
      </div>
      <p>Im Versuch hieß die mittlere Methode für alle vier Varianten <code>reserved_seats()</code>. Mit <code>reservation_snapshot()</code> verspreche ich dem Drucker ausdrücklich, dass spätere Buchungen sein Ergebnis nicht verändern.</p>

      <h2>Wie ich gemessen habe</h2>
      <p>Die Messreihe lief mit CPython 3.13.2 unter Windows auf einem Intel Core i9-9900K. Für fünf Größen von 100 bis eine Million Plätzen habe ich je neun Runden in wechselnder Reihenfolge gemessen. Die Zeit für den Abruf enthält auch das Freigeben des Ergebnisses. Sortieren und Drucken lagen außerhalb der Messung. Den zusätzlichen Speicher habe ich separat mit <code>tracemalloc</code> erfasst.</p>
      <h2>Code und Daten</h2>
      ${link("Versuch wiederholen", reservationRepo + "/blob/main/docs/reproduction.md", "Umgebung, Tests und eigene Messreihe mit uv")}
      ${link("Versuchsaufbau und Ergebnisse", reservationRepo + "/blob/main/docs/results.md", "Alle sechs Versuche, Gegenbeispiele und der Konflikt um 12A")}
      ${link("Messwerte und Diagramme", reservationRepo + "/tree/main/results", "540 Zeitmesswerte, 180 Speichermesswerte und die einzelnen Testläufe")}
      <nav class="endlinks"><a href="${theory}">← Abstraktion und Kapselung</a><a href="${route(0)}">Software Architecture →</a></nav>
    </article>`;
}
