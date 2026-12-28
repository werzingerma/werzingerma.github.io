const testReportRoute = "#/software-architecture/1/4/testbericht";
const testReportRepo = "https://github.com/werzingerma/test-report-design-experiment";

function principles() {
  return `
    <p class="lede">SOLID hilft beim Entwurf von Schnittstellen und beim Verteilen von Verantwortung. DRY, KISS und YAGNI helfen bei der Entscheidung, welche Abstraktion sich überhaupt lohnt. Die folgenden Beispiele lassen sich einzeln im Code-Review verwenden.</p>
    <h2>SOLID als fünf Fragen an den Code</h2>
    <p>${cite("solid-martin", "Robert C. Martin")} beschreibt fünf Prinzipien für objektorientierten Entwurf. Einige lassen sich auch mit Funktionen umsetzen.</p>
    <h3 class="principle"><span>S</span> Single Responsibility</h3>
    <p>Wer fordert eine Änderung an? Beim CI-Bericht bestimmt das Build-Team, was als bestandener Testlauf gilt. Das Release-Team legt fest, ob dieser Lauf für eine Veröffentlichung genügt. Die ${cite("single-martin", "Verantwortlichkeiten")} werden sichtbar, wenn wir die Entscheidung über die Freigabe aus der Auswertung herausziehen.</p>
    <div class="codebox"><div>Python · Die Freigabe verwendet den Teststatus</div>
      <pre><code><b>def</b> can_release(result):
    executed = result.passed + result.failed
    <b>return</b> result.status == <u>"PASS"</u> and executed &gt;= 10</code></pre>
    </div>
    <figure>
      <img class="article-sketch" src="site/sketches/solid-split.svg" width="576" height="367" alt="Neun bestandene und ein übersprungener Test ergeben PASS. Die Freigabe verlangt zehn ausgeführte Tests.">
      <figcaption>Zehn ist eine beispielhafte Vorgabe des Release-Teams. Ändert es die Grenze, bleibt die Auswertung der Tests unverändert.</figcaption>
    </figure>
    <h3 class="principle"><span>O</span> Open/Closed</h3>
    <p>Wo möchte ich neue Varianten ergänzen können? Bei einem Bericht mit Text- und JSON-Ausgabe könnte <code>build</code> für jedes Format einen eigenen Zweig enthalten. Sobald weitere Ausgaben hinzukommen, kann ich die Auswahl zum Aufrufer verschieben.</p>
    <div class="codebox"><div>Python · Ein neuer Renderer braucht keinen neuen Zweig in build</div>
      <pre><code><b>def</b> build(events, render):
    result = summarize(events)
    <b>return</b> render(result), can_release(result)

<b>def</b> markdown(result):
    <b>return</b> f<u>"**{result.status}**"</u>

text, allowed = build(events, markdown)</code></pre>
    </div>
    <p>Die Auswertung bleibt bei einem neuen Format stabil. Die Auswahl im CLI oder eine Registrierung muss ich weiterhin erweitern. Open/Closed ist immer auf eine bestimmte Art der Änderung bezogen.</p>
    <h3 class="principle"><span>L</span> Liskov Substitution</h3>
    <p>Welche Zusagen muss jede Implementierung einhalten? Ein schreibbarer Speicher verspricht, dass ein gespeicherter Wert wieder lesbar ist. Eine Unterklasse <code>ReadOnlyStore</code>, deren <code>save</code> immer eine Ausnahme wirft, verletzt diese Zusage. Sie kann nur dort einspringen, wo Lesen genügt.</p>
    <div class="codebox"><div>Python · Derselbe Vertragstest für jeden schreibbaren Speicher</div>
      <pre><code><b>def</b> check_writable(store):
    store.save(<u>"build-7"</u>, <u>"PASS"</u>)
    <b>assert</b> store.load(<u>"build-7"</u>) == <u>"PASS"</u></code></pre>
    </div>
    <p>Die Signatur allein garantiert dieses Verhalten nicht. ${cite("liskov-wing", "Liskov und Wing")} beschreiben Subtypen über die Eigenschaften, auf die sich der Aufrufer verlassen darf. Der Test prüft eine davon.</p>
    <h3 class="principle"><span>I</span> Interface Segregation</h3>
    <p>Was benötigt der Aufrufer tatsächlich? Ein Dashboard, das Ergebnisse nur liest, sollte auch mit einem schreibgeschützten Archiv funktionieren. Dafür kann ich die Schnittstelle aus Sicht des Lesers schneiden.</p>
    <div class="codebox"><div>Python · Kleine Verträge mit typing.Protocol</div>
      <pre><code><b>from</b> typing <b>import</b> Protocol

<b>class</b> Reader(Protocol):
    <b>def</b> load(self, key: str) -&gt; str: ...

<b>class</b> Store(Reader, Protocol):
    <b>def</b> save(self, key: str, value: str) -&gt; None: ...

<b>def</b> show_latest(reader: Reader):
    <b>return</b> reader.load(<u>"latest"</u>)</code></pre>
    </div>
    <p>Wer nur <code>Reader</code> erfüllt, muss keine leere oder fehlschlagende Schreibmethode anbieten. Der Vertragstest für <code>Store</code> bleibt sinnvoll.</p>
    <h3 class="principle"><span>D</span> Dependency Inversion</h3>
    <p>Wer bestimmt die Schnittstelle? Wenn <code>ReportService</code> im Kern einen konkreten JSON-Exporter importiert, muss der Kern dessen API kennen. Stattdessen kann der Kern festlegen, wie ein fertiges Ergebnis in Text umgewandelt wird. Die Ausgabeadapter erfüllen diesen Vertrag.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/solid-deps.svg" width="576" height="361" alt="ReportService und die konkreten Ausgaben richten sich nach dem Renderer-Vertrag im Kern.">
      <figcaption>Die Pfeile zeigen die Abhängigkeiten im Quellcode. Zur Laufzeit ruft der Service den ausgewählten Renderer auf.</figcaption>
    </figure>
    <p>Der Parameter <code>render</code> in <code>build</code> ist die funktionale Variante. Wie ein konkreter Dienst zur Laufzeit übergeben wird, zeigt <a href="#/software-architecture/1/6">Dependency Injection</a>.</p>
    <h2>DRY · Was gehört an genau eine Stelle?</h2>
    <p>${cite("pragmatic-dry", "Don’t Repeat Yourself")} bezieht sich auf Wissen. Wenn mehrere Stellen aus übersprungenen Tests denselben Laufstatus berechnen, können ihre Regeln auseinanderlaufen. Der Renderer sollte den fertigen Status ausgeben. Die Freigabe verwendet ihn ebenfalls und ergänzt ihre eigene Mindestzahl.</p>
    <p>Eine Methode <code>is_green(run, for_release=True)</code> würde zwei Bedeutungen hinter einem Schalter verstecken. ${cite("metz-wrong", "Sandi Metz")} zeigt, warum sich ähnliche Codezeilen manchmal unabhängig weiterentwickeln sollten.</p>
    <h2>KISS und YAGNI · Wie viel brauche ich heute?</h2>
    <p><strong>KISS</strong> (Keep It Simple, Stupid) fragt nach der einfachsten verständlichen Lösung für das aktuelle Problem. Für zwei feste Ausgabeformate kann eine Fallunterscheidung besser lesbar sein als eine Plugin-Registry. ${cite("rehn-kiss", "Christian Rehn")} betrachtet das Prinzip im objektorientierten Entwurf. Auch ${cite("google-review", "Googles Review-Leitfaden")} warnt vor unnötiger Komplexität.</p>
    <p><strong>YAGNI</strong> (You Aren’t Gonna Need It) betrifft den Zeitpunkt. ${cite("fowler-yagni", "Martin Fowler")} unterscheidet die Arbeit an einer vermuteten späteren Funktion von einem Refactoring, das heutige Änderungen erleichtert. Ich kann die Auswertung heute vereinfachen und die Plugin-Schnittstelle erst bauen, wenn tatsächlich externe Formate hinzukommen.</p>
    <h2>Wann lohnt sich eine Erweiterungsschnittstelle?</h2>
    <p>${cite("cabral-solid", "Cabral und Kollegen")} untersuchten das Verständnis von überarbeitetem Machine-Learning-Code. Ihre Ergebnisse für mehrere gemeinsam angewendete Prinzipien sagen wenig darüber aus, ob sich eine bestimmte Registry lohnt.</p>
    <p>Für die Frage nach OCP und YAGNI habe ich drei Berichtsgeneratoren über fünf Versionen verglichen. Im <a href="${testReportRoute}">Vergleich der Ausgabeformate</a> lässt sich nachlesen, was beim Hinzufügen von JSON und Markdown jeweils geändert werden musste.</p>
    <h2>Grundlagen</h2>
    ${reference(0, "solid-martin")}
    ${reference(0, "single-martin")}
    ${reference(0, "liskov-wing")}
    ${reference(0, "pragmatic-dry")}
    <h2>Praxis und Forschung</h2>
    ${reference(0, "metz-wrong")}
    ${reference(0, "google-review")}
    ${reference(0, "rehn-kiss")}
    ${reference(0, "fowler-yagni")}
    ${reference(0, "cabral-solid")}
  `;
}

function testReportExperiment(d) {
  const theory = route(0, 0, 3);
  const versions = [
    ["Übersprungene Tests", 1, 2, 1],
    ["JSON hinzufügen", 1, 0, 1],
    ["Freigabe ab zehn Tests", 1, 1, 1],
    ["Markdown hinzufügen", 1, 0, 0],
  ];
  const rows = versions.map(([label, ...values], i) => {
    const diff = testReportRepo + "/compare/R" + i + "...R" + (i + 1);
    const cells = values.map(n => `<td class="files-${n}">${n}</td>`).join("");
    return `<tr><th scope="row"><a href="${diff}" target="_blank" rel="noopener"><small>R${i + 1} ↗</small> ${label}</a></th>${cells}</tr>`;
  }).join("");

  return topNav(d, true) + banner("Software Design", { tag: "h2" }) + `
    <article class="text ci-report">
      <div class="crumb"><a href="${theory}">← SOLID, DRY, KISS, YAGNI</a></div>
      <h1>Testbericht-Experiment</h1>
      <p class="lede">Wann rechtfertigt ein neues Ausgabeformat eine eigene Schnittstelle? Ich vergleiche drei CI-Berichtsgeneratoren vom ersten Textbericht bis zur Markdown-Ausgabe. Dabei geht es um Open/Closed und YAGNI. Die Anzahl geänderter Funktionen zeigt, wo ich eingreifen musste. Sie misst keinen Zeitaufwand.</p>
      <a class="kwic-source" href="${testReportRepo}" target="_blank" rel="noopener">Code und Messdaten auf GitHub ↗</a>

      <h2>Ein kleiner Bericht für die Build-Pipeline</h2>
      <p>Jeder Test liefert ein Zeichen. <code>P</code> steht für bestanden, <code>F</code> für fehlgeschlagen und <code>S</code> für übersprungen. Der Bericht fasst die Ergebnisse zusammen. Zusätzlich liefert der Dienst eine Entscheidung über die Freigabe.</p>
      <div class="codebox">
        <div>Python · Neun bestandene Tests und ein übersprungener</div>
        <pre><code>events = <i>tuple</i>(<u>"P"</u> * 9 + <u>"S"</u>)
text, release = report(events)
<i>print</i>(text)     <i># PASS p=9 f=0 s=1</i>
<i>print</i>(release)  <i># False ab R3</i></code></pre>
      </div>
      <dl class="kwic-designs">
        <dt><span>A</span> Direkt</dt>
        <dd>Eine Funktion zählt die Ergebnisse, entscheidet über die Freigabe und wählt die Ausgabe mit einer Fallunterscheidung aus.</dd>
        <dt><span>B</span> Früh erweiterbar</dt>
        <dd>Bereits für Text gibt es einen Dienst, einen Vertrag für die Ausgabe und eine Registrierung. Jedes Format bekommt eine eigene Klasse.</dd>
        <dt><span>C</span> Schrittweise</dt>
        <dd>Die ersten beiden Versionen sind identisch mit A. Erst bei JSON trenne ich die Auswertung von den Ausgabefunktionen.</dd>
      </dl>

      <h2>Wann lohnt sich die Vorbereitung?</h2>
      <p>Die Versionen bauen aufeinander auf. R0 kennt nur bestandene und fehlgeschlagene Tests und gibt Text aus. Die erste Erweiterung betrifft ausgerechnet die Eingabe. In R1 kommen übersprungene Tests hinzu. Die vorbereitete Registrierung in B hilft dabei noch nicht.</p>
      <figure>
        <img class="article-sketch" src="site/solid-size.png" width="1080" height="756"
          alt="Codezeilen von R0 bis R4. A wächst von 8 über 9, 14 und 14 auf 16. B von 37 über 39, 47 und 47 auf 53. C von 8 über 9, 33 und 33 auf 36.">
        <figcaption>Gezählt sind alle nicht leeren Python-Zeilen des jeweiligen Entwurfs einschließlich der Registrierung. Tests, Kommandozeile und Auswertung sind ausgenommen.</figcaption>
      </figure>
      <p>Hätte das Projekt nach R1 geendet, stünden 39 Zeilen in B jeweils neun Zeilen in A und C gegenüber. Mit JSON in R2 ändert sich das Bild. In B ergänze ich eine Klasse und registriere sie. Bei C baue ich die Funktion zum ersten Mal um und trenne Berechnung und Ausgabe.</p>
      <table class="kwic-matrix ci-matrix">
        <caption>Wie viele bereits vorhandene Funktionen oder Methoden ändern sich?</caption>
        <thead><tr><th scope="col">Änderung</th><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>Die Links öffnen die jeweiligen Git-Diffs. Eine Null bedeutet, dass alle bisherigen Funktionen gleich geblieben sind. Neue Funktionen, Imports und Einträge in der Registrierung zählen in dieser Spalte nicht mit.</p>
      <p>Für JSON füge ich bei B elf Zeilen hinzu. Bei C kommen 49 hinzu und acht fallen weg. Darin steckt auch der Umbau. Bei Markdown in R4 genügt in C bereits eine neue Funktion samt Zuordnung. B und C kommen jetzt beide ohne Eingriff in bestehende Funktionen aus.</p>
      <div class="codebox">
        <div>Python · Die gesamte Erweiterung bei A</div>
        <pre><code><b>if</b> fmt == <u>"markdown"</u>:
    <b>return</b> f<u>"**{status}** p={passed} f={failed} s={skipped}"</u>, release</code></pre>
      </div>
      <p>A ändert eine vorhandene Funktion, braucht aber nur diese zwei Zeilen. Bei B sind es acht neue Zeilen, bei C fünf. Für ein Werkzeug mit drei fest eingebauten Ausgaben ist A damit eine ernsthafte Option.</p>

      <h2>Bleibt die Freigabe unabhängig vom Ausgabeformat?</h2>
      <p>Mit der neuen Regel braucht ein erfolgreicher Lauf mindestens zehn ausgeführte Tests für die Freigabe. Übersprungene Tests zählen dabei nicht mit. Die zusätzlichen Fälle prüfen, ob eine Formatänderung versehentlich diese Entscheidung beeinflusst.</p>
      <figure>
        <img src="site/solid-decisions.png" width="1080" height="918" alt="Bei 72 Kombinationen ohne Fehlschlag ist der Lauf erfolgreich und die Freigabe trotzdem gesperrt.">
        <figcaption>Bis zu zwölf Tests pro Lauf. Die gelben Felder zeigen, warum ein Renderer die Freigabe nicht aus dem grünen Status ableiten darf.</figcaption>
      </figure>

      <h2>Kann ich die Ausgabe wirklich austauschen?</h2>
      <p>In B registriere ich ein Objekt mit genau einer Methode <code>render()</code>. In C übergebe ich dieselbe Methode als Funktion. Der Ersatz kennt weder Dateien noch Netzwerkzugriffe. Beide Entwürfe liefern für alle 455 Kombinationen den erwarteten Text. A bietet dafür keine öffentliche Schnittstelle.</p>
      <p>Jetzt ersetze ich die Ausgabe durch eine zweite Implementierung. Sie nennt jeden Lauf ohne Fehler erfolgreich. Der Aufruf funktioniert weiterhin. Doch der komplett leere Lauf und die zwölf Läufe mit ausschließlich übersprungenen Tests erscheinen als <code>PASS</code>. Das sind 13 falsche Berichte je Entwurf. Die Freigabe bleibt in jedem Fall korrekt, weil sie das ursprüngliche Ergebnis verwendet.</p>

      <h2>Was ich übernehmen würde</h2>
      <p>Ich würde mit A starten. Sobald weitere Entwickler eigene Formate beisteuern sollen, würde ich wie in C eine Funktion übergeben. B würde ich wählen, wenn das Registrieren benannter Ausgaben bereits eine Anforderung ist. Den Test für einen Lauf ohne ausgeführte Tests würde ich in allen drei Varianten behalten.</p>

      <h2>Wie ich geprüft habe</h2>
      <p>Das Skript lädt die fünf markierten Git-Stände und prüft jede Kombination aus Version, Entwurf, unterstütztem Format und Testanzahlen bis zwölf. Alle 11.193 Fälle stimmen mit der unabhängigen Erwartung überein. Ich wiederhole jeden Aufruf in umgekehrter Reihenfolge der Testereignisse. Dabei können identische Eingaben entstehen.</p>
      <p>Für die Tabelle vergleiche ich die Python-Syntaxbäume anhand von Dateipfad und Funktionsnamen. Die Zeilenzahlen im Git-Diff enthalten auch Leerzeilen. Die fünf Anforderungen standen vor dem ersten Commit mit Programmcode fest. Gemessen habe ich Änderungen am Code. Wie lange jemand dafür braucht oder wie gut er den Code versteht, bleibt offen.</p>
      <h2>Code und Daten</h2>
      ${link("Versuch wiederholen", testReportRepo + "/blob/main/docs/reproduction.md", "Vollständiger Klon, Kommandozeile und Prüfläufe")}
      ${link("Versuchsplan", testReportRepo + "/blob/protocol-v1/docs/protocol.md", "Annahmen, Schnittstelle und fünf aufeinanderfolgende Versionen")}
      ${link("Messdaten und Gegenbeispiele", testReportRepo + "/tree/main/results", "Funktionsänderungen, Ausgabeprüfungen und alle 72 Grenzfälle je Entwurf")}
      <nav class="endlinks"><a href="${theory}">← SOLID, DRY, KISS, YAGNI</a><a href="${route(0)}">Software Architecture →</a></nav>
    </article>`;
}
