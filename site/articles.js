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

  return `
    <p class="lede">Ein Stichwortverzeichnis braucht zu viel Speicher. Du änderst, wie die Einträge gespeichert werden. Warum musst du plötzlich auch die Sortierung und die Druckausgabe anfassen?</p>

    <p>Vielleicht liegen alle drei Aufgaben bereits in eigenen Dateien. Trotzdem kann eine einzige Entscheidung alle drei verbinden. Wenn Sortierung und Ausgabe wissen müssen, an welcher Speicheradresse ein Eintrag beginnt, hängt ihr Code vom Speicherformat ab.</p>
    <p><strong>Separation of Concerns</strong> bedeutet, die verschiedenen Anliegen eines Problems so auseinanderzuhalten, dass wir sie möglichst einzeln untersuchen und bearbeiten können. Ein <em>Concern</em> ist dabei eine Frage, die für das System eine Rolle spielt. Wie ein Eintrag aussieht, wie man ihn findet und wie er im Speicher liegt, sind drei solche Fragen.</p>

    <h2>Ein Titel unter drei Stichwörtern</h2>
    <p>David Parnas untersucht in seinem ${cite("parnas", "Paper von 1972")} einen KWIC-Index. Die Abkürzung steht für <em>Key Word in Context</em>. Ein Titel soll sich unter jedem seiner Wörter finden lassen. Dazu wandert immer das erste Wort ans Ende, bis jedes Wort einmal vorne stand. Anschließend werden alle Varianten alphabetisch sortiert.</p>
    <div class="codebox"><div>Aus „sauberen code schreiben“ wird</div><pre><code><b>code</b> schreiben sauberen
<b>sauberen</b> code schreiben
<b>schreiben</b> sauberen code</code></pre></div>
    <p>Wer unter C nach „code“ sucht, findet den Titel und sieht die übrigen Wörter direkt daneben. Für dieses Beispiel genügen Kleinbuchstaben und einfache Leerzeichen.</p>

    <h2>Was heißt hier eigentlich „richtig“?</h2>
    <p>In ${cite("dijkstra", "On the role of scientific thought")} beschreibt Edsger Dijkstra 1974, wie man einen Aspekt gründlich untersucht und die übrigen dabei im Blick behält. Auf unser Verzeichnis übertragen ergeben sich drei verschiedene Fragen.</p>
    <p><strong>Korrektheit.</strong> Wäre „code sauberen schreiben“ ein gültiger Eintrag? Alle Wörter sind vorhanden. Trotzdem verletzt der Eintrag die Regel für die Verschiebung. Auf „code“ muss „schreiben“ folgen.</p>
    <p><strong>Effizienz.</strong> Müssen alle Varianten als vollständige Texte im Speicher liegen? Wir könnten den Titel einmal ablegen und uns für jede Variante merken, bei welchem Wort sie beginnt.</p>
    <p><strong>Nutzen.</strong> Soll „der lange weg“ auch unter „der“ erscheinen? Die bisherige Regel verlangt das. In einem Katalog mit tausenden Titeln könnte dieser Eintrag die Suche erschweren.</p>
    <p>Das letzte Beispiel zeigt den praktischen Wert der Trennung. Fehlt „der“ trotz der vereinbarten Regel, suchen wir einen Fehler im Programm. Stört der korrekte Eintrag die Leser, müssen wir die Anforderung überdenken. Ein schnellerer Sortieralgorithmus hilft in keinem der beiden Fälle.</p>

    <h2>Wo gehört das Wissen über die Speicherung hin?</h2>
    <p>Parnas entwirft für dieselbe Aufgabe zwei Systeme. Für ihn ist ein Modul eine zugewiesene Verantwortung. Was diese Verantwortung umfasst, entscheidet darüber, welche Teile bei einer Änderung zusammenarbeiten müssen.</p>
    <p><strong>Im ersten Entwurf folgt die Aufteilung dem Ablauf.</strong> Ein Modul liest Zeilen ein, eines erzeugt Verschiebungen, eines sortiert und eines druckt. Ein weiteres steuert den Ablauf. Für jede Verschiebung wird ein Paar aus Zeilennummer und Startadresse abgelegt. Sortierung und Ausgabe müssen beide verstehen, wie sie aus diesem Paar und dem ursprünglichen Text die richtigen Zeichen lesen.</p>
    <p>Angenommen, für kurze Kataloge wollen wir jede Variante fertig als Text speichern. Jetzt verlieren die Adressen ihre Bedeutung. Auch die Sortierung und die Ausgabe müssen wir anpassen, obwohl weder die alphabetische Reihenfolge noch das Druckbild geändert werden soll.</p>
    <p><strong>Im zweiten Entwurf bleibt die Speicherentscheidung im zuständigen Modul.</strong> Die anderen Teile können beispielsweise ein bestimmtes Zeichen einer Verschiebung anfordern. Das Modul darf es aus einem fertigen Text lesen oder seine Position im Original berechnen. Solange die Antwort dem vereinbarten Verhalten entspricht, funktioniert die Sortierung in beiden Fällen.</p>
    <p>Parnas nennt dieses Entwurfsprinzip <strong>Information Hiding</strong>. Die entscheidende Frage beim Aufteilen lautet für ihn, welche schwierige oder veränderliche Entscheidung ein Modul für den Rest des Systems übernehmen kann.</p>

    <h2>Wie viel muss die Sortierung wissen?</h2>
    <p>John Ousterhout nennt ein Modul <em>tief</em>, wenn es mit einer leicht verständlichen Schnittstelle viel Arbeit übernimmt. Zur Schnittstelle zählen auch Regeln, die in keiner Methodensignatur stehen. Muss ich eine bestimmte Reihenfolge einhalten? Darf ich dieselben Daten zweimal lesen? Welche Fehler können auftreten? Sein Buch ${cite("ousterhout", "A Philosophy of Software Design")} und seine ${cite("ousterhout-modules", "Stanford-Vorlesung")} erklären, wie solche Details den Aufwand für die Aufrufer bestimmen.</p>
    <p>Ousterhout bezeichnet es als <strong>Information Leakage</strong>, wenn sich Wissen über ein internes Detail auf mehrere Module verteilt. Eine häufige Ursache nennt er <em>Temporal Decomposition</em>. Wir ziehen Grenzen entlang der zeitlichen Abfolge. Im ersten KWIC-Entwurf liegen Sortieren und Drucken zeitlich auseinander, beide kennen aber das Format derselben Adresstabelle.</p>
    <p>Im KWIC-Beispiel genügt der Sortierung eine Folge von Texten. Der folgende Python-Code vereinfacht Parnas’ zeichenweisen Zugriff auf ganze Einträge. Für jedes Wort einer Zeile liefert die Funktion eine Verschiebung. In welcher Reihenfolge sie die Varianten liefert, bleibt offen.</p>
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
    <p>Der erste Test sortiert vor dem Vergleich. Er prüft, ob alle Varianten in der richtigen Anzahl vorhanden sind, und lässt die Reihenfolge der Erzeugung offen. Der zweite Test prüft die tatsächliche Ausgabe. Hier würden wir einen Sortierfehler übersehen, wenn wir das Ergebnis vor dem Vergleich noch einmal sortierten.</p>

    <h2>Wann erschwert eine Trennung das Verständnis?</h2>
    <p>Wenn wir das Aufteilen der Wortliste und das Zusammenfügen in zwei weitere Funktionen auslagern, muss ein Leser möglicherweise zwischen drei Stellen wechseln, um die eine Verschiebungsregel zu verstehen. Ousterhout spricht von einem <em>flachen Modul</em>, wenn das Erlernen der Schnittstelle fast so viel Aufwand macht wie die Arbeit, die sie dem Aufrufer abnimmt.</p>
    <p>Beim Lesen von Studien lohnt es sich, zwei Fragen getrennt zu betrachten. Wie gut kann jemand eine konkrete Änderung durchführen? Und wie gut versteht dieselbe Person den bestehenden Code?</p>
    <p>In einem ${cite("tempero-2023", "Experiment von Tempero, Blincoe und Lottridge (2023)")} lösten 9 von 20 Studierenden die Änderungsaufgabe im stärker modularisierten Entwurf korrekt. In der anderen Gruppe waren es 3 von 20. Bei den Verständnisfragen schnitt die erste Gruppe im Mittel etwas schlechter ab. Dieser Unterschied war statistisch nicht eindeutig. Die Entwürfe unterschieden sich unter anderem auch in ihrer Vererbungshierarchie.</p>
    <p>Eine ${cite("tempero-2024", "weitere Studie von 2024")} verglich für zwei Aufgaben jeweils eine einzelne Funktion mit mehreren Teilfunktionen. Bei der Verarbeitung von Wetterdaten schnitt die einzelne Funktion besser ab, bei der Datumsberechnung die aufgeteilte Variante. Ein allgemeiner Vorteil für die Verständlichkeit ließ sich daraus nicht ableiten.</p>
    <p>${cite("costa-2026", "Silva da Costa und Kollegen (2026)")} beobachteten die Blickbewegungen von 32 Java-Anfängern. Bei zwei Aufgaben halfen ausgelagerte Methoden. Bei einfachen Berechnungen wie der Fläche eines Quadrats kostete das Wechseln zwischen Aufruf und Methode Zeit. Die Teilnehmenden bevorzugten oft den aufgeteilten Code, auch wenn sie damit länger brauchten.</p>
    <p>Die beiden letzten Studien untersuchen das Auslagern von Funktionen. Sie geben uns keinen Grenzwert für die Größe einer Klasse und testen auch keine vollständige Systemarchitektur. Für ein Code-Review würde ich daher fragen, ob der Leser nach dem Auslagern ein Detail überspringen kann oder ihm jetzt in eine andere Datei folgen muss.</p>

    <h2>Die Gegenprobe für den eigenen Entwurf</h2>
    <p>${cite("sullivan-kwic", "Sullivan und Kollegen")} haben die beiden KWIC-Entwürfe bereits 2001 mit einem ökonomischen Modell verglichen. Unter ihren Annahmen hatte Parnas’ zweiter Entwurf den höheren Wert. Wie viel die gewonnene Flexibilität wert ist, hängt unter anderem davon ab, welche Änderungen im jeweiligen Einsatzgebiet zu erwarten sind. Die Arbeit modelliert diese Annahmen. Sie misst keine eingesparte Entwicklungszeit.</p>
    <p>Bei einem kleinen Katalog würde ich deshalb zuerst zwei konkrete Änderungswünsche durchspielen.</p>
    <p><strong>„Wir wollen Varianten erst beim Abruf berechnen.“</strong> Hier hilft eine Grenze um die Erzeugung. Sortierung und Druck brauchen weiterhin dieselben Texte. Ob der Speicher insgesamt reicht, prüfen wir mit realistischen Eingabedaten.</p>
    <p><strong>„Unter Wörtern wie der, die und das soll kein Titel mehr auftauchen.“</strong> Jetzt ändert sich, welche Einträge wir überhaupt anzeigen. Eine Auswahlregel kann vor der Sortierung die unerwünschten Einträge herausfiltern. Für „der lange weg“ entfällt dann der Eintrag unter D. In „weg der lange“ bleibt das Wort „der“ erhalten. Würden wir es schon beim Einlesen löschen, ginge ein Teil des Titels verloren.</p>
    <p class="aside"><strong>Meine Prüffrage</strong><br>Welche Entscheidung kann ich nach dieser Trennung ändern, ohne dass andere Teile des Programms wissen müssen, wie ich sie getroffen habe?</p>

    <h2>KWIC im Experiment</h2>
    <p>Was ändert sich tatsächlich, wenn wir die Speicherung austauschen? Ich habe dieselbe Aufgabe dreimal in Python umgesetzt und sechs Änderungen an jedem Entwurf ausprobiert.</p>
    <a class="kwic-source" href="${kwicRoute}">Ein Index, drei Entwürfe · Zum Versuchsbericht →</a>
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
