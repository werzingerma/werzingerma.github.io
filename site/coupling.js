const shippingRoute = "#/software-architecture/1/3/versand";
const shippingRepo = "https://github.com/werzingerma/shipping-coupling-experiment";

function coupling() {
  return `
    <p class="lede">Zwei Module können eng gekoppelt sein, obwohl keines das andere importiert. Das passiert zum Beispiel, wenn Shop und Filiale dieselbe Versandregel getrennt implementieren. Kohäsion beschreibt die andere Blickrichtung. Was hält den Code innerhalb eines Moduls zusammen?</p>
    <h2>Eine Regel an zwei Stellen</h2>
    <p>Bis gestern war der Standardversand ab 50 Euro kostenlos. Heute liegt die Grenze bei 60 Euro. Ich habe sie im Shop angepasst und die Filiale vergessen. In beiden Modulen stand ursprünglich dieselbe Zeile. Die Beträge sind in Cent angegeben.</p>
    <div class="codebox">
      <div>Python · Standardversand vor der Änderung</div>
      <pre><code><b>return</b> 0 <b>if</b> subtotal &gt;= 5000 <b>else</b> 490</code></pre>
    </div>
    <figure>
      <img class="article-sketch" src="site/sketches/shipping-hidden.svg" width="576" height="317"
        alt="Shop und Filiale enthalten jeweils eine eigene Kopie der 50-Euro-Grenze.">
      <figcaption>Keines der beiden Module importiert das andere. Die gestrichelten Linien zeigen, welche fachliche Regel beide kennen müssen.</figcaption>
    </figure>
    <p><strong>Coupling (Kopplung)</strong> beschreibt, wie stark zwei Teile eines Systems voneinander abhängen. ${cite("fowler-coupling", "Martin Fowler")} schlägt dafür eine praktische Frage vor. Wenn ich eine Stelle ändere, welche andere Stelle muss ich dann ebenfalls anpassen?</p>
    <p>Entscheidend ist hier das Wort <em>muss</em>. Ein Gutschein über 50 Euro darf morgen noch genauso viel wert sein. Obwohl im Gutscheincode vielleicht auch <code>5000</code> steht, wäre eine gemeinsame Konstante für Gutschein und Versandgrenze ein Fehler. Die Beträge stimmen heute zufällig überein. Shop und Filiale dagegen sollen ausdrücklich denselben Tarif anwenden.</p>

    <h2>Zwei zusätzliche Imports können helfen</h2>
    <p>Ich verschiebe die Berechnung in ein Tarifmodul. Shop und Filiale kennen jetzt beide die Funktion <code>fee()</code>. Sie müssen weiterhin wissen, welche Versandart sie übergeben und dass der Betrag in Cent zurückkommt. Die Freigrenze kennt nur noch der Tarif.</p>
    <div class="codebox">
      <div>Python · Der Shop fragt den Preis ab</div>
      <pre><code><b>from</b> .tariff <b>import</b> fee

<b>def</b> <i>quote</i>(method, subtotal):
    <b>return</b> fee(method, subtotal), LABELS[method]</code></pre>
    </div>
    <figure>
      <img class="article-sketch" src="site/sketches/shipping-tariff.svg" width="576" height="335"
        alt="Shop und Filiale rufen den gemeinsamen Versandtarif auf. Nur dort steht die neue Grenze von 60 Euro.">
      <figcaption>Die beiden Pfeile sind im Code sichtbar. Beim nächsten Wechsel der Freigrenze genügt eine Änderung im Tarif.</figcaption>
    </figure>
    <p>Das ist ${cite("parnas", "Parnas’ Idee des Information Hiding")} im Kleinen. Ich entscheide, welches Modul eine veränderliche Regel kennt. Würde der Tarif lediglich <code>FREE_FROM</code> exportieren, müssten beide Aufrufer weiterhin selbst entscheiden, ob die Grenze auch für Express gilt und was genau bei 60 Euro passiert.</p>
    <p>Auch die Art der Übergabe spielt eine Rolle. <code>method="express"</code> beschreibt die gewünschte Leistung. Ein zusätzlicher Schalter wie <code>skip_threshold_check=True</code> würde dem Aufrufer schon einen Teil der Berechnung aufbürden. Diese Unterscheidung zwischen fachlichen Daten und Anweisungen für den internen Ablauf findet sich bereits in ${cite("structured-design", "Structured Design von Stevens, Myers und Constantine")}.</p>

    <h2>Was ein grüner Test übersieht</h2>
    <p>Bei der Umstellung von 50 auf 60 Euro sind bei 55 Euro jetzt 4,90 Euro fällig. Was passiert, wenn beide Kanäle den alten Tarif verwenden? Im folgenden Ausschnitt liefert <code>quote</code> pro Kanal das Paar aus Preis und Bezeichnung.</p>
    <div class="codebox"><div>Python · Zwei verschiedene Anforderungen</div>
      <pre><code>shop, _ = quote(<u>"shop"</u>, <u>"standard"</u>, 5500)
desk, _ = quote(<u>"counter"</u>, <u>"standard"</u>, 5500)

<b>assert</b> shop == desk   <i># besteht auch bei zweimal 0</i>
<b>assert</b> shop == 490    <i># erkennt den alten Tarif</i></code></pre>
    </div>
    <p>Der erste Test prüft, ob die Kanäle übereinstimmen. Der zweite prüft die Anforderung. Die Erwartung muss aus dem vereinbarten Tarif kommen. Rufe ich dafür wieder <code>fee()</code> auf, kann derselbe Fehler auf beiden Seiten des Vergleichs stehen.</p>
    <h2>Was gehört in dasselbe Modul?</h2>
    <p><strong>Cohesion (Kohäsion)</strong> beschreibt den inneren Zusammenhang eines Moduls. Welche gemeinsame Aufgabe erfüllen seine Bestandteile? Im Aufsatz von 1974 heißt dieser Zusammenhalt <em>binding</em>. Zwei Routinen können dieselben Daten lesen oder direkt nacheinander laufen. Ob sie damit schon eine gemeinsame Aufgabe erfüllen, ist eine andere Frage.</p>
    <p>Eine Funktion, die die Freigrenze prüft und daraus die Versandgebühr berechnet, hat eine klare Aufgabe. Wenn sie auch das Kürzel für den Kassenbon auswählt, sinkt der Zusammenhalt. Um das Kürzel zu ändern, müsste ich mich plötzlich mit der Preisberechnung beschäftigen.</p>
    <p>Auf Modulebene wird es interessanter. Stell dir vor, der Shop soll bei jeder Versandart die Lieferzeit anzeigen. Dann würde ich gern alle Shoptexte an einem Ort bearbeiten. Jetzt soll Express bis morgen um zwölf liefern, mehr kosten und auf dem Kassenbon ein neues Kürzel bekommen. Dafür hätte ich gern alles zu Express an einem Ort.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/shipping-cohesion.svg" width="576" height="346"
        alt="Die grüne Spalte bündelt alle Texte des Shops. Die orange Zeile bündelt die Expressbezeichnungen von Shop und Filiale.">
      <figcaption>Die Spalte folgt dem Verkaufskanal, die Zeile der Versandart. Der Text „Expressversand“ gehört zu beiden.</figcaption>
    </figure>
    <p>Beide Aufteilungen haben einen nachvollziehbaren Zusammenhang. Für die Wahl der Grenze hilft mir ${cite("khononov-modularity", "Vlad Khononovs Vorschlag")}, vergangene Anforderungen und ihre Gründe durchzugehen. Wer entscheidet über die Shoptexte? Wird Express als eigenes Produkt weiterentwickelt? Müssen die Preise beider Kanäle immer übereinstimmen?</p>

    <h2>Was verrät die Git-Historie?</h2>
    <p>Wenn sich zwei Dateien häufig gemeinsam ändern, lohnt sich ein Blick in die Diffs. ${cite("rose-history", "Zimmermann und Kollegen")} nutzten solche Muster, um Entwicklern weitere Stellen für eine Änderung vorzuschlagen. So lässt sich auch die zweite Kopie einer Regel finden, die im Importgraphen fehlt.</p>
    <p>Im Versandversuch wurde die Filialdatei fünfmal geändert, jedes Mal zusammen mit dem Shop. Umgekehrt war die Filiale nur bei fünf von sechs Shopänderungen dabei. Die sechste Änderung betraf allein die Texte im Shop. Schon die Richtung der Frage macht also einen Unterschied.</p>
    <p>Ein gemeinsamer Commit ist ein Hinweis. ${cite("tornhill-change", "Adam Tornhill")} zeigt am Beispiel von Code und zugehörigem Test, warum gemeinsames Ändern sogar erwünscht sein kann. Bei einer automatischen Formatierung würde ich aus demselben Muster kaum etwas über die Architektur ableiten.</p>

    <p>Auch die Studien von ${cite("counsell-cohesion", "Counsell und Kollegen")} und ${cite("dallal-cohesion", "Al Dallal")} zeigen Grenzen einzelner Kennzahlen. Ob die Regeln zusammengehören, entscheide ich anhand konkreter Änderungen.</p>
    <h2>Versandexperiment</h2>
    <p>Ich habe drei Aufteilungen gebaut, sechs Änderungen einzeln umgesetzt und anschließend jeweils eine Datei ausgelassen. Der Vergleich zeigt, welche Dateien bei einem neuen Tarif und welche bei geänderten Shoptexten betroffen sind.</p>
    <a class="kwic-source soc-report" href="${shippingRoute}">${stamp(2)} Zum Versuchsbericht →</a>

    <h2>Grundlagen und Praxis</h2>
    ${reference(0, "structured-design")}
    ${reference(0, "parnas")}
    ${reference(0, "fowler-coupling")}
    ${reference(0, "khononov-modularity")}
    ${reference(0, "tornhill-change")}
    <h2>Forschung</h2>
    ${reference(0, "rose-history")}
    ${reference(0, "counsell-cohesion")}
    ${reference(0, "dallal-cohesion")}
  `;
}

function shippingReport(d) {
  const theory = route(0, 0, 2);
  const changes = [
    ["Freigrenze auf 60 €", 2, 1, 1],
    ["Express günstiger", 2, 1, 1],
    ["Alle Shoptexte ändern", 1, 3, 1],
    ["Fahrradkurier ergänzen", 2, 2, 3],
    ["Express neu anbieten", 2, 1, 3],
    ["Zuschlag für Lieferungen", 2, 2, 1],
  ];
  const rows = changes.map(([name, ...counts], i) => {
    const id = "E0" + (i + 1);
    return `<tr><th scope="row"><a href="${shippingRepo}/compare/baseline-v1...${id}" target="_blank" rel="noopener"><small>${id} ↗</small> ${name}</a></th>${counts.map(n => `<td class="files-${n}">${n}</td>`).join("")}</tr>`;
  }).join("");
  const totals = [1, 2, 3].map(i => `<td>${changes.reduce((sum, row) => sum + row[i], 0)}</td>`).join("");

  return topNav(d, true) + banner("Software Design", { tag: "h2" }) + `
    <article class="text shipping">
      <div class="crumb"><a href="${theory}">← Coupling und Cohesion</a></div>
      <h1>Versandexperiment</h1>
      <p class="lede">Ich wollte wissen, welche Aufteilung die wenigsten Änderungen nach sich zieht. Zwei Entwürfe landeten bei genau zehn Dateiänderungen. Für eine neue Expresslieferung brauchte ich bei einem davon eine Datei, beim anderen drei.</p>
      <a class="kwic-source" href="${shippingRepo}" target="_blank" rel="noopener">Code und Messdaten auf GitHub ↗</a>

      <h2>Ein Warenkorb, zwei Preisauskünfte</h2>
      <p>Der Shop zeigt „Standardversand“, die Filiale druckt „STD“. Den Preis müssen beide gleich berechnen. Anfangs kostet Standardversand 4,90 Euro und ist ab 50 Euro kostenlos. Express kostet immer 9,90 Euro. Abholung ist kostenlos.</p>
      <div class="codebox">
        <div>Python · Ausgangszustand bei 55 Euro</div>
        <pre><code>quote(<u>"shop"</u>, <u>"standard"</u>, 5500)
<i># (0, "Standardversand")</i>

quote(<u>"counter"</u>, <u>"standard"</u>, 5500)
<i># (0, "STD")</i></code></pre>
      </div>
      <dl class="kwic-designs">
        <dt><span>A</span> Nach Verkaufskanal</dt>
        <dd>Shop und Filiale berechnen ihre Preise selbst. Jeder Kanal enthält seine Texte und eine Kopie der Preisregeln.</dd>
        <dt><span>B</span> Nach Versandart</dt>
        <dd>Standard, Express und Abholung haben je ein Modul. Darin stehen der Preis und beide Bezeichnungen für diese Versandart.</dd>
        <dt><span>C</span> Gemeinsamer Tarif</dt>
        <dd>Der Tarif berechnet alle Preise. Shop und Filiale fragen ihn ab und ergänzen jeweils ihre eigenen Texte.</dd>
      </dl>

      <h2>Sechs Änderungen vom selben Stand</h2>
      <p>Jeder Versuch beginnt wieder mit der 50-Euro-Grenze und den ursprünglichen drei Versandarten. Die Links in der Tabelle öffnen die jeweiligen Änderungen auf GitHub. Eine neu angelegte Datei zählt genauso wie eine bearbeitete.</p>
      <table class="kwic-matrix shipping-matrix">
        <caption>Geänderte Python-Dateien je Entwurf, ohne Tests</caption>
        <thead><tr><th scope="col">Änderung</th><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><th scope="row">Summe</th>${totals}</tr></tfoot>
      </table>
      <p><strong>Wie viel gehört zu Express?</strong> In E02 sinkt nur der Preis auf 8,90 Euro. B und C brauchen dafür jeweils eine Datei. In E05 bekommt Express einen neuen Preis von 12,90 Euro, das Lieferversprechen „Morgen bis 12 Uhr“ und das Kürzel „E12“. Bei B steht alles in <code>express.py</code>. Bei C muss ich Tarif, Shop und Filiale ändern.</p>
      <p><strong>Und wenn nur die Shoptexte wechseln?</strong> In E03 ersetze ich alle drei Bezeichnungen durch Hinweise zur Lieferung oder Abholung. Bei B verteile ich die Änderung auf drei Dateien, bei C genügt die Shopdatei. In beiden Fällen ersetze ich genau drei Zeilen.</p>
      <p class="aside"><strong>Wie stabil ist der Gleichstand?</strong><br>Zähle ich die Textänderung doppelt, komme ich bei B auf 13 und bei C auf 11 Dateiänderungen. Gewichte ich stattdessen die Express-Umstellung doppelt, steht es 11 zu 13. Das ist eine andere Gewichtung derselben sechs Versuche.</p>

      <h2>Welche Dateien ändern sich zusammen?</h2>
      <figure>
        <img class="article-sketch" src="site/shipping-touches.png" width="1080" height="954"
          alt="Bei A ändern sich Shop und Filiale fünfmal zusammen. Bei B betrifft E03 alle drei bisherigen Versandarten. Bei C ändern E04 und E05 Tarif und beide Kanäle gemeinsam.">
        <figcaption>Jedes Kreuz steht für eine geänderte Datei. „dispatch“ bezeichnet die Auswahl des zuständigen Moduls. Unveränderte Dateien sind ausgeblendet.</figcaption>
      </figure>
      <p>Im Ausgangszustand zähle ich bei A zwei interne Importverbindungen, bei B drei und bei C vier. Beide Verbindungen in A gehen von der zentralen Auswahl zu den Kanälen. Zwischen Shop und Filiale gibt es keinen direkten Import. Trotzdem ändere ich bei fünf der sechs Aufgaben beide Dateien.</p>
      <p>Bei B tauchen die Auswahl und der Fahrradkurier sogar in 100 Prozent ihrer Änderungen gemeinsam auf. Das klingt nach einer starken Abhängigkeit, bis man die Stichprobe sieht. Beide Dateien wurden nur einmal angefasst, bei der Einführung des Kuriers in E04.</p>
      <p>Auch eine einzelne Datei kann Arbeit verbergen. In E06 kostet jede Lieferung einen Euro zusätzlich, selbst bei erlassener Grundgebühr. Bei C genügt die Tarifdatei. Innerhalb der Datei muss ich den Zuschlag trotzdem bei Standard und Express eintragen.</p>

      <h2>Was passiert, wenn ich eine Datei vergesse?</h2>
      <p>Für jede der 31 Dateiänderungen stelle ich einzeln die alte Fassung wieder her. Eine neue Datei lasse ich ganz weg. Dann prüfe ich die verbliebene Implementierung gegen die neuen Anforderungen.</p>
      <figure>
        <img class="article-sketch" src="site/sketches/shipping-split.svg" width="576" height="344"
          alt="Bei 55 Euro Warenwert berechnet der aktualisierte Shop 4,90 Euro Versand. Die Filiale mit der alten Regel berechnet null Euro.">
        <figcaption>E01 mit einer vergessenen Filialdatei in A. Der Widerspruch zeigt sich ab 50 bis unter 60 Euro Warenwert.</figcaption>
      </figure>
      <p>Bei A nennen die Kanäle in acht von elf Auslassungsversuchen unterschiedliche Preise. Bei B und C finde ich unter jeweils zehn Versuchen keinen solchen Widerspruch. Trotzdem enthalten alle unvollständigen Fassungen einen Fehler. In B lässt sich das Paket gar nicht laden, wenn der Fahrradkurier registriert ist, seine Datei aber fehlt.</p>
      <p>Der interessanteste Fall für mich ist C. Vergesse ich die Änderung im Tarif, liefern beide Kanäle bei 55 Euro denselben veralteten Preis. Ein Test auf Übereinstimmung bleibt grün.</p>
      <div class="codebox">
        <div>Python · Zwei verschiedene Aussagen über E01</div>
        <pre><code>shop, _ = quote(<u>"shop"</u>, <u>"standard"</u>, 5500)
desk, _ = quote(<u>"counter"</u>, <u>"standard"</u>, 5500)

<b>assert</b> shop == desk   <i># 0 == 0</i>
<b>assert</b> shop == 490    <i># scheitert</i></code></pre>
      </div>
      <p>Die unabhängige Preistabelle entdeckt bei C acht falsche Ausgaben. Vier geprüfte Warenwerte liegen im betroffenen Bereich, jeweils einmal im Shop und einmal in der Filiale.</p>

      <h2>Welchen Entwurf würde ich nehmen?</h2>
      <p>Für einen Händler mit gemeinsamer Preisliste und eigenständig gepflegten Shoptexten würde ich C wählen. Wenn das Team neue Versandprodukte regelmäßig mit Preis, Lieferversprechen und Kassenkürzel als Paket veröffentlicht, würde ich B vorziehen. Bei A müsste ich für jede Tarifänderung daran denken, die zweite Kopie nachzuziehen.</p>

      <h2>Wie ich geprüft habe</h2>
      <p>Das Python-Skript liest den Ausgangsstand und sechs unabhängige Git-Branches. Es prüft pro Entwurf beide Kanäle, neun Warenwerte und alle angebotenen Versandarten. Zusammen sind das 1.188 Prüfungen vollständiger Angebote. Alle bestanden. Die 31 Auslassungsversuche liefen separat.</p>
      <p>Die Aufgaben sind bewusst gewählt. Die Häufigkeiten beschreiben dieses Beispiel. Sie messen weder die Entwicklungszeit noch die Wahrscheinlichkeit eines Fehlers im Betrieb. Eine vergessene einzelne Zeile innerhalb einer bearbeiteten Datei erfasst der Auslassungstest ebenfalls nicht.</p>

      <h2>Code und Daten</h2>
      ${link("Versuch wiederholen", shippingRepo + "/blob/main/docs/reproduction.md", "Vollständiger Klon, Testlauf und das Beispiel mit 55 Euro")}
      ${link("Versuchsplan", shippingRepo + "/blob/protocol-v1/docs/protocol.md", "Annahmen und Erwartungen vor der Implementierung")}
      ${link("Messdaten und Gegenbeispiele", shippingRepo + "/tree/main/results", "Importe, gemeinsam geänderte Dateien und alle fehlgeschlagenen Angebote")}
      <nav class="endlinks"><a href="${theory}">← Coupling und Cohesion</a><a href="${route(0)}">Software Architecture →</a></nav>
    </article>`;
}
