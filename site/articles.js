const intros = [
  [
    "Teile eine Anwendung so auf, dass jede Komponente eine klar umrissene Aufgabe übernimmt. Wenn sich das Speicherformat ändert, sollte die Oberfläche davon möglichst wenig mitbekommen.",
    "Eine Notiz als Markdown speichern",
    "Der Editor liefert den Inhalt. Ein Exportmodul formatiert ihn, ein Speicheradapter schreibt die Datei. Für einen zweiten Export als HTML ändert sich nur die Formatierung.",
    ["Editor", "Export", "Datei"],
  ],
  [
    "Vertraulichkeit schützt Daten vor ungewolltem Zugriff. Integrität schützt vor ungewollten Änderungen. Verfügbarkeit bedeutet, dass ein Dienst bei Bedarf erreichbar ist.",
    "Eine private Notiz",
    "Nur berechtigte Personen können die Notiz lesen und ändern. Nach einer Störung lässt sie sich aus einer geprüften Sicherung wiederherstellen.",
  ],
  [
    "Linux organisiert laufende Programme als Prozesse. Ein Prozess hat unter anderem eine Kennung, offene Dateien und eigene Zugriffsrechte.",
    "Ein Dienst reagiert nicht",
    "Läuft der Prozess noch? Schreibt er Protokolle? Erreicht eine Anfrage den richtigen Port? Mit jeder Beobachtung lässt sich die Ursache weiter eingrenzen.",
  ],
  [
    "Eine Datenstruktur bestimmt, wie du Daten ablegst. Der Algorithmus beschreibt die Schritte, mit denen du sie verarbeitest. Zusammen beeinflussen sie Laufzeit und Speicherverbrauch.",
    "Einen Namen nachschlagen",
    "Eine Liste lässt sich von vorne durchsuchen. Ein Index braucht zusätzlichen Speicher und kann wiederholte Suchanfragen deutlich beschleunigen.",
  ],
  [
    "Beim maschinellen Lernen wird ein Modell anhand von Beispielen angepasst. An getrennten Testdaten prüfst du, wie gut es auf neue Fälle reagiert.",
    "Notizen automatisch sortieren",
    "Ein Modell ordnet Texte bekannten Kategorien zu. Mit bisher ungesehenen Notizen prüfst du, bei welchen Formulierungen es Fehler macht.",
  ],
  [
    "Ein Unit-Test prüft eine kleine Einheit unter kontrollierten Bedingungen. Er sollte klar zeigen, welche Eingabe welches Ergebnis liefern soll.",
    "Ein Titel für eine Notiz",
    "Teste einen normalen Titel, eine leere Eingabe und einen Titel, der nur aus Leerzeichen besteht. Lege vorher fest, welche Fälle gültig sind.",
  ],
  [
    "Die Anforderungsanalyse klärt, wer eine Funktion braucht, welches Problem sie löst und woran man erkennt, dass sie funktioniert.",
    "Notizen unterwegs lesen",
    "Ist eine langsame Verbindung das Problem oder fehlt das Netz ganz? Erst die Antwort zeigt, ob ein schnellerer Abruf genügt oder eine Offline-Kopie nötig ist.",
  ],
  [
    "Wähle einen konkreten Vorgang und folge ihm vom Einstieg bis zum Ergebnis. Notiere, welche Funktionen Daten verändern und welche sie nur weitergeben.",
    "Vom Suchfeld zur Trefferliste",
    "Verfolge eine einzelne Eingabe. Wo wird der Text bereinigt, wo werden Treffer bewertet und wo entsteht die sichtbare Reihenfolge?",
    ["Eingabe", "Suche", "Treffer"],
  ],
];

// Keys match the permanent links in the table of contents.
const articles = {
  "#/software-architecture/1/1": separation,
  "#/software-architecture/1/2": abstraction,
  "#/software-architecture/1/3": coupling,
  "#/software-architecture/1/4": principles,
  "#/software-architecture/1/5": designPatterns,
  "#/software-architecture/1/6": dependencyInjection,
  "#/security-engineering/1/1": () => introduction(1, 3),
  "#/site-reliability/1/1": () => introduction(2, 2),
  "#/performance/1/1": () => introduction(3, 5),
  "#/ai-engineering/1/1": () => introduction(4, 3),
  "#/ai-engineering/3/5": hybrid,
  "#/testing/1/1": () => introduction(5, 0),
  "#/requirements/1/1": () => introduction(6, 0),
  "#/debugging/1/1": () => introduction(7, 0),
};

function introduction(index, source) {
  const [lead, title, example] = intros[index];
  const b = data[index].books[source];
  return (
    '<p class="lede">' +
    lead +
    "</p><h2>" +
    title +
    "</h2><p>" +
    example +
    "</p><h2>Zum Weiterlesen</h2>" +
    link(b.name, b.url, b.tag)
  );
}

function reference(index, id) {
  const item = data[index].books.find((entry) => entry.id === id);
  return link(item.name, item.url, item.tag);
}

function cite(id, label) {
  const source = data[0].books.find((item) => item.id === id);
  return `<a href="${source.url}" target="_blank" rel="noopener">${label}</a>`;
}

function separation() {
  const cohort = (label, solved) => `
    <div class="soc-cohort">
      <div>${label} <strong>${solved} von 20</strong></div>
      <div class="soc-dots" aria-hidden="true">${"<i></i>".repeat(solved)}${"<span></span>".repeat(20 - solved)}</div>
    </div>`;

  return `
    <p class="lede">Du änderst das Speicherformat eines Stichwortverzeichnisses. Warum musst du plötzlich auch die Sortierung und die Druckausgabe anpassen?</p>
    <p><strong>Separation of Concerns</strong> heißt, unterschiedliche Fragen möglichst unabhängig voneinander zu bearbeiten. Hier geht es darum, wie wir einen Eintrag speichern, wie wir ihn finden und wie wir ihn anzeigen.</p>

    <h2>Ein Titel unter drei Stichwörtern</h2>
    <p>David Parnas nutzt in seinem ${cite("parnas", "Paper von 1972")} einen KWIC-Index (<em>Key Word in Context</em>). Damit du einen Titel unter jedem seiner Wörter findest, wandert das erste Wort jeweils ans Ende.</p>
    <figure class="soc-rotation">
      <img class="soc-flow" src="site/sketches/soc-rotations.svg" width="585" height="407"
        alt="sauberen code schreiben → code schreiben sauberen → schreiben sauberen code">
      <figcaption>Jede Zeile beginnt mit einem anderen Wort. Erst danach wird alphabetisch sortiert. Der Eintrag unter „code“ rückt dann ganz nach oben.</figcaption>
    </figure>

    <h2>Drei Fragen an dasselbe Programm</h2>
    <p>In ${cite("dijkstra", "On the role of scientific thought")} beschreibt Edsger Dijkstra, wie wir einen Aspekt gründlich untersuchen und die anderen im Blick behalten. Probieren wir das am Index aus.</p>
    <dl class="soc-lenses">
      <dt><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 7h2v2h2v2h1V9h2V7h2V5h2V3h2v4h-2v2h-2v2H9v2H5v-2H3V9H2z"/></svg>Korrektheit</dt>
      <dd><p>Ist „code sauberen schreiben“ gültig? Alle Wörter sind da. Die Reihenfolge ist trotzdem falsch, denn auf „code“ muss „schreiben“ folgen.</p></dd>
      <dt><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M7 1h6v2h-2v2H9v2h5v2h-2v2h-2v2H8v2H5v-3h1V9H2V7h2V5h1V3h2z"/></svg>Effizienz</dt>
      <dd><p>Müssen wir alle drei Texte speichern? Wir könnten den Titel einmal ablegen und uns für jede Variante nur das Startwort merken.</p></dd>
      <dt><svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="M1 2h2v12H1zM4 3h6v1h4v7h-4v-1H4zM4 14v1H0v-1z"/></svg>Nutzen</dt>
      <dd><p>Hilft der Eintrag „der lange weg“ unter „der“ bei der Suche? In einem großen Katalog stehen dort vielleicht Tausende von Titeln.</p></dd>
    </dl>
    <p>Fehlt „der“ entgegen der vereinbarten Regel, suchen wir einen Fehler im Code. Stört der korrekte Eintrag die Leser, sollten wir die Regel überdenken.</p>

    <h2>Wer muss das Speicherformat kennen?</h2>
    <p>Parnas vergleicht zwei Entwürfe für dasselbe Verzeichnis. Stell dir vor, du möchtest jedes Stichwort künftig als fertigen Text speichern. Entscheidend ist, wer bisher die Speicheradressen ausliest.</p>
    <figure class="soc-designs">
      <div class="sketch-pair">
        <img src="site/sketches/soc-shared.svg" width="476" height="369"
          alt="Geteiltes Speicherformat. Sortierung und Ausgabe lesen beide die Zeilennummer und die Startadresse.">
        <img src="site/sketches/soc-hidden.svg" width="476" height="370"
          alt="Information Hiding. Sortierung und Ausgabe fragen Zeichen ab. Zeilennummer und Startadresse bleiben im liefernden Modul.">
      </div>
      <figcaption>Im ersten Entwurf kennen drei Module das Speicherformat. Im zweiten kennt es nur das Modul, das die Zeichen liefert.</figcaption>
    </figure>
    <p><strong>Im ersten Entwurf</strong> folgt die Aufteilung dem Ablauf. Ein Modul liest Zeilen ein, eines erzeugt Verschiebungen, eines sortiert und eines druckt. Ein weiteres steuert den Ablauf. Für jede Verschiebung speichert das Programm die Zeilennummer und eine Startadresse. Sortierung und Druck müssen beide aus diesem Paar den Text rekonstruieren.</p>
    <p><strong>Im zweiten Entwurf</strong> können die beiden Module ein Zeichen an einer bestimmten Position anfordern. Ob es aus einer fertigen Variante stammt oder aus dem Original berechnet wird, bleibt hinter der Abfrage verborgen.</p>
    <p class="aside"><strong>Information Hiding</strong><br>Parnas empfiehlt, zuerst schwierige oder veränderliche Entscheidungen zu suchen. Welche davon kann ein Modul für alle anderen übernehmen?</p>

    <h2>Wie viel muss die Sortierung wissen?</h2>
    <p>John Ousterhout nennt ein Modul <em>tief</em>, wenn es mit einer leicht verständlichen Schnittstelle viel Arbeit übernimmt. Zum Vertrag gehören auch Regeln, die in keiner Methodensignatur stehen. Darf ich Daten zweimal lesen? In welcher Reihenfolge kommen die Einträge?</p>
    <p>In ${cite("ousterhout", "A Philosophy of Software Design")} und seiner ${cite("ousterhout-modules", "Stanford-Vorlesung")} beschreibt er, wie internes Wissen in andere Module gelangt (<em>Information Leakage</em>). Eine Ursache ist die Aufteilung nach der zeitlichen Abfolge (<em>Temporal Decomposition</em>). Genau das passiert im ersten Entwurf. Sortieren und Drucken sind getrennte Schritte, teilen aber das Wissen über die Adresstabelle.</p>
    <p>Im folgenden Python-Beispiel genügt der Sortierung eine Folge ganzer Texte. Das vereinfacht Parnas’ zeichenweisen Zugriff.</p>
    <div class="codebox"><div>Python · Einträge erzeugen und sortieren</div><pre><code><b>def</b> <i>shifts</i>(line):
    words = line.split()
    <b>for</b> i <b>in</b> range(len(words)):
        rotated = words[i:] + words[:i]
        <b>yield</b> <u>" "</u>.join(rotated)


<b>def</b> <i>kwic</i>(lines):
    <b>return</b> sorted(
        entry
        <b>for</b> line <b>in</b> lines
        <b>for</b> entry <b>in</b> shifts(line)
    )</code></pre></div>
    <p>In <code>shifts</code> setzt sich jede Variante aus dem hinteren und dem vorderen Teil der Wortliste zusammen. <code>kwic</code> kennt weder die Wortpositionen noch die beiden Listenausschnitte. Wenn wir die Verschiebung anders berechnen, kann der Aufruf unverändert bleiben.</p>
    <p class="aside"><strong>Und der Speicherverbrauch?</strong><br>Das <code>yield</code> liefert die Varianten einzeln. Python sammelt sie für <code>sorted</code> aber wieder in einer Liste. Wer den Speicherbedarf des gesamten Verzeichnisses senken will, muss die Sortierung mit untersuchen. Die Modulgrenze erleichtert den Austausch einer Berechnung. Ob sie das Speicherproblem löst, ist eine eigene Messfrage.</p>

    <h2>Ein Test, der Spielraum lässt</h2>
    <p>Parnas entdeckt im zweiten Entwurf selbst eine unnötige Einschränkung. Sein Modul verspricht, die Verschiebungen zunächst in einer bestimmten Reihenfolge bereitzustellen. Damit schließt er eine Umsetzung aus, die sie bereits alphabetisch erzeugt. Wie leicht sich eine solche Vorgabe einschleicht, sieht man an den Tests.</p>
    <div class="codebox"><div>Python · Welche Reihenfolge gehört zum Vertrag?</div><pre><code>title = <u>"sauberen code schreiben"</u>
expected = [
    <u>"code schreiben sauberen"</u>,
    <u>"sauberen code schreiben"</u>,
    <u>"schreiben sauberen code"</u>,
]

<b>assert</b> sorted(shifts(title)) == expected
<b>assert</b> kwic([title]) == expected</code></pre></div>
    <dl class="soc-tests">
      <dt><code>shifts</code></dt><dd>Alle Varianten müssen in der richtigen Anzahl vorkommen. Vor dem Vergleich darf der Test sie sortieren.</dd>
      <dt><code>kwic</code></dt><dd>Die Ausgabe muss bereits sortiert sein. Würde der Test selbst sortieren, könnte er einen Fehler verdecken.</dd>
    </dl>

    <h2>Wann erschwert eine Trennung das Verständnis?</h2>
    <p>Lagern wir das Aufteilen und Zusammensetzen der Wörter in zwei weitere Funktionen aus, muss ein Leser womöglich zwischen drei Stellen wechseln, um die Verschiebung zu verstehen. Ousterhout spricht von einem <em>flachen Modul</em>, wenn das Erlernen der Schnittstelle fast so viel Aufwand macht wie die Arbeit, die sie abnimmt.</p>
    <p>Was bedeutet das für eine konkrete Änderung? ${cite("tempero-2023", "Tempero, Blincoe und Lottridge (2023)")} ließen 40 Studierende eine Änderung am Code vornehmen und stellten ihnen Fragen zum Code.</p>
    <figure class="soc-study">
      <div>
        <strong>Wer konnte den Code erfolgreich ändern?</strong>
        ${cohort("Stärker modularisiert", 9)}
        ${cohort("Weniger modularisiert", 3)}
      </div>
      <figcaption>Ein Feld steht für eine Person. Ausgefüllte Felder markieren Änderungen, die alle Tests bestanden.</figcaption>
    </figure>
    <p><strong>Haben die Studierenden den Code auch besser verstanden?</strong> Bei den Verständnisfragen schnitt die erste Gruppe im Mittel etwas schlechter ab. Der Unterschied war statistisch nicht eindeutig. Die beiden Entwürfe unterschieden sich unter anderem auch in ihrer Vererbungshierarchie.</p>
    <p>Eine ${cite("tempero-2024", "weitere Studie von 2024")} verglich eine einzelne Funktion mit mehreren Teilfunktionen. Bei der Verarbeitung von Wetterdaten schnitt die einzelne Funktion besser ab, bei der Datumsberechnung die aufgeteilte Variante.</p>
    <p>${cite("costa-2026", "Silva da Costa und Kollegen (2026)")} beobachteten die Blickbewegungen von 32 Java-Anfängern. Bei zwei Aufgaben halfen ausgelagerte Methoden. Bei einfachen Berechnungen wie der Fläche eines Quadrats kostete das Wechseln zwischen Aufruf und Methode Zeit.</p>
    <p>Beide Studien untersuchen Funktionen. Aus ihnen lässt sich keine ideale Klassengröße ableiten. Im Code-Review frage ich mich deshalb, ob ich jetzt ein Detail überspringen kann oder ihm in eine andere Datei folgen muss.</p>

    <h2>Die Gegenprobe für den eigenen Entwurf</h2>
    <p>${cite("sullivan-kwic", "Sullivan und Kollegen")} verglichen die beiden KWIC-Entwürfe 2001 mit einem ökonomischen Modell. Unter ihren Annahmen hatte der zweite Entwurf den höheren Wert. Welche Modulgrenze sich lohnt, hängt davon ab, welche Änderungen wir erwarten. Das Modell liefert keine gemessenen Entwicklungszeiten.</p>
    <p><strong>Was, wenn wir die Varianten erst beim Abruf berechnen?</strong> Die Grenze um die Erzeugung hilft. Sortierung und Druck brauchen weiterhin dieselben Texte. Den tatsächlichen Speicherbedarf müssen wir messen.</p>
    <p><strong>Was, wenn Titel unter „der“ verschwinden sollen?</strong> Dann filtern wir die fertigen Einträge nach ihrem ersten Wort. Würden wir „der“ schon beim Einlesen löschen, ginge ein Teil des Titels verloren.</p>
    <figure class="soc-filter">
      <div><del>der lange weg</del><span>entfällt</span></div>
      <div>lange weg <b>der</b><span>bleibt</span></div>
      <div>weg <b>der</b> lange<span>bleibt</span></div>
      <figcaption>Das Stoppwort bleibt im Kontext der anderen Stichwörter erhalten.</figcaption>
    </figure>
    <p class="aside"><strong>Meine Prüffrage</strong><br>Welche Entscheidung kann ich nach dieser Trennung ändern, ohne dass andere Teile des Programms wissen müssen, wie ich sie getroffen habe?</p>
    <h2>KWIC im Experiment</h2>
    <p>Ich habe drei Varianten in Python umgesetzt und an jeder sechs Änderungen ausprobiert. Beim Speicherformat und beim Stoppwortfilter haben sich unterschiedliche Modulgrenzen bewährt.</p>
    <a class="kwic-source soc-report" href="${kwicRoute}">${stamp(2)} Zum Versuchsbericht →</a>
    <h2>Grundlagen</h2>
    ${reference(0, "dijkstra")}
    ${reference(0, "parnas")}
    ${reference(0, "ousterhout")}
    ${reference(0, "ousterhout-modules")}
    <h2>Forschung</h2>
    ${reference(0, "sullivan-kwic")}
    ${reference(0, "tempero-2023")}
    ${reference(0, "tempero-2024")}
    ${reference(0, "costa-2026")}
  `;
}

function abstraction() {
  return `
    <p class="lede">Die Plätze 12A und 12B sind reserviert. Der Zugbegleiter druckt die Belegungsliste aus. Kurz darauf verkauft der Fahrkartenautomat Platz 12A ein zweites Mal. Im gesamten Druckmodul gibt es keinen einzigen Aufruf von <code>cancel()</code>. Wie konnte die Reservierung verschwinden?</p>

    <h2>Wenn Lesen den Zustand verändert</h2>
    <p>Die Ursache steckt im Zusammenspiel zweier kurzer Funktionen. Das Buchungssystem verwaltet die belegten Plätze in einem Python-Set. Für den Ausdruck stellt es diese Menge über eine Abfrage bereit.</p>
    <div class="codebox">
      <div>Python · Abfrage im Buchungssystem</div>
      <pre><code># In der Klasse Train
<b>def</b> <i>reserved_seats</i>(<i>self</i>):
    <b>return</b> <i>self</i>._reserved</code></pre>
    </div>
    <p>Das Druckmodul behandelt die zurückgegebene Menge wie einen Stapel offener Aufgaben. Es nimmt mit <code>pop()</code> jeweils einen Eintrag heraus und druckt ihn.</p>
    <div class="codebox">
      <div>Python · Die fehlerhafte Druckschleife</div>
      <pre><code><b>def</b> <i>print_manifest</i>(train):
    pending = train.reserved_seats()
    <b>while</b> pending:
        <i>print</i>(pending.pop())</code></pre>
    </div>
    <p>Der Ausdruck stimmt. Auf dem Papier stehen beide Plätze. Genau deshalb kann der Fehler in einem Test, der nur die gedruckten Sitznummern prüft, unentdeckt bleiben.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/ab-alias.svg" width="576" height="249"
        alt="Die Namen train._reserved und pending verweisen auf dieselbe Menge mit 12A und 12B." />
      <figcaption>Jeder Aufruf von <code>pop()</code> entfernt einen Eintrag aus der Menge, die auch der Automat für die nächste Buchung abfragt.</figcaption>
    </figure>
    <p>Zwei Namen verweisen auf dasselbe Objekt. Das heißt <strong>Aliasing</strong>. Hier hat die Abfrage dem Druckmodul damit auch die Möglichkeit gegeben, die Belegung zu ändern. Das MIT spricht von ${cite("mit-rep", "Representation Exposure")}. Der führende Unterstrich hilft wenig, denn der Druckcode hat ausschließlich die öffentliche Methode benutzt.</p>

    <h2>Was muss der Drucker wissen?</h2>
    <p>Für den Ausdruck genügt eine Momentaufnahme. Auf dem Blatt sollen alle Plätze stehen, die beim Abruf reserviert waren. Kommt kurz darauf eine Buchung für 12C hinzu, gehört sie auf den nächsten Ausdruck.</p>
    <p>Das ist die <strong>Abstraktion</strong>. Wir beschreiben, was „Belegung zum Zeitpunkt des Abrufs“ bedeutet. Ob der Zug die Daten intern als Liste, Menge oder Sitzplan mit Markierungen führt, darf für den Drucker offenbleiben. Diese Trennung zwischen beobachtbarem Verhalten und interner Darstellung ist der Kerngedanke der ${cite("liskov-zilles", "abstrakten Datentypen von Liskov und Zilles")}.</p>
    <p>Die <strong>Kapselung</strong> sorgt dafür, dass sich die Buchungsregeln über diese Abfrage nicht umgehen lassen. Für unsere Sitznummern aus unveränderlichen Strings genügt ein <code>frozenset</code>. Damit lässt sich die Menge durchlaufen. Der bisherige Aufruf von <code>pop()</code> würde sofort scheitern, also ändern wir auch die Schleife.</p>
    <div class="codebox">
      <div>Python · Momentaufnahme und Ausdruck</div>
      <pre><code># In der Klasse Train
<b>def</b> <i>reserved_seats</i>(<i>self</i>):
    <b>return</b> <i>frozenset</i>(<i>self</i>._reserved)

# Im Druckmodul
<b>def</b> <i>print_manifest</i>(train):
    <b>for</b> seat in <i>sorted</i>(train.reserved_seats()):
        <i>print</i>(seat)</code></pre>
    </div>
    <figure>
      <img class="article-sketch" src="site/sketches/ab-snapshot.svg" width="581" height="302"
        alt="Beim Abruf sind 12A und 12B reserviert. Die spätere Buchung von 12C verändert nur die aktuelle Belegung." />
      <figcaption>Eine schreibgeschützte Live-Ansicht würde 12C nachträglich zeigen. Eine Momentaufnahme behält den Stand vom Abruf.</figcaption>
    </figure>
    <p>Dasselbe Problem kann schon beim Erzeugen des Zuges auftreten. Speichert er die übergebene Sitzliste direkt, kann der Aufrufer sie später leeren. Joshua Bloch zeigt in ${cite("bloch-period", "Effective Java, Item 50")}, warum man veränderbare Daten an beiden Übergängen prüfen sollte. Für einen festen Sitzplan können wir mit <code>frozenset(seats)</code> eine eigene Momentaufnahme anlegen.</p>

    <h2>Wem gehört die Reihenfolge?</h2>
    <p>Im Druckmodul steht jetzt <code>sorted()</code>. Wäre es bequemer, wenn <code>reserved_seats()</code> die Plätze gleich sortiert liefern würde?</p>
    <p>Für den Ausdruck vielleicht. Der Automat möchte aber lediglich wissen, ob 12A belegt ist. Und für die Anzeige im Wagen kann die räumliche Anordnung wichtiger sein als die alphabetische Reihenfolge. Bereits bei 2A und 12A unterscheiden sich Textsortierung und natürliche Reihenfolge der Sitzreihen.</p>
    <p>Im ${cite("parnas", "KWIC-Beispiel von Parnas")} schränkt eine unnötig festgelegte Reihenfolge die möglichen Implementierungen ein. Für unseren Zug lassen wir die Reihenfolge der Abfrage offen. Der Drucker entscheidet, wie er die Plätze anordnet. Für den Automaten genügt eine gezielte Abfrage wie <code>is_reserved(&quot;12A&quot;)</code>.</p>
    <p>Braucht die gemeinsame Methode später Schalter wie <code>for_print</code> und <code>for_display</code>, lohnt sich ein Blick auf ${cite("metz-wrong", "Sandi Metz’ <em>The Wrong Abstraction</em>")}. In diesem Fall können wir die Darstellung beim jeweiligen Aufrufer lassen. Beide brauchen dieselben Daten, aber jeder ordnet sie anders an.</p>
    <table class="ab-concepts">
      <thead>
        <tr><th scope="col">Begriff</th>  <th scope="col">Frage beim Entwurf</th>  <th scope="col">Entscheidung im Beispiel</th></tr>
      </thead>
      <tbody>
        <tr><th scope="row">Abstraktion</th>  <td>Was erhält der Drucker?</td>  <td>Die Belegung zum Zeitpunkt des Abrufs.</td></tr>
        <tr><th scope="row">Kapselung</th>  <td>Wer darf die Belegung ändern?</td>  <td>Nur die dafür vorgesehenen Buchungsoperationen.</td></tr>
        <tr><th scope="row">Information Hiding</th>  <td>Was können wir später austauschen?</td>  <td>Die interne Speicherung der Reservierungen.</td></tr>
      </tbody>
    </table>

    <h2>Was darf sich bei einer Buchung ändern?</h2>
    <p>Unser Zug hat drei Plätze. 12B ist bereits belegt. Eine Person bucht 12A und erhält eine Bestätigung. Danach meldet das System einen freien Platz. Ist damit alles in Ordnung?</p>
    <p>Vielleicht hat der Automat versehentlich 12C statt 12A reserviert. Die Anzahl stimmt trotzdem. Selbst die Regel, dass alle reservierten Plätze existieren müssen, ist erfüllt.</p>
    <p>Bertrand Meyer erklärt in ${cite("meyer-oosc", "<em>Object-Oriented Software Construction</em>, Kapitel 11")}, wie sich solche Fehler beschreiben lassen. Eine <strong>Invariante</strong> beschreibt, welche Zustände zulässig sind. Eine <strong>Nachbedingung</strong> beschreibt, welchen Zustand eine konkrete Operation hinterlassen muss.</p>
    <p>Nehmen wir an, wir wechseln intern vom Set zu einer Liste. Dann müssen wir ausdrücklich dafür sorgen, dass jede Sitznummer höchstens einmal vorkommt. Beim Set ergab sich diese Eigenschaft bereits aus der Datenstruktur.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/ab-rep.svg" width="571" height="346"
        alt="Die Listen 12A, 12B und 12B, 12A stellen dieselbe Belegung dar. Die Liste mit zweimal 12A verletzt die gewählte Invariante." />
      <figcaption>Die Abstraktionsfunktion ordnet jeder gültigen Liste die Menge der belegten Plätze zu. Die Repräsentationsinvariante schließt hier doppelte und unbekannte Sitznummern aus.</figcaption>
    </figure>
    <p>Für <code>try_reserve()</code> legen wir fest, dass eine erfolgreiche Buchung genau den angeforderten Platz hinzufügt. Ist er bereits belegt, bleibt die gesamte Belegung unverändert. Der folgende Test prüft beides und zum Schluss den Ausdruck. Währenddessen bucht niemand sonst.</p>
    <div class="codebox">
      <div>Python · Verhalten prüfen</div>
      <pre><code>train = Train([<u>"12A"</u>, <u>"12B"</u>, <u>"12C"</u>])
first = train.try_reserve(<u>"12B"</u>)
<b>assert</b> first == Result.SUCCESS
before = <i>frozenset</i>(train.reserved_seats())

result = train.try_reserve(<u>"12A"</u>)
<b>assert</b> result == Result.SUCCESS
expected = before | {<u>"12A"</u>}
<b>assert</b> train.reserved_seats() == expected

again = train.try_reserve(<u>"12A"</u>)
<b>assert</b> again == Result.ALREADY_RESERVED
<b>assert</b> train.reserved_seats() == expected

print_manifest(train)
<b>assert</b> train.reserved_seats() == expected</code></pre>
    </div>
    <p>Der Test erkennt auch, wenn beim Buchen von 12A die Reservierung für 12B verschwindet. Er funktioniert mit beiden internen Darstellungen. Das ist eine praktische Probe für ${cite("mit-adt", "Repräsentationsunabhängigkeit")}.</p>

    <h2>Wo die Abstraktion an ihre Grenze kommt</h2>
    <p>Für den Ausdruck ist eine Momentaufnahme genau richtig. Beim Verkauf kann sie schon veraltet sein. Zeigt der Automat 12A als frei an, könnte jemand den Platz bis zum Bestätigen gebucht haben. Deshalb entscheidet die Buchungsoperation verbindlich über den Erfolg. Bei gleichzeitigen Anfragen muss das System Prüfung und Reservierung als einen unteilbaren Schritt ausführen. Unser Test mit aufeinanderfolgenden Aufrufen prüft diese Garantie noch nicht.</p>
    <p>John Ousterhout beschreibt in ${cite("ousterhout-extract", "A Philosophy of Software Design")}, wie wichtig es ist, zu entscheiden, wer welches Detail kennen muss. Der Automat kann dem Buchungssystem die Koordination überlassen. Er muss aber wissen, dass eine Anzeige noch keine Zusage ist.</p>
    <p>Läuft das Buchungssystem auf einem anderen Server, kann die Reservierung sogar dann erfolgreich sein, wenn der Automat keine Antwort erhält. Ein Timeout lässt den Ausgang offen. Das ist ein Beispiel für ${cite("spolsky-leaky", "Joel Spolskys Leaky Abstractions")}. Den Unterschied zwischen einer Ablehnung und einer fehlenden Bestätigung muss die Oberfläche erklären können.</p>

    <h2>Der Drucktest</h2>
    <p>Ich habe den Test mit drei Varianten ausgeführt. In allen drei Fällen standen 12A und 12B auf dem Ausdruck. Mit dem ursprünglichen <code>pop()</code> auf dem internen Set scheiterte die letzte Prüfung. Nach dem Druck war das Set leer.</p>
    <p>Mit der Momentaufnahme und der neuen Druckschleife blieben beide Plätze belegt. Das galt auch, als ich intern das Set durch eine Liste ersetzte. Am Druckmodul musste ich dafür keine Zeile ändern.</p>
    <p class="aside"><strong>Meine Prüffrage im Code-Review</strong><br>Kann ein Aufrufer über eine reine Abfrage versehentlich den Zustand verändern?</p>

    <h2>Reservierungsexperiment</h2>
    <p>Ich habe vier Varianten der Abfrage verglichen. Welche liefert dem Drucker einen stabilen Stand? Was kostet die Kopie? Und wie können zwei Automaten denselben Platz bestätigen, obwohl er nur einmal in der Belegung steht?</p>
    <a class="kwic-source soc-report" href="${reservationRoute}">${stamp(2)} Zum Versuchsbericht →</a>

    <h2>Grundlagen</h2>
    ${reference(0, "liskov-zilles")}
    ${reference(0, "parnas")}
    ${reference(0, "meyer-oosc")}
    ${reference(0, "ousterhout-extract")}

    <h2>Kursunterlagen, Code und Artikel</h2>
    ${reference(0, "mit-adt")}
    ${reference(0, "mit-rep")}
    ${reference(0, "bloch-period")}
    ${reference(0, "metz-wrong")}
    ${reference(0, "spolsky-leaky")}
  `;
}

function hybrid() {
  return `
    <p class="lede">Jemand sucht im Handbuch nach „E17 Waschmaschine pumpt nicht ab“. Der passende Abschnitt heißt „E17 – Ablauf blockiert“. Wie findet die Suche sowohl den Fehlercode als auch die Beschreibung des Problems?</p>
    <h2>Zwei Ranglisten für dieselbe Frage</h2>
    <p>Eine Volltextsuche kann den exakten Fehlercode „E17“ finden. Eine Vektorsuche kann „pumpt nicht ab“ mit „Ablauf blockiert“ in Verbindung bringen, auch wenn die Formulierungen kaum Wörter gemeinsam haben.</p>
    <p>Eine hybride Suche führt beide Trefferlisten zusammen. Ein Verfahren dafür heißt <em>Reciprocal Rank Fusion</em>. Jeder Treffer erhält für seine Position in jeder Liste Punkte. Je weiter oben er steht, desto mehr Punkte bekommt er. Die Summe bestimmt die gemeinsame Reihenfolge.</p>
    <p class="aside">Ein ähnlicher Fehler eines anderen Geräts kann weit oben landen. Prüfe deshalb bei Testanfragen mit einem Fehlercode, ob der erste Treffer auch zum richtigen Modell gehört.</p>
    <h2>Zum Weiterlesen</h2>
    ${reference(4, "hybrid-search")}
  `;
}
