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

function separation() {
  const cite = (id, label) => {
    const source = data[0].books.find((item) => item.id === id);
    return `<a href="${source.url}" target="_blank" rel="noopener">${label}</a>`;
  };

  // Keep the word positions and their connecting paths in sync.
  const title = ["sauberen", "code", "schreiben"];
  const rotations = title.map((_, start) => {
    const order = title.map((_, i) => (start + i) % title.length);
    const words = order.map(i => `<span class="soc-word-${i}">${title[i]}</span>`).join("");
    const paths = order.map((word, i) => {
      const x = 50 + 100 * i;
      const end = i === 0 ? 250 : x - 100;
      return `<path class="soc-word-${word}" d="M${x} 0 C${x} 25 ${end} 15 ${end} 40"/>`;
    });
    return `<div class="soc-words" role="img" aria-label="${order.map(i => title[i]).join(" ")}">${words}</div>` +
      (start === 2 ? "" : `<svg aria-hidden="true" viewBox="0 0 300 40" preserveAspectRatio="none">${paths.reverse().join("")}</svg>`);
  }).join("");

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
      <div class="soc-flow">
        ${rotations}
      </div>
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
      <div class="soc-pair">
        <div>
          <strong>Geteiltes Speicherformat</strong>
          <div class="soc-origin">${stamp(3)} Zeile + Adresse</div>
          <div class="soc-branches"><span>Sortierung</span><span>Ausgabe</span></div>
          <small>Beide lesen die Adresse.</small>
        </div>
        <div>
          <strong>Information Hiding</strong>
          <div class="soc-origin">${stamp(6)} Zeichen abfragen</div>
          <div class="soc-branches"><span>Sortierung</span><span>Ausgabe</span></div>
          <small>Beide nutzen die Abfrage.</small>
        </div>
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
    <a class="kwic-source soc-report" href="${kwicRoute}">${stamp(2)} Ein Index, drei Entwürfe · Zum Versuchsbericht →</a>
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
    <p class="lede">Ein Fahrkartenautomat zeigt an, wie viele Plätze in einem Zug noch frei sind. Welche Details muss die Anzeige kennen, um diese Zahl darzustellen?</p>
    <h2>Abstraktion</h2>
    <p>Die Abfrage <code>freiePlaetze(zug)</code> gibt die Zahl der noch buchbaren Plätze zurück. Die Anzeige kann damit arbeiten, egal ob das Buchungssystem freie Sitze zählt oder belegte Plätze von der Kapazität abzieht.</p>
    <h2>Kapselung</h2>
    <p>Nur das Buchungssystem darf Reservierungen ändern. Es prüft bei der Buchung, ob der gewählte Platz noch frei ist. Würde die Anzeige direkt in eine gemeinsame Sitzliste schreiben, könnte sie diese Prüfung umgehen.</p>
    <p class="aside">Eine angezeigte Zahl ist eine Momentaufnahme. Wer einen Platz sicher haben will, braucht eine bestätigte Buchung. Diese Grenze gehört zur Beschreibung der Schnittstelle.</p>
    <h2>Zum Weiterlesen</h2>
    ${link("A Philosophy of Software Design", data[0].books[1].url, "John Ousterhout · Kapitel 4 und 5")}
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
