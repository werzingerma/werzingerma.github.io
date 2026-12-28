const testReportRoute = "#/software-architecture/1/4/testbericht";
const testReportRepo = "https://github.com/werzingerma/test-report-design-experiment";

function principles() {
  return `
    <p class="lede">Neun Tests bestehen, einer wird übersprungen. Der Testbericht ist grün. Die Software bleibt trotzdem gesperrt. Ist das ein Fehler?</p>
    <p>In meiner Beispiel-Pipeline für Continuous Integration (CI) verlangt das Team vor der Veröffentlichung mindestens zehn ausgeführte Tests. Übersprungene Tests zählen dabei nicht mit. Die neun ausgeführten Tests waren erfolgreich. Für eine Freigabe fehlt einer.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/solid-split.svg" width="576" height="367"
        alt="Neun bestandene und ein übersprungener Test ergeben PASS. Die Freigabe bleibt unter zehn ausgeführten Tests gesperrt.">
      <figcaption>Der Status beschreibt den Testlauf. Die Freigabe entscheidet, was danach passieren darf. Die Grenze von zehn Tests ist für dieses Beispiel erfunden.</figcaption>
    </figure>

    <h2>DRY – Was muss ich nur einmal wissen?</h2>
    <p>In der ersten Version durfte jeder erfolgreiche Lauf veröffentlicht werden. Da lag es nahe, den grünen Status direkt als Freigabe zu verwenden. Mit der neuen Regel wäre das falsch. Umgekehrt würde ein roter Bericht für neun bestandene Tests einen Fehler behaupten, den es nie gab.</p>
    <p>David Thomas und Andrew Hunt beziehen <strong>Don’t Repeat Yourself</strong> in ${cite("pragmatic-dry", "The Pragmatic Programmer")} auf das Wissen hinter dem Code. Wenn sich die Bedeutung von „bestanden“ ändert, sollte ich das an einer Stelle korrigieren können. Die Freigaberegel hat einen eigenen Grund, sich zu ändern.</p>
    <div class="codebox">
      <div>Python · Der Status steht bereits fest</div>
      <pre><code><b>def</b> <i>can_release</i>(result):
    executed = result.passed + result.failed
    <b>return</b> result.status == <u>"PASS"</u> <b>and</b> executed &gt;= 10</code></pre>
    </div>
    <p>Die Funktion verwendet die vorhandene Bewertung und ergänzt die Mindestzahl. Wenn das Team morgen zwölf Tests verlangt, bleibt die Bedeutung von <code>PASS</code> gleich.</p>
    <p>Ein Warnsignal wäre eine gemeinsame Funktion wie <code>is_green(run, for_release=True)</code>. Jetzt müsste jeder Aufrufer wissen, welche Bedeutung von „grün“ er meint. ${cite("metz-wrong", "Sandi Metz")} beschreibt, wie solche Schalter entstehen, wenn man ähnlich aussehenden Code zu früh zusammenfasst.</p>

    <h2>SOLID am Beispiel eines Testberichts</h2>
    <p>Jetzt soll das System seinen Bericht auch als JSON liefern. Was muss ich dafür an der Auswertung ändern? Die ${cite("solid-martin", "fünf SOLID-Prinzipien")} helfen mir, diese Frage aus verschiedenen Blickwinkeln zu prüfen.</p>

    <h3 class="principle"><span>S</span> Single Responsibility</h3>
    <p>Wer fordert die Änderung an? Das Team für die Auslieferung legt die Mindestzahl fest. Die Entwickler des Dashboards brauchen ein neues Ausgabeformat. ${cite("single-martin", "Robert C. Martin")} schlägt vor, solche unterschiedlichen Verantwortlichkeiten zu trennen. Im Beispiel kann ich die Freigabe ändern, ohne den JSON-Code anzufassen.</p>

    <h3 class="principle"><span>O</span> Open/Closed</h3>
    <p>Für neue Ausgabeformate kann ich die Berechnung stabil halten. Dazu übergebe ich ihr eine Funktion, die das fertige Ergebnis darstellt. Ob später Markdown hinzukommt, spielt für <code>build()</code> keine Rolle.</p>
    <div class="codebox">
      <div>Python · Ein austauschbares Ausgabeformat</div>
      <pre><code><b>def</b> <i>build</i>(events, render):
    result = summarize(events)
    <b>return</b> render(result), can_release(result)</code></pre>
    </div>
    <p>Die Zuordnung von Formatnamen zu Funktionen ergänze ich weiterhin. Geschützt ist die Auswertung gegenüber einer bestimmten Änderung. Wenn der Testläufer künftig Wiederholungen meldet, muss ich neu entscheiden, wie sie zählen.</p>

    <h3 class="principle"><span>L</span> Liskov Substitution</h3>
    <p>Ein Ersatz für die Textausgabe nimmt dasselbe Ergebnis an und liefert wieder einen String. Er meldet aber immer dann <code>PASS</code>, wenn kein Test fehlgeschlagen ist. Was passiert bei drei übersprungenen Tests?</p>
    <figure>
      <img class="article-sketch" src="site/sketches/solid-empty.svg" width="576" height="348"
        alt="Bei drei übersprungenen Tests lautet der korrekte Status EMPTY. Wer nur Fehler zählt, meldet fälschlich PASS.">
      <figcaption>Beide Implementierungen lassen sich gleich aufrufen. Nur eine hält die Zusage ein, den tatsächlichen Status wiederzugeben.</figcaption>
    </figure>
    <p>${cite("liskov-wing", "Barbara Liskov und Jeannette Wing")} beschreiben Subtypen über das Verhalten, auf das sich ein Aufrufer verlassen darf. Für unseren Bericht gehört der leere Lauf zum Vertrag. Ein Test mit ausschließlich bestandenen und fehlgeschlagenen Tests würde den Unterschied übersehen.</p>

    <h3 class="principle"><span>I</span> Interface Segregation</h3>
    <p>Die Auswertung benötigt genau eine Fähigkeit. Sie möchte aus einem Ergebnis eine Darstellung erzeugen. Würde die Schnittstelle außerdem <code>save()</code> und <code>upload()</code> verlangen, müsste selbst eine reine Textausgabe diese Methoden anbieten. Für das Speichern kann ein anderer Aufrufer eine eigene Schnittstelle bekommen.</p>

    <h3 class="principle"><span>D</span> Dependency Inversion</h3>
    <p>Wer legt fest, was eine Ausgabe können muss? In der objektorientierten Variante definiert der Kern den Vertrag <code>Renderer</code>. Die konkreten Formate richten sich danach. Der Kern kann den Bericht erzeugen, ohne eine JSON-Bibliothek zu importieren.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/solid-deps.svg" width="576" height="361"
        alt="ReportService benutzt den Vertrag Renderer im Kern. Text, JSON und Markdown erfüllen diesen Vertrag.">
      <figcaption>Die Pfeile zeigen, wer sich nach welchem Vertrag richtet. Zur Laufzeit ruft der Dienst die ausgewählte Ausgabe auf.</figcaption>
    </figure>
    <p>Im kürzeren Python-Beispiel genügt die übergebene Funktion <code>render</code>. Entscheidend ist, dass die Auswertung vorgibt, welche Information sie bereitstellt und welches Ergebnis sie erwartet.</p>

    <h2>KISS und YAGNI – Wie viel davon brauche ich heute?</h2>
    <p><strong>KISS</strong> (<em>Keep It Simple, Stupid</em>) fragt, wie einfach die Lösung für die heutige Aufgabe sein kann. ${cite("rehn-kiss", "Christian Rehn")} diskutiert das Prinzip in seiner Arbeit über objektorientierten Entwurf. Eine praktische Probe aus ${cite("google-review", "Googles Leitfaden für Code-Reviews")} ist, ob der nächste Entwickler die Lösung leicht verstehen und ändern kann. Bei einer einzigen Textausgabe würde ich mit einer Funktion anfangen.</p>
    <p><strong>YAGNI</strong> (<em>You Aren’t Gonna Need It</em>) betrifft den Zeitpunkt. Soll ich heute schon eine Registrierung für künftige Formate bauen? ${cite("fowler-yagni", "Martin Fowler")} trennt diese Investition von der Arbeit, die den vorhandenen Code leichter änderbar macht. Einen schwer lesbaren Ausdruck kann ich heute vereinfachen. Die Registrierung kann warten, bis jemand ein weiteres Format braucht.</p>
    <p>Wie leicht Code zu verstehen ist, lässt sich an der Zeilenzahl allein kaum ablesen. ${cite("cabral-solid", "Cabral und Kollegen")} verglichen in drei Versuchen mit insgesamt 100 Teilnehmenden zwei Fassungen von Machine-Learning-Code. Insgesamt schnitt die nach SOLID überarbeitete Fassung beim Verständnis besser ab. Daraus lässt sich für unseren kleinen Bericht weder die beste Aufteilung noch die Wirkung eines einzelnen Prinzips ableiten.</p>
    <p class="aside"><strong>Meine Prüffrage im Code-Review</strong><br>Welche konkrete Änderung wird durch diese Abstraktion einfacher? Kann ich an einem Beispiel zeigen, welches Verhalten dabei gleich bleiben muss?</p>

    <h2>Testbericht-Experiment</h2>
    <p>Ich habe drei Entwürfe über fünf Versionen weiterentwickelt. Einer war von Anfang an erweiterbar. Ein zweiter bekam diese Möglichkeit erst mit JSON. Der dritte blieb bis zum Schluss eine einzige Funktion.</p>
    <a class="kwic-source soc-report" href="${testReportRoute}">${stamp(2)} Zum Versuchsbericht →</a>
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
      <p class="lede">Für Markdown habe ich in einem Entwurf keine bestehende Funktion ändern müssen. In einem anderen habe ich zwei Zeilen in eine vorhandene Funktion geschrieben. Welcher Entwurf war leichter zu erweitern?</p>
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

      <h2>Wann darf ein grüner Lauf nicht veröffentlicht werden?</h2>
      <p>Ab R3 verlangt die Freigabe mindestens zehn ausgeführte Tests und keinen Fehlschlag. Ich probiere zwei fehlerhafte Vereinfachungen aus. Die erste gibt jeden grünen Lauf frei. Die zweite meldet einen nicht leeren, gesperrten Lauf als fehlgeschlagen.</p>
      <figure>
        <img class="article-sketch" src="site/solid-decisions.png" width="1080" height="918"
          alt="91 Kombinationen ohne Fehlschlag. 13 leere Läufe, 72 bestandene Läufe ohne Freigabe und 6 mit Freigabe.">
        <figcaption>Jedes Feld steht für eine Kombination aus bestandenen und übersprungenen Tests, insgesamt höchstens zwölf. Fehlschläge sind hier ausgeblendet. Sie sperren die Freigabe immer.</figcaption>
      </figure>
      <p>Die 72 gelben Felder sind die Gegenbeispiele für beide Vereinfachungen. Bei neun bestandenen Tests helfen auch drei übersprungene nicht. Die erste Variante würde zu früh veröffentlichen, die andere einen Fehler melden. Beides lässt sich vermeiden, indem die Freigabe den Teststatus verwendet und ihre eigene Mindestzahl prüft.</p>
      <p>Die Grafik zeigt 91 Kombinationen ohne Fehlschlag. Zähle ich auch Läufe mit fehlgeschlagenen Tests dazu, ergeben sich 455 Kombinationen. Jede zählt einmal, unabhängig davon, wie oft sie in einem echten Projekt vorkommen würde.</p>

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
