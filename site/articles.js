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

// Keys match the permanent links used by the portfolio and the table of contents.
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

function code(file, url, body) {
  return (
    '<div class="codebox"><div><span>' +
    file +
    "</span>" +
    external(src + url, "Original") +
    "</div><pre><code>" +
    body +
    "</code></pre></div>"
  );
}
function separation() {
  const preview = "components/Preview.svelte#L1-L6",
    toolbar = "components/Toolbar.svelte#L26-L29",
    generator = "utils/markdown.ts#L62-L85";
  return (
    '<p class="lede">Ein README lässt sich in Readmeo als Vorschau ansehen, in die Zwischenablage kopieren oder als Datei speichern. Wo ändern wir den Code, wenn zwischen zwei Blöcken eine zusätzliche Leerzeile stehen soll?</p>' +
    '<figure><img alt="Readmeo mit Blockauswahl links, Editor in der Mitte und Vorschau rechts" src="site/readmeo.png"><figcaption>Abb. 1 · ' +
    external(base, "Readmeo") +
    " zeigt rechts eine Vorschau der Blöcke aus dem Editor. Oben stehen „Copy“ und „Export .md“ zur Auswahl.</figcaption></figure>" +
    "<h2>Eine Regel für drei Ausgaben</h2><p>Die naheliegende Lösung wäre, die Leerzeile dort einzufügen, wo man sie vermisst. Ändert man nur die Vorschau, sieht das Ergebnis im Editor richtig aus. Die gespeicherte Datei enthält aber weiterhin den alten Abstand.</p>" +
    "<p><strong>Separation of Concerns</strong> bedeutet, Verantwortlichkeiten so aufzuteilen, dass jede Regel einen klaren Ort hat. In Readmeo bestimmt der Generator, wie die Blöcke zu Markdown werden. Die anderen Komponenten entscheiden, was mit dem fertigen Text geschieht.</p>" +
    code(
      "markdown.ts · TypeScript",
      generator,
      '<b>export function</b> <i>generateMarkdown</i>(blocks: Block[]): string {\n  <b>return</b> blocks\n    .<i>map</i>((block) =&gt; <i>generateBlockMarkdown</i>(block))\n    .<i>join</i>(<u>"\\n\\n"</u>);\n}',
    ) +
    "<p><code>map</code> wandelt jeden Block einzeln um. <code>join</code> setzt die Ergebnisse zusammen. Die zwei Zeilenumbrüche erzeugen bei einfachen Textblöcken eine Leerzeile. Genau hier lässt sich der Abstand für alle drei Ausgaben ändern.</p>" +
    "<h2>Was die Oberfläche noch wissen muss</h2>" +
    code(
      "Toolbar.svelte · TypeScript",
      toolbar,
      "<b>function</b> <i>handleCopy</i>() {\n  <b>const</b> markdown = <i>generateMarkdown</i>($blocks);\n  navigator.clipboard.<i>writeText</i>(markdown);\n}",
    ) +
    "<p>Der Kopierbefehl muss weder Überschriften erkennen noch Abstände berechnen. Er bekommt eine Zeichenkette und reicht sie an die Zwischenablage weiter. Die " +
    external(src + preview, "Vorschau") +
    " ruft denselben Generator auf und bereitet dessen Ergebnis für die Anzeige auf.</p>" +
    '<p class="aside"><strong>Eine hilfreiche Gegenprobe</strong><br>Stimmt der Markdown-Text in der Datei, aber die Vorschau zeigt einen zu großen Abstand? Dann lohnt sich ein Blick auf die Darstellung. Eine Änderung am Generator würde auch den korrekten Export beeinflussen.</p>' +
    "<h2>Projekt und Quellen</h2>" +
    link("werzingerma/readmeo", base, "Quellcode, Screenshot und Anleitung zum lokalen Start") +
    link(
      "A Philosophy of Software Design",
      data[0].books[1].url,
      "John Ousterhout · Kapitel 5 über Information Hiding",
    ) +
    link("Software Architecture · Video", videoLink(0), "bigboxSWE · Einstieg bei 3:00")
  );
}
function abstraction() {
  return (
    '<p class="lede">Was muss die Vorschau von Readmeo über die einzelnen Blocktypen wissen? Für die Erzeugung des Markdown-Texts reicht ihr eine einzige Funktion.</p>' +
    "<h2>Abstraktion</h2><p><code>generateMarkdown(blocks)</code> beschreibt die Aufgabe aus Sicht des Aufrufers. Er übergibt eine Liste von Blöcken und erhält Text. Wie ein einzelner Profilblock oder eine Badge-Liste formatiert wird, bleibt hinter dieser Schnittstelle verborgen.</p>" +
    code(
      "Preview.svelte · Svelte",
      "components/Preview.svelte#L1-L6",
      "<b>let</b> markdown = <i>$derived</i>(<i>generateMarkdown</i>($blocks));",
    ) +
    '<p>Die Vorschau leitet den Text mit <code>$derived</code> aus dem aktuellen Zustand ab. Ändern sich die Blöcke, kann Svelte den Text neu berechnen.</p><h2>Kapselung</h2><p>Im Generator verteilt die interne Funktion <code>generateBlockMarkdown</code> die Arbeit auf die einzelnen Formatierer. Sie wird nicht exportiert. Ändert sich die Formatierung einer Überschrift, muss die Vorschau deshalb keine neue Funktion aufrufen.</p><p class="aside">Die Schnittstelle ist klein, aber die Komponenten teilen noch immer das Datenmodell <code>Block</code>. Ändert sich dessen Struktur, kann das mehrere Stellen gleichzeitig betreffen.</p>' +
    "<h2>Quellen</h2>" +
    link(
      "Readmeo · Markdown-Generator",
      src + "utils/markdown.ts#L62-L108",
      "Öffentliche Funktion und interne Formatierer",
    ) +
    link("A Philosophy of Software Design", data[0].books[1].url, "John Ousterhout · Kapitel 4 und 5")
  );
}
function hybrid() {
  const u = "https://github.com/werzingerma/wiki-search";
  return (
    '<p class="lede">Der passende Artikel heißt „Overfitting“. Die Anfrage lautet „Mein Modell lernt auswendig“. Kein Wort aus dem Titel taucht in der Frage auf.</p><h2>Zwei Wege zum selben Artikel</h2><p>Eine Wortsuche kann eine exakte Bezeichnung direkt finden. Eine semantische Suche vergleicht die Bedeutung von Anfrage und Dokument. Bei einer Umschreibung hat sie deshalb die Chance, einen Treffer zu liefern, den die Wortsuche übersieht.</p><p>Das Projekt <strong>wiki-search</strong> untersucht, bei welchen Anfragen es sich lohnt, ein Modell hinzuzunehmen. Dazu lässt sich die Position des erwarteten Treffers in den Ranglisten vergleichen. Besonders aufschlussreich sind die Fälle, in denen eine Methode den richtigen Treffer nach hinten schiebt.</p><h2>Experiment und Ergebnisse</h2>' +
    link("werzingerma/wiki-search", u, "Projekt, Testdaten und Anleitung zur Reproduktion") +
    link("Hybride Suche im Vergleich", u + "/blob/HEAD/results/hybrid.md", "Versuchsbericht") +
    link(
      "Abschließende Auswertung",
      u + "/blob/HEAD/results/final.md",
      "Ergebnisse des letzten Vergleichs",
    )
  );
}
