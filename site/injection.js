const photoRoute = "#/software-architecture/1/6/fotoimport";
const photoRepo = "https://github.com/werzingerma/dependency-injection-experiment";

function dependencyInjection() {
  return `
    <p class="lede">Ich importiere drei Fotos in ein leeres Album. Nur eins kommt an. Die beiden anderen habe ich gestern schon in ein anderes Album importiert. Woher weiß der neue Import davon?</p>
    <p>Taucht eine Foto-ID im selben Auftrag mehrfach auf, will ich nur das erste Vorkommen behalten. Jeder neue Auftrag soll mit einem leeren Speicher beginnen.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/di-missing.svg" width="576" height="314"
        alt="A übernimmt aus 1, 2, 1 die Fotos 1 und 2. B übernimmt aus 1, 3, 2 nur die 3, weil der Speicher die anderen IDs noch von A kennt.">
      <figcaption>Beide Importe fragen denselben Speicher, ob er die ID schon kennt. Für Auftrag B gibt er zwei richtige Antworten auf die falsche Frage.</figcaption>
    </figure>

    <h2>Wer besorgt den Speicher?</h2>
    <p>Ein Importer braucht etwas, das sich die bisherigen IDs merkt. Das ist seine <strong>Abhängigkeit</strong>. Er kann selbst ein Objekt dafür anlegen, es in einem Verzeichnis suchen oder es vom Aufrufer bekommen. Der dritte Weg heißt <strong>Dependency Injection</strong>, kurz DI.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/di-wiring.svg" width="576" height="465"
        alt="Oben erzeugt der Importer Memory selbst. In der Mitte fragt er eine Registry nach seen. Unten übergibt der Aufrufer den Speicher an den Importer.">
      <figcaption>In allen drei Varianten kann dieselbe Klasse <code>Memory</code> zum Einsatz kommen. Die Auswahl der konkreten Instanz findet an unterschiedlichen Stellen statt.</figcaption>
    </figure>
    <p>${cite("di-fowler", "Martin Fowler")} trennt die Konfiguration eines Dienstes von seiner Verwendung. Die Kontrolle darüber, welches Objekt zum Einsatz kommt, wandert aus dem Importer heraus. Das ist ein Beispiel für das allgemeinere Prinzip <em>Inversion of Control</em>.</p>
    <div class="codebox">
      <div>Python · Der Speicher ist ein Pflichtargument</div>
      <pre><code><b>class</b> <i>Importer</i>:
    <b>def</b> __init__(self, seen: Seen):
        self.seen = seen

    <b>def</b> accept(self, nr):
        <b>return</b> self.seen.first(nr)

job = Importer(Memory())
job.accept(1)    <i># True</i>
job.accept(1)    <i># False</i></code></pre>
    </div>
    <p><code>Seen</code> ist ein Python-Protokoll mit einer Methode. <code>first</code> merkt sich die ID und liefert genau beim ersten Mal <code>True</code>. Der Importer muss dafür weder ein Set verwalten noch SQL schreiben. Im Beispiel ist er absichtlich klein. Für ein Skript, das bloß doppelte IDs aus einer Liste entfernt, würde mir ein lokales Set genügen.</p>

    <h2>Was sehe ich am Konstruktor?</h2>
    <p>Ohne Speicher kann der Importer keine einzige Entscheidung treffen. Daher gebe ich ihn beim Erzeugen mit. Auch das ${cite("di-spring", "Spring-Team")} empfiehlt Konstruktoren für notwendige Abhängigkeiten. Ein Setter eignet sich eher für eine optionale Ergänzung, etwa eine Fortschrittsanzeige, wenn der Import auch ohne sie funktioniert.</p>
    <p>Beim <strong>Service Locator</strong> übergebe ich stattdessen ein Verzeichnis. Erst beim ersten Foto sucht der Importer darin nach <code>services["seen"]</code>. Das Verzeichnis selbst wurde injiziert. Dass es einen Eintrag namens <code>seen</code> enthalten muss, erfahre ich erst im Methodenrumpf.</p>
    <p>Fowler hält beide Wege je nach Einsatz für brauchbar. ${cite("di-locator", "Mark Seemann")} wertet die versteckten Voraussetzungen als Anti-Pattern. Den Unterschied kann ich direkt ausprobieren. <code>Lookup({})</code> lässt sich anlegen und scheitert beim ersten Zugriff. Bereits <code>Importer()</code> meldet das fehlende Argument. Übergebe ich ausdrücklich <code>None</code>, fällt der Fehler auch hier erst beim Aufruf von <code>first</code> auf. Python prüft die Typangabe zur Laufzeit nicht automatisch.</p>
    <p>${cite("di-study", "Laigner und Kollegen")} untersuchten einen verwandten Fall in Java. In allen vier untersuchten Open-Source-Projekten meldete ihr Analysewerkzeug direkte Aufrufe des DI-Containers. Die Fundstellen zeigen, wo man im Review nachsehen kann. Ob ein Aufruf dort schadet, hängt unter anderem davon ab, ob er im Anwendungskern oder beim Start steht.</p>

    <h2>Wo setze ich die Objekte zusammen?</h2>
    <p>Den Ort dafür nennt Seemann ${cite("di-root", "Composition Root")}. Er liegt möglichst nah am Einstieg der Anwendung. Dort kann ich festlegen, wie jeder neue Import seinen Speicher bekommt. Eine kleine Funktion reicht dafür aus.</p>
    <div class="codebox">
      <div>Python · Der Start jedes Auftrags erzeugt einen neuen Speicher</div>
      <pre><code><b>def</b> <i>start_import</i>():
    <b>return</b> Importer(Memory())

a = start_import()
b = start_import()</code></pre>
    </div>
    <p>Ein DI-Container kann diesen Zusammenbau automatisieren. Wie das mit und ohne Container funktioniert, beschreiben ${cite("di-book", "Steven van Deursen und Mark Seemann")} in ihrem Buch. Für zwei Objekte bleibt die Funktion übersichtlicher.</p>
    <p>Und wo ist der Unterschied zum <strong>Dependency Inversion Principle</strong> aus ${cite("solid-martin", "SOLID")}? DI beschreibt, wie der Speicher zum Importer kommt. Dependency Inversion fragt, wer den Vertrag vorgibt. Ich könnte eine konkrete SQLite-Verbindung injizieren und alle SQL-Befehle im Importer schreiben. Dann hätte ich DI, aber meine Importregel wäre an Datenbankdetails gebunden. Mit <code>Seen</code> gibt der Importer vor, was der Speicher können muss.</p>

    <h2>Wie lange darf sich ein Import erinnern?</h2>
    <figure>
      <img class="article-sketch" src="site/sketches/di-scope.svg" width="576" height="497"
        alt="Zwei Importer teilen sich oben ein Memory-Objekt. Unten hat jeder Importer ein eigenes. Beide Varianten verwenden Konstruktorinjektion.">
      <figcaption>Auch <code>Importer(store)</code> zweimal aufzurufen erzeugt zwei Importer. Wenn beide Aufrufe denselben Speicher bekommen, bleibt der Fehler bestehen.</figcaption>
    </figure>
    <p>Die ${cite("di-net", ".NET-Dokumentation")} unterscheidet drei Lebensdauern. <strong>Transient</strong> erzeugt beim Anfordern aus dem Container eine neue Instanz. <strong>Scoped</strong> verwendet dieselbe Instanz innerhalb eines festgelegten Bereichs. <strong>Singleton</strong> teilt eine Instanz über den Container hinweg.</p>
    <p>Für meine IDs ist ein Auftrag die passende Grenze. Ich könnte dafür einen Scope pro Auftrag öffnen. Auch ein einmal beim Start des Auftrags angeforderter transienter Speicher funktioniert. Er bleibt derselbe, solange der Importer ihn festhält.</p>
    <p>Genau das kann schiefgehen. Hält ein langlebiger Dienst den Speicher des ersten Auftrags für alle weiteren fest, lebt er länger als vorgesehen. Seemann nennt das ${cite("di-captive", "Captive Dependency")}.</p>
    <p class="aside"><strong>Meine Prüffrage im Code-Review</strong><br>Welche beiden Aufrufe müssen dieselbe Instanz sehen, und welche dürfen auf keinen Fall denselben Zustand teilen?</p>

    <h2>Fotoimport-Experiment</h2>
    <p>Was passiert, wenn ich den gemeinsamen Speicher zu Beginn jedes Auftrags einfach leere? Bei zwei aufeinanderfolgenden Importen funktioniert das. Sechs abwechselnd verarbeitete Fotos zeigen, wie der vermeintliche Fix gleich zwei Fehler verursacht.</p>
    <a class="kwic-source soc-report" href="${photoRoute}">${stamp(2)} Zum Versuchsbericht →</a>
    <h2>Grundlagen</h2>
    ${reference(0, "di-book")}
    ${reference(0, "di-fowler")}
    ${reference(0, "solid-martin")}
    <h2>Praxis und Dokumentation</h2>
    ${reference(0, "di-root")}
    ${reference(0, "di-locator")}
    ${reference(0, "di-captive")}
    ${reference(0, "di-spring")}
    ${reference(0, "di-net")}
    <h2>Forschung</h2>
    ${reference(0, "di-study")}
  `;
}

function photoReport(d) {
  const theory = route(0, 0, 5);
  const variants = [
    ["Direkt im Importer", "direct", "0"],
    ["Verzeichnis pro Auftrag", "lookup", "0"],
    ["Injektion pro Auftrag", "job", "0"],
    ["Neustart pro Foto", "photo", "13.860"],
    ["Injektion mit gemeinsamem Speicher", "shared", "13.740"],
    ["Zwei Verzeichnisse, ein Speicher", "lookup-shared", "13.740"],
    ["Gemeinsamen Speicher leeren", "reset", "9.336"],
    ["SQLite pro Auftrag", "sqlite", "0"],
  ];
  const rows = variants.map(([name, mode, count]) =>
    `<tr><th scope="row">${name}<small>${mode}</small></th><td${count === "0" ? ' class="correct"' : ""}>${count}</td></tr>`
  ).join("");
  return topNav(d, true) + banner("Software Design", { tag: "h2" }) + `
    <article class="text photo-report">
      <div class="crumb"><a href="${theory}">← Dependency Injection</a></div>
      <h1>Fotoimport-Experiment</h1>
      <p class="lede">Zwei Aufträge, sechs Fotos. Der Importer übernimmt wie erwartet vier Fotos. Trotzdem ist eins doppelt und ein anderes fehlt. Wie kann ein Test das übersehen?</p>
      <a class="kwic-source" href="${photoRepo}" target="_blank" rel="noopener">Code und Messdaten auf GitHub ↗</a>

      <h2>Ein Fehler in sechs Schritten</h2>
      <p>Auftrag A bekommt die IDs <strong>1, 2, 1</strong> und soll 1 und 2 behalten. Auftrag B bekommt <strong>3, 3, 2</strong> und soll 3 und 2 behalten. Die 2 gehört in beide Ergebnisse. Ich arbeite nur mit IDs, die Fotos selbst brauche ich dafür nie.</p>
      <p>Meine erste Reparatur für den gemeinsamen Speicher ist eine Zeile Code. Zu Beginn eines Auftrags lösche ich alle gemerkten IDs. Das funktioniert, solange A fertig ist, bevor B beginnt. Jetzt lasse ich A und B nach jedem Foto wechseln.</p>
      <figure>
        <img class="article-sketch" src="site/sketches/di-reset.svg" width="576" height="455"
          alt="B löscht beim Start die von A gemerkte 1. A akzeptiert die 1 später erneut. B verwirft die eigene 2, weil A sie schon eingetragen hat.">
        <figcaption>Die mittlere Spalte zeigt den Speicher nach jedem Schritt. In Zeile zwei verschwindet die 1. In Zeile drei landet die 2 von A im Speicher von B.</figcaption>
      </figure>
      <p>A behält alle drei Fotos, B nur die 3. Wer bloß die Gesamtzahl prüft, sieht vier Fotos und gibt den Import frei. Ich vergleiche deshalb für jeden Auftrag die vollständige Folge der übernommenen IDs.</p>
      <div class="codebox">
        <div>Terminal · Im geklonten Repo mit Python 3.13 und uv</div>
        <pre><code>uv run python -m photos reset --a 121 --b 332 --order ABABAB</code></pre>
      </div>
      <div class="codebox">
        <div>Die letzten beiden Ausgabezeilen · A und B</div>
        <pre><code>expected 12 32
accepted <u>121</u> <u>3</u></code></pre>
      </div>
      <p>Mit <code>--order AAABBB</code> laufen die Aufträge nacheinander. Ersetze ich im ursprünglichen Befehl <code>reset</code> durch <code>job</code>, kommt auch beim Wechsel nach jedem Foto das richtige Ergebnis heraus.</p>

      <h2>Welchen Unterschied macht die Übergabe?</h2>
      <p>Für drei Positionen mit jeweils drei möglichen IDs gibt es 27 Folgen pro Auftrag. Ich kombiniere alle 729 Paare mit den 20 Möglichkeiten, drei A-Schritte und drei B-Schritte anzuordnen. Die Reihenfolge innerhalb jedes Auftrags bleibt erhalten. Das ergibt <strong>14.580 Fälle pro Variante</strong>.</p>
      <p>Meine Referenz schaut für jedes Foto nur auf die früheren IDs desselben Auftrags. Sie verwendet keinen der getesteten Speicher. Ein Fall zählt einmal als falsch, sobald das Ergebnis von A oder B abweicht.</p>
      <table class="kwic-matrix photo-matrix">
        <caption>Falsche Ergebnisse je 14.580 Fälle · Unter jeder Variante steht ihr Name für die Kommandozeile.</caption>
        <thead><tr><th scope="col">Variante</th><th scope="col">Fehler</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>Die ersten drei Varianten sind gleichauf. Mit einem eigenen Speicher pro Auftrag ist es für das Ergebnis egal, ob der Importer ihn anlegt, nachschlägt oder übergeben bekommt. In den beiden Varianten mit gemeinsamem Speicher fehlen Fotos immer dann, wenn die Aufträge mindestens eine ID gemeinsam haben.</p>
      <p>Den umgekehrten Fehler mache ich bei <code>photo</code>. Ich erzeuge für jedes Foto einen neuen Importer samt Speicher. Damit ist jedes Foto das erste. Nur wenn beide Aufträge jeweils drei verschiedene IDs haben, fällt das nicht auf.</p>

      <h2>Wie gut funktioniert das Leeren?</h2>
      <figure>
        <img src="site/di-reset.png" width="1080" height="900"
          alt="Beim Leeren des gemeinsamen Speichers scheitert AAABBB nie. ABABAB scheitert bei 588 von 729 Paaren, ABAABB bei 600. Alle neun dargestellten überlappenden Abläufe haben Fehler.">
        <figcaption>Jeder Buchstabe steht für ein Foto des jeweiligen Auftrags. Beim Vertauschen von A und B bleiben die Fehlerzahlen gleich. Daher genügen zehn der zwanzig Abläufe.</figcaption>
      </figure>
      <p>In 8.184 Fällen fehlt mindestens ein erstes Vorkommen. In 3.480 Fällen rutscht mindestens eine Wiederholung durch. <strong>2.328 Fälle enthalten beide Fehler</strong>, so wie das Beispiel am Anfang. Zusammen sind das 9.336 fehlerhafte Fälle.</p>
      <p>Die Schritte laufen alle auf einem Thread. Der Versuch zeigt, wie sich zwei überlappende Aufträge gegenseitig beeinflussen können. Ob der Code bei parallelen Zugriffen threadsicher wäre, bleibt offen.</p>

      <h2>Kann ich den Speicher austauschen?</h2>
      <p>Im letzten Durchlauf verwende ich pro Auftrag eine eigene SQLite-Datenbank im Arbeitsspeicher. Die Foto-ID ist der Primärschlüssel. Ein Einfügeversuch liefert mir die Information, ob eine neue Zeile entstanden ist.</p>
      <div class="codebox">
        <div>Python · Zwei getrennte Datenbanken</div>
        <pre><code><b>with</b> (
    database() <b>as</b> a,
    database() <b>as</b> b,
):
    job_a = Importer(a)
    job_b = Importer(b)</code></pre>
      </div>
      <p>Der Importer bleibt unverändert. Alle Fälle bestehen. Zusätzlich prüfe ich, dass die Verbindung nach dem Verlassen des Blocks geschlossen ist, auch wenn der Import mit einer Ausnahme endet.</p>
      <p>Für die kleine Aufgabe würde ich beim Set bleiben. Sobald ich zwischen Speicherarten wechseln muss, zahlt sich der Konstruktorparameter aus. Auch eine gemeinsame Datenbank wäre denkbar, wenn der Schlüssel die Auftrags-ID enthält. Diese Variante habe ich nicht getestet.</p>

      <h2>Code und Daten</h2>
      ${link("Versuch wiederholen", photoRepo + "#reproduce-the-failure", "Installation, Beispielaufrufe und vollständiger Prüflauf")}
      ${link("Versuchsplan", photoRepo + "/blob/protocol-v1/docs/protocol.md", "Vorab festgelegte Erwartungen und Grenzen")}
      ${link("Wechsel zu SQLite", photoRepo + "/compare/memory-v1...sqlite-v1", "Änderungen an Speicher, Aufbau und Tests")}
      ${link("Messdaten je Ablauf", photoRepo + "/blob/main/results/schedules.csv", "Alle acht Varianten und zwanzig Reihenfolgen")}
      <nav class="endlinks"><a href="${theory}">← Dependency Injection</a><a href="${route(0)}">Software Architecture →</a></nav>
    </article>`;
}
