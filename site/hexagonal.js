function hexagonalArchitecture() {
  return `
    <p class="lede">Im Shop lässt sich eine Bestellung stornieren, solange sie noch offen ist. Jetzt soll der Support das auch über die Kommandozeile können. Wo steht die Regel, die verhindert, dass der Support ein bereits verschicktes Paket storniert?</p>

    <h2>Ein Anwendungsfall, zwei Eingänge</h2>
    <p>Steckt die Prüfung im HTTP-Handler, muss das neue Skript den Webserver aufrufen oder die Regel kopieren. Ich möchte beide Wege direkt an dieselbe Funktion anschließen.</p>
    <div class="codebox">
      <div>HTTP · Der Shop storniert die offene Bestellung</div>
      <pre><code><b>POST</b> /orders/A-42/cancel

<b>200 OK</b>
{ <u>"result"</u>: <u>"cancelled"</u> }</code></pre>
    </div>
    <div class="codebox">
      <div>Terminal · Der Support versucht es danach erneut</div>
      <pre><code>$ node shop.mjs cancel A-42
already_cancelled</code></pre>
    </div>
    <p>Beide Prozesse verwenden dieselbe SQLite-Datei. Der zweite Aufruf erkennt deshalb, was der erste getan hat. Die Stornoregel lässt sich auch ohne Webserver, Terminal oder Datenbank testen. Genau das ist ein Ziel der <strong>Hexagonal Architecture</strong>. ${cite("hex-cockburn", "Alistair Cockburn")} beschrieb das Muster 2005 unter dem Namen <em>Ports and Adapters</em>.</p>

    <figure>
      <img class="article-sketch" src="site/sketches/hex-ports.svg" width="576" height="662" alt="HTTP, CLI und Test rufen cancelOrder auf. Der Anwendungskern entscheidet über die Stornierung und greift über seinen Ausgangsport orders auf SQLite oder eine Map zu.">
      <figcaption>Die Pfeile zeigen, wer wen aufruft. Das Sechseck markiert die Grenze des Anwendungskerns. Seine sechs Seiten haben keine feste Bedeutung. Hier genügen zwei Ports.</figcaption>
    </figure>

    <h2>Was ist ein Port, was ist ein Adapter?</h2>
    <p>Ein <strong>Port</strong> beschreibt, was die Anwendung anbietet oder von außen braucht. Ein <strong>Adapter</strong> übersetzt zwischen diesem Vertrag und einer konkreten Technik. Um beide Seiten auseinanderzuhalten, hilft die Frage, wer den Aufruf startet.</p>
    <p><strong>Eingangsport.</strong> Die Anwendung bietet <code>cancelOrder(id)</code> an. Der HTTP-Adapter liest die ID aus dem Pfad, der CLI-Adapter aus den Argumenten. Beide starten den Anwendungsfall und übersetzen das Ergebnis für ihre Aufrufer. Cockburn nennt sie <em>driving adapters</em>.</p>
    <p><strong>Ausgangsport.</strong> Die Anwendung muss den Bestellstatus lesen und unter einer Bedingung ändern können. Diese beiden Operationen bilden zusammen den Port <code>orders</code>. Der Kern ruft sie auf. SQLite und eine Map im Test sind alternative Implementierungen, sogenannte <em>driven adapters</em>.</p>

    <h2>Die Stornoregel im Kern</h2>
    <div class="codebox">
      <div>JavaScript · cancel-order.mjs</div>
      <pre><code><b>export function</b> createCancelOrder(
  orders
) {
  <b>return async function</b> cancelOrder(
    id
  ) {
    <b>const</b> status =
      <b>await</b> orders.statusOf(id);

    <b>if</b> (status === <b>null</b>)
      <b>return</b> <u>"not_found"</u>;
    <b>if</b> (status === <u>"cancelled"</u>)
      <b>return</b> <u>"already_cancelled"</u>;
    <b>if</b> (status !== <u>"open"</u>)
      <b>return</b> <u>"too_late"</u>;

    <b>const</b> saved =
      <b>await</b> orders.changeIf(
        id, <u>"open"</u>, <u>"cancelled"</u>
      );
    <b>return</b> saved
      ? <u>"cancelled"</u> : <u>"conflict"</u>;
  };
}</code></pre>
    </div>
    <p>Die Funktion entscheidet, welche Bestellung noch storniert werden darf. Was die Meldung <code>too_late</code> für einen HTTP-Client oder ein Shell-Skript bedeutet, entscheiden die jeweiligen Adapter. So kann der Support den Exitcode in einem Skript auswerten.</p>
    <table class="guide-table">
      <caption>Wie die beiden Eingänge auf dasselbe Ergebnis reagieren</caption>
      <thead><tr><th scope="col">Ergebnis im Kern</th><th scope="col">HTTP</th><th scope="col">Exitcode</th></tr></thead>
      <tbody>
        <tr><th scope="row">cancelled</th><td>200</td><td>0</td></tr>
        <tr><th scope="row">already_cancelled</th><td>200</td><td>0</td></tr>
        <tr><th scope="row">not_found</th><td>404</td><td>1</td></tr>
        <tr><th scope="row">too_late</th><td>409</td><td>2</td></tr>
        <tr><th scope="row">conflict</th><td>409</td><td>3</td></tr>
      </tbody>
    </table>

    <h2>Wer kennt SQLite?</h2>
    <p>Zur Laufzeit ruft der Kern den Speicheradapter auf. Im Quellcode legt der Kern selbst fest, was <code>statusOf</code> und <code>changeIf</code> leisten müssen. Er importiert keinen Datenbanktreiber. Der SQLite-Adapter richtet sich nach diesem Vertrag. Das ist <a href="#/software-architecture/1/4">Dependency Inversion</a>.</p>
    <div class="codebox">
      <div>JavaScript · Verdrahtung beim Start in shop.mjs</div>
      <pre><code><b>const</b> orders = sqliteOrders(db);
<b>const</b> cancelOrder =
  createCancelOrder(orders);</code></pre>
    </div>
    <p>Das Übergeben des Adapters ist <a href="#/software-architecture/1/6">Dependency Injection</a>. Die Trennung von ${cite("di-fowler", "Konfiguration und Verwendung")} erlaubt es, im Test einen anderen Speicher einzusetzen. In JavaScript reicht dafür ein Objekt mit den vereinbarten Methoden. Ob die Methoden ihre Zusagen einhalten, zeigt sich erst am Verhalten.</p>

    <h2>Warum reicht ein einfaches save nicht?</h2>
    <p>Der Shop liest <code>open</code>. Bevor er die Stornierung speichert, bestätigt das Lager den Versand. Ein unbedingtes Update würde <code>shipped</code> mit <code>cancelled</code> überschreiben. Der Kunde sähe eine stornierte Bestellung, während das Paket unterwegs ist.</p>
    <figure>
      <div class="sketch-pair">
        <img src="site/sketches/hex-overwrite.svg" width="412" height="512" alt="Ein Update allein nach Bestellnummer überschreibt den inzwischen gespeicherten Versandstatus mit cancelled.">
        <img src="site/sketches/hex-guard.svg" width="412" height="512" alt="Das bedingte Update findet keine offene Bestellung mehr. Der Versandstatus shipped bleibt erhalten.">
      </div>
      <figcaption>Beide Varianten lesen zunächst denselben Status. Entscheidend ist, ob der Speicher die Bedingung beim Schreiben noch einmal prüft.</figcaption>
    </figure>
    <p>Der Ausgangsport verlangt deshalb, dass <code>changeIf</code> Vergleich und Änderung in einem Schritt ausführt. Der Kern gibt den erwarteten und den neuen Status vor. Der SQLite-Adapter setzt die Zusage mit einem ${cite("hex-sqlite", "bedingten UPDATE")} um.</p>
    <div class="codebox">
      <div>JavaScript · Ausschnitt aus sqlite.mjs</div>
      <pre><code><b>const</b> update = db.prepare(<u>\`
  UPDATE orders SET status = ?
  WHERE id = ? AND status = ?
\`</u>);

<b>function</b> changeIf(
  id, expected, next
) {
  <b>const</b> result =
    update.run(next, id, expected);
  <b>return</b> result.changes === 1;
}</code></pre>
    </div>
    <p>Ist die Bestellung inzwischen verschickt, ändert SQLite keine Zeile. Der Kern meldet <code>conflict</code>. Bei einem erneuten Versuch liest er direkt <code>shipped</code> und antwortet mit <code>too_late</code>. Im Beispiel bleiben verschickte und stornierte Bestellungen dauerhaft in diesem Zustand.</p>

    <h2>Wie prüfe ich den Vertrag?</h2>
    <p>Die Map ist ein <em>Fake</em>, eine vereinfachte, funktionsfähige Implementierung. Damit sie dieselben Regeln einhält wie SQLite, lasse ich die gleichen Tests gegen beide Adapter laufen. Diesen Ansatz beschreibt auch ${cite("hex-google", "Software Engineering at Google")} im Kapitel über Test Doubles.</p>
    <div class="codebox">
      <div>node:test · Ein Testfall für beide Adapter</div>
      <pre><code><b>await</b> orders.changeIf(
  <u>"A-42"</u>, <u>"open"</u>, <u>"shipped"</u>
);

<b>const</b> saved = <b>await</b> orders.changeIf(
  <u>"A-42"</u>, <u>"open"</u>, <u>"cancelled"</u>
);

assert.equal(saved, <b>false</b>);
assert.equal(
  <b>await</b> orders.statusOf(<u>"A-42"</u>),
  <u>"shipped"</u>
);</code></pre>
    </div>
    <p>Ein weiterer Test bestätigt den Versand über eine zweite SQLite-Verbindung genau zwischen Lesen und Schreiben. Als ich in einer Kopie die Bedingung <code>AND status = ?</code> samt Parameter entfernt habe, schlugen zwei der neun Tests fehl. Der einfache Stornotest blieb grün. Während seiner Ausführung hatte niemand den Status geändert.</p>
    <p><a href="https://github.com/werzingerma/werzingerma.github.io/tree/65982afc19c152fb509b6439803adc86c8656f66/scripts/examples/hexagonal" target="_blank" rel="noopener">HTTP und CLI starten und den Fehler nachstellen ↗</a></p>

    <h2>Wie weit trägt die Trennung?</h2>
    <p>${cite("hex-netflix", "Netflix Studio Engineering")} stellte einen Lesezugriff von der JSON-API eines Monolithen auf eine GraphQL-Datenquelle um. Das Team konnte die vorhandene Repository-Schnittstelle beibehalten, weil beide Datenquellen synchronisiert waren und dieselben Ergebnisse lieferten.</p>
    <p>Genau hier liegt die Grenze für unseren Shop. Bietet ein neuer Speicherdienst nur getrennte Aufrufe für Lesen und Schreiben an, kann ein Adapter allein die Zusage von <code>changeIf</code> nicht einhalten. Dann brauchen wir beispielsweise eine bedingte Schreiboperation im Dienst selbst.</p>
    <p class="aside">Für ein kleines Skript, das nur Daten durchreicht, würde ich mir den ${cite("hex-aws", "zusätzlichen Aufwand für Adapter")} sparen. Im Shop lohnt sich die Trennung schon heute. Der Support kann dieselbe Stornoregel verwenden wie der Webshop, und ich kann sie ohne laufenden Server testen.</p>

    <h2>Grundlagen und Praxisberichte</h2>
    ${reference(0, "hex-cockburn")}
    ${reference(0, "di-fowler")}
    ${reference(0, "hex-netflix")}
    <h2>Buch</h2>
    ${reference(0, "hex-google")}
    <h2>Dokumentation</h2>
    ${reference(0, "hex-aws")}
    ${reference(0, "hex-sqlite")}
  `;
}
