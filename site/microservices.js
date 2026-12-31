function microservices() {
  return `
    <p class="lede">Das Preisteam will um 10 Uhr einen neuen Mengenrabatt ausrollen. Der nächste Release des Checkouts ist erst am Freitag. Kann die neue Preisberechnung heute schon live gehen? Und was passiert an der Kasse, wenn sie mitten im Einkauf ausfällt?</p>

    <h2>Was wird unabhängig?</h2>
    <p>Im <a href="#/software-architecture/2/1">modularen Monolithen</a> entscheidet bereits das Preismodul, was zehn USB-C-Kabel kosten. Der Checkout ruft dafür <code>pricing.totalCents(sku, quantity)</code> auf. Eine neue Rabattregel lässt sich lokal ändern, aber ausgeliefert wird die ganze Anwendung.</p>
    <p>Bei einer <strong>Microservice-Architektur</strong> teilen wir die Anwendung entlang fachlicher Aufgaben in Dienste auf. Jeder läuft in einem eigenen Prozess und soll sich unabhängig ausliefern lassen. ${cite("ms-lewis", "James Lewis und Martin Fowler")} beschreiben auch die organisatorische Seite. Das Team, das einen Dienst entwickelt, übernimmt Verantwortung für seinen Betrieb.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/service-local.svg" width="412" height="457" alt="Im Monolithen ruft Checkout die Preisberechnung im selben Prozess auf. Beide werden als shop.jar ausgeliefert.">
        <img src="site/sketches/service-http.svg" width="412" height="457" alt="Checkout und Pricing laufen in zwei Prozessen. Der Checkout fragt den Preis für zehn Kabel per HTTP ab und erhält 9.000 Cent.">
      </div>
      <figcaption>Dieselbe fachliche Grenze, ein anderer Betrieb. Wir können Pricing allein aktualisieren. Während eines Einkaufs braucht der Checkout weiterhin eine rechtzeitige Antwort.</figcaption>
    </figure>

    <h2>Wie groß sollte der Preisservice sein?</h2>
    <p>Man könnte je einen Dienst für Listenpreise, Mengenrabatte und Rundung bauen. Dann müsste der Checkout drei Aufrufe koordinieren und wissen, in welcher Reihenfolge die Regeln gelten. Genau dieses Wissen hatten wir im letzten Artikel aus dem Checkout entfernt.</p>
    <p>Ich würde die Regeln zusammenlassen. Der Checkout übergibt Artikelnummer und Menge. Für die Preisvorschau einer Position braucht er nur den Gesamtbetrag und die Währung. Im Beispiel kommunizieren zwei kleine Node.js-Dienste per HTTP.</p>
    <div class="codebox">
      <div>Pricing · Zehn Kabel zu je 10 € mit 10 % Rabatt</div>
      <pre><code><b>GET</b> /v1/price?sku=USB-C&amp;quantity=10

<b>200 OK</b>
{
  <u>"totalCents"</u>: 9000,
  <u>"currency"</u>: <u>"EUR"</u>
}</code></pre>
    </div>
    <p>Auch die Daten gehören zur Grenze. Wenn der Checkout direkt aus der Preistabelle liest, kann selbst eine umbenannte Spalte zwei Releases erzwingen. ${cite("ms-data", "Chris Richardson")} beschreibt dafür mehrere Möglichkeiten. Schon getrennte Tabellen oder Schemas mit eigenen Zugriffsrechten können genügen. Beide Dienste dürfen denselben Datenbankserver nutzen.</p>
    <p>Bei einer Bestellung würde ich den tatsächlich vereinbarten Betrag in der Bestellung speichern. Eine Rechnung von gestern soll auch nach einer Preisänderung stimmen. Die Vorschau im Beispiel liest nur einen Preis und reserviert ihn nicht.</p>

    <h2>Kann der alte Checkout mit der neuen API arbeiten?</h2>
    <p>Das Preisteam möchte den Rabatt künftig separat anzeigen. Es ergänzt die Antwort um <code>discountCents</code>. Der bisherige Checkout liest nur die Felder, die er kennt. Im Test kann ich den Preisservice daher zuerst aktualisieren.</p>
    <div class="codebox">
      <div>Pricing · Erweiterte Antwort auf dieselbe Anfrage</div>
      <pre><code>{
  <u>"totalCents"</u>: 9000,
  <u>"currency"</u>: <u>"EUR"</u>,
  <u>"discountCents"</u>: 1000
}</code></pre>
    </div>
    <p>Was passiert, wenn das Team bei der Gelegenheit <code>totalCents</code> in <code>amountCents</code> umbenennt? Aus Sicht des alten Clients fehlt jetzt der Preis. ${cite("ms-aip", "Googles Leitfaden zur API-Kompatibilität")} behandelt eine Umbenennung deshalb wie das Entfernen eines Felds und das Hinzufügen eines neuen.</p>
    <table class="guide-table">
      <caption>Wie der alte Checkout auf drei API-Versionen reagiert</caption>
      <thead><tr><th scope="col">Antwort</th><th scope="col">HTTP-Status</th><th scope="col">Vorschau</th></tr></thead>
      <tbody>
        <tr><th scope="row">Ursprüngliche Felder</th><td>200</td><td>90 €</td></tr>
        <tr><th scope="row">Rabatt ergänzt</th><td>200</td><td>90 €</td></tr>
        <tr><th scope="row">Preisfeld umbenannt</th><td>200</td><td>Fehler 502</td></tr>
      </tbody>
    </table>
    <p>Falls die Umbenennung nötig ist, liefert Pricing zunächst beide Namen mit demselben Wert. Danach können die Clients einzeln umsteigen. Das alte Feld bleibt verfügbar, solange die bisherige API unterstützt wird. Zur Kompatibilität gehört auch die Bedeutung. Würde <code>totalCents</code> plötzlich den Betrag <em>vor</em> Rabatt enthalten, bliebe der Datentyp korrekt und der Checkout zeigte trotzdem 100 Euro an.</p>

    <h2>Warum ein 200 OK noch kein Preis ist</h2>
    <p>Für einen Test habe ich Pricing durch einen HTTP-Server ersetzt, der die Antwort anfängt und die Verbindung offen lässt. Der Checkout bekommt die Statuszeile und den Anfang des JSON-Dokuments. Die Zahl kommt nie an.</p>
    <figure>
      <img class="article-sketch" src="site/sketches/service-timeout.svg" width="576" height="512" alt="Pricing sendet 200 OK und den Anfang des Felds totalCents. Der Checkout wartet auf den Rest und antwortet nach Ablauf seines Zeitlimits mit 504 Gateway Timeout.">
      <figcaption>Der Testserver hält die Verbindung offen. Nach 500 Millisekunden bricht der Checkout das Warten ab. Der Test prüft auch, dass nur eine Anfrage bei Pricing ankam.</figcaption>
    </figure>
    <p>Bei ${cite("ms-fetch", "fetch")} kann das erste <code>await</code> schon abgeschlossen sein, sobald die Header eintreffen. Das zweite wartet auf den vollständigen Inhalt. Das Abbruchsignal gilt für beide Schritte.</p>
    <div class="codebox">
      <div>JavaScript · Ausschnitt aus dem Checkout</div>
      <pre><code><b>const</b> signal =
  AbortSignal.timeout(timeoutMs);

<b>const</b> response = <b>await</b> fetch(url, {
  signal,
  redirect: <u>"error"</u>
});

<i>// Nach Prüfung des HTTP-Status</i>
<b>const</b> { totalCents, currency } =
  <b>await</b> response.json() ?? {};</code></pre>
    </div>
    <p>Der Checkout prüft, ob die Währung Euro ist und der Betrag eine nichtnegative, in JavaScript sicher darstellbare ganze Zahl ist. Eine unbrauchbare Preisantwort führt hier zu <strong>502</strong>. Ist Pricing vorübergehend nicht erreichbar, meldet die Vorschau <strong>503</strong>. Läuft die Frist ab, liefert sie <strong>504</strong>. Die ${cite("ms-http", "HTTP-Fehlercodes")} helfen bei der Fehlersuche. In allen drei Fällen bleibt die Vorschau ohne Preis. Mit einem Rückfall auf den Listenpreis würden wir dem Kunden zehn Euro zu viel anzeigen.</p>
    <p>Die 500 Millisekunden sind ein lokaler Beispielwert. Für den Betrieb würde ich zuerst messen, wie lange Pricing unter Last braucht und wie viel Zeit für die gesamte Vorschau bleibt. ${cite("ms-aws", "Amazon beschreibt")}, wie Wiederholungen einen überlasteten Dienst zusätzlich belasten. Selbst bei dieser lesenden Anfrage lohnt ein weiterer Versuch nur, wenn dafür noch Zeit bleibt und der Fehler voraussichtlich vorübergeht.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/347a2c911dd33cfb88a9eeac8b102097e80de402/scripts/examples/microservices" target="_blank" rel="noopener">Beide Dienste lokal starten und die elf Tests ausführen ↗</a></p>

    <h2>Was passiert bei Hunderten von Diensten?</h2>
    <p>${cite("ms-uber", "Uber berichtete 2020")}, dass selbst einfache Änderungen Arbeit in mehreren Teams auslösen konnten. Für den Kartenbereich fasste Uber 80 Microservices hinter drei fachlichen Zugangspunkten zusammen. Andere Teams konnten etwa eine Suche anfragen, ohne die beteiligten Dienste einzeln zu kennen.</p>
    <p>Wenn für jede Änderung mehrere Dienste gleichzeitig ausgerollt werden müssen, spricht man von einem <strong>verteilten Monolithen</strong>. Um das im Shop zu erkennen, würde ich mir die letzten Preisänderungen ansehen. Wie oft mussten wir dafür auch den Checkout anfassen? Welche seiner Abhängigkeiten hätten wir hinter der Preis-API verbergen können?</p>

    <h2>Würde ich Pricing auslagern?</h2>
    <p>Für die Rabattaktion um 10 Uhr würde ich zuerst prüfen, ob sich Gültigkeitszeitraum und Rabatt als Daten im bestehenden Preismodul hinterlegen lassen. Dann kann das Team die Aktion planen, ohne an dem Morgen überhaupt Code auszuliefern.</p>
    <p>Ein eigener Dienst wird interessanter, wenn ein Preisteam regelmäßig neue Berechnungsverfahren unabhängig für Webshop, App und Filialen ausrollt. Dafür muss es den Dienst überwachen, fehlerhafte Versionen zurückrollen und Ausfälle untersuchen können. Diese ${cite("ms-tradeoffs", "Betriebskosten")} fallen auch dann an, wenn die Preisformel nur drei Zeilen lang ist.</p>

    <h2>Architektur und Praxisberichte</h2>
    ${reference(0, "ms-lewis")}
    ${reference(0, "ms-tradeoffs")}
    ${reference(0, "ms-data")}
    ${reference(0, "ms-uber")}
    ${reference(0, "ms-aws")}
    <h2>Dokumentation und Standards</h2>
    ${reference(0, "ms-aip")}
    ${reference(0, "ms-fetch")}
    ${reference(0, "ms-http")}
  `;
}
